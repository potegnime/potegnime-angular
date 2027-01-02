import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, catchError, map, of, startWith, switchMap } from 'rxjs';

import {
  Origin,
  Resolution,
  bestPick,
  filterTorrents
} from '@features/search/helpers/torrent-info';
import { SearchService } from '@features/search/services/search/search.service';
import { SearchResponse, Torrent } from '@features/search/models/torrent.interface';
import { SortService } from '@features/search/services/sort/sort.service';
import { TorrentTableComponent } from '@features/search/components/torrent-table/torrent-table.component';
import { SearchHelpComponent } from '@features/search/components/help/search-help.component';
import { SearchBarSearchComponent } from '@features/search/components/search-bar-search/search-bar-search.component';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { plural } from '@shared/helpers/plural';
import { ButtonDirective } from '@shared/ui/button.directive';

interface SearchState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  torrents: Torrent[];
  message?: string;
}

const PAGE_SIZE = 25;

const IDLE: SearchState = { status: 'idle', torrents: [] };
const LOADING: SearchState = { status: 'loading', torrents: [] };

@Component({
  selector: 'app-search-results',
  templateUrl: './search-results.component.html',
  imports: [
    SearchBarSearchComponent,
    SearchHelpComponent,
    TorrentTableComponent,
    PaginationComponent,
    ButtonDirective
  ],
  // Fills the page, so the help stays at the bottom
  host: { class: 'flex flex-1 flex-col' }
})
export class SearchResultsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly searchService = inject(SearchService);
  private readonly sortService = inject(SortService);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap
  });
  private readonly attempt = signal(0);

  protected readonly query = computed(() => this.params().get('q')?.trim() ?? '');
  protected readonly sort = computed(() => this.params().get('sort') ?? 'default');

  // Sorting happens in the browser, so it is not a part of the request
  private readonly request = computed(
    () => ({
      query: this.query(),
      category: this.params().get('category'),
      source: this.params().get('source'),
      limit: null,
      attempt: this.attempt()
    }),
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) }
  );

  protected readonly search = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ attempt, ...request }): Observable<SearchState> => {
        if (!request.query) return of(IDLE);
        return this.searchService.searchTorrents(request).pipe(
          map((response): SearchState => ({
            status: 'ready',
            torrents: this.sortService.rank(this.flatten(response), request.query)
          })),
          catchError((error: HttpErrorResponse) => of(this.toErrorState(error))),
          startWith(LOADING)
        );
      })
    ),
    { initialValue: this.query() ? LOADING : IDLE }
  );

  private readonly filtered = computed(() =>
    filterTorrents(this.search().torrents, {
      quality: this.params().get('quality') as Resolution | null,
      origin: this.params().get('origin') as Origin | null,
      maxSize: Number(this.params().get('size')) || null
    })
  );
  protected readonly best = computed(() => bestPick(this.filtered(), this.query()));
  protected readonly torrents = computed(() => {
    const torrents = this.sortService.sort(this.filtered(), this.sort());
    const best = this.best();
    // Only the default order is ours to change
    if (!best || this.sort() !== 'default') return torrents;
    return [best, ...torrents.filter((torrent) => torrent !== best)];
  });
  // All results arrive together, so paging and sorting do not need new requests
  protected readonly pageCount = computed(() => Math.ceil(this.torrents().length / PAGE_SIZE));
  protected readonly page = computed(() => {
    const page = parseInt(this.params().get('page') ?? '') || 1;
    return Math.max(1, Math.min(page, this.pageCount()));
  });
  protected readonly visibleTorrents = computed(() =>
    this.torrents().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE)
  );
  protected readonly countLabel = computed(() => this.label(this.torrents().length));
  protected readonly hiddenLabel = computed(
    () => `Brez filtrov: ${this.label(this.search().torrents.length)}.`
  );

  protected readonly skeleton = Array.from({ length: 8 }, (_, i) => i);
  protected retry(): void {
    this.attempt.update((attempt) => attempt + 1);
  }

  protected sortBy(sort: string): void {
    this.setParams({ sort });
  }

  protected clearFilters(): void {
    this.setParams({ quality: null, origin: null, size: null });
  }

  private setParams(queryParams: Record<string, string | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...queryParams, page: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
      // Still the same page, so it stays where it is
      scroll: 'manual'
    });
  }

  private label(count: number): string {
    return `${count} ${plural(count, 'rezultat', 'rezultata', 'rezultati', 'rezultatov')}`;
  }

  private flatten(response: SearchResponse): Torrent[] {
    return Object.entries(response).flatMap(([source, torrents]) =>
      torrents.map((torrent) => ({ ...torrent, source: source.toLowerCase() }))
    );
  }

  private toErrorState(error: HttpErrorResponse): SearchState {
    // 404 means the search worked, but found nothing
    if (error.status === 404) return { status: 'ready', torrents: [] };

    let message = 'Iskanje ni uspelo. Poskusite znova.';
    if (error.status === 503)
      message = 'Storitev trenutno ni na voljo. Poskusite znova čez nekaj minut.';
    else if (error.status === 429)
      message = 'Preveč iskanj naenkrat. Počakajte minuto ali se prijavite.';
    else if (error.status === 400 && error.error?.errorCode == 1 && error.error.message) {
      message = error.error.message;
    }
    return { status: 'error', torrents: [], message };
  }
}
