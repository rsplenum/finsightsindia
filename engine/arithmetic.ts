/**
 * Plain arithmetic, one module for every page that needs it: percentages, discounts, margin and markup, GST in and out of a
 * price, the true yearly rate of a quoted rate, the time money takes to multiply, depreciation two ways, and the worth today
 * of money due later. Pure TypeScript, no DOM, no dates. No rate or rule set by law is typed here: the GST rates a page offers
 * come from engine/data/gst.json, and every other rate is the reader's own figure.
 * Each function states its convention and is worked a second way in tests/arithmetic.test.ts.
 */
import { round2 } from './util';
import { rupee } from './everyday';

/* ───────── Percentages ───────── */

/** X% of Y. */
export const percentOf = (pct: number, of: number) => (of * pct) / 100;

/** X as a percent of Y; undefined when Y is nothing, because no share of nothing can be worked. */
export const whatPercent = (part: number, whole: number) => (whole === 0 ? undefined : (part / whole) * 100);

export interface Change {
  /** to − from. */
  by: number;
  /** The change as a percent of `from`: above 0 a rise, below 0 a fall. */
  pct: number;
  /** The percent change that takes `to` back to `from`; undefined when `to` is nothing. */
  backPct: number | undefined;
  times: number;
}

/** The change from one figure to another, measured on the first. Undefined when the first is nothing. */
export function percentChange(from: number, to: number): Change | undefined {
  if (from === 0) return undefined;
  return { by: to - from, pct: ((to - from) / from) * 100, backPct: to === 0 ? undefined : ((from - to) / to) * 100, times: to / from };
}

/** A figure after a rise (or, with a minus, a fall) of pct percent. */
export const afterChange = (base: number, pct: number) => base * (1 + pct / 100);

/** A percent rise with prices taken out: 20% more pay while prices rose 6% buys (1.20 ÷ 1.06 − 1) more, not 14% more. */
export const realChange = (pct: number, pricesPct: number) => ((1 + pct / 100) / (1 + pricesPct / 100) - 1) * 100;

export interface PayChange {
  /** The rise as a percent of the old pay; below 0 a cut. */
  pct: number;
  byMonth: number; byYear: number;
  /** The percent change that would take the new pay back to the old. */
  backPct: number | undefined;
  /** The rise with a year of rising prices taken out. */
  realPct: number;
}

/** A change in monthly pay: the hike as a percent, in rupees a month and a year (twelve months), and after rising prices. */
export function payChange(oldMonthly: number, newMonthly: number, pricesPct = 0): PayChange | undefined {
  const c = percentChange(oldMonthly, newMonthly);
  if (!c) return undefined;
  return { pct: c.pct, byMonth: round2(c.by), byYear: round2(c.by * 12), backPct: c.backPct, realPct: realChange(c.pct, pricesPct) };
}

/** The monthly pay a hike of pct percent gives, to the rupee, and what it adds a month and a year. */
export function payAfterHike(oldMonthly: number, pct: number): { pay: number; byMonth: number; byYear: number } {
  const pay = rupee(afterChange(oldMonthly, pct));
  return { pay, byMonth: pay - rupee(oldMonthly), byYear: (pay - rupee(oldMonthly)) * 12 };
}

/* ───────── Discounts ───────── */

export interface Discount {
  marked: number;
  /** Rupees the first discount takes off. */
  first: number;
  afterFirst: number;
  /** Rupees the second discount takes off: worked on the price after the first, never on the marked price. */
  second: number;
  price: number;
  saved: number;
  /** The one discount on the marked price that gives the same final price. */
  totalPct: number;
  /** The two percentages added, which is what the two do NOT come to. */
  addedPct: number;
}

/** One discount, or two in a row. Each rupee amount is rounded to the paisa as it is worked, so the lines add up. */
export function discount(marked: number, pct1: number, pct2 = 0): Discount {
  const first = round2((marked * pct1) / 100), afterFirst = round2(marked - first);
  const second = round2((afterFirst * pct2) / 100), price = round2(afterFirst - second);
  return { marked, first, afterFirst, second, price, saved: round2(marked - price), totalPct: (1 - (1 - pct1 / 100) * (1 - pct2 / 100)) * 100, addedPct: pct1 + pct2 };
}

/* ───────── Margin and markup ───────── */

export interface Margin {
  cost: number; price: number;
  /** Selling price less cost; below 0 it is a loss. */
  profit: number;
  /** Profit as a percent of the selling price. */
  marginPct: number;
  /** Profit as a percent of the cost. */
  markupPct: number;
}

/** The same profit measured two ways. Undefined when the cost or the price is nothing. */
export function margin(cost: number, price: number): Margin | undefined {
  if (cost <= 0 || price <= 0) return undefined;
  const profit = round2(price - cost);
  return { cost, price, profit, marginPct: (profit / price) * 100, markupPct: (profit / cost) * 100 };
}

/** The selling price that leaves a given margin on a cost. No price gives a margin of 100% or more. */
export const priceForMargin = (cost: number, marginPct: number) => (marginPct >= 100 ? undefined : cost / (1 - marginPct / 100));
/** The selling price after adding a markup to a cost. */
export const priceForMarkup = (cost: number, markupPct: number) => cost * (1 + markupPct / 100);
/** A margin of m% on price is a markup of m ÷ (100 − m) on cost; and the reverse. */
export const markupForMargin = (marginPct: number) => (marginPct >= 100 ? undefined : (marginPct / (100 - marginPct)) * 100);
export const marginForMarkup = (markupPct: number) => (markupPct / (100 + markupPct)) * 100;

/* ───────── GST ───────── */

export interface Gst {
  ratePct: number;
  /** The price before tax. */
  base: number;
  /** The whole tax: the two halves together. */
  tax: number;
  /** Each half, at half the rate: central tax (CGST) and state tax (SGST) on a sale within one state. */
  half: number;
  /** The price with tax. */
  total: number;
}

/** GST added to a price. Each half is worked at half the rate and rounded to the paisa; the tax is the two halves. */
export function gstAdd(base: number, ratePct: number): Gst {
  const half = round2((base * ratePct) / 200), tax = round2(half * 2);
  return { ratePct, base, tax, half, total: round2(base + tax) };
}

/**
 * GST taken out of a price that includes it. The tax inside ₹118 at 18% is 18 parts in 118, not 18 in 100. Each half is
 * total × (rate ÷ 2) ÷ (100 + rate), rounded to the paisa; the price before tax is what is left, so the three add up.
 */
export function gstRemove(total: number, ratePct: number): Gst {
  const half = round2((total * ratePct) / 2 / (100 + ratePct)), tax = round2(half * 2);
  return { ratePct, base: round2(total - tax), tax, half, total };
}

/** The common slip: taking rate% straight off a tax-inclusive price. Returns that wrong base, to show how far off it is. */
export const gstWrongBase = (total: number, ratePct: number) => round2(total * (1 - ratePct / 100));

/* ───────── The true yearly rate ───────── */

/** The rate a year that a quoted yearly rate comes to when interest is added `perYear` times and earns interest itself. */
export const effectiveRate = (quotedPct: number, perYear: number) => (Math.pow(1 + quotedPct / 100 / perYear, perYear) - 1) * 100;
/** The quoted yearly rate, added `perYear` times, that comes to a given true yearly rate. */
export const quotedFor = (effectivePct: number, perYear: number) => (Math.pow(1 + effectivePct / 100, 1 / perYear) - 1) * perYear * 100;

export interface TrueRate { quotedPct: number; perYear: number; stepPct: number; effectivePct: number; extraPct: number; plainInterest: number; interest: number; extraInterest: number; after: number }

/** A quoted rate, its true yearly rate, and one year's interest on an amount both ways (to the rupee). */
export function trueRate(quotedPct: number, perYear: number, amount: number): TrueRate {
  const effectivePct = effectiveRate(quotedPct, perYear);
  const plainInterest = rupee((amount * quotedPct) / 100), interest = rupee((amount * effectivePct) / 100);
  return { quotedPct, perYear, stepPct: quotedPct / perYear, effectivePct, extraPct: effectivePct - quotedPct, plainInterest, interest, extraInterest: interest - plainInterest, after: rupee(amount) + interest };
}

/* ───────── Time to multiply ───────── */

/** Years for money to become `times` its size at a yearly rate compounded once a year: ln(times) ÷ ln(1 + rate). */
export const yearsToMultiply = (ratePct: number, times: number) => Math.log(times) / Math.log(1 + ratePct / 100);

/** The mental shortcuts: 72 ÷ rate to double, 114 ÷ rate to triple, 144 ÷ rate for four times. */
export const RULE: Record<number, number> = { 2: 72, 3: 114, 4: 144 };
export const ruleYears = (ratePct: number, times: number) => (RULE[times] === undefined ? undefined : RULE[times]! / ratePct);

export interface Multiply {
  exact: number; rule: number | undefined; ruleNumber: number | undefined;
  /** rule − exact, in years: above 0 the shortcut says too long. */
  ruleOff: number | undefined;
  /** amount × times, to the rupee. */
  target: number;
  wholeYears: number; rows: { year: number; open: number; growth: number; value: number }[] }

/** The exact time, the shortcut beside it, and the amount year by year up to the first year-end at or past the target. */
export function multiply(amount: number, ratePct: number, times: number): Multiply {
  const exact = yearsToMultiply(ratePct, times), wholeYears = Math.ceil(exact - 1e-9);
  const rows: Multiply['rows'] = [];
  for (let y = 1, open = amount; y <= wholeYears; y++) {
    const value = amount * Math.pow(1 + ratePct / 100, y);
    rows.push({ year: y, open: rupee(open), growth: rupee(value) - rupee(open), value: rupee(value) });
    open = value;
  }
  const rule = ruleYears(ratePct, times);
  return { exact, rule, ruleNumber: RULE[times], ruleOff: rule === undefined ? undefined : rule - exact, target: rupee(amount * times), wholeYears, rows };
}

/* ───────── Depreciation ───────── */

export interface DepYear { year: number; lineCharge: number; lineValue: number; wdvCharge: number; wdvValue: number }
export interface Depreciation {
  rows: DepYear[];
  /** Straight line: the same charge every year, and that charge as a percent of cost. */
  lineYearly: number; linePctOfCost: number;
  wdvFirst: number;
  lineEnd: number; wdvEnd: number;
  /** The written-down rate that lands on the scrap value at the end of the life; undefined when the scrap value is nothing. */
  matchRatePct: number | undefined;
  /** The first year in which the written-down charge is smaller than the straight-line one. */
  crossover: number | undefined;
}

/**
 * One asset, two methods, side by side over its life.
 *  - Straight line: (cost − scrap value) ÷ life, the same every year; the last year takes any rounding, so it ends on the scrap value.
 *  - Written-down value: rate% of whatever value is left at the start of each year. It is not stopped at the scrap value.
 * Charges are rounded to the rupee. Undefined when the scrap value is not below the cost.
 */
export function depreciation(cost: number, scrap: number, life: number, wdvRatePct: number): Depreciation | undefined {
  cost = rupee(cost); scrap = rupee(scrap);
  if (!(scrap < cost) || life < 1) return undefined;
  const lineYearly = rupee((cost - scrap) / life);
  const rows: DepYear[] = [];
  let line = cost, wdv = cost;
  for (let y = 1; y <= life; y++) {
    const lineCharge = y === life ? line - scrap : Math.min(lineYearly, line - scrap);
    const wdvCharge = rupee((wdv * wdvRatePct) / 100);
    line -= lineCharge; wdv -= wdvCharge;
    rows.push({ year: y, lineCharge, lineValue: line, wdvCharge, wdvValue: wdv });
  }
  return {
    rows, lineYearly, linePctOfCost: ((cost - scrap) / life / cost) * 100, wdvFirst: rows[0]!.wdvCharge,
    lineEnd: line, wdvEnd: wdv,
    matchRatePct: scrap > 0 ? (1 - Math.pow(scrap / cost, 1 / life)) * 100 : undefined,
    crossover: rows.find((r) => r.wdvCharge < r.lineCharge)?.year,
  };
}

/* ───────── Worth today ───────── */

export interface WorthToday {
  /** What the money due later is worth today, to the rupee. */
  today: number;
  /** All the money due, added up with no discounting. */
  due: number;
  /** due − today: what waiting takes off. */
  less: number;
  /** (1 + rate)^years: what one rupee today grows to over the whole wait. */
  factor: number;
  /** One row per year: what falls due that year, what it is worth today, and the running total of worth today. */
  rows: { year: number; due: number; today: number; soFar: number }[];
}

/**
 * The worth today of money due later, at a yearly rate the money could earn meanwhile (compounded once a year).
 *  - `once`: one amount, due at the end of `years`. Worth today = amount ÷ (1 + rate)^years.
 *  - otherwise: the same amount at the end of every year for `years` years; each is discounted for its own wait.
 */
export function worthToday(amount: number, ratePct: number, years: number, once: boolean): WorthToday {
  const r = ratePct / 100;
  const rows: WorthToday['rows'] = [];
  let exact = 0;
  for (let y = 1; y <= years; y++) {
    const due = once ? (y === years ? amount : 0) : amount;
    const pv = due / Math.pow(1 + r, y);
    const before = rupee(exact);
    exact += pv;
    rows.push({ year: y, due: rupee(due), today: rupee(exact) - before, soFar: rupee(exact) });
  }
  const today = rupee(exact), due = rupee(once ? amount : amount * years);
  return { today, due, less: due - today, factor: Math.pow(1 + r, years), rows };
}
