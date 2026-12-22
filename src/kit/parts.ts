/** Small builders the calculators share, so each Spec reads as its own sum and not as table plumbing. */
import type { Field, Result } from './types';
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

/** Year rows of money paid in and its growth, as the table and chart want them. */
export function growthYears(rows: YearRow[], paidLabel = 'Paid in', growthLabel = 'Growth'): NonNullable<Result['years']> {
  return {
    head: ['Year', `${paidLabel} this year (₹)`, `${growthLabel} this year (₹)`, 'Value at year end (₹)'],
    partLabels: [paidLabel, growthLabel],
    rows: rows.map((r) => ({ label: String(r.year), cells: [rs(r.paidIn).slice(1), rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.totalPaidIn, Math.max(0, r.value - r.totalPaidIn)] })),
  };
}

/** The first year in which a year's growth is more than that year's own payments, if any. */
export const growthOvertakes = (rows: YearRow[]) => rows.find((r) => r.year > 1 && r.growth > r.paidIn)?.year;
