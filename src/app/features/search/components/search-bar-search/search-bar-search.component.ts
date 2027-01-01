import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';

import { SearchService } from '@features/search/services/search/search.service';
import { TorrentCategories } from '@features/search/models/torrent-categories.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { TorrentLogoPipe } from '@shared/pipes/torrent-logo.pipe';
import { TorrentSourcePipe } from '@shared/pipes/torrent-source.pipe';
import { ExploreService } from '@shared/services/explore/explore.service';
import { ButtonDirective } from '@shared/ui/button.directive';
import { SelectDirective } from '@shared/ui/field.directive';

/** Search field with filters. The URL holds all state, so every search can be shared and reloaded. */
@Component({
  selector: 'app-search-bar-search',
  templateUrl: './search-bar-search.component.html',
  imports: [
    SearchBarComponent,
    IconComponent,
    LoadingSpinnerComponent,
    TorrentLogoPipe,
    TorrentSourcePipe,
    ButtonDirective,
    SelectDirective
  ]
})
export class SearchBarSearchComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly searchService = inject(SearchService);
  private readonly exploreService = inject(ExploreService);

  private readonly params = toSignal(this.route.queryParamMap, {
    initialValue: this.route.snapshot.queryParamMap
  });
  private readonly torrentCategories = toSignal(this.searchService.getCategories(), {
    initialValue: {} as TorrentCategories
  });

  /** Chosen sources, empty means all of them */
  protected readonly sources = computed(() => {
    const chosen = (this.params().get('source') ?? '').toLowerCase().split(',');
    return this.providers().filter((provider) => chosen.includes(provider.toLowerCase()));
  });
  protected readonly category = computed(() => this.params().get('category') ?? 'All');
  protected readonly sort = computed(() => this.params().get('sort') ?? 'default');

  protected readonly providers = computed(() => Object.keys(this.torrentCategories()));
  /** Every source has its own categories, so there is a choice only with a single one */
  protected readonly categories = computed(() => {
    const sources = this.sources();
    return sources.length === 1 ? this.torrentCategories()[sources[0]] : [];
  });
  protected readonly isLoadingRandom = signal(false);

  protected readonly sortOptions = [
    { value: 'default', label: 'Privzeto' },
    { value: 'seed-desc', label: 'Največ seedov' },
    { value: 'seed-asc', label: 'Najmanj seedov' },
    { value: 'peer-desc', label: 'Največ peerov' },
    { value: 'peer-asc', label: 'Najmanj peerov' },
    { value: 'date-desc', label: 'Najnovejše' },
    { value: 'date-asc', label: 'Najstarejše' },
    { value: 'size-desc', label: 'Največje' },
    { value: 'size-asc', label: 'Najmanjše' },
    { value: 'name-asc', label: 'Ime A–Ž' },
    { value: 'name-desc', label: 'Ime Ž–A' }
  ];

  protected readonly filters = computed(() => [
    {
      param: 'quality',
      label: 'Kakovost',
      icon: 'film' as const,
      value: this.params().get('quality') ?? '',
      options: [
        { value: '', label: 'Vsa kakovost' },
        { value: '2160p', label: '4K (2160p)' },
        { value: '1080p', label: '1080p' },
        { value: '720p', label: '720p' },
        { value: 'sd', label: 'Nižja' }
      ]
    },
    {
      param: 'origin',
      label: 'Posnetek',
      icon: 'camera' as const,
      value: this.params().get('origin') ?? '',
      options: [
        { value: '', label: 'Vsi posnetki' },
        { value: 'bluray', label: 'Blu-ray' },
        { value: 'web', label: 'Splet (WEB)' },
        { value: 'tv', label: 'Televizija' },
        { value: 'cinema', label: 'Iz kina (CAM)' }
      ]
    },
    {
      param: 'size',
      label: 'Velikost',
      icon: 'download' as const,
      value: this.params().get('size') ?? '',
      options: [
        { value: '', label: 'Vse velikosti' },
        { value: '2', label: 'Do 2 GB' },
        { value: '5', label: 'Do 5 GB' },
        { value: '10', label: 'Do 10 GB' },
        { value: '20', label: 'Do 20 GB' }
      ]
    }
  ]);

  protected setFilter(param: string, value: string): void {
    this.update({ [param]: value || null });
  }

  protected toggleSource(source: string): void {
    const current = this.sources();
    const sources = this.providers().filter(
      (provider) => current.includes(provider) !== (provider === source)
    );
    // Everything chosen is the same as no choice
    this.setSources(sources.length === this.providers().length ? [] : sources);
  }

  protected setSources(sources: string[]): void {
    // Categories differ between providers
    this.update({ source: sources.join(',') || null, category: null });
  }

  protected setCategory(category: string): void {
    this.update({ category: category === 'All' ? null : category });
  }

  protected setSort(sort: string): void {
    this.update({ sort: sort === 'default' ? null : sort });
  }

  protected searchRandomTitle(): void {
    this.isLoadingRandom.set(true);
    this.exploreService
      .getRandomTitle()
      .pipe(finalize(() => this.isLoadingRandom.set(false)))
      .subscribe({
        next: (response) => this.update({ q: response.name }),
        // HttpApiService already shows the error
        error: () => undefined
      });
  }

  private update(queryParams: Record<string, string | null>): void {
    // Other results, so start on the first page again
    this.router.navigate(['/search'], {
      queryParams: { ...queryParams, page: null },
      queryParamsHandling: 'merge'
    });
  }

  protected translate(string: string): string {
    switch (string) {
      case 'All':
        return 'Vse';
      case 'Movies':
        return 'Filmi';
      case 'Audio':
        return 'Avdio';
      case 'Video':
        return 'Video';
      case 'Apps':
      case 'App':
      case 'Applications':
        return 'Aplikacije';
      case 'Games':
        return 'Igre';
      case 'Music':
        return 'Glasba';
      case 'Books':
        return 'Knjige';
      case 'Documentaries':
        return 'Dokumentarci';
      case 'XXX':
      case 'Adult':
      case 'Porn':
        return 'XXX';
      case 'Other':
        return 'Ostalo';
      default:
        return string;
    }
  }
}
