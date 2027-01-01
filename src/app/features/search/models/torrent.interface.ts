export interface Torrent {
  source: string;
  title: string;
  time: string;
  size: string;
  url: string;
  seeds: string | number;
  peers: string | number;
  imdb: string;
}

/** Scraper response, torrents grouped by provider */
export type SearchResponse = Record<string, Omit<Torrent, 'source'>[]>;
