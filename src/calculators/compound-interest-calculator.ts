import type { Spec, Values } from '../kit/types';
import { compoundInterest, type Compounding } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const HOW: Record<number, string> = { 1: 'yearly', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' };

const spec: Spec = {
  slug: 'compound-interest-calculator',
  group: 'basics',
  rank: 3,
  name: 'Compound interest',
  h1: 'Compound interest calculator',
  lede: 'Maturity value with interest earned on interest.',
  fields: [
    rupees('amount', 'Principal', 100000, 1, 100000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 8, 0.1, 50, 0.25, [6, 8, 10, 12], { half: true }),
    years('years', 'Tenure', 10, 1, 50, [5, 10, 20], { half: true }),
    { id: 'per', label: 'Compounding frequency', kind: 'choice', value: 1, min: 1, max: 12, step: 1,
      options: [{ value: 1, label: 'Yearly' }, { value: 2, label: 'Half-yearly' }, { value: 4, label: 'Quarterly' }, { value: 12, label: 'Monthly' }] },
  ],
  compute(v) {
    const c = compoundInterest(v.amount!, v.rate!, v.years!, v.per as Compounding);
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const at = (y: number) => Math.round(v.amount! * Math.pow(1 + v.rate! / 100 / v.per!, v.per! * y));
      const simpleSoFar = Math.round((v.amount! * v.rate! * (i + 1)) / 100);
      return { label: String(i + 1), cells: [rs(at(i + 1) - at(i)).slice(1), rs(at(i + 1)).slice(1), rs(v.amount! + simpleSoFar).slice(1)], parts: [v.amount!, simpleSoFar, Math.max(0, at(i + 1) - v.amount! - simpleSoFar)] };
    });
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, compounded ${HOW[v.per!]}`,
      headline: { label: `Maturity value after ${yrs(v.years!)}`, brief: 'Maturity value', value: rs(c.total) },
      figures: [
        { label: 'Compound interest', value: rs(c.interest), tone: 'good' },
        { label: 'Simple interest', value: rs(c.simple) },
        { label: 'Compounding adds', value: rs(c.extra), tone: 'good' },
      ],
      split: [{ label: 'Principal', value: c.principal, shown: short(c.principal) }, { label: 'Simple interest', value: c.simple, shown: short(c.simple) }, { label: 'Interest on interest', value: c.extra, shown: short(c.extra) }],
      insight: `Compounding adds ${rs(c.extra)} over simple interest. The longer the tenure, the bigger the difference.`,
      working: [
        { title: 'Maturity value', lines: [
          { label: 'Principal', value: rs(v.amount!) },
          { op: '×', label: 'Growth per period', note: `${pct(v.rate!)} ÷ ${v.per}, ${HOW[v.per!]}`, value: `1 + ${pct(v.rate! / v.per!, 4)}` },
          { op: '=', label: 'Value after the first period', value: rs(Math.round(v.amount! * (1 + v.rate! / 100 / v.per!))) },
          { op: '×', label: `Growth over ${v.per! * v.years!} periods`, value: (c.total / c.principal).toFixed(5) },
          { op: '=', label: `Maturity value after ${yrs(v.years!)}`, value: rs(c.total) },
        ] },
        { title: 'Compound vs simple interest', lines: [
          { label: 'Simple interest', note: `${rs(v.amount!)} × ${pct(v.rate!)} × ${v.years}`, value: rs(c.simple) },
          { op: '+', label: 'Interest on interest', value: rs(c.extra) },
          { op: '=', label: 'Compound interest', value: rs(c.interest) },
        ] },
      ],
      years: { head: ['Year', 'Interest earned (₹)', 'Closing balance (₹)', 'With simple interest (₹)'], partLabels: ['Principal', 'Simple interest', 'Interest on interest'], rows },
    };
  },
  title: (r) => `Compound Interest Calculator: ${r.caseLine.split(',')[0]!.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(',')[0]} grows to ${r.headline.value} with compound interest, earning ${r.figures[0]!.value} against ${r.figures[1]!.value} at simple interest. Year-by-year schedule.`,
  capsule: (r, v) => `Compound interest is earned on both the principal and the interest already added to it. ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, compounded ${HOW[v.per!]}, grows to ${r.headline.value}. Simple interest would be ${r.figures[1]!.value}, ${r.figures[2]!.value === rs(0) ? 'the same for one year of yearly compounding' : `so compounding adds ${r.figures[2]!.value}`}. The difference grows with the rate and the tenure.`,
  quick(v: Values) {
    return {
      caption: `Simple vs compound interest on ${short(v.amount!)} at ${pct(v.rate!)}, compounded ${HOW[v.per!]}`,
      head: ['Tenure', 'Simple interest (₹)', 'Compound interest (₹)', 'Extra from compounding (₹)'],
      rows: [1, 5, 10, 20, 30].map((y) => {
        const c = compoundInterest(v.amount!, v.rate!, y, v.per as Compounding);
        return { cells: [yrs(y), rs(c.simple).slice(1), rs(c.interest).slice(1), rs(c.extra).slice(1)], set: { years: y } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Maturity value = principal × (1 + rate ÷ periods a year)^(periods a year × years).',
    'No deposits or withdrawals are made during the tenure.',
    'Tax on the interest is not deducted.',
  ],
  related: ['simple-interest-calculator', 'fd-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value}`,
};
export default spec;
