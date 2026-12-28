/**
 * One year's debt service coverage: the cash a business makes in a year over the loan payments due in it.
 *   Cash = profit after tax + depreciation (a cost that takes no cash) + interest on the existing term loans (already taken off the profit).
 *   Payments = principal and interest on the existing loans + twelve EMIs of the new one.
 * One year and one loan only: a year-by-year statement is another tool's work. How a lender reads the ratio is indicative practice
 * (engine/data/dscr-check.json). The largest loan is worked back from the ratio, and again by halving in the tests. Pure, no screen code.
 */
import DATA from './data/dscr-check.json';
import { emiLoan, loanFromEmi } from './loans';

export const READING = DATA;
export interface DscrIn { profit: number; depreciation: number; interest: number; repay: number; loan: number; ratePct: number; months: number; target: number }
export interface Dscr {
  cash: number; emi: number; newYearly: number; due: number;
  /** Cash over payments; none when nothing is due. */
  ratio?: number; status?: string;
  /** Cash left after the payments (below nothing: short). */
  left: number;
  /** The payments the target leaves for a new loan in a year, and the largest loan, to the thousand below, that fits them. */
  room: number; most: number;
}
export const statusOf = (ratio: number) => DATA.bands.reduce((s, b) => (ratio >= b.from ? b.name : s), DATA.bands[0]!.name);
export function dscr(x: DscrIn): Dscr | undefined {
  if (!Object.values(x).every(Number.isFinite) || Object.values(x).some((n) => n < 0) || !(x.months >= 1) || !(x.target > 0)) return undefined;
  const cash = x.profit + x.depreciation + x.interest, emi = x.loan > 0 ? emiLoan({ amount: x.loan, ratePct: x.ratePct, months: x.months })?.first : 0;
  if (emi === undefined) return undefined;
  const newYearly = emi * 12, due = x.repay + newYearly, room = cash / x.target - x.repay, ratio = due > 0 ? cash / due : undefined;
  return { cash, emi, newYearly, due, ...(ratio !== undefined ? { ratio, status: statusOf(ratio) } : {}), left: cash - due, room, most: room > 0 ? loanFromEmi({ emi: Math.floor(room / 12 + 1e-9), ratePct: x.ratePct, months: x.months, roundTo: 1000 }) : 0 };
}
