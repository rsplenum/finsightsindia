/** A balance paid down by a fixed amount a month, or by the least a card asks. Pure, no screen code. */
export interface PayDownRow { k: number; opening: number; interest: number; paid: number; closing: number }
/** A year of a pay-down: its interest, its payments and what is owed at its end. */
export interface PayDownYear { interest: number; paid: number; closing: number }
export interface PayDown { rows: PayDownRow[]; years: PayDownYear[]; months: number; interest: number; paid: number; first: number; last: number }
/** A payment that never clears the balance: in month `k` the payment was no more than that month's interest. */
export interface NeverClears { never: { k: number; interest: number; payment: number } }
export const clears = (r: PayDown | NeverClears): r is PayDown => !('never' in r);

/**
 * A balance paid down month by month, with nothing new added to it: each month's interest (the yearly rate ÷ 12, on the
 * balance at the month's start, to the rupee) is charged, then the payment is taken. The payment is fixed (`payment`), or a
 * share of what is owed that month with its interest (`minPct`), never below `floor`; the last payment is whatever is left.
 * `never` when a month's payment does not cover more than its interest, or the balance is not cleared in `most` months.
 */
export function payDown(x: { balance: number; ratePct: number; payment?: number; minPct?: number; floor?: number; most?: number }): PayDown | NeverClears {
  const most = x.most ?? 1200, rows: PayDownRow[] = [];
  let b = Math.max(0, x.balance), interest = 0, paid = 0;
  for (let k = 1; b > 0; k++) {
    const i = Math.round((b * x.ratePct) / 1200), due = b + i;
    const want = x.payment !== undefined ? x.payment : Math.max(Math.ceil((due * (x.minPct ?? 0)) / 100 - 1e-9), x.floor ?? 0);
    const pays = Math.min(want, due);
    if (!(pays > i) || k > most) return { never: { k, interest: i, payment: Math.max(0, pays) } };
    rows.push({ k, opening: b, interest: i, paid: pays, closing: due - pays });
    interest += i; paid += pays; b = due - pays;
  }
  const years: PayDownYear[] = [];
  for (const r of rows) {
    if ((r.k - 1) % 12 === 0) years.push({ interest: 0, paid: 0, closing: 0 });
    const y = years[years.length - 1]!;
    y.interest += r.interest; y.paid += r.paid; y.closing = r.closing;
  }
  return { rows, years, months: rows.length, interest, paid, first: rows[0]?.paid ?? 0, last: rows[rows.length - 1]?.paid ?? 0 };
}
