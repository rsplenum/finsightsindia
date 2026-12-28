/**
 * The repayment schedule, every kind of repayment (REPAY1, D-BIZ-32): one engine for the schedule page, and the base the
 * other tools' loans grow onto (engine/loan.ts gives the same rows for the kinds it knows: tests/schedule.test.ts).
 * Month by month from the month the loan is drawn: the balance at the month's start, the month's interest, what is paid,
 * the principal repaid, and the balance at its end; then totalled by year. Pure, no DOM. Conventions:
 * engine/data/schedule.json. Every schedule is worked again a second way (engine/schedule-check.ts).
 *
 * The kinds (Rahul, 26-11-2026, his list as examples, rule 16):
 * - `emi`: the same instalment, interest and principal together, every time.
 * - `equal-principal`: the same principal every time, interest on the balance on top (the instalment falls).
 * - `step`: an instalment that rises (progressive) or falls by a step at each new year of repayment.
 * - `tiered`: up to four tiers, each a number of instalments at its own instalment; the last tier's is worked out.
 * - `staggered`: each year of repayment repays its own share of the loan, in equal principal within the year.
 * - `balloon`: level instalments, with a large last payment (the balloon) on top of the last.
 * - `bullet`: interest only, the whole loan repaid in one payment at the end.
 * - `negotiated`: the principal of each instalment as agreed, in runs; the last run repays what is left.
 * And for every kind: a holiday with its interest paid or added, instalments every 1, 3, 6 or 12 months, interest paid
 * monthly while principal falls less often (principal kinds), part-prepayments and rate changes from an instalment.
 */
import DATA from './data/schedule.json';
import { fyAfter, monthNameAfter } from './calendar';
import { leastWhole } from './util';

export type Kind = 'emi' | 'equal-principal' | 'step' | 'tiered' | 'staggered' | 'balloon' | 'bullet' | 'negotiated';
export const KINDS: Kind[] = ['emi', 'equal-principal', 'step', 'tiered', 'staggered', 'balloon', 'bullet', 'negotiated'];
/** Months between instalments. */
export type Every = 1 | 3 | 6 | 12;
export const EVERY: Every[] = [1, 3, 6, 12];
/** Kinds whose instalment is set and the principal is what is left after interest; the others set the principal. */
export const LEVEL_KINDS: Kind[] = ['emi', 'step', 'tiered', 'balloon'];
export const isLevel = (k: Kind) => LEVEL_KINDS.includes(k);
export const TIERS_MOST = DATA.tiersMost;

/**
 * A tier: this many instalments; its instalment (EMI) when it is set, none when it is worked out; and `surplus`, the most
 * an instalment the borrower can give to the EMI in that tier (UX-19.2, Rahul, 06-12-2026), which the worked tiers share
 * in proportion and every tier is checked against.
 */
export interface Tier { count: number; instalment?: number; surplus?: number }
/**
 * Which tiers' EMIs are set (UX-19.2): `every` tier but the last, the last worked out to repay the loan (as before, the
 * default for callers that do not say); the `first` only, or the `last` only, each other tier's EMI then worked out as one
 * share of its own surplus (EMI = k × surplus, one k for all the worked tiers), k such that the loan ends at nothing.
 */
export type TierSet = 'every' | 'first' | 'last' | 'own';
export const TIER_SETS: TierSet[] = ['every', 'first', 'last', 'own'];
/**
 * Whether tier `t` of `n` has its EMI set (typed), under `set`. `own` (UX-20.13, Rahul, 06-12-2026: "set any tier
 * manually ... even after you have worked it out"): each tier with an EMI given is set, each without is worked out.
 */
export const tierTyped = (set: TierSet | undefined, t: number, n: number, tier?: Tier) =>
  set === 'own' ? tier?.instalment !== undefined : (set ?? 'every') === 'every' ? t < n - 1 : set === 'first' ? t === 0 : t === n - 1;
/**
 * What a worked tier's EMI is in proportion to: its surplus when two or more tiers are worked out under `first`, `last` or
 * `own`; else 1 (the last tier alone under `every`, or one tier alone worked out under `own`).
 */
export function tierBasis(p: Plan, t: number): number {
  const tiers = p.tiers as Tier[], set = p.tierSet ?? 'every';
  if (set === 'every') return 1;
  if (set === 'own' && tiers.filter((x, i) => !tierTyped(set, i, tiers.length, x)).length < 2) return 1;
  return tiers[t].surplus as number;
}
/** A run of a negotiated repayment: this many instalments, each repaying this principal; the last run has none. */
export interface Run { count: number; principal?: number }
/** A part-prepayment, paid with instalment `at`: then the instalment is kept and the loan ends sooner, or the end kept. */
export interface Prepay { at: number; amount: number; then: 'sooner' | 'smaller' }
/** A new yearly rate from instalment `at`: it applies to that instalment's period and after. */
export interface RateChange { at: number; ratePct: number }
/** A later draw of a loan drawn in stages: month `k` of the loan (from 1, the month first drawn) and its share in %. */
export interface Draw { k: number; pct: number }

export interface Plan {
  amount?: number;
  ratePct?: number;
  /** The whole tenure in months, the holiday inside it. */
  tenureMonths?: number;
  holidayMonths?: number;
  /** The holiday's interest: paid as it falls, added to the loan at each month's end, or `lump`, charged on the amount
   * drawn each month, never added to it, and paid in one sum at the holiday's end (DSCR8c, A8, D-12 point 42). */
  holidayInterest?: 'paid' | 'added' | 'lump';
  /** Draws in stages (DSCR8c, A8, D-12 point 29): each later draw, by the month of the loan it falls in (from 2, at most the
   * holiday's last) and its share of the loan in %; the first draw, in month 1, is the rest. Absent: drawn whole in month 1. */
  draws?: Draw[];
  every?: Every;
  kind?: Kind;
  /** The month the loan is drawn, 'YYYY-MM': with it, months are named and totalled by financial year; without, by
   * the loan's own years (months 1 to 12, 13 to 24, …). */
  start?: string;
  /** Principal kinds with instalments less often than monthly: interest is paid every month as it falls. */
  interestMonthly?: boolean;
  /** `step`: the yearly rise in %, negative for a fall. */
  stepPct?: number;
  tiers?: Tier[];
  /** `tiered`: which tiers' EMIs are set; absent, every tier's but the last. */
  tierSet?: TierSet;
  /** `staggered`: each repayment year's share of the loan, in %, adding to 100. */
  shares?: number[];
  /** `balloon`: the amount paid on top of the last instalment. */
  balloon?: number;
  /** A level kind's lump paid on top of the tenure's last instalment (a bullet at the loan's end, ELIG7): the level is
   * worked with it, as a balloon's is. */
  endLump?: number;
  /** The lump sums are planned from the first instalment (ELIG12, the eligibility's bullets): a level kind's level is worked
   * with the prepayments still to come (those that keep the end), so the instalment is the same before a lump sum and after
   * it; absent, a prepayment is a surprise, the instalment worked again only once it is paid (the schedule page's way). */
  planned?: boolean;
  /** The most tiers a tiered plan may have, when a caller splits a tier (a bullet inside one, ELIG7); else `tiersMost`. */
  tiersMost?: number;
  runs?: Run[];
  prepay?: Prepay[];
  rates?: RateChange[];
  /** Figures unrounded, to the paisa (the DSCR's and the project report's way); else rounded as a lender does. */
  exact?: boolean;
}

/** A fact the schedule waits for, or a fact that cannot stand as typed. */
export type Need =
  | 'amount' | 'rate' | 'tenure' | 'holiday' | 'holidayInterest' | 'every' | 'kind' | 'fit'
  | 'step' | 'tiers' | 'tierSet' | 'tierCount' | 'tierAmount' | 'tierSurplus' | 'tierOver' | 'tierFree' | 'shares' | 'sharesSum' | 'balloon' | 'runs' | 'runCount' | 'runPrincipal' | 'runsOver'
  | 'prepay' | 'rates' | 'draws' | 'endLump';

export interface Row {
  /** Month of the loan, from 1 (the month drawn). */
  k: number;
  /** 'YYYY-MM' when the start is given. */
  month?: string;
  /** The financial year ('2026-27') or the loan's year ('Year 1'). */
  year: string;
  opening: number; interest: number; principal: number;
  /** All paid this month: interest paid and principal, without a prepayment. */
  paid: number;
  closing: number;
  ratePct: number;
  instalment?: number;
  /** Interest added to the loan in place of being paid (a holiday month, when added). */
  added?: number;
  /** A later draw of a loan drawn in stages, joining the balance as this month starts (in `opening`). */
  drawn?: number;
  prepaid?: number;
}
export interface Year { year: string; interest: number; principal: number; paid: number; closing: number; instalments: number; added?: number; prepaid?: number }
/** One run of equal instalments in the schedule, for the read-back ("36 of ₹33,214, then 1 of ₹33,190"). */
export interface Stretch { from: number; to: number; amount: number }

export interface Schedule {
  rows: Row[]; years: Year[];
  /** Instalments paid (fewer than planned when a prepayment ends the loan sooner). */
  count: number; planned: number;
  /** The balance when the holiday ends: what the instalments repay. */
  base: number;
  interest: number; added: number; paid: number; prepaid: number;
  first: number; last: number; largest: number;
  /** The instalments in runs of the same amount. */
  stretches: Stretch[];
  /** Months whose instalment pays less than the month's interest, so the balance grows (a low first tier or step). */
  grows: number[];
  byFy: boolean;
  /** A tiered loan's tiers as worked (UX-19.2): each one's EMI, set or worked out, against its surplus. */
  tiers?: TierLine[];
  /** When a worked tier's EMI is above its surplus: what the surplus cannot repay (UX-19.2). */
  shortfall?: Shortfall;
}

/** A tier of a tiered loan as worked out. */
export interface TierLine {
  /** From 1. */
  tier: number;
  /** Its instalments, from the loan's instalment `from` to `to`; `count` of them (none paid when the loan ended before it). */
  from: number; to: number; count: number;
  /** Its EMI: the instalment due at its first, typed or worked out (a rate change may move it later; the loan's last
   * instalment takes what is left, so it may differ by a few rupees). */
  instalment: number;
  /** Typed by the borrower; else worked out. */
  set: boolean;
  surplus?: number;
  /** The share of its surplus its EMI takes (a worked tier's k when the EMIs follow the surplus). */
  share?: number;
  /** How far its largest instalment due is above its surplus (the loan's settling last instalment aside), when it is. */
  over?: number;
}
/**
 * What the surplus cannot repay, when a worked tier's EMI comes out above its surplus: `left`, the balance still owed after
 * the last instalment if every worked tier paid its whole surplus (the set tiers their set EMI); `largest`, the largest loan
 * those payments repay at this rate and tenure (none worked with a lump at the end). Worked only when no prepayment or
 * rate change moves the loan midway.
 */
export interface Shortfall { left: number; largest?: number }
export type Result = { needs: Need[] } | Schedule;
export const isSchedule = (r: Result): r is Schedule => !('needs' in r);

const ok = (n: number | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
const whole = (n: number | undefined): n is number => ok(n) && Number.isInteger(n);

/** The furthest the schedule works: a rate a year, and a term in months with the holiday. Each tool's own list of what
 * it needs asks within these first, so terms past them are asked again, never worked into an error (SIM0's walk). */
export const MOST = { ratePct: 60, tenureMonths: 600 } as const;

/** The facts missing or wrong, in the order the page asks them; none when the schedule can be worked. */
export function needsOf(p: Plan): Need[] {
  const out: Need[] = [];
  if (!ok(p.amount) || p.amount <= 0) out.push('amount');
  if (!ok(p.ratePct) || p.ratePct < 0 || p.ratePct > MOST.ratePct) out.push('rate');
  if (!whole(p.tenureMonths) || p.tenureMonths < 1 || p.tenureMonths > MOST.tenureMonths) out.push('tenure');
  if (!whole(p.holidayMonths) || p.holidayMonths < 0) out.push('holiday');
  if ((p.holidayMonths ?? 0) > 0 && !p.holidayInterest) out.push('holidayInterest');
  if (!p.every || !EVERY.includes(p.every)) out.push('every');
  if (!p.kind || !KINDS.includes(p.kind)) out.push('kind');
  if (out.length) return out;
  const d = p.draws ?? [], H0 = p.holidayMonths as number;
  if (d.length && (d.some((x) => !whole(x.k) || x.k < 2 || x.k > H0 || !ok(x.pct) || x.pct <= 0) || d.reduce((a, x) => a + x.pct, 0) >= 100)) out.push('draws');
  if (out.length) return out;
  const n = count(p);
  if (!(n >= 1) || !Number.isInteger(n)) return ['fit'];
  const base = p.amount as number;
  if (p.kind === 'step' && (!ok(p.stepPct) || p.stepPct <= -100 || p.stepPct > 100)) out.push('step');
  if (p.kind === 'tiered') {
    const t = p.tiers ?? [], set = p.tierSet ?? 'every';
    const known = TIER_SETS.includes(set);
    if (!known) out.push('tierSet');
    if (t.length < 2 || t.length > Math.max(TIERS_MOST, p.tiersMost ?? 0)) out.push('tiers');
    else if (t.some((x) => !whole(x.count) || x.count < 1) || t.reduce((a, x) => a + x.count, 0) !== n) out.push('tierCount');
    else if (known) {
      if (t.some((x, i) => tierTyped(set, i, t.length, x) && (!ok(x.instalment) || (x.instalment as number) <= 0))) out.push('tierAmount');
      // Own: one tier at least is left to be worked out, or nothing makes the loan end at nil.
      const free = t.filter((x, i) => !tierTyped(set, i, t.length, x)).length;
      if (set === 'own' && free === 0) out.push('tierFree');
      // The surplus: needed for every worked tier when the EMIs follow it (two or more worked under first, last or own),
      // else only checked; one typed is never nil or less (rule 14: a missing surplus is asked, never taken as nil).
      const follows = set === 'first' || set === 'last' || (set === 'own' && free > 1);
      if (t.some((x, i) => (x.surplus !== undefined && (!ok(x.surplus) || x.surplus <= 0)) || (follows && !tierTyped(set, i, t.length, x) && x.surplus === undefined))) out.push('tierSurplus');
    }
  }
  if (p.kind === 'staggered') {
    const s = p.shares ?? [];
    if (s.length !== repaymentYears(p) || s.some((x) => !ok(x) || x < 0)) out.push('shares');
    else if (Math.abs(s.reduce((a, x) => a + x, 0) - 100) > 0.001) out.push('sharesSum');
  }
  if (p.kind === 'balloon' && (!ok(p.balloon) || p.balloon <= 0 || p.balloon >= base)) out.push('balloon');
  if (p.endLump !== undefined && (!ok(p.endLump) || p.endLump < 0 || p.endLump >= base || !(isLevel(p.kind as Kind) || p.kind === 'equal-principal'))) out.push('endLump');
  if (p.kind === 'negotiated') {
    const r = p.runs ?? [];
    if (r.length < 1) out.push('runs');
    else if (r.some((x) => !whole(x.count) || x.count < 1) || r.reduce((a, x) => a + x.count, 0) !== n) out.push('runCount');
    else if (r.slice(0, -1).some((x) => !ok(x.principal) || (x.principal as number) < 0)) out.push('runPrincipal');
  }
  if ((p.prepay ?? []).some((x) => !whole(x.at) || x.at < 1 || x.at >= n || !ok(x.amount) || x.amount <= 0)) out.push('prepay');
  if ((p.rates ?? []).some((x) => !whole(x.at) || x.at < 1 || x.at > n || !ok(x.ratePct) || x.ratePct < 0 || x.ratePct > 60)) out.push('rates');
  return out;
}

/** The lump paid on top of instalment `j`: a balloon's or a bullet's at the tenure's last (`n`), else none. */
export const lumpAt = (p: Plan, j: number, n: number) =>
  j === n ? (p.kind === 'balloon' ? (p.balloon as number) : 0) + (p.endLump ?? 0) : 0;

/** Instalments in the tenure: the months after the holiday, in periods of `every` months (not whole: the tenure does not fit). */
export const count = (p: Pick<Plan, 'tenureMonths' | 'holidayMonths' | 'every'>) =>
  ((p.tenureMonths as number) - (p.holidayMonths as number)) / (p.every as number);

/** Years of repayment, the last perhaps part of one: a staggered loan's shares, one a year. */
export const repaymentYears = (p: Pick<Plan, 'tenureMonths' | 'holidayMonths' | 'every'>) => Math.ceil((count(p) * (p.every as number)) / 12);

/** Instalments in a year of repayment. */
const perYear = (every: Every) => 12 / every;

/** The rate in force for instalment `j`'s period (and for the holiday, the rate typed). */
export function rateAt(p: Plan, j: number): number {
  let r = p.ratePct as number;
  for (const c of [...(p.rates ?? [])].sort((a, b) => a.at - b.at)) if (c.at <= j) r = c.ratePct;
  return r;
}

/** A level kind's instalment `j` as a multiple of the level (step: the step reached by its repayment year), or a fixed
 * amount (a tier's typed instalment). */
export function shapeOf(p: Plan, j: number): { fixed?: number; weight: number } {
  if (p.kind === 'step') return { weight: Math.pow(1 + (p.stepPct as number) / 100, Math.floor((j - 1) / perYear(p.every as Every))) };
  if (p.kind === 'tiered') {
    const t = tierOf(p, j), tiers = p.tiers as Tier[];
    return tierTyped(p.tierSet, t, tiers.length, tiers[t]) ? { fixed: tiers[t].instalment as number, weight: 0 } : { weight: tierWeight(p, t) };
  }
  return { weight: 1 };
}

/** The tier (from 0) instalment `j` falls in. */
export function tierOf(p: Plan, j: number): number {
  const tiers = p.tiers as Tier[];
  let upTo = 0;
  for (let t = 0; t < tiers.length; t++) { upTo += tiers[t].count; if (j <= upTo) return t; }
  return tiers.length - 1;
}

/**
 * A worked tier's weight: 1 when only the last tier is worked; else its surplus over the first worked tier's, so the level
 * is the first worked tier's EMI (rounded up to the rupee, as every level is) and each other worked tier's EMI is that
 * times its weight, rounded up again: each worked tier the same share of its own surplus.
 */
export function tierWeight(p: Plan, t: number): number {
  const tiers = p.tiers as Tier[], set = p.tierSet ?? 'every';
  const ref = tiers.findIndex((x, i) => !tierTyped(set, i, tiers.length, x));
  return tierBasis(p, t) / tierBasis(p, ref);
}

/**
 * A level kind's level from instalment `j0` on: the amount that, with the fixed instalments and the balloon, repays
 * `balance` by instalment `n` at `q` a period. Present values summed instalment by instalment (the check has closed forms).
 */
export function levelFrom(p: Plan, balance: number, j0: number, n: number, q: number): number {
  // The discount factors and their sums carried with the digits they round away (PROVE2): divided by 1 + q again each
  // month and added plainly, they put about 1 part in 10^14 into the level, and the loan's last instalment takes that
  // times (1 + q)^n ÷ q, 42,000 times at 36% over 360 months (a year ₹2.78 off on ₹3,500 crore, now ₹0.04). 1 + q itself rounds, so the factor
  // is grown as g + g × q, never raised from a rounded 1 + q.
  const fixed = sumOf(), weights = sumOf();
  let gh = 1, gl = 0, v = 1;
  for (let j = j0; j <= n; j++) {
    const t = gh * q, tl = productLoss(gh, q, t) + gl * q, h = gh + t;
    gl += sumLoss(gh, t, h) + tl; gh = h + gl; gl -= gh - h;
    // 1 ÷ (gh + gl), to the last digit: the plain quotient less its own remainder.
    const vh = 1 / gh, pr = gh * vh;
    v = vh - vh * (pr - 1 + productLoss(gh, vh, pr) + gl * vh);
    const s = shapeOf(p, j);
    if (s.fixed !== undefined) fixed.add(s.fixed * v); else weights.add(s.weight * v);
    // Planned lump sums (ELIG12) still to come, each with its instalment, before the end: repaid by them, not the level.
    if (p.planned) for (const x of p.prepay ?? []) if (x.at === j && x.then === 'smaller' && j < n) fixed.add(x.amount * v);
  }
  // The balloon falls with the tenure's last instalment only: a level worked to a nearer end (a prepayment kept the
  // instalment) has none in it.
  const balloon = lumpAt(p, n, count(p)) * v, w = weights.value();
  return w > 0 ? (balance - fixed.value() - balloon) / w : 0;
}

/** What a + b = s lost to rounding, exactly (Knuth's two-sum): a + b is s plus this. */
const sumLoss = (a: number, b: number, s: number) => { const bb = s - a; return a - (s - bb) + (b - bb); };
/** What a × b = p lost to rounding, exactly (Dekker's product on Veltkamp's halves). */
function productLoss(a: number, b: number, p: number): number {
  const half = (x: number) => { const c = 134217729 * x, h = c - (c - x); return [h, x - h]; };
  const [ah, al] = half(a), [bh, bl] = half(b);
  return ah * bh - p + ah * bl + al * bh + al * bl;
}

/** A sum that keeps the digits each addition rounds away (Neumaier's), so a long sum is as exact as its last addition. */
function sumOf() {
  let s = 0, c = 0;
  return {
    add(x: number) { const t = s + x; c += Math.abs(s) >= Math.abs(x) ? s - t + x : x - t + s; s = t; },
    value: () => s + c,
  };
}

/** A principal kind's principal at instalment `j`, on the base `base` (the balance when the holiday ends). */
export function principalOf(p: Plan, base: number, j: number, n: number): number {
  // A lump at the end (ELIG12, a bullet with the last instalment) is not shared: the last instalment repays it on top.
  if (p.kind === 'equal-principal') return (base - (p.endLump ?? 0)) / n;
  if (p.kind === 'bullet') return j === n ? base : 0;
  if (p.kind === 'staggered') {
    const y = Math.floor((j - 1) / perYear(p.every as Every)), inYear = Math.min(perYear(p.every as Every), n - y * perYear(p.every as Every));
    return (base * (p.shares as number[])[y]) / 100 / inYear;
  }
  // negotiated: each run's principal, the last run what is left, in equal parts.
  const runs = p.runs as Run[];
  let upTo = 0, before = 0;
  for (let t = 0; t < runs.length; t++) {
    upTo += runs[t].count;
    if (t === runs.length - 1) return (base - before) / runs[t].count;
    if (j <= upTo) return runs[t].principal as number;
    before += runs[t].count * (runs[t].principal as number);
  }
  return 0;
}

const yearName = (p: Plan, k: number) => (p.start ? fyAfter(p.start, k - 1) : `Year ${Math.ceil(k / 12)}`);
const monthName = (p: Plan, k: number) => (p.start ? monthNameAfter(p.start, k - 1) : undefined);

/** The schedule, or the facts it waits for. */
export function repaymentSchedule(p: Plan): Result {
  return work(p, true);
}

/**
 * The schedule; `deep` also works a tiered loan's shortfall (two more kinds of run, never deep themselves); `pay`, each
 * tier's instalment fixed as given (the shortfall's run at full surplus), in place of the set and worked EMIs.
 */
function work(p: Plan, deep: boolean, pay?: number[]): Result {
  const needs = needsOf(p);
  if (needs.length) return { needs };
  // Rounding as the lender does (engine/data/schedule.json), or none.
  const roundI = p.exact ? (x: number) => x : (x: number) => Math.round(x);
  const roundUp = p.exact ? (x: number) => x : (x: number) => Math.ceil(x - 1e-9);
  const H = p.holidayMonths as number, every = p.every as Every, n = count(p);
  const level = isLevel(p.kind as Kind), monthly = !level && Boolean(p.interestMonthly) && every > 1;
  const rows: Row[] = [], grows: number[] = [];
  // Drawn in stages (A8): the first draw is the loan less the later ones; each later one joins the balance as its month starts.
  const draws = p.draws ?? [], drawnIn = (k: number) => draws.filter((x) => x.k === k).reduce((a, x) => a + ((p.amount as number) * x.pct) / 100, 0);
  let balance = (p.amount as number) - draws.reduce((a, x) => a + ((p.amount as number) * x.pct) / 100, 0);

  // The holiday: interest paid as it falls, added to the loan at each month's end, or charged on the amount drawn and owed
  // until the holiday's last month pays it all (`lump`): owed, never added to the balance that bears interest.
  let owed = 0;
  for (let k = 1; k <= H; k++) {
    const dk = drawnIn(k), drew = dk ? { drawn: dk } : {};
    balance += dk;
    const r = p.ratePct as number, i = roundI((balance * r) / 1200), opening = balance + owed;
    if (p.holidayInterest === 'added') {
      balance += i;
      rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: 0, closing: balance, ratePct: r, added: i, ...drew });
    } else if (p.holidayInterest === 'lump') {
      // Owed through the holiday; its last month pays the whole sum, as principal repaying the interest added (so tax
      // deducts it then, D-POL-29), and the balance is the amount drawn again.
      owed += i;
      const pays = k === H ? owed : 0;
      rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: pays, paid: pays, closing: balance + owed - pays, ratePct: r, added: i, ...drew });
      if (k === H) owed = 0;
    } else rows.push({ k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: i, closing: balance, ratePct: r, ...drew });
  }
  const base = balance;

  // The instalments, worked again from the balance whenever a rate change or a prepayment asks (to the same end).
  if (p.kind === 'negotiated' && (p.runs as Run[]).slice(0, -1).reduce((a, x) => a + x.count * (x.principal as number), 0) > base) return { needs: ['runsOver'] };
  // `end`: the instalment the loan is planned to end on, the tenure's last until a prepayment that keeps the instalment
  // brings it nearer; a later rate change works the instalment again to that end, never back to the tenure's (REPAY1 review).
  let lvl = 0, scale = 1, end = n;
  const solve = (j: number) => {
    if (level && !pay) lvl = roundUp(levelFrom(p, balance, j, end, (rateAt(p, j) * every) / 1200));
  };
  solve(1);
  // Set only the first or the last tier, and the set EMI alone repays the loan: nothing is left for the others to share.
  if (p.kind === 'tiered' && !pay && (p.tierSet ?? 'every') !== 'every' && !(lvl > 0)) return { needs: ['tierOver'] };
  /** A level kind's instalment due at `j`, before the last instalment settles. */
  const dueAt = (j: number) => {
    if (pay) return pay[tierOf(p, j)];
    const s = shapeOf(p, j);
    return s.fixed ?? roundUp(lvl * s.weight);
  };
  const dues: number[] = [];
  /** What the loan's last instalment had to take above its due: the balance its due left (none when the loan ends sooner). */
  let endGap = 0;
  /** The instalment by which the kept level repays `balance`, from instalment `j` at today's rate, worked exact. */
  const endFrom = (j: number) => {
    const q = (rateAt(p, j) * every) / 1200;
    let b = balance;
    for (let t = j; t <= n; t++) {
      const s = shapeOf(p, t);
      b = b * (1 + q) - (pay ? pay[tierOf(p, t)] : s.fixed ?? lvl * s.weight) - lumpAt(p, t, n);
      if (b <= 1e-6) return t;
    }
    return n;
  };
  // A principal kind's principal: equal principal up to the rupee (the stated convention); the others to the nearest rupee
  // of the balance planned, so a year's or a run's rounding is settled inside it, never carried to the loan's last instalment.
  let planned = base;
  const plannedPrincipal = (j: number) => {
    const x = principalOf(p, base, j, n) * scale;
    if (p.kind === 'equal-principal') return roundUp(x);
    planned -= x;
    return roundI(balance - planned);
  };
  let paidCount = 0;
  // Worked exact, the balance carries the digits each month's sums round away (`lo`, PROVE2): run forward, a rounding
  // left in the balance grows with it at the rate, so at 36% over 360 months it was 42,000 times larger at the end and
  // the last instalment took it (₹0.84 on ₹3,500 crore). The lender's rounding (not exact) is the schedule itself: none kept.
  let lo = 0;
  const keep = Boolean(p.exact);
  for (let j = 1; j <= n && balance > (p.exact ? 1e-7 : 0); j++) {
    const rate = rateAt(p, j);
    if (j > 1 && rate !== rateAt(p, j - 1) && level) solve(j);
    // `accrued` and the interest it leaves out (`short`): the period's interest is (balance + lo) × the month's rate.
    let accrued = 0, short = 0;
    for (let m = 1; m <= every; m++) {
      const k = H + (j - 1) * every + m, opening = balance;
      let i: number;
      if (keep) {
        const q = rate / 1200, hi = balance * q, low = productLoss(balance, q, hi) + lo * q;
        i = hi + low;
        short += low - (i - hi);
      } else i = roundI((balance * rate) / 1200);
      const row: Row = { k, month: monthName(p, k), year: yearName(p, k), opening, interest: i, principal: 0, paid: 0, closing: balance, ratePct: rate };
      if (monthly) row.paid = i; else { const a = accrued + i; if (keep) short += sumLoss(accrued, i, a); accrued = a; }
      if (m === every) {
        // The instalment: a level kind's amount pays the period's interest first; a principal kind's adds it.
        const last = j === end;
        let principal: number, over = 0;
        if (level) {
          const due = dueAt(j), lump = lumpAt(p, j, n);
          dues[j] = due;
          const t = due - accrued;
          principal = t + lump;
          // What the principal's own sums lost, less the interest `accrued` left out: the principal truly repaid is `over` more.
          if (keep) over = sumLoss(due, -accrued, t) + sumLoss(t, lump, principal) - short;
          if (last) endGap = balance + lo - principal;
        } else principal = plannedPrincipal(j);
        if (last || principal >= balance) { principal = balance + lo; lo = 0; over = 0; }
        if (principal < 0) grows.push(k);
        const left = balance - principal;
        if (keep) { lo += sumLoss(balance, -principal, left) - over; balance = left + lo; lo -= balance - left; } else balance = left;
        row.principal = principal;
        row.paid += principal + accrued;
        row.instalment = j;
        paidCount = j;
        const pre = (p.prepay ?? []).filter((x) => x.at === j);
        for (const x of pre) {
          const amt = Math.min(x.amount, balance), left = balance - amt;
          if (keep) { lo += sumLoss(balance, -amt, left); balance = left + lo; lo -= balance - left; } else balance = left;
          planned -= amt;
          row.prepaid = (row.prepaid ?? 0) + amt;
          if (x.then === 'sooner' && balance > 0 && level && j < n) end = endFrom(j + 1);
          if (x.then === 'smaller' && balance > 0) {
            if (level) solve(j + 1);
            else {
              // The principal still due, scaled down to the balance left.
              let due = 0;
              for (let t = j + 1; t <= n; t++) due += principalOf(p, base, t, n) * scale;
              // A lump at the end stays whole: only the shared principal is scaled down.
              const shared = balance - (p.kind === 'equal-principal' ? p.endLump ?? 0 : 0);
              if (due > 0) scale *= Math.max(0, shared) / due;
              planned = balance;
            }
          }
        }
      }
      row.closing = balance;
      rows.push(row);
    }
  }

  // By year: the financial year when the start is given, else the loan's own years.
  const years: Year[] = [];
  for (const r of rows) {
    let y = years[years.length - 1];
    if (!y || y.year !== r.year) years.push(y = { year: r.year, interest: 0, principal: 0, paid: 0, closing: 0, instalments: 0 });
    y.interest += r.interest; y.principal += r.principal; y.paid += r.paid; y.closing = r.closing;
    if (r.instalment) y.instalments++;
    if (r.added) y.added = (y.added ?? 0) + r.added;
    if (r.prepaid) y.prepaid = (y.prepaid ?? 0) + r.prepaid;
  }
  const inst = rows.filter((r) => r.instalment), amounts = inst.map((r) => r.paid);
  const stretches: Stretch[] = [];
  for (const r of inst) {
    const s = stretches[stretches.length - 1];
    if (s && Math.abs(s.amount - r.paid) < (p.exact ? 0.005 : 0.5)) s.to = r.instalment as number;
    else stretches.push({ from: r.instalment as number, to: r.instalment as number, amount: r.paid });
  }
  const sum = (f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0);
  const tiers = p.kind === 'tiered' && !pay ? tierLines(p, dues, paidCount, lvl, roundUp) : undefined;
  const out: Schedule = {
    rows, years, count: paidCount, planned: n, base,
    interest: sum((r) => r.interest), added: sum((r) => r.added ?? 0), paid: sum((r) => r.paid), prepaid: sum((r) => r.prepaid ?? 0),
    first: amounts[0] ?? 0, last: amounts[amounts.length - 1] ?? 0, largest: Math.max(0, ...amounts),
    stretches, grows, byFy: Boolean(p.start), ...(tiers ? { tiers } : {}),
  };
  if (pay) (out as Schedule & { endGap?: number }).endGap = endGap;
  // Worked only when nothing moves the loan midway, so its closed forms can work it again (engine/schedule-check.ts).
  const plain = !(p.prepay ?? []).length && !(p.rates ?? []).length && paidCount === n;
  if (deep && plain && tiers?.some((t) => !t.set && t.over)) out.shortfall = shortfallOf(p, tiers);
  return out;
}

/** Each tier as worked: its EMI (the due at its first instalment, or as planned when the loan ended before it), set or
 * worked out, and its largest due above its surplus. */
function tierLines(p: Plan, dues: number[], paid: number, lvl: number, roundUp: (x: number) => number): TierLine[] {
  const tiers = p.tiers as Tier[], set = p.tierSet ?? 'every', cent = p.exact ? 0.005 : 0.5;
  let from = 1;
  return tiers.map((t, i) => {
    const to = from + t.count - 1, typed = tierTyped(set, i, tiers.length, t);
    const own = dues.slice(from, Math.min(to, paid) + 1).filter((x) => x !== undefined);
    const instalment = own[0] ?? Math.max(0, typed ? (t.instalment as number) : roundUp(lvl * tierWeight(p, i)));
    const most = Math.max(instalment, ...own), over = t.surplus !== undefined && most - t.surplus >= cent ? most - t.surplus : undefined;
    const line: TierLine = { tier: i + 1, from, to, count: t.count, instalment, set: typed,
      ...(t.surplus !== undefined ? { surplus: t.surplus, share: instalment / t.surplus } : {}), ...(over !== undefined ? { over } : {}) };
    from = to + 1;
    return line;
  });
}

/**
 * The shortfall: the loan run again with every worked tier at its whole surplus and the set tiers at their set EMI, its
 * balance after the last instalment; and the largest loan those payments repay, the amount found by halving (to the rupee,
 * or the paisa when exact) at which no worked tier's EMI is above its surplus. Worked again by closed forms in
 * engine/schedule-check.ts.
 */
function shortfallOf(p: Plan, tiers: TierLine[]): Shortfall {
  const pay = tiers.map((t) => (t.set ? t.instalment : (t.surplus as number)));
  const full = work(p, false, pay) as Schedule & { endGap?: number };
  const left = Math.max(0, full.endGap ?? 0);
  if (p.endLump) return { left };
  const unit = p.exact ? 0.01 : 1, over = (amount: number) => {
    const r = work({ ...p, amount }, false);
    if (!isSchedule(r)) return false; // the set EMI alone repays it: within the surplus
    // Exact: any part of a paisa above counts, so the loan found is the last paisa within (the page shows over from half a paisa).
    return (r.tiers as TierLine[]).some((t) => !t.set && (p.exact ? t.instalment - (t.surplus as number) > 1e-7 : t.over !== undefined));
  };
  let lo = 0, hi = p.amount as number;
  while (hi - lo > unit) { const mid = Math.round((lo + hi) / 2 / unit) * unit; if (mid <= lo || mid >= hi) break; if (over(mid)) hi = mid; else lo = mid; }
  return { left, largest: lo };
}

/**
 * The largest loan a tiered plan's tiers repay (UX-20.13, Rahul, 06-12-2026: "given the surplus income in 2, 3 or 4 tiers,
 * the maximum loan amount for a given ROI"; the loan amount then left empty): each tier set pays its set EMI, each other
 * its whole surplus; the most, to the rupee (the paisa when exact), whose balance those payments clear by the last
 * instalment. Worked again by present values in engine/schedule-check.ts (`checkLargest`). The plan it returns is that
 * loan with the same payments held, the last unset tier (else the last tier) left to be worked out, so it ends at nil;
 * `pay`, each tier's payment.
 */
export function tierLargest(p: Plan): { amount: number; plan: Plan; pay: number[] } | { needs: Need[] } {
  const tiers = p.tiers ?? [], set = p.tierSet && TIER_SETS.includes(p.tierSet) ? p.tierSet : undefined;
  const typed = (x: Tier, i: number) => (set ? tierTyped(set, i, tiers.length, x) : false);
  const pay = tiers.map((x, i) => (typed(x, i) ? x.instalment : x.surplus) as number);
  const free = tiers.map((x, i) => i).filter((i) => !typed(tiers[i], i)), last = free.length ? free[free.length - 1] : tiers.length - 1;
  const held = tiers.map((x, i) => (i === last ? { count: x.count, ...(x.surplus !== undefined ? { surplus: x.surplus } : {}) } : { ...x, instalment: pay[i] }));
  const most = pay.reduce((a, e, i) => a + (e > 0 ? e : 0) * (tiers[i]?.count ?? 0), 0);
  const plan = (amount: number): Plan => ({ ...p, amount, tierSet: 'own', tiers: held });
  const first = needsOf(plan(Math.max(1, most))).filter((x) => x !== 'amount');
  if (first.length) return { needs: first.includes('tierAmount') && pay.some((e, i) => !typed(tiers[i], i) && e === undefined) ? ['tierSurplus'] : first };
  if (pay.some((e) => !(e > 0))) return { needs: ['tierSurplus'] };
  const unit = p.exact ? 0.01 : 1, units = Math.ceil(most / unit) + 1;
  // Over: the tier worked out comes to more than its payment, as the page judges it (its EMI rounded as the lender rounds).
  // Nil is never over; more than the payments add up to always is. The set EMIs alone repaying it is not over.
  const over = (u: number) => {
    const r = work(plan(u * unit), false);
    return isSchedule(r) && (r.tiers as TierLine[])[last].instalment - pay[last] > 1e-7;
  };
  const amount = (leastWhole(0, units, over) - 1) * unit;
  return { amount, plan: plan(amount), pay };
}

/** A preset for the tiers (UX-20.13): the lowest first tier's EMI, or the least interest, for the loan asked. */
export type TierAim = 'firstLow' | 'leastInterest';
/**
 * The tiers worked for an aim, from each tier's surplus (needed for every tier): `firstLow` holds the later tiers at their
 * whole surplus, latest first, and works out the earlier ones, so the first tier pays as little as the loan allows;
 * `leastInterest` holds the earlier tiers at their whole surplus, earliest first, and works out the later ones, so the
 * loan is repaid as early as the surplus allows. As many tiers are held as leave something for the ones worked out; the
 * plan returned is `own`, each held tier's EMI its surplus.
 */
export function tierAim(p: Plan, aim: TierAim): Plan | { needs: Need[] } {
  const tiers = p.tiers ?? [], n = tiers.length;
  if (tiers.some((x) => !(ok(x.surplus) && (x.surplus as number) > 0))) return { needs: ['tierSurplus'] };
  const held = (pin: (i: number) => boolean): Plan => ({ ...p, tierSet: 'own', tiers: tiers.map((x, i) => (pin(i) ? { count: x.count, surplus: x.surplus, instalment: x.surplus } : { count: x.count, surplus: x.surplus })) });
  // firstLow: hold tiers m.. (m from 1 up); leastInterest: hold tiers ..m-1 (m from n-1 down); none held at the end.
  const tries = Array.from({ length: n }, (_, k) => (aim === 'firstLow' ? held((i) => i >= k + 1) : held((i) => i < n - 1 - k)));
  for (const q of tries) {
    const r = work(q, false);
    if (isSchedule(r)) return q;
    if (!r.needs.includes('tierOver')) return r;
  }
  return tries[tries.length - 1];
}

/** The same loan repaid by an EMI (no prepayment or rate change), to set the kind chosen against: its total interest. */
export function againstEmi(p: Plan): Schedule | undefined {
  const r = repaymentSchedule({ ...p, kind: 'emi', interestMonthly: false, prepay: [], rates: [] });
  return isSchedule(r) ? r : undefined;
}

/** The schedule set against two others on the same loan (REPAY1 review): the kind against an EMI with the same holiday,
 * prepayments and rate changes (none when the kind is an EMI); and the interest the prepayments save, against the same
 * schedule without them. Differences worked here, never on the page (rule 12). */
export interface Compared { emi?: { interest: number; more: number }; prepaySaves?: number }
export function compared(p: Plan, s: Schedule): Compared {
  const out: Compared = {};
  if (p.kind !== 'emi') {
    const e = repaymentSchedule({ ...p, kind: 'emi', interestMonthly: false });
    if (isSchedule(e)) out.emi = { interest: e.interest, more: s.interest - e.interest };
  }
  if ((p.prepay ?? []).length) {
    const w = repaymentSchedule({ ...p, prepay: [] });
    if (isSchedule(w)) out.prepaySaves = w.interest - s.interest;
  }
  return out;
}
