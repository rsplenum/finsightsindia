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
const answerTall = (r: Result) => 48 + 18 * lines(r.caseLine, 46) + 12 + 20 + 54 + 12 + 34 * r.figures.length + (r.split ? 32 + 23 * r.split.length : 0) + (r.insight ? 29 + 20 * lines(r.insight, 42) : 0);
const barsTall = ({ rows, scale, ledger }: NonNullable<Result['bars']>) => 48 + 34 + 43 * rows.length + 12 * (rows.length - 1) + (scale ? 104 : 0) + (ledger ? 53 + 26 * ledger.rows.length : 0);
const chartTall = (y: NonNullable<Result['years']>) => 48 + 34 + 30 + 176 + 46 + 37 + 33 * (y.head.length - 1);
// What one row of boxes takes under each spacing (the same figures as .calc and .calc.tight in global.css): its edges and its name, the box, the slider,
// a row of ready values, the room over them, and the gap under the row.
const ROWS = { normal: [54, 44, 28, 38, 4, 8], tight: [45, 42, 24, 34, 2, 6] } as const;
/** How tall the boxes' card is with "More options" shut, over the rows a reader sees as the page opens. */
function boxesTall(main: Field[], kind: keyof typeof ROWS, hints: boolean): number {
  const [edge, box, slide, chip, over, gap] = ROWS[kind], tall: number[] = [];
  let open = false;
  for (const f of main) {
    const hint = f.hint && hints ? 6 + 17 * lines(f.hint, f.half ? 28 : 66) : 0;
    // Four ready values under half a row stand two by two (global.css).
    const chips = over + chip + (f.half && (f.chips ?? f.options)?.length === 4 ? chip + 6 : 0);
    const h = edge + hint + (f.options ? chips : box + (slides(f) ? slide : 0) + (f.chips?.length ? chips : 0));
    if (f.half && open) { tall[tall.length - 1] = Math.max(tall.at(-1)!, h); open = false; } else { tall.push(h); open = !!f.half; }
  }
  return (kind === 'tight' ? 46 : 54) + tall.reduce((sum, h) => sum + h, 0) + gap * (tall.length - 1);
}
/** The least a desk's two cards are held open to, and the most the output asks for of itself. A taller screen lets both grow, to 580 (--desk-h in global.css). */
export const DESK_LEAST = 504, DESK_MOST = 580;
const MORE = 44; // the line "More options", at the foot of the boxes' card
/** `tight`: more boxes than fit with their full room lie a little closer together; `roomy`: two rows or fewer, whose answer is set larger. `out`: the least height of both cards, which is what the
 * taller of them needs over all its cases, so neither moves while a slider does and the two end level. `assumed`: there is room to say what "More options" stands at. */
export function deskOf(spec: Spec): { tight: boolean; roomy: boolean; out: number; assumed: boolean } {
  const v = Object.fromEntries(spec.fields.map((f) => [f.id, f.value])), shown = (f: Field) => !f.when || f.when(v), main = spec.fields.filter((f) => !f.more && shown(f)), more = spec.fields.filter((f) => f.more && shown(f)).length;
  let tall = 0;
  for (const c of cases(spec)) {
    const r = spec.compute(c);
    if (!r.problem) tall = Math.max(tall, answerTall(r), r.bars ? barsTall(r.bars) : 0, r.years ? chartTall(r.years) : 0);
  }
  const hints = hintsShow(main, v), facts = spec.compute(v).facts, foot = more ? MORE : 0, strip = 34 + 41 * Math.ceil(Math.min(4, more) / 2);
  const held = facts ? 34 + 41 * Math.ceil(facts.rows.length / 2) : 0, tight = boxesTall(main, 'normal', hints) + held + foot > DESK_MOST, kind = tight ? 'tight' : 'normal';
  const assumed = more > 0 && !facts && boxesTall(main, kind, hints) + strip + foot <= DESK_LEAST, roomy = !tight && rowsOf(main, v) <= 2;
  const left = boxesTall(main, kind, hints) + held + (assumed ? strip : 0) + foot;
  return { tight, roomy, out: Math.max(DESK_LEAST, Math.min(DESK_MOST, tall), left), assumed };
}

const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? '');
/** Four paper sums of unequal length are read down, two and two, where that leaves less blank than two rows of two. */
export function readsDown(html: string): boolean {
  const h = html.split('<div class="sum">').slice(1).map((s) => 49 + all(s, /<tr[^>]*>(.*?)<\/tr>/gs).reduce((sum, r) => sum + 35 + (/<small>/.test(r) ? 18 : 0), 0));
  if (h.length !== 4) return false;
  const [a, b, c, d] = h as [number, number, number, number];
  return Math.abs(a - b) + Math.abs(c - d) > Math.abs(a + b - c - d) + 40;
}
