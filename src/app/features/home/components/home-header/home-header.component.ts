import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { ToastService } from '@core/services/toast/toast.service';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { LoadingSpinnerComponent } from '@shared/components/loading-spinner/loading-spinner.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { tmdbImage } from '@shared/helpers/tmdb-image';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { ExploreService } from '@shared/services/explore/explore.service';
import { RecommendService } from '@shared/services/recommend/recommend.service';
import { ButtonDirective } from '@shared/ui/button.directive';

/** How long a poster stays in front */
const TURN_MS = 5000;

@Component({
  selector: 'app-home-header',
  templateUrl: './home-header.component.html',
  imports: [RouterLink, SearchBarComponent, LoadingSpinnerComponent, ButtonDirective]
})
export class HomeHeaderComponent {
  private readonly recommendService = inject(RecommendService);
  private readonly exploreService = inject(ExploreService);
  private readonly toastService = inject(ToastService);
  private readonly ambient = inject(AmbientService);
  private readonly router = inject(Router);

  public readonly featured = input<TmdbMovieResponse[]>([]);

  protected readonly busy = signal<'random' | 'movie' | 'series' | null>(null);
  protected readonly image = tmdbImage;
  protected readonly stack = computed(() =>
    this.featured()
      .filter((movie) => movie.imageUrl)
      .slice(0, 3)
  );
  /** Index of the poster in front */
  protected readonly front = linkedSignal({ source: this.stack, computation: () => 0 });
  /** True while the user points at the posters or has focus on them */
  protected readonly paused = signal(false);
  private readonly stackPosition = [
    'z-20 hover:scale-[1.03]',
    'z-10 translate-x-[-4%] rotate-[9deg] scale-90 hover:translate-x-[6%]',
    'translate-x-[-96%] rotate-[-9deg] scale-90 hover:translate-x-[-106%]'
  ];

  constructor() {
    effect((onCleanup) => {
      // Also runs after every turn, so a turn is always full length
      this.front();
      if (this.paused() || this.stack().length < 2) return;
      const timer = setInterval(() => this.nextPoster(), TURN_MS);
      onCleanup(() => clearInterval(timer));
    });
  }

  protected position(index: number): string {
    const count = this.stack().length;
    return this.stackPosition[(index - this.front() + count) % count];
  }

  protected resume(): void {
    this.paused.set(false);
    this.light(this.stack()[this.front()]);
  }

  private nextPoster(): void {
    // Posters are hidden on small screens (lg), and nothing should move by itself with reduced motion
    const canMove =
      matchMedia('(min-width: 64rem) and (prefers-reduced-motion: no-preference)').matches &&
      !document.hidden;
    if (!canMove) return;
    this.front.update((front) => (front + 1) % this.stack().length);
    this.light(this.stack()[this.front()]);
  }

  protected light(movie: TmdbMovieResponse): void {
    this.ambient.show(movie.imageUrl, 100);
  }

  protected searchAdminRecommendationOfTheDay(type: 'movie' | 'series'): void {
    this.busy.set(type);
    this.recommendService
      .getAdminRecommendation(this.getFormattedDate(), type)
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({
        next: (response) => this.searchTitle(response.name),
        error: (error) => {
          if (error.status !== 404) return;
          if (type === 'movie') this.toastService.showInfo('Film dneva še ni bil nastavljen');
          else this.toastService.showInfo('Serija dneva še ni bila nastavljena');
        }
      });
  }

  protected searchRandomMovieTitle(): void {
    this.busy.set('random');
    this.exploreService
      .getRandomRecommendation()
      .pipe(finalize(() => this.busy.set(null)))
      .subscribe({
        next: (response) => this.searchTitle(response.name),
        // HttpApiService already shows the error
        error: () => undefined
      });
  }

  private searchTitle(text: string): void {
    this.router.navigate(['/search'], { queryParams: { q: text } });
  }

  private getFormattedDate(): string {
    const dateObject = new Date();
    const day = String(dateObject.getDate()).padStart(2, '0');
    const month = String(dateObject.getMonth() + 1).padStart(2, '0');
    const year = dateObject.getFullYear();
    return `${year}-${month}-${day}`;
  }
}
