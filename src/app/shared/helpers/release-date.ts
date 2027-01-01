/** Date in the same format as the API returns it (2027-01-31), in local time */
export function today(): string {
  return new Date().toLocaleDateString('sv-SE');
}

export function isUpcoming(releaseDate: string | null | undefined): boolean {
  return !!releaseDate && releaseDate > today();
}

/** 2027-01-31 => 31. 1. 2027 */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${day}. ${month}. ${year}`;
}
