import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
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
export class ResetPasswordFormComponent {
  private readonly authService = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  private readonly toastService = inject(ToastService);
  private readonly token = this.authDialog.resetToken;

  protected readonly resetPasswordForm = inject(NonNullableFormBuilder).group({
    password: '',
    passwordConfirm: ''
  });
  protected readonly error = signal<{ message: string } | null>(null);
  protected readonly isSubmitting = signal(false);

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
          this.authDialog.show('login');
        },
        error: (err) => {
          const message = err.error?.errorCode == 1 ? err.error.message : null;
          this.error.set({
            message: message ?? 'Gesla ni bilo mogoče posodobiti. Poskusite znova.'
          });
        }
      });
  }
}
