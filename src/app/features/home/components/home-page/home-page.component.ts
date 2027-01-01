import { Component, computed, inject, signal } from '@angular/core';

import { HomeHeaderComponent } from '@features/home/components/home-header/home-header.component';
import { HomeTorrentComponent } from '@features/home/components/home-torrent/home-torrent.component';
import { MovieShelfComponent } from '@features/home/components/movie-shelf/movie-shelf.component';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AmbientService } from '@shared/services/ambient/ambient.service';
import { ExploreService } from '@shared/services/explore/explore.service';
import { WatchlistService } from '@shared/services/watchlist/watchlist.service';

@Component({
  selector: 'app-home-page',
  templateUrl: './home-page.component.html',
  imports: [HomeHeaderComponent, HomeTorrentComponent, MovieShelfComponent]
})
export class HomePageComponent {
  private readonly exploreService = inject(ExploreService);
  private readonly ambient = inject(AmbientService);

  private readonly watchlist = inject(WatchlistService);
  protected readonly saved = computed(() => this.watchlist.todo().slice(0, 12));

  protected readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly popular = signal<TmdbMovieResponse[]>([]);
  protected readonly topRated = signal<TmdbMovieResponse[]>([]);
  protected readonly nowPlaying = signal<TmdbMovieResponse[]>([]);
  protected readonly trending = signal<TmdbMovieResponse[]>([]);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.state.set('loading');
    this.exploreService
      .explore(['now_playing', 'popular', 'top_rated', 'trending_tv'], 'en-US', 1, 'US')
      .subscribe({
        next: (sections) => {
          this.popular.set(sections.popular ?? []);
          this.topRated.set(sections.top_rated ?? []);
          this.nowPlaying.set(sections.now_playing ?? []);
          this.trending.set(sections.trending_tv ?? []);
          this.ambient.show(sections.popular?.[0]?.imageUrl);
          this.state.set('ready');
        },
        error: () => this.state.set('error')
      });
  }
}
