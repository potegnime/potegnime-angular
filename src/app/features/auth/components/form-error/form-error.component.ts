import { Component, input } from '@angular/core';

import { IconComponent } from '@shared/components/icon/icon.component';

/** Error under an auth form, shakes every time a new error object arrives. */
@Component({
  selector: 'app-form-error',
  imports: [IconComponent],
  template: `
    @for (error of error() ? [error()!] : []; track error) {
      <p
        class="flex animate-shake gap-2.5 rounded-xl bg-bad/12 px-4 py-3 text-sm font-medium text-bad motion-reduce:animate-none"
      >
        <app-icon name="warning" />{{ error.message }}
      </p>
    }
  `,
  host: { role: 'alert', class: 'block empty:hidden' }
})
export class FormErrorComponent {
  public readonly error = input<{ message: string } | null>(null);
}
