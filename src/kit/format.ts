/** How figures are written on every page. Rupees with Indian commas; large amounts in lakh and crore, spelt out (never "L" or "Cr"). */
import { inr, words } from '../../engine/util';

export const rs = (n: number) => (n < 0 ? '−₹' : '₹') + inr(Math.abs(Math.round(n)));

/** A figure to so many places with the zeros after the point dropped: 7.10 is 7.1, 10.00 is 10, and 10 stays 10. */
const trimmed = (x: number, places: number) => { const t = x.toFixed(places); return t.includes('.') ? t.replace(/\.?0+$/, '') : t; };

/** ₹43,392 below a lakh; ₹12.35 lakh; ₹1.28 crore; ₹10,000 crore. Trailing zeros dropped: ₹50 lakh, not ₹50.00 lakh. */
export function short(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  const trim = (x: number) => { const [whole, part] = trimmed(x, 2).split('.'); return inr(+whole!) + (part ? '.' + part : ''); };
  if (a >= 9999500) return `${sign}₹${trim(a / 1e7)} crore`;
  if (a >= 99995) return `${sign}₹${trim(a / 1e5)} lakh`;
  return sign + '₹' + inr(Math.round(a));
}

/** 7.1%; a fall with a true minus sign, −2.5%; and never "-0%" for a figure that rounds to nothing. */
export const pct = (n: number, places = 2) => { const t = trimmed(Math.abs(n), places); return `${n < 0 && +t !== 0 ? '−' : ''}${t}%`; };

export function span(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  const ys = y ? `${y} year${y === 1 ? '' : 's'}` : '', ms = m ? `${m} month${m === 1 ? '' : 's'}` : '';
  return [ys, ms].filter(Boolean).join(' ') || '0 months';
}
export const yrs = (y: number) => `${y} year${y === 1 ? '' : 's'}`;

/** "fifty lakh rupees": the read-back under an amount box, so nobody counts zeros. */
export const inWords = (n: number) => (n >= 1000 ? words(Math.round(n)).toLowerCase() + ' rupees' : '');

export const times = (x: number) => `${x.toFixed(x >= 10 ? 1 : 2).replace(/\.?0+$/, '')} times`;

/** A figure with the article it is said with: "a 9%", "an 8.5%", "an ₹80 lakh", "an 11-year". `a` is 'A' where it opens a sentence. */
export const an = (x: string | number, a = 'a') => `${a}${/^[₹−]*(?:8|1[18](?!\d))/.test(`${x}`) ? 'n' : ''} ${x}`;
