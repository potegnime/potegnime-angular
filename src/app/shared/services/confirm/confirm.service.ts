import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  message: string;
  action: string;
  /** Text the user has to type before the action is possible */
  phrase?: string;
}

/** Promise-based replacement for `window.confirm`, rendered by ConfirmDialogComponent. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly requestSignal = signal<ConfirmRequest | null>(null);
  private resolve: ((confirmed: boolean) => void) | undefined;

  public readonly request = this.requestSignal.asReadonly();

  public ask(request: ConfirmRequest): Promise<boolean> {
    this.settle(false);
    this.requestSignal.set(request);
    return new Promise((resolve) => (this.resolve = resolve));
  }

  public settle(confirmed: boolean): void {
    this.resolve?.(confirmed);
    this.resolve = undefined;
    this.requestSignal.set(null);
  }
}
