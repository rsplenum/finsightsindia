/**
 * The yearly return of any run of payments in and out: IRR where they fall a year apart, XIRR where they fall on dates (a year is 365 days, as a
 * spreadsheet's XIRR counts it). The return is the one rate at which what was paid, grown to the end, is exactly what came back.
 *
 * Newton's method finds it in a few steps from a sensible start; where a step leaves the range or stops closing in, halving takes over
 * between two rates that hold the answer, and cannot miss it. Nothing here divides by nothing: figures with no return give `undefined`, never NaN.
 * engine/policy.ts `irr` finds the same rate by halving alone; the tests hold the two together. Pure, no screen code.
 */
export interface Flow { /** In years from the first payment. */ t: number; /** Paid out below nothing, received above it. */ amount: number }

export const worthAt = (flows: Flow[], r: number) => flows.reduce((s, f) => s + f.amount * Math.pow(1 + r, -f.t), 0);
const slopeAt = (flows: Flow[], r: number) => flows.reduce((s, f) => s - f.t * f.amount * Math.pow(1 + r, -f.t - 1), 0);
const LEAST = -0.9999, MOST = 1000;

export interface Found { ratePct: number; /** Which method ended it. */ by: 'newton' | 'halving'; steps: number }
/** The yearly rate, in percent; none when all the money goes one way or no rate from −99.99% to 1,00,000% fits. */
export function rateOf(flows: Flow[]): Found | undefined {
  if (flows.some((f) => !Number.isFinite(f.t) || !Number.isFinite(f.amount)) || !flows.some((f) => f.amount > 0) || !flows.some((f) => f.amount < 0)) return undefined;
  const size = flows.reduce((s, f) => s + Math.abs(f.amount), 0), close = size * 1e-13;
  // Newton's method, from 10% a year.
  let r = 0.1;
  for (let k = 1; k <= 40; k++) {
    const slope = slopeAt(flows, r), next = r - worthAt(flows, r) / slope;
    if (!Number.isFinite(next) || next <= LEAST || next > MOST) break;
    if (Math.abs(next - r) < 1e-13 && Math.abs(worthAt(flows, next)) <= Math.max(close, 1e-9)) return { ratePct: next * 100, by: 'newton', steps: k };
    r = next;
  }
  // Halving, between the first two rates on a widening ladder where the sum changes sign.
  const ladder = [LEAST, -0.99, -0.9, -0.75, -0.5, -0.25, -0.1, 0, 0.05, 0.1, 0.2, 0.4, 0.8, 1.6, 4, 10, 50, 200, MOST];
  for (let i = 1; i < ladder.length; i++) {
    let lo = ladder[i - 1]!, hi = ladder[i]!, a = worthAt(flows, lo);
    const b = worthAt(flows, hi);
    if (a === 0) return { ratePct: lo * 100, by: 'halving', steps: 0 };
    if (!Number.isFinite(a) || !Number.isFinite(b) || a * b > 0) continue;
    let k = 0;
    for (; k < 200 && hi - lo > 1e-15; k++) { const mid = (lo + hi) / 2, m = worthAt(flows, mid); if (m === 0) { lo = hi = mid; break; } if (a * m > 0) { lo = mid; a = m; } else hi = mid; }
    return { ratePct: ((lo + hi) / 2) * 100, by: 'halving', steps: k };
  }
  return undefined;
}

export interface YearlyIn { /** Paid on day one; and at the start of each year for `payYears` years. */ start: number; yearly: number; payYears: number;
  /** Received at the end of each year, rising by `risePct` a year; and at the end of the last year. */ back: number; risePct: number; final: number; years: number }
export interface MoneyYear { label: string; paid: number; growth: number; received: number; balance: number }
export interface Return { found?: Found; paid: number; received: number; gain: number; /** Received for each rupee paid. */ multiple: number; years: MoneyYear[] }

/** Payments a year apart, as amounts at t = 0, 1, 2 … */
export function yearlyFlows(x: YearlyIn): Flow[] {
  const out = Array.from({ length: x.years + 1 }, (_, t): Flow => ({ t, amount: 0 }));
  out[0]!.amount -= x.start;
  for (let k = 0; k < Math.min(x.payYears, x.years); k++) out[k]!.amount -= x.yearly;
  for (let k = 1; k <= x.years; k++) out[k]!.amount += Math.round(x.back * Math.pow(1 + x.risePct / 100, k - 1));
  out[x.years]!.amount += x.final;
  return out;
}
/** Rows whose printed rupees add up: the balance is worked exactly and rounded, and the growth is what makes the row cast. */
function cast(rows: { label: string; paid: number; received: number; balance: number }[]): MoneyYear[] {
  let was = 0;
  return rows.map((r, i) => { const balance = i === rows.length - 1 ? 0 : Math.round(r.balance) + 0, growth = balance - was - r.paid + r.received; was = balance; return { ...r, balance, growth }; });
}
/** What is left at the end of the time `t`, at the return found. For a gain it is what the money still to come is worth on that day, for a loss it is what
 * has gone in, less what has come out, with its growth: each way a slip in the last place shrinks as it is carried, where the other way it would grow. */
function leftAt(flows: Flow[], t: number, ratePct: number): number {
  const later = ratePct > 0;
  return flows.reduce((s, f) => (f.t > t + 1e-12 === later ? s + (later ? 1 : -1) * f.amount * Math.pow(1 + ratePct / 100, t - f.t) : s), 0);
}
/** The return, and the money year by year at that return: it ends at exactly nothing, which is what the return means. */
export function yearlyReturn(x: YearlyIn): Return {
  const pays = Math.min(x.payYears, x.years), flows = yearlyFlows(x), found = rateOf(flows), rows: Parameters<typeof cast>[0] = [];
  let paid = 0, received = 0;
  for (let k = 1; k <= x.years; k++) {
    const goes = (k === 1 ? x.start : 0) + (k <= pays ? x.yearly : 0), comes = Math.round(x.back * Math.pow(1 + x.risePct / 100, k - 1)) + (k === x.years ? x.final : 0);
    paid += goes; received += comes;
    if (found) rows.push({ label: String(k), paid: goes, received: comes, balance: leftAt(flows, k, found.ratePct) });
  }
  return { ...(found ? { found } : {}), paid, received, gain: received - paid, multiple: paid > 0 ? received / paid : 0, years: cast(rows) };
}

/** A payment on a day (days since 1 January 1970): paid out below nothing. */
export interface Dated { day: number; amount: number }
export const YEAR = 365;
export const yearOf = (day: number) => new Date(day * 864e5).getUTCFullYear();
const lastDay = (year: number) => Date.UTC(year, 11, 31) / 864e5;
export function datedReturn(list: Dated[]): Return {
  const flows = list.filter((f) => f.amount !== 0).sort((a, b) => a.day - b.day), first = flows[0]?.day ?? 0, last = flows.at(-1)?.day ?? 0;
  const paid = flows.reduce((s, f) => s + Math.max(0, -f.amount), 0), received = flows.reduce((s, f) => s + Math.max(0, f.amount), 0);
  const timed = flows.map((f): Flow => ({ t: (f.day - first) / YEAR, amount: f.amount })), found = last > first ? rateOf(timed) : undefined, rows: Parameters<typeof cast>[0] = [];
  if (found) for (let y = yearOf(first); y <= yearOf(last); y++) {
    const end = Math.min(last, lastDay(y)), now = flows.filter((f) => f.day <= end && yearOf(f.day) === y);
    rows.push({ label: String(y), paid: now.reduce((s, f) => s + Math.max(0, -f.amount), 0), received: now.reduce((s, f) => s + Math.max(0, f.amount), 0), balance: leftAt(timed, (end - first) / YEAR, found.ratePct) });
  }
  return { ...(found ? { found } : {}), paid, received, gain: received - paid, multiple: paid > 0 ? received / paid : 0, years: cast(rows) };
}
