/**
 * The home loan a salary and a home allow: the least of three ceilings.
 *   What the salary allows: the in-hand salary × FOIR, less the EMIs already paid, is the most the new EMI may be; the loan
 *     that EMI repays at the rate over the tenure (engine/loans.ts `loanFromEmi`), to the thousand below.
 *   What RBI lets a bank lend on the home's value: 90% while the loan is ₹30 lakh or less, 80% up to ₹75 lakh, 75% above.
 *   What the cash in hand can be the down payment for: RBI leaves a share of every price to the buyer (`cashCeiling`).
 * `loanInReach` is that reading, and the eligibility page and the home page prototype both show it. `eligibility` is the
 * older one, where the third amount is the value less the cash: what the home needs borrowed, not a limit on it. It still
 * works the salary's and RBI's ceilings, and the least cash the home priced needs.
 * These are rules about a loan's size, not loan arithmetic: every EMI, schedule and loan-from-an-EMI here is engine/loans.ts.
 * The method and its worked figures are the owner's own home loan calculator's (arthaganit.com, engine/home-sliders.ts,
 * answer-sliders.ts and rbiCeiling of eligibility.ts); only what this page needs is brought over. Pure, no screen code.
 */
import DATA from './data/home-loan.json';
import { emiLoan, loanFromEmi, loanPerRupee } from './loans';
import type { Schedule } from './schedule';
import { leastWhole } from './util';

export const LTV = DATA.ltv as { bands: { upTo?: number; pct: number }[]; source: string; url: string; read: string };
export const CHARGES = DATA.charges;
export const ROUND_TO: number = DATA.roundTo.value;
export const FOIR = DATA.foir;
/** The share of expected rent from the home being bought that a lender may count as income: indicative, never a rule. */
export const RENT = DATA.rent;
export const RETIRE_AGE: number = DATA.retireAge.value;
export const MAX_YEARS: number = DATA.maxYears.value;
export const OPENING_RATE = DATA.rate;

const down1000 = (x: number) => Math.floor(x / ROUND_TO + 1e-9) * ROUND_TO;

/** RBI's ceiling on a bank's loan against a home's value: the largest loan that is within its own band's share. */
export function rbiCeiling(value: number): { pct: number; amount: number; share: number; top?: number } {
  let best = 0, pct = 0, lo = 0, top: number | undefined;
  for (const b of LTV.bands) {
    const hi = b.upTo ?? Infinity, x = Math.min((value * b.pct) / 100, hi);
    if (x > lo && x > best) { best = x; pct = b.pct; top = (value * b.pct) / 100 > hi ? hi : undefined; }
    lo = hi;
  }
  // `share`: the band's share of the value; `top`: the band's largest loan, when the share passes it and the loan is held there.
  return { pct, amount: down1000(best), share: (value * pct) / 100, ...(top !== undefined ? { top } : {}) };
}

/** The least home, to the thousand, on which RBI's ceiling lends the whole of `loan`: each band's share solved for the
 * value, and again by halving on `rbiCeiling`; undefined when the two disagree. */
export function leastHome(loan: number): number | undefined {
  if (!(loan > 0)) return undefined;
  const two = leastWhole(0, Math.ceil((loan * 2) / ROUND_TO), (k) => rbiCeiling(k * ROUND_TO).amount >= loan) * ROUND_TO;
  const one = Math.min(...LTV.bands.map((b) => Math.ceil((loan * 100) / b.pct / ROUND_TO - 1e-9) * ROUND_TO).filter((v) => rbiCeiling(v).amount >= loan));
  return one === two ? two : undefined;
}

export interface EligibilityIn { salary: number; foirPct: number; otherEmi: number; ratePct: number; years: number; value: number; down: number; /** In whole years, today. */ age?: number;
  /** Rent expected each month from the home being bought, and the share of it the lender counts as income, in percent. */ rent?: number; rentPct?: number }
/** The monthly income a lender works from: the salary and the counted share of the expected rent. */
export const incomeOf = (x: Pick<EligibilityIn, 'salary' | 'rent' | 'rentPct'>) => x.salary + ((x.rent ?? 0) * (x.rentPct ?? 0)) / 100;
export type Sets = 'salary' | 'rbi' | 'down' | 'none';
export interface Eligibility {
  /** The loan, to the thousand below; 0 when nothing can or need be borrowed. */
  loan: number;
  /** Which of the three set it. On a tie the first of salary, RBI, down payment is named. */
  sets: Sets;
  /** What the FOIR leaves for the new EMI each month, after the EMIs already paid (nil or less: no new loan). */
  room: number;
  /** The share of the salary all EMIs together may take, in rupees a month; and what ₹1 a month of EMI repays. */
  share: number; perRupee: number;
  /** RBI's share of the value before the band's top, and that top when the loan is held at it. */
  rbiShare: number; rbiTop?: number;
  /** With an age: the age at the last EMI (the age today plus the tenure), and whether that is past the usual retirement age. */
  ageAtEnd?: number; pastRetire?: boolean;
  bySalary: number; byRbi: number; rbiPct: number; byDown: number;
  /** The loan's schedule; none when there is no loan. */
  schedule?: Schedule;
  emi: number; months: number; interest: number;
  /** The down payment the loan leaves (the value less the loan), and how much of it is more than the cash typed. */
  downNeeded: number; short: number;
}

/** The loan, which ceiling set it, and what each of the three would have allowed. Undefined for figures out of range. */
export function eligibility(x: EligibilityIn): Eligibility | undefined {
  const { foirPct, otherEmi, ratePct, years, value, down } = x, salary = incomeOf(x);
  if (![salary, foirPct, otherEmi, ratePct, years, value, down].every(Number.isFinite)) return undefined;
  if (!(salary > 0) || !(years > 0) || !(ratePct >= 0) || !(foirPct > 0 && foirPct <= 100) || otherEmi < 0 || !(value > 0) || down < 0) return undefined;
  const months = Math.round(years * 12), room = (salary * foirPct) / 100 - otherEmi;
  const bySalary = room > 0 ? loanFromEmi({ emi: room, ratePct, months, roundTo: ROUND_TO }) : 0;
  const rbi = rbiCeiling(value), byDown = Math.max(0, down1000(value - down));
  const loan = Math.min(bySalary, rbi.amount, byDown);
  const sets: Sets = loan <= 0 ? 'none' : loan === bySalary ? 'salary' : loan === rbi.amount ? 'rbi' : 'down';
  const aged = x.age !== undefined && Number.isFinite(x.age) ? { ageAtEnd: x.age + years, pastRetire: x.age + years > RETIRE_AGE } : {};
  const base = { room, share: (salary * foirPct) / 100, perRupee: loanPerRupee(ratePct, months), rbiShare: rbi.share, ...(rbi.top !== undefined ? { rbiTop: rbi.top } : {}), ...aged, bySalary, byRbi: rbi.amount, rbiPct: rbi.pct, byDown, months };
  if (loan <= 0) return { ...base, loan: 0, sets, emi: 0, interest: 0, downNeeded: value, short: Math.max(0, value - down) };
  const schedule = emiLoan({ amount: loan, ratePct, months });
  if (!schedule) return undefined;
  return { ...base, loan, sets, schedule, emi: schedule.first, interest: schedule.interest, downNeeded: value - loan, short: Math.max(0, value - loan - down) };
}

/** The salary page's ready case, as the owner's calculator starts it: the loan a salary allows, on the least home RBI lends
 * the whole of it on, the rest as the down payment. Undefined when the start does not give back its own loan. */
export function caseForSalary(salary: number, b: Pick<EligibilityIn, 'foirPct' | 'otherEmi' | 'ratePct' | 'years' | 'rent' | 'rentPct'>): { x: EligibilityIn; a: Eligibility } | undefined {
  const months = Math.round(b.years * 12), room = (incomeOf({ ...b, salary }) * b.foirPct) / 100 - b.otherEmi;
  const loan = room > 0 ? loanFromEmi({ emi: room, ratePct: b.ratePct, months, roundTo: ROUND_TO }) : 0, value = leastHome(loan);
  if (!value) return undefined;
  const x = { ...b, salary, value, down: value - loan }, a = eligibility(x);
  return a && a.loan === loan && a.downNeeded === x.down ? { x, a } : undefined;
}

/** The largest loan a sum of cash can be the down payment for, on any home. RBI leaves a share of every home's price to
 * the buyer, so cash of C reaches a loan of C × pct ÷ (100 − pct) in a band: ₹12 lakh at 80% reaches ₹48 lakh, on a
 * ₹60 lakh home. The loan is held at a band's top where the next band's smaller share cannot pass it: ₹24 lakh at 80%
 * would reach ₹96 lakh, but the 80% share ends at loans of ₹75 lakh, and at 75% the same cash reaches only ₹72 lakh, so
 * ₹75 lakh it is. Worked band by band, and again by halving on `rbiCeiling` (the largest loan L, to the thousand, that the
 * ceiling lends on a home of L + C); undefined when the two disagree.
 * `share` is the band's reach before its top, `top` that top when the loan is held at it, `home` the loan and the cash together. */
export function cashCeiling(down: number): { amount: number; pct: number; share: number; top?: number; home: number } | undefined {
  if (!Number.isFinite(down) || down < 0) return undefined;
  let best = 0, pct = LTV.bands[0]!.pct, share = 0, top: number | undefined, lo = 0, widest = 0;
  for (const b of LTV.bands) {
    const hi = b.upTo ?? Infinity, reach = (down * b.pct) / (100 - b.pct), x = Math.min(reach, hi);
    if (x > lo && x > best) { best = x; pct = b.pct; share = reach; top = reach > hi ? hi : undefined; }
    lo = hi; widest = Math.max(widest, reach);
  }
  const one = down1000(best);
  const two = (leastWhole(0, Math.floor(widest / ROUND_TO) + 2, (k) => rbiCeiling(k * ROUND_TO + down).amount < k * ROUND_TO) - 1) * ROUND_TO;
  return one === two ? { amount: one, pct, share, ...(top !== undefined ? { top } : {}), home: one + down } : undefined;
}

export type Holds = 'salary' | 'rbi' | 'cash' | 'none';
export interface InReach {
  /** The least of the three ceilings, to the thousand below; 0 when nothing can be borrowed. */
  loan: number;
  /** Which of the three set it. On a tie the first of salary, RBI, cash is named. */
  sets: Holds;
  /** The share of the salary all EMIs together may take, in rupees a month, and what is left of it for the new EMI. */
  share: number; room: number;
  bySalary: number; byRbi: number; rbiPct: number;
  /** What the cash can be the down payment for (`cashCeiling`): the loan, its band's share, the band's reach before its
   * top, that top when the loan is held at it, and the dearest home the cash and that loan buy. */
  byCash: number; cashPct: number; cashShare: number; cashTop?: number; cashHome: number;
  /** The home the loan and the cash buy together, never more than the home priced; what the home priced would need as a
   * down payment at this loan; and how far the home in reach falls short of the home priced. */
  home: number; downNeeded: number; short: number;
  /** The home priced, were cash no limit: the least of the salary's and RBI's ceilings is the most it can be bought with,
   * the price less that is the least cash it needs, and `cashShort` is how much of that is more than the cash typed. With
   * that much more cash the cash ceiling reaches `byHome`, so the home priced is bought; with less it is not. */
  byHome: number; cashNeeded: number; cashShort: number;
  /** What the home priced needs borrowed (the price less the cash, never less than nil) where that is less than the loan. */
  spare?: { needed: number };
  /** What ₹1 a month of EMI repays; RBI's share of the value before its band's top, and that top when the loan is held at it. */
  perRupee: number; rbiShare: number; rbiTop?: number;
  /** With an age: the age at the last EMI, and whether that is past the usual retirement age. */
  ageAtEnd?: number; pastRetire?: boolean;
  /** The loan's schedule; none when there is no loan. */
  schedule?: Schedule;
  emi: number; months: number; interest: number;
}

/** The home loan in reach with the cash read as a ceiling of its own: the least of what the salary can carry, what RBI
 * lets a bank lend on the home priced, and what the cash can be the down payment for. All three are upper limits, and each
 * rises with what it is named for. `eligibility` above reads the cash the other way, as the price less the cash, which is
 * what the home needs borrowed and not a limit on it. Where the loan and the cash together fall short of the home priced,
 * `home` is the home they do buy, and RBI's ceiling lends the loan on it. The EMI and the schedule are this loan's. */
export function loanInReach(x: EligibilityIn): InReach | undefined {
  const a = eligibility(x), c = a && cashCeiling(x.down);
  if (!a || !c) return undefined;
  const loan = Math.min(a.bySalary, a.byRbi, c.amount);
  const sets: Holds = loan <= 0 ? 'none' : loan === a.bySalary ? 'salary' : loan === a.byRbi ? 'rbi' : 'cash';
  const downNeeded = x.value - loan, byHome = Math.min(a.bySalary, a.byRbi), needed = Math.max(0, x.value - x.down);
  const schedule = loan > 0 ? emiLoan({ amount: loan, ratePct: x.ratePct, months: a.months }) : undefined;
  if (loan > 0 && !schedule) return undefined;
  return {
    loan, sets, share: a.share, room: a.room, bySalary: a.bySalary, byRbi: a.byRbi, rbiPct: a.rbiPct,
    byCash: c.amount, cashPct: c.pct, cashShare: c.share, ...(c.top !== undefined ? { cashTop: c.top } : {}), cashHome: c.home,
    home: Math.min(x.value, loan + x.down), downNeeded, short: Math.max(0, downNeeded - x.down),
    byHome, cashNeeded: x.value - byHome, cashShort: Math.max(0, x.value - byHome - x.down), ...(needed < loan ? { spare: { needed } } : {}),
    perRupee: a.perRupee, rbiShare: a.rbiShare, ...(a.rbiTop !== undefined ? { rbiTop: a.rbiTop } : {}),
    ...(a.ageAtEnd !== undefined ? { ageAtEnd: a.ageAtEnd, pastRetire: a.pastRetire } : {}),
    ...(schedule ? { schedule } : {}), emi: schedule?.first ?? 0, months: a.months, interest: schedule?.interest ?? 0,
  };
}

/** What stands between the loan in reach and the loan the home priced needs, and what would close it. */
export interface Shortfall {
  /** The price less the cash, and how much of it the loan in reach leaves uncovered. */
  loanNeeded: number; shortfall: number;
  /** The most of `loanNeeded` any income could bring on this home: RBI's limit where that is lower. */
  target: number;
  /** The EMI on `target`, how far it is above the EMI the income has room for, and the monthly income that room needs at the same
   * share, each to the rupee above; nil where it is not the income that falls short. */
  emiNeeded: number; emiGap: number; extraIncomeNeeded: number;
  /** The rent a month that would count as that income, where the lender counts `rentPct` of it. */
  rentNeeded?: number;
  /** The cash that closes the gap by itself, and the whole down payment it makes. */
  moreCash: number; totalDown: number;
  /** The dearest home the loan in reach and the cash buy. */
  maxHomeWithCash: number;
}
const wholeUp = (x: number) => Math.ceil(x - 1e-6) + 0;
/** The gap on the home priced; undefined where the loan in reach covers it (loans are worked to the thousand below, so less than that
 * is no gap). Each way to close it is closed again through `loanInReach` in the tests. */
export function shortfallOf(x: EligibilityIn, a: InReach): Shortfall | undefined {
  const loanNeeded = x.value - x.down, shortfall = loanNeeded - a.loan;
  if (!(shortfall >= ROUND_TO)) return undefined;
  const target = Math.min(loanNeeded, a.byRbi), emiNeeded = emiLoan({ amount: target, ratePct: x.ratePct, months: a.months })?.first ?? 0;
  const over = a.bySalary < target ? emiNeeded - a.room : 0, income = (over * 100) / x.foirPct;
  return {
    loanNeeded, shortfall, target, emiNeeded, emiGap: wholeUp(over), extraIncomeNeeded: wholeUp(income),
    ...(x.rentPct && over > 0 ? { rentNeeded: wholeUp((income * 100) / x.rentPct) } : {}),
    moreCash: a.cashShort, totalDown: x.down + a.cashShort, maxHomeWithCash: a.loan + x.down,
  };
}
