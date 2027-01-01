import { Directive, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger' | 'light';

const BASE =
  'inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-[0.9375rem] font-medium whitespace-nowrap transition duration-200 ease-out select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:pointer-events-none aria-busy:opacity-70';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-bright',
  secondary: 'bg-white/8 text-ink hover:bg-white/14',
  quiet: 'text-soft hover:bg-white/8 hover:text-ink',
  danger: 'bg-bad/12 text-bad hover:bg-bad/20',
  light: 'bg-white text-ground hover:bg-white/90'
};

/** Shared button look: `<button uiButton="secondary">` */
@Directive({
  selector: '[uiButton]',
  host: { '[class]': 'classes()' }
})
export class ButtonDirective {
  public readonly uiButton = input<ButtonVariant | ''>('');
  protected readonly classes = computed(() => `${BASE} ${VARIANTS[this.uiButton() || 'primary']}`);
}
