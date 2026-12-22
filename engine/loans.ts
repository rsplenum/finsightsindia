/**
 * The household loan, on top of the repayment-schedule engine (engine/schedule.ts, worked a second way by engine/schedule-check.ts).
 * Convention, as a lender does it: each month's interest is on the balance at the month's start, at the yearly rate ÷ 12, to the
 * nearest rupee; the EMI is rounded up to the next rupee; the last EMI is whatever is left, so the loan ends at exactly nothing.
 * That makes our EMI ₹1 higher than a calculator that rounds to the nearest rupee, and every column add up to the rupee.
 */
import { isSchedule, repaymentSchedule, type Plan, type Prepay, type Schedule } from './schedule';

export interface HomeLoan { amount: number; ratePct: number; months: number; prepay?: Prepay[] }

const plan = (x: HomeLoan): Plan => ({ amount: x.amount, ratePct: x.ratePct, tenureMonths: x.months, holidayMonths: 0, every: 1, kind: 'emi', prepay: x.prepay });

/** The full schedule of an EMI loan, or undefined when the figures cannot make one (a zero amount, a tenure of no months). */
export function emiLoan(x: HomeLoan): Schedule | undefined {
  const s = repaymentSchedule(plan(x));
  return isSchedule(s) ? s : undefined;
}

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
