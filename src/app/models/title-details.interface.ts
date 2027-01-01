import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';

/** Movie or series with everything its page shows */
export interface TitleDetails extends TmdbMovieResponse {
  backdropUrl: string | null;
  /** 0 to 10, null without enough votes */
  rating: number | null;
  /** Minutes, only for movies */
  runtime: number | null;
  imdbId: string | null;
  trailerUrl: string | null;
  cast: { name: string; character: string | null; imageUrl: string | null }[];
  /** Season numbers, empty for movies */
  seasons: number[];
  /** The last aired episode */
  lastSeason: number | null;
  lastEpisode: number | null;
  lastAirDate: string | null;
  similar: TmdbMovieResponse[];
}

export interface Episode {
  number: number;
  title: string;
  airDate: string | null;
}
