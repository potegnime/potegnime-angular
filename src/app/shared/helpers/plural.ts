/** Slovenian plural: one (1, 101), two (2, 102), few (3-4, 103), many (everything else). */
export function plural(count: number, one: string, two: string, few: string, many: string): string {
  switch (count % 100) {
    case 1:
      return one;
    case 2:
      return two;
    case 3:
    case 4:
      return few;
    default:
      return many;
  }
}
