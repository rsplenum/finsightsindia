/**
 * The everyday sums: SIP, step-up SIP, lumpsum, goal SIP, FD, RD, CAGR, simple and compound interest, inflation and a plain
 * withdrawal plan. Pure TypeScript, no DOM, no dates, no law: nothing here depends on a rate or rule that a government sets,
 * so nothing here needs a dated data file. Every function states its convention, because two honest calculators differ only
 * in convention. Each is worked a second way in tests/everyday.test.ts.
 *
 * Money is kept unrounded inside a run and rounded once, to the rupee, where a figure leaves the engine.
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
  const years: YearRow[] = [];
  for (let y = 1; y <= x.years; y++) {
    const open = lump + sip;
    let paid = 0;
    for (let m = 0; m < 12; m++) { sip = (sip + monthly) * (1 + i); paid += monthly; }
    lump *= 1 + a;
    invested += paid;
    const value = lump + sip;
    years.push({ year: y, paidIn: rupee(paid + (y === 1 ? start : 0)), totalPaidIn: rupee(invested), growth: rupee(value - open - paid), value: rupee(value) });
    monthly *= step;
  }
  return { invested: rupee(invested), value: rupee(lump + sip), gain: rupee(lump + sip) - rupee(invested), years };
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
    const paidIn = monthly * (end - from);
    years.push({ year: y, paidIn: rupee(paidIn), totalPaidIn: rupee(monthly * end), growth: rupee(at(end)) - rupee(at(from)) - rupee(paidIn), value: rupee(at(end)) });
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

export interface WithdrawRow { year: number; open: number; withdrawn: number; growth: number; close: number; monthly: number }
export interface Withdrawal { rows: WithdrawRow[]; totalWithdrawn: number; left: number; lastsMonths: number | undefined; firstMonthly: number; lastMonthly: number }

/**
 * A plain withdrawal plan at one steady return. Convention: the month's amount is taken out on its first day, the balance then
 * earns annualPct ÷ 12; the monthly amount rises by risePct after every 12 withdrawals. If the money runs out, the last
 * withdrawal is whatever was left and `lastsMonths` says when.
 */
export function withdraw(corpus: number, monthly: number, annualPct: number, years: number, risePct = 0): Withdrawal {
  const i = annualPct / 1200;
  let bal = corpus, amt = monthly, total = 0, lasts: number | undefined;
  const rows: WithdrawRow[] = [];
  for (let y = 1; y <= years; y++) {
    const open = bal; let out = 0, grown = 0;
    for (let m = 1; m <= 12; m++) {
      if (bal <= 0) break;
      const take = Math.min(amt, bal);
      bal -= take; out += take;
      if (take < amt - 1e-9 || bal <= 1e-9) { lasts ??= (y - 1) * 12 + m; bal = 0; break; }
      const g = bal * i; bal += g; grown += g;
    }
    total += out;
    rows.push({ year: y, open: rupee(open), withdrawn: rupee(out), growth: rupee(grown), close: rupee(bal), monthly: rupee(amt) });
    if (bal <= 0) break;
    amt *= 1 + risePct / 100;
  }
  return { rows, totalWithdrawn: rupee(total), left: rupee(bal), lastsMonths: lasts, firstMonthly: rupee(monthly), lastMonthly: rows[rows.length - 1]!.monthly };
}
