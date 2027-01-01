import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';

import { ConfirmService } from '@shared/services/confirm/confirm.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective } from '@shared/ui/field.directive';

@Component({
  selector: 'app-confirm-dialog',
  imports: [ButtonDirective, FieldDirective],
  template: `
    <dialog
      #dialog
      class="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-line bg-raised p-6 text-ink shadow-2xl shadow-black/60 backdrop:bg-black/60"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      (close)="confirmService.settle(false)"
    >
      @if (confirmService.request(); as request) {
        <h2 id="confirm-title" class="text-xl font-semibold tracking-tight">{{ request.title }}</h2>
        <p id="confirm-message" class="mt-2 wrap-anywhere text-soft">{{ request.message }}</p>
        @if (request.phrase; as phrase) {
          <label for="confirm-phrase" class="mt-5 mb-2 block text-sm font-medium wrap-anywhere">
            Za potrditev vpišite »{{ phrase }}«
          </label>
          <input
            uiField
            id="confirm-phrase"
            type="text"
            autocomplete="off"
            autocapitalize="none"
            spellcheck="false"
            [value]="typed()"
            (input)="typed.set($any($event.target).value)"
            (keydown.enter)="confirm()"
          />
        }
        <div class="mt-6 flex justify-end gap-2">
          <button type="button" uiButton="quiet" (click)="confirmService.settle(false)">
            Prekliči
          </button>
          <button type="button" uiButton="danger" [disabled]="!canConfirm()" (click)="confirm()">
            {{ request.action }}
          </button>
        </div>
      }
    </dialog>
  `
})
export class ConfirmDialogComponent {
  protected readonly confirmService = inject(ConfirmService);
  protected readonly typed = signal('');
  protected readonly canConfirm = computed(() => {
    const phrase = this.confirmService.request()?.phrase;
    return !phrase || this.typed().trim() === phrase;
  });
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.confirmService.request()) {
        this.typed.set('');
        dialog.showModal();
      } else if (dialog.open) dialog.close();
    });
  }

  protected confirm(): void {
    if (this.canConfirm()) this.confirmService.settle(true);
  }
}
