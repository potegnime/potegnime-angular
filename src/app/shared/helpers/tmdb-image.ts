import { APP_CONSTANTS } from '@constants/constants';

export function tmdbImage(path: string, size: 'w92' | 'w185' | 'w342' | 'w500' | 'w780'): string {
  return `${APP_CONSTANTS.TMDB_IMAGE_BASE_URL}/${size}${path}`;
}
