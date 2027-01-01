import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { validateNewPassword } from '@features/auth/helpers/password-helper';
import { ToastService } from '@core/services/toast/toast.service';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { PasswordFieldComponent } from '@shared/components/password-field/password-field.component';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective } from '@shared/ui/field.directive';

@Component({
  selector: 'app-reset-password-form',
  templateUrl: './reset-password-form.component.html',
  imports: [
    ReactiveFormsModule,
    FormErrorComponent,
    LoadingSpinnerComponent,
    PasswordFieldComponent,
    ButtonDirective,
    FieldDirective
  ]
})
export class ResetPasswordFormComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');

  protected readonly resetPasswordForm = inject(NonNullableFormBuilder).group({
    password: '',
    passwordConfirm: ''
  });
  protected readonly error = signal<{ message: string } | null>(null);
  protected readonly isSubmitting = signal(false);

  public ngOnInit(): void {
    // No need to display toast here, the only way to get to this page is through email link
    if (!this.token) this.router.navigate(['/']);
  }

  protected onSubmit(): void {
    if (this.isSubmitting() || !this.token) return;

    const { password, passwordConfirm } = this.resetPasswordForm.getRawValue();
    const message = validateNewPassword(password, passwordConfirm);
    this.error.set(message ? { message } : null);
    if (message) return;

    this.isSubmitting.set(true);
    this.authService
      .resetPassword({ password, token: this.token })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (resp) => {
          if (!resp.accessToken) return;
          this.toastService.showSuccess(
            'Lahko se prijavite z novim geslom',
            'Geslo uspešno posodobljeno'
          );
          this.router.navigate(['/login']);
        },
        error: (err) => {
          if (err.error?.message && err.error.errorCode == 1) {
            this.toastService.showError(err.error.message);
          }
          this.router.navigate(['/']);
        }
      });
  }
}
