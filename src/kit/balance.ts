// Where each block of a calculator's page stands on a desk, chosen when the page is built so that the two columns end
// together. The pages differ too much for one arrangement: one has a single box and seven parts of words, another five
// boxes and two. So the height of each block is reckoned from what is in it (lines of words, rows of a table, boxes),
// every arrangement the page allows is tried, and the most even one is kept. On a phone there is one column, in the
// order the blocks are written, and none of this applies. `scripts/check.mjs` holds the result to a limit in a browser.

/** A block that may stand in more than one place. "top" is beside the boxes, "under" is below the calculator. */
export type Place = 'top-left' | 'top-right' | 'under-left' | 'under-right';
export interface Plan {
  short: Place; working: Place;
  /** How many parts of the words stand beside the sums; the rest run in two columns of their own, split after `split`. */
  beside: number; split: number;
  /** "How this is worked": a block of its own across the page, beside the sums, or beside them with its sources across the page. */
  rules: 'under' | 'beside' | 'split';
}
export interface Blocks { answer: string; boxes: string[]; more: boolean; drawn: boolean; capsule: string; working: string; years: string; quick: string; sections: { h: string; body: string[] }[]; rules: string[]; sources: string[];
  /** Advertisements are on: one stands between the calculator and the working, and one under the sums. */ ads?: boolean }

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
/** The height of each paper sum of a working: a wide column sets them two by two, a narrow one below the other. */
function sumHeights(html: string, wide: boolean): number[] {
  const sums = html.split('<div class="sum">').slice(1), two = wide && sums.length > 1;
  const [name, note] = two ? [23, 30] : wide ? [70, 90] : [31, 40];
  return sums.map((s) => 49 + sum(all(s, /<tr[^>]*>(.*?)<\/tr>/gs).map((r) => {
    const small = r.match(/<small>(.*?)<\/small>/)?.[1], head = (r.match(/<th[^>]*>(.*?)<\/th>/)?.[1] ?? '').replace(/<small>.*<\/small>/, '');
    return 35 + (lines(head, name) - 1) * 20 + (small ? lines(small, note) * 18 : 0);
  })));
}
/** Four paper sums of unequal length are read down, two and two, where that leaves less blank than two rows of two. */
export function readsDown(html: string): boolean {
  const h = sumHeights(html, true);
  if (h.length !== 4) return false;
  const [a, b, c, d] = h as [number, number, number, number];
  return Math.abs(a - b) + Math.abs(c - d) > Math.abs(a + b - c - d) + 40;
}
function workingHeight(html: string, wide: boolean): number {
  const one = sumHeights(html, wide);
  if (wide && readsDown(html)) return Math.max(one[0]! + one[1]!, one[2]! + one[3]!) + 16;
  const rows = wide && one.length > 1 ? one.filter((_, i) => i % 2 === 0).map((h, i) => Math.max(h, one[i * 2 + 1] ?? 0)) : one;
  return sum(rows) + 16 * (rows.length - 1);
}
const tableHeight = (html: string) => {
  const rows = all(html, /<tr([^>]*)>/g).slice(1), linked = /<th scope="row"><a /.test(html);
  return 33 + 44 + rows.filter((r) => !/rest/.test(r)).length * (linked ? 28 : 44) + (rows.some((r) => /rest/.test(r)) ? 56 : 0);
};
const HEAD = 40, GAP = 40;
const prose = (s: { h: string; body: string[] }, perLine: number, perHead: number) =>
  HEAD + (lines(s.h, perHead) - 1) * 28 + sum(s.body.map((p) => lines(p, perLine) * 24.8)) + 13 * (s.body.length - 1);
const stack = (xs: number[], gap = GAP) => { const on = xs.filter((x) => x > 0); return on.length ? sum(on) + gap * (on.length - 1) : 0; };

function heights(b: Blocks) {
  const insight = all(b.answer, /<div class="insight"><p>(.*?)<\/p>/g)[0];
  return {
    answer: (/class="split"/.test(b.answer) ? 312 : 269) + (insight ? Math.min(4, lines(insight, 72)) * 21.5 : 0),
    boxes: 45 + 8 * (b.boxes.length + (b.more ? 1 : 0)) + sum(b.boxes.map(boxHeight)) + (b.more ? 44 : 0),
    shortWide: 83 + lines(b.capsule, 80) * 26.4, shortNarrow: 79 + lines(b.capsule, 45) * 26.4, shortUnder: HEAD + lines(b.capsule, 48) * 26.4,
    workWide: workingHeight(b.working, true), workNarrow: workingHeight(b.working, false),
    years: b.years ? HEAD + tableHeight(b.years) : 0,
    quick: b.quick ? HEAD + 24 + (lines(all(b.quick, /<h2>(.*?)<\/h2>/g)[0] ?? '', 56) - 1) * 28 + tableHeight(b.quick) : 0,
    sections: b.sections.map((s) => prose(s, 52, 32)), sectionsWide: b.sections.map((s) => prose(s, 71, 46)),
    list: HEAD + sum(b.rules.map((r) => lines(r, 46) * 24.8 + 8)),
    rules: HEAD + 47 + 14 + sum(b.rules.map((r) => lines(r, 46) * 24.8 + 2)) + sum(b.sources.map((s) => lines(s + ', read 22 December 2026', 41) * 24.8 + 6)),
  };
}

/** The most even arrangement. A difference in the first view counts for more than one further down. */
export function plan(b: Blocks): Plan {
  const h = heights(b), n = b.sections.length;
  let best: Plan | undefined, least = Infinity;
  const shorts: Place[] = b.drawn ? ['under-left', 'top-left', 'top-right'] : ['top-right', 'under-left', 'top-left'];
  const workings: Place[] = b.drawn || b.ads ? ['under-right', 'under-left'] : ['under-right', 'top-right', 'under-left'];
  for (const short of shorts) for (const working of workings) {
    const left = h.boxes + (short === 'top-left' ? 20 + h.shortNarrow : 0);
    const right = h.answer + (short === 'top-right' ? 20 + h.shortWide : 0) + (working === 'top-right' ? 20 + 98 + h.workWide : 0);
    // The chart takes up what the boxes leave: its bars read well from about 180 to 390 px tall, with 180 of names, year and frame around them.
    const chart = b.drawn ? Math.min(Math.max(left - right, 358), 570) : 0;
    const top = left - right - chart;
    for (let beside = 0; beside <= n; beside++) for (const rules of beside < n ? ['under'] as const : b.sources.length ? ['under', 'beside', 'split'] as const : ['under', 'beside'] as const) {
      const l = stack([short === 'under-left' ? h.shortUnder : 0, working === 'under-left' ? HEAD + h.workNarrow : 0, ...h.sections.slice(0, beside), rules === 'beside' ? h.rules : rules === 'split' ? h.list : 0]);
      const r = stack([working === 'under-right' ? HEAD + h.workWide : 0, h.years, h.quick, b.ads ? 300 : 0]);
      const rest = h.sectionsWide.slice(beside);
      let split = 0, uneven = 0;
      if (rest.length) { uneven = Infinity; for (let s = 1; s <= rest.length; s++) { const d = Math.abs(stack(rest.slice(0, s)) - stack(rest.slice(s))); if (d < uneven) { uneven = d; split = s; } } }
      // Blank on the left under a tall card is met first, so the first view weighs double; the last block's edge is met last.
      const cost = 2 * Math.abs(top) + Math.abs(l - r) + 0.6 * uneven + (working === 'under-left' ? 30 : 0) + (rules === 'under' ? 0 : 20);
      if (cost < least) { least = cost; best = { short, working, beside, split, rules }; }
    }
  }
  return best!;
}
