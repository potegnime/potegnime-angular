import { Injectable, signal } from '@angular/core';

import { underMaintenance } from 'src/environment';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  title?: string;
  action?: ToastAction;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private readonly timingConst = 4000;
  private readonly maxVisible = 3;
  private readonly toastsSignal = signal<Toast[]>([]);
  private nextId = 0;

  public readonly toasts = this.toastsSignal.asReadonly();

  /** @returns id for dismiss(), or undefined when the toast is not shown */
  public showSuccess(message: string, title?: string): number | undefined {
    return this.show('success', message, title);
  }

  public showError(message: string, title?: string): void {
    this.show('error', message, title);
  }

  public showWarning(message: string, title?: string): void {
    this.show('warning', message, title);
  }

  public showInfo(message: string, title?: string, action?: ToastAction): number | undefined {
    return this.show('info', message, title, action);
  }

  public dismiss(id: number): void {
    this.toastsSignal.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(
    kind: ToastKind,
    message: string,
    title?: string,
    action?: ToastAction
  ): number | undefined {
    // APIs may be down during maintenance, so we disable toasts in maintenance mode
    if (underMaintenance) return undefined;
    // Parallel requests can fail with the same message, one toast is enough
    if (this.toastsSignal().some((t) => t.message === message && t.title === title))
      return undefined;

    const id = this.nextId++;
    this.toastsSignal.update((toasts) =>
      [...toasts, { id, kind, message, title, action }].slice(-this.maxVisible)
    );
    setTimeout(() => this.dismiss(id), this.timingConst);
    return id;
  }
}
