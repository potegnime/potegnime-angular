import { Component, input, model } from '@angular/core';

import { SlidingPillComponent } from '@shared/components/sliding-pill/sliding-pill.component';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

let nextId = 0;

/** Small toggle between a few options, built on radio inputs so arrow keys work */
@Component({
  selector: 'app-segmented',
  imports: [SlidingPillComponent],
  template: `
    <fieldset class="relative flex rounded-full bg-white/8 p-1">
      <legend class="sr-only">{{ label() }}</legend>
      <app-sliding-pill class="bg-white/16" [current]="value()" />
      @for (option of options(); track option.value) {
        <label
          [attr.data-active]="option.value === value() ? '' : null"
          class="relative flex h-8 cursor-pointer items-center rounded-full px-3.5 text-sm font-medium text-soft transition-colors duration-200 hover:text-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            class="sr-only"
            [name]="name"
            [value]="option.value"
            [checked]="option.value === value()"
            (change)="value.set(option.value)"
          />
          {{ option.label }}
        </label>
      }
    </fieldset>
  `,
  host: { class: 'block' }
})
export class SegmentedComponent<T extends string> {
  public readonly label = input.required<string>();
  public readonly options = input.required<SegmentedOption<T>[]>();
  public readonly value = model.required<T>();

  protected readonly name = `segmented-${nextId++}`;
}
