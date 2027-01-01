import { Injectable } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';

import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { Episode, TitleDetails } from '@models/title-details.interface';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';

export type ExploreType =
  'now_playing' | 'popular' | 'top_rated' | 'upcoming' | 'trending_movie' | 'trending_tv';

export type ExploreLanguage = 'sl-SI' | 'en-US';

const CACHE_MS = 10 * 60 * 1000;

@Injectable({
  providedIn: 'root'
})
export class ExploreService extends BaseHttpService {
  // The lists change once a day, so coming back to a page does not have to load them again
  private readonly cache = new Map<string, { expires: number; response: Observable<unknown> }>();

  public getRandomTitle(): Observable<{ name: string }> {
    return this.getJson<{ name: string }>(`explore/random`);
  }

  public getTitle(type: TitleDetails['type'], id: number): Observable<TitleDetails> {
    return this.cached(`explore/${type}/${id}`);
  }

  public getSeason(id: number, season: number): Observable<Episode[]> {
    return this.cached(`explore/tv/${id}/season/${season}`);
  }

  public explore<T extends ExploreType>(
    types: T[],
    language: ExploreLanguage,
    page: number,
    region: string
  ): Observable<Record<T, TmdbMovieResponse[]>> {
    return this.cached(
      `explore?types=${types.join(',')}&language=${language}&region=${region}&page=${page}`
    );
  }

  private cached<T>(url: string): Observable<T> {
    const cached = this.cache.get(url);
    if (cached && cached.expires > Date.now()) {
      return cached.response as Observable<T>;
    }

    const response = this.getJson<T>(url).pipe(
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
