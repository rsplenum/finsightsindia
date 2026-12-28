/**
 * The other loan sums, each on the same schedule and the same rounding as `emiLoan` (engine/loans.ts), so that every loan page of the site
 * draws on one engine. Each is worked a second way in tests/loans.test.ts. They stand in a file of their own so that a page which asks
 * only for an EMI does not send its reader all of them.
 */
import { emiLoan, type HomeLoan } from './loans';
import { rateFromPayment } from './loan-rate';
import { clears, payDown } from './pay-down';
import { isSchedule, repaymentSchedule, type Prepay, type Schedule } from './schedule';

export interface PrepayEffect { without: Schedule; withIt: Schedule; interestSaved: number; monthsSaved: number; emiBefore: number; emiAfter: number }

/** One lump sum paid with instalment `at`: what it saves, keeping the EMI (the loan ends sooner) or keeping the end (a smaller EMI). */
export function prepayEffect(x: HomeLoan, at: number, amount: number, then: Prepay['then']): PrepayEffect | undefined {
  const without = emiLoan({ ...x, prepay: undefined });
  const withIt = emiLoan({ ...x, prepay: [{ at, amount, then }] });
  if (!without || !withIt) return undefined;
  const after = withIt.rows.find((r) => r.k > at && r.instalment !== undefined);
  return {
    without, withIt,
    interestSaved: without.interest - withIt.interest,
    monthsSaved: without.count - withIt.count,
    emiBefore: without.first,
    emiAfter: after ? after.paid : without.first,
  };
}

export interface FlatLoan {
  /** The flat rate for the whole time (the yearly rate × the years), and the flat interest: that share of the whole amount, to the rupee. */
  wholePct: number; interest: number;
  /** How much more that is than the interest of `atQuoted`. */
  extra: number;
  paid: number;
  /** The instalment, exact (amount plus interest, over the months) and as collected, up to the rupee. */
  exact: number; instalment: number;
  /** The yearly rate on the falling balance that the same instalments amount to. */
  truePct: number;
  /** The same instalments laid out as a loan on the falling balance at `truePct`, unrounded: its interest is the flat interest. */
  asReducing: Schedule;
  /** The same amount and months at the quoted figure charged on the falling balance, as a lender rounds. */
  atQuoted: Schedule;
}

/** A loan quoted at a flat rate: its instalment, and the rate on the falling balance that it really is. */
export function flatLoan(x: { amount: number; flatPct: number; months: number }): FlatLoan | undefined {
  const { amount, flatPct, months } = x;
  if (![amount, flatPct, months].every(Number.isFinite) || !(amount > 0) || !(flatPct >= 0) || !(months >= 1)) return undefined;
  const interest = Math.round((amount * flatPct * months) / 1200), paid = amount + interest, exact = paid / months;
  const truePct = rateFromPayment({ amount, payment: exact, months });
  if (truePct === undefined) return undefined;
  const asReducing = repaymentSchedule({ amount, ratePct: truePct, tenureMonths: months, holidayMonths: 0, every: 1, kind: 'emi', exact: true });
  const atQuoted = emiLoan({ amount, ratePct: flatPct, months });
  if (!isSchedule(asReducing) || !atQuoted) return undefined;
  return { wholePct: (flatPct * months) / 12, interest, extra: interest - atQuoted.interest, paid, exact, instalment: Math.ceil(exact - 1e-9), truePct, asReducing, atQuoted };
}

export { clears, payDown };
// Three sums with a file each, for the pages that ask one of them; named here too, for whoever reads them all.
export { afterChange, rateChange, type RateChange } from './rate-change';
export { studyLoan, type StudyLoan, type StudyLoanIn, type StudyMonth } from './study-loan';
export { feeLoan, type FeeLoan } from './fee-loan';
export type { NeverClears, PayDown, PayDownRow, PayDownYear } from './pay-down';

export interface Transfer {
  old: Schedule; next: Schedule;
  /** How much less the new EMI is (negative when it is more). */
  emiLess: number;
  /** Interest the new rate saves over the months left, before the fees, and after them. */
  saved: number; net: number;
  /** The month in which the lower payments have added up to the fees; none when they never do. */
  paysBackIn?: number;
}

/** A loan moved to a new lender at a new rate, over the same months left: what it saves, and when the fees are earned back. */
export function balanceTransfer(x: { owed: number; months: number; oldPct: number; newPct: number; fees: number }): Transfer | undefined {
  if (!Number.isFinite(x.fees) || x.fees < 0) return undefined;
  const old = emiLoan({ amount: x.owed, ratePct: x.oldPct, months: x.months }), next = emiLoan({ amount: x.owed, ratePct: x.newPct, months: x.months });
  if (!old || !next) return undefined;
  const saved = old.interest - next.interest;
  let ahead = 0, paysBackIn: number | undefined;
  for (let k = 0; k < x.months && paysBackIn === undefined; k++) {
    ahead += (old.rows[k]?.paid ?? 0) - (next.rows[k]?.paid ?? 0);
    if (ahead >= x.fees && ahead > 0) paysBackIn = k + 1;
  }
  return { old, next, emiLess: old.first - next.first, saved, net: saved - x.fees, ...(paysBackIn ? { paysBackIn } : {}) };
}

/** Money put by, as it stands at the end: what went in, what it grew to, the tax on the growth and what is left. */
export interface Pot { putIn: number; value: number; gain: number; tax: number; leaves: number }
export interface PrepayOrInvest {
  effect: PrepayEffect;
  /** Prepaying: the loan ends sooner, and each EMI no longer owed is invested on its due date until the loan's old end. */
  prepay: Pot;
  /** Investing: the lump sum is invested on the day it would have been prepaid, and the loan runs its course. */
  invest: Pot;
  /** The yearly return, before tax, at which the two leave the same; none when no return up to 60% does it. */
  evenPct?: number;
  /** The two pots at that return: level, but for the rupee. */
  even?: { prepay: Pot; invest: Pot };
  /** At each year's end, before tax: what is owed and what is put by, on each path. */
  years: { owedIfPrepaid: number; owedIfInvested: number; potIfPrepaid: number; potIfInvested: number }[];
}

/**
 * A lump sum, paid into the loan with the next EMI or invested that day. Either way the borrower pays the same EMI every
 * month to the loan's original last month, so the two are compared by what each has put by on that day: the EMIs freed by
 * prepaying, invested as they fall; or the lump sum, invested all along. Money invested grows by the yearly return ÷ 12
 * each month; tax is taken once, at the end, on the growth alone.
 */
export function prepayOrInvest(x: { owed: number; ratePct: number; months: number; lump: number; returnPct: number; taxPct: number }): PrepayOrInvest | undefined {
  const { returnPct, taxPct, lump } = x;
  if (![returnPct, taxPct, lump].every(Number.isFinite) || returnPct < 0 || taxPct < 0 || taxPct > 100 || !(lump > 0)) return undefined;
  const effect = prepayEffect({ amount: x.owed, ratePct: x.ratePct, months: x.months }, 1, lump, 'sooner');
  if (!effect || effect.without.rows[0]!.closing <= lump) return undefined;
  const n = effect.without.count;
  // What each month no longer costs once the loan is prepaid: nothing until it ends, then the EMI.
  const freed = effect.without.rows.map((r, k) => r.paid - (effect.withIt.rows[k]?.paid ?? 0));
  const pot = (putIn: number, value: number): Pot => {
    const gain = value - putIn, tax = Math.max(0, (gain * taxPct) / 100);
    // The growth printed is the figure that makes the sum cast: put in + growth − tax = what is left, each to the rupee.
    const leaves = Math.round(value - tax);
    return { putIn, value: Math.round(value), gain: leaves + Math.round(tax) - Math.round(putIn), tax: Math.round(tax), leaves };
  };
  const freedSum = freed.reduce((a, f) => a + f, 0);
  const grown = (pct: number) => { const g = 1 + pct / 1200; return { prepay: freed.reduce((a, f, k) => a + f * Math.pow(g, n - 1 - k), 0), invest: lump * Math.pow(g, n - 1) }; };
  const at = (pct: number) => { const v = grown(pct); return { prepay: pot(freedSum, v.prepay), invest: pot(lump, v.invest) }; };
  // The level return is sought on the figures before they are rounded to the rupee. Sought on rounded figures it would be
  // the return at which one of them tips from one rupee to the next, and a pot standing on that edge prints a rupee
  // apart from one browser to another, whose powers differ in the last place.
  const after = (putIn: number, value: number) => value - Math.max(0, ((value - putIn) * taxPct) / 100);
  const ahead = (pct: number) => { const v = grown(pct); return after(lump, v.invest) - after(freedSum, v.prepay); };
  let evenPct: number | undefined;
  if (ahead(0) <= 0 && ahead(60) > 0) {
    let lo = 0, hi = 60;
    for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (ahead(mid) > 0) hi = mid; else lo = mid; }
    evenPct = (lo + hi) / 2;
  }
  const g = 1 + returnPct / 1200, years: PrepayOrInvest['years'] = [];
  let a = 0, b = 0;
  for (let k = 0; k < n; k++) {
    if (k > 0) { a *= g; b *= g; }
    a += freed[k]!;
    if (k === 0) b += lump;
    if ((k + 1) % 12 === 0 || k === n - 1) years.push({ owedIfPrepaid: effect.withIt.rows[k]?.closing ?? 0, owedIfInvested: effect.without.rows[k]!.closing, potIfPrepaid: Math.round(a), potIfInvested: Math.round(b) });
  }
  return { effect, ...at(returnPct), ...(evenPct !== undefined ? { evenPct, even: at(evenPct) } : {}), years };
}

/** A rate charged every month, as the yearly rate it grows to when each month's interest is left to bear interest. */
export const yearlyOfMonthly = (monthlyPct: number) => (Math.pow(1 + monthlyPct / 100, 12) - 1) * 100;
