import { Component, inject } from '@angular/core';

import { ToastKind, ToastService } from '@core/services/toast/toast.service';

/** Short messages at the bottom of the screen, a click or tap closes them */
@Component({
  selector: 'app-toasts',
  template: `
    @for (toast of toastService.toasts(); track toast.id) {
      <button
        type="button"
        title="Zapri obvestilo"
        class="pointer-events-auto flex max-w-full items-center gap-3 rounded-3xl border border-line bg-raised py-3 pr-5 pl-4 text-left text-sm leading-5 font-medium text-ink shadow-xl shadow-black/40 transition duration-300 ease-out hover:border-white/20 motion-reduce:transition-none starting:translate-y-4 starting:scale-95 starting:opacity-0"
        animate.leave="translate-y-2 scale-95 opacity-0"
        (click)="toastService.dismiss(toast.id)"
      >
        <span
          class="size-2 shrink-0 rounded-full"
          [class]="dot[toast.kind]"
          aria-hidden="true"
        ></span>
        <span class="min-w-0 wrap-anywhere">
          @if (toast.title) {
            <span class="block">{{ toast.title }}</span>
          }
          <span [class]="toast.title ? 'block font-normal text-soft' : ''">{{
            toast.message
          }}</span>
        </span>
      </button>
    }
  `,
  host: {
    class:
      'pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 md:bottom-8',
    role: 'status',
    'aria-live': 'polite'
  }
})
export class ToastsComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly dot: Record<ToastKind, string> = {
    success: 'bg-good',
    error: 'bg-bad',
    warning: 'bg-warn',
    info: 'bg-accent'
  };
}
