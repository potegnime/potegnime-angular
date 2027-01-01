import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  signal
} from '@angular/core';

/**
 * Background of the chosen option in a picker, slides over when the choice changes.
 * Put it first in a `relative` container and mark the chosen option with `data-active`.
 */
@Component({
  selector: 'app-sliding-pill',
  template: '',
  host: {
    'aria-hidden': 'true',
    class:
      'pointer-events-none absolute top-0 left-0 rounded-full transition-[translate,width] duration-300 ease-out motion-reduce:transition-none',
    // Hidden until measured, so that it does not slide in on page load
    '[style.display]': "box() ? 'block' : 'none'",
    '[style.translate]': 'box()?.translate',
    '[style.width.px]': 'box()?.width',
    '[style.height.px]': 'box()?.height'
  }
})
export class SlidingPillComponent {
  /** The chosen value, a change moves the pill */
  public readonly current = input.required<unknown>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly box = signal<{ translate: string; width: number; height: number } | null>(
    null
  );

  constructor() {
    const observer = new ResizeObserver(() => this.place());
    let observed: HTMLElement | null = null;
    afterRenderEffect(() => {
      this.current();
      // The option changes size when the font loads
      const option = this.findOption();
      if (observed) observer.unobserve(observed);
      if (option) observer.observe(option);
      observed = option;
      this.place();
    });
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }

  private place(): void {
    const option = this.findOption();
    this.box.set(
      option && {
        translate: `${option.offsetLeft}px ${option.offsetTop}px`,
        width: option.offsetWidth,
        height: option.offsetHeight
      }
    );
  }

  private findOption(): HTMLElement | null {
    return this.host.parentElement?.querySelector<HTMLElement>('[data-active]') ?? null;
  }
}
