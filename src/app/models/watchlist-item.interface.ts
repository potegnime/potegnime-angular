import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';

export interface WatchlistItem extends TmdbMovieResponse {
  addedAt: string;
  watchedAt: string | null;
}
