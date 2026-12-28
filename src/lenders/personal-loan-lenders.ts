/** A personal loan at one lender: the personal loan page's sum with the lender's rate and its fee, held to the fee's own least and most, with GST (src/lenders/shared.ts). */
import { personalSpec } from '../calculators/personal-loan-emi-calculator';
import { pct, short, yrs } from '../kit/format';
import { emiCell, grid, shareBox, withIncome } from './emi';
import { chargeOf, opened, type Brief, type Core } from './shared';

const LOANS: [number, string][] = [2, 3, 5, 7.5, 10, 15].map((n) => [n * 1e5, short(n * 1e5)]);
export function make(b: Brief): Core {
  const share = b.set.foir ?? 50, base = personalSpec((loan, fee) => chargeOf(b, loan, fee));
  return {
    slug: b.slug, under: b.under, group: 'loans',
    fields: [...opened(base.fields, b), shareBox(share, b.hints?.foir ?? 'An example; each lender sets its own.')],
    compute: (v) => withIncome(base.compute(v), v),
    capsule: (r, v) => `${b.before} ${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)} has an EMI of ${r.headline.value}. ${r.figures[1]!.value} is credited after a fee of ${r.figures[0]!.value} with GST, so the APR is ${r.figures[3]!.value}. ${b.after}`,
    quick: (v) => grid(b, 'personal loan', LOANS, [2, 3, 5], v.rate!, 'EMIs are on the full loan, before the fee. Tap an EMI to load that loan and tenure.'),
    peers: { cell: (v, rate, most) => emiCell(v.amount!, rate, v.years! * 12, most), says: (v) => `EMI on ${short(v.amount!)} over ${yrs(v.years!)}, at each lender's lowest published rate.` },
  };
}
