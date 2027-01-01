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

  protected readonly source = computed(() => this.params().get('source') ?? 'All');
  protected readonly category = computed(() => this.params().get('category') ?? 'All');
  protected readonly sort = computed(() => this.params().get('sort') ?? 'default');

  protected readonly providers = computed(() => ['All', ...Object.keys(this.torrentCategories())]);
  protected readonly categories = computed(() => this.torrentCategories()[this.source()] ?? []);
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
    { value: 'name-desc', label: 'Ime Ž–A' },
    { value: 'uploader-asc', label: 'Vir A–Ž' },
    { value: 'uploader-desc', label: 'Vir Ž–A' }
  ];

  protected setSource(source: string): void {
    // Categories differ between providers
    this.update({ source: source === 'All' ? null : source, category: null });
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
      .getRandomRecommendation()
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
