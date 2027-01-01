import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconComponent } from '@shared/components/icon/icon.component';

/** Links to pages of a list. The page is in the URL (`?page=2`), so it can be shared and the back button works. */
@Component({
  selector: 'app-pagination',
  templateUrl: './pagination.component.html',
  imports: [RouterLink, IconComponent]
})
export class PaginationComponent {
  public readonly page = input.required<number>();
  public readonly pageCount = input.required<number>();

  /** First, last and pages around the current one. `null` is a gap. */
  protected readonly items = computed(() => {
    const [page, count] = [this.page(), this.pageCount()];
    const pages = Array.from({ length: count }, (_, i) => i + 1).filter(
      (n) => n === 1 || n === count || Math.abs(n - page) <= 1
    );
    return pages.flatMap((n, i) => {
      const skipped = n - (pages[i - 1] ?? 0) - 1;
      // A gap of one page is not worth hiding
      if (skipped === 1) return [n - 1, n];
      return skipped > 1 ? [null, n] : [n];
    });
  });

  protected readonly step =
    'inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-3 text-[0.9375rem] font-medium tabular-nums transition-colors';

  /** The first page has no parameter, so that there is only one URL for it */
  protected params(page: number): { page: number | null } {
    return { page: page === 1 ? null : page };
  }
}
