import { Component, inject } from '@angular/core';

import { ToastKind, ToastService } from '@core/services/toast/toast.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { IconName } from '@shared/components/icon/icons';

@Component({
  selector: 'app-toasts',
  imports: [IconComponent],
  template: `
    @for (toast of toastService.toasts(); track toast.id) {
      <div
        class="pointer-events-auto flex w-full items-start gap-3 rounded-2xl border border-line bg-raised p-4 shadow-2xl shadow-black/50 transition duration-400 ease-out motion-reduce:transition-none starting:translate-y-3 starting:opacity-0"
      >
        <app-icon [name]="look[toast.kind].icon" [class]="look[toast.kind].color" />
        <div class="min-w-0 flex-1 text-sm leading-5">
          @if (toast.title) {
            <p class="font-semibold">{{ toast.title }}</p>
          }
          <p [class.text-soft]="toast.title">{{ toast.message }}</p>
        </div>
        <button
          type="button"
          class="-m-1 rounded-lg p-1 text-faint transition-colors hover:text-ink"
          aria-label="Zapri obvestilo"
          (click)="toastService.dismiss(toast.id)"
        >
          <app-icon name="x" class="size-4" />
        </button>
      </div>
    }
  `,
  host: {
    class:
      'pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96 md:bottom-6 md:right-6',
    role: 'status',
    'aria-live': 'polite'
  }
})
export class ToastsComponent {
  protected readonly toastService = inject(ToastService);
  protected readonly look: Record<ToastKind, { icon: IconName; color: string }> = {
    success: { icon: 'check-circle', color: 'text-good' },
    error: { icon: 'warning', color: 'text-bad' },
    warning: { icon: 'warning', color: 'text-warn' },
    info: { icon: 'info', color: 'text-accent' }
  };
}
