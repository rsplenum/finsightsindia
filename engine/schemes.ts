/**
 * Government savings schemes and retirement money: one sum for all of them.
 *
 * `depositPlan` runs any plan of deposits month by month: what goes in and when, one yearly rate, how often the interest is
 * added to the balance, and whether it is then paid out or left in. PPF, Sukanya Samriddhi, NSC, Kisan Vikas Patra, the Senior
 * Citizens' scheme, the Monthly Income Scheme, the post office time deposit and the Employees' Provident Fund are all this one
 * sum with different settings. The settings are not in this file, and neither is any scheme: each scheme has a data file of its
 * own (engine/data/small-savings/ppf.json and its neighbours: rate, term, compounding, payout, limits, each with its source)
 * and a thin module beside this one (engine/schemes/ppf.ts) that only reads that file and builds the plan. So a page's script
 * carries its own scheme's rules and no other's. What the schemes share, the quarter and its sources, is in
 * engine/data/small-savings.json (engine/schemes/quarter.ts).
 *
 * The National Pension System grows like a mutual fund, not like a deposit: engine/schemes/nps.ts reuses `grow` from
 * everyday.ts and adds only the exit rule. Gratuity is not a deposit at all: engine/schemes/gratuity.ts.
 *
 * Pure TypeScript, no DOM, no dates. Money is unrounded inside a run and rounded where the scheme's own rule rounds it.
 * The year rows are a ledger that adds up as printed (the rule is at the top of everyday.ts): balances and money moved are
 * each to the rupee from their running totals, and a year's interest is the figure that makes its row balance. Where the
 * scheme rounds interest as it is added, that figure is the interest added, to the rupee, with nothing left over.
 * Each function is worked a second way in tests/schemes.test.ts.
 */
import type { YearRow } from './everyday';

/**
 * To the rupee, fifty paise or more counting as one rupee (the words of the scheme rules). The amount is first settled to a
 * thousandth of a rupee, so a sum that is exactly fifty paise on paper is not lost to the last binary digit.
 */
export const rupee = (x: number) => Math.round(Math.round(x * 1000) / 1000);

export type PerYear = 1 | 2 | 4 | 12;
export type Payout = 'none' | 'monthly' | 'quarterly' | 'yearly';

export interface PlanInput {
  /** What goes in, month by month: deposits[0] is the first month's. Months past its end get nothing. */
  deposits: number[];
  /** The term. Interest still waiting at the end is settled then. */
  months: number;
  annualPct: number;
  /** How many times a year the interest worked so far is added to the balance, to earn interest itself from then on. */
  addedPerYear: PerYear;
  /** 'none': interest stays in the account. Otherwise it leaves the account that often, and the balance goes back to the deposits. */
  payout?: Payout;
  /**
   * 'sameMonth': a deposit earns for the month it is made in (PPF: made by the 5th).
   * 'nextMonth': it earns from the following month (PPF: made after the 5th; EPF: a month's contribution reaches the account in the next).
   */
  counts?: 'sameMonth' | 'nextMonth';
  /** 'each': to the rupee whenever interest is added for good or paid out, as most scheme rules say. 'end': only the final figure. */
  round?: 'each' | 'end';
  /** A balance already there on day one (an existing EPF balance). */
  opening?: number;
}

/** One year of a plan. `growth` is the interest worked in the year; `paidOut` is the part of it that left the account. */
export interface PlanYear extends YearRow { paidOut: number }
export interface Plan {
  /** Deposits made, without the opening balance. */
  deposited: number;
  opening: number;
  /** All interest: what stayed in and what was paid out. */
  interest: number;
  paidOut: number;
  /** The balance at the end: for a payout scheme, the deposit coming back. */
  maturity: number;
  /** One full period's payout, for a payout scheme with a single deposit. */
  eachPayout: number;
  years: PlanYear[];
}

const EVERY: Record<Payout, number> = { none: 0, monthly: 1, quarterly: 3, yearly: 12 };

/**
 * The one sum. Each month: the deposit goes in (before or after the month's interest, by `counts`), the month earns one
 * twelfth of the yearly rate on the balance, and that interest waits. `addedPerYear` times a year the waiting interest joins
 * the balance. On a payout month, all interest that has joined or is waiting leaves. So:
 *  - added once a year, never paid: PPF, Sukanya Samriddhi, EPF (interest on each month's balance, credited at the year's end), NSC;
 *  - added and paid every quarter or month: the Senior Citizens' scheme, the Monthly Income Scheme (simple interest, in effect);
 *  - added every quarter, paid every year: the post office time deposit.
 */
export function depositPlan(x: PlanInput): Plan {
  const i = x.annualPct / 1200, addEvery = 12 / x.addedPerYear, payEvery = EVERY[x.payout ?? 'none'];
  const each = (x.round ?? 'each') === 'each', late = x.counts === 'nextMonth';
  const opening = x.opening ?? 0;
  let bal = opening, waiting = 0, kept = 0; // `kept`: interest in the balance that a payout scheme has yet to pay
  let deposited = 0, interest = 0, paidOut = 0, eachPayout = 0;
  // Last year's figures as printed: deposits so far, interest paid out so far, the balance.
  let inBefore = 0, outBefore = 0, valueBefore = rupee(opening);
  const years: PlanYear[] = [];
  for (let m = 1; m <= x.months; m++) {
    const dep = x.deposits[m - 1] ?? 0;
    if (!late) bal += dep;
    waiting += bal * i;
    if (late) bal += dep;
    deposited += dep;
    const last = m === x.months;
    const pays = payEvery > 0 && (m % payEvery === 0 || last);
    if (m % addEvery === 0 || last) {
      // Interest joins the balance. Where it stays for good, this is the moment the scheme's rule rounds it.
      const add = each && !payEvery ? rupee(waiting) : waiting;
      bal += add; kept += add; waiting = 0;
      if (!payEvery) interest += add;
    }
    if (pays) {
      const out = each ? rupee(kept + waiting) : kept + waiting;
      bal -= kept; kept = 0; waiting = 0;
      interest += out; paidOut += out;
      if (m === payEvery) eachPayout = out;
    }
    if (m % 12 === 0 || last) {
      const paidIn = rupee(deposited) - inBefore, out = rupee(paidOut) - outBefore, value = Math.max(rupee(bal), valueBefore + paidIn - out);
      years.push({ year: Math.ceil(m / 12), paidIn, totalPaidIn: rupee(opening) + inBefore + paidIn, growth: value - valueBefore - paidIn + out, value, paidOut: out });
      inBefore += paidIn; outBefore += out; valueBefore = value;
    }
  }
  // All interest is what the rows' interest adds to: opening + deposited + interest − paid out = the balance at the end.
  return { deposited: inBefore, opening: rupee(opening), interest: valueBefore - rupee(opening) - inBefore + outBefore, paidOut: outBefore, maturity: valueBefore, eachPayout: rupee(eachPayout), years };
}

/** The same amount once a year, in the month given (0 is the first month of each year: April for PPF). */
export function yearlyDeposits(perYear: number, years: number, monthOfYear = 0): number[] {
  const d = new Array<number>(years * 12).fill(0);
  for (let y = 0; y < years; y++) d[y * 12 + monthOfYear] = perYear;
  return d;
}

/** The same amount every month, rising by risePct after every 12 months. */
export function monthlyDeposits(monthly: number, years: number, risePct = 0): number[] {
  const d: number[] = [];
  for (let y = 0, amt = monthly; y < years; y++, amt *= 1 + risePct / 100) for (let k = 0; k < 12; k++) d.push(amt);
  return d;
}

/** When a year's deposit reaches a PPF or Sukanya account: the three habits that matter to the interest. */
export type DepositHabit = 'aprilBy5' | 'monthlyBy5' | 'marchEnd';

export function habitPlan(perYear: number, depositYears: number, habit: DepositHabit): Pick<PlanInput, 'deposits' | 'counts'> {
  if (habit === 'monthlyBy5') return { deposits: monthlyDeposits(perYear / 12, depositYears), counts: 'sameMonth' };
  // A deposit after 5 March earns nothing in its own year: it counts from April, the first month of the next.
  if (habit === 'marchEnd') return { deposits: yearlyDeposits(perYear, depositYears, 11), counts: 'nextMonth' };
  return { deposits: yearlyDeposits(perYear, depositYears, 0), counts: 'sameMonth' };
}

/** A scheme's row of its data file, as the plan's settings: how often interest is added, whether it is paid out, where it is rounded. */
type Row = { addedPerYear: number; payout: string; round: string };
export const settings = (row: Row) => ({ addedPerYear: row.addedPerYear as PerYear, payout: row.payout as Payout, round: row.round as 'each' | 'end' });

/** What an early closure takes off a deposit: a percent of the deposit itself, set by the scheme. */
export const closureCut = (deposit: number, cutPct: number) => rupee((deposit * cutPct) / 100);

/**
 * Months in which a deposit doubles at a yearly-compounded rate, to the nearest month. The Government notifies its own figure
 * with each rate and it can differ from this by a month, so the page uses the notified months at the notified rate.
 */
export function monthsToDouble(annualPct: number): number {
  return Math.round((12 * Math.LN2) / Math.log(1 + annualPct / 100));
}

/** The yearly rate, compounded yearly, at which money doubles in this many months. */
export const doublingRate = (months: number) => (Math.pow(2, 12 / months) - 1) * 100;
