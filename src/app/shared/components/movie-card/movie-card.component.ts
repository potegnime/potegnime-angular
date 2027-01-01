import { Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { IconComponent } from '@shared/components/icon/icon.component';
import { SaveButtonComponent } from '@shared/components/save-button/save-button.component';
import { formatDate, isUpcoming } from '@shared/helpers/release-date';
import { tmdbImage } from '@shared/helpers/tmdb-image';

@Component({
  selector: 'app-movie-card',
  imports: [RouterLink, IconComponent, SaveButtonComponent],
  templateUrl: './movie-card.component.html',
  // On the host, so the save button over the poster counts as part of the card
  host: {
    class: 'group/card relative block',
    '(mouseenter)': 'light()',
    '(mouseleave)': 'leave()'
  }
})
export class MovieCardComponent {
  private readonly ambient = inject(AmbientService);

  public readonly movie = input.required<TmdbMovieResponse>();
  /** Shows the plot over the poster on hover and under it on touch screens */
  public readonly showDescription = input(false, { transform: booleanAttribute });

  /** The save button is always visible, not only on hover */
  public readonly showSave = input(false, { transform: booleanAttribute });
  /** Marks series, for lists that mix them with movies */
  public readonly showType = input(false, { transform: booleanAttribute });

  protected readonly image = tmdbImage;
  protected readonly meta = computed(() => {
    const { releaseDate, genres, type } = this.movie();
    // For titles that are not out yet the year says too little
    const date = isUpcoming(releaseDate) ? formatDate(releaseDate!) : releaseDate?.slice(0, 4);
    const kind = this.showType() && type === 'tv' ? 'Serija' : null;
    return [date, kind, genres.slice(0, 2).join(', ')].filter(Boolean).join(' · ');
  });

  protected light(): void {
    this.ambient.show(this.movie().imageUrl, 150);
  }

  protected leave(): void {
    this.ambient.cancel();
  }
}
