/**
 * The everyday sums, each checked two ways:
 *  1. against a second computation written differently (a closed formula against the engine's month-by-month run, or the reverse);
 *  2. where one exists, against a public worked figure from outside this repo, with its source and the day it was read.
 * Public figures: fincalculator.in's own pages, read 22-12-2026 (their defaults at the time). They are an outside check on the
 * convention, not a source of ours.
 */
import { describe, expect, it } from 'vitest';
import { cagr, compoundInterest, fixedDeposit, goalSip, grow, inflation, purchasingPower, recurringDeposit, simpleInterest, sipFactor, shortfall, withdraw } from '../engine/everyday';
import { emiLoan } from '../engine/loans';
import { prepayEffect } from '../engine/loan-cases';
import { emi } from '../engine/util';

describe('SIP', () => {
  it('matches the annuity-due formula for many cases', () => {
    const bad: string[] = [];
    for (const monthly of [500, 3000, 10000, 125000]) for (const pct of [0, 6, 12, 15.5]) for (const years of [1, 3, 10, 30]) {
      const closed = Math.round(monthly * sipFactor(pct, years * 12));
      const g = grow({ monthly, annualPct: pct, years });
      if (Math.abs(g.value - closed) > 1) bad.push(`${monthly}/${pct}/${years}: ${g.value} vs ${closed}`);
      if (g.invested !== monthly * years * 12) bad.push(`${monthly}/${pct}/${years}: invested ${g.invested}`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹3,000 a month at 12% (fincalculator.in/sip, 22-12-2026)', () => {
    expect(grow({ monthly: 3000, annualPct: 12, years: 3 }).value).toBe(130523);
    expect(grow({ monthly: 3000, annualPct: 12, years: 10 }).value).toBe(697017);
    expect(grow({ monthly: 3000, annualPct: 12, years: 30 }).value).toBe(10589741);
  });
  it('every year row adds up: last value + paid in + growth = this value', () => {
    const g = grow({ start: 250000, monthly: 7500, stepUpPct: 8, annualPct: 11, years: 17 });
    let prev = 0, paid = 0;
    for (const r of g.years) {
      expect(Math.abs(prev + r.paidIn + r.growth - r.value)).toBeLessThanOrEqual(2);
      paid += r.paidIn; prev = r.value;
      expect(Math.abs(r.totalPaidIn - paid)).toBeLessThanOrEqual(1);
    }
    expect(g.value).toBe(g.years.at(-1)!.value);
  });
});

describe('step-up SIP', () => {
  it('equals the sum of one plain SIP per year, each grown to the end', () => {
    // Second computation: year y's instalments are a 12-month SIP, whose end value then compounds monthly for the years left.
    const monthly = 10000, pct = 12, years = 10, step = 10;
    let total = 0, m = monthly;
    for (let y = 1; y <= years; y++) { total += m * sipFactor(pct, 12) * Math.pow(1 + pct / 1200, (years - y) * 12); m *= 1 + step / 100; }
    expect(Math.abs(grow({ monthly, stepUpPct: step, annualPct: pct, years }).value - Math.round(total))).toBeLessThanOrEqual(1);
  });
  it('public figure: ₹10,000 rising 10% a year at 12% for 10 years (fincalculator.in/step-up-sip, 22-12-2026)', () => {
    const g = grow({ monthly: 10000, stepUpPct: 10, annualPct: 12, years: 10 });
    expect(g.value).toBe(3374326);
    expect(g.years[0]!.value).toBe(128093);
    expect(Math.round(g.invested / 1000)).toBe(1912);
  });
});

describe('lump sum', () => {
  it('compounds once a year: P × (1 + r)^n', () => {
    const bad: string[] = [];
    for (const p of [25000, 100000, 5000000]) for (const pct of [0, 7.1, 12]) for (const years of [1, 5, 20]) {
      const want = Math.round(p * Math.pow(1 + pct / 100, years));
      const got = grow({ start: p, annualPct: pct, years }).value;
      if (Math.abs(got - want) > 1) bad.push(`${p}/${pct}/${years}: ${got} vs ${want}`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹1 lakh at 12% for 10 years is ₹3.11 lakh (fincalculator.in/lumpsum-calculator, 22-12-2026)', () => {
    const g = grow({ start: 100000, annualPct: 12, years: 10 });
    expect(g.value).toBe(310585);
    expect(g.years[0]!.growth).toBe(12000);
    expect(g.years[1]!.growth).toBe(13440);
  });
});

describe('goal SIP', () => {
  it('the answer reaches the target and one rupee less does not', () => {
    const bad: string[] = [];
    for (const target of [2500000, 10000000, 50000000]) for (const years of [5, 10, 20]) for (const step of [0, 10]) {
      const g = goalSip({ target, years, annualPct: 12, stepUpPct: step });
      const hit = grow({ monthly: g.monthly, stepUpPct: step, annualPct: 12, years }).value;
      const miss = grow({ monthly: g.monthly - 1, stepUpPct: step, annualPct: 12, years }).value;
      if (hit < target || miss >= target) bad.push(`${target}/${years}/${step}: ${g.monthly} gives ${hit}, one less ${miss}`);
    }
    expect(bad).toEqual([]);
  });
  it('closed formula, no step-up: target ÷ annuity factor', () => {
    expect(goalSip({ target: 10000000, years: 10, annualPct: 12 }).monthly).toBe(Math.ceil(10000000 / sipFactor(12, 120)));
  });
  it('money already invested does part of the work, or all of it', () => {
    const with5 = goalSip({ target: 10000000, years: 10, annualPct: 12, start: 500000 });
    expect(with5.fromStart).toBe(Math.round(500000 * Math.pow(1.12, 10)));
    expect(with5.monthly).toBeLessThan(goalSip({ target: 10000000, years: 10, annualPct: 12 }).monthly);
    expect(goalSip({ target: 1000000, years: 10, annualPct: 12, start: 500000 })).toMatchObject({ monthly: 0, alreadyThere: true });
  });
});

describe('fixed deposit', () => {
  it('P × (1 + r/m)^(m × t) for each compounding', () => {
    const bad: string[] = [];
    for (const m of [1, 2, 4, 12] as const) for (const months of [6, 12, 18, 60, 120]) {
      const want = Math.round(250000 * Math.pow(1 + 7.25 / 100 / m, (m * months) / 12));
      const d = fixedDeposit(250000, 7.25, months, m);
      if (d.maturity !== want) bad.push(`${m}/${months}: ${d.maturity} vs ${want}`);
      if (d.years.at(-1)!.value !== d.maturity) bad.push(`${m}/${months}: last row`);
      if (d.years.reduce((s, r) => s + r.growth, 0) !== d.interest) bad.push(`${m}/${months}: rows do not add to the interest`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹1 lakh at 7% for 5 years, quarterly, is ₹1,41,478 (fincalculator.in/fd-calculator, 22-12-2026)', () => {
    const d = fixedDeposit(100000, 7, 60);
    expect(d.maturity).toBe(141478);
    expect(d.years.map((r) => r.growth)).toEqual([7186, 7702, 8256, 8849, 9485]);
  });
  it('the effective yearly rate of 7% compounded quarterly is 7.19%', () => {
    expect(fixedDeposit(100000, 7, 12).effectivePct).toBeCloseTo(7.1859, 4);
  });
});

describe('recurring deposit', () => {
  it('matches the published bank formula R × [(1+i)^n − 1] ÷ [1 − (1+i)^(−1/3)]', () => {
    const bad: string[] = [];
    for (const monthly of [500, 5000, 25000]) for (const pct of [5.5, 6.7, 7.5]) for (const months of [12, 36, 60, 120]) {
      const i = pct / 400, n = months / 3;
      const want = Math.round((monthly * (Math.pow(1 + i, n) - 1)) / (1 - Math.pow(1 + i, -1 / 3)));
      const got = recurringDeposit(monthly, pct, months).maturity;
      if (Math.abs(got - want) > 1) bad.push(`${monthly}/${pct}/${months}: ${got} vs ${want}`);
    }
    expect(bad).toEqual([]);
  });
  it('rows add up to the maturity value', () => {
    const d = recurringDeposit(5000, 6.7, 60);
    expect(d.principal).toBe(300000);
    expect(d.years.reduce((s, r) => s + r.paidIn + r.growth, 0)).toBe(d.maturity);
    expect(d.interest).toBe(d.maturity - 300000);
  });
});

describe('rates and prices', () => {
  it('CAGR undoes compounding', () => {
    expect(cagr(100000, 310585, 10)).toBeCloseTo(12, 3);
    expect(cagr(100000, 100000, 5)).toBe(0);
    expect(cagr(200000, 100000, 1)).toBeCloseTo(-50, 9);
  });
  it('simple interest is P × r × t ÷ 100; compound beats it by interest on interest', () => {
    expect(simpleInterest(100000, 8, 5)).toEqual({ principal: 100000, interest: 40000, total: 140000 });
    const c = compoundInterest(100000, 8, 5);
    expect(c.total).toBe(Math.round(100000 * 1.08 ** 5));
    expect(c.extra).toBe(c.interest - 40000);
    expect(compoundInterest(100000, 7, 5, 4).total).toBe(141478);
  });
  it('inflation: the price later and what the money buys are two sides of one factor', () => {
    const x = inflation(100000, 6, 20);
    expect(x.later).toBe(Math.round(100000 * 1.06 ** 20));
    expect(x.buys).toBe(Math.round(100000 / 1.06 ** 20));
    expect(Math.abs(x.later * x.buys - 100000 * 100000) / 1e10).toBeLessThan(1e-4);
  });
});

describe('purchasing power', () => {
  // The second working: walk the years one at a time. Each year the balance is multiplied by what it earns and the price
  // of a fixed basket by the rise in prices; what the money buys is how many baskets it pays for, at today's basket price.
  const walk = (amount: number, pricesPct: number, years: number, earnPct: number) => {
    let balance = amount, basket = 1;
    for (let y = 0; y < years; y++) { balance *= 1 + earnPct / 100; basket *= 1 + pricesPct / 100; }
    return { balance, basket, buys: balance / basket };
  };
  it('idle money: ₹1 lakh after 20 years of 6% buys what ₹31,180 buys today', () => {
    // By hand: 1.06^20 = 3.20713547; 1,00,000 ÷ 3.20713547 = 31,180.47; to buy the same takes 3,20,713.55.
    const x = purchasingPower(100000, 6, 20);
    expect(x.prices).toBeCloseTo(3.20713547, 8);
    expect([x.value, x.buys, x.lost, x.needs]).toEqual([100000, 31180, 68820, 320714]);
    expect(x.keptPct).toBeCloseTo(31.18, 10);
    // Halving time: ln 2 ÷ ln 1.06 = 11.8957 years.
    expect(x.halvesIn).toBeCloseTo(11.8957, 4);
    expect(x.doublesIn).toBeUndefined();
  });
  it('agrees with the year-by-year walk at every year, for money that earns less than, the same as and more than prices rise', () => {
    for (const [amount, prices, years, earn] of [[100000, 6, 20, 0], [100000, 6, 20, 5], [250000, 7.5, 33, 7.5], [1000000, 4, 60, 9], [1, 30, 60, 0], [987654, 0.1, 1, 30]] as const) {
      const x = purchasingPower(amount, prices, years, earn);
      expect(x.rows).toHaveLength(years);
      for (const r of x.rows) {
        const w = walk(amount, prices, r.year, earn);
        expect(Math.abs(r.value - w.balance)).toBeLessThanOrEqual(0.5 + 1e-6 * w.balance);
        expect(Math.abs(r.buys - w.buys)).toBeLessThanOrEqual(0.5 + 1e-6 * w.buys);
        expect(r.value - r.buys).toBe(r.taken);
        expect(r.taken).toBeGreaterThanOrEqual(0);
      }
      const end = walk(amount, prices, years, earn);
      expect(x.prices).toBeCloseTo(end.basket, 6);
      expect(x.rows.at(-1)).toEqual({ year: years, value: x.value, buys: x.buys, taken: x.value - x.buys });
    }
  });
  it('holds when the money earns what prices rise by, falls behind below it and gains above it', () => {
    const level = purchasingPower(100000, 6, 20, 6), slow = purchasingPower(100000, 6, 20, 5), fast = purchasingPower(100000, 6, 20, 9);
    expect([level.buys, level.lost, level.halvesIn, level.doublesIn]).toEqual([100000, 0, undefined, undefined]);
    // By logarithms, apart from the engine: exp(20 ln(1.05 ÷ 1.06)) = 0.827311; exp(20 ln(1.09 ÷ 1.06)) = 1.747482.
    expect(slow.buys).toBe(82731); expect(slow.lost).toBe(17269);
    expect(fast.buys).toBe(174748); expect(fast.lost).toBe(-74748);
    expect(slow.halvesIn).toBeGreaterThan(0); expect(fast.doublesIn).toBeGreaterThan(0);
  });
  it('is the inflation sum seen from the money\'s side: the same two figures', () => {
    const p = purchasingPower(500000, 5, 12), i = inflation(500000, 5, 12);
    expect([p.buys, p.needs, p.lost]).toEqual([i.buys, i.later, i.lost]);
  });
  it('buys less the longer it waits and the faster prices rise, and more the more it earns', () => {
    for (let n = 1; n < 60; n++) expect(purchasingPower(100000, 6, n + 1).buys).toBeLessThan(purchasingPower(100000, 6, n).buys);
    for (let r = 1; r < 30; r++) expect(purchasingPower(100000, r + 1, 10).buys).toBeLessThan(purchasingPower(100000, r, 10).buys);
    for (let e = 0; e < 30; e++) expect(purchasingPower(100000, 6, 10, e + 1).buys).toBeGreaterThan(purchasingPower(100000, 6, 10, e).buys);
  });
});

describe('withdrawal plan', () => {
  it('level withdrawals: balance = C(1+i)^n − W(1+i)((1+i)^n − 1)/i', () => {
    const C = 5000000, W = 30000, pct = 8, years = 25, i = pct / 1200, n = years * 12;
    const want = C * Math.pow(1 + i, n) - (W * (1 + i) * (Math.pow(1 + i, n) - 1)) / i;
    const w = withdraw(C, W, pct, years);
    expect(Math.abs(w.left - Math.round(want))).toBeLessThanOrEqual(1);
    expect(w.totalWithdrawn).toBe(W * n);
    expect(w.lastsMonths).toBeUndefined();
  });
  it('every year adds up, and money that runs out says when', () => {
    const w = withdraw(3000000, 40000, 7, 30, 6);
    for (const r of w.rows) expect(r.open - r.withdrawn + r.growth).toBe(r.close);
    expect(w.left).toBe(0);
    expect(w.lastsMonths).toBeGreaterThan(60);
    expect(w.lastsMonths).toBeLessThan(120);
    expect(w.rows.length).toBe(Math.ceil(w.lastsMonths! / 12));
    // Nothing is created or lost: all that came out is the corpus plus what it earned.
    expect(w.totalWithdrawn).toBe(3000000 + w.rows.reduce((s, r) => s + r.growth, 0));
    expect(w.totalGrowth).toBe(w.rows.reduce((s, r) => s + r.growth, 0));
  });
  it('at no return, the money lasts corpus ÷ monthly months', () => {
    expect(withdraw(1200000, 10000, 0, 20).lastsMonths).toBe(120);
  });
  it('says what a plan that runs out still lacks: put in on that day, it pays every month left and ends at nothing', () => {
    for (const [c, w, pct, years, rise] of [[1e7, 50000, 8, 25, 6], [3000000, 40000, 7, 30, 6], [1200000, 10000, 0, 20, 0], [5e6, 60000, 10, 15, 0]] as const) {
      const gap = shortfall(c, w, pct, years, rise)!;
      expect(gap.month).toBe(withdraw(c, w, pct, years, rise).lastsMonths);
      // A second working: the account itself, day by day of withdrawal, with the sum paid in on the day it is needed.
      const run = (extra: number) => { let bal = c, amt = w; for (let m = 1; m <= years * 12; m++) { if (m > 1 && m % 12 === 1) amt *= 1 + rise / 100; if (m === gap.month) bal += extra; bal -= amt; if (bal < -1e-3) return -1; if (m < years * 12) bal *= 1 + pct / 1200; } return bal; };
      expect(run(gap.needed)).toBeGreaterThanOrEqual(0);
      expect(run(gap.needed - 2)).toBe(-1);
    }
    expect(shortfall(1e7, 40000, 8, 25, 0)).toBeUndefined();
  });
});

describe('EMI loan', () => {
  it('the EMI is the PMT formula rounded up to the next rupee', () => {
    const bad: string[] = [];
    for (const [p, r, n] of [[5000000, 8.5, 240], [8000000, 8, 240], [700000, 9.5, 84], [300000, 14, 36], [10000000, 7.35, 360]] as const) {
      const i = r / 1200, pmt = (p * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1);
      const s = emiLoan({ amount: p, ratePct: r, months: n })!;
      if (s.first !== Math.ceil(pmt - 1e-9) || s.first !== emi(p, r, n)) bad.push(`${p}/${r}/${n}: ${s.first} vs ${pmt}`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹50 lakh at 8.5% for 20 years is ₹43,391.16 a month before rounding (fincalculator.in/emi/50-lakh-home-loan-emi shows ₹43,391, 22-12-2026)', () => {
    expect(emiLoan({ amount: 5000000, ratePct: 8.5, months: 240 })!.first).toBe(43392);
    expect(emiLoan({ amount: 8000000, ratePct: 8, months: 240 })!.first).toBe(66916);
  });
  it('the schedule closes: principal repaid is the loan, paid = principal + interest, the last balance is nothing', () => {
    const s = emiLoan({ amount: 5000000, ratePct: 8.5, months: 240 })!;
    expect(s.rows.reduce((t, r) => t + r.principal, 0)).toBe(5000000);
    expect(s.paid).toBe(5000000 + s.interest);
    expect(s.rows.at(-1)!.closing).toBe(0);
    expect(s.count).toBe(240);
    // A second walk of the same loan, written here: interest to the nearest rupee on the opening balance.
    let bal = 5000000, interest = 0;
    for (let k = 1; k <= 240; k++) { const int = Math.round((bal * 8.5) / 1200); interest += int; bal -= Math.min(bal, 43392 - int); }
    expect(interest).toBe(s.interest);
    expect(s.last).toBeLessThanOrEqual(s.first);
  });
  it('a part-prepayment that keeps the EMI ends the loan sooner; one that keeps the end makes the EMI smaller', () => {
    const base = { amount: 5000000, ratePct: 8.5, months: 240 };
    const sooner = prepayEffect(base, 12, 500000, 'sooner')!;
    expect(sooner.monthsSaved).toBeGreaterThan(30);
    expect(sooner.interestSaved).toBeGreaterThan(1000000);
    expect(sooner.emiAfter).toBe(sooner.emiBefore);
    expect(sooner.withIt.rows.at(-1)!.closing).toBe(0);
    const smaller = prepayEffect(base, 12, 500000, 'smaller')!;
    expect(smaller.monthsSaved).toBe(0);
    expect(smaller.emiAfter).toBeLessThan(smaller.emiBefore);
    expect(smaller.interestSaved).toBeGreaterThan(0);
    expect(smaller.interestSaved).toBeLessThan(sooner.interestSaved);
  });
});
