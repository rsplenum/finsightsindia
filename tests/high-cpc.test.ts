/**
 * The engines behind gold loans, loan eligibility on a salary, IRR and XIRR, APR, net worth, interest by the day, one-year DSCR and a loan transfer.
 * Every sum is worked a second way here, by a method of its own (a month-by-month balance, a search by halving, a count in whole paise), and set beside
 * a public worked figure where one exists:
 *  - RBI, Key Facts Statement circular (RBI/2024-25/18, 15 April 2024), Annex B: ₹20,000 at 15% over 24 months with ₹400 of charges, APR 17.07%.
 *  - Microsoft, "IRR function" and "XIRR function" (support.microsoft.com): −70,000 then 12,000, 15,000, 18,000, 21,000, 26,000 gives 8.7%, and −2.1% after
 *    four years; −10,000 on 1 January 2008, 2,750 on 1 March, 4,250 on 30 October, 3,250 on 15 February 2009 and 2,750 on 1 April gives 37.34%.
 */
import { describe, expect, it } from 'vitest';
import { goldCeiling, goldCost, goldLoan, goldValue, type GoldRepay } from '../engine/gold-loan';
import { byIncome, carBudget, carLoan, gapOf, incomeFor, monthsFor, personalLoan, propertyLoan } from '../engine/borrowing';
import { datedReturn, rateOf, worthAt, yearlyFlows, yearlyReturn, type Flow } from '../engine/irr';
import { irr } from '../engine/policy';
import { aprBySteps, aprOf } from '../engine/apr';
import { feeLoan, flatLoan, balanceTransfer } from '../engine/loan-cases';
import { rateFromPayment } from '../engine/loan-rate';
import { transferPlan } from '../engine/loan-transfer';
import { netWorth } from '../engine/net-worth';
import { dayInterest, interestFor } from '../engine/day-interest';
import { dscr, statusOf } from '../engine/dscr';

let seed = 7;
const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const between = (lo: number, hi: number, step = 1) => +(Math.round((lo + (hi - lo) * next()) / step) * step).toFixed(4);

/** A loan run month by month in whole rupees, with no code of the engine's: its EMI up to the rupee, its interest, its balance after each month. */
function run(amount: number, ratePct: number, months: number, pay?: number) {
  const i = ratePct / 1200, exact = i === 0 ? amount / months : (amount * i) / (1 - (1 + i) ** -months), emi = pay ?? Math.ceil(exact - 1e-7), left: number[] = [], paid: number[] = [], charged: number[] = [];
  let b = amount;
  for (let k = 0; b > 0 && k < 2000; k++) { const g = Math.round((b * ratePct) / 1200), last = pay === undefined && k === months - 1, p = last ? b + g : Math.min(emi, b + g); charged.push(g); paid.push(p); b += g - p; left.push(b); }
  return { emi, exact, left, paid, interest: charged.reduce((a, g) => a + g, 0), charged };
}
/** The largest loan, to the thousand below, whose exact EMI fits: counted up by halving on the EMI, never from a present value. */
function mostLoan(room: number, ratePct: number, months: number) {
  let lo = 0, hi = 1e7;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (run(mid * 1000, ratePct, 1).exact >= 0 && exactEmi(mid * 1000, ratePct, months) <= room + 1e-6) lo = mid; else hi = mid; }
  return lo * 1000;
}
const exactEmi = (P: number, r: number, n: number) => { const i = r / 1200; return i === 0 ? P / n : (P * i * (1 + i) ** n) / ((1 + i) ** n - 1); };

describe('a loan against gold', () => {
  /** Second working: every loan from nothing up, a thousand steps between, asked whether its own band allows it. */
  const allowed = (loan: number, value: number) => loan <= (value * (loan <= 250000 ? 85 : loan <= 500000 ? 80 : 75)) / 100 + 1e-6;
  const highest = (value: number) => { let best = 0; for (const top of [250000, 500000, 1e12]) { let lo = 0, hi = Math.min(top, value); while (hi - lo > 0.01) { const mid = (lo + hi) / 2; if (allowed(mid, value)) lo = mid; else hi = mid; } for (const x of [lo, Math.min(top, value)]) if (allowed(x, value)) best = Math.max(best, x); } return best; };
  it('stands at each edge of RBI\'s bands exactly where the rule puts it', () => {
    expect(goldCeiling(200000)).toEqual({ owed: 170000, pct: 85 });
    expect(goldCeiling(250000 / 0.85).owed).toBeCloseTo(250000, 6);
    expect(goldCeiling(300000)).toEqual({ owed: 250000, pct: 85, held: 250000 }); // 80% would be only ₹2.4 lakh
    expect(goldCeiling(312500).owed).toBe(250000);
    expect(goldCeiling(312600)).toEqual({ owed: 250080, pct: 80 });
    expect(goldCeiling(625000)).toEqual({ owed: 500000, pct: 80 });
    expect(goldCeiling(660000)).toEqual({ owed: 500000, pct: 80, held: 500000 }); // 75% would be only ₹4.95 lakh
    expect(goldCeiling(700000)).toEqual({ owed: 525000, pct: 75 });
  });
  it('agrees with a search of every loan, and never falls as the gold grows', () => {
    let was = 0;
    for (let value = 1000; value <= 1200000; value += 1000) { const x = goldCeiling(value).owed; expect(Math.abs(x - highest(value)), String(value)).toBeLessThan(0.05); expect(x).toBeGreaterThanOrEqual(was); was = x; }
  });
  const base = { grams: 50, karat: 22, pricePerGram: 12545, ratePct: 9.5, months: 12 };
  it('values the gold by its purity: 50 g of 22K at ₹12,545 a gram is ₹5,74,979', () => {
    expect(goldValue(50, 22, 12545)).toBe(Math.floor((50 * 12545 * 11) / 12));
    expect(goldValue(10, 24, 12545)).toBe(125450);
    expect(goldValue(10, 18, 12000)).toBe(90000);
  });
  it('a bullet loan is cut so that principal and interest together stay within the limit, and one rupee more would not', () => {
    for (let k = 0; k < 400; k++) {
      const x = { ...base, grams: between(1, 400, 0.5), ratePct: between(7, 24, 0.25), months: between(1, 30), repay: 'bullet' as const }, g = goldLoan(x)!, months = Math.min(12, x.months), t = 1 + (x.ratePct * months) / 1200;
      expect(g.months).toBe(months); expect(g.cut).toBe(x.months > 12);
      expect(g.loan * t).toBeLessThanOrEqual(highest(g.value) + 0.02);
      expect((g.loan + 1) * t).toBeGreaterThan(highest(g.value) - 0.02);
      expect(g.atEnd).toBe(g.loan + Math.round((g.loan * x.ratePct * months) / 1200));
      expect(g.assessed).toBe(g.atEnd > 250000);
    }
  });
  it('each way of repaying costs what a month-by-month balance says', () => {
    for (let k = 0; k < 200; k++) {
      const loan = between(10000, 3000000), rate = between(7, 24, 0.25), n = between(1, 36);
      const e = run(loan, rate, n), emi = goldCost(loan, rate, n, 'emi')!, only = goldCost(loan, rate, n, 'interest')!;
      expect([emi.monthly, emi.interest]).toEqual([e.paid[0], e.interest]);
      let sum = 0; for (let m = 0; m < n; m++) sum += Math.round((loan * rate) / 1200);
      expect([only.interest, only.atEnd]).toEqual([sum, loan]);
    }
  });
  it('counts gold only up to the weight one borrower may pledge, and a lender\'s lower limit but never a higher one', () => {
    const g = (more: object) => goldLoan({ ...base, repay: 'emi' as GoldRepay, ...more })!;
    expect([g({ grams: 1000 }).weightCap, g({ grams: 1200 }).weightCap, g({ grams: 50, coins: true }).weightCap, g({ grams: 60, coins: true }).weightCap]).toEqual([undefined, 1000, undefined, 50]);
    expect(g({ grams: 1200 }).loan).toBe(g({ grams: 1000 }).loan);
    expect(g({ ownLtvPct: 60 }).loan).toBe(Math.floor(g({}).value * 0.6));
    expect(g({ ownLtvPct: 85 }).loan).toBe(g({}).loan);
    expect(g({}).loan).toBe(Math.floor(574979 * 0.8));
  });
});

describe('a loan on an income', () => {
  it('the income limit is the largest loan whose EMI fits the room, found a second way by halving', () => {
    for (let k = 0; k < 250; k++) {
      const x = { income: between(20000, 500000, 500), foirPct: between(40, 60, 5), otherEmi: between(0, 30000, 500), ratePct: between(8, 24, 0.25), months: between(1, 7) * 12 }, b = byIncome(x)!, room = (x.income * x.foirPct) / 100 - x.otherEmi;
      expect(b.room).toBeCloseTo(room, 6);
      expect(b.loan, JSON.stringify(x)).toBe(room > 0 ? mostLoan(room, x.ratePct, x.months) : 0);
    }
  });
  it('₹75,000 a month at 50%, 11.5% and 5 years', () => {
    const p = personalLoan({ income: 75000, foirPct: 50, otherEmi: 0, ratePct: 11.5, months: 60 })!, r = run(p.loan, 11.5, 60);
    expect(p.loan).toBe(Math.floor((37500 * (1 - (1 + 0.115 / 12) ** -60)) / (0.115 / 12) / 1000) * 1000);
    expect([p.emi, p.interest]).toEqual([r.emi, r.interest]);
    // ₹1,000 a month already paid takes off the loan ₹1,000 a month would repay.
    const less = personalLoan({ income: 75000, foirPct: 50, otherEmi: 1000, ratePct: 11.5, months: 60 })!;
    expect(Math.abs(p.loan - less.loan - p.perThousand)).toBeLessThanOrEqual(1000);
  });
  it('the extra income it names closes the gap, and a hundred rupees less does not', () => {
    for (let k = 0; k < 200; k++) {
      const x = { income: between(20000, 200000, 500), foirPct: 50, otherEmi: between(0, 9000, 500), ratePct: between(8, 20, 0.25), months: 60 }, b = byIncome(x)!, want = b.loan + between(2, 900) * 1000, g = gapOf(x, want, b.loan)!;
      expect(g.shortfall).toBe(want - b.loan);
      expect(byIncome({ ...x, income: x.income + g.extraIncome })!.loan).toBeGreaterThanOrEqual(want);
      expect(g.emiNeeded).toBe(run(want, x.ratePct, 60).emi);
      expect(byIncome({ ...x, income: x.income + g.extraIncome - 100 })!.loan).toBeLessThan(want);
    }
    expect(gapOf({ income: 50000, foirPct: 50, otherEmi: 0, ratePct: 10, months: 60 }, 500000, 499500)).toBeUndefined();
    expect(incomeFor(20000, 50, 5000)).toBe(50000);
  });
  it('the shortest tenure that fits is the shortest: a month less does not', () => {
    const m = monthsFor(1400000, 25000, 11.5, 84)!;
    expect(run(1400000, 11.5, m).emi).toBeLessThanOrEqual(25000);
    expect(run(1400000, 11.5, m - 1).emi).toBeGreaterThan(25000);
    expect(monthsFor(5000000, 25000, 11.5, 84)).toBeUndefined();
  });
});

describe('a car loan and its down payment', () => {
  const base = { income: 85000, foirPct: 50, otherEmi: 0, ratePct: 9.2, months: 60, price: 1200000, cash: 200000, ltvPct: 85 };
  it('the opening case: ₹10 lakh is needed, ₹10.2 lakh is allowed on the price, so there is no gap', () => {
    const c = carLoan(base)!;
    expect([c.needed, c.byPrice, c.eligible, c.sets, c.taken, c.gap]).toEqual([1000000, 1020000, 1020000, 'price', 1000000, undefined]);
    expect(c.schedule!.first).toBe(run(1000000, 9.2, 60).emi);
  });
  it('the cash it asks for buys the car, the budget it names is the dearest car, and the parts make the price', () => {
    for (let k = 0; k < 400; k++) {
      const x = { ...base, income: between(20000, 300000, 1000), price: between(300000, 5000000, 1000), cash: between(0, 1500000, 1000), ltvPct: between(75, 100, 1), otherEmi: between(0, 20000, 500) }, c = carLoan(x)!;
      expect(c.eligible).toBe(Math.min(c.loan, Math.floor((x.price * x.ltvPct) / 100 / 1000 + 1e-9) * 1000));
      if (c.gap) expect(c.taken + x.cash + c.gap.shortfall).toBe(x.price);
      if (c.moreCash > 0) { const more = carLoan({ ...x, cash: x.cash + c.moreCash })!; expect(more.gap).toBeUndefined(); expect(more.taken + x.cash + c.moreCash).toBe(x.price); }
      // The dearest car by walking down from above, a thousand at a time.
      const buys = (p: number) => Math.min(c.loan, Math.floor((p * x.ltvPct) / 100 / 1000 + 1e-9) * 1000) + x.cash >= p;
      expect(c.budget === 0 || buys(c.budget), JSON.stringify(x)).toBe(true);
      for (let p = c.budget + 1000; p <= c.budget + 30000; p += 1000) expect(buys(p), `${p} ${JSON.stringify(x)}`).toBe(false);
    }
    expect(carBudget(1000000, 0, 85)).toBe(0);
  });
});

describe('a loan against property', () => {
  const base = { income: 150000, foirPct: 50, otherEmi: 0, ratePct: 9.75, months: 180, value: 10000000, ltvPct: 65 };
  it('is the lower of the property\'s share and the income\'s loan', () => {
    expect(propertyLoan(base)).toMatchObject({ byValue: 6500000, eligible: 6500000, sets: 'value' });
    expect(propertyLoan(base)!.loan).toBe(mostLoan(75000, 9.75, 180));
    expect(propertyLoan({ ...base, income: 100000 })).toMatchObject({ sets: 'income', eligible: mostLoan(50000, 9.75, 180) });
  });
  it('names the property and the income that would bring the loan wanted', () => {
    for (let k = 0; k < 200; k++) {
      const x = { ...base, value: between(2000000, 40000000, 100000), income: between(40000, 600000, 1000), ltvPct: [55, 65, 70][k % 3]! }, a = propertyLoan(x)!, wanted = a.eligible + between(5, 3000) * 1000, p = propertyLoan({ ...x, wanted })!, g = p.gap!;
      expect(g.shortfall).toBe(wanted - a.eligible);
      const then = propertyLoan({ ...x, wanted, value: Math.max(x.value, p.valueNeeded ?? 0), income: x.income + incomeOver(x, wanted) })!;
      expect(then.eligible).toBeGreaterThanOrEqual(wanted);
      if (!p.valueNeeded) expect(propertyLoan({ ...x, wanted, income: x.income + g.extraIncome })!.gap).toBeUndefined();
    }
  });
  const incomeOver = (x: typeof base, wanted: number) => Math.max(0, Math.ceil((run(wanted, x.ratePct, x.months).emi * 100) / x.foirPct) - x.income);
});

describe('IRR and XIRR', () => {
  const flat = (xs: number[]): Flow[] => xs.map((amount, t) => ({ t, amount })), day = (s: string) => Date.parse(s) / 864e5;
  it('gives Microsoft\'s worked figures', () => {
    expect(rateOf(flat([-70000, 12000, 15000, 18000, 21000, 26000]))!.ratePct).toBeCloseTo(8.66, 2);
    expect(rateOf(flat([-70000, 12000, 15000, 18000, 21000]))!.ratePct).toBeCloseTo(-2.12, 2);
    const x = datedReturn([[-10000, '2008-01-01'], [2750, '2008-03-01'], [4250, '2008-10-30'], [3250, '2009-02-15'], [2750, '2009-04-01']].map(([amount, d]) => ({ amount: amount as number, day: day(d as string) })));
    expect(x.found!.ratePct).toBeCloseTo(37.3362535, 5);
  });
  it('agrees with halving to a hundredth of a basis point on 600 runs of payments, and nets to nothing', () => {
    for (let k = 0; k < 600; k++) {
      const n = between(1, 30), xs = [-between(1000, 1e7), ...Array.from({ length: n }, () => between(0, 3e6))], a = rateOf(flat(xs)), b = irr(xs);
      if (b === undefined) continue;
      expect(Math.abs(a!.ratePct - b * 100), JSON.stringify(xs)).toBeLessThan(1e-4 * Math.max(1, Math.abs(b) * 10));
      expect(Math.abs(worthAt(flat(xs), a!.ratePct / 100)) / xs.reduce((s, x) => s + Math.abs(x), 0)).toBeLessThan(1e-8);
    }
  });
  it('falls back to halving where Newton\'s method leaves the range, and still agrees', () => {
    const hard = [[-1000, 0, 0, 0, 0, 0, 0, 0, 0, 1], [-1, 500], [-1e7, ...Array(29).fill(0), 10], [-100, 0.01]], found = hard.map((xs) => rateOf(flat(xs)));
    found.forEach((f, i) => { expect(f, String(i)).toBeDefined(); expect(Math.abs(worthAt(flat(hard[i]!), f!.ratePct / 100))).toBeLessThan(1e-3); });
    expect(found.some((f) => f!.by === 'halving')).toBe(true);
  });
  it('has no answer, and no NaN, when the money goes one way', () => {
    for (const xs of [[0, 0], [-100, -50], [100, 50], [-100, 0, 0], [NaN, 5], []]) expect(rateOf(flat(xs))).toBeUndefined();
    expect(datedReturn([{ day: 10, amount: -100 }, { day: 10, amount: 200 }]).found).toBeUndefined();
    expect(datedReturn([]).multiple).toBe(0);
  });
  it('one payment in and one out is the plain yearly growth', () => {
    expect(yearlyReturn({ start: 100000, yearly: 0, payYears: 1, back: 0, risePct: 0, final: 200000, years: 6 }).found!.ratePct).toBeCloseTo((2 ** (1 / 6) - 1) * 100, 9);
    // PPF, ₹1.5 lakh at the start of each of 15 years at 7.1%: the return is the scheme's own rate.
    let b = 0; for (let k = 0; k < 15; k++) b = (b + 150000) * 1.071;
    expect(yearlyReturn({ start: 0, yearly: 150000, payYears: 15, back: 0, risePct: 0, final: b, years: 15 }).found!.ratePct).toBeCloseTo(7.1, 9);
  });
  it('the money year by year adds up to the rupee and ends at nothing', () => {
    const check = (r: ReturnType<typeof yearlyReturn>) => { let was = 0; for (const y of r.years) { expect(was + y.paid + y.growth - y.received).toBe(y.balance); was = y.balance; } if (r.found) { expect(was).toBe(0); expect(r.years.reduce((s, y) => s + y.growth, 0)).toBe(r.gain); expect(r.years.reduce((s, y) => s + y.paid, 0)).toBe(r.paid); } };
    for (let k = 0; k < 200; k++) check(yearlyReturn({ start: between(0, 1e7), yearly: between(0, 1e6), payYears: between(1, 25), back: between(0, 1e6), risePct: between(0, 10), final: between(0, 3e7), years: between(1, 30) }));
    for (let k = 0; k < 200; k++) check(datedReturn(Array.from({ length: 6 }, (_, i) => ({ day: 18000 + between(0, 2500), amount: (i < 4 ? -1 : 1) * between(0, 1e6) }))));
    expect(yearlyFlows({ start: 5, yearly: 10, payYears: 2, back: 3, risePct: 0, final: 40, years: 3 }).map((f) => f.amount)).toEqual([-15, -7, 3, 43]);
  });
});

describe('the APR', () => {
  it('gives RBI\'s own worked figure: 17.07%', () => {
    const a = aprOf({ amount: 20000, ratePct: 15, months: 24, feePct: 0, fee: 400, gstPct: 0, other: 0 })!;
    expect([a.net, a.emi, a.exact.toFixed(2), a.aprPct.toFixed(2)]).toEqual([19600, 970, '969.73', '17.07']);
  });
  it('Newton\'s method agrees with halving to a millionth of a point, and the instalments at the APR repay the money received', () => {
    for (let k = 0; k < 500; k++) {
      const x = { amount: between(10000, 5e6, 100), ratePct: between(0, 36, 0.25), months: between(1, 120), feePct: between(0, 8, 0.25), gstPct: 18, other: between(0, 900) }, a = aprOf(x);
      if (!a) continue;
      const b = a.charges ? rateFromPayment({ amount: a.net, payment: a.exact, months: x.months })! : x.ratePct;
      expect(Math.abs(a.aprPct - b), JSON.stringify(x)).toBeLessThan(1e-6);
      let left = a.net; for (let m = 0; m < x.months; m++) left = left * (1 + a.aprPct / 1200) - a.exact;
      expect(Math.abs(left) / x.amount).toBeLessThan(1e-6);
      expect(a.aprPct).toBeGreaterThanOrEqual(x.ratePct - 1e-9);
      if (a.charges) expect(Math.abs(a.aprPct - feeLoan({ amount: x.amount, ratePct: x.ratePct, months: x.months, fee: a.charges })!.truePct)).toBeLessThan(1e-6);
    }
  });
  it('₹5 lakh at 10.5% over 3 years with a 2% fee and 18% GST on it', () => {
    const a = aprOf({ amount: 500000, ratePct: 10.5, months: 36, feePct: 2, gstPct: 18, other: 0 })!, r = run(500000, 10.5, 36);
    expect([a.fee, a.gst, a.charges, a.net, a.emi, a.interest]).toEqual([10000, 1800, 11800, 488200, r.emi, r.interest]);
    expect(a.cost).toBe(r.interest + 11800);
  });
  it('a flat rate is turned into its rate on the falling balance first', () => {
    const a = aprOf({ amount: 300000, ratePct: 8, months: 36, flat: true, feePct: 0, gstPct: 18, other: 0 })!, f = flatLoan({ amount: 300000, flatPct: 8, months: 36 })!;
    expect(a.aprPct).toBeCloseTo(f.truePct, 9); expect(a.interest).toBe(72000);
    expect(aprOf({ amount: 300000, ratePct: 8, months: 36, flat: true, feePct: 2, gstPct: 18, other: 0 })!.aprPct).toBeGreaterThan(f.truePct);
    expect(aprBySteps({ amount: 100, payment: 10, months: 5 })).toBeUndefined();
    expect(aprBySteps({ amount: 100, payment: 20, months: 5 })).toBe(0);
    expect(aprOf({ amount: 10000, ratePct: 10, months: 12, feePct: 0, fee: 10000, gstPct: 18, other: 0 })).toBeUndefined();
  });
});

describe('moving a loan to a lower rate', () => {
  it('with a lower EMI it is the transfer the site already worked, month by month', () => {
    for (let k = 0; k < 150; k++) {
      const x = { owed: between(1e5, 2e7, 1000), months: between(12, 300), oldPct: between(8, 12, 0.05), newPct: between(6, 7.9, 0.05), costs: between(0, 200000, 500) }, t = transferPlan({ ...x, keepEmi: false })!, b = balanceTransfer({ ...x, fees: x.costs })!;
      const a = run(x.owed, x.oldPct, x.months), n = run(x.owed, x.newPct, x.months);
      expect([t.saved, t.net, t.evenAt, t.emiLess]).toEqual([b.saved, b.net, b.paysBackIn, b.emiLess]);
      expect(t.saved).toBe(a.interest - n.interest); expect(t.sofar.at(-1)).toBe(t.saved);
      let sum = 0, at: number | undefined; for (let m = 0; m < x.months && at === undefined; m++) { sum += a.paid[m]! - n.paid[m]!; if (sum >= x.costs && sum > 0) at = m + 1; }
      expect(t.evenAt).toBe(at);
    }
  });
  it('with the EMI kept the loan ends sooner, and saves more than the lower EMI does', () => {
    for (let k = 0; k < 150; k++) {
      const x = { owed: between(1e5, 2e7, 1000), months: between(24, 300), oldPct: between(8, 12, 0.05), newPct: between(6, 7.9, 0.05), costs: 25000 }, t = transferPlan({ ...x, keepEmi: true })!, a = run(x.owed, x.oldPct, x.months), n = run(x.owed, x.newPct, x.months, a.emi);
      expect([t.months, t.interest, t.emi]).toEqual([n.left.length, n.interest, a.emi]);
      expect(t.saved).toBe(a.interest - n.interest); expect(t.sofar.at(-1)).toBe(t.saved);
      expect(t.saved).toBeGreaterThanOrEqual(transferPlan({ ...x, keepEmi: false })!.saved);
    }
  });
  it('says so where the costs are never recovered, and breaks even in month 1 with none', () => {
    const x = { owed: 500000, months: 24, oldPct: 9.25, newPct: 9, keepEmi: false };
    expect(transferPlan({ ...x, costs: 25000 })!.evenAt).toBeUndefined(); expect(transferPlan({ ...x, costs: 25000 })!.net).toBeLessThan(0);
    expect(transferPlan({ ...x, costs: 0 })!.evenAt).toBe(1);
    const t = transferPlan({ ...x, costs: 0 })!, whole = t.saved;
    expect(transferPlan({ ...x, costs: whole })!.net).toBe(0); expect(transferPlan({ ...x, costs: whole })!.evenAt).toBe(24);
    expect(transferPlan({ ...x, costs: whole + 1 })!.evenAt).toBeUndefined();
  });
});

describe('net worth, interest by the day and DSCR', () => {
  it('net worth is what is owned less what is owed, and the liquid part leaves out the home, its loan and locked savings', () => {
    const h = { cash: 500000, equity: 1200000, retirement: 1500000, gold: 400000, property: 8000000, homeLoan: 4500000, otherDebt: 300000 }, n = netWorth(h);
    expect([n.assets, n.debts, n.net, n.liquidAssets, n.liquid]).toEqual([11600000, 4800000, 6800000, 2100000, 1800000]);
    expect(n.liquid).toBe(n.net - h.property - h.retirement + h.homeLoan); expect(n.debtPct).toBeCloseTo(41.379, 3);
    expect(netWorth({ cash: 0, equity: 0, retirement: 0, gold: 0, property: 0, homeLoan: 0, otherDebt: 5 }).debtPct).toBeUndefined();
  });
  it('₹2 lakh at 12% is ₹65.75 a day and ₹5,917.81 over 90 days', () => {
    const d = dayInterest({ principal: 200000, ratePct: 12, days: 90, method: '365' })!;
    expect([d.perDay, d.interest, d.total, d.month]).toEqual([65.75, 5917.81, 205917.81, 1972.6]);
    expect(interestFor(200000, 12, 366, '366')).toBe(24000); expect(interestFor(200000, 12, 365, '365')).toBe(24000);
  });
  it('agrees with a balance grown a day at a time', () => {
    for (let k = 0; k < 200; k++) {
      const P = between(1000, 1e7), r = between(1, 36, 0.25), n = between(1, 1000); let b = P, s = 0;
      for (let i = 0; i < n; i++) { b += (b * r) / 36500; s += (P * r) / 36500; }
      expect(Math.abs(interestFor(P, r, n, 'daily') - (b - P))).toBeLessThan(0.011 + P * 1e-9); expect(Math.abs(interestFor(P, r, n, '365') - s)).toBeLessThan(0.011 + P * 1e-9);
    }
  });
  const base = { profit: 1800000, depreciation: 300000, interest: 250000, repay: 600000, loan: 4000000, ratePct: 11.5, months: 84, target: 1.25 };
  it('DSCR is the year\'s cash over the year\'s payments', () => {
    const d = dscr(base)!, e = run(4000000, 11.5, 84).emi;
    expect([d.cash, d.emi, d.due]).toEqual([2350000, e, 600000 + 12 * e]); expect(d.ratio).toBeCloseTo(2350000 / (600000 + 12 * e), 12); expect(d.left).toBe(2350000 - 600000 - 12 * e);
    expect([0.99, 1, 1.2499, 1.25, 1.4999, 1.5, 3].map(statusOf)).toEqual(['Shortfall', 'Tight', 'Tight', 'Acceptable', 'Acceptable', 'Comfortable', 'Comfortable']);
    expect(dscr({ ...base, repay: 0, loan: 0 })!.ratio).toBeUndefined();
  });
  it('the largest loan meets the target, and ₹1,000 more does not: found again by walking the ratio', () => {
    for (let k = 0; k < 250; k++) {
      const x = { ...base, profit: between(0, 1e7, 1000), depreciation: between(0, 1e6, 1000), interest: between(0, 5e5, 1000), repay: between(5e5, 3e6, 1000), ratePct: between(8, 18, 0.25), months: between(1, 15) * 12, target: between(1.15, 1.5, 0.05) }, d = dscr(x)!;
      const meets = (loan: number) => (x.profit + x.depreciation + x.interest) / (x.repay + 12 * run(loan, x.ratePct, x.months).emi) >= x.target - 1e-9;
      if (d.most > 0) expect(meets(d.most), JSON.stringify(x)).toBe(true);
      expect(meets(d.most + 1000), JSON.stringify(x)).toBe(false);
    }
  });
});
