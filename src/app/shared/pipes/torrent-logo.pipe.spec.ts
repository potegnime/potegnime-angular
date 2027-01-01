import { TorrentLogoPipe } from './torrent-logo.pipe';

describe('TorrentLogoPipe', () => {
  it('should find logos of known sources only', () => {
    const pipe = new TorrentLogoPipe();
    expect(pipe.transform('ThePirateBay')).toBe('/assets/images/providers/thepiratebay.png');
    expect(pipe.transform('All')).toBeNull();
  });
});
