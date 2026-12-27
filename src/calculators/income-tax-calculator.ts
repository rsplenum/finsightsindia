import type { Line, Result, Spec } from '../kit/types';
import DATA from '../../engine/data/income-tax.json';
import { compare, nilUpTo, type Age, type RegimeTax, type TaxIn } from '../../engine/income-tax';
import { pct, rs, short } from '../kit/format';
import { choice, rupees } from '../kit/parts';
import { REGIME as NAME, taxLines, taxed } from '../kit/tax-parts';
import { paperSum } from '../kit/parts';

const input = (v: Record<string, number>): TaxIn => ({ salary: v.salary!, other: v.other!, age: v.age as Age, deductions: v.deductions! });

/** One regime's sum as two paper blocks: income down to taxable income, then the tax on it. */
function blocks(t: RegimeTax, x: TaxIn): { title: string; lines: Line[] }[] {
  const Name = t.regime === 'new' ? 'New regime' : 'Old regime';
  return [
    { title: `${Name}: taxable income`, lines: taxed((() => {
      const sum = paperSum().start('Yearly gross salary', x.salary);
      if (x.other > 0) sum.plus('Other income', x.other);
      sum.less('Standard deduction', t.standard, 'from salary');
      if (t.regime === 'old') sum.less('Deductions claimed', t.deductions);
      return sum;
    })(), t.taxable, 'Taxable income').lines },
    { title: `${Name}: income tax`, lines: taxLines(t) },
  ];
}

/** The sum of the tax said short, for the room under the two bars. It is the same five lines at every income, so nothing on the page moves as
 * the salary does: the highest slab reached, all the slabs under it, the rebate or the surcharge, the cess, and the tax. Every slab has a line
 * of its own in the step-by-step calculation. The law's rounding to ₹10 is in the cess line, so the five add up as printed. */
function slip(t: RegimeTax): NonNullable<NonNullable<Result['bars']>['ledger']> {
  const taxed = t.slabs.filter((s) => s.amount > 0 && s.ratePct > 0), top = taxed.at(-1), under = taxed.at(-2);
  const highest = Math.round(top?.tax ?? 0), lower = Math.round(taxed.reduce((a, s) => a + s.tax, 0)) - highest;
  const change = Math.round(t.surcharge - t.surchargeRelief - t.rebate - t.rebateRelief), cess = t.tax - lower - highest - change;
  return { title: t.regime === 'new' ? 'New regime tax by slab' : 'Old regime tax by slab', rows: [
    { name: under ? `Slabs up to ${under.ratePct}%` : 'Lower slabs', shown: rs(lower) },
    { name: top ? `Highest slab, ${top.ratePct}%` : 'Highest slab', shown: rs(highest) },
    { name: t.rebate > 0 ? 'Rebate' : t.rebateRelief > 0 ? 'Marginal relief' : t.surcharge > 0 ? `Surcharge${t.surchargeRelief > 0 ? ', after relief' : ''}` : 'Rebate or surcharge', shown: rs(change) },
    { name: `Cess at ${DATA.cessPct}%, rounded`, shown: rs(cess) },
    { name: 'Income tax', shown: rs(t.tax), total: true },
  ] };
}

const plain = (salary: number, deductions = 0): TaxIn => ({ salary, other: 0, age: 0, deductions });
const deducted = (d: number) => (d > 0 ? `${short(d)} of deductions` : 'no deductions');
const NIL_NEW = Math.floor(nilUpTo('new') / 1000) * 1000;

const spec: Spec = {
  slug: 'income-tax-calculator',
  group: 'tax',
  name: 'Income tax',
  h1: 'Income tax calculator, FY 2026-27',
  lede: 'Compare tax in the new and old regimes.',
  fields: [
    rupees('salary', 'Yearly gross salary', 1500000, 0, 1000000000, 50000, [700000, 1000000, 1500000, 3000000],
      { slide: [0, 20000000], hint: 'Gross salary for April to March, before any deduction.' }),
    rupees('deductions', 'Old regime deductions', 150000, 0, 100000000, 10000, [0, 150000, 200000, 400000],
      { hint: 'Total of 80C, 80D, exempt HRA, home loan interest and so on. The standard deduction is added automatically.' }),
    rupees('other', 'Other income taxed at slab rates', 0, 0, 1000000000, 10000, undefined, { more: true, hint: 'Interest, pension or net rental income. Exclude capital gains.' }),
    choice('age', 'Age group', 0, [{ value: 0, label: 'Below 60' }, { value: 1, label: '60 to 79' }, { value: 2, label: '80 and above' }], { more: true, hint: 'Affects the old regime only.' }),
  ],
  compute(v) {
    const x = input(v), c = compare(x);
    const low = c.lower === 'old' ? c.old : c.new, high = c.lower === 'old' ? c.new : c.old;
    const caseLine = `${short(x.salary)} salary${x.other > 0 ? `, ${short(x.other)} other income` : ''}, ${x.deductions > 0 ? short(x.deductions) : 'no'} old-regime deductions`;
    const gross = low.gross;
    const insight =
      c.new.tax === 0 && c.old.tax === 0 ? 'No income tax is payable in either regime.'
      : c.new.tax === 0 ? `No tax in the new regime: the rebate covers taxable income up to ${short(DATA.new.rebate.incomeUpTo)}.`
      : c.lower === 'old' ? `The old regime saves ${rs(c.saving)} and stays cheaper from ${short(c.breakEven ?? 0)} of deductions.`
      : c.breakEven !== undefined ? `The old regime is cheaper only if deductions reach ${rs(c.breakEven)}. You entered ${rs(x.deductions)}.`
      : 'Tax is the same in both regimes.';
    return {
      caseLine,
      headline: { label: c.lower === 'same' ? 'Income tax, either regime' : `Income tax, ${NAME[low.regime]}`, brief: c.lower === 'same' ? 'Tax, either regime' : `Tax, ${NAME[low.regime]}`, value: rs(low.tax) },
      figures: [
        { label: `Tax in the ${NAME[high.regime]}`, value: rs(high.tax) },
        { label: c.lower === 'same' ? 'Difference' : `Saved in ${NAME[low.regime]}`, value: rs(c.saving), tone: c.saving > 0 ? 'good' : undefined },
        { label: 'Monthly tax', value: rs(low.tax / 12) },
        { label: 'Effective tax rate', value: pct(gross > 0 ? (low.tax / gross) * 100 : 0) },
      ],
      split: gross > 0 ? [{ label: 'Income after tax', value: gross - low.tax, shown: short(gross - low.tax) }, { label: 'Income tax', value: low.tax, shown: short(low.tax) }] : undefined,
      bars: { title: 'Tax by regime', rows: [{ name: 'New regime', value: c.new.tax, shown: rs(c.new.tax), lit: c.lower !== 'old' }, { name: 'Old regime', value: c.old.tax, shown: rs(c.old.tax), lit: c.lower !== 'new' }],
        // Where the new regime charges nothing no deduction can beat it: the scale stays, and says so.
        scale: { title: 'When the old regime becomes cheaper', at: { name: 'Deductions entered', value: x.deductions, shown: rs(x.deductions) }, to: { name: 'Deductions needed', value: c.breakEven, shown: c.breakEven === undefined ? 'Never cheaper' : rs(c.breakEven) } },
        ledger: slip(low) },
      insight,
      working: [...blocks(c.new, x), ...blocks(c.old, x)],
    };
  },
  title: () => 'Income Tax Calculator FY 2026-27: Old vs New Regime',
  description: (r) => `${r.caseLine.split(',')[0]} in FY 2026-27: ${r.headline.value} tax in the new regime, ${r.figures[0]!.value} in the old with ₹1.5 lakh of deductions. Slabs, rebate and break-even.`,
  capsule: (r, v) => {
    const c = compare(input(v));
    const tips = c.breakEven === undefined ? 'The new regime charges no tax at this income, so the old regime cannot be cheaper.'
      : c.breakEven === 0 ? 'The old regime is cheaper here even without deductions.'
      : `The new regime is cheaper unless your deductions reach ${rs(c.breakEven)}.`;
    return `For the tax year 2026-27, a salary of ${short(v.salary!)}${v.other ? ` with ${short(v.other)} of other income` : ''} attracts income tax of ${rs(c.new.tax)} in the new regime and ${rs(c.old.tax)} in the old regime with ${deducted(v.deductions!)}. ${tips} A salary of up to ${short(NIL_NEW)} is tax-free in the new regime.`;
  },
  quick: (v) => ({
    caption: `Income tax by salary, FY 2026-27, with ${deducted(v.deductions!)} in the old regime${v.other ? `, with ${short(v.other)} of other income` : ''}`,
    head: ['Yearly salary', 'New regime tax (₹)', 'Old regime tax (₹)', 'New regime, monthly (₹)', 'Break-even deductions (₹)'],
    rows: [700000, 1000000, NIL_NEW, 1500000, 2000000, 2500000, 3000000, 5000000].map((salary) => {
      const c = compare(input({ ...v, salary }));
      return { cells: [short(salary), rs(c.new.tax).slice(1), rs(c.old.tax).slice(1), rs(c.new.tax / 12).slice(1), c.breakEven === undefined ? 'None' : rs(c.breakEven).slice(1)], set: { salary } };
    }),
    note: 'Break-even deductions: the old regime is cheaper above this amount. Tap a row to load it. Other inputs stay the same.',
  }),
  conventions: [
    `For a resident individual, tax year ${DATA.taxYear} (${DATA.period}).`,
    `Standard deduction from salary: ${rs(DATA.new.standardDeduction)} in the new regime and ${rs(DATA.old.standardDeduction)} in the old.`,
    'Deductions are used as entered. Individual limits, such as ₹1.5 lakh under section 80C, are not checked.',
    'Taxable income and final tax are rounded to the nearest ₹10.',
    'Monthly tax is yearly tax ÷ 12. Your employer\'s deduction may vary from month to month.',
  ],
  sources: DATA.sources.slice(0, 6).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  rank: 1,
  related: ['salary-calculator', 'epf-calculator', 'ppf-calculator', 'home-loan-emi-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} tax in the new regime`,
};
export default spec;

/** One salary's own tax page: the same sum opened at that salary, with the words true of that salary alone. */
const TAX_CASES = [7, 8, 10, 12, 12.75, 13, 15, 18, 20, 25, 30, 40, 50, 75, 100].map((n) => n * 1e5);
const lakh = (salary: number) => short(salary).replace('₹', '');
const caseSlug = (salary: number) => `income-tax-on-${lakh(salary).replace('.', '-').replace(' ', '-')}-salary`;
function caseSpec(salary: number): Spec {
  const isOpening = (v: Record<string, number>) => v.salary === salary && !v.deductions && !v.other && !v.age;
  const c = compare(plain(salary)), t = c.new, o = c.old;
  const i = TAX_CASES.indexOf(salary), near = TAX_CASES.slice(Math.max(0, Math.min(i - 2, TAX_CASES.length - 5)), Math.max(5, i + 3));
  const verdict = t.tax === 0 ? (o.tax === 0 ? '' : ' Since the new regime charges nothing, old regime deductions cannot give a lower tax.')
    : c.breakEven !== undefined ? ` The old regime becomes cheaper only if deductions other than the standard deduction exceed ${rs(c.breakEven)}.` : '';
  return {
    slug: caseSlug(salary), under: 'income-tax-calculator', group: 'tax', name: lakh(salary),
    h1: `Income tax on ${short(salary)} salary, FY 2026-27`,
    lede: 'Tax in the new and old regimes, FY 2026-27.',
    fields: spec.fields.map((f) => (f.id === 'salary' ? { ...f, value: salary } : f.id === 'deductions' ? { ...f, value: 0 } : f)),
    compute: spec.compute,
    title: () => `Income tax on ${short(salary)} salary: ${t.tax === 0 ? 'nil' : rs(t.tax)}, FY 2026-27`,
    description: () => `A salary of ${short(salary)} pays ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax`} in the new regime in FY 2026-27 (AY 2027-28), and ${rs(o.tax)} in the old regime before deductions.`,
    // The page's own words while its boxes hold its own case; once the reader changes a figure, the words follow the boxes.
    capsule: (r, v) => !isOpening(v) ? spec.capsule(r, v) : `For the tax year 2026-27, a salary of ${short(salary)} attracts ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax, ${rs(t.tax / 12)} a month,`} in the new regime. In the old regime the tax is ${rs(o.tax)} before any deductions other than the standard deduction.${verdict}`,
    quick: () => ({
      caption: `Income tax on salaries near ${short(salary)}`,
      head: ['Yearly salary', 'New regime tax (₹)', 'Old regime tax (₹)', 'New regime, monthly (₹)'],
      rows: near.map((s) => { const k = compare(plain(s)); return { cells: [short(s), rs(k.new.tax).slice(1), rs(k.old.tax).slice(1), rs(k.new.tax / 12).slice(1)], href: s === salary ? undefined : `/${caseSlug(s)}/` }; }),
      note: 'Salary income only, age below 60, with only the standard deduction in the old regime.',
    }),
    conventions: spec.conventions, sources: spec.sources,
    related: ['income-tax-calculator', 'salary-calculator', 'epf-calculator', 'ppf-calculator', 'sip-calculator', 'fd-calculator'],
    card: () => `${t.tax === 0 ? 'No tax' : rs(t.tax)} in the new regime`,
  };
}
export const variants: Spec[] = TAX_CASES.map(caseSpec);
