/** Pure helpers: dates, finance, Indian formatting. No policy here. */
import { parseAmount } from './parse';

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** Completed years and months between two dates (a <= b). */
export function ageYM(dob: string, on: string): { y: number; m: number; totalMonths: number } {
  const a = parseDate(dob), b = parseDate(on);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) months -= 1;
  return { y: Math.floor(months / 12), m: months % 12, totalMonths: months };
}

export function monthsBetween(from: string, to: string): number {
  return ageYM(from, to).totalMonths;
}

export function ymText(totalMonths: number): string {
  const y = Math.floor(totalMonths / 12), m = totalMonths % 12;
  return `${y} Years ${String(m).padStart(2, '0')} Months`;
}

export function addMonths(d: string, n: number): string {
  const x = parseDate(d);
  const t = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + n, x.getUTCDate()));
  return t.toISOString().slice(0, 10);
}

export function fmtDate(d?: string): string {
  if (!d) return '—';
  const [y, m, dd] = d.split('-');
  return `${dd}-${m}-${y}`;
}

/** Monthly-rest EMI (interest compounded monthly). Rounded up to the next rupee. */
export function emi(principal: number, annualPct: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualPct / 1200;
  if (r === 0) return Math.ceil(principal / months);
  const f = Math.pow(1 + r, months);
  return Math.ceil((principal * r * f) / (f - 1));
}

/** Largest principal serviceable by `emiAmount` (inverse of emi, not rounded). */
export function principalFromEmi(emiAmount: number, annualPct: number, months: number): number {
  if (emiAmount <= 0 || months <= 0) return 0;
  const r = annualPct / 1200;
  if (r === 0) return emiAmount * months;
  const f = Math.pow(1 + r, months);
  return (emiAmount * (f - 1)) / (r * f);
}

/** Outstanding after k EMIs paid: of the EMI rounded up to the rupee, or of the EMI given (a running loan's, typed). */
export function outstandingAfter(principal: number, annualPct: number, months: number, k: number, e = emi(principal, annualPct, months)): number {
  const r = annualPct / 1200;
  if (r === 0) return Math.max(0, principal - e * k);
  const f = Math.pow(1 + r, k);
  return Math.max(0, principal * f - (e * (f - 1)) / r);
}

/** Rounded to the paisa, a half away from zero (a hair added against the binary sum's error). */
export const round2 = (x: number) => Math.round(x * 100 + (x >= 0 ? 1e-6 : -1e-6)) / 100;

export const LAKH = 100000;
export const CRORE = 10000000;

/** 12345678.9 -> '1,23,45,678.90' (Indian grouping). */
export function inr(n: number | undefined, decimals = 0): string {
  if (n === undefined || n === null || Number.isNaN(n)) return '—';
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const s = (rest ? rest + ',' : '') + last3 + (dec ? '.' + dec : '');
  return (neg ? '-' : '') + s;
}
export const rs = (n?: number, d = 0) => (n === undefined ? '—' : `₹${inr(n, d)}`);
export const lakhs = (n?: number) => (n === undefined ? '—' : `₹${(n / LAKH).toFixed(2)} Lakhs`);
/** A figure in the fewest characters, for a one-line strip at 11 px (HLP2): ₹37.03 L, ₹1.32 Cr, ₹37k, ₹2.1k, ₹500;
 * a lakh to two places, a crore to two, a thousand to one, trailing zeros dropped, the unit after rounding (99,999 is
 * ₹1 L, 99,99,999 is ₹1 Cr). `sign`: a change, led by + or − (U+2212). For words beside the engine's figures only;
 * a figure a lender reads stays `rs`. */
export function compactRs(n: number, sign = false): string {
  if (!Number.isFinite(n)) throw new Error(`compactRs: ${n} is not a figure.`);
  const a = Math.abs(n), lead = sign ? (n > 0 ? '+' : n < 0 ? '−' : '') : n < 0 ? '−' : '';
  const trim = (v: number, dp: number) => v.toFixed(dp).replace(/\.?0+$/, '');
  const k = Math.round(a / 100) / 10, l = Math.round(a / 1000) / 100, c = Math.round(a / 100000) / 100;
  const body = Math.round(a) < 1000 ? String(Math.round(a)) : k < 100 ? `${trim(k, 1)}k` : l < 100 ? `${trim(l, 2)} L` : `${trim(c, 2)} Cr`;
  return `${lead}₹${body}`;
}

/** Lakh and crore for headings, verdicts and home's intros only (NUM1, D-UX-115); a lender reads full rupees (`rs`).
 * From a lakh, lakh to `places` (two unless given), from a crore, crore to two, trailing zeros dropped; under a lakh the
 * full rupee. A rounded figure says so with "about" unless `about` is false (a page that states its rounding itself).
 * Worked twice: the text is read back by the input parser and must land within half a step of `n`, exact when it says
 * so, or it throws rather than show a figure the two routes disagree on. 12,34,567 → 'about ₹12.35 lakh'. */
export function lakhCrore(n: number, { places = 2, about = true }: { places?: number; about?: boolean } = {}): string {
  if (!Number.isFinite(n)) throw new Error(`lakhCrore: ${n} is not a figure.`);
  const a = Math.abs(n), sign = n < 0 ? '-' : '';
  if (Math.round(a) < LAKH) {
    const exact = Number.isInteger(a);
    return `${about && !exact ? 'about ' : ''}${sign}₹${inr(a)}`;
  }
  // The unit after rounding, so 99,99,999 is a crore, not 100 lakh.
  const inLakh = +(a / LAKH).toFixed(places), crore = inLakh >= 100;
  const unit = crore ? CRORE : LAKH, dp = crore ? 2 : places, step = unit / 10 ** dp;
  const shown = +(a / unit).toFixed(dp), text = `${sign}${inr(shown, dp).replace(/\.?0+$/, '')} ${crore ? 'crore' : 'lakh'}`;
  const back = parseAmount(text.replace(/,/g, ''));
  const exact = back === n;
  if (back === undefined || Math.abs(back - n) > step / 2 + 1e-6) throw new Error(`lakhCrore: ${text} does not read back as ${n}.`);
  return `${about && !exact ? 'about ' : ''}${sign ? '-' : ''}₹${text.replace(/^-/, '')}`;
}
/** Money in a sentence or a headline is `lakhCrore` (UXR2b, ledger UX-51 C13); full rupees (`rs`) only in tables and
 * equations, whose figures must add up by hand. Two amounts set against each other in a sentence ("₹10.004 lakh, more than ₹10 lakh"): lakh or crore, with places
 * added until the two read apart (EQN1: never twins either side of a word or a sign), else every rupee. Rounding keeps
 * the order, so figures that read apart stand on the same side as the exact ones. */
export function saidApart(a: number, b: number): [string, string] {
  const bare = (t: string) => t.replace(/^about /, '');
  for (let places = 2; places <= 5; places++) {
    const x = lakhCrore(a, { places }), y = lakhCrore(b, { places });
    if (a === b || bare(x) !== bare(y)) return [x, y];
  }
  return [rs(a), rs(b)];
}
/** Ratio as a percentage without float noise: 0.55 → '55%', 0.125 → '12.5%'. */
export const pctOf = (ratio: number) => `${+(ratio * 100).toFixed(2)}%`;
export const pct = (n?: number, d = 2) => (n === undefined ? '—' : `${n.toFixed(d)}%`);
/** Two figures set against each other with a sign (EQN1): printed to `d` places, or to as many more (up to six) as it
 * takes for the two to read apart, so a sign never stands between twins: 10.00% > 10.00% reads 10.000% > 9.996%. */
export function apart(a: number, b: number, d = 2, show: (n: number, d: number) => string = (n, k) => n.toFixed(k)): [string, string] {
  let k = d;
  while (k < 6 && a !== b && show(a, k) === show(b, k)) k++;
  return [show(a, k), show(b, k)];
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function two(n: number): string { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
function three(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? ONES[h] + ' Hundred' : '', r ? two(r) : ''].filter(Boolean).join(' and ');
}
/** Indian-system words: 94520000 -> 'Nine Crore Forty Five Lakh Twenty Thousand'. */
export function words(n: number): string {
  n = Math.round(n);
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const cr = Math.floor(n / CRORE); n %= CRORE;
  const lk = Math.floor(n / LAKH); n %= LAKH;
  const th = Math.floor(n / 1000); n %= 1000;
  if (cr) parts.push(words(cr) + ' Crore');
  if (lk) parts.push(two(lk) + ' Lakh');
  if (th) parts.push(two(th) + ' Thousand');
  if (n) parts.push(three(n));
  return parts.join(' ');
}
export const rupeesWords = (n: number) => `Rupees ${words(n)} Only`;

/**
 * The search for the least or the most (docs/TWINS.md, the shared part; Rahul, 28-11-2026): the least x in [lo, hi] at
 * which `ok` holds, `ok` false below it and true from it on. Halved until the range is within `tol` of hi's size, at most
 * 200 times. Undefined when `ok` fails at hi; lo when it holds already there. A new search comes here, never a copy.
 */
export function least(lo: number, hi: number, ok: (x: number) => boolean, tol = 1e-12): number | undefined {
  if (!ok(hi)) return undefined;
  if (ok(lo)) return lo;
  for (let i = 0; i < 200 && hi - lo > tol * Math.max(1, Math.abs(hi)); i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The same search on whole steps: the least whole n in (lo, hi] at which `ok` holds, `ok(lo)` failing and `ok(hi)`
 * holding, both known to the caller (each test may be a whole run of the engine, so neither end is tried again). For the
 * most at which a test holds, search for the least at which it fails and take one less.
 */
export function leastWhole(lo: number, hi: number, ok: (n: number) => boolean): number {
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (ok(mid)) hi = mid; else lo = mid;
  }
  return hi;
}

/**
 * Parts printed to the rupee so they add to their total printed to the rupee (SIM22c; row CAST takes it to every
 * table): each part rounded down, then a rupee each to the parts with the largest remainders until they reach the
 * rounded total, as a lender casting the printed column would check. Parts that no such rounding can serve (a
 * rounded total outside their floors and ceilings) are rounded each alone.
 */
export function castToTotal(parts: number[], total = parts.reduce((t, x) => t + x, 0)): number[] {
  const floors = parts.map((x) => Math.floor(x + 1e-9)), target = Math.round(total);
  let left = target - floors.reduce((t, x) => t + x, 0);
  if (left < 0 || left > parts.length) return parts.map((x) => Math.round(x));
  const out = [...floors];
  for (const i of parts.map((x, i) => ({ i, r: x - floors[i] })).sort((a, b) => b.r - a.r || a.i - b.i).map((x) => x.i)) {
    if (left-- <= 0) break;
    out[i] += 1;
  }
  return out;
}

/**
 * Figures of a run printed to the rupee so that they add up as printed at every step, not only at the end: each is the
 * running total to the rupee, less the running total before it to the rupee. A column cast this way adds to its total to
 * the rupee, and so does every part of it from the top, which is what a year-by-year ledger needs. Each figure is within a
 * rupee of its own unrounded value. (`castToTotal` above keeps more figures at their own rounding but lets the running
 * total drift; a ledger wants the running total right.)
 */
export function castRunning(parts: number[]): number[] {
  let sum = 0, before = 0;
  return parts.map((x) => { sum += x; const now = Math.round(sum + Math.sign(sum) * 1e-9); const out = now - before; before = now; return out; });
}

/**
 * A pure function of loan terms with its answers kept, by the JSON of the terms (PROVE4): a search for the largest loan
 * works the report some hundreds of times, and each run worked the same schedule and its check up to six times. The
 * rows are frozen, so a caller that changed one would throw rather than change the next caller's. Each route keeps its
 * own answers: a kept answer is never another route's.
 */
export function keptBy<A, R extends readonly object[]>(f: (a: A) => R, most = 64): (a: A) => R {
  const kept = new Map<string, R>();
  return (a: A) => {
    // JSON writes NaN, ±Infinity and null alike, and −0 as 0: each keeps its own key here, so terms with a broken figure
    // never take the answer of terms without one.
    const key = JSON.stringify(a, (_k, v) => (typeof v === 'number' && (!Number.isFinite(v) || Object.is(v, -0)) ? `\u0000${Object.is(v, -0) ? '-0' : v}` : v));
    let r = kept.get(key);
    if (r === undefined) {
      r = f(a);
      for (const row of r) Object.freeze(row);
      Object.freeze(r);
      if (kept.size >= most) kept.delete(kept.keys().next().value as string);
      kept.set(key, r);
    }
    return r;
  };
}
