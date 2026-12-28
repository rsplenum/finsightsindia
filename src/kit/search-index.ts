/** The list the search reads, made at build time from the calculators themselves and the words in `search-words.ts`. */
import { GROUPS } from './types';
import { ORDER, inGroup, lenderPage, under } from './registry';
import { WORDS } from './search-words';
import type { Entry } from './search';
import { GUIDES } from '../guides';

export const searchIndex = (): Entry[] => ORDER.flatMap((g) => inGroup(g).flatMap((s) => {
  const w = WORDS[s.slug] ?? { also: [], for: [] };
  const main: Entry = { s: s.slug, t: s.h1, n: s.name, g: GROUPS[g].name, a: w.also.join('|'), k: [...w.for, s.lede].join('|') };
  // A lender's page is found by the lender ("sbi gold loan rate"), and only after the calculator for a word the two share.
  // A worked case is found by its own name ("12 LPA in-hand salary") and by nothing else, so it never crowds out a calculator.
  return [main, ...under(s.slug).map((u): Entry => ({ s: u.slug, t: u.h1, n: u.name, g: GROUPS[g].name, a: lenderPage(u)?.also.join('|') ?? '', k: '', u: 1 }))];
}));

/** The guides, apart from the calculators: they are listed after them (`u`), and a reader who types a figure is not offered one. */
export const guideIndex = (): Entry[] => GUIDES.map((g) => ({ s: `guides/${g.slug}`, t: g.h1, n: g.name, g: 'Guide', a: g.also.join('|'), k: g.lede, u: 1 }));
