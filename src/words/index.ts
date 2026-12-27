import { bySlug, defaults } from '../kit/registry';
import type { Source, Spec, Values } from '../kit/types';
import type { Case, Ctx, QA, Words } from './types';
import type { Visual } from './visuals';
import { LOANS } from './loans';
import { INVEST } from './invest';
import { SAVE } from './save';
import { TAX, variantFaqs } from './tax';
import { BASICS } from './basics';

const ALL: Record<string, Words> = { ...LOANS, ...INVEST, ...SAVE, ...TAX, ...BASICS };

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
export function ctxOf(spec: Spec): Ctx {
  return { spec, ...caseOf(spec), at: (set) => caseOf(spec, set), of: (slug, set) => { const s = bySlug(slug); if (!s) throw new Error(`No calculator ${slug}`); return caseOf(s, set); } };
}

export interface Read { formula: string[]; where: [string, string][]; proof: string; rule: Visual; faqs: QA[]; sources: Source[] }
/** A page's words, worked for its own opening case. A worked page under a calculator takes the calculator's formula and rule,
 * and has questions of its own, since it answers for one figure. */
export function wordsOf(spec: Spec): Read {
  const w = ALL[spec.under ?? spec.slug];
  if (!w) throw new Error(`No words for ${spec.slug} in src/words`);
  const c = ctxOf(spec), cited = new Map<string, Source>();
  for (const s of [...(spec.sources ?? []), ...(w.law ?? [])]) if (!cited.has(s.href)) cited.set(s.href, s);
  return { formula: w.formula, where: w.where, proof: w.proof(c), rule: w.rule(c), faqs: spec.under ? variantFaqs(c) : w.faqs(c), sources: [...cited.values()] };
}
export const LAWS: Source[] = Object.values(ALL).flatMap((w) => w.law ?? []);
