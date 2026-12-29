import { bySlug, defaults } from '../kit/registry';
import type { Source, Spec, Values } from '../kit/types';
import type { Case, Ctx, QA, Words } from './types';
import type { Visual } from './visuals';
import { LOANS } from './loans';
import { BORROW } from './borrow';
import { INVEST } from './invest';
import { SAVE } from './save';
import { TAX, variantFaqs } from './tax';
import { BASICS } from './basics';
import { SUMMARIES } from './summaries';
import { paySummary, taxSummary } from './pay-cases';

const ALL: Record<string, Words> = { ...LOANS, ...BORROW, ...INVEST, ...SAVE, ...TAX, ...BASICS };

function caseOf(spec: Spec, set: Values = {}): Case {
  for (const k of Object.keys(set)) if (!spec.fields.some((f) => f.id === k)) throw new Error(`${spec.slug} has no box called ${k}`);
  const v = { ...defaults(spec), ...set }, r = spec.compute(v);
  if (r.problem) throw new Error(`${spec.slug}: these figures have no answer: ${JSON.stringify(set)}`);
  return { v, r, main: r.headline.value, fig: (label) => {
    const f = r.figures.find((x) => x.label.startsWith(label));
    if (!f) throw new Error(`${spec.slug} shows no figure called "${label}"; it has ${r.figures.map((x) => x.label).join(', ')}`);
    return f.value;
  } };
}
export function ctxOf(spec: Spec, base: Values = {}): Ctx {
  return { spec, ...caseOf(spec, base), at: (set) => caseOf(spec, { ...base, ...set }), of: (slug, set) => { const s = bySlug(slug); if (!s) throw new Error(`No calculator ${slug}`); return caseOf(s, set); } };
}

/** Whether a rule is drawn for the opening case alone: with another figure in any one box it would come out otherwise, and the page does not redraw
 * it, so its card says "Example case". A rule that is the same for everyone (a law's limits), or that moves with the reader, does not. */
function ofExample(spec: Spec, w: Words, drawn: Visual): boolean {
  if (drawn.html.includes('data-you')) return false;
  const same = (x: Visual) => x.html === drawn.html && x.title === drawn.title && x.note === drawn.note;
  return spec.fields.some((f) => [...(f.options?.map((o) => o.value) ?? f.chips ?? []), ...(f.options ? [] : [f.value + f.step, f.value - f.step])].some((x) => {
    if (x === f.value || x < f.min || x > f.max) return false;
    try { return !same(w.rule(ctxOf(spec, { [f.id]: x }))); } catch { return false; /* a figure this rule cannot be drawn for says nothing of it */ }
  }));
}

export interface Read { /** The paragraph under "Summary": the answer, whole when lifted off the page, in short parts (src/kit/summary.ts). */ summary: string; formula: string[]; where: [string, string][]; proof: string; rule: Visual; example: boolean; faqs: QA[]; sources: Source[] }
/** A worked page answers for one salary; every other page answers its question for anyone. */
function summaryOf(spec: Spec): string {
  if (spec.under === 'income-tax-calculator') return taxSummary(defaults(spec).salary!);
  if (spec.under === 'salary-calculator') return paySummary(defaults(spec).ctc!);
  const says = SUMMARIES[spec.slug];
  if (!says) throw new Error(`No summary for ${spec.slug} in src/words/summaries.ts`);
  return says;
}
/** A page's words, worked for its own opening case. A worked page under a calculator takes the calculator's formula and rule,
 * and has questions of its own, since it answers for one figure. */
export function wordsOf(spec: Spec): Read {
  const w = ALL[spec.under ?? spec.slug];
  if (!w) throw new Error(`No words for ${spec.slug} in src/words`);
  const c = ctxOf(spec), cited = new Map<string, Source>();
  for (const s of [...(spec.sources ?? []), ...(w.law ?? [])]) if (!cited.has(s.href)) cited.set(s.href, s);
  const rule = w.rule(c);
  return { summary: summaryOf(spec), formula: w.formula, where: w.where, proof: w.proof(c), rule, example: ofExample(spec, w, rule), faqs: spec.under ? variantFaqs(c) : w.faqs(c), sources: [...cited.values()] };
}
export const LAWS: Source[] = Object.values(ALL).flatMap((w) => w.law ?? []);
