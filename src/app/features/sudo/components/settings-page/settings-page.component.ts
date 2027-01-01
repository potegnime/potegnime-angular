import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Observable, concat, finalize, last, switchMap, tap } from 'rxjs';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { validateNewPassword } from '@features/auth/helpers/password-helper';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { TokenService } from '@core/services/token/token.service';
import { UserService } from '@features/user/services/user/user.service';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { APP_CONSTANTS } from '@constants/constants';
import { JwtTokenResponse } from '@models/jwt-token-response.interface';
import { ToastService } from '@core/services/toast/toast.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { PasswordFieldComponent } from '@shared/components/password-field/password-field.component';
import { compressImage } from '@shared/helpers/compress-image';
import { ConfirmService } from '@shared/services/confirm/confirm.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective } from '@shared/ui/field.directive';

type FormMessage = { message: string } | null;

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings-page.component.html',
  imports: [
    ReactiveFormsModule,
    SudoNavComponent,
    FormErrorComponent,
    IconComponent,
    LoadingSpinnerComponent,
    PasswordFieldComponent,
    ButtonDirective,
    FieldDirective
  ]
})
export class SettingsPageComponent {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly authService = inject(AuthService);
  private readonly applicationDataService = inject(ApplicationDataService);
  private readonly tokenService = inject(TokenService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);

  protected readonly user = this.applicationDataService.user;

  // undefined: unchanged, null: removed
  private readonly newPicture = signal<{ file: File; url: string } | null | undefined>(undefined);
  protected readonly profilePictureUrl = computed(() => {
    const picture = this.newPicture();
    if (picture) return picture.url;
    const user = this.user();
    return user?.hasPfp && picture === undefined
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  });
  protected readonly canRemovePicture = computed(
    () => !!this.newPicture() || (!!this.user()?.hasPfp && this.newPicture() === undefined)
  );

  protected readonly saving = signal<'profile' | 'password' | 'delete' | null>(null);
  protected readonly profileError = signal<FormMessage>(null);
  protected readonly passwordError = signal<FormMessage>(null);
  protected readonly deleteError = signal<FormMessage>(null);

  protected readonly changeUserDataForm = this.formBuilder.group({ username: '', email: '' });
  protected readonly changePasswordForm = this.formBuilder.group({
    oldPassword: '',
    newPassword: '',
    newPasswordRepeat: ''
  });
  protected readonly deleteProfileForm = this.formBuilder.group({ password: '' });

  constructor() {
    effect(() => {
      const user = this.user();
      if (user) {
        untracked(() =>
          this.changeUserDataForm.setValue({ username: user.username, email: user.email })
        );
      }
    });
    inject(DestroyRef).onDestroy(() => this.setPicture(undefined));
  }

  protected onChangeUserDataSubmit(): void {
    const user = this.user();
    if (!user || this.saving()) return;

    const { username, email } = this.changeUserDataForm.getRawValue();
    const message = this.validateProfile(username, email);
    this.profileError.set(message ? { message } : null);
    if (message) return;

    const updates: Observable<JwtTokenResponse>[] = [];
    if (username !== user.username || email !== user.email) {
      updates.push(
        this.userService.updateUser({
          username: username !== user.username ? username : undefined,
          email: email !== user.email ? email : undefined
        })
      );
    }
    const picture = this.newPicture();
    if (picture !== undefined) {
      updates.push(this.userService.setPfp({ profilePicFile: picture?.file ?? null }));
    }
    if (updates.length === 0) {
      this.toastService.showInfo('Ni sprememb');
      return;
    }

    this.saving.set('profile');
    // One after another: the picture has to be saved with the token of the new username
    concat(...updates)
      .pipe(
        tap((response) => {
          if (response?.accessToken) this.tokenService.setToken(response.accessToken);
        }),
        last(),
        switchMap(() => this.applicationDataService.fetchApplicationData()),
        finalize(() => this.saving.set(null))
      )
      .subscribe({
        next: () => {
          this.setPicture(undefined);
          this.toastService.showSuccess('Podatki uspešno posodobljeni');
        },
        error: (error) => {
          if (error.status === 409) this.profileError.set({ message: error.error.message });
        }
      });
  }

  protected onChangePasswordSubmit(): void {
    if (this.saving()) return;

    const { oldPassword, newPassword, newPasswordRepeat } = this.changePasswordForm.getRawValue();
    let message = validateNewPassword(newPassword, newPasswordRepeat);
    if (!oldPassword) message = 'Vnesite staro geslo';
    else if (oldPassword === newPassword) {
      message = 'Novo geslo ne sme biti enako kot staro geslo';
    }
    this.passwordError.set(message ? { message } : null);
    if (message) return;

    this.saving.set('password');
    this.userService
      .updatePassword({ oldPassword, newPassword })
      .pipe(finalize(() => this.saving.set(null)))
      .subscribe({
        next: () => {
          this.toastService.showSuccess('Geslo uspešno posodobljeno');
          this.changePasswordForm.reset();
        },
        error: (error) => {
          if (error.status === 403) this.passwordError.set({ message: error.error.message });
        }
      });
  }

  protected async onDeleteProfileSubmit(): Promise<void> {
    if (this.saving()) return;

    const { password } = this.deleteProfileForm.getRawValue();
    this.deleteError.set(password ? null : { message: 'Za izbris profila vnesite geslo' });
    if (!password) return;

    const confirmed = await this.confirmService.ask({
      title: 'Izbris profila',
      message: 'Ali ste prepričani, da želite izbrisati profil? Tega ni mogoče razveljaviti.',
      action: 'Izbriši profil'
    });
    if (!confirmed) return;

    this.saving.set('delete');
    this.userService
      .deleteProfile({ password })
      .pipe(finalize(() => this.saving.set(null)))
      .subscribe({
        next: () => {
          this.toastService.showSuccess('Profil uspešno izbrisan');
          this.authService.unauthorizedHandler();
        },
        error: (error) => {
          if (error.status === 403) this.deleteError.set({ message: error.error.message });
        }
      });
  }

  protected async onProfilePictureChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const original = input.files?.[0];
    input.value = ''; // the same file can be picked again after removing it
    if (!original) return;

    // If compression fails, use original file
    const file = await compressImage(original).catch(() => original);
    if (file.size > APP_CONSTANTS.MAX_PROFILE_PIC_SIZE_BYTES) {
      this.profileError.set({ message: 'Največja dovoljena velikost profilne slike je 5 MB' });
      return;
    }
    this.profileError.set(null);
    this.setPicture({ file, url: URL.createObjectURL(file) });
  }

  protected removeProfilePicture(): void {
    // Without a saved picture there is nothing to remove on the server
    this.setPicture(this.user()?.hasPfp ? null : undefined);
  }

  private setPicture(picture: { file: File; url: string } | null | undefined): void {
    const previous = this.newPicture();
    if (previous) URL.revokeObjectURL(previous.url);
    this.newPicture.set(picture);
  }

  private validateProfile(username: string, email: string): string | null {
    if (username.length < 4) return 'Uporabniško ime mora vsebovati vsaj 4 znake';
    if (username.length > 100) return 'Uporabniško ime ima lahko največ 100 znakov';
    if (username.endsWith(' ')) return 'Uporabniško ime ne sme končati s presledkom';
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return 'Vnesite veljaven e-poštni naslov';
    return null;
  }
}
