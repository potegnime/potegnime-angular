import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, catchError, map, of, startWith, switchMap } from 'rxjs';

import { MovieShelfComponent } from '@features/home/components/movie-shelf/movie-shelf.component';
import { TorrentTableComponent } from '@features/search/components/torrent-table/torrent-table.component';
import { TrailerComponent } from '@features/title/components/trailer/trailer.component';
import { bestPick, ofTitle } from '@features/search/helpers/torrent-info';
import { Torrent } from '@features/search/models/torrent.interface';
import { SearchService } from '@features/search/services/search/search.service';
import { SortService } from '@features/search/services/sort/sort.service';
import { Episode, TitleDetails } from '@models/title-details.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { formatDate, isUpcoming } from '@shared/helpers/release-date';
import { tmdbImage } from '@shared/helpers/tmdb-image';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { ExploreService } from '@shared/services/explore/explore.service';
import { WatchlistService } from '@shared/services/watchlist/watchlist.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { SelectDirective } from '@shared/ui/field.directive';

interface TitleState {
  status: 'loading' | 'ready' | 'missing' | 'error';
  title?: TitleDetails;
}

interface TorrentState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  torrents: Torrent[];
  message?: string;
}

interface TorrentRequest {
  title: string;
  /** Year of a movie, S02 or S02E03 of a series */
  extra: string;
  attempt: number;
}

const MAX_TORRENTS = 10;
const NEW_EPISODE_DAYS = 60;

const pad = (value: number): string => String(value).padStart(2, '0');
const sameValue = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Page of a movie or series: what it is about and its torrents. Season and episode are in the URL. */
@Component({
  selector: 'app-title-page',
  templateUrl: './title-page.component.html',
  imports: [
    RouterLink,
    IconComponent,
    MovieShelfComponent,
    TorrentTableComponent,
    TrailerComponent,
    ButtonDirective,
    SelectDirective
  ]
})
export class TitlePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly exploreService = inject(ExploreService);
  private readonly searchService = inject(SearchService);
  private readonly sortService = inject(SortService);
  private readonly ambient = inject(AmbientService);
  protected readonly watchlist = inject(WatchlistService);

  protected readonly image = tmdbImage;
  protected readonly formatDate = formatDate;
  protected readonly skeleton = Array.from({ length: 5 }, (_, i) => i);

  private readonly type = this.route.snapshot.parent!.data['type'] as TitleDetails['type'];
  private readonly id = toSignal(
    this.route.paramMap.pipe(map((params) => Number(params.get('id')))),
    {
      requireSync: true
    }
  );
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly titleAttempt = signal(0);
  private readonly torrentAttempt = signal(0);

  protected readonly state = toSignal(
    toObservable(computed(() => ({ id: this.id(), attempt: this.titleAttempt() }))).pipe(
      switchMap(({ id }): Observable<TitleState> => {
        if (!Number.isInteger(id) || id < 1) return of({ status: 'missing' });
        return this.exploreService.getTitle(this.type, id).pipe(
          map((title): TitleState => ({ status: 'ready', title })),
          catchError((error: HttpErrorResponse) =>
            of<TitleState>({ status: error.status === 404 ? 'missing' : 'error' })
          ),
          startWith<TitleState>({ status: 'loading' })
        );
      })
    ),
    { initialValue: { status: 'loading' } as TitleState }
  );
  protected readonly title = computed(() => this.state().title);

  protected readonly meta = computed(() => {
    const title = this.title();
    if (!title) return '';
    const { runtime, seasons, releaseDate, genres } = title;
    return [
      releaseDate?.slice(0, 4),
      runtime &&
        (runtime < 60 ? `${runtime} min` : `${Math.floor(runtime / 60)} h ${runtime % 60} min`),
      seasons.length && `Sezone: ${seasons.length}`,
      genres.slice(0, 3).join(', ')
    ]
      .filter(Boolean)
      .join(' · ');
  });
  protected readonly rating = computed(
    () => this.title()?.rating?.toFixed(1).replace('.', ',') ?? null
  );
  protected readonly isUpcoming = computed(() => isUpcoming(this.title()?.releaseDate));
  protected readonly isSaved = computed(() => {
    const title = this.title();
    return !!title && this.watchlist.has(title);
  });

  // The newest episode is what people look for while a series is running, otherwise they start with the first season
  private readonly isRunning = computed(() => {
    const aired = this.title()?.lastAirDate;
    return !!aired && Date.now() - Date.parse(aired) < NEW_EPISODE_DAYS * 24 * 60 * 60 * 1000;
  });
  protected readonly season = computed(() => {
    const title = this.title();
    if (!title?.seasons.length) return null;
    const wanted = Number(this.params().get('s'));
    if (title.seasons.includes(wanted)) return wanted;
    return this.isRunning() && title.lastSeason ? title.lastSeason : title.seasons[0];
  });
  /** null is the whole season */
  protected readonly episode = computed(() => {
    const params = this.params();
    if (params.has('s')) return Number(params.get('e')) || null;
    return this.isRunning() ? (this.title()?.lastEpisode ?? null) : null;
  });
  protected readonly episodes = toSignal(
    toObservable(
      computed(() => ({ id: this.id(), season: this.season() }), { equal: sameValue })
    ).pipe(
      switchMap(({ id, season }) =>
        season === null
          ? of<Episode[]>([])
          : this.exploreService.getSeason(id, season).pipe(
              catchError(() => of<Episode[]>([])),
              startWith<Episode[]>([])
            )
      )
    ),
    { initialValue: [] as Episode[] }
  );
  protected readonly airedEpisodes = computed(() =>
    this.episodes().filter(({ airDate }) => airDate && !isUpcoming(airDate))
  );

  /** null while there is nothing to search for */
  private readonly request = computed(
    (): TorrentRequest | null => {
      const title = this.title();
      if (!title || this.isUpcoming()) return null;
      const season = this.season();
      const episode = this.episode();
      let extra = title.type === 'movie' ? (title.releaseDate?.slice(0, 4) ?? '') : '';
      if (season) extra = `S${pad(season)}${episode ? `E${pad(episode)}` : ''}`;
      return { title: title.title, extra, attempt: this.torrentAttempt() };
    },
    { equal: sameValue }
  );
  protected readonly query = computed(() => {
    const request = this.request();
    return request ? `${request.title} ${request.extra}`.trim() : (this.title()?.title ?? '');
  });

  protected readonly search = toSignal(
    toObservable(this.request).pipe(
      switchMap((request): Observable<TorrentState> => {
        if (!request) return of({ status: 'idle', torrents: [] });
        const query = `${request.title} ${request.extra}`.trim();
        return this.searchService
          .searchTorrents({ query, category: null, source: null, limit: null })
          .pipe(
            map((response): TorrentState => {
              const all = Object.entries(response).flatMap(([source, torrents]) =>
                torrents.map((torrent) => ({ ...torrent, source }))
              );
              const torrents = ofTitle(all, request.title, request.extra);
              return { status: 'ready', torrents: this.sortService.rank(torrents, query) };
            }),
            catchError((error: HttpErrorResponse) => of(this.toErrorState(error))),
            startWith<TorrentState>({ status: 'loading', torrents: [] })
          );
      })
    ),
    { initialValue: { status: 'idle', torrents: [] } as TorrentState }
  );
  protected readonly sort = signal('default');
  protected readonly best = computed(() => bestPick(this.search().torrents, this.query()));
  protected readonly torrents = computed(() => {
    const { torrents } = this.search();
    const sort = this.sort();
    const best = this.best();
    if (sort !== 'default') return this.sortService.sort(torrents, sort).slice(0, MAX_TORRENTS);
    return (best ? [best, ...torrents.filter((torrent) => torrent !== best)] : torrents).slice(
      0,
      MAX_TORRENTS
    );
  });

  protected readonly subtitles = computed(() => {
    const title = this.title();
    if (!title) return [];
    const imdb = title.imdbId?.replace(/^tt0*/, '');
    return [
      {
        label: 'titlovi.com',
        url: `https://titlovi.com/titlovi/?prijevod=${encodeURIComponent(title.title)}&jezikSelectedValues=slovenski`
      },
      ...(imdb
        ? [
            {
              label: 'opensubtitles.org',
              url: `https://www.opensubtitles.org/sl/search/sublanguageid-slv/imdbid-${imdb}`
            }
          ]
        : [])
    ];
  });

  constructor() {
    effect(() => this.ambient.show(this.title()?.imageUrl));
  }

  protected setSeason(season: string): void {
    this.setParams({ s: season, e: null });
  }

  protected setEpisode(episode: string): void {
    this.setParams({ s: String(this.season()), e: episode || null });
  }

  protected retryTitle(): void {
    this.titleAttempt.update((attempt) => attempt + 1);
  }

  protected retryTorrents(): void {
    this.torrentAttempt.update((attempt) => attempt + 1);
  }

  private setParams(queryParams: Record<string, string | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true,
      // Still the same page, so it stays where it is
      scroll: 'manual'
    });
  }

  private toErrorState(error: HttpErrorResponse): TorrentState {
    // 404 means the search worked, but found nothing
    if (error.status === 404) return { status: 'ready', torrents: [] };
    return {
      status: 'error',
      torrents: [],
      message:
        error.status === 429
          ? 'Preveč iskanj naenkrat. Počakajte minuto ali se prijavite.'
          : 'Torrentov trenutno ne moremo naložiti.'
    };
  }
}
