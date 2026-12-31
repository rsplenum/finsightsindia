// The owner's standard for writing about loans (docs/copy/indian-credit-language-reference.md, section 5), held by a check: each rule on a sentence
// it must stop and on plain words it must pass; the source and the deck with no fault; every loan callout with its rule, reason, figures and
// action; and the standard's own worked figures.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { articleHits, hygiene, sourceHygiene } from '../scripts/copy-hygiene.mjs';
import { calloutGaps, circularHits, namedLoanCode, namedLoanHits, unitHits } from '../scripts/copy-rules.mjs';
import { an, pct, short } from '../src/kit/format';
import { bySlug, defaults } from '../src/kit/registry';
import type { Spec, Values } from '../src/kit/types';

describe('each rule', () => {
  it.each(['Expected rent a month is counted at ₹40,000.', '₹66,667 a month', 'Bonus averaged at 50% a year.'])('stops: %s', (s) => { expect(unitHits(s).length).toBeGreaterThan(0); });
  it.each(['₹40,000 per month', '₹10,956/month', 'once a year', 'within a month of sanction', 'Collected a month later'])('passes: %s', (s) => { expect(unitHits(s)).toEqual([]); });
  it('names a loan by its kind, in words and in a template', () => {
    expect(namedLoanHits('Close Loan 2 first')).toHaveLength(1); expect(namedLoanHits('Personal loan 1 (₹10,956/month)')).toEqual([]);
    expect(namedLoanCode('`Loan ${i + 1}: `')).toHaveLength(1); expect(namedLoanCode('`Existing loan ${i + 1}: `')).toEqual([]);
  });
  it.each(['as per extant guidelines', 'the requisite margin', 'Your DTI is 50%', 'the home price', '₹40,000 p.m.'])('stops: %s', (s) => { expect(circularHits(s).length).toBeGreaterThan(0); });
  it.each(['The bank keeps a 20% margin', 'the price of the home', 'open until 5 p.m. today'])('passes: %s', (s) => { expect(circularHits(s)).toEqual([]); });
  it('reads the article as the figure is said, and `an` writes it so', () => {
    for (const s of ['a 8.5% rate', 'a ₹80 lakh loan', 'a 11% quote', 'an ₹5 lakh loan', 'an 1.8% fee', 'an ₹1,10,000 gain']) expect(articleHits(s), s).toHaveLength(1);
    for (const s of ['an 8.5% rate', 'an ₹80 lakh loan', 'an 11-year loan', 'an 18% tax', 'a ₹5 lakh loan', 'a 1.8% fee', 'a ₹1,10,000 gain']) expect(articleHits(s), s).toEqual([]);
    for (const x of [pct(8.5), short(8e6), short(5e5), pct(11), pct(18), pct(1.8), short(11e5), short(110000), pct(80), 8, 11, 118]) expect(articleHits(`${an(x)}`), an(x)).toEqual([]);
    expect([an(pct(8.5), 'A'), an(short(5e5), 'A')]).toEqual(['An 8.5%', 'A ₹5 lakh']);
  });
  it('a bank may be named on this site', () => { expect(sourceHygiene('x.ts', "const a = 'State Bank of India lends at 8.5% p.a.';")).toEqual([]); });
});

/** The loan pages on ordinary and bent cases: each box at its least, its most, a half, three times and its ready values, two boxes at a time. */
const PAGES = ['home-loan-eligibility-calculator', 'car-loan-eligibility-calculator', 'personal-loan-eligibility-calculator', 'loan-against-property-calculator'];
const plain = (html: string) => html.replace(/<\/(?:p|h2|li|small|b)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function casesOf(s: Spec): Values[] {
  const v = { ...defaults(s), ...(s.fields.some((f) => f.id === 'want') ? { want: 9000000 } : {}) };
  const at = s.fields.map((f) => ({ id: f.id, xs: f.kind === 'choice' ? f.options!.map((o) => o.value) : [...new Set([f.min, f.max, v[f.id]! / 2, v[f.id]! * 3, ...(f.chips ?? []).slice(0, 2)])].filter((x) => x >= f.min && x <= f.max).map((x) => (f.kind === 'rupees' || f.kind === 'years' ? Math.round(x) : x)) }));
  return [v, ...at.flatMap((a, i) => a.xs.flatMap((x) => [{ ...v, [a.id]: x }, ...at.slice(i + 1).flatMap((b) => b.xs.map((y) => ({ ...v, [a.id]: x, [b.id]: y })))]))];
}
describe('every loan callout says the rule, its reason, the reader’s figures and what to do', () => {
  for (const slug of PAGES) it(slug, () => {
    const s = bySlug(slug)!, bad = new Set<string>(), long = new Set<string>(); let gaps = 0, none = 0;
    for (const v of casesOf(s)) {
      const r = s.compute(v), gap = s.gap?.(v) ?? '';
      // A message that asks for a missing or impossible figure is not a bank's rule.
      if (r.problem && !/^These figures do not make/.test(r.problem)) { none++; for (const g of calloutGaps(r.problem)) bad.add(`${g}: ${r.problem}`); }
      if (!gap) continue;
      gaps++;
      const read = plain(gap.match(/<p>[^]*?<\/p>/)![0]);
      for (const g of calloutGaps(read)) bad.add(`${g}: ${read}`);
      if (!/limits your loan to ₹/.test(read)) bad.add(`the limit that decides: ${read}`);
      for (const p of [read, ...[...gap.matchAll(/<span>([^]*?)<\/span>/g)].map((m) => m[1]!)]) if (p.split(/\s+/).length > 75) long.add(p);
      if (/undefined|NaN|₹0\b/.test(gap)) bad.add(`a figure: ${plain(gap)}`);
    }
    expect(gaps).toBeGreaterThan(20); expect(none).toBeGreaterThan(5);
    expect([...bad].slice(0, 5)).toEqual([]); expect([...long].slice(0, 3)).toEqual([]);
  });
});

/** The pairs are what later sentences are written from, so a wrong one teaches a wrong size. Worked by the annuity formula, apart from the engine. */
describe('the standard’s own worked pairs', () => {
  const per = (years: number) => (1 - (1 + 8.45 / 1200) ** (-12 * years)) / (8.45 / 1200), near = (a: number, b: number) => expect(Math.abs(a / b - 1), `${a} against ${b}`).toBeLessThan(0.01);
  it.each(['docs/copy/indian-credit-language-reference.md', '.claude/skills/plain-finance-copy/SKILL.md'])('%s', (file) => {
    const text = readFileSync(file, 'utf8'), cuts = [...text.matchAll(/\((\d+) years left instead of (\d+)\), your maximum eligible loan drops by ₹([\d.]+) lakh \(from ₹([\d.]+) lakh to ₹([\d.]+) lakh\)/g)].map((m) => m.slice(1).map(Number));
    expect(cuts.length).toBeGreaterThan(0);
    for (const [left, full, less, was, now] of cuts as [number, number, number, number, number][]) { expect(was - now).toBeCloseTo(less, 2); near(now, (was * per(left)) / per(full)); }
    expect(text).toMatch(/₹22,108 per month[^|]*₹25\.56 lakh/); near(25.56, (22108 * per(20)) / 1e5);
    expect(text).toMatch(/₹17\.35 lakh larger over 20 years/); near(17.35, (15000 * per(20)) / 1e5); expect(17.35 - 7).toBeCloseTo(10.35, 2);
    const i = 8.45 / 1200, n = 264, even = 39101 * per(22), flat = 39101 / (1 / n + i);
    near(13808, (flat / n) * (1 + i)); near(22.71e5, 39101 * n - even - (i * flat * (n + 1)) / 2); near(10.79e5, even - flat);
  });
});

it('no fault in the source or the deck (`npm run hygiene` reads the built pages too)', () => { expect(hygiene({ built: false }).hits).toEqual([]); }, 30000);

// A ₹35 lakh home: 90% is ₹31.5 lakh, but the 90% band ends at ₹30 lakh and 80% is only ₹28 lakh, so RBI's limit is ₹30 lakh whatever the cash. The page used to blame the down payment.
it('says RBI’s limit decides the loan where the cash would reach as far', () => {
  const s = bySlug('home-loan-eligibility-calculator')!, v = { ...defaults(s), salary: 200000, value: 3500000, down: 350000 }, r = s.compute(v);
  expect([r.headline.label, r.headline.value]).toEqual(['Eligible home loan (limited by RBI LTV)', '₹30 lakh']);
  expect(r.insight).toBe("RBI's limit on this home is ₹30 lakh, so you need ₹1.5 lakh more cash.");
  expect(plain(s.gap!(v))).toMatch(/This limits your loan to ₹30 lakh, although your income supports/);
});
