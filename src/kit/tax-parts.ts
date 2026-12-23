/** The paper sum of income tax on a taxable income, shared by every page that shows tax (one sum, one wording). */
import type { Line } from './types';
import { paperSum } from './parts';
import DATA from '../../engine/data/income-tax.json';
import type { RegimeTax } from '../../engine/income-tax';
import { rs, short } from './format';

export const REGIME = { new: 'new regime', old: 'old regime' } as const;

/** From taxable income to the year's tax: each slab, the rebate, any relief, surcharge and cess. */
export function taxLines(t: RegimeTax): Line[] {
  const d = DATA[t.regime], sum = paperSum();
  const slabs = t.slabs.filter((s) => s.amount > 0);
  if (!slabs.length) sum.start('No taxable income', 0);
  slabs.forEach((s, i) => {
    const label = s.ratePct ? `${s.ratePct}% on ${rs(s.amount)}` : `Nil on the first ${rs(s.amount)}`;
    const note = s.ratePct ? `the part ${s.to && s.to <= t.taxable ? `from ${short(s.from)} to ${short(s.to)}` : `above ${short(s.from)}`}` : undefined;
    if (i) sum.plus(label, s.tax, note); else sum.start(label, s.tax, note);
  });
  sum.total('Tax on the slabs');
  if (t.rebate > 0) sum.less('Rebate', t.rebate, `taxable income is within ${short(d.rebate.incomeUpTo)}`);
  if (t.rebateRelief > 0) sum.less('Relief just above the rebate limit', t.rebateRelief, `tax is held to the income above ${short(d.rebate.incomeUpTo)}`);
  if (t.surcharge > 0) sum.plus(`Surcharge at ${t.surchargePct}%`, t.surcharge);
  if (t.surchargeRelief > 0) sum.less('Relief at the surcharge threshold', t.surchargeRelief);
  sum.plus(`Health and Education Cess at ${DATA.cessPct}%`, t.cess);
  return taxed(sum, t.tax, 'Income tax for the year').lines;
}

/** The last line of a sum that the law rounds to the nearest ₹10, with the rounding shown as a line when it moves the figure. */
export const taxed = (sum: ReturnType<typeof paperSum>, to: number, label: string) =>
  sum.settle(to, 'Rounded up to the nearest ₹10', 'Rounded down to the nearest ₹10').total(label);
