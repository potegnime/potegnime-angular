import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { tmdbImage } from '@shared/helpers/tmdb-image';

@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, IconComponent],
  templateUrl: './movie-card.component.html',
  host: { class: 'block' }
})
export class MovieCardComponent {
  private readonly ambient = inject(AmbientService);

  public readonly movie = input.required<TmdbMovieResponse>();
  /** Shows the plot over the poster on hover and under it on touch screens */
  public readonly showDescription = input(false, { transform: booleanAttribute });

  protected readonly image = tmdbImage;
  protected readonly meta = computed(() => {
    const { releaseDate, genres } = this.movie();
    return [releaseDate?.slice(0, 4), genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
  });

  protected light(): void {
    this.ambient.show(this.movie().imageUrl, 150);
  }

  protected leave(): void {
    this.ambient.cancel();
  }
}
