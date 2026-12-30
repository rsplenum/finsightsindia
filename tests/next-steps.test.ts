// The links between calculators (src/data/next-steps.ts) and the figures they carry (src/kit/params.ts): every page leads to three
// others, each opens on the reader's own figures, and the answer on a card is the answer the page it opens gives.
import { describe, expect, it } from 'vitest';
import { answerOf, hrefOf, stepsFor, valuesFor, ROUTES } from '../src/data/next-steps';
import { short } from '../src/kit/format';
import { writeParams } from '../src/kit/params';
import { readParams } from '../src/kit/params-read';
import { TOOLS, SPECS, bySlug, defaults } from '../src/kit/registry';
import type { Field, Spec, Values } from '../src/kit/types';

const BAD = /NaN|undefined|Infinity|₹-|−₹/;
/** The page as its script opens it from an address: the figures read, held to each box. */
const opened = (spec: Spec, href: string): Values => valuesFor(spec, readParams(href.split('?')[1] ?? '', spec));
let seed = 11;
const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = (f: Field) => (f.kind === 'choice' ? f.options![Math.floor(next() * f.options!.length)]!.value : Math.min(f.max, Math.max(f.min, +(f.min + Math.round(((f.max - f.min) * next() ** 3) / f.step) * f.step).toFixed(2))));

describe('"Continue with these figures"', () => {
  it('every calculator leads to three others, and none to itself or twice to one', () => {
    for (const s of TOOLS) {
      const v = defaults(s), steps = stepsFor(s.slug, v, s.compute(v)), to = steps.map((x) => x.to);
      expect(new Set(to).size, `${s.slug}: ${to}`).toBe(3);
      expect(to, s.slug).not.toContain(s.slug);
    }
    expect(Object.keys(ROUTES).sort()).toEqual(TOOLS.map((s) => s.slug).sort());
  });
  it('a card sets only boxes its page has, says a figure, and that page opens on the same answer', () => {
    const out: string[] = [];
    for (const s of TOOLS) for (let k = 0; k < 60; k++) {
      const v: Values = k ? Object.fromEntries(s.fields.map((f) => [f.id, next() < 0.4 ? f.value : pick(f)])) : defaults(s);
      const r = s.compute(v);
      if (r.problem) continue;
      const to = stepsFor(s.slug, v, r).map((x) => x.to).join(), first = stepsFor(s.slug, defaults(s), s.compute(defaults(s))).map((x) => x.to).join();
      if (to !== first) out.push(`${s.slug} leads to ${to} on ${JSON.stringify(v)}, and to ${first} as it opens: a card's file is set when the page is built`);
      for (const step of stepsFor(s.slug, v, r)) {
        const at = `${s.slug} to ${step.to} ${JSON.stringify(v)}`, spec = bySlug(step.to)!;
        for (const id of Object.keys(step.set)) if (!spec.fields.some((f) => f.id === id)) out.push(`${at}: no box "${id}"`);
        const a = answerOf(step, spec), href = hrefOf(step);
        if (BAD.test(step.ask + href + JSON.stringify(a ?? ''))) out.push(`${at}: "${step.ask}" ${href} ${JSON.stringify(a)}`);
        if (k === 0 && !a) out.push(`${at}: no answer on the opening card`);
        const there = spec.compute(opened(spec, href));
        if (a && (there.problem || there.caseLine !== a.of)) out.push(`${at}: the card is worked on "${a.of}", the page opens on "${there.caseLine}"`);
      }
    }
    expect(out.slice(0, 8)).toEqual([]);
  }, 30_000); // three pages' sums for every one of some 3,000 cases
  it('a card that opens the SWP page leads with the monthly income, which grows with the corpus, and says how long it lasts under it', () => {
    const s = bySlug('step-up-sip-calculator')!, swp = bySlug('swp-calculator')!, seen: string[] = [];
    for (const monthly of [5000, 10000, 25000, 100000]) {
      const v = { ...defaults(s), monthly }, step = stepsFor(s.slug, v, s.compute(v)).find((x) => x.to === 'swp-calculator')!, a = answerOf(step, swp)!, there = valuesFor(swp, step.set);
      // The second working: 6% of the corpus in a year, over twelve months, to the ₹100.
      expect(there.monthly).toBe(Math.round((there.corpus! * 0.06) / 12 / 100) * 100);
      expect([a.label, a.value, a.unit]).toEqual(['Monthly SWP income', short(there.monthly!), '/month']);
      expect(a.note).toBe(`Lasts ${swp.compute(there).headline.value.replace(' years', ' yrs').replace(/ months?/, ' mos')} (rising 6% p.a.)`);
      seen.push(a.value);
    }
    expect(new Set(seen).size, seen.join()).toBe(seen.length);
  });
  it('names the gap a withdrawal plan leaves, and what fills it, and says neither where the money lasts', () => {
    const s = bySlug('swp-calculator')!, v = defaults(s), asks = (x: Values) => stepsFor(s.slug, x, s.compute(x)).map((q) => q.ask);
    expect(asks(v)).toEqual(['Bridge the 3 yr 8 mo shortfall with a SIP', 'Build a larger retirement corpus', 'Purchasing power of ₹50,000 in 25 years']);
    expect(asks({ ...v, monthly: 30000 }).join()).not.toMatch(/shortfall|larger/);
    for (const t of TOOLS) { const d = defaults(t); for (const q of stepsFor(t.slug, d, t.compute(d))) expect(q.ask, t.slug).not.toMatch(/what's left|\ba 8%|\bvs your/); }
  });
  it('sends the cheap families to the pages the owner named', () => {
    const leads = (slug: string) => { const s = bySlug(slug)!, v = defaults(s); return stepsFor(slug, v, s.compute(v)).map((x) => x.to); };
    // The three on a journey lead first to the steps after them (tests/journeys.test.ts; the owner, 30-12-2026).
    expect(leads('income-tax-calculator')).toEqual(['capital-gains-tax-calculator', 'salary-calculator', 'home-loan-eligibility-calculator']);
    expect(leads('hra-calculator')).toEqual(['income-tax-calculator', 'capital-gains-tax-calculator', 'salary-calculator']);
    expect(leads('home-loan-emi-calculator')).toEqual(['loan-offer-comparison-calculator', 'home-loan-balance-transfer-calculator', 'loan-prepayment-calculator']);
    expect(leads('emi-calculator')).toEqual(['home-loan-eligibility-calculator', 'loan-prepayment-calculator', 'personal-loan-emi-calculator']);
    for (const slug of ['car-loan-emi-calculator', 'personal-loan-emi-calculator', 'apr-calculator']) expect(leads(slug), slug).toContain('loan-offer-comparison-calculator'); // the owner, 30-12-2026
    for (const slug of ['sip-calculator', 'step-up-sip-calculator', 'lumpsum-calculator', 'epf-calculator', 'ppf-calculator']) expect(leads(slug)).toEqual(['retirement-calculator', 'swp-calculator', 'purchasing-power-calculator']);
  });
  it('carries the whole of what a SIP grows to into the withdrawal plan', () => {
    const s = bySlug('sip-calculator')!, v: Values = { ...defaults(s), monthly: 20000, years: 10 }, r = s.compute(v);
    // A second working of the sum, as a plain running balance: a payment at the start of each month, then a month's growth.
    let sum = 0;
    const month = Math.abs(ofMonth(v.rate!) - 1);
    for (let m = 0; m < 120; m++) sum = (sum + 20000) * (1 + month);
    const corpus = stepsFor(s.slug, v, r).find((x) => x.to === 'swp-calculator')!.set.corpus!;
    expect(Math.abs(corpus - sum)).toBeLessThan(2);
  });
});
const ofMonth = (rate: number) => 1 + rate / 1200;

describe('figures in an address', () => {
  it('every calculator opens again on the figures it wrote', () => {
    for (const s of SPECS) for (let k = 0; k < 12; k++) {
      const v = valuesFor(s, Object.fromEntries(s.fields.map((f) => [f.id, pick(f)])));
      for (const whole of [false, true]) expect(opened(s, `?${writeParams(s, v, whole)}`), `${s.slug} ${JSON.stringify(v)}`).toEqual(v);
    }
  });
  it('the opening case leaves the address bar bare, and a copied link says every main figure', () => {
    for (const s of SPECS) {
      const v = defaults(s);
      expect(writeParams(s, v)).toBe('');
      expect(Object.keys(Object.fromEntries(new URLSearchParams(writeParams(s, v, true))))).toEqual(s.fields.filter((f) => !f.more && (!f.when || f.when(v))).map((f) => f.id));
    }
  });
  const read = (slug: string, q: string) => readParams(q, bySlug(slug)!);
  it('the plain names work on every kind of page', () => {
    expect(read('emi-calculator', '?amount=6800000&rate=8.5&years=20')).toEqual({ amount: 6800000, rate: 8.5, years: 20 });
    expect(read('salary-calculator', '?salary=1800000')).toEqual({ ctc: 1800000 });
    expect(read('salary-calculator', '?ctc=18,00,000')).toEqual({ ctc: 1800000 });
    expect(read('sip-calculator', '?amount=5000&years=12')).toMatchObject({ monthly: 5000, years: 12 });
    expect(read('swp-calculator', '?amount=8680000')).toMatchObject({ corpus: 8680000 });
    const hra = read('hra-calculator', '?basic=600000&hra=240000&rent=300000&city=pune');
    expect([hra.salary, hra.hra, hra.rent]).toEqual([600000, 240000, 300000]);
    expect(hra.city).toBe(read('hra-calculator', '?city=bengaluru').city);
    expect(read('hra-calculator', '?city=jaipur').city).not.toBe(hra.city);
  });
  it('months and years are read in the unit of the box', () => {
    const s = bySlug('rd-calculator')!;
    expect(s.fields.find((f) => f.id === 'months')!.kind).toBe('months');
    expect(read('rd-calculator', '?years=2')).toEqual({ months: 24 });
    expect(read('emi-calculator', '?months=60')).toEqual({ years: 5 });
  });
  it('what cannot be read or placed is left out, never guessed', () => {
    for (const q of ['?amount=', '?amount=abc', '?utm_source=x', '?years=long', '?rate=']) expect(read('emi-calculator', q), q).toEqual({});
  });
});
