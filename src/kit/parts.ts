/** Small builders the calculators share, so each Spec reads as its own sum and not as table plumbing. */
import type { Field, Line, Result } from './types';
import type { YearRow } from '../../engine/everyday';
import { rs } from './format';

export const rupees = (id: string, label: string, value: number, min: number, max: number, step: number, chips?: number[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'rupees', value, min, max, step, chips, ...extra });
export const percent = (id: string, label: string, value: number, min: number, max: number, step: number, chips?: number[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'percent', value, min, max, step, chips, ...extra });
export const years = (id: string, label: string, value: number, min: number, max: number, chips?: number[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'years', value, min, max, step: 1, chips, ...extra });
export const months = (id: string, label: string, value: number, min: number, max: number, chips?: number[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'months', value, min, max, step: 1, chips, ...extra });

export const number = (id: string, label: string, value: number, min: number, max: number, step: number, unit: string, chips?: number[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'number', value, min, max, step, unit, chips, ...extra });
export const choice = (id: string, label: string, value: number, options: { value: number; label: string }[], extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'choice', value, min: 0, max: 0, step: 0, options, ...extra });

/**
 * A paper sum of amounts that are not whole rupees, printed so that it adds up as printed. Each line shows what the running
 * total, to the rupee, moved by; so the lines cast to every total below them. Where a rule then rounds the total (income
 * tax, to the nearest ₹10), `settle` writes that step as a line of its own instead of leaving a gap of a few rupees.
 */
export function paperSum() {
  const lines: Line[] = [];
  let sum = 0, printed = 0;
  const step = (op: Line['op'], label: string, amount: number, note?: string) => {
    sum = op === undefined ? amount : sum + (op === '−' ? -amount : amount);
    const now = Math.round(sum + Math.sign(sum) * 1e-9);
    lines.push({ op, label, note, value: rs(op === undefined ? now : Math.abs(now - printed)) });
    printed = now;
  };
  const sumUp = {
    lines,
    start: (label: string, amount: number, note?: string) => (step(undefined, label, amount, note), sumUp),
    plus: (label: string, amount: number, note?: string) => (step('+', label, amount, note), sumUp),
    less: (label: string, amount: number, note?: string) => (step('−', label, amount, note), sumUp),
    /** The total so far, as the lines above add to it. */
    total: (label: string, note?: string) => (lines.push({ op: '=', label, note, value: rs(printed) }), sumUp),
    /** The total after a rule has rounded it to `to`: the rounding is shown as its own line when it moves the figure. */
    settle: (to: number, up: string, down: string) => {
      if (to !== printed) lines.push({ op: to > printed ? '+' : '−', label: to > printed ? up : down, value: rs(Math.abs(to - printed)) });
      printed = to; sum = to;
      return sumUp;
    },
  };
  return sumUp;
}

/** Year rows of money paid in and its growth, as the table and chart want them. `open` is a balance already there on day one. */
export function growthYears(rows: YearRow[], paidLabel = 'Paid in', growthLabel = 'Growth', open = 0): NonNullable<Result['years']> {
  return {
    head: ['Year', `${paidLabel} this year (₹)`, `${growthLabel} this year (₹)`, 'Closing balance (₹)'],
    partLabels: [paidLabel, growthLabel],
    ledger: { balance: 2, plus: [0, 1], open: rs(open).slice(1) },
    rows: rows.map((r) => ({ label: String(r.year), cells: [rs(r.paidIn).slice(1), rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.totalPaidIn, Math.max(0, r.value - r.totalPaidIn)] })),
  };
}

/** The years of a deposit that pays its interest out: what each year pays, and the total so far, which is what the chart draws. */
export function payoutYears(rows: { year: number; paidOut: number }[]): NonNullable<Result['years']> {
  let sofar = 0;
  const all = rows.map((r) => ({ year: r.year, paid: r.paidOut, sofar: (sofar += r.paidOut) }));
  return {
    head: ['Year', 'Interest received (₹)', 'Total interest so far (₹)'],
    partLabels: ['Total interest received'],
    ledger: { balance: 1, plus: [0], open: '0' },
    rows: all.map((r) => ({ label: String(r.year), cells: [rs(r.paid).slice(1), rs(r.sofar).slice(1)], parts: [r.sofar] })),
  };
}

/** The first year in which a year's growth is more than that year's own payments, if any. */
export const growthOvertakes = (rows: YearRow[]) => rows.find((r) => r.year > 1 && r.growth > r.paidIn)?.year;
