import { Injectable } from '@angular/core';

import { parseSize, words } from '@features/search/helpers/torrent-info';
import { Torrent } from '@features/search/models/torrent.interface';

export type SortColumn = 'name' | 'date' | 'seed' | 'peer' | 'size';
export type SortDirection = 'asc' | 'desc';

@Injectable({
  providedIn: 'root'
})
export class SortService {
  /**
   * Returns a sorted copy, `sort` is `<column>-<direction>` or `default` (order from the API).
   * Torrents with an unknown value always go last.
   */
  public sort(torrents: Torrent[], sort: string): Torrent[] {
    const [column, direction] = sort.split('-') as [SortColumn, SortDirection];
    const sign = direction === 'desc' ? -1 : 1;

    if (column === 'name') {
      return torrents.toSorted((a, b) => sign * a.title.localeCompare(b.title, 'sl'));
    }

    const value = this.numericValue(column);
    if (!value) return torrents;
    return torrents.toSorted((a, b) => {
      const [x, y] = [value(a), value(b)];
      if (isNaN(x) || isNaN(y)) return Number(isNaN(x)) - Number(isNaN(y));
      return sign * (x - y);
    });
  }

  /** Default order: titles with all searched words first, then the ones with more seeds */
  public rank(torrents: Torrent[], query: string): Torrent[] {
    const searched = words(query);
    const ranked = torrents.map((torrent) => {
      const title = new Set(words(torrent.title));
      return {
        torrent,
        matches: searched.every((word) => title.has(word)),
        seeds: parseInt(String(torrent.seeds)) || 0
      };
    });
    return ranked
      .sort((a, b) => Number(b.matches) - Number(a.matches) || b.seeds - a.seeds)
      .map(({ torrent }) => torrent);
  }

  private numericValue(column: string): ((torrent: Torrent) => number) | null {
    switch (column) {
      case 'date':
        return (torrent) => new Date(torrent.time).getTime();
      case 'seed':
        return (torrent) => parseInt(String(torrent.seeds));
      case 'peer':
        return (torrent) => parseInt(String(torrent.peers));
      case 'size':
        return (torrent) => parseSize(torrent.size);
      default:
        return null;
    }
  }
}
