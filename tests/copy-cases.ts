// Every sentence the site can say, finished with its figures, for scripts/copy-deck.mjs: each page as it opens, then with each box at its least, its most and each ready value.
import { SPECS, defaults } from '../src/kit/registry';
import type { Spec, Values } from '../src/kit/types';
import { GUIDES } from '../src/guides';
import { SUMMARIES } from '../src/words/summaries';
import { wordsOf } from '../src/words';
import { stepsFor } from '../src/data/next-steps';

/** The worked pages (one for each salary) say what their calculator says: they are checked with the rest, and kept out of the deck. */
const WORKED = new Set(Object.values(import.meta.glob<{ variants?: Spec[] }>('../src/calculators/*.ts', { eager: true })).flatMap((m) => m.variants ?? []).map((s) => s.slug)), MAIN = SPECS.filter((s) => !WORKED.has(s.slug));

const text = (html: string) => html.replace(/<\/(h2|p|li|small|b|span)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').split('\n').map((x) => x.replace(/^- /, '').replace(/\s+/g, ' ').trim()).filter((x) => x.length > 24);
/** What changes as a reader types: the line under the answer, the lines beside a box, the block for a shortfall. */
const live = (s: Spec, v: Values): string[] => {
  const r = s.compute(v);
  return [...(r.insight ? [`[insight] ${r.insight}`] : []), ...(r.problem ? [`[problem] ${r.problem}`] : []), ...(s.gap ? text(s.gap(v)).map((x) => `[gap] ${x}`) : []),
    ...s.fields.flatMap((f) => { const t = f.says?.(v); return t ? [`[beside ${f.id}] ${t.text}`] : []; })];
};
const still = (s: Spec): string[] => {
  const v = defaults(s), r = s.compute(v), note = s.quick?.(v)?.note;
  return [`[lede] ${s.lede}`, `[description] ${s.description(r)}`, ...(note ? [`[note] ${note}`] : []), ...(s.conventions ?? []).map((x) => `[assumption] ${x}`), ...text(SUMMARIES[s.slug] ?? '').map((x) => `[summary] ${x}`),
    ...(wordsOf(s)?.faqs ?? []).map((q) => `[question] ${q.q} ${text(q.a).join(' ')}`), ...stepsFor(s.slug, v, r).map((x) => `[next] ${x.ask}`)];
};
const SKIP = new Set(['quote', 'rows', 'head', 'slug', 'href', 'id']);
const strings = (o: unknown): string[] => typeof o === 'string' ? text(o) : Array.isArray(o) ? o.flatMap(strings) : o && typeof o === 'object' ? Object.entries(o).filter(([k]) => !SKIP.has(k)).flatMap(([, x]) => strings(x)) : [];

export const title = 'What the calculators say as a reader types, finished with its figures';
/** The committed deck holds the live sentences alone: the others are read whole in their own files. */
export const cases = (specs = MAIN) => Object.fromEntries(specs.map((s) => [s.slug, { 'as it opens': live(s, defaults(s)) }]));
export const swept = (specs = MAIN) => Object.fromEntries(specs.map((s) => {
  const v = defaults(s), out: Record<string, string[]> = {};
  for (const f of s.fields) for (const x of new Set(f.kind === 'choice' ? f.options!.map((o) => o.value) : [f.min, f.max, ...(f.chips ?? [])])) out[`${f.id} ${x}`] = live(s, { ...v, [f.id]: x });
  return [s.slug, out];
}));
export const fixed = () => ({ ...Object.fromEntries(SPECS.map((s) => [s.slug, { 'as it opens': still(s) }])),
  ...Object.fromEntries(GUIDES.map((g) => [`guide ${g.slug}`, { 'as built': [g.lede, g.description, ...g.summary.split('\n'), ...strings(g.sections), ...g.faqs.map((q) => `${q.q} ${q.a}`)].flatMap(text).map((x) => `[guide] ${x}`) }])) });
