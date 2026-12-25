/** The small graphics of the home page and the family pages, written as plain SVG and HTML strings when the site is built.
 * Each is drawn from a calculator's own worked `Result` and from nothing else: the parts of its answer (`split`), its
 * amounts side by side (`compare`) or its year-by-year rows (`years`). So a graphic cannot say anything its page does not,
 * and no page's script carries this file: it is imported only by pages that are finished before they reach a reader.
 *
 * Marks are SVG; every name and figure beside them is real text, so nothing is read from colour alone and a screen reader
 * meets the same words. Colours come from three classes the stylesheet already has (`bar-0` ink, `bar-1` the family's
 * colour, `bar-2` the quiet third); a coloured card sets those three again for its own surface. */
import type { Result } from './types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n1 = (x: number) => +x.toFixed(1);
type Years = NonNullable<Result['years']>;
const tall = (row: Years['rows'][number]) => row.parts.reduce((s, p) => s + Math.max(0, p), 0);

/** The forms a result can take:
 *  - `compare`: amounts side by side, the one the answer rests on picked out;
 *  - `trend`: one balance over the years, as a line;
 *  - `bars`: the parts of each year stacked, as the page's own chart stacks them;
 *  - `split`: the parts of one whole, as one bar. */
export type Kind = 'compare' | 'trend' | 'bars' | 'split';
const can: Record<Kind, (r: Result) => boolean> = {
  compare: (r) => !!r.compare && r.compare.length >= 2 && r.compare.some((c) => c.value > 0),
  trend: (r) => !!r.years && r.years.rows.length >= 2 && r.years.partLabels.length === 1 && r.years.rows.some((row) => tall(row) > 0),
  bars: (r) => !!r.years && r.years.rows.length >= 2 && r.years.partLabels.length >= 2 && r.years.rows.some((row) => tall(row) > 0),
  split: (r) => !!r.split && r.split.length >= 2 && r.split.reduce((s, p) => s + Math.max(0, p.value), 0) > 0,
};
/** The fewest years worth drawing year by year: under five, the columns say less than the whole they add up to. */
const YEARS_WORTH_DRAWING = 5;
/** The form a result is drawn in where the page does not name one. What a spec states outright (its amounts side by side)
 * comes first; then a balance over time; then the parts of each year, where there are years enough to show a shape (a
 * loan's interest falling, a deposit's growth gathering); then the parts of the answer as one whole. */
export function kindOf(r: Result): Kind | undefined {
  if (r.problem) return undefined;
  if (can.compare(r)) return 'compare';
  if (can.trend(r)) return 'trend';
  if (can.bars(r) && (r.years!.rows.length >= YEARS_WORTH_DRAWING || !can.split(r))) return 'bars';
  return can.split(r) ? 'split' : undefined;
}

/** A part's name, short enough for a key: where a name explains itself before a colon ("Set aside for you: PF and
 * gratuity"), the key takes what follows it. */
const keyName = (label: string) => { const at = label.indexOf(': '); return at < 0 ? label : label.charAt(at + 2).toUpperCase() + label.slice(at + 3); };

/** The parts of one whole as shares of a bar `width` wide with `gap` between them. A part too small to see is drawn at
 * `least`, taken from the others in proportion, so a tax of ₹2,400 in ₹12 lakh still shows as a sliver; the key beside
 * the bar carries the true figures. */
export function shares(values: number[], width: number, gap: number, least: number): { x: number; w: number }[] {
  const some = values.map((v) => Math.max(0, v)), live = some.filter((v) => v > 0).length;
  const room = width - gap * Math.max(0, live - 1), total = some.reduce((s, v) => s + v, 0);
  let w = some.map((v) => (v > 0 ? (v / total) * room : 0));
  const small = w.map((x) => x > 0 && x < least), lift = w.reduce((s, x, i) => s + (small[i] ? least - x : 0), 0), rest = w.reduce((s, x, i) => s + (small[i] || !x ? 0 : x), 0);
  if (lift > 0 && rest > lift) w = w.map((x, i) => (small[i] ? least : x > 0 ? x - (lift * x) / rest : 0));
  let x = 0;
  return w.map((wi) => { const at = { x, w: wi }; if (wi > 0) x += wi + gap; return at; });
}

const splitRects = (r: Result, W: number, H: number, gap: number, least: number, y = 0, rx = 0) =>
  shares(r.split!.map((p) => p.value), W, gap, least).map((s, i) => (s.w > 0 ? `<rect class="bar-${Math.min(i, 2)}" x="${n1(s.x)}" y="${y}" width="${n1(s.w)}" height="${H}"${rx ? ` rx="${rx}"` : ''}/>` : '')).join('');

/** The rows a plot of the years draws: all of them, or, where there are more than `most`, that many spread evenly with the
 * first and the last kept. */
const sample = (y: Years, most: number) => {
  const n = y.rows.length;
  if (n <= most) return y.rows.map((row, i) => ({ row, i }));
  return Array.from({ length: most }, (_, k) => { const i = Math.round((k * (n - 1)) / (most - 1)); return { row: y.rows[i]!, i }; });
};

/** One balance over the years: a line on a faint wash, with a dot where the page's chart points (the year the money runs
 * out) or else at the last year. A plot is stretched to its card's width, so the line keeps its own thickness
 * (non-scaling) and the dot is a line of no length with round ends, which stays a circle however the plot is stretched. */
function trendSvg(y: Years, W: number, H: number, stroke: number, dot: number): string {
  const top = Math.max(...y.rows.map(tall)), n = y.rows.length, pad = dot + 1;
  const px = (i: number) => pad + (i * (W - 2 * pad)) / (n - 1), py = (v: number) => H - 1 - (Math.max(0, v) / top) * (H - 1 - pad);
  const pts = y.rows.map((row, i) => `${n1(px(i))},${n1(py(tall(row)))}`);
  const at = y.mark && y.rows[y.mark.row] ? y.mark.row : n - 1;
  return `<path class="g-wash" d="M${n1(px(0))},${H - 1}L${pts.join('L')}L${n1(px(n - 1))},${H - 1}Z"/>` +
    `<path class="g-line" d="M${pts.join('L')}" stroke-width="${stroke}"/>` +
    `<path class="g-ring" d="M${n1(px(at))},${n1(py(tall(y.rows[at]!)))}h0.01" stroke-width="${2 * dot + (dot > 2 ? 4 : 2)}"/>` +
    `<path class="g-dot${y.mark?.tone === 'bad' ? ' bad' : ''}" d="M${n1(px(at))},${n1(py(tall(y.rows[at]!)))}h0.01" stroke-width="${2 * dot}"/>`;
}

/** The parts of each year, stacked: the page's own chart, small. Each year has an equal share of the width; a column is
 * never wider than `thick`, so a few years stand apart as columns and do not swell into blocks. Each part is one path
 * for all its years, which is a third of the markup of a rectangle for each. */
function barsSvg(y: Years, W: number, H: number, most: number, gap: number, split: number, thick = W): string {
  const rows = sample(y, most), n = rows.length, top = Math.max(...y.rows.map(tall));
  const slot = (W + gap) / n, bw = Math.min(thick, slot - gap);
  const d: string[] = [];
  rows.forEach(({ row }, c) => {
    let up = H;
    const x = c * slot + (slot - gap - bw) / 2;
    row.parts.forEach((p, k) => {
      const h = (Math.max(0, p) / top) * H; up -= h;
      // The surface shows between two parts of a column: the upper part gives up the gap.
      const cut = k > 0 && h > split * 2 ? split : 0, s = Math.min(k, 2);
      if (h > 0.2) d[s] = (d[s] ?? '') + `M${n1(x)} ${n1(up)}h${n1(bw)}v${n1(h - cut)}h${-n1(bw)}z`;
    });
  });
  return d.map((path, s) => (path ? `<path class="bar-${s}" d="${path}"/>` : '')).join('');
}

/** A graphic 44 by 14, for the end of a row on a board: no words of its own, since the row's name, case and answer stand
 * beside it. */
export function glyph(r: Result): string {
  const kind = kindOf(r), W = 44, H = 14;
  if (!kind) return '';
  let marks = '';
  if (kind === 'split') marks = splitRects(r, W, 6, 1.5, 2, 4, 1);
  else if (kind === 'trend') marks = trendSvg(r.years!, W, H, 1.5, 2);
  else if (kind === 'bars') marks = barsSvg(r.years!, W, H, 11, 1.5, 0);
  else {
    const c = r.compare!, top = Math.max(...c.map((x) => x.value)), gap = 2, h = (H - gap * (c.length - 1)) / c.length;
    marks = c.map((x, i) => `<rect class="bar-${x.on ? 0 : 1}" x="0" y="${n1(i * (h + gap))}" width="${n1(Math.max(1.5, (Math.max(0, x.value) / top) * W))}" height="${n1(h)}" rx="1"/>`).join('');
  }
  return `<svg class="glyph" data-kind="${kind}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${marks}</svg>`;
}

const key = (items: { cls: string; label: string; shown?: string }[]) =>
  `<ul class="fig-key">` + items.map((p) => `<li><i class="${p.cls}"></i>${esc(p.label)}${p.shown ? ` <b>${esc(p.shown)}</b>` : ''}</li>`).join('') + `</ul>`;

export interface FigureOptions {
  /** The form, where the page wants one the result would not be drawn in by default. */
  kind?: Kind;
  /** A big graphic stands on a coloured card: taller plots, the years named at each end. */
  big?: boolean;
  /** Say each part's figure in the key (the hero's bar, the coloured cards). A plain card's answer stands right under its
   * graphic, so its key gives names alone. */
  values?: boolean;
}

/** A graphic with its key: the marks as SVG, the names (and figures) as text beside them. */
export function figure(r: Result, o: FigureOptions = {}): string {
  const kind = o.kind && can[o.kind](r) && !r.problem ? o.kind : kindOf(r);
  if (!kind) return '';
  const wrap = (body: string) => `<div class="fig fig-${kind}${o.big ? ' big' : ''}">${body}</div>`;
  if (kind === 'split') {
    const W = 1000;
    return wrap(`<svg class="fig-bar" viewBox="0 0 ${W} 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">${splitRects(r, W, 10, 7, 12)}</svg>` +
      key(r.split!.map((p, i) => ({ cls: `bar-${Math.min(i, 2)}`, label: keyName(p.label), shown: o.values ? p.shown : undefined }))));
  }
  if (kind === 'compare') {
    const c = r.compare!, top = Math.max(...c.map((x) => x.value));
    return wrap(`<ul class="cmp">` + c.map((x) =>
      `<li${x.on ? ' class="on"' : ''}><span>${esc(x.label)}</span><b>${esc(x.shown)}</b>` +
      `<svg viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="bar-${x.on ? 0 : 1}" width="${n1(Math.max(6, (Math.max(0, x.value) / top) * 1000))}" height="10"/></svg></li>`).join('') + `</ul>`);
  }
  const y = r.years!, W = o.big ? 320 : 240, H = o.big ? 92 : 40, first = y.rows[0]!.label, last = y.rows[y.rows.length - 1]!.label;
  const ends = `<p class="fig-ends"><span>${esc(y.head[0]!)} ${esc(first)}</span><span>${esc(y.head[0]!)} ${esc(last)}</span></p>`;
  const plot = (marks: string) => `<svg class="fig-plot" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${marks}<path class="g-base" d="M0,${H - 0.5}H${W}"/></svg>`;
  if (kind === 'trend') {
    const note = y.mark && y.rows[y.mark.row] ? y.mark.note : `${y.partLabels[0]!}, ${y.head[0]!.toLowerCase()} ${first} to ${last}`;
    return wrap(plot(trendSvg(y, W, H, o.big ? 2.5 : 2, o.big ? 5 : 4)) + (o.big ? ends : '') + key([{ cls: `g-dot${y.mark?.tone === 'bad' ? ' bad' : ''}`, label: note }]));
  }
  return wrap(plot(barsSvg(y, W, H - 1, o.big ? 30 : 24, o.big ? 3 : 2, o.big ? 1.5 : 1, W / 9)) + (o.big ? ends : '') +
    key(y.partLabels.map((label, k) => ({ cls: `bar-${Math.min(k, 2)}`, label }))));
}

/** A card's line parted at its colon: the case, then its answer, which opens a line of its own and so takes a capital.
 * Every card has both; the build stops on one that does not, so no card is left with a blank. */
export function parted(slug: string, line: string): [string, string] {
  const at = line.indexOf(': ');
  if (at < 1 || at + 2 >= line.length) throw new Error(`${slug}: its card must read "case: answer", but reads "${line}"`);
  return [line.slice(0, at), line.charAt(at + 2).toUpperCase() + line.slice(at + 3)];
}

/** Words with each figure tied to its unit, so a line never parts "₹60" from "lakh" or "20" from "years". */
export const tied = (s: string) => s.replace(/(\d) (?=(?:years?|months?|days?|times|lakh|crore|LPA)(?![a-z]))/g, '$1\u00a0');

/** A calculator's name with its tax year kept whole, so "2026-27" never parts at its hyphen: the odd pieces are the years. */
export const named = (name: string) => name.split(/(FY \d{4}-\d{2})/);
