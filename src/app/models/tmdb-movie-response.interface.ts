export interface TmdbMovieResponse {
  /** TMDB id, unique only together with the type */
  id: number;
  type: 'movie' | 'tv';
  title: string;
  description: string;
  /** Not returned for trending titles, empty when not known */
  releaseDate?: string | null;
  imageUrl: string | null;
  genres: string[];
}
