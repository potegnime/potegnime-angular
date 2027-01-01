import { Component, ElementRef, contentChild, signal } from '@angular/core';

import { FieldDirective } from '@shared/ui/field.directive';
import { IconComponent } from '@shared/components/icon/icon.component';

/** Wraps a projected `<input uiField type="password">` and adds a show/hide button. */
@Component({
  selector: 'app-password-field',
  imports: [IconComponent],
  template: `
    <ng-content />
    <button
      type="button"
      class="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-faint transition-colors hover:text-ink"
      [attr.aria-label]="visible() ? 'Skrij geslo' : 'Pokaži geslo'"
      [attr.aria-pressed]="visible()"
      (mousedown)="$event.preventDefault()"
      (click)="toggle()"
    >
      <app-icon [name]="visible() ? 'eye' : 'eye-off'" />
    </button>
  `,
  host: { class: 'relative block [&>input]:pr-12' }
})
export class PasswordFieldComponent {
  private readonly field = contentChild.required(FieldDirective, { read: ElementRef });
  protected readonly visible = signal(false);

  protected toggle(): void {
    this.visible.update((visible) => !visible);
    (this.field().nativeElement as HTMLInputElement).type = this.visible() ? 'text' : 'password';
  }
}
