import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

import { SearchRequestDto } from '@features/search/models/search-request.interface';
import { SearchResponse } from '@features/search/models/torrent.interface';
import { TorrentCategories } from '@features/search/models/torrent-categories.interface';
import { SourcesStatus } from '@features/search/models/sources-status.interface';
import { BaseHttpService } from '@core/services/base-http/base-http.service';
import { ApiType } from '@core/enums/api-type.enum';

@Injectable({
  providedIn: 'root'
})
export class SearchService extends BaseHttpService {
  public searchTorrents(searchRequestDto: SearchRequestDto): Observable<SearchResponse> {
    // Build URL
    let url = `search?query=${encodeURIComponent(searchRequestDto.query)}`;
    if (searchRequestDto.category && searchRequestDto.category !== 'All') {
      url += `&category=${encodeURIComponent(searchRequestDto.category)}`;
    }
    if (searchRequestDto.source && searchRequestDto.source !== 'All') {
      url += `&source=${encodeURIComponent(searchRequestDto.source.toLowerCase())}`;
    }
    if (searchRequestDto.limit) {
      url += `&limit=${searchRequestDto.limit}`;
    }

    return this.getJson<SearchResponse>(url);
  }

  /** Which sources work, from the regular checks of the scraper */
  public getStatus(): Observable<SourcesStatus> {
    return this.getJson<SourcesStatus>('status');
  }

  public getCategories(): Observable<TorrentCategories> {
    // return this.getJson<TorrentCategories>(`categories`);
    const categories: TorrentCategories = {
      Yts: ['All', 'Movies'],
      ThePirateBay: ['All', 'Audio', 'Video', 'Applications', 'Games', 'Porn', 'Other'],
      Eztv: ['All'],
      Nyaa: ['All'],
      LimeTorrents: ['All'],
      TorrentsCsv: ['All']
    };

    return of(categories);
  }

  protected override getJson<Response>(urlPath: string, apiType?: ApiType): Observable<Response> {
    return super.getJson<Response>(urlPath, ApiType.Scraper, false);
  }
}
