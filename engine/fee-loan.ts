/** A loan with its fee taken out before it is paid over, and the yearly rate that then makes. Worked a second way in tests/loans.test.ts. It stands apart from engine/loan-cases.ts so that a page which asks for it carries it alone. */
import { emiLoan, plan } from './loans';
import { rateFromPayment } from './loan-rate';
import { isSchedule, repaymentSchedule, type Schedule } from './schedule';

export interface FeeLoan {
  schedule: Schedule;
  /** The fee taken out of the loan before it is paid over, and what then reaches the borrower. */
  fee: number; inHand: number;
  /** The instalment before it is rounded up to the rupee. */
  exact: number;
  /** The yearly rate those instalments amount to on the money that reached the borrower: the loan's cost with the fee
   * counted (the annual percentage rate, when the fee is all the charges). Worked on the unrounded instalment, as RBI's own
   * illustration of the annual percentage rate is (engine/data/loans.json `apr`). */
  truePct: number;
}

/** A loan with a fee taken from the amount paid over: the fee as given, or as a share of the loan, to the rupee. */
export function feeLoan(x: { amount: number; ratePct: number; months: number; feePct?: number; fee?: number }): FeeLoan | undefined {
  const schedule = emiLoan({ amount: x.amount, ratePct: x.ratePct, months: x.months });
  const fee = x.fee ?? Math.round((x.amount * (x.feePct ?? 0)) / 100);
  if (!schedule || !Number.isFinite(fee) || fee < 0 || fee >= x.amount) return undefined;
  const plain = repaymentSchedule({ ...plan({ amount: x.amount, ratePct: x.ratePct, months: x.months }), exact: true });
  if (!isSchedule(plain)) return undefined;
  const truePct = rateFromPayment({ amount: x.amount - fee, payment: plain.first, months: x.months });
  return truePct === undefined ? undefined : { schedule, fee, inHand: x.amount - fee, exact: plain.first, truePct };
}
