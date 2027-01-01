import { Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MovieShelfComponent } from '@features/home/components/movie-shelf/movie-shelf.component';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { SaveButtonComponent } from '@shared/components/save-button/save-button.component';
import { tmdbImage } from '@shared/helpers/tmdb-image';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { ButtonDirective } from '@shared/ui/button.directive';

@Component({
  selector: 'app-home-torrent',
  templateUrl: './home-torrent.component.html',
  imports: [RouterLink, MovieShelfComponent, SaveButtonComponent, ButtonDirective]
})
export class HomeTorrentComponent {
  private readonly ambient = inject(AmbientService);

  public readonly popular = input<TmdbMovieResponse[]>([]);
  public readonly topRated = input<TmdbMovieResponse[]>([]);
  public readonly nowPlaying = input<TmdbMovieResponse[]>([]);
  public readonly state = input<'loading' | 'ready' | 'error'>('loading');
  public readonly retry = output<void>();

  protected readonly image = tmdbImage;
  protected readonly skeleton = Array.from({ length: 9 }, (_, i) => i);

  protected light(movie: TmdbMovieResponse): void {
    this.ambient.show(movie.imageUrl, 150);
  }
}
