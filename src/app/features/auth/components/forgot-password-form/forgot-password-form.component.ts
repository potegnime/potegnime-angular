import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '@features/auth/services/auth/auth.service';
import { FormErrorComponent } from '@features/auth/components/form-error/form-error.component';
import { AuthResetHelper } from '@features/auth/helpers/auth-reset-helper';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { ToastService } from '@core/services/toast/toast.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { plural } from '@shared/helpers/plural';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective } from '@shared/ui/field.directive';

@Component({
  selector: 'app-forgot-password-form',
  templateUrl: './forgot-password-form.component.html',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormErrorComponent,
    IconComponent,
    LoadingSpinnerComponent,
    ButtonDirective,
    FieldDirective
  ]
})
export class ForgotPasswordFormComponent {
  private readonly authService = inject(AuthService);
  private readonly toastService = inject(ToastService);

  protected readonly forgotPasswordForm = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]]
  });
  protected readonly error = signal<{ message: string } | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly state = signal<'form' | 'sent' | 'limit'>('form');

  constructor() {
    const timeout = AuthResetHelper.getForgotPasswordTimeout();
    if (!timeout) return;

    const secondsLeft = Math.ceil((timeout.getTime() - Date.now()) / 1000);
    if (secondsLeft > 0) {
      const unit = plural(secondsLeft, 'sekundo', 'sekundi', 'sekunde', 'sekund');
      this.toastService.showWarning(
        `Prosimo počakajte ${secondsLeft} ${unit}, preden ponovno pošljete zahtevo za ponastavitev gesla.`
      );
      this.state.set('sent');
    } else {
      AuthResetHelper.removeForgotPasswordTimeout();
    }
  }

  protected onSubmit(): void {
    if (this.isSubmitting()) return;
    if (this.forgotPasswordForm.invalid) {
      this.error.set({ message: 'Vnesite veljaven e-poštni naslov' });
      return;
    }

    this.isSubmitting.set(true);
    this.error.set(null);
    this.authService.forgotPassword(this.forgotPasswordForm.getRawValue()).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.state.set('sent');
        AuthResetHelper.setForgotPasswordTimeout();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        // Daily limit of the email provider
        if (err.status === 429) this.state.set('limit');
      }
    });
  }
}
