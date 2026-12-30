/** The answer's HTML, as plain strings. The build calls these to write the page; the browser calls the same functions when a
 * figure changes. One renderer, so the page before script and the page after it cannot differ. Every string comes from our
 * own code or from numbers: nothing the reader types is ever written back as HTML.
 *
 * Nothing here knows a country. Wherever a part writes money (a sign, commas, lakh and crore, an amount in words, the line
 * over a table) it asks the page's `LocaleConfig`, which is India's unless the page says otherwise (`locale.ts`). */
import type { Field, QuickTable, Result, Values } from './types';
import { IN_LOCALE, moneyHead, type LocaleConfig } from './locale';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function answerHtml(r: Result): string {
  if (r.problem) return `<p class="problem">${esc(r.problem)}</p>`;
  const total = r.split?.reduce((s, p) => s + Math.max(0, p.value), 0) ?? 0;
  const split = r.split && total > 0
    ? `<div class="split" role="img" aria-label="${esc(r.split.map((p) => `${p.label} ${p.shown}`).join(', '))}">` +
      r.split.map((p, i) => `<span class="split-${i}" style="flex:${Math.max(0, p.value) / total}"></span>`).join('') + `</div>` +
      `<ul class="split-key">` + r.split.map((p, i) => `<li><i class="split-${i}"></i>${esc(p.label)} <b>${esc(p.shown)}</b></li>`).join('') + `</ul>`
    : '';
  // A long name over the figure leaves the phone's card room for the copy button's picture alone (data-long); one too long for a phone's line gives
  // way there to its short form.
  const name = r.headline.label, short = name.length > 38 && r.headline.brief ? r.headline.brief : '';
  // The headline is told its own length and its unit's, so the page can set the figure as large as one line of a phone
  // allows with the unit still beside it: the two are one piece and never part.
  return (
    `<p class="case">${esc(held(r.caseLine))}</p><div class="ans-row">` +
    `<p class="headline"${(short || name).length > 27 ? ' data-long' : ''}><span class="headline-label">${short ? `<span class="whole">${esc(name)}</span><span class="brief" aria-hidden="true">${esc(short)}</span>` : esc(name)}</span>` +
    `<span class="headline-fig" style="--n:${Math.max(6, r.headline.value.length)};--u:${r.headline.unit?.length ?? 0}"><strong class="headline-value">${esc(r.headline.value)}</strong>${r.headline.unit ? `<span class="headline-unit">${esc(r.headline.unit)}</span>` : ''}</span></p>` +
    `<dl class="figures">` + r.figures.map((f) => `<div><dt>${esc(f.label)}</dt><dd${f.tone ? ` class="${f.tone}"` : ''}>${esc(f.value)}</dd></div>`).join('') + `</dl></div>` +
    split +
    // One sentence of 98 characters at most (tests/copy.test.ts), so it is whole on two lines of a phone and is never cut.
    (r.insight ? `<div class="insight"><p>${esc(held(r.insight))}</p></div>` : '')
  );
}

export function workingHtml(r: Result, L: LocaleConfig = IN_LOCALE): string {
  if (r.problem) return '';
  return r.working.map((b) =>
    `<div class="sum"><h3>${esc(b.title)}</h3><table>` +
    b.lines.map((l) => `<tr${l.op === '=' ? ' class="total"' : ''}><td class="op">${l.op ?? ''}</td><th scope="row">${esc(held(l.label, L))}${l.note ? `<small>${esc(held(l.note, L))}</small>` : ''}</th><td class="num">${esc(l.value)}</td></tr>`).join('') +
    `</table></div>`).join('');
}

/** A round figure at or just above the tallest bar, so the chart's scale reads as plain amounts: ₹0, half, the top. */
export function roundUp(x: number): number {
  if (!(x > 0)) return 1;
  const unit = Math.pow(10, Math.floor(Math.log10(x)));
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((m) => m * unit >= x * (1 - 1e-9)) ?? 10) * unit;
}

type Years = NonNullable<Result['years']>;
const tall = (row: Years['rows'][number]) => row.parts.reduce((s, p) => s + Math.max(0, p), 0);

/** The year a chart points out: the one the page names (the year the money runs out), or else the year a single balance
 * stands highest, when that is neither the first year nor the last (a balance that rises and then falls). */
export function marked(y: Years, L: LocaleConfig = IN_LOCALE): { row: number; note: string; tone?: 'bad' } | undefined {
  if (y.mark && y.rows[y.mark.row]) return y.mark;
  if (y.partLabels.length !== 1 || y.rows.length < 3) return undefined;
  const tops = y.rows.map(tall), top = Math.max(...tops), row = tops.indexOf(top);
  if (row === 0 || row === y.rows.length - 1 || top <= 0) return undefined;
  return { row, note: `Highest in year ${y.rows[row]!.label}: ${L.compact(top)}` };
}

/** One year's figures in words, under the chart: the same cells as that year's row in the table. */
export function readoutHtml(y: Years, i: number, L: LocaleConfig = IN_LOCALE): string {
  const row = y.rows[i];
  if (!row) return '';
  const unit = moneyHead(L);
  // On a phone the same year is one line over the bars: what each part of its bar stands for, in the parts' own colours.
  const line = `<p class="at"><strong>${esc(y.head[0]!)} ${esc(row.label)}</strong>` + row.parts.map((p, k) => `<span><i class="split-${k}"></i>${esc(held(L.compact(Math.round(p)), L))}</span>`).join('') + '</p>';
  return line + `<b>${esc(y.head[0]!)} ${esc(row.label)}</b><dl>` + row.cells.map((c, k) => {
    const h = y.head[k + 1] ?? '';
    return c === '' ? '' : `<div><dt>${esc(h.replace(unit, ''))}</dt><dd>${esc(unit.test(h) ? c.replace(/^(−?)/, `$1${L.currency.symbol}`) : c)}</dd></div>`;
  }).join('') + `</dl>`;
}

/** Stacked bars, one per year, drawn as SVG with no library. A scale at the left says what the heights mean; one year is
 * picked out and its figures said in words under the bars, and a tap, a pointer or the arrow keys pick another. The table
 * under the chart carries every year as text. */
export function chartHtml(r: Result, L: LocaleConfig = IN_LOCALE): string {
  const y = r.years;
  if (r.problem || !y || !y.rows.length) return '';
  const W = 640, H = 220, n = y.rows.length, pad = n > 40 ? 2 : 4;
  const top = roundUp(Math.max(...y.rows.map(tall), 1));
  // A few years would make a slab of each bar, so a bar is never wider than an eighth of the chart: it stands in the middle of its year.
  const slot = (W + pad) / n, bw = Math.min(slot - pad, W / 8);
  const mark = marked(y, L), at = mark?.row ?? n - 1;
  const bars = y.rows.map((row, i) => {
    let up = H;
    const x = i * slot + (slot - pad - bw) / 2;
    const stack = row.parts.map((p, k) => {
      const h = (Math.max(0, p) / top) * H; up -= h;
      return h > 0 ? `<rect class="bar-${k}" x="${x.toFixed(1)}" y="${up.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>` : '';
    }).join('');
    // The whole column takes the tap, so a short bar is as easy to pick as a tall one.
    return `<g data-i="${i}"${i === at ? ' class="on"' : ''}${mark && i === mark.row ? ` data-mark="${mark.tone ?? 'peak'}"` : ''}>` +
      `<rect class="hit" x="${Math.max(0, i * slot - pad / 2).toFixed(1)}" y="0" width="${slot.toFixed(1)}" height="${H}"/>${stack}</g>`;
  }).join('');
  const lines = [0, H / 2, H].map((v) => `<line x1="0" x2="${W}" y1="${v}" y2="${v}"/>`).join('');
  const key = y.partLabels.map((l, k) => `<li><i class="split-${k}"></i>${esc(l)}</li>`).join('');
  return `<figure class="chart" tabindex="0" role="group" aria-label="${esc(y.partLabels.join(' and '))}, year by year. The left and right arrow keys read each year; the table below has every year.">` +
    `<div class="plot"><div class="axis" aria-hidden="true"><span>${esc(L.compact(top))}</span><span>${esc(L.compact(top / 2))}</span><span>${esc(L.money(0))}</span></div>` +
    `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${y.partLabels.map((_, k) => `<linearGradient id="lit-${k}" x1="0" y1="0" x2="0" y2="1"><stop class="stop-${k}" offset="0"/><stop class="stop-${k}" offset="1" stop-opacity=".72"/></linearGradient>`).join('')}</defs><g class="rules">${lines}</g>${bars}</svg>` +
    `<div class="ends"><span>${esc(y.rows[0]!.label)}</span><ul class="split-key">${key}</ul><span>${n > 1 ? esc(y.rows[n - 1]!.label) : ''}</span></div></div>` +
    (mark ? `<p class="mark${mark.tone ? ' ' + mark.tone : ''}">${esc(mark.note)}</p>` : '') +
    `<figcaption class="readout" data-readout aria-live="polite">${readoutHtml(y, at, L)}</figcaption></figure>`;
}

/** What the boxes under "More options" stand at, for a page whose main boxes leave room to say it: nothing the sum takes is out of sight. */
const chosen = (f: Field, v: Values) => f.options?.find((o) => o.value === v[f.id])?.label;
export const assumed = (fields: Field[], v: Values, L: LocaleConfig = IN_LOCALE): NonNullable<Result['facts']> => ({ title: 'Assumed, change under More options',
  rows: fields.filter((f) => f.more && (!f.when || f.when(v))).slice(0, 4).map((f) => [f.label, chosen(f, v) ?? sayValue(f, v[f.id]!, L)]) });
/** Every box a reader can see and its figure in full, for the printed sheet: the case the answer on the paper is for. */
export const inputsHtml = (fields: Field[], v: Values, L: LocaleConfig = IN_LOCALE) => fields.filter((f) => !f.when || f.when(v)).map((f) => `<tr><th scope="row">${esc(f.label)}</th><td>${esc(chosen(f, v) ?? (f.kind === 'rupees' ? L.money(v[f.id]!) : sayValue(f, v[f.id]!, L)))}</td></tr>`).join('');
/** The short facts under the boxes. */
export const factsHtml = (r: Pick<Result, 'facts' | 'problem'>) => (r.facts && !r.problem ? `<h3>${esc(r.facts.title)}</h3><dl>` + r.facts.rows.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join('') + '</dl>' : '');

/** Where a table says its rupees. A column of figures is in rupees when its heading ends "(₹)" or each of its figures
 * carries the sign itself; the first column is the row's name and says its own unit ("₹30,000", "8%", "10 years").
 *  - 'over': every column of figures is in rupees, so the sign is said once, in a line over the table ("All amounts in
 *    ₹"), and in no heading: four columns of figures then fit a small phone.
 *  - 'heads': rupees stand beside a rate, a time or a count, so no line speaks for the whole table; each rupee column
 *    says "(₹)" in its own heading, as the others say "(%)" or "(months)".
 *  - 'none': the table has no rupee column.
 * `rows` are the body's cells as printed, the first column included. */
export function rupeesSaid(head: string[], rows: string[][], L: LocaleConfig = IN_LOCALE): 'over' | 'heads' | 'none' {
  const RUPEES = moneyHead(L);
  if (!head.some((h, j) => j && RUPEES.test(h))) return 'none';
  // A table in rupees and paise says so in its headings: a figure with a decimal point under a line far above it could be a rate.
  if (head.some((h, j) => j && RUPEES.test(h) && rows.some((r) => /\d\.\d/.test(r[j] ?? '')))) return 'heads';
  const figures = (j: number) => rows.map((r) => r[j] ?? '').filter((c) => /\d/.test(c));
  return head.every((h, j) => !j || RUPEES.test(h) || figures(j).every((c) => c.includes(L.currency.symbol))) ? 'over' : 'heads';
}

/** A table in its frame, with its rupees said as `rupeesSaid` rules. A table still wider than its frame scrolls sideways
 * inside it: its first column stays in place, its right edge fades while more lies beyond it, and the line over it says
 * so (src/kit/shell.ts sets the three). A heading's "(₹)" never parts from the word before it. */
function tableHtml(L: LocaleConfig, label: string, cls: string, head: string[], rows: string[][], body: string, foot = '', caption = ''): string {
  const RUPEES = moneyHead(L), said = rupeesSaid(head, rows, L), over = said === 'over';
  const th = (h: string) => (RUPEES.test(h) ? esc(h.replace(RUPEES, '')) + (over ? '' : `&nbsp;(${L.currency.symbol})`) : esc(h));
  return `<div class="tbl" data-tbl><p class="tbl-note">${over ? `<span>${L.tableCaption}</span>` : ''}<span class="swipe" aria-hidden="true"><span class="touch">Swipe</span><span class="mouse">Scroll</span> across for all columns →</span></p>` +
    `<div class="tbl-box"><div class="scroller" tabindex="0" role="region" aria-label="${esc(label)}${over ? `, ${L.tableSaid}` : ''}"><table class="${cls}${head.length > 4 ? ' many' : ''}">${caption ? `<caption>${esc(caption)}</caption>` : ''}<thead><tr>` +
    head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${th(h)}</th>`).join('') + `</tr></thead><tbody>${body}</tbody>${foot}</table></div></div></div>`;
}

/** A long table opens short: the first five years, every fifth year, the year the chart points out and the last. */
const SHORT_FROM = 10;
export const milestone = (i: number, n: number, mark?: number) => i < 5 || (i + 1) % 5 === 0 || i === n - 1 || i === mark;

export function yearsHtml(r: Result, L: LocaleConfig = IN_LOCALE): string {
  const y = r.years;
  if (r.problem || !y) return '';
  const n = y.rows.length, long = n > SHORT_FROM, mark = marked(y, L)?.row;
  // Without script every row shows. With it, the rows between the milestones wait behind one button, and a double rule
  // marks each place where years are left out.
  const cls = (i: number) => !long ? '' : milestone(i, n, mark) ? (i > 0 && !milestone(i - 1, n, mark) ? ' class="gap"' : '') : ' class="rest"';
  return tableHtml(L, 'Year by year', `grid${long ? ' long' : ''}`, y.head, y.rows.map((row) => [row.label, ...row.cells]),
    y.rows.map((row, i) => `<tr${cls(i)}><th scope="row">${esc(row.label)}</th>` + row.cells.map((c) => `<td class="num">${esc(c)}</td>`).join('') + `</tr>`).join(''),
    y.foot ? `<tfoot><tr>` + y.foot.map((c, i) => (i ? `<td class="num">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('') + `</tr></tfoot>` : '') +
    (long ? `<p class="rows"><button type="button" data-rows="${n}" aria-expanded="false">Show all ${n} years</button></p>` : '');
}

/** The answer in one line, for the sticky strip "On this page" and, on a phone, for the header's place while the boxes are in use. A tap on it goes
 * back up to the answer card, which the arrow says. */
export function barHtml(r: Result): string {
  if (r.problem) return '';
  const h = r.headline;
  return `<span>${esc(h.brief ?? h.label)}</span><b>${esc(h.value)}${h.unit ? ` <small>${esc(h.unit)}</small>` : ''}</b><i aria-hidden="true">↑</i>`;
}

/** The ready cases, with their heading. The row that is the case in the boxes is marked, so the table and the answer are
 * seen to agree. A row's first cell is its name and what a tap sets, so it is said whole, with its unit: "₹30,000",
 * "₹10 lakh", "8%", "10 years"; never a bare figure under a heading that holds the unit. */
export function quickHtml(q: QuickTable, v: Values, L: LocaleConfig = IN_LOCALE): string {
  const on = (set: Values) => Object.entries(set).every(([k, x]) => v[k] === x);
  const cell = (c: string) => esc(c).replace(joined(L), '$1&nbsp;');
  // How large each figure stands beside the largest, drawn as a rail under it: in one column, or in every cell of a table
  // whose cells are cases of their own. A column holding anything but plain amounts has none.
  const crossed = q.rows.some((row) => row.sets), n = q.head.length - 1, col = q.bar ?? n - 1;
  const size = (c: string) => (/^\d[\d,]*(\.\d+)?$/.test(c) ? Number(c.replace(/,/g, '')) : NaN);
  const drawn = q.rows.flatMap((row) => (crossed ? row.cells.slice(1) : col < 0 ? [] : [row.cells[col + 1] ?? '']).map(size));
  const most = drawn.length && drawn.every((x) => !Number.isNaN(x)) ? Math.max(...drawn) : 0;
  const long = (c: string, j: number) => (most > 0 && (crossed || j === col) ? ` style="--w:${((size(c) / most) * 100).toFixed(1)}%"` : '');
  const figure = (row: QuickTable['rows'][number], c: string, j: number) => {
    const set = row.sets?.[j];
    return `<td class="num${most > 0 && (crossed || j === col) ? ' sized' : ''}"${long(c, j)}${set ? ` data-set="${esc(JSON.stringify(set))}"${on(set) ? ' aria-current="true"' : ''}` : ''}>${set ? `<button type="button">${cell(c)}</button>` : cell(c)}</td>`;
  };
  const taps = q.rows.some((row) => (row.set && !row.href) || row.sets);
  const first = (row: QuickTable['rows'][number]) => row.href ? `<a href="${esc(row.href)}">${cell(row.cells[0]!)}</a>` : row.set ? `<button type="button">${cell(row.cells[0]!)}</button>` : cell(row.cells[0]!);
  return `<h2>${esc(q.caption)}</h2>` + (taps ? `<p class="tap">${crossed ? 'Tap any figure' : 'Tap any row'} to load it into the calculator <i aria-hidden="true">↑</i></p>` : '') + tableHtml(L, 'Ready cases', `grid quick${crossed ? ' crossed' : ''}`, q.head, q.rows.map((row) => row.cells),
    q.rows.map((row) => `<tr${row.href || !row.set ? '' : ` data-set="${esc(JSON.stringify(row.set))}"${on(row.set) ? ' aria-current="true"' : ''}`}><th scope="row">${first(row)}</th>` +
      row.cells.slice(1).map((c, j) => figure(row, c, j)).join('') + `</tr>`).join(''), '', q.caption) +
    // What only a screen can do is parted from what the table means, so that a printed one does not ask to be tapped.
    (q.note ? `<p class="fine">${esc(q.note).replace(/Tap .*?\.(?: Other inputs stay the same\.)?(?= |$)/, '<span class="touch-only">$&</span>')}</p>` : '');
}

/** The summary as the page prints it: the same words, with each amount and rate set a shade stronger so the eye finds them. */
export const capsuleHtml = (text: string, L: LocaleConfig = IN_LOCALE) =>
  esc(text).replace(new RegExp(`\\${L.currency.symbol}\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?(?: (?:${L.magnitudes.join('|')}))?|\\d+(?:\\.\\d+)?%`, 'g'), (m) => `<b>${m.replace(' ', '&nbsp;')}</b>`);

const unitOf = (f: Field) => (f.kind === 'percent' ? '%' : f.kind === 'years' ? 'years' : f.kind === 'months' ? 'months' : f.kind === 'number' ? f.unit ?? '' : '');
/** A box of kind 'rupees' holds money, whatever the country's currency; the page's locale says how it is written. */
const chipLabel = (f: Field, v: number, L: LocaleConfig) => (f.read ? f.read(v) : f.kind !== 'rupees' ? `${v}${f.kind === 'percent' ? '%' : ''}` : L.chip(v));
/** A figure and the word after it that must share a line: "28 years", "8 months", and the locale's "12 lakh". */
const joins = new WeakMap<LocaleConfig, RegExp>();
/** A figure never parts from its unit at the end of a line: "₹40 lakh" and "8 months", not "₹40" and "lakh". */
export const held = (text: string, L: LocaleConfig = IN_LOCALE) => text.replace(joined(L), '$1\u00a0');
function joined(L: LocaleConfig): RegExp {
  let re = joins.get(L);
  if (!re) joins.set(L, (re = new RegExp(`(\\d) (?=(?:${['years?', 'months?', 'days?', 'times', ...L.magnitudes].join('|')})(?![a-z]))`, 'g')));
  return re;
}

/** How many ready values sit on one row. They share the row's width equally, in as few rows as their longest label
 * allows on a small phone, and never with one left alone on a last row: five long ones go three and two, not four and one. */
export function chipCols(labels: string[]): number {
  // A label's width in rem at the chips' size: a digit or a currency sign is wider than a letter, a space or comma narrower.
  const wide = (l: string) => [...l].reduce((w, c) => w + (/[0-9\p{Sc}]/u.test(c) ? 0.55 : c === '%' ? 0.8 : /[ ,.]/.test(c) ? 0.26 : 0.44), 0);
  const n = labels.length, needs = Math.max(...labels.map(wide)) + 0.55, room = 18.4, gap = 0.375; // the room inside a card on a 360 px phone
  for (let rows = 1; rows <= n; rows++) {
    const cols = Math.ceil(n / rows);
    if (cols * needs + (cols - 1) * gap <= room && (cols === 1 || n % cols !== 1)) return cols;
  }
  return 1;
}

/** The slider under a box has a track of its own: a fixed reach of figures a reader would really try, never the whole
 * of what the box will take (a box takes ₹1 to ₹10,000 crore; a track that wide puts every likely figure in one spot).
 * A page may name its track (`slide`); otherwise it is drawn around the page's ready values and opening figure:
 *  - rupees climb a ladder of round stops (1, 2, 5, 10, 20, 50 …), each step the same length of track, from one stop
 *    under the least ready value (from nothing, where the box takes nothing) to two stops over the greatest;
 *  - rates, years and counts run straight: across the whole box where there are no ready values or the box is no wider
 *    than they need, else to a round figure a fair way either side of them.
 * So the ready values always lie on the track, in order, and a tap on each in turn moves the thumb left to right. A figure
 * typed beyond the track is kept; the thumb waits at that end. A place on the track runs from 0 to 1. */
const rung = (k: number) => [1, 2, 5][((k % 3) + 3) % 3]! * Math.pow(10, Math.floor(k / 3));
const rungAt = (x: number) => { let k = Math.floor(Math.log10(x)) * 3; while (rung(k + 1) <= x * (1 + 1e-9)) k++; return k; };
const round = (x: number) => +x.toPrecision(12);
export interface Track { lo: number; hi: number; stops: number[] }
const tracks = new WeakMap<Field, Track>();
export function track(f: Field): Track {
  const known = tracks.get(f);
  if (known) return known;
  const marks = [...(f.chips ?? []), f.value], most = Math.max(...marks), least = Math.min(...marks);
  let lo: number, hi: number, stops: number[];
  if (f.kind === 'rupees') {
    const some = marks.filter((m) => m > 0), a = some.length ? Math.min(...some) : f.step * 10, b = some.length ? Math.max(...some) : f.step * 10;
    const under = rungAt(a) - 1, over = rungAt(b) + (rung(rungAt(b)) < b * (1 - 1e-9) ? 1 : 0) + 2;
    lo = f.slide?.[0] ?? (f.min <= 0 ? 0 : Math.max(f.min, rung(under)));
    hi = f.slide?.[1] ?? Math.min(f.max, rung(over));
    // From nothing, the first step of track reaches the first stop under the least ready value.
    const first = lo > 0 ? rungAt(lo) + 1 : Math.min(under, rungAt(hi) - 1);
    stops = [lo];
    for (let k = first; rung(k) < hi * (1 - 1e-9); k++) if (rung(k) > lo) stops.push(rung(k));
    stops.push(hi);
  } else {
    const steps = (f.max - f.min) / f.step, pad = Math.max(most - least, 0.3 * most, 4 * f.step);
    const tight = !f.chips?.length || (steps <= 400 && most + pad >= f.max && least - pad <= f.min);
    lo = f.min; hi = f.max;
    if (!tight) {
      const span = Math.min(f.max, most + pad) - Math.max(f.min, least - pad), unit = span <= 12 ? 1 : span <= 40 ? 5 : span <= 120 ? 10 : span <= 600 ? 50 : 100;
      lo = Math.max(f.min, Math.floor(round((least - pad) / unit)) * unit);
      hi = Math.min(f.max, Math.ceil(round((most + pad) / unit)) * unit);
      // A track that would stop just short of what the box takes goes all the way.
      if (hi >= f.min + 0.85 * (f.max - f.min)) hi = f.max;
    }
    if (f.slide) [lo, hi] = f.slide;
    stops = [lo, hi];
  }
  const t = { lo, hi, stops };
  tracks.set(f, t);
  return t;
}
export const SLIDE = 1000;
export function toPos(f: Field, v: number): number {
  const { lo, hi, stops } = track(f), n = stops.length - 1;
  if (v <= lo) return 0;
  if (v >= hi) return 1;
  const i = Math.min(n - 1, stops.findIndex((s) => s > v) - 1);
  return (i + (v - stops[i]!) / (stops[i + 1]! - stops[i]!)) / n;
}
/** The figure at a place on the track, rounded as a hand would set it: to the box's own step where the steps are few,
 * else to two leading digits (₹12 lakh, ₹1.3 crore). The place a ready value or the opening figure stands at gives that
 * figure exactly, and no rounding carries a place past one of them, so the figures never go backwards along the track. */
export function fromPos(f: Field, p: number): number {
  const { lo, hi, stops } = track(f), n = stops.length - 1;
  if (p <= 0) return lo;
  if (p >= 1) return hi;
  const marks = [...(f.chips ?? []), f.value].filter((m) => m > lo && m < hi);
  const at = marks.find((m) => Math.round(toPos(f, m) * SLIDE) === Math.round(p * SLIDE));
  if (at !== undefined) return at;
  const i = Math.min(n - 1, Math.floor(p * n)), raw = stops[i]! + (p * n - i) * (stops[i + 1]! - stops[i]!);
  const dp = Math.max((String(f.step).split('.')[1] ?? '').length, 2);
  let v: number;
  if (f.kind !== 'rupees') {
    // Steps are counted from the page's opening figure, as + and − count them, so the slider and the buttons land on the
    // same figures; a track with more steps than places takes them two or more at a time.
    const step = f.step * Math.max(1, Math.ceil((hi - lo) / f.step / 400));
    v = f.value + Math.round((raw - f.value) / step) * step;
  } else { const unit = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))) - 1); v = Math.round(raw / unit) * unit; }
  for (const m of marks) if ((raw < m && v > m) || (raw > m && v < m)) v = m;
  return Math.min(hi, Math.max(lo, +v.toFixed(dp)));
}
/** A figure as the slider says it aloud: "₹1 crore", "8%", "25 years". */
export const sayValue = (f: Field, v: number, L: LocaleConfig = IN_LOCALE) => (f.read ? f.read(v) : f.kind === 'rupees' ? L.compact(v) : `${+v.toFixed(4)}${f.kind === 'percent' ? '%' : unitOf(f) ? ' ' + unitOf(f) : ''}`);
/** The amount read back beside a box's name. In a list of slim boxes it stands under the name, in half a row, so a long amount is said short: "₹2.5 lakh". */
export const saidOf = (f: Field, v: number, L: LocaleConfig = IN_LOCALE) => { const words = f.kind === 'rupees' ? L.spoken(v) : ''; return f.stamp?.(v) ?? (f.kind !== 'rupees' && f.read ? f.read(v) : f.slim === 'list' && words.length > 22 ? L.compact(v) : words); };
/** Which boxes get a slider: the figures a reader explores. Those under "More options" keep to the box and its two buttons, but one that names its own track (`slide`). */
export const slides = (f: Field) => f.kind !== 'choice' && !f.day && !f.cell && !f.adds && (!f.more || !!f.slide) && f.max > f.min;

/** The line under a box, worked from the boxes where it turns on them. */
export const hintOf = (f: Field, v: Values) => (typeof f.hint === 'function' ? f.hint(v) : f.hint);
export function fieldHtml(f: Field, value: number, L: LocaleConfig = IN_LOCALE, called = true, v: Values = { [f.id]: value }): string {
  // A box the opening answers do not call for is written all the same, put away, so the page's script can bring it out.
  const away = (f.half ? ' data-half' : '') + (f.slim ? ` data-slim${f.slim === 'list' ? '="list"' : ''}` : '') + (called ? '' : ' hidden');
  const id = `f-${f.id}`;
  // On a desk with three rows of boxes or more the hint waits behind a small "i" beside the box's name; a phone prints it.
  const says = f.says?.(v), hint = (says ? `<p class="note" data-says role="status"${says.applied ? ' data-on' : ''}>${esc(says.text)}</p>` : '') + (f.hint ? `<button type="button" class="tip" aria-label="About: ${esc(f.label)}" aria-describedby="${id}-hint">i</button><p class="hint" id="${id}-hint"><span>${esc(hintOf(f, v)!)}</span>${f.opens ? ` <button type="button" class="opens" data-opens="${esc(JSON.stringify(f.opens.set))}">${esc(f.opens.label)}</button>` : ''}</p>` : '');
  if (f.kind === 'choice') {
    return `<fieldset class="field" data-field="${f.id}" data-kind="choice"${away}><legend>${esc(f.label)}</legend><div class="chips" style="--cols:${chipCols(f.options!.map((o) => o.label))}">` +
      f.options!.map((o) => `<label class="chip"><input type="radio" name="${id}" value="${o.value}"${o.value === value ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('') +
      `</div>${hint}</fieldset>`;
  }
  // The browser's own date box writes the day as the reader's phone does, and brings its own calendar.
  if (f.day) return `<div class="field" data-field="${f.id}" data-kind="date"${away}><div class="field-head"><label for="${id}">${esc(f.label)}</label><p class="said" id="${id}-said"></p></div>` +
    `<div class="box"><input id="${id}" type="date" value="${f.day.write(value)}" min="${f.day.write(f.min)}" max="${f.day.write(f.max)}" required aria-describedby="${id}-said"></div>${hint}</div>`;
  const shown = f.kind === 'rupees' ? L.group(value) : String(value);
  // The lines of a grid that wait: one button brings out the next, one puts the last away. The page's style shows the two that fit the count (`data-count`).
  if (f.adds) return `<div class="field adds" data-field="${f.id}" data-kind="number" data-min="${f.min}" data-max="${f.max}" data-count="${value}"><input type="hidden" value="${value}"><p class="said"></p><div>` +
    f.adds.map((name, i) => `<button type="button" data-step="1" data-at="${f.min + i}">+ Add ${esc(name)}</button><button type="button" data-step="-1" data-at="${f.min + i + 1}">Remove ${esc(name)}</button>`).join('') + `</div>${f.hint ? `<p class="hint">${esc(hintOf(f, v)!)}</p>` : ''}</div>`;
  if (f.cell) return `<div class="field" data-field="${f.id}" data-kind="${f.kind}" data-min="${f.min}" data-max="${f.max}" data-step="${f.step}"${called ? '' : ' hidden'}><label for="${id}"${f.cell.row ? ' class="sr"' : ''}>${esc(f.label)}</label>` +
    `<div class="box">${f.kind === 'rupees' ? `<span class="unit">${L.currency.symbol}</span>` : ''}<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${shown}" aria-describedby="${id}-said">${f.kind === 'percent' ? '<span class="unit">%</span>' : ''}</div><p class="said" id="${id}-said">${esc(saidOf(f, value, L))}</p></div>`;
  const pos = toPos(f, value), { lo, hi } = track(f);
  const slide = slides(f)
    ? `<input class="slide" type="range" min="0" max="${SLIDE}" step="1" value="${Math.round(pos * SLIDE)}" aria-label="${esc(f.label)}, slider" aria-valuetext="${esc(sayValue(f, value, L))}" data-lo="${lo}" data-hi="${hi}" style="--p:${(pos * 100).toFixed(1)}%">`
    : '';
  return `<div class="field" data-field="${f.id}" data-kind="${f.kind}" data-min="${f.min}" data-max="${f.max}" data-step="${f.step}"${away}>` +
    `<div class="field-head"><label for="${id}">${esc(f.label)}</label><p class="said" id="${id}-said">${esc(saidOf(f, value, L))}</p></div>` +
    `<div class="box">${f.kind === 'rupees' ? `<span class="unit">${L.currency.symbol}</span>` : ''}` +
    `<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${shown}" aria-describedby="${id}-said">` +
    `${unitOf(f) ? `<span class="unit">${unitOf(f)}</span>` : ''}` +
    `<button type="button" data-step="-1" aria-label="Less: ${esc(f.label)}">−</button><button type="button" data-step="1" aria-label="More: ${esc(f.label)}">+</button></div>` +
    slide +
    (f.chips ? `<div class="chips" style="--cols:${chipCols(f.chips.map((c) => chipLabel(f, c, L)))}">` + f.chips.map((c) => `<button type="button" class="chip" data-chip="${c}"${c === value ? ' aria-pressed="true"' : ''}>${esc(chipLabel(f, c, L))}</button>`).join('') + `</div>` : '') +
    hint + `</div>`;
}
