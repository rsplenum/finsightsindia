/**
 * A loan against gold: what the gold is worth, the most RBI lets a lender lend on it, and what the loan costs.
 *
 * The limit is a share of the gold's value that falls as the loan grows (85%, 80%, 75%; engine/data/gold-loan.json). Read plainly, a
 * little more gold could then bring a smaller loan: ₹2.94 lakh of gold at 85% is ₹2.5 lakh, but ₹3 lakh at 80% is ₹2.4 lakh. The limit
 * is on the loan, not on the gold, so a borrower may always stop at a band's top: the loan is held at ₹2.5 lakh until 80% passes it, and at
 * ₹5 lakh until 75% does. More gold never brings a smaller loan.
 *
 * Repaid in one sum at the end (a bullet loan), the limit is on what is payable then, principal and interest: so the principal paid out is
 * that limit ÷ (1 + rate × time), and the loan runs for 12 months at most. Loans are to the rupee below. Pure, no screen code.
 */
import { assessment, bullet, ltv, price, weight } from './data/gold-loan.json';
import { emiLoan } from './loans';

export const GOLD = { assessment, bullet, ltv, price, weight };
export const BANDS = GOLD.ltv.bands as { upTo?: number; pct: number }[];

/** The most that may be owed against gold worth `value`, not rounded; the band it falls in; and the band's top when it is held there. */
export function goldCeiling(value: number, bands = BANDS): { owed: number; pct: number; held?: number } {
  let owed = 0, pct = bands[0]!.pct, held: number | undefined, from = 0;
  for (const b of bands) {
    const share = (value * b.pct) / 100, top = b.upTo ?? Infinity, x = Math.min(share, top);
    if (x > from && x > owed) { owed = x; pct = b.pct; held = share > top ? top : undefined; }
    from = top;
  }
  return { owed, pct, ...(held !== undefined ? { held } : {}) };
}

/** EMIs; interest each month and the principal at the end; or everything at the end. */
export type GoldRepay = 'emi' | 'interest' | 'bullet';
export interface GoldIn {
  grams: number; karat: number; /** 24K gold, rupees a gram. */ pricePerGram: number;
  ratePct: number; months: number; repay: GoldRepay; coins?: boolean;
  /** A lender's own limit, as a share of the value; RBI's still holds over it. None: RBI's alone. */
  ownLtvPct?: number;
  /** A lender's own limits by loan size, where it has several; used when `ownLtvPct` is not given. */
  ownBands?: { upTo?: number; pct: number }[];
  feePct?: number;
}
export interface GoldLoan {
  /** The gold counted (held at what one borrower may pledge), and that cap when the weight passes it. */
  counted: number; weightCap?: number;
  value: number;
  /** RBI's limit in rupees owed, its band's share, the band's top where it is held there; and the limit used, with a lender's own if lower. */
  ceiling: { owed: number; pct: number; held?: number }; limit: number; byLender: boolean;
  /** The share that sets the limit, the lender's or RBI's, and the top of the band where the loan is held there. */
  sharePct: number; held?: number;
  /** Paid out to the borrower, to the rupee below; for each gram brought; and as a share of the value. */
  loan: number; perGram: number; ltvPct: number;
  /** The months the loan runs, and whether a bullet loan was cut to its longest. */
  months: number; cut: boolean;
  /** Paid each month (the EMI, or a month's interest; nil for a bullet), paid at the end on top of that month's payment, all interest, all paid. */
  monthly: number; atEnd: number; interest: number; paid: number;
  fee: number;
  /** The lender must assess repayment capacity in detail: what is owed at its most passes ₹2.5 lakh. */
  assessed: boolean;
}
export const goldValue = (grams: number, karat: number, pricePerGram: number) => Math.floor((grams * karat * pricePerGram) / 24 + 1e-6);
/** A bullet loan's interest is simple: the rate for the months. */
const growth = (ratePct: number, months: number) => 1 + (ratePct * months) / 1200;

/** What a loan of `loan` costs under one way of repaying. */
export function goldCost(loan: number, ratePct: number, months: number, repay: GoldRepay): { monthly: number; atEnd: number; interest: number } | undefined {
  if (repay === 'bullet') { const interest = Math.round(loan * (growth(ratePct, months) - 1)); return { monthly: 0, atEnd: loan + interest, interest }; }
  if (repay === 'interest') { const each = Math.round((loan * ratePct) / 1200); return { monthly: each, atEnd: loan, interest: each * months }; }
  const s = emiLoan({ amount: loan, ratePct, months });
  return s && { monthly: s.first, atEnd: 0, interest: s.interest };
}

export function goldLoan(x: GoldIn): GoldLoan | undefined {
  if (![x.grams, x.karat, x.pricePerGram, x.ratePct, x.months].every(Number.isFinite) || !(x.grams > 0) || !(x.karat > 0 && x.karat <= 24) || !(x.pricePerGram > 0) || x.ratePct < 0 || !(x.months >= 1)) return undefined;
  const cap = x.coins ? GOLD.weight.coins : GOLD.weight.ornaments, counted = Math.min(x.grams, cap);
  const cut = x.repay === 'bullet' && x.months > GOLD.bullet.months, months = cut ? GOLD.bullet.months : x.months;
  const value = goldValue(counted, x.karat, x.pricePerGram), ceiling = goldCeiling(value);
  const lender = x.ownLtvPct ? { owed: (value * x.ownLtvPct) / 100, pct: x.ownLtvPct, held: undefined } : x.ownBands ? { held: undefined, ...goldCeiling(value, x.ownBands) } : undefined, own = lender?.owed ?? Infinity;
  const set = own < ceiling.owed ? lender! : ceiling;
  const limit = Math.min(ceiling.owed, own);
  const loan = Math.floor((x.repay === 'bullet' ? limit / growth(x.ratePct, months) : limit) + 1e-6);
  const cost = loan > 0 ? goldCost(loan, x.ratePct, months, x.repay) : undefined;
  if (!cost) return undefined;
  const most = x.repay === 'bullet' ? loan + cost.interest : loan;
  return {
    counted, ...(x.grams > cap ? { weightCap: cap } : {}), value, ceiling, limit, byLender: own < ceiling.owed, sharePct: set.pct, ...(set.held !== undefined ? { held: set.held } : {}),
    loan, perGram: loan / x.grams, ltvPct: (most / value) * 100, months, cut, ...cost, paid: loan + cost.interest,
    fee: Math.round((loan * (x.feePct ?? 0)) / 100), assessed: most > GOLD.assessment.above,
  };
}
