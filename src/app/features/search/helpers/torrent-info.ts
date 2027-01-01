import { Torrent } from '@features/search/models/torrent.interface';

export type Resolution = '2160p' | '1080p' | '720p' | 'sd';
export type Origin = 'bluray' | 'web' | 'tv' | 'cinema';

export interface TorrentFilters {
  quality: Resolution | null;
  origin: Origin | null;
  /** Largest allowed size in GB */
  maxSize: number | null;
}

const CINEMA =
  /\b(cam|hdcam|camrip|dcprip|ts|hdts|telesync|tc|hdtc|telecine|scr|dvdscr|screener)\b/i;
const ORIGINS: [Origin, RegExp][] = [
  ['cinema', CINEMA],
  ['bluray', /\b(blu-?ray|bd-?rip|br-?rip|bd-?remux|bdmv|bd)\b/i],
  ['web', /\b(web-?dl|web-?rip|web|hmax|amzn|nf|dsnp)\b/i],
  ['tv', /\b(hdtv|pdtv|tv-?rip|sat-?rip)\b/i]
];
/** Names of dubbed releases, a Slovenian viewer rarely wants them */
const DUBBED =
  /\b(ita|italian|french|truefrench|vff|german|hindi|tamil|telugu|latino|castellano|spanish|esp|dual[ .-]?audio|dublado|rus|ukr|pol|dubbed)\b/i;
const VIDEO =
  /\b(2160p|1080p|720p|480p|x26[45]|h[ .]?26[45]|hevc|xvid|blu-?ray|web-?(dl|rip)|hdtv)\b/i;

const GB = 1024 ** 3;
const MIN_SEEDS = 10;

/** Lowercase words without accents: "Pokémon: 2" => pokemon, 2 */
export function words(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, '')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

/** null when the name does not tell, which is usual for anything that is not a video */
export function resolutionOf(title: string): Resolution | null {
  if (/\b2160p\b/i.test(title)) return '2160p';
  if (/\b1080[pi]\b/i.test(title)) return '1080p';
  if (/\b720p\b/i.test(title)) return '720p';
  // After the exact numbers: "1080p UHD BluRay" is a 1080p copy of a 4K disc
  if (/\b(4k|uhd)\b/i.test(title)) return '2160p';
  return VIDEO.test(title) ? 'sd' : null;
}

export function originOf(title: string): Origin | null {
  return ORIGINS.find(([, pattern]) => pattern.test(title))?.[0] ?? null;
}

/** "1.4 GB" and "1.4 GiB" to bytes, NaN when unknown */
export function parseSize(size: string | undefined): number {
  const match = /^([\d.,]+)\s*([KMGTP]?)i?B/i.exec(size ?? '');
  if (!match) return NaN;
  return (
    parseFloat(match[1].replaceAll(',', '')) *
    1024 ** ' KMGTP'.indexOf(match[2].toUpperCase() || ' ')
  );
}

export function filterTorrents(torrents: Torrent[], filters: TorrentFilters): Torrent[] {
  const { quality, origin, maxSize } = filters;
  return torrents.filter(
    ({ title, size }) =>
      (!quality || resolutionOf(title) === quality) &&
      (!origin || originOf(title) === origin) &&
      // Unknown sizes do not fit under any limit
      (!maxSize || parseSize(size) <= maxSize * GB)
  );
}

/** Torrents of one title. Other movies can have all the same words, so they have to be next to each other. */
export function ofTitle(torrents: Torrent[], title: string, extra: string): Torrent[] {
  const plain = (text: string): string =>
    ` ${words(text)
      .filter((word) => word !== 'and')
      .join(' ')} `;
  // Whole words: a search for season S02 leaves out single episodes like S02E03
  return torrents.filter((torrent) => {
    const name = plain(torrent.title);
    return name.includes(plain(title)) && (!extra || name.includes(plain(extra)));
  });
}

/**
 * The torrent most people want: HD, a reasonable size, original language and enough seeds.
 * null when nothing is good enough to recommend.
 */
export function bestPick(torrents: Torrent[], query: string): Torrent | null {
  const searched = words(query);
  let best: Torrent | null = null;
  let bestScore = 0;
  for (const torrent of torrents) {
    const resolution = resolutionOf(torrent.title);
    const seeds = parseInt(String(torrent.seeds)) || 0;
    if (!resolution || resolution === 'sd' || seeds < MIN_SEEDS) continue;
    if (originOf(torrent.title) === 'cinema' || DUBBED.test(torrent.title)) continue;
    const name = new Set(words(torrent.title));
    if (!searched.every((word) => name.has(word))) continue;

    const size = parseSize(torrent.size) / GB;
    let score = 10 + 3 * Math.log10(seeds);
    if (resolution === '1080p') score += 4;
    if (resolution === '2160p') score += 2;
    if (!(size <= 15)) score -= 5;
    if (score > bestScore) [best, bestScore] = [torrent, score];
  }
  return best;
}
