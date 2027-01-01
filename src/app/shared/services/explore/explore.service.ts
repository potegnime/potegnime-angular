import { Injectable } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';

import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AdminRecommendation } from '@models/admin-recommendation.interface';

export type ExploreType =
  'now_playing' | 'popular' | 'top_rated' | 'upcoming' | 'trending_movie' | 'trending_tv';

export type ExploreLanguage = 'sl-SI' | 'en-US';
export type ExploreRegion = 'SI' | 'US';

const CACHE_MS = 10 * 60 * 1000;

@Injectable({
  providedIn: 'root'
})
export class ExploreService extends BaseHttpService {
  // The lists change once a day, so coming back to a page does not have to load them again
  private readonly cache = new Map<string, { expires: number; response: Observable<unknown> }>();

  public getRandomRecommendation(): Observable<AdminRecommendation> {
    return this.getJson<AdminRecommendation>(`explore/random`);
  }

  public explore<T extends ExploreType>(
    types: T[],
    language: ExploreLanguage,
    page: number,
    region: ExploreRegion
  ): Observable<Record<T, TmdbMovieResponse[]>> {
    const url = `explore?types=${types.join(',')}&language=${language}&region=${region}&page=${page}`;
    const cached = this.cache.get(url);
    if (cached && cached.expires > Date.now()) {
      return cached.response as Observable<Record<T, TmdbMovieResponse[]>>;
    }

    const response = this.getJson<Record<T, TmdbMovieResponse[]>>(url).pipe(
      catchError((error) => {
        this.cache.delete(url);
        return throwError(() => error);
      }),
      shareReplay(1)
    );
    this.cache.set(url, { expires: Date.now() + CACHE_MS, response });
    return response;
  }
}
