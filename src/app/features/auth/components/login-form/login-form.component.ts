import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';

import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { PasswordFieldComponent } from '@shared/components/password-field/password-field.component';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective } from '@shared/ui/field.directive';

@Component({
  selector: 'app-login-form',
  templateUrl: './login-form.component.html',
  imports: [
    ReactiveFormsModule,
    FormErrorComponent,
    LoadingSpinnerComponent,
    PasswordFieldComponent,
    ButtonDirective,
    FieldDirective
  ]
})
export class LoginFormComponent {
  private readonly authService = inject(AuthService);
  protected readonly authDialog = inject(AuthDialogService);

  protected readonly loginForm = inject(NonNullableFormBuilder).group({
    username: ['', Validators.required],
    password: ['', Validators.required]
  });
  protected readonly error = signal<{ message: string } | null>(null);
  protected readonly isSubmitting = signal(false);

  protected onSubmit(): void {
    if (this.isSubmitting()) return;
    if (this.loginForm.invalid) {
      this.error.set({ message: 'Vnesite uporabniško ime in geslo' });
      return;
    }

    this.isSubmitting.set(true);
    this.error.set(null);
    this.authService
      .login(this.loginForm.getRawValue())
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.authDialog.complete(),
        error: (err) => {
          this.error.set({
            message:
              err.status === 401
                ? (err.error?.message ?? 'Napačno uporabniško ime ali geslo')
                : 'Prijava ni uspela. Poskusite znova.'
          });
        }
      });
  }
}
