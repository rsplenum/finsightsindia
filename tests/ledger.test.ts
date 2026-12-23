/**
 * The engines' year rows are ledgers: they must add up as printed, to the rupee, with nothing over.
 *
 *   last year's balance + paid in + growth − taken out = this year's balance      (every row)
 *   the balance at the start + all growth − all taken out = the balance at the end (the whole run)
 *
 * The identity is checked exactly (not "within a rupee") on whole-rupee figures as they leave the engine, across ordinary
 * cases, money that runs out early, no return at all, the longest terms, amounts that are not whole rupees and rises that
 * make every later instalment a fraction. A second check holds each printed figure to its own unrounded value, so a ledger
 * cannot be made to balance by moving money that is not rounding.
 */
import { describe, expect, it } from 'vitest';
import { fixedDeposit, grow, recurringDeposit, withdraw } from '../engine/everyday';
import { depositPlan, monthlyDeposits, monthsToDouble, type Plan } from '../engine/schemes';
import { epf } from '../engine/schemes/epf';
import { kisanVikasPatra } from '../engine/schemes/kvp';
import { nsc } from '../engine/schemes/nsc';
import { ppf } from '../engine/schemes/ppf';
import { scss } from '../engine/schemes/scss';
import { sukanya } from '../engine/schemes/sukanya';
import { timeDeposit } from '../engine/schemes/time-deposit';
import { monthlyIncome } from '../engine/schemes/monthly-income';
import { retirement } from '../engine/planning';
import { castRunning } from '../engine/util';

const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const whole = (xs: number[]) => xs.every(Number.isInteger);

describe('a withdrawal plan is a ledger', () => {
  const check = (corpus: number, monthly: number, pct: number, years: number, rise: number): string[] => {
    const w = withdraw(corpus, monthly, pct, years, rise), at = `${corpus}/${monthly}/${pct}%/${years}y/+${rise}%`, bad: string[] = [];
    let before = Math.round(corpus);
    for (const r of w.rows) {
      if (!whole([r.open, r.withdrawn, r.growth, r.close])) bad.push(`${at} year ${r.year}: a figure is not a whole rupee`);
      if (r.open !== before) bad.push(`${at} year ${r.year}: opens at ${r.open}, last year closed at ${before}`);
      if (r.open - r.withdrawn + r.growth !== r.close) bad.push(`${at} year ${r.year}: ${r.open} − ${r.withdrawn} + ${r.growth} is not ${r.close}`);
      if (r.withdrawn < 0 || r.growth < 0 || r.close < 0) bad.push(`${at} year ${r.year}: a figure below nothing`);
      before = r.close;
    }
    const sum = (k: 'withdrawn' | 'growth') => w.rows.reduce((a, r) => a + r[k], 0);
    if (sum('withdrawn') !== w.totalWithdrawn) bad.push(`${at}: the years' withdrawals do not add to the total`);
    if (sum('growth') !== w.totalGrowth) bad.push(`${at}: the years' growth does not add to the total`);
    if (Math.round(corpus) + w.totalGrowth - w.totalWithdrawn !== w.left) bad.push(`${at}: ${Math.round(corpus)} + ${w.totalGrowth} − ${w.totalWithdrawn} is not ${w.left}`);
    if (w.lastsMonths !== undefined && w.left !== 0) bad.push(`${at}: the money ran out but ${w.left} is left`);
    if (pct === 0 && w.totalGrowth !== 0) bad.push(`${at}: growth of ${w.totalGrowth} at no return`);
    return bad;
  };
  it('the case that was a rupee out: ₹1 crore, ₹50,000 a month rising 6%, at 8% for 25 years', () => {
    const w = withdraw(10000000, 50000, 8, 25, 6);
    expect(w.left).toBe(0);
    expect(10000000 + w.totalGrowth - w.totalWithdrawn).toBe(0);
    expect(check(10000000, 50000, 8, 25, 6)).toEqual([]);
  });
  it('₹2 crore, ₹1 lakh a month rising 6%, at 10% for 30 years: runs out in year 30, and casts', () => {
    const w = withdraw(20000000, 100000, 10, 30, 6);
    expect(w.lastsMonths).toBe(29 * 12 + 8);
    expect(w.rows.length).toBe(30);
    expect(20000000 + w.totalGrowth - w.totalWithdrawn).toBe(0);
    expect(check(20000000, 100000, 10, 30, 6)).toEqual([]);
  });
  it('ordinary, early depletion, no return, longest terms, odd amounts: 4,000 seeded cases and the corners', () => {
    const bad: string[] = [];
    for (const [corpus, monthly, rate, years, rise] of [[10000000, 50000, 8, 25, 6], [100000, 50000, 8, 50, 15], [100000, 500, 0, 50, 0], [1200000, 10000, 0, 20, 0], [1200000, 10000, 0, 20, 7.5], [5000000000, 500, 20, 50, 0],
      [5000000000, 50000000, 20, 50, 15], [100000, 100000, 12, 1, 0], [100000, 100001, 12, 5, 0], [2500000.5, 33333.33, 7.25, 40, 4.5], [10000000, 50000, 0.5, 50, 0.5]] as const) bad.push(...check(corpus, monthly, rate, years, rise));
    const next = rng(20261223);
    for (let k = 0; k < 4000; k++) {
      const corpus = Math.round(100000 + next() ** 3 * 5e9), monthly = Math.round(500 + next() ** 3 * corpus * 0.05);
      bad.push(...check(corpus, monthly, next() < 0.1 ? 0 : Math.round(next() * 40) / 2, 1 + Math.floor(next() * 50), next() < 0.2 ? 0 : Math.round(next() * 30) / 2));
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('each printed figure is its own unrounded figure, to within the rounding', () => {
    // A month-by-month run kept unrounded, as a second working of the same convention.
    const corpus = 7500000, monthly = 41234.56, pct = 9.25, years = 35, rise = 5.5, w = withdraw(corpus, monthly, pct, years, rise);
    let bal = corpus, amt = monthly;
    for (const r of w.rows) {
      let out = 0, grown = 0;
      for (let m = 0; m < 12 && bal > 0; m++) { const take = Math.min(amt, bal); bal -= take; out += take; if (bal <= 1e-9) { bal = 0; break; } const g = (bal * pct) / 1200; bal += g; grown += g; }
      expect(Math.abs(r.close - bal)).toBeLessThanOrEqual(0.5 + 1e-6);
      expect(Math.abs(r.withdrawn - out)).toBeLessThanOrEqual(1);
      expect(Math.abs(r.growth - grown)).toBeLessThanOrEqual(2);
      amt *= 1 + rise / 100;
    }
  });
});

describe('growth of a lump sum and instalments is a ledger', () => {
  const check = (x: Parameters<typeof grow>[0]): string[] => {
    const g = grow(x), at = JSON.stringify(x), bad: string[] = [];
    let before = 0, paid = 0;
    for (const r of g.years) {
      if (!whole([r.paidIn, r.totalPaidIn, r.growth, r.value])) bad.push(`${at} year ${r.year}: a figure is not a whole rupee`);
      if (before + r.paidIn + r.growth !== r.value) bad.push(`${at} year ${r.year}: ${before} + ${r.paidIn} + ${r.growth} is not ${r.value}`);
      if (r.growth < 0) bad.push(`${at} year ${r.year}: growth below nothing`);
      paid += r.paidIn; before = r.value;
      if (paid !== r.totalPaidIn) bad.push(`${at} year ${r.year}: the years' payments do not add to the running total`);
    }
    if (g.years.length && (g.value !== before || g.invested !== paid)) bad.push(`${at}: the totals are not the last row's`);
    if (g.invested + g.gain !== g.value) bad.push(`${at}: ${g.invested} + ${g.gain} is not ${g.value}`);
    if (g.years.reduce((a, r) => a + r.growth, 0) !== g.gain) bad.push(`${at}: the years' growth does not add to the gain`);
    if (x.annualPct === 0 && g.gain !== 0) bad.push(`${at}: a gain of ${g.gain} at no return`);
    return bad;
  };
  it('SIP, step-up SIP, lump sum, both together; no return; 50 years; odd amounts: 3,000 seeded cases and the corners', () => {
    const bad: string[] = [];
    for (const x of [{ monthly: 10000, annualPct: 12, years: 15 }, { monthly: 10000, stepUpPct: 10, annualPct: 12, years: 15 }, { start: 500000, annualPct: 12, years: 10 },
      { start: 123456.78, monthly: 3333.33, stepUpPct: 7.5, annualPct: 11.1, years: 50 }, { monthly: 500, stepUpPct: 12.5, annualPct: 0, years: 50 }, { start: 1, annualPct: 0.01, years: 50 },
      { monthly: 100000000, stepUpPct: 50, annualPct: 30, years: 20 }, { monthly: 500, annualPct: 0.01, years: 3 }]) bad.push(...check(x));
    const next = rng(7919);
    for (let k = 0; k < 3000; k++) bad.push(...check({ start: next() < 0.5 ? 0 : Math.round(next() ** 3 * 1e9), monthly: next() < 0.2 ? 0 : Math.round(500 + next() ** 3 * 1e7),
      stepUpPct: next() < 0.5 ? 0 : Math.round(next() * 50) / 2, annualPct: next() < 0.1 ? 0 : Math.round(next() * 60) / 2, years: 1 + Math.floor(next() * 50) }));
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('each value printed is the unrounded value to the rupee (a closed form for a level SIP)', () => {
    const g = grow({ monthly: 10000, annualPct: 12, years: 15 }), i = 0.01;
    for (const r of g.years) expect(r.value).toBe(Math.round(10000 * ((Math.pow(1 + i, r.year * 12) - 1) / i) * (1 + i)));
  });
});

describe('deposits and schemes are ledgers', () => {
  const check = (name: string, p: Plan): string[] => {
    const bad: string[] = [];
    let before = p.opening, paid = 0, out = 0, interest = 0;
    for (const r of p.years) {
      if (!whole([r.paidIn, r.growth, r.value, r.paidOut])) bad.push(`${name} year ${r.year}: a figure is not a whole rupee`);
      if (before + r.paidIn + r.growth - r.paidOut !== r.value) bad.push(`${name} year ${r.year}: ${before} + ${r.paidIn} + ${r.growth} − ${r.paidOut} is not ${r.value}`);
      if (r.growth < 0 || r.paidOut < 0) bad.push(`${name} year ${r.year}: a figure below nothing`);
      before = r.value; paid += r.paidIn; out += r.paidOut; interest += r.growth;
    }
    if (paid !== p.deposited || out !== p.paidOut || interest !== p.interest || before !== p.maturity) bad.push(`${name}: the years do not add to the totals`);
    if (p.opening + p.deposited + p.interest - p.paidOut !== p.maturity) bad.push(`${name}: ${p.opening} + ${p.deposited} + ${p.interest} − ${p.paidOut} is not ${p.maturity}`);
    return bad;
  };
  it('PPF, Sukanya, NSC, Kisan Vikas Patra, SCSS, the Monthly Income Scheme, the time deposit and EPF, across their ranges', () => {
    const bad: string[] = [], next = rng(4242);
    for (let k = 0; k < 400; k++) {
      const amt = Math.round(500 + next() ** 3 * 5e7), rate = Math.round(10 + next() * 140) / 10, yrs = 1 + Math.floor(next() * 50);
      for (const habit of ['aprilBy5', 'monthlyBy5', 'marchEnd'] as const) { bad.push(...check(`ppf ${amt}@${rate} ${yrs}y ${habit}`, ppf(amt, rate, Math.max(15, yrs), habit)), ...check(`ssa ${amt}@${rate} ${habit}`, sukanya(amt, rate, habit))); }
      bad.push(...check(`nsc ${amt}@${rate}`, nsc(amt, rate)), ...check(`kvp ${amt}@${rate}`, kisanVikasPatra(amt, rate, monthsToDouble(rate))), ...check(`scss ${amt}@${rate}`, scss(amt, rate)),
        ...check(`mis ${amt}@${rate}`, monthlyIncome(amt, rate)), ...check(`td ${amt}@${rate}`, timeDeposit(amt, rate, 1 + Math.floor(next() * 5))),
        ...check(`epf ${amt}`, epf({ wage: Math.round(amt / 100) + 1000, years: Math.min(yrs, 45), risePct: Math.round(next() * 20) / 2, opening: next() < 0.5 ? 0 : Math.round(next() * 5e6), annualPct: rate, capped: next() < 0.5, pension: next() < 0.5 })),
        ...check(`plan, odd deposits ${amt}@${rate}`, depositPlan({ deposits: monthlyDeposits(amt / 7, yrs, 3.3), months: yrs * 12, annualPct: rate, addedPerYear: 4, round: 'end', opening: 1234.56 })),
        ...check(`plan, no interest ${amt}`, depositPlan({ deposits: monthlyDeposits(amt / 7, yrs, 3.3), months: yrs * 12, annualPct: 0, addedPerYear: 1, round: 'end' })));
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
  it('a fixed and a recurring deposit, by year', () => {
    const bad: string[] = [], next = rng(99);
    for (let k = 0; k < 600; k++) {
      const amt = 500 + next() ** 3 * 1e8, rate = Math.round(next() * 150) / 10, months = 1 + Math.floor(next() * 240);
      for (const [name, d] of [['fd', fixedDeposit(amt, rate, months, ([1, 2, 4, 12] as const)[Math.floor(next() * 4)]!)], ['rd', recurringDeposit(amt, rate, months)]] as const) {
        let before = 0, paid = 0;
        for (const r of d.years) { if (before + r.paidIn + r.growth !== r.value) bad.push(`${name} ${amt}@${rate} ${months}m year ${r.year}: the row does not add up`); before = r.value; paid += r.paidIn; }
        if (paid !== d.principal || before !== d.maturity || d.principal + d.interest !== d.maturity) bad.push(`${name} ${amt}@${rate} ${months}m: the years do not add to the totals`);
      }
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
});

describe('a retirement plan is one ledger across building up and drawing down', () => {
  it('every year casts, from the first instalment to the last withdrawal', () => {
    const bad: string[] = [], next = rng(606);
    for (let k = 0; k < 60; k++) {
      const x = { spendNow: Math.round(10000 + next() * 300000), yearsTo: 1 + Math.floor(next() * 40), yearsIn: 1 + Math.floor(next() * 40), inflationPct: Math.round(next() * 20) / 2,
        beforePct: Math.round(next() * 30) / 2, afterPct: Math.round(next() * 24) / 2, saved: next() < 0.5 ? 0 : Math.round(next() * 5e7) };
      const r = retirement(x);
      let before = 0;
      for (const y of r.years) { if (before + y.paidIn + y.growth - y.takenOut !== y.value) { bad.push(`${JSON.stringify(x)} year ${y.year}: ${before} + ${y.paidIn} + ${y.growth} − ${y.takenOut} is not ${y.value}`); break; } before = y.value; }
      if (r.need.spent - r.need.earned + r.need.left !== r.corpus) bad.push(`${JSON.stringify(x)}: the need does not add up`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
  });
});

describe('castRunning', () => {
  it('whole rupees that add up at every step, each within a rupee of its own figure', () => {
    const next = rng(5);
    for (let k = 0; k < 500; k++) {
      const parts = Array.from({ length: 1 + Math.floor(next() * 40) }, () => (next() - 0.3) * 1e5), cast = castRunning(parts);
      let sum = 0, printed = 0;
      parts.forEach((p, i) => { sum += p; printed += cast[i]!; expect(Math.abs(printed - sum)).toBeLessThanOrEqual(0.5 + 1e-6); expect(Math.abs(cast[i]! - p)).toBeLessThan(1 + 1e-6); expect(Number.isInteger(cast[i])).toBe(true); });
    }
  });
});
