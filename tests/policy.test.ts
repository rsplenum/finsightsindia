/**
 * The insurance policy's return, worked more than one way:
 *  - the rate found by halving, against the old site's XIRR (Newton's method on dated payments), kept as a second working;
 *  - the rate proved by walking the premiums forward at it, year by year, to exactly what the policy pays;
 *  - the other route (a term plan and an investment) by its year-by-year walk against the closed formula for an annuity;
 *  - a published worked example of the internal rate of return, read from its source.
 */
import { describe, expect, it } from 'vitest';
import { irr, otherRouteEnds, policyReturn, type PolicyIn } from '../engine/policy';
import { calculateXIRR } from '../engine/deep/utils/xirr';

const BASE: PolicyIn = { premium: 100000, payYears: 10, term: 20, maturity: 2400000, income: 0, incomeFrom: 11, termPremium: 2500, elsewherePct: 7 };
const INCOME: PolicyIn = { premium: 200000, payYears: 12, term: 30, maturity: 2400000, income: 250000, incomeFrom: 14, termPremium: 6000, elsewherePct: 7 };

/** The old site's XIRR on the same money, each payment given a date a whole number of years from the first. */
const dated = (x: PolicyIn) => {
  const at = (years: number) => new Date(Date.UTC(2001 + years, 0, 1));
  const flows: { amount: number; date: Date }[] = [];
  for (let t = 0; t < x.payYears; t++) flows.push({ amount: -x.premium, date: at(t) });
  for (let y = Math.max(1, x.incomeFrom); y <= x.term; y++) if (x.income > 0) flows.push({ amount: x.income, date: at(y) });
  if (x.maturity > 0) flows.push({ amount: x.maturity, date: at(x.term) });
  return calculateXIRR(flows);
};

describe('the internal rate of return', () => {
  it('gives the published example: 8.7% after five years, −2.1% after four, −44.4% after two', () => {
    // Microsoft, "IRR function", example table, read 23-12-2026:
    // https://support.microsoft.com/en-us/office/irr-function-64925eaa-9988-495b-b290-3ad0c163c1bc
    // "-$70,000 Initial cost of a business; $12,000, $15,000, $18,000, $21,000, $26,000 net income for the first to fifth
    // years. =IRR(A2:A6) after four years -2.1%; =IRR(A2:A7) after five years 8.7%; =IRR(A2:A4,-10%) after two years -44.4%".
    const money = [-70000, 12000, 15000, 18000, 21000, 26000];
    expect((irr(money)! * 100).toFixed(1)).toBe('8.7');
    expect((irr(money.slice(0, 5))! * 100).toFixed(1)).toBe('-2.1');
    expect((irr(money.slice(0, 3))! * 100).toFixed(1)).toBe('-44.4');
  });
  it('is the rate at which the money nets to nothing, and there is none where nothing comes back or nothing is paid', () => {
    const money = [-100000, 0, 0, 133100]; // 1,00,000 at 10% for three years is 1,33,100
    expect(irr(money)!).toBeCloseTo(0.1, 12);
    expect(irr([-100, 0, 0])).toBeUndefined();
    expect(irr([100, 50])).toBeUndefined();
  });
});

describe('a policy\'s return', () => {
  it('₹1 lakh a year for 10 years, ₹24 lakh at the end of year 20', () => {
    const x = policyReturn(BASE);
    expect([x.paid, x.received, x.gain, x.incomeTotal]).toEqual([1000000, 2400000, 1400000, 0]);
    // A second working by hand: premiums at times 0 to 9 grown to time 20 at rate r are P(1+r)^11 × ((1+r)^10 − 1) ÷ r.
    // Worked by logarithms apart from the engine: at 5% that is 21,51,246 and at 6% it is 25,02,108, so the rate that gives
    // 24,00,000 lies between them.
    const grown = (r: number) => 100000 * Math.pow(1 + r, 11) * (Math.pow(1 + r, 10) - 1) / r;
    expect(Math.round(grown(0.05))).toBe(2151246);
    expect(Math.round(grown(0.06))).toBe(2502108);
    expect(x.yieldPct!).toBeGreaterThan(5); expect(x.yieldPct!).toBeLessThan(6);
    expect(grown(x.yieldPct! / 100)).toBeCloseTo(2400000, 4);
    expect(x.grown.premiums).toBeCloseTo(2400000, 4);
  });
  it('agrees with the old site\'s XIRR, for a lump sum, an income, and both', () => {
    // Returns above zero only: the old XIRR gives no answer for a policy that pays back less than it took (its Newton step
    // does not settle there), which the walk in the next test covers.
    for (const p of [BASE, INCOME, { ...INCOME, maturity: 0 }, { ...BASE, payYears: 1, term: 1, maturity: 104000 }, { ...INCOME, incomeFrom: 5 }]) {
      const ours = policyReturn(p).yieldPct!, theirs = dated(p);
      expect(theirs, JSON.stringify(p)).not.toBeNull();
      // The old XIRR counts days and divides by 365, so its year is a shade short where a leap day falls, and it rounds to two
      // places: the two agree to three hundredths of a point, the widest gap being at the highest return.
      expect(Math.abs(ours - theirs!), JSON.stringify(p)).toBeLessThan(0.03);
    }
  });
  it('is proved by walking the premiums forward at it: they pay every income and end at the lump sum', () => {
    for (const p of [BASE, INCOME, { ...INCOME, maturity: 0 }, { ...INCOME, incomeFrom: 5 }, { ...BASE, maturity: 900000 }]) {
      const r = policyReturn(p).yieldPct! / 100;
      let pot = 0;
      for (let y = 1; y <= p.term; y++) { pot = (pot + (y <= p.payYears ? p.premium : 0)) * (1 + r); if (y >= p.incomeFrom) pot -= p.income; }
      expect(pot, JSON.stringify(p)).toBeCloseTo(p.maturity, 3);
      const x = policyReturn(p);
      expect(x.grown.premiums - x.grown.income).toBeCloseTo(p.maturity, 3);
    }
  });
  it('rises with what the policy pays and falls with what it costs', () => {
    const y = (p: Partial<PolicyIn>) => policyReturn({ ...BASE, ...p }).yieldPct!;
    for (let m = 1000000; m < 4000000; m += 250000) expect(y({ maturity: m + 250000 })).toBeGreaterThan(y({ maturity: m }));
    for (let p = 50000; p < 200000; p += 25000) expect(y({ premium: p + 25000 })).toBeLessThan(y({ premium: p }));
    expect(y({ maturity: 1000000 })).toBeCloseTo(0, 9); // premiums handed back and nothing more: no return at all
    expect(y({ maturity: 800000 })).toBeLessThan(0);
  });
  it('has no return where the policy pays nothing back', () => {
    expect(policyReturn({ ...BASE, maturity: 0 }).yieldPct).toBeUndefined();
  });
});

describe('a term plan and an investment instead', () => {
  /** Paid at the start of each of n years and grown to the end of year n at rate i: an annuity due. */
  const due = (i: number, n: number) => (i === 0 ? n : (1 + i) * (Math.pow(1 + i, n) - 1) / i);
  it('ends where the closed formula says: the invested years grown on, less the term plan paid from it afterwards', () => {
    for (const e of [0, 4, 7, 10, 12]) {
      const i = e / 100, x = policyReturn({ ...BASE, elsewherePct: e });
      const byFormula = 97500 * due(i, 10) * Math.pow(1 + i, 10) - 2500 * due(i, 10);
      expect(Math.abs(x.other.ends - byFormula), `at ${e}%`).toBeLessThanOrEqual(0.5);
      expect(x.other.ahead).toBe(x.other.ends - 2400000);
      expect(otherRouteEnds(BASE, e)).toBe(x.other.ends);
    }
    // By hand at 7%: 97,500 × 14.783599 = 14,41,400.9 after ten years; × 1.967151 = 28,35,453.9; less 2,500 × 14.783599 = 36,959.0.
    expect(Math.abs(policyReturn(BASE).other.ends - 2798495)).toBeLessThanOrEqual(1);
    expect([policyReturn(BASE).other.investYearly, policyReturn(BASE).other.termTotal]).toEqual([97500, 50000]);
  });
  it('is a ledger that adds up as printed, every year, with an income drawn too', () => {
    for (const p of [BASE, INCOME, { ...INCOME, elsewherePct: 2 }, { ...BASE, premium: 100000.4, termPremium: 2500.3 }]) {
      let before = 0, put = 0, out = 0;
      const x = policyReturn(p);
      for (const r of x.other.rows) { expect(before + r.paidIn + r.growth - r.takenOut, `year ${r.year}`).toBe(r.balance); before = r.balance; put += r.paidIn; out += r.takenOut; }
      expect(x.other.rows).toHaveLength(p.term);
      expect(before).toBe(x.other.ends);
      expect(put).toBe(Math.round((p.premium - p.termPremium) * p.payYears));
      expect(out).toBe(Math.round(p.termPremium * (p.term - p.payYears) + p.income * x.incomeYears));
    }
  });
  it('ends level with the policy at the matching return, which is below the policy\'s own once the cover is paid for', () => {
    for (const p of [BASE, INCOME, { ...BASE, termPremium: 0 }]) {
      const x = policyReturn(p), m = x.other.matchPct!;
      expect(Math.abs(otherRouteEnds(p, m) - Math.round(p.maturity)), JSON.stringify(p)).toBeLessThanOrEqual(1);
      if (p.termPremium > 0) expect(m).toBeGreaterThan(x.yieldPct!); else expect(m).toBeCloseTo(x.yieldPct!, 9);
    }
  });
  it('ends higher the more the investment earns, and says the year it runs short when asked for too much', () => {
    for (let e = 0; e < 20; e++) expect(otherRouteEnds(BASE, e + 1)).toBeGreaterThan(otherRouteEnds(BASE, e));
    expect(policyReturn(BASE).other.shortIn).toBeUndefined();
    const greedy = policyReturn({ ...INCOME, income: 900000, elsewherePct: 1 });
    expect(greedy.other.shortIn).toBeGreaterThan(14);
    expect(greedy.other.rows[greedy.other.shortIn! - 1]!.balance).toBeLessThan(0);
    expect(greedy.other.rows[greedy.other.shortIn! - 2]!.balance).toBeGreaterThanOrEqual(0);
  });
});
