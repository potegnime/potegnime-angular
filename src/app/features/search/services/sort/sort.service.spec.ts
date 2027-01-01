import { TestBed } from '@angular/core/testing';

import { Torrent } from '@features/search/models/torrent.interface';
import { SortService } from './sort.service';

const torrent = (title: string, values: Partial<Torrent> = {}): Torrent => ({
  source: 'yts',
  title,
  time: '2024-01-01',
  size: '1 GB',
  url: '',
  seeds: 1,
  peers: 1,
  imdb: '',
  ...values
});

describe('SortService', () => {
  let service: SortService;
  const titles = (torrents: Torrent[], sort: string) =>
    service.sort(torrents, sort).map((t) => t.title);

  beforeEach(() => {
    service = TestBed.inject(SortService);
  });

  it('should compare sizes across units', () => {
    const torrents = [
      torrent('a', { size: '900 MB' }),
      torrent('b', { size: '1.5 GB' }),
      torrent('c', { size: '2 GiB' })
    ];
    expect(titles(torrents, 'size-desc')).toEqual(['c', 'b', 'a']);
    expect(titles(torrents, 'size-asc')).toEqual(['a', 'b', 'c']);
  });

  it('should compare seeds as numbers, also when they come as strings', () => {
    const torrents = [torrent('a', { seeds: '9' }), torrent('b', { seeds: '100' })];
    expect(titles(torrents, 'seed-desc')).toEqual(['b', 'a']);
  });

  it('should keep unknown values last in both directions', () => {
    const torrents = [
      torrent('?', { seeds: '-' }),
      torrent('a', { seeds: 1 }),
      torrent('b', { seeds: 2 })
    ];
    expect(titles(torrents, 'seed-asc')).toEqual(['a', 'b', '?']);
    expect(titles(torrents, 'seed-desc')).toEqual(['b', 'a', '?']);
  });

  it('should rank titles with all words first, then by seeds', () => {
    const torrents = [
      torrent('Microsoft Office', { seeds: '900' }),
      torrent('The.Office.US.S01', { seeds: '40' }),
      torrent('Thé Office S02', { seeds: '100' })
    ];
    expect(service.rank(torrents, 'the office').map((t) => t.title)).toEqual([
      'Thé Office S02',
      'The.Office.US.S01',
      'Microsoft Office'
    ]);
  });

  it('should keep the original order by default and never change the input', () => {
    const torrents = [torrent('b'), torrent('a')];
    expect(titles(torrents, 'default')).toEqual(['b', 'a']);
    expect(titles(torrents, 'name-asc')).toEqual(['a', 'b']);
    expect(torrents.map((t) => t.title)).toEqual(['b', 'a']);
  });
});
