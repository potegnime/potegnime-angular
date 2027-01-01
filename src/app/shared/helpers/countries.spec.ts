import { countryName, flagUrl, getCountries } from './countries';

describe('countries', () => {
  it('should have Slovenian names in alphabetical order', () => {
    const countries = getCountries();
    expect(countryName('SI')).toBe('Slovenija');
    expect(countries.length).toBe(250);
    // Every code has a name
    expect(countries.filter(({ code, name }) => code === name)).toEqual([]);
    expect(flagUrl('SI')).toBe('/flag-icons/flags/4x3/si.svg');
    const names = countries.map(({ name }) => name);
    expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b, 'sl')));
  });
});
