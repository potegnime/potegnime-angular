import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { underMaintenance } from 'src/environment';

export type AuthDialogMode = 'login' | 'register' | 'forgot-password' | 'reset-password';

export interface AuthDialogOptions {
  /** Page to open after login, without it the user stays where they are */
  returnUrl?: string;
  /** Why the popup opened, shown above the form */
  reason?: string;
  /** What the user wanted to do, runs after login */
  then?: () => void;
}

/** Login, registration and password reset in a popup, rendered by AuthDialogComponent. */
@Injectable({ providedIn: 'root' })
export class AuthDialogService {
  private readonly router = inject(Router);
  private readonly modeSignal = signal<AuthDialogMode | null>(null);
  private readonly isOpenSignal = signal(false);
  private readonly reasonSignal = signal<string | null>(null);
  private options: AuthDialogOptions = {};

  /** From the link in the email, used by the reset password form */
  public resetToken: string | null = null;

  /** The form on screen. Stays set until the popup has faded out. */
  public readonly mode = this.modeSignal.asReadonly();
  public readonly isOpen = this.isOpenSignal.asReadonly();
  public readonly reason = this.reasonSignal.asReadonly();

  public open(mode: AuthDialogMode, options: AuthDialogOptions = {}): void {
    if (underMaintenance) return;
    this.options = options;
    this.reasonSignal.set(options.reason ?? null);
    this.show(mode);
  }

  /** Changes the form and remembers where the user wanted to go */
  public show(mode: AuthDialogMode): void {
    this.modeSignal.set(mode);
    this.isOpenSignal.set(true);
  }

  public close(): void {
    this.isOpenSignal.set(false);
  }

  /** The user is logged in */
  public complete(): void {
    const { returnUrl, then } = this.options;
    this.close();
    then?.();
    if (returnUrl) this.router.navigateByUrl(returnUrl);
  }

  /** The popup is gone from the screen */
  public closed(): void {
    this.isOpenSignal.set(false);
    this.modeSignal.set(null);
    this.options = {};
  }
}
