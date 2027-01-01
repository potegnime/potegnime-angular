import { plural } from './plural';

describe('plural', () => {
  it.each([
    [0, 'rezultatov'],
    [1, 'rezultat'],
    [2, 'rezultata'],
    [3, 'rezultati'],
    [4, 'rezultati'],
    [5, 'rezultatov'],
    [11, 'rezultatov'],
    [101, 'rezultat'],
    [102, 'rezultata']
  ])('should decline %i', (count, expected) => {
    expect(plural(count, 'rezultat', 'rezultata', 'rezultati', 'rezultatov')).toBe(expected);
  });
});
