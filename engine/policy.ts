/**
 * What a life insurance policy that also pays money back really returns, and what the same premiums would do as a term
 * plan plus an investment. For endowment, money-back and guaranteed-income plans, and for a market-linked plan's own
 * illustration: any policy that takes premiums for some years and pays an income, a lump sum or both.
 *
 * No law and no rate set by anyone is in here: every figure is the reader's own (the premium, what the policy pays, a term
 * plan's quote, a return to compare with), so nothing needs a dated data file. Tax is left out on both sides and the page
 * says so: the return to compare with is asked after tax.
 *
 * Timing, the same for both routes so the two can be set side by side:
 *   a premium is paid at the start of each policy year (years 1 to `payYears`);
 *   an income is paid at the end of each policy year from `incomeFrom` to `term`;
 *   the lump sum is paid at the end of year `term`.
 *
 * The policy's return is the one yearly rate at which its premiums, each grown to the end, come to exactly what it pays
 * (the internal rate of return). Pure, no DOM.
 */

export interface PolicyIn {
  /** Paid at the start of each year, for `payYears` years. */
  premium: number; payYears: number;
  /** The policy year at whose end the lump sum is paid and the policy ends. */
  term: number;
  /** The lump sum at the end; nothing for a plan that pays only an income. */
  maturity: number;
  /** Paid at the end of every policy year from `incomeFrom` to `term`; nothing for a plan that pays only a lump sum. */
  income: number; incomeFrom: number;
  /** A term plan for the same cover and years, a year, paid at the start of every year to `term`. */
  termPremium: number;
  /** What the money could earn elsewhere, a year, after tax, in percent. */
  elsewherePct: number;
}

/** One yearly rate at which a run of yearly amounts nets to nothing: `flows[t]` is the money at time t in years, paid
 * out below nothing and received above it. Found by halving, which cannot miss where the money goes out before it comes
 * back (one change of sign, so one rate). Undefined when nothing comes back, or when no rate above −99.99% does it. */
export function irr(flows: number[]): number | undefined {
  if (!flows.some((f) => f > 0) || !flows.some((f) => f < 0)) return undefined;
  const npv = (r: number) => flows.reduce((sum, f, t) => sum + f / Math.pow(1 + r, t), 0);
  let lo = -0.9999, hi = 100;
  if (!(npv(lo) > 0) || !(npv(hi) < 0)) return undefined;
  for (let k = 0; k < 200 && hi - lo > 1e-15; k++) { const mid = (lo + hi) / 2; if (npv(mid) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

export interface PolicyRow { year: number; paidIn: number; growth: number; takenOut: number; balance: number }
export interface PolicyOut {
  /** Every premium, and everything the policy pays: the income in all, and the lump sum. */
  paid: number; incomeYears: number; incomeTotal: number; received: number; gain: number;
  /** The policy's return a year, in percent; undefined when it pays nothing back. */
  yieldPct: number | undefined;
  /** At the policy's own return: what the premiums grow to by the end, and what the income paid on the way would have
   * grown to. The first less the second is the lump sum, which is what the return means. */
  grown: { premiums: number; income: number };
  /** The other route: the term plan bought, the rest of each premium invested, the same income drawn in the same years. */
  other: {
    investYearly: number; termTotal: number;
    /** What the investment holds at the end, after paying the term plan and the same income; set against the lump sum. */
    ends: number; ahead: number;
    /** The return, after tax, at which this route ends level with the policy: the policy's return once its cover is paid for. */
    matchPct: number | undefined;
    /** The first year the investment cannot pay what is asked of it, if any. */
    shortIn: number | undefined;
    rows: PolicyRow[];
  };
}

const rupee = (x: number) => Math.round(x + Math.sign(x) * 1e-9);

/** The policy's money year by year: `out[t]` leaves the reader at time t, `back[t]` comes to them. */
function flowsOf(x: PolicyIn): { out: number[]; back: number[] } {
  const out = Array.from({ length: x.term + 1 }, (_, t) => (t < x.payYears ? x.premium : 0));
  const back = Array.from({ length: x.term + 1 }, (_, t) => (t >= 1 && t >= x.incomeFrom ? x.income : 0) + (t === x.term ? x.maturity : 0));
  return { out, back };
}

/** The other route at one return: the pot year by year. In a paying year the premium less the term plan goes in; after
 * that the term plan is paid from the pot. The pot grows for the year, then pays the income the policy would have paid. */
function walk(x: PolicyIn, pct: number): { rows: PolicyRow[]; ends: number; shortIn: number | undefined } {
  const rows: PolicyRow[] = [];
  let pot = 0, inAll = 0, outAll = 0, before = 0, shortIn: number | undefined;
  for (let y = 1; y <= x.term; y++) {
    const paying = y <= x.payYears, put = paying ? x.premium - x.termPremium : 0, cover = paying ? 0 : x.termPremium;
    const income = y >= x.incomeFrom ? x.income : 0;
    pot = (pot + put - cover) * (1 + pct / 100) - income;
    if (shortIn === undefined && pot < -0.5) shortIn = y;
    // A ledger that adds up as printed: money in and out are running totals to the rupee less last year's, the balance is
    // the pot to the rupee, and growth is what makes the row balance.
    const paidIn = rupee(inAll + put) - rupee(inAll), takenOut = rupee(outAll + cover + income) - rupee(outAll), balance = rupee(pot);
    inAll += put; outAll += cover + income;
    rows.push({ year: y, paidIn, takenOut, growth: balance - before - paidIn + takenOut, balance });
    before = balance;
  }
  return { rows, ends: rupee(pot), shortIn };
}

export function policyReturn(x: PolicyIn): PolicyOut {
  const { out, back } = flowsOf(x);
  const paid = rupee(x.premium * x.payYears), incomeYears = Math.max(0, x.term - Math.max(1, x.incomeFrom) + 1);
  const incomeTotal = rupee(x.income * incomeYears), received = incomeTotal + rupee(x.maturity);
  const r = irr(out.map((o, t) => back[t]! - o));
  const grownAt = (list: number[], rate: number) => list.reduce((sum, f, t) => sum + f * Math.pow(1 + rate, x.term - t), 0);
  const w = walk(x, x.elsewherePct);
  // The same money with the term plan taken out of it: what is left of each premium goes in, and once the premiums stop
  // the term plan's cost is one more thing the policy saves its holder each year.
  const match = irr(out.map((o, t) => back[t]! - o + (t < x.term ? x.termPremium : 0)));
  return {
    paid, incomeYears, incomeTotal, received, gain: received - paid,
    yieldPct: r === undefined ? undefined : r * 100,
    grown: r === undefined ? { premiums: 0, income: 0 } : { premiums: grownAt(out, r), income: grownAt(back.map((b, t) => (t === x.term ? b - x.maturity : b)), r) },
    other: { investYearly: x.premium - x.termPremium, termTotal: rupee(x.termPremium * x.term), ends: w.ends, ahead: w.ends - rupee(x.maturity),
      matchPct: match === undefined ? undefined : match * 100, shortIn: w.shortIn, rows: w.rows },
  };
}

/** The other route's end at a return other than the reader's, for a table of returns. */
export const otherRouteEnds = (x: PolicyIn, pct: number) => walk(x, pct).ends;
