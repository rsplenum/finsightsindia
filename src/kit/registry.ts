/** Every calculator on the site, for the build: page routes, menus, the home page and the site map all read this list. */
import type { Group, Spec } from './types';
import { FILES, LENDER_PAGES, type LenderPage } from '../lenders/pages';

/** A file gives one page as its default, and may give more as `variants`: worked cases of the same sum, each its own page. */
const mods = import.meta.glob<{ default: Spec; variants?: Spec[] }>('../calculators/*.ts', { eager: true });
const FILE = new Map<string, string>();
const ALL: Spec[] = Object.entries(mods).flatMap(([path, m]) => {
  const list = [m.default, ...(m.variants ?? [])];
  for (const s of list) FILE.set(s.slug, path.slice(path.lastIndexOf('/') + 1, -3));
  return m.default.hold ? list.map((s) => ({ ...s, hold: m.default.hold })) : list;
});
// A lender's page stands under the calculator whose sum it is, after that calculator's own worked cases.
for (const p of LENDER_PAGES) { FILE.set(p.slug, FILES[p.lender.product]); ALL.push(p); }
/** Pages that are built. A spec with `hold` waits for a source and is left out everywhere, with the pages under it. */
export const SPECS: Spec[] = ALL.filter((s) => !s.hold);
export const HELD: Spec[] = ALL.filter((s) => s.hold);
export const bySlug = (slug: string) => SPECS.find((s) => s.slug === slug);
/** The file in src/calculators that holds a page's Spec: the browser loads that one file. */
export const fileOf = (slug: string) => FILE.get(slug)!;
export const ORDER: Group[] = ['loans', 'invest', 'save', 'tax', 'basics'];
/** A family's own pages, most asked first; pages that sit under another page are listed there instead. */
export const inGroup = (g: Group) => SPECS.filter((s) => s.group === g && !s.under).sort((a, b) => (a.rank ?? 50) - (b.rank ?? 50) || a.h1.localeCompare(b.h1));
/** The calculators themselves, without the worked-case pages under them. */
export const TOOLS: Spec[] = SPECS.filter((s) => !s.under);
/** The page of one lender, or nothing for any other page. */
export const lenderPage = (s: Spec): LenderPage | undefined => ('lender' in s ? (s as LenderPage) : undefined);
export const under = (slug: string) => SPECS.filter((s) => s.under === slug);
export const defaults = (s: Spec) => Object.fromEntries(s.fields.map((f) => [f.id, f.value]));
/** The worked answer of a page's own default case. */
export const worked = (s: Spec) => s.compute(defaults(s));
