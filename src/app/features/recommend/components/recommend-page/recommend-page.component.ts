import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { MovieCardComponent } from '@shared/components/movie-card/movie-card.component';
import {
  SegmentedComponent,
  SegmentedOption
} from '@shared/components/segmented/segmented.component';
import { SlidingPillComponent } from '@shared/components/sliding-pill/sliding-pill.component';
import { countryName, flagUrl } from '@shared/helpers/countries';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import {
  ExploreLanguage,
  ExploreService,
  ExploreType
} from '@shared/services/explore/explore.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { SelectDirective } from '@shared/ui/field.directive';

// Countries with enough cinema releases on TMDB. Slovenia first, the rest in alphabetical order.
const REGION_CODES = 'AT AU CA CZ DE ES FR GB HR HU IN IT JP KR NL PL RS SE US'.split(' ');
// The official names are too long for the field
const SHORT_NAMES: Record<string, string> = { US: 'ZDA', GB: 'Velika Britanija' };
const REGIONS = [
  { code: 'SI', name: countryName('SI') },
  ...REGION_CODES.map((code) => ({ code, name: SHORT_NAMES[code] ?? countryName(code) })).sort(
    (a, b) => a.name.localeCompare(b.name, 'sl')
  )
];

type Sections = Record<ExploreType, TmdbMovieResponse[]>;

@Component({
  selector: 'app-recommend-page',
  templateUrl: './recommend-page.component.html',
  imports: [
    RouterLink,
    MovieCardComponent,
    SegmentedComponent,
    SlidingPillComponent,
    ButtonDirective,
    SelectDirective
  ]
})
export class RecommendPageComponent {
  private readonly exploreService = inject(ExploreService);
  private readonly ambient = inject(AmbientService);

  // Same order as the links in the header (NavComponent): Razišči, Trending, Kmalu v kinu
  protected readonly sections: { id: string; type: ExploreType; label: string }[] = [
    { id: 'popular', type: 'popular', label: 'Popularno' },
    { id: 'nowPlaying', type: 'now_playing', label: 'Zdaj v kinu' },
    { id: 'topRated', type: 'top_rated', label: 'Najbolj ocenjeno' },
    { id: 'trendingMovie', type: 'trending_movie', label: 'Trending filmi' },
    { id: 'trendingTv', type: 'trending_tv', label: 'Trending TV' },
    { id: 'upcoming', type: 'upcoming', label: 'Kmalu v kinu' }
  ];
  protected readonly skeleton = Array.from({ length: 12 }, (_, i) => i);

  protected readonly languages: SegmentedOption<ExploreLanguage>[] = [
    { value: 'en-US', label: 'Angleško' },
    { value: 'sl-SI', label: 'Slovensko' }
  ];
  protected readonly regions = REGIONS;
  protected readonly flagUrl = flagUrl;

  protected readonly language = signal<ExploreLanguage>('en-US');
  protected readonly region = signal(REGIONS[0].code);
  private readonly attempt = signal(0);

  private readonly sectionId = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => params.get('s')))
  );
  protected readonly active = computed(
    () => this.sections.find((section) => section.id === this.sectionId()) ?? this.sections[0]
  );

  // All sections arrive together, so switching between them is instant
  private readonly request = computed(() => ({
    language: this.language(),
    region: this.region(),
    attempt: this.attempt()
  }));
  private readonly data = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ language, region }) =>
        this.exploreService
          .explore(
            this.sections.map((section) => section.type),
            language,
            1,
            region
          )
          .pipe(
            map((sections: Sections) => ({ state: 'ready' as const, sections })),
            catchError(() => of({ state: 'error' as const, sections: null })),
            startWith({ state: 'loading' as const, sections: null })
          )
      )
    ),
    { initialValue: { state: 'loading' as const, sections: null } }
  );

  protected readonly state = computed(() => this.data().state);
  protected readonly movies = computed(() => this.data().sections?.[this.active().type] ?? []);

  constructor() {
    effect(() => {
      const first = this.movies()[0];
      if (first) untracked(() => this.ambient.show(first.imageUrl));
    });
  }

  protected retry(): void {
    this.attempt.update((attempt) => attempt + 1);
  }
}
