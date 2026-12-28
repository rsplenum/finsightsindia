/** A gold loan at one lender: the gold loan page's sum with the lender's own rate, limits and charges (src/lenders/shared.ts). */
import { at, goldSpec } from '../calculators/gold-loan-calculator';
import { goldCost } from '../../engine/gold-loan';
import { lenderFee } from '../../engine/lender-loans';
import { an, pct, short } from '../kit/format';
import { NONE, opened, plain, type Brief, type Core } from './shared';

export function make(b: Brief): Core {
  const own = { bands: b.bands, weights: [10, 20, 30, 50, 100, 200] }, base = goldSpec(own);
  return {
    slug: b.slug, under: b.under, group: 'loans', fields: opened(base.fields, b),
    // The fee box opens at the lender's own charge, which goes by the size of the loan; once a reader sets another, theirs is used.
    compute(v) {
      const r = base.compute({ ...v, fee: v.fee === (b.set.fee ?? 0) ? 0 : v.fee! });
      if (r.problem || v.fee !== (b.set.fee ?? 0)) return r;
      const loan = r.split![0]!.value;
      return base.compute({ ...v, fee: (lenderFee(b.fees, loan) * 100) / loan });
    },
    capsule(r, v) {
      const gram = r.figures[0]!, ltv = r.figures[1]!, pays = r.figures[2]!, over = `${v.months} month${v.months === 1 ? '' : 's'}`;
      return `${b.before} At ${pct(v.rate!)} and ${an(ltv.value)} LTV limit, ${v.grams} g of ${v.karat}K gold supports a loan of up to ${r.headline.value}, or ${gram.value} a gram, ${v.repay === 0 ? `with an EMI of ${pays.value} over ${over}` : v.repay === 1 ? `with interest of ${pays.value} a month for ${over}` : `with ${pays.value} payable at maturity`}. ${b.after}`;
    },
    quick: (v) => { const q = base.quick!(v); return { ...q, caption: `${b.short} g${q.caption.slice(1)}` }; },
    follow: (v, id) => (id === 'repay' ? b.ways?.[v.repay!] : undefined),
    peers: {
      cell: (v, rate, most) => { const g = at(v, v.grams, own); return !g || v.months! > most ? NONE : plain(goldCost(g.loan, rate, v.months!, 'emi')!.monthly); },
      says: (v) => { const g = at(v, v.grams, own); return g ? `EMI on ${short(g.loan)} over ${v.months} month${v.months === 1 ? '' : 's'}, at each lender's lowest published rate.` : ''; },
    },
  };
}
