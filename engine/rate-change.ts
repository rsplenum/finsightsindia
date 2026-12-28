/** A loan whose rate changes part way, on the same schedule and rounding as `emiLoan`. Worked a second way in tests/loans.test.ts. It stands apart from engine/loan-cases.ts so that a page which asks for it carries it alone. */
import { emiLoan, plan, type HomeLoan } from './loans';
import { clears, payDown, type PayDown } from './pay-down';
import { isSchedule, repaymentSchedule, type Schedule } from './schedule';

export interface RateChange {
  before: Schedule;
  /** Owed after instalment `after`, when the new rate starts. */
  owed: number;
  /** Keeping the end date: the loan with its EMI worked again at the new rate, and that EMI. */
  keepEnd: Schedule; emiAfter: number;
  /** Keeping the EMI: the months the old EMI then takes to clear what is owed, and how many more (or fewer) than planned;
   * none when the old EMI no longer covers a month's interest at the new rate. */
  keepEmi?: PayDown; monthsMore?: number;
  /** The interest each choice adds over the whole loan (less than nothing when the rate falls). */
  moreIfEndKept: number; moreIfEmiKept?: number;
  /** When the old EMI no longer covers it: the first month's interest at the new rate. */
  monthInterest?: number;
}

/** A rate that changes after instalment `after`: what it does to the EMI if the end date is kept, and to the end date if the EMI is kept. */
export function rateChange(x: HomeLoan & { after: number; newPct: number }): RateChange | undefined {
  const before = emiLoan({ ...x, prepay: undefined });
  if (!before || !Number.isInteger(x.after) || x.after < 1 || x.after >= before.count || !(x.newPct >= 0)) return undefined;
  const keepEnd = repaymentSchedule({ ...plan({ ...x, prepay: undefined }), rates: [{ at: x.after + 1, ratePct: x.newPct }] });
  if (!isSchedule(keepEnd)) return undefined;
  const owed = before.rows[x.after - 1]!.closing;
  const run = payDown({ balance: owed, ratePct: x.newPct, payment: before.first });
  const sofar = before.rows.slice(0, x.after).reduce((a, r) => a + r.interest, 0);
  const kept = clears(run)
    ? { keepEmi: run, monthsMore: x.after + run.months - before.count, moreIfEmiKept: sofar + run.interest - before.interest }
    : { monthInterest: run.never.interest };
  return { before, owed, keepEnd, emiAfter: keepEnd.rows[x.after]!.paid, moreIfEndKept: keepEnd.interest - before.interest, ...kept };
}

/** The loan as it runs once the rate has changed, year by year from its first instalment: at the old EMI for as long as that takes, or at the
 * new EMI to the old end date where the old one no longer covers a month's interest. `after` is a whole number of years, in instalments, so the
 * change falls between two years and each year is at one rate. */
export function afterChange(c: RateChange, after: number): { years: { principal: number; interest: number; closing: number }[]; months: number; interest: number; paid: number } {
  if (!c.keepEmi) return { years: c.keepEnd.years, months: c.keepEnd.count, interest: c.keepEnd.interest, paid: c.keepEnd.paid };
  const sofar = c.before.years.slice(0, after / 12), rest = c.keepEmi.years.map((y) => ({ principal: y.paid - y.interest, interest: y.interest, closing: y.closing }));
  const interest = sofar.reduce((a, y) => a + y.interest, 0) + c.keepEmi.interest;
  return { years: [...sofar, ...rest], months: after + c.keepEmi.months, interest, paid: c.before.rows[0]!.opening + interest };
}
