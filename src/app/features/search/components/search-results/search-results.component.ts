import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, startWith, switchMap } from 'rxjs';

import { SearchService } from '@features/search/services/search/search.service';
import { SearchResponse, Torrent } from '@features/search/models/torrent.interface';
import { SortColumn, SortService } from '@features/search/services/sort/sort.service';
import { TorrentFileDownloadService } from '@features/search/services/torrent-file-download/torrent-file-download.service';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { TorrentLogoPipe } from '@shared/pipes/torrent-logo.pipe';
import { TorrentSourcePipe } from '@shared/pipes/torrent-source.pipe';
import { SearchHelpComponent } from '@features/search/components/help/search-help.component';
import { SearchBarSearchComponent } from '@features/search/components/search-bar-search/search-bar-search.component';
import { ToastService } from '@core/services/toast/toast.service';
import { PaginationComponent } from '@shared/components/pagination/pagination.component';
import { IconComponent } from '@shared/components/icon/icon.component';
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
    LoadingSpinnerComponent,
    TorrentLogoPipe,
    TorrentSourcePipe,
    DatePipe,
    IconComponent,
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
  private readonly toastService = inject(ToastService);
  private readonly torrentFileDownloadService = inject(TorrentFileDownloadService);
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

  protected readonly torrents = computed(() =>
    this.sortService.sort(this.search().torrents, this.sort())
  );
  // All results arrive together, so paging and sorting do not need new requests
  protected readonly pageCount = computed(() => Math.ceil(this.torrents().length / PAGE_SIZE));
  protected readonly page = computed(() => {
    const page = parseInt(this.params().get('page') ?? '') || 1;
    return Math.max(1, Math.min(page, this.pageCount()));
  });
  protected readonly visibleTorrents = computed(() =>
    this.torrents().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE)
  );
  protected readonly countLabel = computed(() => {
    const count = this.torrents().length;
    return `${count} ${plural(count, 'rezultat', 'rezultata', 'rezultati', 'rezultatov')}`;
  });

  // The row and not its link: several rows can have the same magnet link
  protected readonly copied = signal<Torrent | null>(null);
  protected readonly downloading = signal<Torrent | null>(null);
  protected readonly skeleton = Array.from({ length: 8 }, (_, i) => i);
  protected readonly columns: { id: SortColumn; label: string; class: string }[] = [
    { id: 'name', label: 'Datoteka', class: 'text-left' },
    { id: 'size', label: 'Velikost', class: 'w-28 text-right' },
    { id: 'seed', label: 'Seeds', class: 'w-24 text-right' },
    { id: 'peer', label: 'Peers', class: 'w-24 text-right' }
  ];

  protected retry(): void {
    this.attempt.update((attempt) => attempt + 1);
  }

  protected ariaSort(column: SortColumn): 'ascending' | 'descending' | null {
    if (this.sort() === `${column}-asc`) return 'ascending';
    if (this.sort() === `${column}-desc`) return 'descending';
    return null;
  }

  protected sortBy(column: SortColumn): void {
    // Names start at A, numbers start with the largest
    const first = column === 'name' ? 'asc' : 'desc';
    const second = first === 'asc' ? 'desc' : 'asc';
    const direction = this.sort() === `${column}-${first}` ? second : first;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { sort: `${column}-${direction}`, page: null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  protected sourceUrl(source: string): string | null {
    switch (source) {
      case 'thepiratebay':
        return 'https://thepiratebay.org/';
      case 'yts':
        return 'https://yts.pw/';
      case 'eztv':
        return 'https://eztvx.to/';
      case 'nyaa':
        return 'https://nyaa.si/';
      case 'limetorrents':
        return 'https://www.limetorrents.fun/';
      case 'torrentscsv':
        return 'https://torrents-csv.com/';
      default:
        return null;
    }
  }

  protected displaySePe(value: string | number): string {
    const count = parseInt(String(value));
    return isNaN(count) ? '?' : String(count);
  }

  /** More seeds means a faster and more reliable download. */
  protected seedColor(value: string | number): string {
    const count = parseInt(String(value));
    if (isNaN(count)) return 'text-faint';
    if (count === 0) return 'text-bad';
    return count < 10 ? 'text-warn' : 'text-good';
  }

  /** Providers return dates in different formats, some of them not parsable */
  protected toDate(value: string): Date | null {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  protected async copy(torrent: Torrent): Promise<void> {
    try {
      await navigator.clipboard.writeText(torrent.url);
    } catch {
      this.toastService.showError('Kopiranje magnet linka ni uspelo');
      return;
    }
    this.copied.set(torrent);
    setTimeout(() => {
      if (this.copied() === torrent) this.copied.set(null);
    }, 1500);
  }

  protected download(torrent: Torrent): void {
    if (this.downloading()) return;
    this.downloading.set(torrent);
    this.torrentFileDownloadService
      .downloadTorrentFile(torrent.url)
      .pipe(finalize(() => this.downloading.set(null)))
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${torrent.title}.torrent`;
          a.click();
          window.URL.revokeObjectURL(url);
        },
        error: (error: HttpErrorResponse) => {
          this.toastService.showError(
            error.status === 429
              ? 'Preveč prenosov naenkrat. Počakajte minuto ali se prijavite.'
              : 'Prosimo uporabite magnet link',
            'Prenos .torrent datoteke ni uspel'
          );
        }
      });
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
