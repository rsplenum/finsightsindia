/** What the home and personal loan pages of a lender share: the table of loan by tenure, an EMI at another lender's rate, and the income an EMI calls for. */
import type { QuickTable, Result, Values } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { incomeFor } from '../../engine/lender-loans';
import { pct, rs, yrs } from '../kit/format';
import { percent } from '../kit/parts';
import { NONE, plain, type Brief } from './shared';

const emi = (amount: number, ratePct: number, months: number) => emiLoan({ amount, ratePct, months })!.first;
export const emiCell = (amount: number, rate: number, months: number, most: number) => (months > most ? NONE : plain(emi(amount, rate, months)));

/** The table of loan by tenure, at the rate in the box. */
export const grid = (b: Brief, what: string, amounts: [number, string][], tenures: number[], rate: number, note: string): QuickTable => ({
  caption: `${b.short} ${what} EMI by amount and tenure, at ${pct(rate)}`,
  head: ['Loan', ...tenures.map((y) => `${yrs(y)} (₹)`)],
  rows: amounts.map(([amount, name]) => ({ cells: [name, ...tenures.map((y) => plain(emi(amount, rate, y * 12)))], sets: tenures.map((years) => ({ amount, years })) })),
  note,
});

export const shareBox = (value: number, says: string) => percent('foir', 'Income share for all EMIs (FOIR)', value, 30, 80, 5, [40, 50, 60, 70], { more: true, hint: says });
/** The income an EMI calls for, beside the parent's figures and as a sum of its own. */
export function withIncome(r: Result, v: Values, at?: number): Result {
  if (r.problem) return r;
  const each = emi(v.amount!, v.rate!, v.years! * 12), need = rs(incomeFor(each, v.foir!)), figures = [...r.figures];
  figures.splice(at ?? figures.length, at === undefined ? 0 : 1, { label: `Income needed at ${pct(v.foir!)} FOIR`, value: need });
  return { ...r, figures, working: [...r.working, { title: 'Income needed for this EMI', lines: [
    { label: 'Monthly EMI', value: rs(each) }, { op: '÷', label: 'Income share for all EMIs', note: 'FOIR, indicative', value: pct(v.foir!) }, { op: '=', label: 'In-hand income a month', note: 'with no other EMI', value: need },
  ] }] };
}
