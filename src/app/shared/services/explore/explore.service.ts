import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { TmdbMovieResponse } from '@models/tmdb-movie-response.interface';
import { AdminRecommendation } from '@models/admin-recommendation.interface';

export type ExploreType =
  'now_playing' | 'popular' | 'top_rated' | 'upcoming' | 'trending_movie' | 'trending_tv';

export type ExploreLanguage = 'sl-SI' | 'en-US';
export type ExploreRegion = 'SI' | 'US';

@Injectable({
  providedIn: 'root'
})
export class ExploreService extends BaseHttpService {
  public getRandomRecommendation(): Observable<AdminRecommendation> {
    return this.getJson<AdminRecommendation>(`explore/random`);
  }

  public explore<T extends ExploreType>(
    types: T[],
    language: ExploreLanguage,
    page: number,
    region: ExploreRegion
  ): Observable<Record<T, TmdbMovieResponse[]>> {
    return this.getJson(
      `explore?types=${types.join(',')}&language=${language}&region=${region}&page=${page}`
    );
  }
}
