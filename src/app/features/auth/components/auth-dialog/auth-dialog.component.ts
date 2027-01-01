import { Component, ElementRef, afterRenderEffect, inject, viewChild } from '@angular/core';

import { ForgotPasswordFormComponent } from '@features/auth/components/forgot-password-form/forgot-password-form.component';
import { LoginFormComponent } from '@features/auth/components/login-form/login-form.component';
import { RegisterFormComponent } from '@features/auth/components/register-form/register-form.component';
import { ResetPasswordFormComponent } from '@features/auth/components/reset-password-form/reset-password-form.component';
import { AuthDialogService } from '@features/auth/services/auth-dialog/auth-dialog.service';
import { IconComponent } from '@shared/components/icon/icon.component';

/** Popup with the auth forms. Its animation is in styles.css (`.auth-dialog`). */
@Component({
  selector: 'app-auth-dialog',
  imports: [
    LoginFormComponent,
    RegisterFormComponent,
    ForgotPasswordFormComponent,
    ResetPasswordFormComponent,
    IconComponent
  ],
  template: `
    <dialog
      #dialog
      class="auth-dialog m-auto max-h-[calc(100dvh-2rem)] w-[min(27rem,calc(100vw-2rem))] rounded-3xl border border-line bg-raised p-6 text-ink shadow-2xl shadow-black/60 sm:p-8"
      aria-labelledby="auth-title"
      (cancel)="onCancel($event)"
      (close)="authDialog.closed()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
    >
      @switch (authDialog.mode()) {
        @case ('login') {
          <app-login-form [class]="form" />
        }
        @case ('register') {
          <app-register-form [class]="form" />
        }
        @case ('forgot-password') {
          <app-forgot-password-form [class]="form" />
        }
        @case ('reset-password') {
          <app-reset-password-form [class]="form" />
        }
      }
      <button
        type="button"
        aria-label="Zapri"
        class="absolute top-4 right-4 grid size-10 place-items-center rounded-full text-faint transition-colors hover:bg-white/8 hover:text-ink"
        (click)="authDialog.close()"
      >
        <app-icon name="x" />
      </button>
    </dialog>
  `
})
export class AuthDialogComponent {
  protected readonly authDialog = inject(AuthDialogService);
  protected readonly form =
    'block transition-opacity duration-300 ease-out motion-reduce:transition-none starting:opacity-0';
  private pressedOutside = false;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // After render, so the form is already there to receive focus
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      const mode = this.authDialog.mode();
      if (!this.authDialog.isOpen()) {
        if (dialog.open) this.fadeOut(dialog);
        return;
      }
      if (!mode) return;
      delete dialog.dataset['closing'];
      if (dialog.open) dialog.querySelector<HTMLElement>('[autofocus]')?.focus();
      else dialog.showModal();
    });
  }

  /** Esc and the back gesture would close the dialog without the animation */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.authDialog.close();
  }

  /** Must not return the value: Angular cancels the event on false, and then a click does not focus the field */
  protected onPointerDown(event: PointerEvent): void {
    this.pressedOutside = this.isOutside(event);
  }

  /** Press and release both have to be outside, so selecting text past the edge does not close the dialog */
  protected onPointerUp(event: PointerEvent): void {
    if (!this.pressedOutside || !this.isOutside(event)) return;
    // A missed click should not throw away a half filled form. The browser fills in the login form by itself.
    const inputs = this.dialog().nativeElement.querySelectorAll<HTMLInputElement>('input');
    const isFilled = [...inputs].some((input) => input.type !== 'checkbox' && input.value);
    if (this.authDialog.mode() === 'login' || !isFilled) this.authDialog.close();
  }

  private isOutside({ clientX, clientY }: PointerEvent): boolean {
    const box = this.dialog().nativeElement.getBoundingClientRect();
    return clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom;
  }

  /** Firefox and Safari can not animate a dialog that is already closed, so it closes after the animation */
  private async fadeOut(dialog: HTMLDialogElement): Promise<void> {
    dialog.dataset['closing'] = '';
    const transitions = dialog
      .getAnimations({ subtree: true })
      // Not the loading spinner, which never ends
      .filter((animation) => animation instanceof CSSTransition);
    await Promise.allSettled(transitions.map((transition) => transition.finished));
    // It can be opened again in the meantime
    if (!this.authDialog.isOpen()) dialog.close();
  }
}
