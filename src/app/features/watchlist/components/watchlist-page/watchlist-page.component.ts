import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Observable, catchError, map, of, startWith, switchMap, timer } from 'rxjs';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { WatchlistItem } from '@models/watchlist-item.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { MovieCardComponent } from '@shared/components/movie-card/movie-card.component';
import {
  SegmentedComponent,
  SegmentedOption
} from '@shared/components/segmented/segmented.component';
import { isUpcoming } from '@shared/helpers/release-date';
import { WatchlistService } from '@shared/services/watchlist/watchlist.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { FieldDirective, SelectDirective } from '@shared/ui/field.directive';

type Tab = 'todo' | 'watched';
type Sort = 'added' | 'title' | 'release';

interface SearchState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  results: TmdbMovieResponse[];
}

const SEARCH_DELAY_MS = 300;

@Component({
  selector: 'app-watchlist-page',
  templateUrl: './watchlist-page.component.html',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    IconComponent,
    MovieCardComponent,
    SegmentedComponent,
    ButtonDirective,
    FieldDirective,
    SelectDirective
  ]
})
export class WatchlistPageComponent {
  protected readonly watchlist = inject(WatchlistService);
  private readonly router = inject(Router);

  protected readonly skeleton = Array.from({ length: 6 }, (_, i) => i);
  protected readonly grid =
    'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';

  protected readonly panel =
    'min-w-0 transition duration-300 ease-out motion-reduce:transition-none starting:opacity-0';

  protected readonly tab = signal<Tab>('todo');
  protected readonly tabs = computed<SegmentedOption<Tab>[]>(() => {
    const { todo, watched } = this.watchlist;
    return [
      { value: 'todo', label: `Za ogled · ${todo().length}` },
      { value: 'watched', label: `Ogledano · ${watched().length}` }
    ];
  });

  protected readonly sort = signal<Sort>('added');
  protected readonly sorts: { value: Sort; label: string }[] = [
    { value: 'added', label: 'Zadnje dodano' },
    { value: 'title', label: 'Po abecedi' },
    { value: 'release', label: 'Najnovejše' }
  ];
  protected readonly todo = computed(() => this.sorted(this.watchlist.todo()));
  protected readonly watched = computed(() => this.sorted(this.watchlist.watched()));

  protected readonly query = signal('');
  private readonly term = computed(() => this.query().trim());
  protected readonly search = toSignal(
    toObservable(this.term).pipe(
      switchMap((term): Observable<SearchState> => {
        if (!term) return of({ status: 'idle', results: [] });
        // switchMap drops the timer on the next key, so only the last text is sent
        return timer(SEARCH_DELAY_MS).pipe(
          switchMap(() => this.watchlist.search(term)),
          map((results): SearchState => ({ status: 'ready', results })),
          catchError(() => of<SearchState>({ status: 'error', results: [] })),
          startWith<SearchState>({ status: 'loading', results: [] })
        );
      })
    ),
    { initialValue: { status: 'idle', results: [] } as SearchState }
  );

  /** For evenings without an idea: torrents of a random title from the list */
  protected pickRandom(): void {
    const todo = this.watchlist.todo();
    // Titles that are not out yet rarely have torrents
    const released = todo.filter((item) => !isUpcoming(item.releaseDate));
    const items = released.length ? released : todo;
    const { title } = items[Math.floor(Math.random() * items.length)];
    this.router.navigate(['/search'], { queryParams: { q: title } });
  }

  private sorted(items: WatchlistItem[]): WatchlistItem[] {
    switch (this.sort()) {
      case 'title':
        return [...items].sort((a, b) => a.title.localeCompare(b.title, 'sl'));
      case 'release':
        return [...items].sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''));
      default:
        return items;
    }
  }
}
