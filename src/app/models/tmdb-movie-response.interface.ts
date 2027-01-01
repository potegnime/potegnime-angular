export interface TmdbMovieResponse {
  title: string;
  description: string;
  /** Not returned for trending titles */
  releaseDate?: string;
  imageUrl: string | null;
  genres: string[];
}
