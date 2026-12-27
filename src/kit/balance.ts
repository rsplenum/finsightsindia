// Two choices about a desk, made when the page is built: whether each box prints its hint or keeps it behind a small "i", so that the whole
// calculator stays on one laptop screen; and how four paper sums are set out. `scripts/check.mjs` holds the result in a browser.
import type { Field, Values } from './types';

/** Rows of boxes on a desk: two halves side by side make one. */
export function rowsOf(main: Field[], v: Values): number {
  let rows = 0, open = false;
  for (const f of main) {
    if (f.when && !f.when(v)) continue;
    if (f.half && open) { open = false; continue; }
    rows++; open = !!f.half;
  }
  return rows;
}
/** One row or two leaves room for the hints in full. */
export const hintsShow = (main: Field[], v: Values) => rowsOf(main, v) <= 2;

const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? '');
/** Four paper sums of unequal length are read down, two and two, where that leaves less blank than two rows of two. */
export function readsDown(html: string): boolean {
  const h = html.split('<div class="sum">').slice(1).map((s) => 49 + all(s, /<tr[^>]*>(.*?)<\/tr>/gs).reduce((sum, r) => sum + 35 + (/<small>/.test(r) ? 18 : 0), 0));
  if (h.length !== 4) return false;
  const [a, b, c, d] = h as [number, number, number, number];
  return Math.abs(a - b) + Math.abs(c - d) > Math.abs(a + b - c - d) + 40;
}
