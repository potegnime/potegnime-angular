import { Component, booleanAttribute, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ToastService } from '@core/services/toast/toast.service';
import { IconComponent } from '@shared/components/icon/icon.component';

@Component({
  selector: 'app-search-bar',
  templateUrl: './search-bar.component.html',
  imports: [IconComponent],
  host: { class: 'block', role: 'search' }
})
export class SearchBarComponent {
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);

  /** The big field used on the home and search pages */
  public readonly large = input(false, { transform: booleanAttribute });

  protected readonly query = signal('');

  constructor() {
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => this.query.set(params.get('q') ?? ''));
  }

  protected onSearch(event: Event): void {
    event.preventDefault();
    const q = this.query().trim();
    if (!q) {
      this.toastService.showWarning('Vnesite izraz za iskanje');
      return;
    }
    // On the search page this keeps the selected source, category and sort
    this.router.navigate(['/search'], {
      queryParams: { q, page: null },
      queryParamsHandling: 'merge'
    });
  }
}
