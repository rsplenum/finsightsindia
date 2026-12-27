// What a page settles about a desk when it is built, so that nothing about its size is left to the window, to a script that arrives late or
// to where a slider stands: how close the rows of boxes lie, how tall the output is, whether the boxes print their hints, and how four paper
// sums are set out. `scripts/check.mjs` holds the result in a browser.
import type { Field, Result, Spec, Values } from './types';
import { fromPos, slides } from './render';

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

/** Every case a reader can reach by moving one thing: each slider at eleven places on its track, each choice at each of its answers. */
function* cases(spec: Spec): Generator<Values> {
  const v = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
  yield v;
  for (const f of spec.fields) {
    if (f.options) for (const o of f.options) yield { ...v, [f.id]: o.value };
    else if (slides(f)) for (let p = 0; p <= 10; p++) yield { ...v, [f.id]: fromPos(f, p / 10) };
  }
}
// Heights in pixels of what stands in the output's two halves on a desk (src/styles/global.css), counted in lines.
const lines = (text: string, letters: number) => Math.ceil(text.length / letters);
const answerTall = (r: Result) => 38 + 18 * lines(r.caseLine, 48) + 12 + 20 + 45 + 12 + 31 * r.figures.length + (r.split ? 32 + 22 * r.split.length : 0) + (r.insight ? 29 + 20 * lines(r.insight, 44) : 0);
const barsTall = ({ rows, scale, ledger }: NonNullable<Result['bars']>) => 38 + 34 + 43 * rows.length + 12 * (rows.length - 1) + (scale ? 104 : 0) + (ledger ? 53 + 26 * ledger.rows.length : 0);
const chartTall = (y: NonNullable<Result['years']>) => 38 + 34 + 30 + 112 + 46 + 37 + 31 * (y.head.length - 1);
/** The most a desk's output is ever held open to: with the header and the title over it, it ends well inside a laptop's screen. */
export const OUT_MOST = 496;
/** `tight`: four rows of boxes or more lie closer together. `out`: the output's least height, which is the most any of its cases needs, so it
 * stands still while a slider moves. `assumed`: the boxes are short enough beside it to say what "More options" stands at. */
export function deskOf(spec: Spec): { tight: boolean; out: number; assumed: boolean } {
  const v = Object.fromEntries(spec.fields.map((f) => [f.id, f.value])), rows = rowsOf(spec.fields.filter((f) => !f.more), v), more = spec.fields.filter((f) => f.more && (!f.when || f.when(v))).length;
  let tall = 0;
  for (const c of cases(spec)) {
    const r = spec.compute(c);
    if (!r.problem) tall = Math.max(tall, answerTall(r), r.bars ? barsTall(r.bars) : 0, r.years ? chartTall(r.years) : 0);
  }
  const out = Math.min(OUT_MOST, tall), left = 50 + 143 * rows, strip = 34 + 41 * Math.ceil(Math.min(4, more) / 2);
  return { tight: rows > 3, out, assumed: more > 0 && !spec.compute(v).facts && left + strip <= out + 40 };
}

const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? '');
/** Four paper sums of unequal length are read down, two and two, where that leaves less blank than two rows of two. */
export function readsDown(html: string): boolean {
  const h = html.split('<div class="sum">').slice(1).map((s) => 49 + all(s, /<tr[^>]*>(.*?)<\/tr>/gs).reduce((sum, r) => sum + 35 + (/<small>/.test(r) ? 18 : 0), 0));
  if (h.length !== 4) return false;
  const [a, b, c, d] = h as [number, number, number, number];
  return Math.abs(a - b) + Math.abs(c - d) > Math.abs(a + b - c - d) + 40;
}
