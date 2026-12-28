/**
 * Every page, read as its reader reads it: the figures printed must add up as printed, to the rupee, and every part of the
 * page must follow the figures in the boxes. Nothing here knows any page's sum; it reads only what the page shows.
 *
 *  1. A paper sum adds up. In "The working", wherever lines are joined by + and − down to an = line, the printed amounts
 *     give the printed total exactly. Not within a rupee: exactly. The same holds for a sum of percents (a return less
 *     tax, less inflation): the printed percents give the printed percent.
 *  2. A year table is a ledger. Where a table says how its money columns add up (`years.ledger`), every row casts:
 *     last year's balance + what came in − what went out = this year's balance. A foot row is the column's own sum (for
 *     the balance column, its last row). A table with no ledger must be on the short list of tables that only compare.
 *  3. The words follow the boxes. The summary is written for any case the boxes allow, with no broken figure.
 *  4. The ready cases follow the boxes. Each row changes only what it says it changes, the row leads to an answer, and
 *     the table is the same before and after the tap, so the row tapped and the answer it gives cannot disagree.
 *
 * Each page is run at its opening case, with each box at its least, its most and at every ready value, and at mixed cases
 * from a seeded generator (so a failing case can be found again). That reaches early depletion, zero rates and the longest
 * tenures the boxes allow.
 */
import { describe, expect, it } from 'vitest';
import type { Field, QuickTable, Result, Spec, Values } from '../src/kit/types';

const mods = import.meta.glob<{ default: Spec; variants?: Spec[] }>('../src/calculators/*.ts', { eager: true });
const MAIN: Spec[] = Object.values(mods).map((m) => m.default);
const CASE_PAGES: Spec[] = Object.values(mods).flatMap((m) => m.variants ?? []);

/** Tables that set two plans side by side, or list a figure by year, and so have no balance to cast. A new year table is
 * either a ledger or is added here on purpose. */
const COMPARES = new Set(['cagr-calculator', 'compound-interest-calculator', 'depreciation-calculator', 'doubling-time-calculator', 'inflation-calculator',
  'loan-balance-transfer-calculator', 'loan-prepayment-calculator', 'prepay-or-invest-calculator', 'present-value-calculator', 'purchasing-power-calculator', 'real-return-calculator',
  'rent-vs-buy-calculator', 'sip-delay-calculator', 'simple-interest-calculator', 'sip-vs-lumpsum-calculator']);

const BAD = ['NaN', 'undefined', 'Infinity', '[object', '₹-', '−₹0'];
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const places = (step: number) => (String(step).split('.')[1] ?? '').length;
const low = (f: Field) => (f.kind === 'choice' ? f.options![0]!.value : f.min), high = (f: Field) => (f.kind === 'choice' ? f.options!.at(-1)!.value : f.max);
const pick = (f: Field, u: number): number => {
  if (f.kind === 'choice') return f.options![Math.floor(u * f.options!.length)]!.value;
  const x = f.min + (f.max - f.min) * Math.pow(u, 3); // most cases near the low end, where real ones are, but reaching the top
  return Math.min(f.max, Math.max(f.min, +(Math.round(x / f.step) * f.step).toFixed(Math.max(places(f.step), 2))));
};
const opening = (s: Spec): Values => Object.fromEntries(s.fields.map((f) => [f.id, f.value]));
function cases(s: Spec, mixed: number): Values[] {
  const open = opening(s), list: Values[] = [open, Object.fromEntries(s.fields.map((f) => [f.id, low(f)])), Object.fromEntries(s.fields.map((f) => [f.id, high(f)]))];
  for (const f of s.fields) {
    list.push({ ...open, [f.id]: low(f) }, { ...open, [f.id]: high(f) });
    for (const c of f.chips ?? []) list.push({ ...open, [f.id]: c });
    for (const o of f.options ?? []) list.push({ ...open, [f.id]: o.value });
  }
  const next = rng(s.slug.length * 7919 + 11);
  for (let k = 0; k < mixed; k++) list.push(Object.fromEntries(s.fields.map((f) => [f.id, next() < 0.35 ? f.value : pick(f, next())])));
  return list;
}

/** A printed amount as paise: "₹1,02,03,349", "−₹500", "₹18,055.56". Anything else (a percent, a count, "₹1.2 lakh") is not money to cast. */
const money = (s: string): number | undefined => { const m = /^(−)?₹([\d,]+)(\.\d\d)?$/.exec(s); if (!m) return undefined; const n = Number(m[2]!.replace(/,/g, '')) * 100 + (m[3] ? Number(m[3].slice(1)) : 0); return m[1] ? -n : n; };
/** A printed percent in millionths of a point, as many places as any page prints: "7.1%", "−2.35%", "2.130001%". */
const percent = (s: string): number | undefined => { const m = /^(−)?(\d+(?:\.\d{1,6})?)%$/.exec(s); return m ? Math.round(Number(m[2]) * 1e6) * (m[1] ? -1 : 1) : undefined; };
/** A printed figure a sum can be cast in, with its unit, so that rupees are never added to percents. */
type Amount = { unit: '₹' | '%'; n: number };
const amount = (s: string): Amount | undefined => { const r = money(s); if (r !== undefined) return { unit: '₹', n: r }; const p = percent(s); return p === undefined ? undefined : { unit: '%', n: p }; };
const say = (a: Amount) => (a.unit === '₹' ? String(a.n / 100) : `${a.n / 1e6}%`);
/** A table cell, whose unit is in its column's heading: "1,02,03,349". */
const cell = (s: string) => Number(s.replace(/,/g, '').replace('−', '-'));

function sumFaults(r: Result): string[] {
  const out: string[] = [];
  for (const b of r.working) {
    let acc: Amount | undefined, moved = false;
    for (const l of b.lines) {
      const x = amount(l.value);
      if (!l.op) { acc = x; moved = false; }
      else if (l.op === '+' || l.op === '−') { acc = !acc || !x || acc.unit !== x.unit ? undefined : { unit: x.unit, n: acc.n + (l.op === '+' ? x.n : -x.n) }; moved = true; }
      else if (l.op === '=') { if (moved && acc && x && acc.unit === x.unit && acc.n !== x.n) out.push(`"${b.title}": the lines above "${l.label}" add to ${say(acc)}, but it shows ${say(x)}`); acc = x; moved = false; }
      else { acc = undefined; moved = false; }
    }
  }
  return out;
}

function tableFaults(s: Spec, r: Result): string[] {
  const y = r.years, out: string[] = [];
  if (!y) return out;
  const L = y.ledger, home = s.under ?? s.slug;
  if (!L && !COMPARES.has(home)) out.push('its year table says nothing of how it adds up (years.ledger), and is not listed as a table that only compares');
  if (L) {
    let before = cell(L.open);
    for (const row of y.rows) {
      const c = row.cells.map(cell);
      const now = before + (L.plus ?? []).reduce((a, i) => a + c[i]!, 0) - (L.minus ?? []).reduce((a, i) => a + c[i]!, 0);
      if (now !== c[L.balance]) { out.push(`year ${row.label}: the row adds to ${now}, but its balance shows ${c[L.balance]}`); break; }
      before = c[L.balance]!;
    }
  }
  y.foot?.forEach((f, i) => {
    if (i === 0 || f === '') return;
    const col = y.rows.map((row) => cell(row.cells[i - 1]!));
    const want = L && L.balance === i - 1 ? col.at(-1)! : col.reduce((a, b) => a + b, 0);
    if (cell(f) !== want) out.push(`the foot of "${y.head[i]}" shows ${f}, but the column gives ${want}`);
  });
  return out;
}

const table = (q: QuickTable) => JSON.stringify([q.caption, q.head, q.rows.map((row) => row.cells), q.note]);
function quickFaults(s: Spec, v: Values): string[] {
  if (!s.quick) return [];
  const out: string[] = [], ids = new Map(s.fields.map((f) => [f.id, f]));
  let q: QuickTable;
  try { q = s.quick(v); } catch (e) { return [`its ready cases threw: ${String(e).slice(0, 120)}`]; }
  const t = table(q);
  for (const b of BAD) if (t.includes(b)) out.push(`its ready cases show "${b}"`);
  if (q.rows.some((row) => row.cells.length !== q.head.length)) out.push('a ready case does not fit its headings');
  if (q.rows.some((row) => row.href)) {
    // A table of links to worked pages is a fixed list: the boxes do not move it.
    if (t !== table(s.quick(opening(s)))) out.push('a table of links to worked pages changed with the boxes');
    return out;
  }
  if (!q.rows.length) out.push('its ready cases are empty');
  // A table of two figures crossed (loan by tenure) sets both from the figure that is tapped, so every figure is a case of its own.
  const ways = q.rows.flatMap((row) => [...(row.set ? [{ name: row.cells[0]!, set: row.set, cell: '' }] : []), ...(row.sets ?? []).flatMap((set, j) => (set ? [{ name: `${row.cells[0]}, ${q.head[j + 1]}`, set, cell: row.cells[j + 1]! }] : []))]);
  for (const row of ways) {
    const keys = Object.keys(row.set);
    for (const k of keys) {
      const f = ids.get(k);
      if (!f) { out.push(`a ready case sets "${k}", which is not a box`); continue; }
      const x = row.set[k]!;
      if (f.kind === 'choice' ? !f.options!.some((o) => o.value === x) : x < f.min || x > f.max) out.push(`a ready case sets ${k} to ${x}, which its box does not allow`);
    }
    if (s.fields.length > 2 && keys.length >= s.fields.length) out.push('a ready case sets every box, so it overwrites the reader\'s figures');
    const after = { ...v, ...row.set };
    const then = s.compute(after);
    if (then.problem) out.push(`the ready case "${row.name}" leads to no answer`);
    else if (row.cell && cell(then.headline.value.slice(1)) !== cell(row.cell)) out.push(`the ready case "${row.name}" shows ${row.cell}, but a tap on it gives ${then.headline.value}`);
    else if (table(s.quick(after)) !== t) out.push(`the ready cases change when "${row.name}" is tapped, so a row does not change only its own figure`);
  }
  return out;
}

function faults(s: Spec, v: Values, withQuick: boolean): string[] {
  const at = (m: string) => `${s.slug} ${JSON.stringify(v)}: ${m}`;
  let r: Result;
  try { r = s.compute(v); } catch (e) { return [at(`threw ${String(e).slice(0, 120)}`)]; }
  if (r.problem) return [];
  const out = [...sumFaults(r), ...tableFaults(s, r)];
  try { const c = s.capsule(r, v); for (const b of BAD) if (c.includes(b)) out.push(`the summary shows "${b}"`); if (c.trim().length < 40) out.push('the summary says almost nothing'); }
  catch (e) { out.push(`the summary threw ${String(e).slice(0, 120)}`); }
  if (withQuick) out.push(...quickFaults(s, v));
  return out.map(at);
}

describe('every calculator adds up as printed and follows its boxes', () => {
  for (const s of MAIN) it(s.slug, () => {
    const bad = cases(s, 300).flatMap((v, k) => faults(s, v, k < 90));
    expect(bad.slice(0, 6)).toEqual([]);
  }, 60_000); // some 400 cases a page, each run again for every ready case: a few seconds on the slowest sums
});

describe('every worked-case page does the same', () => {
  for (const s of CASE_PAGES) it(s.slug, () => {
    const bad = cases(s, 40).flatMap((v, k) => faults(s, v, k < 12));
    expect(bad.slice(0, 6)).toEqual([]);
  });
});

describe('every calculator has a line for the home page and its family page', () => {
  // The home page sets the line in two columns, parted at its colon: the case, then its answer. A line with no colon would
  // leave a column blank (the percentage calculator did), so every calculator's line reads "case: answer".
  for (const s of MAIN) it(s.slug, () => {
    const line = s.card(s.compute(opening(s)));
    expect(line).toMatch(/^[^:]+: [^:]+$/);
    for (const b of BAD) expect(line.includes(b), `"${line}" shows "${b}"`).toBe(false);
  });
});

describe('the checks above catch what they are for', () => {
  const line = (op: '+' | '−' | '=' | undefined, value: string) => ({ op, label: 'x', value });
  const res = (lines: ReturnType<typeof line>[]): Result => ({ caseLine: '', headline: { label: '', value: '' }, figures: [], working: [{ title: 't', lines }] });
  it('a sum that is a rupee out is a fault: 1,00,00,000 + 1,46,05,430 − 2,46,05,429 is not 0', () => {
    expect(sumFaults(res([line(undefined, '₹1,00,00,000'), line('+', '₹1,46,05,430'), line('−', '₹2,46,05,429'), line('=', '₹0')])).length).toBe(1);
    expect(sumFaults(res([line(undefined, '₹1,00,00,000'), line('+', '₹1,46,05,429'), line('−', '₹2,46,05,429'), line('=', '₹0')]))).toEqual([]);
    // A sum of percents is cast too, and rupees are never added to percents.
    expect(sumFaults(res([line(undefined, '7.1%'), line('−', '2.13%'), line('=', '4.98%')])).length).toBe(1);
    expect(sumFaults(res([line(undefined, '7.1%'), line('−', '2.13%'), line('=', '4.97%')]))).toEqual([]);
    expect(sumFaults(res([line(undefined, '₹100'), line('−', '10%'), line('=', '₹90')]))).toEqual([]);
  });
  it('a ledger row that is a rupee out is a fault', () => {
    const years = (close: string): Result => ({ ...res([]), years: { head: ['Year', 'In', 'Growth', 'Value'], partLabels: [], ledger: { balance: 2, plus: [0, 1], open: '0' }, rows: [{ label: '1', cells: ['1,20,000', '8,093', close], parts: [] }] } });
    expect(tableFaults(MAIN[0]!, years('1,28,093'))).toEqual([]);
    expect(tableFaults(MAIN[0]!, years('1,28,094')).length).toBe(1);
  });
});
