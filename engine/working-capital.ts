/**
 * The cash a business has out in its own cycle: stock not yet sold and bills not yet collected, less what suppliers have not yet been paid.
 *
 * Two things are kept apart on purpose. `cycleOf` is arithmetic on the business's own figures and holds anywhere. `bankView` is how an Indian bank may size
 * a limit against it: a margin each lender sets for itself, and the turnover norm for micro and small enterprises (engine/data/working-capital.json).
 * Checked a second way in tests/working-capital.test.ts. Pure, no screen code.
 */
import { turnover as NORM } from './data/working-capital.json';

export const YEAR = 365;
export interface CycleIn { sales: number; cogs: number; stockDays: number; debtorDays: number; creditorDays: number }
export interface Cycle {
  /** Days from buying stock to being paid for it, and the part of them the business funds itself. Below nothing: suppliers are paid after customers pay. */
  operating: number; days: number;
  stock: number; receivables: number; payables: number;
  /** Stock and receivables less payables, each to the rupee, so the three add up to it as printed. */
  net: number;
  /** `net` as a share of a year's sales; none where there are no sales. */
  ofSales?: number;
}
export function cycleOf(x: CycleIn): Cycle | undefined {
  const all = [x.sales, x.cogs, x.stockDays, x.debtorDays, x.creditorDays];
  if (!all.every((n) => Number.isFinite(n) && n >= 0) || !(x.sales > 0 || x.cogs > 0)) return undefined;
  const over = (yearly: number, days: number) => Math.round((yearly / YEAR) * days);
  const stock = over(x.cogs, x.stockDays), receivables = over(x.sales, x.debtorDays), payables = over(x.cogs, x.creditorDays), net = stock + receivables - payables;
  return { operating: x.stockDays + x.debtorDays, days: x.stockDays + x.debtorDays - x.creditorDays, stock, receivables, payables, net, ...(x.sales > 0 ? { ofSales: (net / x.sales) * 100 } : {}) };
}

/** The cash released, once, when customers pay `cut` days sooner; never more than all of the debtor days. */
export const freedBy = (x: CycleIn, cut: number) => { const days = Math.min(cut, x.debtorDays); return { days, cash: Math.round((x.sales / YEAR) * x.debtorDays) - Math.round((x.sales / YEAR) * (x.debtorDays - days)) }; };

export interface BankView {
  /** Stock paid for and receivables, less the borrower's margin: what a cash credit limit may usually be drawn to. */
  margin: number; drawing: number;
  /** The turnover norm: the need, the bank's least share of it and the borrower's own. */
  need: number; bank: number; own: number;
  /** The norm is for limits up to a ceiling; above it the bank uses its own method. */
  within: boolean;
}
export function bankView(x: CycleIn, marginPct: number): BankView | undefined {
  const c = cycleOf(x);
  if (!c || !(marginPct >= 0 && marginPct <= 100)) return undefined;
  const base = Math.max(0, c.net), margin = Math.round((base * marginPct) / 100), need = Math.round((x.sales * NORM.needPct) / 100), bank = Math.round((x.sales * NORM.bankPct) / 100);
  return { margin, drawing: base - margin, need, bank, own: need - bank, within: bank <= NORM.limitUpTo };
}
