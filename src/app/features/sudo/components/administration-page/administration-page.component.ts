import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { RecommendService } from '@shared/services/recommend/recommend.service';
import { UserService } from '@features/user/services/user/user.service';
import { AdminService } from '@features/sudo/services/admin/admin.service';
import { SudoNavComponent } from '@features/sudo/components/sudo-nav/sudo-nav.component';
import { APP_CONSTANTS } from '@constants/constants';
import { GetUserModel } from '@models/get-user.interface';
import { ToastService } from '@core/services/toast/toast.service';
import { ConfirmService } from '@shared/services/confirm/confirm.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective, SelectDirective } from '@shared/ui/field.directive';

type RecommendationType = 'movie' | 'series';

@Component({
  selector: 'app-administration-page',
  templateUrl: './administration-page.component.html',
  imports: [ReactiveFormsModule, SudoNavComponent, ButtonDirective, FieldDirective, SelectDirective]
})
export class AdministrationPageComponent {
  private readonly recommendService = inject(RecommendService);
  private readonly userService = inject(UserService);
  private readonly adminService = inject(AdminService);
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly toastService = inject(ToastService);
  private readonly confirmService = inject(ConfirmService);

  protected readonly setRecommendationForm = this.formBuilder.group({
    date: [this.getFormattedDate(), Validators.required],
    type: ['movie' as RecommendationType, Validators.required],
    name: ['', Validators.required]
  });
  /** A title is already saved for the selected date and type */
  protected readonly hasRecommendation = signal(false);

  protected readonly userControlForm = this.formBuilder.group({
    username: ['', Validators.required]
  });
  protected readonly foundUser = signal<GetUserModel | null>(null);
  protected readonly userNotFound = signal(false);
  protected readonly isSearching = signal(false);
  protected readonly profilePictureUrl = computed(() => {
    const user = this.foundUser();
    return user?.hasPfp
      ? this.userService.buildPfpUrl(user.username)
      : APP_CONSTANTS.DEFAULT_PFP_PATH;
  });
  protected readonly roles = [
    { value: 'user', label: 'Uporabnik' },
    { value: 'uploader', label: 'Nalagalec' },
    { value: 'admin', label: 'Administrator' }
  ];

  constructor() {
    this.loadRecommendation();
  }

  protected loadRecommendation(): void {
    const { date, type } = this.setRecommendationForm.getRawValue();
    if (!date) return;
    this.recommendService.getAdminRecommendation(date, type).subscribe({
      next: (response) => this.showRecommendation(response.name),
      // 404: not set yet
      error: () => this.showRecommendation('')
    });
  }

  protected onSetRecommendationFormSubmit(): void {
    if (this.setRecommendationForm.invalid) {
      this.toastService.showError('Vnesite datum in naslov');
      return;
    }
    const recommendation = this.setRecommendationForm.getRawValue();
    this.recommendService.setAdminRecommendation(recommendation).subscribe({
      next: () => {
        this.hasRecommendation.set(true);
        this.toastService.showSuccess(
          recommendation.type === 'movie'
            ? 'Izbrani film dneva uspešno nastavljen'
            : 'Izbrana serija dneva uspešno nastavljena'
        );
      },
      error: () => undefined
    });
  }

  protected onDeleteRecommendation(): void {
    const { date, type } = this.setRecommendationForm.getRawValue();
    this.recommendService.deleteAdminRecommendation(date, type).subscribe({
      next: () => {
        this.showRecommendation('');
        this.toastService.showSuccess(
          type === 'movie'
            ? 'Izbrani film dneva uspešno izbrisan'
            : 'Izbrana serija dneva uspešno izbrisana'
        );
      },
      error: () => undefined
    });
  }

  protected onUserControlFormSubmit(): void {
    const username = this.userControlForm.getRawValue().username.trim();
    if (!username) {
      this.toastService.showError('Vnesite uporabniško ime');
      return;
    }
    this.findUser(username);
  }

  protected async onUserRoleChange(select: HTMLSelectElement): Promise<void> {
    const user = this.foundUser();
    if (!user) return;
    const role = this.roles.find(({ value }) => value === select.value)!;

    const confirmed = await this.confirmService.ask({
      title: 'Sprememba vloge',
      message: `Uporabnik ${user.username} bo imel vlogo ${role.label}.`,
      action: 'Spremeni vlogo'
    });
    if (!confirmed) {
      select.value = user.role.toLowerCase();
      return;
    }

    this.adminService.updateRole({ username: user.username, roleName: role.value }).subscribe({
      next: () => {
        this.toastService.showSuccess(
          `Vloga uporabnika ${user.username} uspešno nastavljena na ${role.label}`
        );
        this.findUser(user.username);
      },
      error: () => (select.value = user.role.toLowerCase())
    });
  }

  protected async onDeleteUser(): Promise<void> {
    const user = this.foundUser();
    if (!user) return;

    const confirmed = await this.confirmService.ask({
      title: 'Izbris uporabnika',
      message: `Ali ste prepričani, da želite izbrisati uporabnika ${user.username}?`,
      action: 'Izbriši uporabnika'
    });
    if (!confirmed) return;

    this.adminService.deleteProfileAdmin(user.username).subscribe({
      next: () => {
        this.toastService.showSuccess('Profil uspešno izbrisan');
        this.foundUser.set(null);
      },
      error: (error) => {
        if (error.status === 404) this.toastService.showError('Uporabnik ne obstaja');
      }
    });
  }

  private findUser(username: string): void {
    this.isSearching.set(true);
    this.userNotFound.set(false);
    this.userService
      .getUserByUsername(username)
      .pipe(finalize(() => this.isSearching.set(false)))
      .subscribe({
        next: (user) => this.foundUser.set(user),
        error: (error) => {
          this.foundUser.set(null);
          this.userNotFound.set(error.status === 404);
        }
      });
  }

  private showRecommendation(name: string): void {
    this.setRecommendationForm.patchValue({ name });
    this.hasRecommendation.set(!!name);
  }

  private getFormattedDate(): string {
    const dateObject = new Date();
    const day = String(dateObject.getDate()).padStart(2, '0');
    const month = String(dateObject.getMonth() + 1).padStart(2, '0');
    const year = dateObject.getFullYear();
    return `${year}-${month}-${day}`;
  }
}
