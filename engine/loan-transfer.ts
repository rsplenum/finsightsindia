import { emiLoan } from './loans';
import { clears, payDown } from './pay-down';
import type { Schedule } from './schedule';

/** A transfer followed month by month: with the EMI lowered over the months left, or with the present EMI kept so that the loan ends sooner. */
export interface TransferPlan {
  old: Schedule;
  /** The EMI after the move, the months the new loan runs and its interest. */
  emi: number; months: number; interest: number;
  /** How much less the EMI is (nil where it is kept), and how many months sooner the loan ends. */
  emiLess: number; monthsLess: number;
  /** Interest saved in all, and what is left of it after the costs (below nothing: a loss). */
  saved: number; net: number;
  /** What the move has saved by the end of each month: EMIs not paid where the EMI is lower, interest not charged where it is kept. The last is `saved`. */
  sofar: number[];
  /** The first month by which that has covered the costs; none when it never does. */
  evenAt?: number;
}
export function transferPlan(x: { owed: number; months: number; oldPct: number; newPct: number; costs: number; keepEmi: boolean }): TransferPlan | undefined {
  if (!Number.isFinite(x.costs) || x.costs < 0) return undefined;
  const old = emiLoan({ amount: x.owed, ratePct: x.oldPct, months: x.months }), lower = emiLoan({ amount: x.owed, ratePct: x.newPct, months: x.months });
  if (!old || !lower) return undefined;
  const kept = x.keepEmi ? payDown({ balance: x.owed, ratePct: x.newPct, payment: old.first }) : undefined;
  if (kept && !clears(kept)) return undefined;
  const next = kept ?? lower, months = kept ? kept.months : lower.count, saved = old.interest - next.interest, sofar: number[] = [];
  let sum = 0, evenAt: number | undefined;
  for (let k = 0; k < Math.max(old.count, months); k++) {
    const a = old.rows[k], b = next.rows[k];
    sum += x.keepEmi ? (a?.interest ?? 0) - (b?.interest ?? 0) : (a?.paid ?? 0) - (b?.paid ?? 0);
    sofar.push(sum);
    if (evenAt === undefined && sum > 0 && sum >= x.costs) evenAt = k + 1;
  }
  return { old, emi: kept ? old.first : lower.first, months, interest: next.interest, emiLess: kept ? 0 : old.first - lower.first, monthsLess: old.count - months, saved, net: saved - x.costs, sofar, ...(evenAt !== undefined ? { evenAt } : {}) };
}
