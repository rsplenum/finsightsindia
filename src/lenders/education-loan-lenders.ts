/** An education loan at one lender: the education loan page's sum at the lender's rate, and the same loan with its interest paid during the course and without
 * (src/lenders/shared.ts). */
import base from '../calculators/education-loan-emi-calculator';
import { pct, short, yrs } from '../kit/format';
import { NONE, opened, plain, type Brief, type Core } from './shared';
import { studyLoan } from '../../engine/study-loan';
import type { Values } from '../kit/types';

const WAYS = ['simple', 'paid', 'compound'] as const;
const work = (v: Values, amount: number, rate: number, how: number) => studyLoan({ amount, ratePct: rate, holidayMonths: v.course! * 12 + v.grace!, repayMonths: v.repay! * 12, interest: WAYS[how - 1]!, parts: v.drawn === 1 ? v.course! : 1 })!;
export function make(b: Brief): Core {
  return {
    slug: b.slug, under: b.under, group: 'loans', fields: opened(base.fields, b), compute: base.compute,
    capsule: (r, v) => `${b.before} ${short(v.amount!)} at ${pct(v.rate!)}, for a ${v.course}-year course, ${v.how === 2 ? `takes ${r.figures[1]!.value} of interest during the course and stays at ${r.figures[0]!.value}` : `gathers ${r.figures[1]!.value} of interest before the first EMI and grows to ${r.figures[0]!.value}`}. Repaid over ${yrs(v.repay!)}, the EMI is ${r.headline.value}. ${b.after}`,
    quick: (v) => ({
      caption: `${b.short} education loan EMI, with interest added or paid during the course`,
      head: ['Loan', 'EMI, interest added (₹)', 'EMI, interest paid (₹)', 'Interest saved by paying (₹)'],
      rows: [10, 15, 20, 30, 40, 50].map((n) => { const amount = n * 1e5, a = work(v, amount, v.rate!, v.how === 3 ? 3 : 1), p = work(v, amount, v.rate!, 2); return { cells: [short(amount), plain(a.emi), plain(p.emi), plain(a.interest - p.interest)], set: { amount } }; }),
      note: `At ${pct(v.rate!)}, a ${v.course}-year course and ${yrs(v.repay!)} of EMIs. Paid means the interest is paid every month of the course and the moratorium. Tap a loan amount to load it.`,
    }),
    peers: { cell: (v, rate, most) => (v.repay! * 12 > most ? NONE : plain(work(v, v.amount!, rate, v.how!).emi)), says: (v) => `EMI after the course on ${short(v.amount!)}, repaid over ${yrs(v.repay!)}, at each lender's lowest published rate.` },
  };
}
