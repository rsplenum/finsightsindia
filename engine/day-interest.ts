/** Interest by the day. Simple interest is the principal × the yearly rate ÷ the days in the year (365, or 366 where the lender counts a leap year
 * so) × the days; compounded daily, each day's interest joins the principal the next day. Dates count the days between them: the first day bears
 * interest and the day of repayment does not. Amounts are to the paisa. Pure, no screen code. */
import { round2 } from './util';

export type DayMethod = '365' | '366' | 'daily';
export interface DayInterest { days: number; /** On the first day; on every day where the interest is simple. */ perDay: number; interest: number; total: number; /** The same money and rate for thirty days. */ month: number }
const base = (m: DayMethod) => (m === '366' ? 366 : 365);
export function interestFor(principal: number, ratePct: number, days: number, method: DayMethod): number {
  const r = ratePct / 100 / base(method);
  return round2(method === 'daily' ? principal * (Math.pow(1 + r, days) - 1) : principal * r * days);
}
export function dayInterest(x: { principal: number; ratePct: number; days: number; method: DayMethod }): DayInterest | undefined {
  if (![x.principal, x.ratePct, x.days].every(Number.isFinite) || !(x.principal > 0) || x.ratePct < 0 || !(x.days >= 1)) return undefined;
  const of = (d: number) => interestFor(x.principal, x.ratePct, d, x.method), interest = of(x.days);
  return { days: x.days, perDay: of(1), interest, total: round2(x.principal + interest), month: of(30) };
}
