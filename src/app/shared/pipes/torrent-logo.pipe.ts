import { Pipe, PipeTransform } from '@angular/core';

const LOGOS: Record<string, string> = {
  thepiratebay: 'thepiratebay.png',
  yts: 'yts.png',
  eztv: 'eztv.png',
  nyaa: 'nyaa.png',
  limetorrents: 'limetorrents.png',
  // Has no logo of its own
  torrentscsv: 'torrentscsv.svg'
};

/** Logo of a torrent source, or null when there is none */
@Pipe({ name: 'torrentLogo' })
export class TorrentLogoPipe implements PipeTransform {
  transform(source: string): string | null {
    const logo = LOGOS[source.toLowerCase()];
    return logo ? `/assets/images/providers/${logo}` : null;
  }
}
