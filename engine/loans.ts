/**
 * The household loan, on top of the repayment-schedule engine (engine/schedule.ts, worked a second way by engine/schedule-check.ts).
 * Convention, as a lender does it: each month's interest is on the balance at the month's start, at the yearly rate ÷ 12, to the
 * nearest rupee; the EMI is rounded up to the next rupee; the last EMI is whatever is left, so the loan ends at exactly nothing.
 * That makes our EMI ₹1 higher than a calculator that rounds to the nearest rupee, and every column add up to the rupee.
 */
import { isSchedule, repaymentSchedule, type Plan, type Prepay, type Schedule } from './schedule';
import { principalFromEmi } from './util';

export interface HomeLoan { amount: number; ratePct: number; months: number; prepay?: Prepay[] }

const plan = (x: HomeLoan): Plan => ({ amount: x.amount, ratePct: x.ratePct, tenureMonths: x.months, holidayMonths: 0, every: 1, kind: 'emi', prepay: x.prepay });

/** The full schedule of an EMI loan, or undefined when the figures cannot make one (a zero amount, a tenure of no months). */
export function emiLoan(x: HomeLoan): Schedule | undefined {
  const s = repaymentSchedule(plan(x));
  return isSchedule(s) ? s : undefined;
}

export interface PrepayEffect { without: Schedule; withIt: Schedule; interestSaved: number; monthsSaved: number; emiBefore: number; emiAfter: number }

/** One lump sum paid with instalment `at`: what it saves, keeping the EMI (the loan ends sooner) or keeping the end (a smaller EMI). */
export function prepayEffect(x: HomeLoan, at: number, amount: number, then: Prepay['then']): PrepayEffect | undefined {
  const without = emiLoan({ ...x, prepay: undefined });
  const withIt = emiLoan({ ...x, prepay: [{ at, amount, then }] });
  if (!without || !withIt) return undefined;
  const after = withIt.rows.find((r) => r.k > at && r.instalment !== undefined);
  return {
    without, withIt,
    interestSaved: without.interest - withIt.interest,
    monthsSaved: without.count - withIt.count,
    emiBefore: without.first,
    emiAfter: after ? after.paid : without.first,
  };
}

/* ------------------------------------------------------------------------------------------------------------------
 * The other loan sums, each on the same schedule and the same rounding as emiLoan, so that every loan page of the site
 * draws on one engine. Each is worked a second way in tests/loans.test.ts.
 * ---------------------------------------------------------------------------------------------------------------- */

/**
 * The largest loan, to `roundTo` rupees below (1 unless said), that an instalment of `emi` a month repays at the rate over
 * the months. The closed form (the present value of the instalments) gives it; the schedule then confirms that the loan's
 * own EMI, rounded up to the rupee as a lender does, is within the instalment given. 0 when the instalment carries no loan.
 */
export function loanFromEmi(x: { emi: number; ratePct: number; months: number; roundTo?: number }): number {
  const step = x.roundTo ?? 1;
  if (![x.emi, x.ratePct, x.months].every(Number.isFinite) || !(x.emi > 0) || !(x.months >= 1) || !(x.ratePct >= 0) || !(step >= 1)) return 0;
  let loan = Math.floor(principalFromEmi(x.emi, x.ratePct, x.months) / step + 1e-9) * step;
  // The closed form is in fractions of a rupee and the EMI is not: a float's last digit may leave the EMI a rupee over.
  for (let i = 0; i < 3 && loan > 0; i++) {
    const s = emiLoan({ amount: loan, ratePct: x.ratePct, months: x.months });
    if (s && s.first <= Math.ceil(x.emi - 1e-9)) break;
    loan -= step;
  }
  return Math.max(0, loan);
}

/**
 * The yearly rate, charged monthly on what is still owed, at which `payment` a month for `months` repays `amount`: found by
 * halving between 0 and 100% a month until the present value of the payments is the amount. Undefined when the payments
 * add up to less than the amount, or no rate in that range fits.
 */
export function rateFromPayment(x: { amount: number; payment: number; months: number }): number | undefined {
  const { amount: P, payment: A, months: n } = x;
  if (![P, A, n].every(Number.isFinite) || !(P > 0) || !(A > 0) || !(n >= 1) || A * n < P - 1e-6) return undefined;
  const pv = (i: number) => (i === 0 ? A * n : (A * (1 - Math.pow(1 + i, -n))) / i);
  let lo = 0, hi = 1;
  if (pv(hi) > P) return undefined;
  for (let k = 0; k < 200 && hi - lo > 1e-15; k++) { const mid = (lo + hi) / 2; if (pv(mid) > P) lo = mid; else hi = mid; }
  return ((lo + hi) / 2) * 1200;
}

export interface FlatLoan {
  /** The flat rate for the whole time (the yearly rate × the years), and the flat interest: that share of the whole amount, to the rupee. */
  wholePct: number; interest: number;
  /** How much more that is than the interest of `atQuoted`. */
  extra: number;
  paid: number;
  /** The instalment, exact (amount plus interest, over the months) and as collected, up to the rupee. */
  exact: number; instalment: number;
  /** The yearly rate on the falling balance that the same instalments amount to. */
  truePct: number;
  /** The same instalments laid out as a loan on the falling balance at `truePct`, unrounded: its interest is the flat interest. */
  asReducing: Schedule;
  /** The same amount and months at the quoted figure charged on the falling balance, as a lender rounds. */
  atQuoted: Schedule;
}

/** A loan quoted at a flat rate: its instalment, and the rate on the falling balance that it really is. */
export function flatLoan(x: { amount: number; flatPct: number; months: number }): FlatLoan | undefined {
  const { amount, flatPct, months } = x;
  if (![amount, flatPct, months].every(Number.isFinite) || !(amount > 0) || !(flatPct >= 0) || !(months >= 1)) return undefined;
  const interest = Math.round((amount * flatPct * months) / 1200), paid = amount + interest, exact = paid / months;
  const truePct = rateFromPayment({ amount, payment: exact, months });
  if (truePct === undefined) return undefined;
  const asReducing = repaymentSchedule({ amount, ratePct: truePct, tenureMonths: months, holidayMonths: 0, every: 1, kind: 'emi', exact: true });
  const atQuoted = emiLoan({ amount, ratePct: flatPct, months });
  if (!isSchedule(asReducing) || !atQuoted) return undefined;
  return { wholePct: (flatPct * months) / 12, interest, extra: interest - atQuoted.interest, paid, exact, instalment: Math.ceil(exact - 1e-9), truePct, asReducing, atQuoted };
}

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

export interface RateChange {
  before: Schedule;
  /** Owed after instalment `after`, when the new rate starts. */
  owed: number;
  /** Keeping the end date: the loan with its EMI worked again at the new rate, and that EMI. */
  keepEnd: Schedule; emiAfter: number;
  /** Keeping the EMI: the months the old EMI then takes to clear what is owed, and how many more (or fewer) than planned;
   * none when the old EMI no longer covers a month's interest at the new rate. */
  keepEmi?: PayDown; monthsMore?: number;
  /** The interest each choice adds over the whole loan (less than nothing when the rate falls). */
  moreIfEndKept: number; moreIfEmiKept?: number;
  /** When the old EMI no longer covers it: the first month's interest at the new rate. */
  monthInterest?: number;
}

/** A rate that changes after instalment `after`: what it does to the EMI if the end date is kept, and to the end date if the EMI is kept. */
export function rateChange(x: HomeLoan & { after: number; newPct: number }): RateChange | undefined {
  const before = emiLoan({ ...x, prepay: undefined });
  if (!before || !Number.isInteger(x.after) || x.after < 1 || x.after >= before.count || !(x.newPct >= 0)) return undefined;
  const keepEnd = repaymentSchedule({ ...plan({ ...x, prepay: undefined }), rates: [{ at: x.after + 1, ratePct: x.newPct }] });
  if (!isSchedule(keepEnd)) return undefined;
  const owed = before.rows[x.after - 1]!.closing;
  const run = payDown({ balance: owed, ratePct: x.newPct, payment: before.first });
  const sofar = before.rows.slice(0, x.after).reduce((a, r) => a + r.interest, 0);
  const kept = clears(run)
    ? { keepEmi: run, monthsMore: x.after + run.months - before.count, moreIfEmiKept: sofar + run.interest - before.interest }
    : { monthInterest: run.never.interest };
  return { before, owed, keepEnd, emiAfter: keepEnd.rows[x.after]!.paid, moreIfEndKept: keepEnd.interest - before.interest, ...kept };
}

export interface StudyLoanIn {
  amount: number; ratePct: number;
  /** Months from the first draw to the first EMI's month: the course and the time allowed after it. No EMI falls in them. */
  holidayMonths: number;
  repayMonths: number;
  /** The holiday's interest: `paid` each month as it falls; `simple`, charged each month on the money drawn, never on
   * itself, and added to the loan once, when the EMIs start; `compound`, added to the loan every month. */
  interest: 'paid' | 'simple' | 'compound';
  /** The loan drawn in this many equal parts, one at the start of each year from the first month; 1 (or none): all at once. */
  parts?: number;
}
export interface StudyMonth { k: number; drawn: number; opening: number; interest: number; paid: number; closing: number }
export interface StudyLoan {
  holiday: StudyMonth[];
  /** The holiday's interest in all, what of it was paid as it fell, and what joins the loan when the EMIs start. */
  holidayInterest: number; holidayPaid: number; added: number;
  /** Owed when the EMIs start: the amount drawn and the interest added. */
  base: number;
  repay: Schedule;
  emi: number;
  /** Interest over the holiday and the EMIs together, and all that is paid from first to last. */
  interest: number; paid: number;
  /** Year by year from the first draw, the holiday and the EMIs in one run. */
  years: { drawn: number; interest: number; paid: number; closing: number }[];
}

/** A loan with a study period before its EMIs: the holiday month by month, then an EMI loan on what is owed at its end. */
export function studyLoan(x: StudyLoanIn): StudyLoan | undefined {
  const { amount, ratePct, holidayMonths: H, repayMonths, interest: how } = x, parts = x.parts ?? 1;
  if (![amount, ratePct, H, repayMonths, parts].every(Number.isFinite) || !(amount > 0) || !(ratePct >= 0)) return undefined;
  if (!Number.isInteger(H) || H < 0 || !Number.isInteger(parts) || parts < 1 || (parts > 1 && (parts - 1) * 12 >= H)) return undefined;
  const each = Math.floor(amount / parts), holiday: StudyMonth[] = [];
  // `drawn` bears interest; `accrued` is simple interest owed and not yet part of the loan.
  let balance = 0, accrued = 0, holidayPaid = 0, holidayInterest = 0;
  for (let k = 1; k <= H; k++) {
    const part = (k - 1) % 12 === 0 ? (k - 1) / 12 : -1;
    const drawn = part < 0 || part >= parts ? 0 : part === parts - 1 ? amount - each * (parts - 1) : each;
    const opening = balance + accrued + drawn;
    balance += drawn;
    const i = Math.round((balance * ratePct) / 1200);
    holidayInterest += i;
    if (how === 'paid') holidayPaid += i; else if (how === 'simple') accrued += i; else balance += i;
    holiday.push({ k, drawn, opening, interest: i, paid: how === 'paid' ? i : 0, closing: balance + accrued });
  }
  const base = H === 0 ? amount : balance + accrued;
  const repay = emiLoan({ amount: base, ratePct, months: repayMonths });
  if (!repay) return undefined;
  const months = [...holiday.map((m) => ({ drawn: m.drawn, interest: m.interest, paid: m.paid, closing: m.closing })), ...repay.rows.map((r) => ({ drawn: 0, interest: r.interest, paid: r.paid, closing: r.closing }))];
  const years: StudyLoan['years'] = [];
  months.forEach((m, k) => {
    if (k % 12 === 0) years.push({ drawn: 0, interest: 0, paid: 0, closing: 0 });
    const y = years[years.length - 1]!;
    y.drawn += m.drawn; y.interest += m.interest; y.paid += m.paid; y.closing = m.closing;
  });
  return {
    holiday, holidayInterest, holidayPaid, added: base - amount, base, repay, emi: repay.first,
    interest: holidayInterest + repay.interest, paid: holidayPaid + repay.paid, years,
  };
}

export interface Transfer {
  old: Schedule; next: Schedule;
  /** How much less the new EMI is (negative when it is more). */
  emiLess: number;
  /** Interest the new rate saves over the months left, before the fees, and after them. */
  saved: number; net: number;
  /** The month in which the lower payments have added up to the fees; none when they never do. */
  paysBackIn?: number;
}

/** A loan moved to a new lender at a new rate, over the same months left: what it saves, and when the fees are earned back. */
export function balanceTransfer(x: { owed: number; months: number; oldPct: number; newPct: number; fees: number }): Transfer | undefined {
  if (!Number.isFinite(x.fees) || x.fees < 0) return undefined;
  const old = emiLoan({ amount: x.owed, ratePct: x.oldPct, months: x.months }), next = emiLoan({ amount: x.owed, ratePct: x.newPct, months: x.months });
  if (!old || !next) return undefined;
  const saved = old.interest - next.interest;
  let ahead = 0, paysBackIn: number | undefined;
  for (let k = 0; k < x.months && paysBackIn === undefined; k++) {
    ahead += (old.rows[k]?.paid ?? 0) - (next.rows[k]?.paid ?? 0);
    if (ahead >= x.fees && ahead > 0) paysBackIn = k + 1;
  }
  return { old, next, emiLess: old.first - next.first, saved, net: saved - x.fees, ...(paysBackIn ? { paysBackIn } : {}) };
}

/** Money put by, as it stands at the end: what went in, what it grew to, the tax on the growth and what is left. */
export interface Pot { putIn: number; value: number; gain: number; tax: number; leaves: number }
export interface PrepayOrInvest {
  effect: PrepayEffect;
  /** Prepaying: the loan ends sooner, and each EMI no longer owed is invested on its due date until the loan's old end. */
  prepay: Pot;
  /** Investing: the lump sum is invested on the day it would have been prepaid, and the loan runs its course. */
  invest: Pot;
  /** The yearly return, before tax, at which the two leave the same; none when no return up to 60% does it. */
  evenPct?: number;
  /** The two pots at that return: level, but for the rupee. */
  even?: { prepay: Pot; invest: Pot };
  /** At each year's end, before tax: what is owed and what is put by, on each path. */
  years: { owedIfPrepaid: number; owedIfInvested: number; potIfPrepaid: number; potIfInvested: number }[];
}

/**
 * A lump sum, paid into the loan with the next EMI or invested that day. Either way the borrower pays the same EMI every
 * month to the loan's original last month, so the two are compared by what each has put by on that day: the EMIs freed by
 * prepaying, invested as they fall; or the lump sum, invested all along. Money invested grows by the yearly return ÷ 12
 * each month; tax is taken once, at the end, on the growth alone.
 */
export function prepayOrInvest(x: { owed: number; ratePct: number; months: number; lump: number; returnPct: number; taxPct: number }): PrepayOrInvest | undefined {
  const { returnPct, taxPct, lump } = x;
  if (![returnPct, taxPct, lump].every(Number.isFinite) || returnPct < 0 || taxPct < 0 || taxPct > 100 || !(lump > 0)) return undefined;
  const effect = prepayEffect({ amount: x.owed, ratePct: x.ratePct, months: x.months }, 1, lump, 'sooner');
  if (!effect || effect.without.rows[0]!.closing <= lump) return undefined;
  const n = effect.without.count;
  // What each month no longer costs once the loan is prepaid: nothing until it ends, then the EMI.
  const freed = effect.without.rows.map((r, k) => r.paid - (effect.withIt.rows[k]?.paid ?? 0));
  const pot = (putIn: number, value: number): Pot => {
    const gain = value - putIn, tax = Math.max(0, (gain * taxPct) / 100);
    // The growth printed is the figure that makes the sum cast: put in + growth − tax = what is left, each to the rupee.
    const leaves = Math.round(value - tax);
    return { putIn, value: Math.round(value), gain: leaves + Math.round(tax) - Math.round(putIn), tax: Math.round(tax), leaves };
  };
  const freedSum = freed.reduce((a, f) => a + f, 0);
  const grown = (pct: number) => { const g = 1 + pct / 1200; return { prepay: freed.reduce((a, f, k) => a + f * Math.pow(g, n - 1 - k), 0), invest: lump * Math.pow(g, n - 1) }; };
  const at = (pct: number) => { const v = grown(pct); return { prepay: pot(freedSum, v.prepay), invest: pot(lump, v.invest) }; };
  // The level return is sought on the figures before they are rounded to the rupee. Sought on rounded figures it would be
  // the return at which one of them tips from one rupee to the next, and a pot standing on that edge prints a rupee
  // apart from one browser to another, whose powers differ in the last place.
  const after = (putIn: number, value: number) => value - Math.max(0, ((value - putIn) * taxPct) / 100);
  const ahead = (pct: number) => { const v = grown(pct); return after(lump, v.invest) - after(freedSum, v.prepay); };
  let evenPct: number | undefined;
  if (ahead(0) <= 0 && ahead(60) > 0) {
    let lo = 0, hi = 60;
    for (let k = 0; k < 60; k++) { const mid = (lo + hi) / 2; if (ahead(mid) > 0) hi = mid; else lo = mid; }
    evenPct = (lo + hi) / 2;
  }
  const g = 1 + returnPct / 1200, years: PrepayOrInvest['years'] = [];
  let a = 0, b = 0;
  for (let k = 0; k < n; k++) {
    if (k > 0) { a *= g; b *= g; }
    a += freed[k]!;
    if (k === 0) b += lump;
    if ((k + 1) % 12 === 0 || k === n - 1) years.push({ owedIfPrepaid: effect.withIt.rows[k]?.closing ?? 0, owedIfInvested: effect.without.rows[k]!.closing, potIfPrepaid: Math.round(a), potIfInvested: Math.round(b) });
  }
  return { effect, ...at(returnPct), ...(evenPct !== undefined ? { evenPct, even: at(evenPct) } : {}), years };
}

export interface FeeLoan {
  schedule: Schedule;
  /** The fee taken out of the loan before it is paid over, and what then reaches the borrower. */
  fee: number; inHand: number;
  /** The instalment before it is rounded up to the rupee. */
  exact: number;
  /** The yearly rate those instalments amount to on the money that reached the borrower: the loan's cost with the fee
   * counted (the annual percentage rate, when the fee is all the charges). Worked on the unrounded instalment, as RBI's own
   * illustration of the annual percentage rate is (engine/data/loans.json `apr`). */
  truePct: number;
}

/** A loan with a fee taken from the amount paid over: the fee as given, or as a share of the loan, to the rupee. */
export function feeLoan(x: { amount: number; ratePct: number; months: number; feePct?: number; fee?: number }): FeeLoan | undefined {
  const schedule = emiLoan({ amount: x.amount, ratePct: x.ratePct, months: x.months });
  const fee = x.fee ?? Math.round((x.amount * (x.feePct ?? 0)) / 100);
  if (!schedule || !Number.isFinite(fee) || fee < 0 || fee >= x.amount) return undefined;
  const plain = repaymentSchedule({ ...plan({ amount: x.amount, ratePct: x.ratePct, months: x.months }), exact: true });
  if (!isSchedule(plain)) return undefined;
  const truePct = rateFromPayment({ amount: x.amount - fee, payment: plain.first, months: x.months });
  return truePct === undefined ? undefined : { schedule, fee, inHand: x.amount - fee, exact: plain.first, truePct };
}

/** What ₹1 a month repays at the rate over the months: the loan an EMI carries is the EMI times this. */
export const loanPerRupee = (ratePct: number, months: number) => principalFromEmi(1, ratePct, months);

/** A rate charged every month, as the yearly rate it grows to when each month's interest is left to bear interest. */
export const yearlyOfMonthly = (monthlyPct: number) => (Math.pow(1 + monthlyPct / 100, 12) - 1) * 100;
