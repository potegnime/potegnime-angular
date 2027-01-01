import { Component, input } from '@angular/core';

interface Link {
  label: string;
  url: string;
}

interface Step {
  title: string;
  text: string;
  link?: Link;
}

@Component({
  selector: 'app-search-help',
  templateUrl: './search-help.component.html'
})
export class SearchHelpComponent {
  /** Expanded from the start, used while there is nothing to search for */
  public readonly open = input(false);

  protected readonly linkClass =
    'text-ink underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white';

  protected readonly steps: Step[] = [
    {
      title: 'Namestite torrent klienta',
      text: 'Priporočamo vam',
      link: { label: 'qBittorrent', url: 'https://www.qbittorrent.org/download' }
    },
    {
      title: 'Poiščite vsebino',
      text: 'V iskalno polje vpišite ime filma, serije ali igre. Rezultati so iz angleških strani, zato uporabite angleški naslov.'
    },
    {
      title: 'Izberite torrent',
      text: 'Kliknite »Potegni me« za .torrent datoteko ali »Magnet« za kopiranje povezave.'
    },
    {
      title: 'Odprite ga v klientu',
      text: 'Odprite preneseno datoteko. Magnet povezavo prilepite v brskalnik in potrdite odpiranje s torrent klientom.'
    },
    { title: 'Počakajte na prenos', text: 'Ko se zaključi, uživajte!' }
  ];

  protected readonly sources: Link[] = [
    { label: 'The Pirate Bay', url: 'https://thepiratebay.org/' },
    { label: 'YTS', url: 'https://yts.mx/' },
    { label: 'EZTV', url: 'https://eztv.re/' },
    { label: 'TorrentProject', url: 'https://torrentproject.cc/' }
  ];

  protected readonly subtitles: Link[] = [
    { label: 'Titlovi.com (slovenski)', url: 'https://www.titlovi.com/' },
    { label: 'opensubtitles.com', url: 'https://www.opensubtitles.com/en/home' },
    { label: 'opensubtitles.org', url: 'https://www.opensubtitles.org/en/search/subs' },
    { label: 'TVsubtitles.net', url: 'https://www.tvsubtitles.net/' },
    { label: 'TVsubs.net', url: 'https://www.tvsubs.net/' }
  ];
}
