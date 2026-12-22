/**
 * Term-loan schedule totalled by Indian financial year (April–March). Pure — no DOM. Conventions: engine/data/dscr.json
 * ("planning", and "stepped" for the step). Checked by an independent computation in dscr-check.ts.
 */
import DATA from './data/dscr.json';
import { MOST, isSchedule, repaymentSchedule, type Plan } from './schedule';
import { keptBy, least } from './util';

export type Frequency = 'monthly' | 'quarterly';
/** Equal instalments of principal, an EMI, or stepped: an instalment that rises by a step each year (OR5). */
export type RepaymentStyle = 'equal-principal' | 'emi' | 'stepped';

export interface LoanTerms {
  amount: number;
  ratePct: number;
  /** Month the loan is drawn, 'YYYY-MM'. */
  disbursed: string;
  moratoriumMonths: number;
  instalments: number;
  frequency: Frequency;
  style: RepaymentStyle;
  /** The interest in the holiday (D-POL-13, IDC1): paid as it falls due (absent: the stated assumption), or added to the
   * loan at each month's end, the instalments then worked on the larger balance. */
  holidayInterest?: HolidayInterest;
  /** Draws in stages (DSCR8c, A8): each later draw's month ('YYYY-MM', after the first and inside the holiday) and its share
   * of the loan in %; the first, in `disbursed`, is the rest. Absent: drawn whole then, the stated assumption. */
  draws?: LoanDraw[];
  /** What the loan buys (DSCR8c, A7, T4): an asset already in use (absent: the stated assumption), or one first put to use
   * when the holiday ends, whose interest until then goes to its cost and is deducted only through its depreciation. */
  purpose?: LoanPurpose;
  /** Other debts paid beside this loan (DSCR row A): more new term loans, each with its own schedule, and loans already
   * running, by their terms. The solvers move this loan only; the others stay as given. */
  alongside?: Alongside;
}
/** Paid as it falls; added to the loan at each month's end; or `lump`, charged on the amount drawn and paid in one sum at
 * the holiday's end (DSCR8c, A8). */
export type HolidayInterest = 'paid' | 'added' | 'lump';
export interface LoanDraw { month: string; pct: number }
export type LoanPurpose = 'in-use' | 'new-asset';

/**
 * A loan already running, by its terms (DSCR row A, point 3), so its interest is known apart from its principal: the
 * amount when taken, or instead its balance at the start of the month `asOf` (this month); the rate; the month it was
 * first drawn; the whole tenure in months, the holiday inside it; whether the holiday's interest was paid or added. The
 * schedule is the loan's own from the month drawn; given a balance, the amount is the one whose schedule leaves that
 * balance then (every figure of a schedule is in proportion to its amount).
 */
export interface RunningTerms {
  amount?: number;
  balance?: number;
  asOf?: string;
  ratePct: number;
  start: string;
  tenureMonths: number;
  holidayMonths: number;
  frequency: Frequency;
  style: 'emi' | 'equal-principal';
  holidayInterest?: HolidayInterest;
}
export interface Alongside { loans?: LoanTerms[]; running?: RunningTerms[] }

/** Months from 'YYYY-MM' `a` to `b` (0 when the same month). */
export const monthsFrom = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));

/** The instalments in a tenure: the months after the holiday, in instalments monthly or quarterly. */
export const instalmentsIn = (tenureMonths: number, holidayMonths: number, f: Frequency) => (tenureMonths - holidayMonths) / PERIOD_MONTHS[f];

/** A running loan as loan terms from the month it was drawn, at the amount given or the one its balance implies. */
export function runningLoanTerms(r: RunningTerms): LoanTerms {
  const t: LoanTerms = {
    amount: r.amount ?? 1, ratePct: r.ratePct, disbursed: r.start, moratoriumMonths: r.holidayMonths,
    instalments: instalmentsIn(r.tenureMonths, r.holidayMonths, r.frequency), frequency: r.frequency, style: r.style,
    ...(r.holidayInterest ? { holidayInterest: r.holidayInterest } : {}),
  };
  if (r.amount !== undefined) return t;
  return { ...t, amount: (r.balance as number) / balanceAt(t, monthsFrom(r.start, r.asOf as string)) };
}

/** The balance of a loan as month `k` (from the month drawn, 0) starts, run forward; 0 once it is repaid. */
export function balanceAt(t: LoanTerms, k: number): number {
  const rows = months(t);
  return k <= 0 ? t.amount : k < rows.length ? rows[k].opening : 0;
}

/** One financial year of the schedule: interest charged and principal paid in it, balance at its end; `added`, the part
 * of the interest added to the loan and not paid (a holiday's, when added); `released`, the part of the principal repaid
 * that repays interest added earlier and still unpaid, earliest first (D-POL-29): tax deducts added interest only then. */
export interface YearDebt { fy: string; interest: number; principal: number; closing: number; added?: number; released?: number }

/** One month of the loan ('YYYY-MM'): balance at its start, interest charged, principal repaid, all paid, balance at its
 * end; `added`, the interest added to the balance in place of paying it (a holiday month, when added); `released`, the
 * part of the month's principal that repays added interest still unpaid (D-POL-29, earliest first). */
export interface MonthRow { month: string; fy: string; opening: number; interest: number; principal: number; paid: number; closing: number; instalment?: number; added?: number; released?: number }

export const PERIOD_MONTHS: Record<Frequency, number> = { monthly: 1, quarterly: 3 };

/** Financial year of a calendar month: 2026-04 → '2026-27', 2026-03 → '2025-26'. */
export function fyOf(year: number, month: number): string {
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** Calendar month `k` months after 'YYYY-MM'. */
export function monthAfter(ym: string, k: number): { year: number; month: number } {
  const t = monthIndex(ym) + k;
  return { year: Math.floor(t / 12), month: (t % 12) + 1 };
}

// The names of months, kept once made (PROVE4): a search for the largest loan works the report some hundreds of times,
// and each run named every month of every schedule afresh, a third of its time. Pure: a month's name never changes.
const INDEX = new Map<string, number>(), YM = new Map<number, string>(), FY = new Map<number, string>();
const kept = <K, V>(m: Map<K, V>, k: K, make: () => V) => { let v = m.get(k); if (v === undefined) { if (m.size > 50000) m.clear(); v = make(); m.set(k, v); } return v; };
/** 'YYYY-MM' as months from January of year 0. */
const monthIndex = (ym: string) => kept(INDEX, ym, () => { const [y, m] = ym.split('-').map(Number); return y * 12 + (m - 1); });
/** The month `k` months after 'YYYY-MM', as 'YYYY-MM'. */
export const monthNameAfter = (ym: string, k: number): string => kept(YM, monthIndex(ym) + k, () => { const m = monthAfter(ym, k); return `${m.year}-${String(m.month).padStart(2, '0')}`; });
/** The financial year of the month `k` months after 'YYYY-MM'. */
export const fyAfter = (ym: string, k: number): string => kept(FY, monthIndex(ym) + k, () => { const m = monthAfter(ym, k); return fyOf(m.year, m.month); });

/** Level instalment repaying `principal` in `n` periods at rate `r` a period (Excel's PMT, not rounded). */
export function annuity(principal: number, r: number, n: number): number {
  if (r === 0) return principal / n;
  const f = Math.pow(1 + r, n);
  return (principal * r * f) / (f - 1);
}

/** What n level instalments of ₹1 at r a period are worth today: `annuity`'s inverse per rupee, 0 for n ≤ 0. */
export function annuityFactor(r: number, n: number): number {
  return n <= 0 ? 0 : r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r;
}

/** The rate a period at which n level instalments of E repay P (bisection on a falling curve): 0 when they repay it with
 * no interest, undefined when they cannot. */
export function solveRate(P: number, E: number, n: number): number | undefined {
  if (!(P > 0 && E > 0 && n >= 1)) return undefined;
  if (E * n < P - 1e-6) return undefined;
  if (Math.abs(E * n - P) <= 1e-6) return 0;
  let hi = 1;
  while (E * annuityFactor(hi, n) > P) hi *= 2;
  // The least rate at which the instalments are worth no more than the loan, by the one search (util.ts), its 200 halvings.
  return least(0, hi, (r) => E * annuityFactor(r, n) <= P, 0);
}

/** A stepped loan's instalments to a year: the step falls at the 13th, the 25th and so on. */
export const STEP_EVERY = 12;
export const STEPPED = DATA.stepped;

/** Per rupee of the loan, the instalments' present value at a first instalment of 1, each year's `rise` times the
 * year before's: a running sum (the check has the closed form). An EMI's is the annuity factor, at `rise` 1. */
function stepFactor(n: number, r: number, rise: number): number {
  return stepWeights(n, r, rise).reduce((f, w) => f + w, 0);
}

/** Each instalment's part of `stepFactor`, from the first: the step reached by then, discounted to the day the loan is
 * drawn. The Excel copy's schedule sets them beside the months and adds them up. */
export function stepWeights(n: number, r: number, rise: number): number[] {
  const out: number[] = [];
  for (let k = 1, v = 1, at = 1; k <= n; k++) {
    v /= 1 + r;
    if (k > 1 && (k - 1) % STEP_EVERY === 0) at *= rise;
    out.push(at * v);
  }
  return out;
}

/** A stepped loan's step, as a fraction a year: the data's, lowered so the last year's instalment is at most
 * `lastToFirstMost` times the first year's and the first instalment at least its month's interest, then rounded down
 * to a tenth of a percent (engine/data/dscr.json). 0 when the instalments fit in one year: it is an EMI. */
export function stepOf(t: Pick<LoanTerms, 'ratePct' | 'instalments'>): number {
  const years = Math.ceil(t.instalments / STEP_EVERY);
  if (years < 2) return 0;
  const r = t.ratePct / 1200;
  // The first instalment is 1 ÷ the factor a rupee, and falls as the step rises; it covers the month's interest r while
  // the factor is at most 1 ÷ r. At no interest the balance cannot grow.
  const covers = (g: number) => r === 0 || stepFactor(t.instalments, r, 1 + g) * r <= 1;
  let hi = Math.min(STEPPED.stepPct / 100, Math.pow(STEPPED.lastToFirstMost, 1 / (years - 1)) - 1);
  // Above the most that covers it, by the one search (util.ts): the least step that no longer covers, to a hair; the
  // rounding down to a tenth of a percent and the check after it settle the step either side of that hair.
  if (!covers(hi)) hi = least(0, hi, (g) => !covers(g)) ?? 0;
  const g = Math.floor(hi * 1000 + 1e-9) / 1000;
  return covers(g) ? g : g - 0.001;
}

/** Months from drawing the loan to the last instalment. */
export const termMonths = (t: Pick<LoanTerms, 'moratoriumMonths' | 'instalments' | 'frequency'>) =>
  t.moratoriumMonths + t.instalments * PERIOD_MONTHS[t.frequency];

/** Whether the holiday's interest is added to the loan: only with a holiday and a rate. */
const adds = (t: Pick<LoanTerms, 'holidayInterest' | 'moratoriumMonths'>) => t.holidayInterest === 'added' && t.moratoriumMonths > 0;

/** Each later draw as the month of the loan it falls in (from 1, the month first drawn) and its share in %. */
export const drawsOf = (t: Pick<LoanTerms, 'disbursed' | 'draws'>) => (t.draws ?? []).map((d) => ({ k: monthsFrom(t.disbursed, d.month) + 1, pct: d.pct }));

/** The balance when the holiday ends: the loan, with each holiday month's interest added at its end when it is added
 * (run forward month by month; the check has the closed form amount × (1 + r)^months). */
export function afterHoliday(t: Pick<LoanTerms, 'amount' | 'ratePct' | 'moratoriumMonths' | 'holidayInterest' | 'disbursed' | 'draws'>): number {
  if (!adds(t)) return t.amount;
  // Drawn in stages, each draw joins as its month starts and bears interest from then.
  const d = t.draws?.length ? drawsOf(t) : [], share = (k: number) => d.filter((x) => x.k === k).reduce((a, x) => a + (t.amount * x.pct) / 100, 0);
  let b = t.amount - d.reduce((a, x) => a + (t.amount * x.pct) / 100, 0);
  for (let k = 0; k < t.moratoriumMonths; k++) { b += share(k + 1); b += b * (t.ratePct / 1200); }
  return b;
}

/** The level instalment: the EMI, the principal of each equal instalment, or a stepped loan's first instalment, on the
 * balance when the holiday ends. */
export const levelInstalment = (t: LoanTerms) => {
  const a = afterHoliday(t);
  return t.style === 'emi' ? annuity(a, t.ratePct / 1200, t.instalments)
    : t.style === 'stepped' ? a / stepFactor(t.instalments, t.ratePct / 1200, 1 + stepOf(t)) : a / t.instalments;
};

/** The loan's terms as the schedule engine's plan (REPAY1: one engine for every tool), exact to the paisa. Interest is
 * paid monthly on equal principal paid by the quarter. An EMI or a stepped loan paid by the quarter is worked by the
 * schedule's own quarterly instalment; no tool asks for one (loanNeeds asks for monthly instalments instead). */
export function planOf(t: LoanTerms): Plan {
  const every = PERIOD_MONTHS[t.frequency] as 1 | 3;
  return {
    amount: t.amount, ratePct: t.ratePct, start: t.disbursed, holidayMonths: t.moratoriumMonths, tenureMonths: termMonths(t), every,
    holidayInterest: t.holidayInterest ?? 'paid', exact: true, interestMonthly: true, ...(t.draws?.length ? { draws: drawsOf(t) } : {}),
    ...(t.style === 'stepped' ? { kind: 'step' as const, stepPct: stepOf(t) * 100 } : { kind: t.style }),
  };
}

/** Which of the loan's typed terms lie past what the schedule works (`MOST` in engine/schedule.ts): a rate, or a term
 * with its holiday. Each tool's list of what it needs asks these again, in its own words, so a term of 3,000 years is a
 * question, never an error on the page (SIM0's walk, 03-12-2026). Terms not yet typed are another need's business. */
export function beyondSchedule(t: Partial<Pick<LoanTerms, 'ratePct' | 'moratoriumMonths' | 'instalments' | 'frequency'>>): ('rate' | 'term')[] {
  const out: ('rate' | 'term')[] = [], fine = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
  if (fine(t.ratePct) && t.ratePct > MOST.ratePct) out.push('rate');
  const every = t.frequency ? PERIOD_MONTHS[t.frequency] : undefined;
  if (fine(t.instalments) && every && t.instalments * every + (fine(t.moratoriumMonths) ? Math.max(0, t.moratoriumMonths) : 0) > MOST.tenureMonths) out.push('term');
  return out;
}

/** The schedule's refusal of terms it cannot work (a rate or a tenure past its bounds): a caller that works terms the
 * user is still typing (a scenario's levers) refuses them on this alone, and lets any other error through (O20's review,
 * 30-11-2026: a fault in the engine must never read as "type a lower rate"). */
export class ScheduleRefused extends Error {}

/** The loan month by month, from the month it is drawn to the last instalment: the schedule engine's rows
 * (engine/schedule.ts), the one engine since ENGINE1. Terms it cannot work are an error: loanNeeds asks for them first. */
export const months = keptBy((t: LoanTerms): MonthRow[] => {
  const s = repaymentSchedule(planOf(t));
  if (!isSchedule(s)) throw new ScheduleRefused(`The loan's terms are not ones the schedule can work: ${s.needs.join(', ')}`);
  return releasing(s.rows.map((m) => ({
    month: m.month as string, fy: m.year, opening: m.opening, interest: m.interest, principal: m.principal, paid: m.paid, closing: m.closing,
    ...(m.instalment ? { instalment: m.instalment } : {}), ...(m.added ? { added: m.added } : {}),
  })));
});

/**
 * Interest added to the loan is repaid by the instalments, and only then deducted for tax (Income-tax Act 2025 s.37(1),
 * s.37(4); 1961 s.43B Explanation 3D; docs/LAWS-DRAFT.md T2, T3). Each month's principal goes first to the added interest
 * still unpaid, earliest first (D-POL-29, engine/data/dscr.json `release`): a pool that each added month fills and each
 * principal drains. The check works the same release in closed form from the principal repaid to date.
 */
function releasing(rows: MonthRow[]): MonthRow[] {
  let unpaid = 0;
  return rows.map((m) => {
    unpaid += m.added ?? 0;
    const released = Math.min(unpaid, m.principal);
    unpaid -= released;
    return released > 0 ? { ...m, released } : m;
  });
}

/** The schedule totalled by financial year. */
export const schedule = keptBy((t: LoanTerms): YearDebt[] => {
  const years = new Map<string, YearDebt>();
  for (const m of months(t)) {
    let row = years.get(m.fy);
    if (!row) years.set(m.fy, row = { fy: m.fy, interest: 0, principal: 0, closing: 0 });
    row.interest += m.interest;
    row.principal += m.principal;
    if (m.added) row.added = (row.added ?? 0) + m.added;
    if (m.released) row.released = (row.released ?? 0) + m.released;
    row.closing = m.closing;
  }
  return [...years.values()];
});

/** A year of interest added in the holiday (DSCR8 B5, D-12 points 17 and 38): added to the loan in the year, repaid by
 * the year's instalments (deducted for tax then, D-POL-29), and still owed at the year's end. */
export interface AddedYear { fy: string; added: number; released: number; owed: number }

/**
 * The holiday's added interest followed to its repayment, year by year: what each year adds, what its instalments repay
 * (earliest first, as `releasing` works it) and what is still owed at its end, until none is. Empty when no interest is
 * added. The test works `owed` again a second way, as the balance less the drawn principal still unpaid.
 */
export function addedInterest(years: YearDebt[]): AddedYear[] {
  if (!years.some((y) => (y.added ?? 0) > 0)) return [];
  const out: AddedYear[] = [];
  let owed = 0;
  for (const y of years) {
    const added = y.added ?? 0, released = y.released ?? 0;
    if (!added && !released && owed < 0.005) break;
    owed += added - released;
    out.push({ fy: y.fy, added, released, owed: Math.max(0, owed) });
  }
  return out;
}
