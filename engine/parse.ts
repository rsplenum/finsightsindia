import { round2 } from './util';

/** Indian-style input: "70 L", "1.2 Cr", "7,00,000"; dates typed as dd-mm-yyyy. Pure — no DOM. */

const UNITS: Record<string, number> = { l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7, crores: 1e7, crs: 1e7, k: 1e3, thousand: 1e3, thousands: 1e3 };

/** Text as people paste it, made plain (EDGE2, UX-49.3): a no-break or thin space, a typographic minus or dash,
 * "Rs.", "INR" or "₹" in front, and "/-", "only" or "rupees" behind, as on a cheque or a sanction letter. */
function plain(s: string): string {
  return s.toLowerCase().replace(/[\u00a0\u2007\u2009\u202f]/g, ' ').replace(/[\u2212\u2013\u2014]/g, '-').trim()
    .replace(/^(-?)\s*(rupees|rs\.?|inr|₹)\s*/, '$1').replace(/(\s*(\/-|\/=|only|rupees))+\s*$/, '').replace(/\.$/, '').trim();
}

/** "1 crore 20 lakh", "2 lakh 50 thousand": each part a smaller unit than the one before it, and each with its unit.
 * A bare figure after a lakh or crore ("2 lakh 50") is not read: it may mean ₹2,00,050 or 2.5 lakh, so the box asks (EDGE2 review). */
function compound(t: string): number | undefined {
  const sign = t.startsWith('-') ? -1 : 1, body = t.replace(/^-\s*/, '').replace(/,/g, '').replace(/\band\b/g, ' ');
  const re = /\s*(\d+(?:\.\d+)?)\s*([a-z]*)\s*/y;
  let at = 0, sum = 0, last = Infinity, parts = 0;
  while (at < body.length) {
    re.lastIndex = at;
    const m = re.exec(body);
    if (!m || m[0].length === 0) return undefined;
    // After "thousand" a bare whole figure under 1,000 is the rupees ("50 thousand and 300"); anywhere else it is not guessed.
    const k = m[2] ? UNITS[m[2]] : last === 1000 && Number.isInteger(Number(m[1])) && Number(m[1]) < 1000 ? 1 : undefined;
    if (k === undefined || k >= last) return undefined;
    sum += Number(m[1]) * k; last = k; parts++; at = re.lastIndex;
  }
  return parts > 1 ? round2(sign * sum) : undefined;
}

/** Parse an amount; `units` allows L / Cr / K suffixes. Returns undefined when the entry is not understood. */
export function parseAmount(s: string, units = true): number | undefined {
  const p = plain(s), t = p.replace(/[,\s]/g, '').replace(/\.$/, '');
  const m = /^(-?(?:\d+\.?\d*|\.\d+))([a-z]*)$/.exec(t);
  if (!m) return units ? compound(p) : undefined;
  const n = Number(m[1]);
  if (!m[2]) return n;
  const k = units ? UNITS[m[2]] : undefined;
  return k === undefined ? undefined : round2(n * k);
}

/** Parse dd-mm-yyyy (also / or . separators) or yyyy-mm-dd to ISO yyyy-mm-dd; undefined when not a real date. */
export function parseDate(s: string): string | undefined {
  const t = s.trim();
  const a = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(t), b = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (!a && !b) return undefined;
  const [y, mo, d] = a ? [+a[3], +a[2], +a[1]] : [+b![1], +b![2], +b![3]];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return undefined;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** ISO yyyy-mm-dd → dd-mm-yyyy for display. */
export const showDate = (iso?: string) => iso ? iso.split('-').reverse().join('-') : '';

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

/** Parse a month: 2026-04 (as a month field gives it), 04-2026, 4/2026, Apr 2026 or April 2026 → '2026-04'; undefined when not understood. */
export function parseMonth(s: string): string | undefined {
  const t = s.trim().toLowerCase();
  let x: RegExpExecArray | null, y: number, m: number;
  if ((x = /^(\d{4})[-/.](\d{1,2})$/.exec(t))) [y, m] = [+x[1], +x[2]];
  else if ((x = /^(\d{1,2})[-/. ](\d{4})$/.exec(t))) [y, m] = [+x[2], +x[1]];
  else if ((x = /^([a-z]{3,9})\.?[-/ ,]*(\d{4})$/.exec(t))) [y, m] = [+x[2], MONTHS.findIndex((n) => n.startsWith(x![1])) + 1];
  else return undefined;
  return m >= 1 && m <= 12 && y >= 1900 && y <= 2200 ? `${y}-${String(m).padStart(2, '0')}` : undefined;
}
