import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { validateNewPassword } from '@features/auth/helpers/password-helper';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { PasswordFieldComponent } from '@shared/components/password-field/password-field.component';
import { ToastService } from '@core/services/toast/toast.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { CheckboxDirective, FieldDirective } from '@shared/ui/field.directive';

@Component({
  selector: 'app-register-form',
  templateUrl: './register-form.component.html',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormErrorComponent,
    LoadingSpinnerComponent,
    PasswordFieldComponent,
    ButtonDirective,
    CheckboxDirective,
    FieldDirective
  ]
})
export class RegisterFormComponent {
  private readonly authService = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);
  private readonly toastService = inject(ToastService);

  // Validated in validate(), which returns messages in the order of the fields
  protected readonly registerForm = inject(NonNullableFormBuilder).group({
    username: '',
    email: '',
    password: '',
    passwordConfirm: '',
    agreeToTerms: false
  });
  protected readonly error = signal<{ message: string } | null>(null);
  protected readonly isSubmitting = signal(false);

  protected onSubmit(): void {
    if (this.isSubmitting()) return;

    const message = this.validate();
    this.error.set(message ? { message } : null);
    if (message) return;

    const { username, email, password } = this.registerForm.getRawValue();
    this.isSubmitting.set(true);
    this.authService
      .register({ username, email, password })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => {
          this.toastService.showSuccess('Registracija uspešna');
          this.authDialog.complete();
        },
        error: (err) => {
          // 409: username or email taken, 400: missing fields
          const message = [400, 409].includes(err.status) ? err.error?.message : null;
          this.error.set({ message: message ?? 'Registracija ni uspela. Poskusite znova.' });
        }
      });
  }

  private validate(): string | null {
    const { username, email, password, passwordConfirm, agreeToTerms } =
      this.registerForm.getRawValue();

    if (username.length < 3) return 'Uporabniško ime mora vsebovati vsaj 3 znake';
    if (username.length > 100) return 'Uporabniško ime ima lahko največ 100 znakov';
    if (username.endsWith(' ')) return 'Uporabniško ime ne sme končati s presledkom';
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) return 'Vnesite veljaven e-poštni naslov';
    return (
      validateNewPassword(password, passwordConfirm) ??
      (agreeToTerms ? null : 'Za nadaljevanje je potrebno strinjanje s splošnimi pogoji uporabe')
    );
  }
}
