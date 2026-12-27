// Two choices about a desk, made when the page is built, so that nothing is placed by hand: whether the working stands in the
// first view beside the boxes, and where a page's words part into two columns. The height of each block is reckoned from what
// is in it (lines of words, rows of a sum, boxes). On a phone there is one column, in the order the blocks are written, and
// none of this applies. `scripts/check.mjs` holds the result to a limit in a browser.

export interface Plan {
  /** The working beside the boxes, under the answer: only where there is no chart to stand there and the boxes are tall enough. Below the
   * boxes, in their own column: where two or three boxes would stretch hollow beside an answer and its chart, and the working fills the room. */
  working: 'beside' | 'below' | 'under';
  /** Which parts of the words stand in each of their columns, by their place in the list. They are read down the first and then the
   * second; where that leaves one column far longer (three parts of unlike length), a later part moves up under the first. */
  columns: number[][];
}
export interface Blocks { answer: string; boxes: string[]; more: boolean; drawn: boolean; working: string; sections: { h: string; body: string[] }[];
  /** Advertisements are on: one stands between the calculator and all that is under it, the working too. */ ads?: boolean }

const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&[a-z]+;|&#\d+;/g, 'x');
const lines = (s: string, perLine: number) => Math.max(1, Math.ceil(text(s).length / perLine));
const all = (html: string, re: RegExp) => [...html.matchAll(re)].map((m) => m[1] ?? '');
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** One box with its slider, its ready values and its hint. */
function boxHeight(html: string): number {
  const label = all(html, /<(?:label for[^>]*|legend)>(.*?)<\//g)[0] ?? '', hint = all(html, /<p class="hint"[^>]*>(.*?)<\/p>/g)[0];
  const chips = html.split('class="chip"').length - 1, cols = +(html.match(/--cols:(\d+)/)?.[1] ?? 4), rows = Math.ceil(chips / cols);
  return 31 + 23 + (lines(label, 34) - 1) * 20 + (/class="box"/.test(html) ? 46 : 0) + (/type="range"/.test(html) ? 36 : 0) + (rows ? rows * 50 - 6 : 0) + (hint ? lines(hint, 50) * 19 + 5 : 0);
}
/** The height of each paper sum of a working, set two by two. */
function sumHeights(html: string): number[] {
  const sums = html.split('<div class="sum">').slice(1), two = sums.length > 1;
  const [name, note] = two ? [23, 30] : [70, 90];
  return sums.map((s) => 49 + sum(all(s, /<tr[^>]*>(.*?)<\/tr>/gs).map((r) => {
    const small = r.match(/<small>(.*?)<\/small>/)?.[1], head = (r.match(/<th[^>]*>(.*?)<\/th>/)?.[1] ?? '').replace(/<small>.*<\/small>/, '');
    return 35 + (lines(head, name) - 1) * 20 + (small ? lines(small, note) * 18 : 0);
  })));
}
/** Four paper sums of unequal length are read down, two and two, where that leaves less blank than two rows of two. */
export function readsDown(html: string): boolean {
  const h = sumHeights(html);
  if (h.length !== 4) return false;
  const [a, b, c, d] = h as [number, number, number, number];
  return Math.abs(a - b) + Math.abs(c - d) > Math.abs(a + b - c - d) + 40;
}
function workingHeight(html: string): number {
  const one = sumHeights(html);
  if (readsDown(html)) return Math.max(one[0]! + one[1]!, one[2]! + one[3]!) + 16;
  const rows = one.length > 1 ? one.filter((_, i) => i % 2 === 0).map((h, i) => Math.max(h, one[i * 2 + 1] ?? 0)) : one;
  return sum(rows) + 16 * (rows.length - 1);
}
const HEAD = 40, GAP = 40, FAR = 240, CHART = 425, HOLLOW = 220;
const prose = (s: { h: string; body: string[] }) => HEAD + (lines(s.h, 46) - 1) * 28 + sum(s.body.map((p) => lines(p, 71) * 24.8)) + 13 * (s.body.length - 1);
const stack = (xs: number[]) => (xs.length ? sum(xs) + GAP * (xs.length - 1) : 0);

export function plan(b: Blocks): Plan {
  const insight = all(b.answer, /<div class="insight"><p>(.*?)<\/p>/g)[0];
  const answer = (/class="split"/.test(b.answer) ? 312 : 269) + (insight ? Math.min(4, lines(insight, 72)) * 21.5 : 0);
  const boxes = 45 + 8 * (b.boxes.length + (b.more ? 1 : 0)) + sum(b.boxes.map(boxHeight)) + (b.more ? 44 : 0);
  // Beside: the shorter column stretches to the longer, so what counts is how much either has to stretch.
  const beside = Math.abs(boxes - answer - 118 - workingHeight(b.working));
  // Below: the room the boxes leave beside the answer and its chart, against the working in one column with its heading. A chart may
  // grow a little taller to meet it, which a reader gains by; a hollow box is a loss.
  const room = answer + CHART - boxes, below = 20 + 86 + sum(sumHeights(b.working).map((x) => x + 16));
  const working = b.ads ? 'under' : !b.drawn ? (beside < Math.abs(boxes - answer) ? 'beside' : 'under') : room > HOLLOW && below < room + 260 ? 'below' : 'under';
  const h = b.sections.map(prose);
  const every = h.map((_, i) => i);
  if (h.length < 2) return { working, columns: h.length ? [every] : [] };
  const apart = (cols: number[][]) => Math.abs(stack(cols[0]!.map((i) => h[i]!)) - stack(cols[1]!.map((i) => h[i]!)));
  const best = (all: number[][][]) => all.reduce((a, b) => (apart(b) < apart(a) ? b : a));
  const inOrder = best(every.slice(1).map((s) => [every.slice(0, s), every.slice(s)]));
  // Every way to share the parts out with the first of them first, each column in the order they were written.
  const anyWay = Array.from({ length: 2 ** (h.length - 1) - 1 }, (_, bits) => [every.filter((i) => !i || (bits >> (i - 1)) & 1), every.filter((i) => i && !((bits >> (i - 1)) & 1))]);
  return { working, columns: apart(inOrder) > FAR ? best(anyWay) : inOrder };
}
