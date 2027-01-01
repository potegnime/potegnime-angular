import { formatDate, isUpcoming } from './release-date';

describe('release date', () => {
  it('should format the date', () => expect(formatDate('2027-01-31')).toBe('31. 1. 2027'));

  it('should tell what is not out yet', () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 1, 23, 30) });
    expect(isUpcoming('2027-01-01')).toBe(false);
    expect(isUpcoming('2027-01-02')).toBe(true);
    expect(isUpcoming('')).toBe(false);
    expect(isUpcoming(null)).toBe(false);
    vi.useRealTimers();
  });
});
