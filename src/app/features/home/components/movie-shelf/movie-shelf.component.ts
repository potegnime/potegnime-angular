import { Component, ElementRef, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { IconComponent } from '@shared/components/icon/icon.component';
import { MovieCardComponent } from '@shared/components/movie-card/movie-card.component';

@Component({
  selector: 'app-movie-shelf',
  templateUrl: './movie-shelf.component.html',
  imports: [RouterLink, IconComponent, MovieCardComponent]
})
export class MovieShelfComponent {
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  public readonly heading = input.required<string>();
  /** Section id on the explore page, without it the shelf shows the watchlist */
  public readonly section = input<string>();
  /** "Ogled vseh" */
  public readonly link = input(true);
  public readonly movies = input<TmdbMovieResponse[]>([]);

  protected readonly skeleton = Array.from({ length: 8 }, (_, i) => i);

  protected scroll(direction: 1 | -1): void {
    const track = this.track().nativeElement;
    track.scrollBy({ left: direction * track.clientWidth * 0.8 });
  }
}
