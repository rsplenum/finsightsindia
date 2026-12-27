/**
 * The household loan, on top of the repayment-schedule engine (engine/schedule.ts, worked a second way by engine/schedule-check.ts).
 * Convention, as a lender does it: each month's interest is on the balance at the month's start, at the yearly rate ÷ 12, to the
 * nearest rupee; the EMI is rounded up to the next rupee; the last EMI is whatever is left, so the loan ends at exactly nothing.
 * That makes our EMI ₹1 higher than a calculator that rounds to the nearest rupee, and every column add up to the rupee.
 */
import { isSchedule, repaymentSchedule, type Plan, type Prepay, type Schedule } from './schedule';
import { principalFromEmi } from './util';

export interface HomeLoan { amount: number; ratePct: number; months: number; prepay?: Prepay[] }

/** An EMI loan as the schedule engine asks for it. */
export const plan = (x: HomeLoan): Plan => ({ amount: x.amount, ratePct: x.ratePct, tenureMonths: x.months, holidayMonths: 0, every: 1, kind: 'emi', prepay: x.prepay });

/** The full schedule of an EMI loan, or undefined when the figures cannot make one (a zero amount, a tenure of no months). */
export function emiLoan(x: HomeLoan): Schedule | undefined {
  const s = repaymentSchedule(plan(x));
  return isSchedule(s) ? s : undefined;
}

/**
 * The largest loan, to `roundTo` rupees below (1 unless said), that an instalment of `emi` a month repays at the rate over
 * the months. The closed form (the present value of the instalments) gives it; the schedule then confirms that the loan's
 * own EMI, rounded up to the rupee as a lender does, is within the instalment given. 0 when the instalment carries no loan.
 */
export function loanFromEmi(x: { emi: number; ratePct: number; months: number; roundTo?: number }): number {
  const step = x.roundTo ?? 1;
  if (![x.emi, x.ratePct, x.months].every(Number.isFinite) || !(x.emi > 0) || !(x.months >= 1) || !(x.ratePct >= 0) || !(step >= 1)) return 0;
  let loan = Math.floor(principalFromEmi(x.emi, x.ratePct, x.months) / step + 1e-9) * step;
  // The closed form is in fractions of a rupee and the EMI is not: a float's last digit may leave the EMI a rupee over.
  for (let i = 0; i < 3 && loan > 0; i++) {
    const s = emiLoan({ amount: loan, ratePct: x.ratePct, months: x.months });
    if (s && s.first <= Math.ceil(x.emi - 1e-9)) break;
    loan -= step;
  }
  return Math.max(0, loan);
}

/** What ₹1 a month repays at the rate over the months: the loan an EMI carries is the EMI times this. */
export const loanPerRupee = (ratePct: number, months: number) => principalFromEmi(1, ratePct, months);
