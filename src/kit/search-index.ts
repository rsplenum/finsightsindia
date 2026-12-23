/** The list the search reads, made at build time from the calculators themselves and the words in `search-words.ts`. */
import { GROUPS } from './types';
import { ORDER, inGroup, under } from './registry';
import { WORDS } from './search-words';
import type { Entry } from './search';

export const searchIndex = (): Entry[] => ORDER.flatMap((g) => inGroup(g).flatMap((s) => {
  const w = WORDS[s.slug] ?? { also: [], for: [] };
  const main: Entry = { s: s.slug, t: s.h1, n: s.name, g: GROUPS[g].name, a: w.also.join('|'), k: [...w.for, s.lede].join('|') };
  // A worked case is found by its own name ("12 LPA in-hand salary") and by nothing else, so it never crowds out a calculator.
  return [main, ...under(s.slug).map((u): Entry => ({ s: u.slug, t: u.h1, n: u.name, g: GROUPS[g].name, a: '', k: '', u: 1 }))];
}));
