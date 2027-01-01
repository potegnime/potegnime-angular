import { Directive } from '@angular/core';

/** Shared look for text inputs: `<input uiField>` and `<textarea uiField>` */
@Directive({
  selector: 'input[uiField], textarea[uiField]',
  host: {
    class:
      'min-h-12 w-full rounded-xl border border-line bg-white/5 px-4 text-base text-ink transition duration-200 ease-out placeholder:text-faint hover:border-white/20 focus:border-accent focus:bg-white/8 focus:outline-none disabled:opacity-50'
  }
})
export class FieldDirective {}

/** Shared look for native selects: `<select uiSelect>`. The open list is styled in styles.css (`.ui-select`) */
@Directive({
  selector: 'select[uiSelect]',
  host: {
    class:
      'ui-select h-10 rounded-xl border border-line appearance-none bg-surface bg-[url(/assets/images/caret-down.svg)] bg-[size:0.875rem] bg-[position:right_0.75rem_center] bg-no-repeat pr-9 pl-3.5 text-sm font-medium text-ink transition duration-200 ease-out hover:border-white/20 hover:bg-raised'
  }
})
export class SelectDirective {}

/** Shared look for checkboxes: `<input type="checkbox" uiCheckbox>` */
@Directive({
  selector: 'input[uiCheckbox]',
  host: {
    class:
      'size-5 shrink-0 cursor-pointer appearance-none rounded-md border border-white/25 bg-white/5 bg-center bg-no-repeat transition duration-200 ease-out hover:border-white/45 checked:border-brand-bright checked:bg-brand checked:bg-[url(/assets/images/check.svg)]'
  }
})
export class CheckboxDirective {}
