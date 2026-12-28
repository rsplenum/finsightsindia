/** A loan with a study period before its EMIs, on the same schedule and rounding as `emiLoan`. Worked a second way in tests/loans.test.ts. It stands apart from engine/loan-cases.ts so that a page which asks for it carries it alone. */
import { emiLoan } from './loans';
import type { Schedule } from './schedule';

export interface StudyLoanIn {
  amount: number; ratePct: number;
  /** Months from the first draw to the first EMI's month: the course and the time allowed after it. No EMI falls in them. */
  holidayMonths: number;
  repayMonths: number;
  /** The holiday's interest: `paid` each month as it falls; `simple`, charged each month on the money drawn, never on
   * itself, and added to the loan once, when the EMIs start; `compound`, added to the loan every month. */
  interest: 'paid' | 'simple' | 'compound';
  /** The loan drawn in this many equal parts, one at the start of each year from the first month; 1 (or none): all at once. */
  parts?: number;
}
export interface StudyMonth { k: number; drawn: number; opening: number; interest: number; paid: number; closing: number }
export interface StudyLoan {
  holiday: StudyMonth[];
  /** The holiday's interest in all, what of it was paid as it fell, and what joins the loan when the EMIs start. */
  holidayInterest: number; holidayPaid: number; added: number;
  /** Owed when the EMIs start: the amount drawn and the interest added. */
  base: number;
  repay: Schedule;
  emi: number;
  /** Interest over the holiday and the EMIs together, and all that is paid from first to last. */
  interest: number; paid: number;
  /** Year by year from the first draw, the holiday and the EMIs in one run. */
  years: { drawn: number; interest: number; paid: number; closing: number }[];
}

/** A loan with a study period before its EMIs: the holiday month by month, then an EMI loan on what is owed at its end. */
export function studyLoan(x: StudyLoanIn): StudyLoan | undefined {
  const { amount, ratePct, holidayMonths: H, repayMonths, interest: how } = x, parts = x.parts ?? 1;
  if (![amount, ratePct, H, repayMonths, parts].every(Number.isFinite) || !(amount > 0) || !(ratePct >= 0)) return undefined;
  if (!Number.isInteger(H) || H < 0 || !Number.isInteger(parts) || parts < 1 || (parts > 1 && (parts - 1) * 12 >= H)) return undefined;
  const each = Math.floor(amount / parts), holiday: StudyMonth[] = [];
  // `drawn` bears interest; `accrued` is simple interest owed and not yet part of the loan.
  let balance = 0, accrued = 0, holidayPaid = 0, holidayInterest = 0;
  for (let k = 1; k <= H; k++) {
    const part = (k - 1) % 12 === 0 ? (k - 1) / 12 : -1;
    const drawn = part < 0 || part >= parts ? 0 : part === parts - 1 ? amount - each * (parts - 1) : each;
    const opening = balance + accrued + drawn;
    balance += drawn;
    const i = Math.round((balance * ratePct) / 1200);
    holidayInterest += i;
    if (how === 'paid') holidayPaid += i; else if (how === 'simple') accrued += i; else balance += i;
    holiday.push({ k, drawn, opening, interest: i, paid: how === 'paid' ? i : 0, closing: balance + accrued });
  }
  const base = H === 0 ? amount : balance + accrued;
  const repay = emiLoan({ amount: base, ratePct, months: repayMonths });
  if (!repay) return undefined;
  const months = [...holiday.map((m) => ({ drawn: m.drawn, interest: m.interest, paid: m.paid, closing: m.closing })), ...repay.rows.map((r) => ({ drawn: 0, interest: r.interest, paid: r.paid, closing: r.closing }))];
  const years: StudyLoan['years'] = [];
  months.forEach((m, k) => {
    if (k % 12 === 0) years.push({ drawn: 0, interest: 0, paid: 0, closing: 0 });
    const y = years[years.length - 1]!;
    y.drawn += m.drawn; y.interest += m.interest; y.paid += m.paid; y.closing = m.closing;
  });
  return {
    holiday, holidayInterest, holidayPaid, added: base - amount, base, repay, emi: repay.first,
    interest: holidayInterest + repay.interest, paid: holidayPaid + repay.paid, years,
  };
}
