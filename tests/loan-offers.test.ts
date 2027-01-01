/** Two to four loan offers side by side, each figure worked a second way here: the EMI by the textbook formula, the months one by one, and the APR by halving on the
 * present value of the payments, as RBI's Annex B sets it out. The engine uses Newton's steps and its schedule. */
import { describe, expect, it } from 'vitest';
import { compareOffers, costAt, offerOf, type OfferIn } from '../engine/loan-offers';
import { rateOf } from '../engine/irr';
import apr from '../src/calculators/apr-calculator';
import page from '../src/calculators/loan-offer-comparison-calculator';
import { defaults } from '../src/kit/registry';

const emiOf = (P: number, pct: number, n: number) => { if (pct === 0) return P / n; const i = pct / 1200, g = (1 + i) ** n; return (P * i * g) / (g - 1); };
/** The yearly rate that makes the payments worth the money received, by halving alone. */
const aprBy = (net: number, emi: number, n: number) => { let lo = 0, hi = 0.2; for (let k = 0; k < 200; k++) { const i = (lo + hi) / 2, pv = i === 0 ? emi * n : (emi * (1 - (1 + i) ** -n)) / i; if (pv > net) lo = i; else hi = i; } return lo * 1200; };
/** The loan lived month by month as a lender's ledger runs it: interest to the rupee, the EMI rounded up, the last one whatever is left. */
function ledger(P: number, pct: number, n: number) {
  const emi = Math.ceil(emiOf(P, pct, n) - 1e-9), interest: number[] = [];
  for (let owed = P, k = 0; owed > 0 && k < n; k++) { const i = Math.round((owed * pct) / 1200); interest.push(i); owed = k === n - 1 ? 0 : Math.max(0, owed + i - emi); }
  return { emi, interest };
}
const charges = (P: number, x: OfferIn) => { const fee = Math.round((P * x.feePct) / 100); return fee + Math.round(fee * 0.18) + x.other; };

const A: OfferIn = { ratePct: 8.45, feePct: 0.5, other: 25000, months: 240 }, B: OfferIn = { ratePct: 8.65, feePct: 0, other: 5000, months: 240 };
const C: OfferIn = { ratePct: 8.55, feePct: 0.25, other: 10000, months: 240 }, D: OfferIn = { ratePct: 9.1, feePct: 0, other: 0, months: 180 };

describe('one offer', () => {
  for (const [P, x] of [[4000000, A], [4000000, B], [500000, { ratePct: 10.99, feePct: 2.5, other: 12000, months: 36 }], [1000000, { ratePct: 8.75, feePct: 1, other: 9500, months: 60 }], [100000, { ratePct: 0, feePct: 2, other: 0, months: 12 }]] as [number, OfferIn][]) {
    it(`₹${P} at ${x.ratePct}% over ${x.months} months agrees with a second working`, () => {
      const o = offerOf(P, x)!, own = ledger(P, x.ratePct, x.months), cost = charges(P, x), interest = own.interest.reduce((s, i) => s + i, 0);
      expect(o.emi).toBe(own.emi); expect(o.charges).toBe(cost); expect(o.net).toBe(P - cost); expect(o.interest).toBe(interest); expect(o.cost).toBe(interest + cost);
      expect(o.aprPct).toBeCloseTo(aprBy(P - cost, emiOf(P, x.ratePct, x.months), x.months), 6);
      for (const k of [1, 7, x.months]) expect(costAt(o, k)).toBe(cost + own.interest.slice(0, k).reduce((s, i) => s + i, 0));
      expect(costAt(o, x.months + 50)).toBe(o.cost);
    });
  }
  it('RBI\'s own illustration: ₹20,000 at 15% over 24 months with ₹400 of charges is 17.07%', () => {
    const o = offerOf(20000, { ratePct: 15, feePct: 0, other: 400, months: 24 })!;
    expect(o.net).toBe(19600); expect(o.aprPct.toFixed(2)).toBe('17.07');
  });
  it('is not given when the charges take the whole loan, or the figures make no loan', () => {
    expect(offerOf(50000, { ...A, other: 60000 })).toBeUndefined(); expect(offerOf(0, A)).toBeUndefined(); expect(offerOf(4000000, { ...A, months: 0 })).toBeUndefined();
  });
});

describe('offers compared', () => {
  it('two and four offers have the APR the APR calculator prints for each', () => {
    for (const quotes of [[A, B], [A, B, C, D]]) compareOffers(4000000, quotes)!.offers.forEach((o, i) => {
      const x = quotes[i]!, r = apr.compute({ ...defaults(apr), amount: 4000000, rate: x.ratePct, years: x.months / 12, fee: x.feePct, other: x.other });
      expect(r.headline.value).toBe(`${o.aprPct.toFixed(2)}%`);
    });
  });
  it('the opening case: the lower rate wins, and only if the loan is kept past the break-even', () => {
    const c = compareOffers(4000000, [A, B])!, a = ledger(4000000, 8.45, 240).interest, b = ledger(4000000, 8.65, 240).interest;
    expect(c.best).toEqual([0]); expect(c.next).toBe(1); expect(c.before).toBe(1);
    expect(c.saved).toBe(5000 + b.reduce((s, i) => s + i, 0) - (48600 + a.reduce((s, i) => s + i, 0)));
    let gap = 48600 - 5000, month = 0;
    while (gap > 0) { gap -= b[month]! - a[month]!; month++; }
    expect(c.evenAt).toBe(month);
    expect(costAt(c.offers[0]!, month - 1)).toBeGreaterThan(costAt(c.offers[1]!, month - 1)); expect(costAt(c.offers[0]!, month)).toBeLessThanOrEqual(costAt(c.offers[1]!, month));
  });
  it('from the break-even on, no month has a cheaper offer than the winner, whatever the offers', () => {
    let s = 7; const u = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) {
      const quotes = Array.from({ length: 2 + Math.floor(u() * 3) }, (): OfferIn => ({ ratePct: +(7 + u() * 8).toFixed(2), feePct: +(u() * 3).toFixed(2), other: Math.round(u() * 60000), months: 12 * (1 + Math.floor(u() * 20)) }));
      const c = compareOffers(1500000, quotes)!, w = c.offers[c.byCost[0]!]!, end = Math.max(...quotes.map((q) => q.months)), low = (m: number) => Math.min(...c.offers.map((o) => costAt(o, m)));
      for (let m = c.evenAt; m <= end; m++) expect(costAt(w, m)).toBe(low(m));
      if (c.evenAt > 1) expect(costAt(w, c.evenAt - 1)).toBeGreaterThan(low(c.evenAt - 1));
      expect(c.saved).toBeGreaterThanOrEqual(0);
    }
  });
  it('charges taken from the loan and charges paid in cash the same day come to one APR, with 18% GST on the fee alone; only the cash credited differs', () => {
    const opens = defaults(page), taken = page.compute({ ...opens, how: 0 }), paid = page.compute({ ...opens, how: 1 });
    // By hand: ₹20,000 of fee, ₹3,600 of GST on it, ₹25,000 of other charges. Taken from the loan: ₹39,51,400 comes in on day one. In cash: ₹40,00,000 comes in and ₹48,600 goes out.
    const flows = (first: number[]) => [...first.map((amount) => ({ t: 0, amount })), ...Array.from({ length: 240 }, (_, k) => ({ t: k + 1, amount: -emiOf(4000000, 8.45, 240) }))];
    const [a, b] = [rateOf(flows([3951400]))!.ratePct * 12, rateOf(flows([4000000, -48600]))!.ratePct * 12];
    expect(a).toBeCloseTo(b, 9); expect(taken.figures[0]!.value).toBe(`${a.toFixed(2)}%`); expect(paid.figures[0]!.value).toBe(taken.figures[0]!.value); expect(paid.figures[1]!.value).toBe(taken.figures[1]!.value);
    expect(taken.bars!.ledger!.rows.map((r) => r.shown)).toEqual(['₹39,51,400', '₹39,95,000']); expect(paid.bars!.ledger!.rows.map((r) => r.shown)).toEqual(['₹48,600', '₹5,000']);
  });
  it('two equal offers tie on both counts and save nothing', () => {
    const c = compareOffers(4000000, [A, { ...A }])!;
    expect(c.best).toEqual([0, 1]); expect(c.saved).toBe(0); expect(c.next).toBe(1); expect(c.evenAt).toBe(1);
    expect(compareOffers(4000000, [B, A, { ...A }])!.best).toEqual([1, 2]);
  });
  it('with no fee anywhere the lower rate wins from the first month and each APR is its rate', () => {
    const c = compareOffers(4000000, [{ ...A, feePct: 0, other: 0 }, { ...B, feePct: 0, other: 0 }])!;
    expect(c.evenAt).toBe(1); expect(c.offers.map((o) => +o.aprPct.toFixed(6))).toEqual([8.45, 8.65]);
  });
  it('a longer tenure can have the lower APR and still cost more in all: neither is called best', () => {
    const c = compareOffers(4000000, [{ ratePct: 8.6, feePct: 0, other: 10000, months: 180 }, { ratePct: 8.45, feePct: 0, other: 10000, months: 240 }])!;
    expect(c.byApr).toEqual([1]); expect(c.byCost).toEqual([0]); expect(c.best).toEqual([]);
  });
  it('needs two offers, and every one of them to be a loan', () => {
    expect(compareOffers(4000000, [A])).toBeUndefined(); expect(compareOffers(25000, [A, B])).toBeUndefined();
  });
  it('the yearly return of the lender\'s payments is the same APR, on month-by-month flows', () => {
    const o = offerOf(4000000, A)!, flows = [{ t: 0, amount: -o.net }, ...Array.from({ length: 240 }, (_, k) => ({ t: k + 1, amount: o.exact }))];
    expect(rateOf(flows)!.ratePct * 12).toBeCloseTo(o.aprPct, 6);
  });
});
