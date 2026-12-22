/** How figures are written on every page. Rupees with Indian commas; large amounts in lakh and crore, spelt out (never "L" or "Cr"). */
import { inr, words } from '../../engine/util';

export const rs = (n: number) => (n < 0 ? '−₹' : '₹') + inr(Math.abs(Math.round(n)));

/** ₹43,392 below a lakh; ₹12.35 lakh; ₹1.28 crore. Trailing zeros dropped: ₹50 lakh, not ₹50.00 lakh. */
export function short(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  const trim = (x: number) => x.toFixed(2).replace(/\.?0+$/, '');
  if (a >= 9999500) return `${sign}₹${trim(a / 1e7)} crore`;
  if (a >= 99995) return `${sign}₹${trim(a / 1e5)} lakh`;
  return sign + '₹' + inr(Math.round(a));
}

export const pct = (n: number, places = 2) => `${n.toFixed(places).replace(/\.?0+$/, '')}%`;

export function span(months: number): string {
  const y = Math.floor(months / 12), m = months % 12;
  const ys = y ? `${y} year${y === 1 ? '' : 's'}` : '', ms = m ? `${m} month${m === 1 ? '' : 's'}` : '';
  return [ys, ms].filter(Boolean).join(' ') || '0 months';
}
export const yrs = (y: number) => `${y} year${y === 1 ? '' : 's'}`;

/** "fifty lakh rupees": the read-back under an amount box, so nobody counts zeros. */
export const inWords = (n: number) => (n >= 1000 ? words(Math.round(n)).toLowerCase() + ' rupees' : '');

export const times = (x: number) => `${x.toFixed(x >= 10 ? 1 : 2).replace(/\.?0+$/, '')} times`;
