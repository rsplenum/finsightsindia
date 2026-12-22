/**
 * Income tax on an individual's salary and other ordinary income, for one tax year, under both regimes.
 * Every rate, limit and threshold is read from `data/income-tax.json`, where each has its source; nothing here is typed in.
 * One module for every page that needs tax: the income tax calculator, the in-hand salary pages and their tables.
 *
 * The order of the sum, the same in both regimes:
 *   income - standard deduction (salary only) - deductions (old regime only) = taxable income, rounded to the nearest ₹10
 *   tax on the slabs - rebate (with relief just above its limit, new regime) + surcharge (with relief at each threshold)
 *   + cess = tax for the year, rounded to the nearest ₹10.
 * Left out, and said so on the page: capital gains and other income taxed at its own rate, business income, losses.
 * Pure, no DOM.
 */
import DATA from './data/income-tax.json';

export type Regime = 'new' | 'old';
/** 0: below 60; 1: 60 to 79; 2: 80 or more, at any time in the tax year. Changes the old regime's slabs only. */
export type Age = 0 | 1 | 2;
export interface TaxIn { salary: number; other: number; age: Age; /** Old regime only, beyond the standard deduction. */ deductions: number }
export interface SlabLine { from: number; to: number | undefined; ratePct: number; amount: number; tax: number }
export interface RegimeTax {
  regime: Regime; gross: number; standard: number; deductions: number; taxable: number;
  slabs: SlabLine[]; slabTax: number;
  /** The rebate, and the relief that caps tax at the income above the rebate's limit. */
  rebate: number; rebateRelief: number;
  surchargePct: number; surcharge: number; surchargeRelief: number;
  cess: number; tax: number;
}

type Steps = number[][];
const AGE_KEY = ['below60', '60to79', '80plus'] as const;
export const TAX_YEAR: string = DATA.taxYear;
export const CESS_PCT: number = DATA.cessPct;
export const rules = (regime: Regime) => DATA[regime];
export const slabsOf = (regime: Regime, age: Age): Steps => (regime === 'new' ? DATA.new.slabs : DATA.old.slabs[AGE_KEY[age]]);
const round10 = (x: number) => Math.round(x / 10) * 10;

/** Tax on the slabs alone, slab by slab. */
export function slabLines(regime: Regime, age: Age, income: number): SlabLine[] {
  const s = slabsOf(regime, age);
  return s.map(([from, ratePct], i) => {
    const to = s[i + 1]?.[0];
    const amount = Math.max(0, Math.min(income, to ?? Infinity) - from!);
    return { from: from!, to, ratePct: ratePct!, amount, tax: (amount * ratePct!) / 100 };
  });
}
export const slabTax = (regime: Regime, age: Age, income: number) => slabLines(regime, age, income).reduce((a, l) => a + l.tax, 0);

/** Tax after the rebate, before surcharge and cess, on a taxable income. */
function afterRebate(regime: Regime, age: Age, income: number): { slab: number; rebate: number; relief: number; left: number } {
  const slab = slabTax(regime, age, income), r = DATA[regime].rebate;
  if (income <= r.incomeUpTo) { const rebate = Math.min(slab, r.max); return { slab, rebate, relief: 0, left: slab - rebate }; }
  // Just above the limit, tax may not take more than the income earned above it (new regime only).
  const over = income - r.incomeUpTo;
  if (r.reliefAbove && slab > over) return { slab, rebate: 0, relief: slab - over, left: over };
  return { slab, rebate: 0, relief: 0, left: slab };
}

/** The surcharge rate for a total income, and the threshold it crossed. */
function surchargeStep(regime: Regime, income: number): { pct: number; at: number; before: number } {
  const steps: Steps = DATA[regime].surcharge;
  let pct = 0, at = 0, before = 0;
  for (const [limit, p] of steps) if (income > limit!) { before = pct; pct = p!; at = limit!; }
  return { pct, at, before };
}

export function taxFor(regime: Regime, x: TaxIn): RegimeTax {
  const d = DATA[regime];
  const gross = Math.max(0, x.salary) + Math.max(0, x.other);
  const standard = Math.min(d.standardDeduction, Math.max(0, x.salary));
  const deductions = regime === 'old' ? Math.min(Math.max(0, x.deductions), gross - standard) : 0;
  const taxable = round10(Math.max(0, gross - standard - deductions));
  const slabs = slabLines(regime, x.age, taxable);
  const a = afterRebate(regime, x.age, taxable);
  const s = surchargeStep(regime, taxable);
  const surcharge = (a.left * s.pct) / 100;
  // At a surcharge threshold, tax and surcharge together may not rise by more than the income earned above it.
  let surchargeRelief = 0;
  if (s.pct > 0) {
    const atLimit = afterRebate(regime, x.age, s.at).left * (1 + s.before / 100);
    surchargeRelief = Math.max(0, a.left + surcharge - (atLimit + (taxable - s.at)));
  }
  const before = a.left + surcharge - surchargeRelief;
  const cess = (before * DATA.cessPct) / 100;
  return { regime, gross, standard, deductions, taxable, slabs, slabTax: a.slab, rebate: a.rebate, rebateRelief: a.relief,
    surchargePct: s.pct, surcharge, surchargeRelief, cess, tax: round10(before + cess) };
}

export interface Compared {
  new: RegimeTax; old: RegimeTax;
  /** The regime with less tax; 'same' when they are equal. */
  lower: Regime | 'same'; saving: number;
  /** The least old-regime deductions (beyond the standard deduction) at which the old regime's tax is below the new
   * regime's; undefined when no deductions can do it (the new regime's tax is already nil). */
  breakEven: number | undefined;
}

export function compare(x: TaxIn): Compared {
  const n = taxFor('new', x), o = taxFor('old', x);
  return { new: n, old: o, lower: n.tax < o.tax ? 'new' : o.tax < n.tax ? 'old' : 'same', saving: Math.abs(n.tax - o.tax), breakEven: breakEven(x, n.tax) };
}

/** Old-regime tax never rises as deductions rise, so the least deductions that beat the new regime are found by halving. */
export function breakEven(x: TaxIn, newTax = taxFor('new', x).tax): number | undefined {
  if (newTax <= 0) return undefined;
  const oldAt = (d: number) => taxFor('old', { ...x, deductions: d }).tax;
  let lo = 0, hi = Math.max(0, x.salary) + Math.max(0, x.other);
  if (oldAt(lo) < newTax) return 0;
  if (!(oldAt(hi) < newTax)) return undefined;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (oldAt(mid) < newTax) hi = mid; else lo = mid; }
  return hi;
}

/** The highest salary on which the regime's tax is nil, with no other income and no deductions beyond the standard one. */
export function nilUpTo(regime: Regime, age: Age = 0): number {
  let lo = 0, hi = 5000000;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (taxFor(regime, { salary: mid, other: 0, age, deductions: 0 }).tax === 0) lo = mid; else hi = mid; }
  return lo;
}
