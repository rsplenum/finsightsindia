/**
 * The home loan a salary and a home allow: the least of three ceilings.
 *   What the salary allows: the in-hand salary × FOIR, less the EMIs already paid, is the most the new EMI may be; the loan
 *     that EMI repays at the rate over the tenure (engine/loans.ts `loanFromEmi`), to the thousand below.
 *   What RBI lets a bank lend on the home's value: 90% while the loan is ₹30 lakh or less, 80% up to ₹75 lakh, 75% above.
 *   The home's value less the down payment in hand.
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

export interface EligibilityIn { salary: number; foirPct: number; otherEmi: number; ratePct: number; years: number; value: number; down: number; /** In whole years, today. */ age?: number }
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
  const { salary, foirPct, otherEmi, ratePct, years, value, down } = x;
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
export function caseForSalary(salary: number, b: Pick<EligibilityIn, 'foirPct' | 'otherEmi' | 'ratePct' | 'years'>): { x: EligibilityIn; a: Eligibility } | undefined {
  const months = Math.round(b.years * 12), room = (salary * b.foirPct) / 100 - b.otherEmi;
  const loan = room > 0 ? loanFromEmi({ emi: room, ratePct: b.ratePct, months, roundTo: ROUND_TO }) : 0, value = leastHome(loan);
  if (!value) return undefined;
  const x = { ...b, salary, value, down: value - loan }, a = eligibility(x);
  return a && a.loan === loan && a.downNeeded === x.down ? { x, a } : undefined;
}
