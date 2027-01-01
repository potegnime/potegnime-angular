import { Torrent } from '@features/search/models/torrent.interface';
import { bestPick, filterTorrents, ofTitle, originOf, resolutionOf } from './torrent-info';

const torrent = (title: string, seeds = 50, size = '3 GB'): Torrent => ({
  source: 'yts',
  title,
  seeds,
  size,
  time: '',
  url: '',
  peers: 1,
  imdb: ''
});

describe('torrent-info', () => {
  it('should read the quality from the name', () => {
    expect(resolutionOf('Dune 2021 1080p UHD BluRay x265')).toBe('1080p');
    expect(resolutionOf('Dune 2021 4K HDR')).toBe('2160p');
    expect(resolutionOf('Dune 2021 DVDRip XviD')).toBe('sd');
    expect(resolutionOf('ubuntu-26.04-desktop-amd64.iso')).toBeNull();
    expect(originOf('Dune.2021.1080p.HDTS.x264')).toBe('cinema');
    expect(originOf('Dune.2021.1080p.WEB-DL.DTS.x264')).toBe('web');
  });

  it('should combine filters and leave out unknown sizes', () => {
    const torrents = [
      torrent('A 1080p WEB-DL'),
      torrent('B 1080p WEB-DL', 1, '9 GB'),
      torrent('C 1080p WEB-DL', 1, '?'),
      torrent('D 720p WEB-DL')
    ];
    const filters = { quality: '1080p', origin: 'web', maxSize: 5 } as const;
    expect(filterTorrents(torrents, filters).map((t) => t.title)).toEqual(['A 1080p WEB-DL']);
  });

  it('should keep only torrents of the title', () => {
    const torrents = [
      torrent('Breaking Bad S02E03 1080p'),
      torrent('The Bad Guys Breaking In S02E03 1080p'),
      torrent('Breaking Bad S02 1080p')
    ];
    expect(ofTitle(torrents, 'Breaking Bad', 'S02E03')).toEqual([torrents[0]]);
    expect(ofTitle(torrents, 'Breaking Bad', 'S02')).toEqual([torrents[2]]);
  });

  it('should not recommend cinema recordings, dubs, huge files or other titles', () => {
    const good = torrent('Dune 2021 1080p BluRay', 100);
    const others = [
      torrent('Dune 2021 1080p HDCAM', 9000),
      torrent('Dune 2021 1080p iTA', 9000),
      torrent('Dune 2021 1080p Remux', 900, '60 GB'),
      torrent('Arrival 2016 1080p BluRay', 9000)
    ];
    expect(bestPick([...others, good], 'dune 2021')).toBe(good);
    expect(bestPick(others.slice(0, 2), 'dune 2021')).toBeNull();
  });
});
