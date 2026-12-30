/**
 * Two to four quotes for one loan, set side by side: what each costs in rupees, what each costs per year (APR), and how long the loan must run before
 * the cheapest one over the whole tenure is also the cheapest so far.
 *
 * Each quote is worked by `aprOf` (engine/apr.ts), so an offer here and the same loan on the APR page always agree. The months come from `emiLoan`.
 * If a loan is closed after month k, what it has cost is its upfront charges and the interest paid up to then; no foreclosure charge is counted.
 * Checked a second way in tests/loan-offers.test.ts. Pure, no screen code.
 */
import { FEE_GST_PCT, aprOf, type Apr } from './apr';
import { emiLoan } from './loans';

export interface OfferIn { ratePct: number; feePct: number; /** Legal, valuation and insurance, as billed. */ other: number; months: number }
export interface Offer extends Apr { months: number; /** What the loan has cost by the end of each month: charges, and interest paid so far. */ sofar: number[] }
export interface Compared {
  offers: Offer[];
  /** The offers with the lowest APR as printed (two decimals), and with the lowest total cost to the rupee: more than one where they tie. Places in `offers`. */
  byApr: number[]; byCost: number[];
  /** The offers that are lowest on both counts. Empty when one has the lower APR and another costs less in all, as a longer tenure can do. */
  best: number[];
  /** The next cheapest offer in all after `byCost[0]`, and how much more it costs (0 where the two tie). */
  next: number; saved: number;
  /** The month from which `byCost[0]` is the cheapest of all and stays so; 1 when it is from the start. */
  evenAt: number;
  /** The offer that costs least a month before that: the one to take for a loan closed sooner. `byCost[0]` where there is none. */
  before: number;
}

const least = (xs: number[]) => { const m = Math.min(...xs); return xs.flatMap((x, i) => (x === m ? [i] : [])); };
export const costAt = (o: Offer, month: number) => o.sofar[Math.min(month, o.sofar.length) - 1]!;

export function offerOf(amount: number, x: OfferIn): Offer | undefined {
  const a = aprOf({ amount, ratePct: x.ratePct, months: x.months, feePct: x.feePct, gstPct: FEE_GST_PCT, other: x.other }), s = a && emiLoan({ amount, ratePct: x.ratePct, months: x.months });
  if (!a || !s) return undefined;
  let sum = a.charges;
  return { ...a, months: x.months, sofar: s.rows.map((r) => (sum += r.interest)) };
}

export function compareOffers(amount: number, quotes: OfferIn[]): Compared | undefined {
  const offers = quotes.map((q) => offerOf(amount, q));
  if (offers.length < 2 || !offers.every((o) => o !== undefined)) return undefined;
  const all = offers as Offer[], costs = all.map((o) => o.cost), byCost = least(costs), byApr = least(all.map((o) => Math.round(o.aprPct * 100))), win = byCost[0]!;
  const next = costs.reduce((at, c, i) => (i !== win && (at < 0 || c < costs[at]!) ? i : at), -1);
  let evenAt = 1;
  for (let k = Math.max(...all.map((o) => o.months)); k >= 1; k--) if (all.some((o) => costAt(o, k) < costAt(all[win]!, k))) { evenAt = k + 1; break; }
  return { offers: all, byApr, byCost, best: byCost.filter((i) => byApr.includes(i)), next, saved: costs[next]! - costs[win]!, evenAt, before: evenAt > 1 ? least(all.map((o) => costAt(o, evenAt - 1)))[0]! : win };
}
