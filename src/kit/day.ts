import type { Field } from './types';

/** A day as one whole number, the days since 1 January 1970, so a date box holds a figure as every other box does. A date box and a link write it as
 * yyyy-mm-dd; words write it as "1 Jan 2026". */
export const dayOf = (iso: string): number => (/^\d{4}-\d\d-\d\d$/.test(iso) ? Date.parse(iso) / 864e5 : NaN);
export const isoOf = (day: number): string => new Date(day * 864e5).toISOString().slice(0, 10);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const sayDay = (day: number): string => { const d = new Date(day * 864e5); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
/** A box for a day: the browser's own date box. */
export const date = (id: string, label: string, value: number, extra: Partial<Field> = {}): Field =>
  ({ id, label, kind: 'date', value, min: dayOf('1990-01-01'), max: dayOf('2060-12-31'), step: 1, read: sayDay, day: { write: isoOf, read: dayOf }, ...extra });
