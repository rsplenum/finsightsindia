// The four decisions that take several pages (src/data/journeys.ts), what "Copy summary" puts on the clipboard (src/kit/share.ts), and one loan's one APR.
import { describe, expect, it } from 'vitest';
import { LIVE, journeyOf } from '../src/data/journeys';
import { answerOf, hrefOf, stepsFor, trailFor } from '../src/data/next-steps';
import { SPECS, TOOLS, bySlug, defaults } from '../src/kit/registry';
import { readParams } from '../src/kit/params-read';
import { summaryText } from '../src/kit/share';
import { inputsHtml } from '../src/kit/render';
import type { Values } from '../src/kit/types';

const steps = (slug: string, v: Values = {}) => { const s = bySlug(slug)!, at: Values = { ...defaults(s), ...v }; return stepsFor(slug, at, s.compute(at)); };

describe('the journeys', () => {
  it('are the four the owner named, in order, with no step drawn before it has a page', () => {
    expect(LIVE.map((j) => [j.name, j.stops.map((s) => s.at[0])])).toEqual([
      ['Home buying journey', ['home-loan-eligibility-calculator', 'home-loan-emi-calculator', 'loan-offer-comparison-calculator', 'loan-prepayment-calculator', 'home-loan-balance-transfer-calculator']],
      ['Salary and tax journey', ['salary-calculator', 'hra-calculator', 'income-tax-calculator', 'capital-gains-tax-calculator']],
      ['Investing and retirement journey', ['sip-calculator', 'retirement-calculator', 'swp-calculator', 'purchasing-power-calculator']],
      ['Business loan journey', ['dscr-calculator', 'working-capital-calculator', 'apr-calculator']],
    ]);
    const all = LIVE.flatMap((j) => j.stops.flatMap((s) => s.at));
    expect(new Set(all).size).toBe(all.length);
    for (const slug of all) expect(bySlug(slug), slug).toBeTruthy();
  });
  it('a page on one offers the steps after it, up to the three there is room for, before anything else unless its own cards already hold them', () => {
    for (const j of LIVE) j.stops.forEach((stop, i) => stop.at.forEach((slug) => {
      const to = steps(slug).map((s) => s.to), after = j.stops.slice(i + 1, i + 4).map((s) => s.at[0]!);
      for (const a of after) expect(to, slug).toContain(a);
      const kept = to.filter((x) => journeyOf(x)?.journey === j).map((x) => journeyOf(x)!.at).filter((x, n, all) => all.indexOf(x) === n); // one stop may hold two pages
      expect(kept.filter((k) => k > i), slug).toEqual(after.map((_, k) => i + 1 + k));
    }));
  });
  it('every other step of a page\'s journey is reached with a figure of the reader\'s, on boxes that page has', () => {
    for (const j of LIVE) for (const stop of j.stops) for (const slug of stop.at) {
      const s = bySlug(slug)!, v = defaults(s), trail = trailFor(slug, v, s.compute(v));
      for (const t of trail) {
        const there = bySlug(t.to)!;
        for (const id in t.set) expect(there.fields.some((f) => f.id === id), `${slug} to ${t.to}: ${id}`).toBe(true);
        expect(answerOf(t, there), `${slug} to ${t.to}`).toBeTruthy();
        expect(Object.keys(readParams(hrefOf(t).split('?')[1] ?? '', there)).length).toBeGreaterThan(0);
      }
    }
  });
  it('carries the figures of the case: the loan, the pay, the exempt HRA, the highest slab', () => {
    expect(steps('home-loan-emi-calculator', { amount: 7000000, rate: 9, years: 15 }).map((s) => s.set)).toMatchObject([{ amount: 7000000, rateA: 9, years: 15 }, { amount: 7000000, rate: 9, years: 15 }, { owed: 7000000, left: 180, old: 9 }]);
    // Exempt HRA of ₹2.6 lakh, by hand: rent 3,60,000 less a tenth of 10,00,000. It is entered under its own section, and the tax page uses it whole.
    const [taxed] = steps('hra-calculator'), page = bySlug('income-tax-calculator')!;
    expect(taxed!.set).toEqual({ salary: 2000000, by: 1, rest: 260000 });
    expect(page.compute({ ...defaults(page), ...taxed!.set } as Values).working.flatMap((w) => w.lines).some((l) => l.label === 'Exempt HRA and others' && l.value === '₹2,60,000')).toBe(true);
    expect(steps('income-tax-calculator', { salary: 3000000 })[0]!.set.slab).toBe(30);
    expect(steps('income-tax-calculator', { salary: 1500000 })[0]!.set.slab).toBe(15);
  });
});

describe('"Copy summary"', () => {
  it('is the answer in plain lines and the page\'s clean address, on every page', () => {
    for (const s of SPECS) {
      const r = s.compute(defaults(s)), text = summaryText(s.h1, r, `https://arthametic.com/${s.slug}/?amount=5000000&salary=1500000#summary`), lines = text.split('\n');
      expect(lines[0]).toBe(s.h1);
      expect(text).toContain(`${r.headline.label}: ${r.headline.value}`);
      for (const f of r.figures) expect(text).toContain(`${f.label}: ${f.value}`);
      expect(lines.at(-1)).toBe(`https://arthametic.com/${s.slug}/`);
      expect(text, s.slug).not.toMatch(/https?:\/\/\S*[?&#=]|undefined|NaN|<[a-z]/);
    }
  });
  it('the case the printed sheet shows is every box in use, each figure whole', () => {
    const s = bySlug('income-tax-calculator')!, v = { ...defaults(s), by: 1, c80: 200000 }, html = inputsHtml(s.fields, v);
    expect(html).toContain('<th scope="row">80C / Sec 123</th><td>₹2,00,000</td>');
    expect(inputsHtml(s.fields, defaults(s))).not.toContain('Sec 123');
    for (const t of TOOLS) expect((inputsHtml(t.fields, defaults(t)).match(/<tr>/g) ?? []).length, t.slug).toBe(t.fields.filter((f) => !f.when || f.when(defaults(t))).length);
  });
});

describe('one loan, one APR', () => {
  const pl = bySlug('personal-loan-emi-calculator')!, apr = bySlug('apr-calculator')!, aprOf = (r: ReturnType<typeof pl.compute>) => [r.headline, ...r.figures].find((f) => /APR/.test(f.label))!.value;
  it('the personal loan page and the APR page agree on the same loan and fee, GST and all', () => {
    for (const amount of [100000, 500000, 2500000]) for (const rate of [10.5, 14, 24]) for (const years of [1, 3, 5]) for (const fee of [0, 1, 2, 3.5]) {
      const a = pl.compute({ ...defaults(pl), amount, rate, years, fee }), b = apr.compute({ ...defaults(apr), amount, rate, years, fee, other: 0 });
      expect(aprOf(a), JSON.stringify({ amount, rate, years, fee })).toBe(aprOf(b));
    }
  });
  it('the APR is right by hand: the EMIs discounted at it come to the money credited, after the fee and 18% GST', () => {
    const v = { ...defaults(pl), amount: 500000, rate: 12, years: 3, fee: 2 }, r = pl.compute(v), i = 0.01, emi = Math.round((500000 * i * (1 + i) ** 36) / ((1 + i) ** 36 - 1)), credited = 500000 - 500000 * 0.02 * 1.18;
    const m = parseFloat(aprOf(r)) / 1200, worth = Array.from({ length: 36 }, (_, k) => emi / (1 + m) ** (k + 1)).reduce((a, b) => a + b, 0);
    expect(r.figures.find((f) => f.label === 'Processing fee (incl. 18% GST)')!.value).toBe('₹11,800');
    expect(Math.abs(worth - credited)).toBeLessThan(80); // the APR is printed to two places
  });
});
