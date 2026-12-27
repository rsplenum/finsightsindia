/**
 * The everyday sums: SIP, step-up SIP, lumpsum, goal SIP, FD, RD, CAGR, simple and compound interest, inflation, purchasing power and a plain
 * withdrawal plan. Pure TypeScript, no DOM, no dates, no law: nothing here depends on a rate or rule that a government sets,
 * so nothing here needs a dated data file. Every function states its convention, because two honest calculators differ only
 * in convention. Each is worked a second way in tests/everyday.test.ts.
 *
 * Money is kept unrounded inside a run and rounded once, to the rupee, where a figure leaves the engine.
 *
 * Year rows are a ledger, and a ledger must add up as printed. So a balance is the run's own balance to the rupee; money
 * paid in or taken out in a year is the running total to the rupee less last year's running total to the rupee (the
 * years then add to the whole, to the rupee); and the year's growth is the figure that makes the row balance:
 * growth = balance − last year's balance − paid in + taken out. Growth is never rounded on its own, because a column of
 * figures each rounded alone does not add to its rounded total. The growth printed is within a rupee or two of the
 * unrounded growth, and every row, and the whole run, casts to the rupee. Where the growth is under a rupee and that
 * figure would come out below nothing, it is printed as nothing and the rupee stays with the balance or the withdrawal.
 */

export const rupee = (x: number) => Math.round(x + Number.EPSILON);

export interface YearRow { year: number; paidIn: number; totalPaidIn: number; growth: number; value: number }
export interface Growth { invested: number; value: number; gain: number; years: YearRow[] }

export interface GrowInput {
  /** A one-time amount put in on day one. It compounds once a year: ₹1 lakh at 12% is ₹1.12 lakh after a year. */
  start?: number;
  /** Paid in at the start of every month. */
  monthly?: number;
  /** The monthly amount rises by this percent after every 12 instalments. */
  stepUpPct?: number;
  /** Yearly return in percent, applied as a twelfth each month (the convention fund houses and every Indian SIP calculator use). */
  annualPct: number;
  /** Whole years. */
  years: number;
}

/**
 * Year-by-year growth of a lump sum, a monthly instalment, or both.
 * Two conventions, each the one the market uses, kept apart so neither leaks into the other:
 *  - the lump sum compounds once a year at annualPct (so "12% a year" means exactly that);
 *  - each instalment is paid at the start of its month and the instalments' balance earns annualPct ÷ 12 a month.
 */
export function grow(x: GrowInput): Growth {
  const i = x.annualPct / 1200, a = x.annualPct / 100;
  const step = 1 + (x.stepUpPct ?? 0) / 100;
  const start = x.start ?? 0;
  let lump = start, sip = 0, monthly = x.monthly ?? 0, invested = start;
  let paidBefore = 0, valueBefore = 0; // last year's figures as printed
  const years: YearRow[] = [];
  for (let y = 1; y <= x.years; y++) {
    let paid = 0;
    for (let m = 0; m < 12; m++) { sip = (sip + monthly) * (1 + i); paid += monthly; }
    lump *= 1 + a;
    invested += paid;
    const totalPaidIn = rupee(invested), paidIn = totalPaidIn - paidBefore;
    // At no return the value is the money put in, and is printed as that: no rupee of growth from rounding.
    const value = x.annualPct === 0 ? totalPaidIn : Math.max(rupee(lump + sip), valueBefore + paidIn);
    years.push({ year: y, paidIn, totalPaidIn, growth: value - valueBefore - paidIn, value });
    paidBefore = totalPaidIn; valueBefore = value;
    monthly *= step;
  }
  const value = years.length ? valueBefore : rupee(start);
  return { invested: rupee(invested), value, gain: value - rupee(invested), years };
}

/** Value of ₹1 a month, paid at each month's start for n months at annualPct ÷ 12 a month (an annuity due). */
export function sipFactor(annualPct: number, months: number): number {
  const i = annualPct / 1200;
  return i === 0 ? months : ((Math.pow(1 + i, months) - 1) / i) * (1 + i);
}

export interface GoalInput { target: number; years: number; annualPct: number; start?: number; stepUpPct?: number }
export interface Goal { monthly: number; fromStart: number; invested: number; reached: number; alreadyThere: boolean }

/**
 * The monthly SIP that reaches a target. What is already invested grows on its own first; the SIP has to make only the rest.
 * With a step-up, the answer is the first year's monthly amount. Rounded up to the next rupee, so the target is met, not missed.
 */
export function goalSip(x: GoalInput): Goal {
  const fromStart = (x.start ?? 0) * Math.pow(1 + x.annualPct / 100, x.years);
  const need = x.target - fromStart;
  if (need <= 0) return { monthly: 0, fromStart: rupee(fromStart), invested: rupee(x.start ?? 0), reached: rupee(fromStart), alreadyThere: true };
  // The value of a SIP is linear in its first instalment, so ₹1 a month tells us the factor even with a step-up.
  const perRupee = growExact({ monthly: 1, stepUpPct: x.stepUpPct, annualPct: x.annualPct, years: x.years });
  const monthly = Math.ceil(need / perRupee - 1e-9);
  const g = grow({ start: x.start, monthly, stepUpPct: x.stepUpPct, annualPct: x.annualPct, years: x.years });
  return { monthly, fromStart: rupee(fromStart), invested: g.invested, reached: g.value, alreadyThere: false };
}

/** The instalments' end value alone, unrounded. */
function growExact(x: GrowInput): number {
  const i = x.annualPct / 1200, step = 1 + (x.stepUpPct ?? 0) / 100;
  let v = 0, m = x.monthly ?? 0;
  for (let y = 0; y < x.years; y++) { for (let k = 0; k < 12; k++) v = (v + m) * (1 + i); m *= step; }
  return v;
}

export type Compounding = 1 | 2 | 4 | 12;
export interface Deposit { principal: number; maturity: number; interest: number; effectivePct: number; years: YearRow[] }

/**
 * A cumulative fixed deposit: interest is added to the deposit `perYear` times a year and earns interest itself.
 * Indian banks compound a cumulative FD every quarter, so 4 is the default. Months may be any whole number.
 */
export function fixedDeposit(principal: number, annualPct: number, months: number, perYear: Compounding = 4): Deposit {
  const per = annualPct / 100 / perYear;
  const at = (m: number) => principal * Math.pow(1 + per, (perYear * m) / 12);
  const years: YearRow[] = [];
  for (let m = 12, y = 1; m - 12 < months; m += 12, y++) {
    const end = Math.min(m, months), from = m - 12;
    years.push({ year: y, paidIn: y === 1 ? rupee(principal) : 0, totalPaidIn: rupee(principal), growth: rupee(at(end)) - rupee(at(from)), value: rupee(at(end)) });
  }
  const maturity = rupee(at(months));
  return { principal: rupee(principal), maturity, interest: maturity - rupee(principal), effectivePct: (Math.pow(1 + per, perYear) - 1) * 100, years };
}

/**
 * A recurring deposit: the same amount on the first day of every month, interest compounded every quarter.
 * Convention (the one Indian banks and the post office publish): each instalment earns (1 + r/4) raised to the quarters it stays,
 * counting part-quarters as fractions. Instalment k of n stays (n − k + 1) months.
 */
export function recurringDeposit(monthly: number, annualPct: number, months: number): Deposit {
  const q = annualPct / 400;
  const at = (upTo: number) => { let v = 0; for (let k = 1; k <= upTo; k++) v += monthly * Math.pow(1 + q, (upTo - k + 1) / 3); return v; };
  const years: YearRow[] = [];
  for (let m = 12, y = 1; m - 12 < months; m += 12, y++) {
    const end = Math.min(m, months), from = m - 12;
    const paidIn = rupee(monthly * end) - rupee(monthly * from);
    years.push({ year: y, paidIn, totalPaidIn: rupee(monthly * end), growth: rupee(at(end)) - rupee(at(from)) - paidIn, value: rupee(at(end)) });
  }
  const maturity = rupee(at(months)), principal = rupee(monthly * months);
  return { principal, maturity, interest: maturity - principal, effectivePct: (Math.pow(1 + q, 4) - 1) * 100, years };
}

/** Compound annual growth rate, in percent: the one steady yearly rate that turns `from` into `to` over `years`. */
export function cagr(from: number, to: number, years: number): number {
  return (Math.pow(to / from, 1 / years) - 1) * 100;
}

export interface Interest { principal: number; interest: number; total: number }

/** Simple interest: the same interest every year, on the first amount only. */
export function simpleInterest(principal: number, annualPct: number, years: number): Interest {
  const interest = rupee((principal * annualPct * years) / 100);
  return { principal: rupee(principal), interest, total: rupee(principal) + interest };
}

/** Compound interest, added `perYear` times a year. */
export function compoundInterest(principal: number, annualPct: number, years: number, perYear: Compounding = 1): Interest & { simple: number; extra: number } {
  const total = rupee(principal * Math.pow(1 + annualPct / 100 / perYear, perYear * years));
  const simple = simpleInterest(principal, annualPct, years).interest;
  return { principal: rupee(principal), interest: total - rupee(principal), total, simple, extra: total - rupee(principal) - simple };
}

export interface Inflation { later: number; rise: number; buys: number; lost: number }

/** What today's price becomes after `years` of inflation, and what today's money will buy then. */
export function inflation(amount: number, annualPct: number, years: number): Inflation {
  const f = Math.pow(1 + annualPct / 100, years);
  const later = rupee(amount * f), buys = rupee(amount / f);
  return { later, rise: later - rupee(amount), buys, lost: rupee(amount) - buys };
}

export interface BuyingRow { year: number; value: number; buys: number; taken: number }
export interface BuyingPower {
  /** How many times over prices stand after the years, against today. */
  prices: number;
  /** What the money has become by then: itself, if it earns nothing. */
  value: number;
  /** What that buys at today's prices, and the share of today's buying power it is. */
  buys: number; keptPct: number;
  /** Today's buying power less what is left; below nothing when the money has out-earned prices. */
  lost: number;
  /** What it takes then to buy what the amount buys today. */
  needs: number;
  /** Years for the buying power to halve (or to double, where the money out-earns prices); undefined where it stands still. */
  halvesIn: number | undefined; doublesIn: number | undefined;
  rows: BuyingRow[];
}

/**
 * What an amount of money buys after `years` of rising prices: its purchasing power, at today's prices.
 * Convention: prices rise once a year at one rate; the money grows once a year at `earnPct` (0 for money that earns
 * nothing), a rate after tax. What it buys = the balance then ÷ the rise in prices. Each year is worked from the start,
 * never from the year before's rounded figure.
 */
export function purchasingPower(amount: number, inflationPct: number, years: number, earnPct = 0): BuyingPower {
  const up = 1 + inflationPct / 100, grow = 1 + earnPct / 100, real = grow / up;
  const at = (n: number): BuyingRow => { const value = rupee(amount * Math.pow(grow, n)), buys = rupee((amount * Math.pow(grow, n)) / Math.pow(up, n)); return { year: n, value, buys, taken: value - buys }; };
  const end = at(years), a = rupee(amount);
  const span = Math.abs(real - 1) < 1e-12 ? undefined : Math.log(2) / Math.abs(Math.log(real));
  return { prices: Math.pow(up, years), value: end.value, buys: end.buys, keptPct: amount > 0 ? (end.buys / a) * 100 : 0, lost: a - end.buys, needs: rupee(amount * Math.pow(up, years)),
    halvesIn: real < 1 ? span : undefined, doublesIn: real > 1 ? span : undefined, rows: Array.from({ length: years }, (_, i) => at(i + 1)) };
}

export interface WithdrawRow { year: number; open: number; withdrawn: number; growth: number; close: number; monthly: number }
export interface Withdrawal {
  rows: WithdrawRow[]; totalWithdrawn: number;
  /** All the years' growth: amount at the start + totalGrowth − totalWithdrawn = left, to the rupee. */
  totalGrowth: number;
  left: number; lastsMonths: number | undefined; firstMonthly: number; lastMonthly: number;
}

/**
 * A plain withdrawal plan at one steady return. Convention: the month's amount is taken out on its first day, the balance then
 * earns annualPct ÷ 12; the monthly amount rises by risePct after every 12 withdrawals. If the money runs out, the last
 * withdrawal is whatever was left and `lastsMonths` says when.
 *
 * The rows are a ledger (see the top of this file): for every year, open − withdrawn + growth = close, as printed, and
 * the years' withdrawals and growth add to the totals.
 */
export function withdraw(corpus: number, monthly: number, annualPct: number, years: number, risePct = 0): Withdrawal {
  const i = annualPct / 1200;
  let bal = corpus, amt = monthly, total = 0, lasts: number | undefined;
  let closeBefore = rupee(corpus), takenBefore = 0; // last year's figures as printed
  const rows: WithdrawRow[] = [];
  for (let y = 1; y <= years; y++) {
    for (let m = 1; m <= 12; m++) {
      if (bal <= 0) break;
      const take = Math.min(amt, bal);
      bal -= take; total += take;
      if (take < amt - 1e-9 || bal <= 1e-9) { lasts ??= (y - 1) * 12 + m; bal = 0; break; }
      bal += bal * i;
    }
    // At no return nothing is earned, and the balance is printed as what was there less what was taken.
    const close = i === 0 ? closeBefore - (rupee(total) - takenBefore) : rupee(bal);
    const withdrawn = Math.max(rupee(total) - takenBefore, closeBefore - close);
    rows.push({ year: y, open: closeBefore, withdrawn, growth: close - closeBefore + withdrawn, close, monthly: rupee(amt) });
    closeBefore = close; takenBefore += withdrawn;
    if (bal <= 0) break;
    amt *= 1 + risePct / 100;
  }
  return { rows, totalWithdrawn: takenBefore, totalGrowth: closeBefore - rupee(corpus) + takenBefore, left: closeBefore, lastsMonths: lasts, firstMonthly: rupee(monthly),
    lastMonthly: rows[rows.length - 1]!.monthly };
}

/**
 * What a withdrawal plan that runs out still lacks: the money that must be in hand on the day the corpus can no longer pay the month
 * in full (month `lastsMonths`), for every withdrawal left in the plan, the balance still invested at the same return. Nothing where the
 * plan lasts. Same convention as `withdraw`: a month's amount is taken on its first day.
 */
export function shortfall(corpus: number, monthly: number, annualPct: number, years: number, risePct = 0): { month: number; needed: number } | undefined {
  const month = withdraw(corpus, monthly, annualPct, years, risePct).lastsMonths;
  if (month === undefined) return undefined;
  const g = 1 + annualPct / 1200, take = (m: number) => monthly * Math.pow(1 + risePct / 100, Math.floor((m - 1) / 12));
  let left = corpus;
  for (let m = 1; m < month; m++) left = (left - take(m)) * g;
  let need = 0;
  for (let m = years * 12; m >= month; m--) need = need / g + take(m);
  return { month, needed: Math.max(0, Math.ceil(need - left - 1e-6)) };
}
