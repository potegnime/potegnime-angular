import { Component, computed, input } from '@angular/core';

import { ICONS, IconName } from './icons';

@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 256 256" class="size-full fill-current" aria-hidden="true">
    <path [attr.d]="path()" />
  </svg>`,
  host: { class: 'inline-block size-5 shrink-0' }
})
export class IconComponent {
  public readonly name = input.required<IconName>();
  protected readonly path = computed(() => ICONS[this.name()]);
}
