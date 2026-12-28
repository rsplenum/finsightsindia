/** A home loan at one lender: the home loan EMI page's sum at the lender's rate, and the income its EMI calls for (src/lenders/shared.ts). */
import base from '../calculators/home-loan-emi-calculator';
import { pct, short, yrs } from '../kit/format';
import { emiCell, grid, shareBox, withIncome } from './emi';
import { opened, type Brief, type Core } from './shared';

const LOANS: [number, string][] = [20, 30, 40, 50, 75, 100].map((n) => [n * 1e5, short(n * 1e5)]);
export function make(b: Brief): Core {
  return {
    slug: b.slug, under: b.under, group: 'loans',
    fields: [...opened(base.fields, b), shareBox(50, 'An example; each lender sets its own.')],
    compute: (v) => withIncome(base.compute(v), v, 1),
    capsule: (r, v) => `${b.before} ${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)} has an EMI of ${r.headline.value} and costs ${r.figures[0]!.value} in interest. With EMIs held to ${pct(v.foir!)} of income, it needs ${r.figures[1]!.value} a month in hand. ${b.after}`,
    quick: (v) => grid(b, 'home loan', LOANS, [15, 20, 25], v.rate!, 'Tap an EMI to load that loan and tenure. The rate stays the same.'),
    peers: { cell: (v, rate, most) => emiCell(v.amount!, rate, v.years! * 12, most), says: (v) => `EMI on ${short(v.amount!)} over ${yrs(v.years!)}, at each lender's lowest published rate.` },
  };
}
