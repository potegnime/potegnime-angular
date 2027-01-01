import { Component, effect, inject, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { finalize, switchMap } from 'rxjs';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { validateNewPassword } from '@features/auth/helpers/password-helper';
import { ApplicationDataService } from '@core/services/application-data/application-data.service';
import { TokenService } from '@core/services/token/token.service';
import { UserService } from '@features/user/services/user/user.service';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { ProfilePictureComponent } from '@features/sudo/components/profile-picture/profile-picture.component';
import { ToastService } from '@core/services/toast/toast.service';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { PasswordFieldComponent } from '@shared/components/password-field/password-field.component';
import { ConfirmService } from '@shared/services/confirm/confirm.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective, SelectDirective } from '@shared/ui/field.directive';
import { flagUrl, getCountries } from '@shared/helpers/countries';

type FormMessage = { message: string } | null;

@Component({
  selector: 'app-settings-page',
  templateUrl: './settings-page.component.html',
  imports: [
    ReactiveFormsModule,
    SudoNavComponent,
    FormErrorComponent,
    ProfilePictureComponent,
    LoadingSpinnerComponent,
    PasswordFieldComponent,
    ButtonDirective,
    FieldDirective,
    SelectDirective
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

  protected readonly saving = signal<'profile' | 'about' | 'password' | 'delete' | null>(null);
  protected readonly profileError = signal<FormMessage>(null);
  protected readonly passwordError = signal<FormMessage>(null);
  protected readonly deleteError = signal<FormMessage>(null);

  protected readonly changeUserDataForm = this.formBuilder.group({ username: '', email: '' });
  protected readonly countries = getCountries();
  protected readonly flagUrl = flagUrl;
  protected readonly bioMaxLength = 1000;
  protected readonly aboutForm = this.formBuilder.group({ bio: '', country: '' });
  protected readonly country = toSignal(this.aboutForm.controls.country.valueChanges, {
    initialValue: ''
  });
  protected readonly bio = toSignal(this.aboutForm.controls.bio.valueChanges, { initialValue: '' });
  protected readonly aboutError = signal<FormMessage>(null);
  protected readonly changePasswordForm = this.formBuilder.group({
    oldPassword: '',
    newPassword: '',
    newPasswordRepeat: ''
  });
  protected readonly deleteProfileForm = this.formBuilder.group({ password: '' });

  constructor() {
    effect(() => {
      const user = this.user();
      untracked(() => {
        // A new picture also reloads the user, keep what is being typed
        if (user && this.changeUserDataForm.pristine) {
          this.changeUserDataForm.setValue({ username: user.username, email: user.email });
        }
        if (user && this.aboutForm.pristine) {
          this.aboutForm.setValue({ bio: user.bio ?? '', country: user.country ?? '' });
        }
      });
    });
  }

  protected onChangeUserDataSubmit(): void {
    const user = this.user();
    if (!user || this.saving()) return;

    const { username, email } = this.changeUserDataForm.getRawValue();
    const message = this.validateProfile(username, email);
    this.profileError.set(message ? { message } : null);
    if (message) return;

    if (username === user.username && email === user.email) {
      this.toastService.showInfo('Ni sprememb');
      return;
    }

    this.saving.set('profile');
    this.userService
      .updateUser({
        username: username !== user.username ? username : undefined,
        email: email !== user.email ? email : undefined
      })
      .pipe(
        switchMap((response) => {
          this.tokenService.setToken(response.accessToken);
          this.changeUserDataForm.markAsPristine();
          return this.applicationDataService.fetchApplicationData();
        }),
        finalize(() => this.saving.set(null))
      )
      .subscribe({
        next: () => {
          this.toastService.showSuccess('Podatki uspešno posodobljeni');
        },
        error: (error) => {
          if (error.status === 409) this.profileError.set({ message: error.error.message });
        }
      });
  }

  protected onAboutSubmit(): void {
    if (this.saving()) return;

    this.saving.set('about');
    this.aboutError.set(null);
    this.userService
      .updateProfile(this.aboutForm.getRawValue())
      .pipe(
        switchMap(() => {
          this.aboutForm.markAsPristine();
          return this.applicationDataService.fetchApplicationData();
        }),
        finalize(() => this.saving.set(null))
      )
      .subscribe({
        next: () => this.toastService.showSuccess('Profil uspešno posodobljen'),
        error: (error) => {
          if (error.status === 400 && error.error?.message) {
            this.aboutError.set({ message: error.error.message });
          }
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
    const user = this.user();
    if (!user || this.saving()) return;

    const { password } = this.deleteProfileForm.getRawValue();
    this.deleteError.set(password ? null : { message: 'Za izbris profila vnesite geslo' });
    if (!password) return;

    const confirmed = await this.confirmService.ask({
      title: 'Izbris profila',
      message: 'Profil in vsi njegovi podatki bodo trajno izbrisani. Tega ni mogoče razveljaviti.',
      action: 'Trajno izbriši',
      phrase: user.username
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

  private validateProfile(username: string, email: string): string | null {
    if (username.length < 4) return 'Uporabniško ime mora vsebovati vsaj 4 znake';
    if (username.length > 100) return 'Uporabniško ime ima lahko največ 100 znakov';
    if (username.endsWith(' ')) return 'Uporabniško ime ne sme končati s presledkom';
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return 'Vnesite veljaven e-poštni naslov';
    return null;
  }
}
