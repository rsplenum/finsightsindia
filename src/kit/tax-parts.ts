/** The paper sum of income tax on a taxable income, shared by every page that shows tax (one sum, one wording). */
import type { Line } from './types';
import DATA from '../../engine/data/income-tax.json';
import type { RegimeTax } from '../../engine/income-tax';
import { rs, short } from './format';

export const REGIME = { new: 'new regime', old: 'old regime' } as const;

/** From taxable income to the year's tax: each slab, the rebate, any relief, surcharge and cess. */
export function taxLines(t: RegimeTax): Line[] {
  const d = DATA[t.regime];
  return [
    ...t.slabs.filter((s) => s.amount > 0).map((s, i): Line => ({
      op: i ? '+' : undefined,
      label: s.ratePct ? `${s.ratePct}% on ${rs(s.amount)}` : `Nil on the first ${rs(s.amount)}`,
      note: s.ratePct ? `the part ${s.to && s.to <= t.taxable ? `from ${short(s.from)} to ${short(s.to)}` : `above ${short(s.from)}`}` : undefined,
      value: rs(s.tax),
    })),
    ...(t.slabs.some((s) => s.amount > 0) ? [] : [{ label: 'No taxable income', value: rs(0) }]),
    { op: '=', label: 'Tax on the slabs', value: rs(t.slabTax) },
    ...(t.rebate > 0 ? [{ op: '−' as const, label: 'Rebate', note: `taxable income is within ${short(d.rebate.incomeUpTo)}`, value: rs(t.rebate) }] : []),
    ...(t.rebateRelief > 0 ? [{ op: '−' as const, label: 'Relief just above the rebate limit', note: `tax is held to the income above ${short(d.rebate.incomeUpTo)}`, value: rs(t.rebateRelief) }] : []),
    ...(t.surcharge > 0 ? [{ op: '+' as const, label: `Surcharge at ${t.surchargePct}%`, value: rs(t.surcharge) }] : []),
    ...(t.surchargeRelief > 0 ? [{ op: '−' as const, label: 'Relief at the surcharge threshold', value: rs(t.surchargeRelief) }] : []),
    { op: '+', label: `Health and Education Cess at ${DATA.cessPct}%`, value: rs(t.cess) },
    { op: '=', label: 'Income tax for the year', note: 'to the nearest ₹10', value: rs(t.tax) },
  ];
}
