/**
 * Government savings schemes and retirement money: one sum for all of them.
 *
 * `depositPlan` runs any plan of deposits month by month: what goes in and when, one yearly rate, how often the interest is
 * added to the balance, and whether it is then paid out or left in. PPF, Sukanya Samriddhi, NSC, Kisan Vikas Patra, the Senior
 * Citizens' scheme, the Monthly Income Scheme, the post office time deposit and the Employees' Provident Fund are all this one
 * sum with different settings. The settings are not in this file: each scheme is a row of engine/data/small-savings.json (rate,
 * quarter, term, compounding, payout, limits, each with its source), and the thin functions below only read a row and build
 * the plan. A rule the plan cannot say gets one small function: Kisan Vikas Patra's "doubles in the notified months".
 *
 * The National Pension System grows like a mutual fund, not like a deposit, so it reuses `grow` from everyday.ts and adds only
 * the exit rule. Gratuity is not a deposit at all: one small function at the end.
 *
 * Pure TypeScript, no DOM, no dates. Money is unrounded inside a run and rounded where the scheme's own rule rounds it.
 * The year rows are a ledger that adds up as printed (the rule is at the top of everyday.ts): balances and money moved are
 * each to the rupee from their running totals, and a year's interest is the figure that makes its row balance. Where the
 * scheme rounds interest as it is added, that figure is the interest added, to the rupee, with nothing left over.
 * Each function is worked a second way in tests/schemes.test.ts.
 */
import { grow, type Growth, type YearRow } from './everyday';
import SAVINGS from './data/small-savings.json';
import EPF_DATA from './data/epf.json';
import GRATUITY_DATA from './data/gratuity.json';
import NPS_DATA from './data/nps.json';

export { SAVINGS, EPF_DATA, GRATUITY_DATA, NPS_DATA };
/** "October to December 2026": the quarter the pre-filled rates were notified for. */
export const QUARTER: string = SAVINGS.quarter.label;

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

function habitPlan(perYear: number, depositYears: number, habit: DepositHabit): Pick<PlanInput, 'deposits' | 'counts'> {
  if (habit === 'monthlyBy5') return { deposits: monthlyDeposits(perYear / 12, depositYears), counts: 'sameMonth' };
  // A deposit after 5 March earns nothing in its own year: it counts from April, the first month of the next.
  if (habit === 'marchEnd') return { deposits: yearlyDeposits(perYear, depositYears, 11), counts: 'nextMonth' };
  return { deposits: yearlyDeposits(perYear, depositYears, 0), counts: 'sameMonth' };
}

type Row = { addedPerYear: number; payout: string; round: string };
const settings = (row: Row) => ({ addedPerYear: row.addedPerYear as PerYear, payout: row.payout as Payout, round: row.round as 'each' | 'end' });

/** Public Provident Fund: a year's deposit, the lowest-balance month rule, interest added each 31 March, for 15 years or more. */
export function ppf(perYear: number, annualPct: number, years: number, habit: DepositHabit = 'aprilBy5'): Plan {
  return depositPlan({ ...habitPlan(perYear, years, habit), months: years * 12, annualPct, ...settings(SAVINGS.schemes.ppf) });
}

/** Sukanya Samriddhi: deposits for the first 15 years, the account runs 21, the same month rule as PPF. */
export function sukanya(perYear: number, annualPct: number, habit: DepositHabit = 'aprilBy5'): Plan {
  const s = SAVINGS.schemes.ssa;
  return depositPlan({ ...habitPlan(perYear, s.depositYears, habit), months: s.termYears * 12, annualPct, ...settings(s) });
}

/** National Savings Certificate: one deposit, interest added once a year, everything paid at the end of five years. */
export function nsc(deposit: number, annualPct: number): Plan {
  const s = SAVINGS.schemes.nsc;
  return depositPlan({ deposits: [deposit], months: s.termMonths, annualPct, ...settings(s) });
}

/** Senior Citizens' Savings Scheme: one deposit, interest paid out every quarter, the deposit back at the end. */
export function scss(deposit: number, annualPct: number, years: number = SAVINGS.schemes.scss.termMonths / 12): Plan {
  return depositPlan({ deposits: [deposit], months: years * 12, annualPct, ...settings(SAVINGS.schemes.scss) });
}

/** Monthly Income Scheme: one deposit, interest paid out every month, the deposit back after five years. */
export function monthlyIncome(deposit: number, annualPct: number): Plan {
  const s = SAVINGS.schemes.mis;
  return depositPlan({ deposits: [deposit], months: s.termMonths, annualPct, ...settings(s) });
}

/** What an early closure takes off a deposit: a percent of the deposit itself, set by the scheme. */
export const closureCut = (deposit: number, cutPct: number) => rupee((deposit * cutPct) / 100);

/** Post office time deposit: interest compounded every quarter, paid out once a year, the deposit back at the end. */
export function timeDeposit(deposit: number, annualPct: number, years: number): Plan {
  return depositPlan({ deposits: [deposit], months: years * 12, annualPct, ...settings(SAVINGS.schemes.td) });
}
/** The notified rate for a time deposit of this many years, or undefined when there is no such term. */
export const timeDepositRate = (years: number) => SAVINGS.schemes.td.terms.find((t) => t.years === years)?.ratePct;

/**
 * Months in which a deposit doubles at a yearly-compounded rate, to the nearest month. The Government notifies its own figure
 * with each rate and it can differ from this by a month, so the page uses the notified months at the notified rate.
 */
export function monthsToDouble(annualPct: number): number {
  return Math.round((12 * Math.LN2) / Math.log(1 + annualPct / 100));
}

/** The yearly rate, compounded yearly, at which money doubles in this many months. */
export const doublingRate = (months: number) => (Math.pow(2, 12 / months) - 1) * 100;

/**
 * Kisan Vikas Patra: the rule is not a rate but "the deposit doubles in the notified months". The years in between are the
 * plan at the rate, interest added once a year; the last row is then settled to exactly twice the deposit, as the rule says.
 */
export function kisanVikasPatra(deposit: number, annualPct: number, months: number): Plan {
  const p = depositPlan({ deposits: [deposit], months, annualPct, ...settings(SAVINGS.schemes.kvp) });
  const maturity = rupee(deposit * 2), last = p.years[p.years.length - 1]!;
  last.growth += maturity - last.value; last.value = maturity;
  return { ...p, maturity, interest: maturity - p.deposited };
}

export interface EpfInput {
  /** Monthly basic pay and dearness allowance: the wages PF is worked on. */
  wage: number;
  years: number;
  /** Wages rise by this percent after every 12 months. */
  risePct?: number;
  /** EPF balance on day one. */
  opening?: number;
  annualPct?: number;
  /** The member's own share of wages; 12 by rule, more if the member chooses. */
  employeePct?: number;
  /** True when contributions are worked on wages only up to the ceiling; false when on the full wage. */
  capped?: boolean;
  /** False for a member outside the pension scheme: the employer's whole share then stays in EPF. */
  pension?: boolean;
}
export interface EpfMonth { wage: number; employee: number; employer: number; pension: number }
export interface Epf extends Plan {
  /** The first month's split, each part to the rupee. */
  first: EpfMonth;
  employee: number;
  /** The employer's share that stays in EPF. */
  employer: number;
  /** What went to the pension scheme instead: not in the balance. */
  pension: number;
}

/** One month's EPF split. The pension share is 8.33% of wages up to the ceiling, taken out of the employer's share. */
export function epfMonth(wage: number, employeePct: number = EPF_DATA.employeePct.value, capped = false, pension = true): EpfMonth {
  const ceiling = EPF_DATA.wageCeilingMonth.value;
  const on = capped ? Math.min(wage, ceiling) : wage;
  const employee = rupee((on * employeePct) / 100), whole = rupee((on * EPF_DATA.employerPct.value) / 100);
  const pens = pension ? Math.min(whole, rupee((Math.min(wage, ceiling) * EPF_DATA.epsPctOfEmployer.value) / 100)) : 0;
  return { wage: on, employee, employer: whole - pens, pension: pens };
}

/**
 * Employees' Provident Fund to retirement. It is the one deposit plan: a month's contribution reaches the account in the next
 * month, each month earns on its balance, and the interest is added once at the year's end.
 */
export function epf(x: EpfInput): Epf {
  const deposits: number[] = [];
  let employee = 0, employer = 0, pension = 0, wage = x.wage;
  const first = epfMonth(x.wage, x.employeePct, x.capped, x.pension);
  for (let y = 0; y < x.years; y++, wage *= 1 + (x.risePct ?? 0) / 100) {
    const m = epfMonth(wage, x.employeePct, x.capped, x.pension);
    for (let k = 0; k < 12; k++) deposits.push(m.employee + m.employer);
    employee += 12 * m.employee; employer += 12 * m.employer; pension += 12 * m.pension;
  }
  const plan = depositPlan({ deposits, months: x.years * 12, annualPct: x.annualPct ?? EPF_DATA.interestPct.value, addedPerYear: 1, counts: 'nextMonth', round: 'end', opening: x.opening });
  return { ...plan, first, employee, employer, pension };
}

export type NpsSector = keyof typeof NPS_DATA.sectors;
export interface NpsExit {
  /** The share that must buy a pension by rule: 0 when the whole amount may be taken. */
  mustPct: number;
  /** The share used: the reader's choice, or the rule's share when that is higher. */
  usedPct: number;
  annuity: number;
  lumpSum: number;
  pensionMonth: number;
  /** True when the money is small enough for the rule to let all of it be taken at once. */
  wholeAllowed: boolean;
}

/** What the NPS exit rule does to the money at 60: the part that buys a pension, the part paid out, and the pension a month. */
export function npsExit(corpus: number, chosenPct: number, annuityRatePct: number, sector: NpsSector = 'other'): NpsExit {
  const rule = NPS_DATA.sectors[sector];
  const wholeAllowed = corpus <= rule.wholeLumpSumUpTo;
  const mustPct = wholeAllowed ? 0 : rule.minAnnuityPct;
  const usedPct = Math.min(100, Math.max(chosenPct, mustPct));
  const annuity = rupee((corpus * usedPct) / 100);
  return { mustPct, usedPct, annuity, lumpSum: rupee(corpus) - annuity, pensionMonth: rupee((annuity * annuityRatePct) / 1200), wholeAllowed };
}

/** NPS while it grows: a monthly contribution, rising each year, at one steady return. This is `grow`, unchanged. */
export function npsGrowth(monthly: number, annualPct: number, years: number, risePct = 0): Growth {
  return grow({ monthly, annualPct, years, stepUpPct: risePct });
}

export interface GratuityInput {
  /** Last drawn monthly basic pay and dearness allowance. */
  wage: number;
  years: number;
  /** Months beyond the completed years, 0 to 11. */
  months?: number;
  /** True for fixed-term employment: one year is enough and the sum is pro rata. */
  fixedTerm?: boolean;
  /** Whole monthly pay, to apply the wages rule; 0 or absent leaves the wage as given. */
  totalPay?: number;
}
export interface Gratuity {
  /** The wages the sum uses, after the rule that adds back allowances above half of pay. */
  wages: number;
  /** Whether that rule raised the wage. */
  raised: boolean;
  /** Years the sum counts: a part year over six months is a full year; fixed-term counts months as twelfths. */
  countedYears: number;
  oneYear: number;
  /** The sum before the ceiling. */
  worked: number;
  payable: number;
  capped: boolean;
  eligible: boolean;
  /** Years of service the rule asks for in this case. */
  needYears: number;
}

/** Gratuity: wages × 15 ÷ 26 for each counted year, up to the notified ceiling. */
export function gratuity(x: GratuityInput): Gratuity {
  const g = GRATUITY_DATA, months = x.months ?? 0;
  const floor = ((x.totalPay ?? 0) * (100 - g.wagesRule.addBackOverPct)) / 100;
  const wages = Math.max(x.wage, floor);
  const served = x.years * 12 + months;
  const fixed = !!x.fixedTerm && g.fixedTerm.proRata;
  const countedYears = fixed ? served / 12 : x.years + (months > g.partYearOverMonths.value ? 1 : 0);
  const needYears = fixed ? g.fixedTerm.minYears : g.minYears.value;
  const oneYear = (wages * g.daysPerYear.value) / g.daysInMonth.value;
  const worked = rupee(oneYear * countedYears);
  const payable = Math.min(worked, g.ceiling.value);
  return { wages: rupee(wages), raised: wages > x.wage, countedYears, oneYear: rupee(oneYear), worked, payable, capped: worked > g.ceiling.value, eligible: served >= needYears * 12, needYears };
}
