import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SearchBarComponent } from '@shared/components/search-bar/search-bar.component';
import { tmdbImage } from '@shared/helpers/tmdb-image';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { ButtonDirective } from '@shared/ui/button.directive';

/** How long a poster stays in front */
const TURN_MS = 5000;

@Component({
  selector: 'app-home-header',
  templateUrl: './home-header.component.html',
  imports: [RouterLink, IconComponent, SearchBarComponent, ButtonDirective]
})
export class HomeHeaderComponent {
  private readonly ambient = inject(AmbientService);

  public readonly featured = input<TmdbMovieResponse[]>([]);
  /** Most popular series this week, the first three are links under the search bar */
  public readonly trending = input<TmdbMovieResponse[]>([]);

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
}
