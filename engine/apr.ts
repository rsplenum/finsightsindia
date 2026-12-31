/**
 * What a loan costs a year with its fees counted: the annual percentage rate (APR) a lender must print in the Key Facts Statement
 * (paragraph 348 of RBI's Responsible Business Conduct Directions, 2025, engine/data/lending.json `kfs`; the method and RBI's own worked figure are in engine/data/loans.json `apr`).
 *
 * The fees come off the money received and every instalment is still paid on the whole loan, so the rate those instalments amount to on the
 * money received is above the rate quoted. It is a monthly rate × 12, on the instalment before it is rounded, as RBI's illustration is.
 * Newton's method finds it; engine/loan-rate.ts `rateFromPayment` finds it by halving, and is what Newton falls back to. Pure, no screen code.
 */
import { rateFromPayment } from './loan-rate';
import { emiLoan, loanPerRupee } from './loans';

/** GST on a lender's processing fee, per cent: a stated assumption on every page that adds it, and one figure for all of them, so the same loan has the same APR wherever it is worked. */
export const FEE_GST_PCT = 18;

/** The yearly rate at which `payment` a month for `months` repays `amount`, by Newton's method on the present value. */
export function aprBySteps(x: { amount: number; payment: number; months: number }): number | undefined {
  const { amount: P, payment: A, months: n } = x;
  if (!(P > 0) || !(A > 0) || !(n >= 1)) return undefined;
  if (Math.abs(A * n - P) < 1e-9 * P) return 0;
  if (A * n < P) return undefined;
  let i = (2 * (A * n - P)) / (P * (n + 1)); // the flat-rate rule of thumb: close, and above nothing
  for (let k = 0; k < 60; k++) {
    const d = Math.pow(1 + i, -n), f = (A * (1 - d)) / i - P, slope = (A * ((n * d * i) / (1 + i) - (1 - d))) / (i * i), next = i - f / slope;
    if (!Number.isFinite(next) || next <= 0) break;
    if (Math.abs(next - i) < 1e-15) return next * 1200;
    i = next;
  }
  return rateFromPayment(x);
}

export interface AprIn { amount: number; ratePct: number; months: number; /** The rate is quoted flat, on the whole loan throughout. */ flat?: boolean;
  feePct: number; /** A fee quoted in rupees, in place of the percentage. */ fee?: number; gstPct: number; /** Insurance, documents, valuation, as charged. */ other: number }
export interface Apr {
  fee: number; gst: number; other: number; charges: number;
  /** The money left after every charge, whether they are taken from the loan or paid from the borrower's pocket the same day. */
  net: number;
  /** The instalment as collected, up to the rupee, and before that. */
  emi: number; exact: number; interest: number;
  /** The rate on the falling balance before any fee (the quoted one, unless it is flat), the APR, and what the fees add. */
  reducingPct: number; aprPct: number; spread: number;
  cost: number; paid: number;
}
export function aprOf(x: AprIn): Apr | undefined {
  if (![x.amount, x.ratePct, x.months, x.feePct, x.gstPct, x.other].every(Number.isFinite) || !(x.amount > 0) || x.ratePct < 0 || !(x.months >= 1)) return undefined;
  const fee = x.fee ? Math.round(x.fee) : Math.round((x.amount * x.feePct) / 100), gst = Math.round((fee * x.gstPct) / 100), other = Math.round(x.other), charges = fee + gst + other, net = x.amount - charges;
  if (!(net > 0)) return undefined;
  // A flat loan's interest is on the whole amount throughout, as in `flatLoan`; that sum also draws a schedule, which stops at 60% a year, and a flat 38% passes it.
  const plain = x.flat ? undefined : emiLoan({ amount: x.amount, ratePct: x.ratePct, months: x.months });
  if (!x.flat && !plain) return undefined;
  const interest = plain ? plain.interest : Math.round((x.amount * x.ratePct * x.months) / 1200), exact = plain ? x.amount / loanPerRupee(x.ratePct, x.months) : (x.amount + interest) / x.months;
  const reducingPct = plain ? x.ratePct : aprBySteps({ amount: x.amount, payment: exact, months: x.months });
  if (reducingPct === undefined) return undefined;
  const aprPct = charges === 0 ? reducingPct : aprBySteps({ amount: net, payment: exact, months: x.months });
  if (aprPct === undefined) return undefined;
  return { fee, gst, other, charges, net, emi: plain ? plain.first : Math.ceil(exact - 1e-9), exact, interest, reducingPct, aprPct, spread: aprPct - x.ratePct, cost: interest + charges, paid: x.amount + interest + charges };
}
