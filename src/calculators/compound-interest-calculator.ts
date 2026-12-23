import type { Spec, Values } from '../kit/types';
import { compoundInterest, type Compounding } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const HOW: Record<number, string> = { 1: 'once a year', 2: 'every six months', 4: 'every quarter', 12: 'every month' };

const spec: Spec = {
  slug: 'compound-interest-calculator',
  group: 'basics',
  rank: 3,
  name: 'Compound interest',
  h1: 'Compound interest calculator',
  lede: 'Interest that is added to the amount and then earns interest itself.',
  fields: [
    rupees('amount', 'Amount', 100000, 1, 100000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 8, 0.1, 50, 0.25, [6, 8, 10, 12]),
    years('years', 'For how long', 10, 1, 50, [5, 10, 15, 20]),
    { id: 'per', label: 'Interest is added', kind: 'choice', value: 1, min: 1, max: 12, step: 1,
      options: [{ value: 1, label: 'Once a year' }, { value: 2, label: 'Every six months' }, { value: 4, label: 'Every quarter' }, { value: 12, label: 'Every month' }] },
  ],
  compute(v) {
    const c = compoundInterest(v.amount!, v.rate!, v.years!, v.per as Compounding);
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const at = (y: number) => Math.round(v.amount! * Math.pow(1 + v.rate! / 100 / v.per!, v.per! * y));
      const simpleSoFar = Math.round((v.amount! * v.rate! * (i + 1)) / 100);
      return { label: String(i + 1), cells: [rs(at(i + 1) - at(i)).slice(1), rs(at(i + 1)).slice(1), rs(v.amount! + simpleSoFar).slice(1)], parts: [v.amount!, simpleSoFar, Math.max(0, at(i + 1) - v.amount! - simpleSoFar)] };
    });
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, interest added ${HOW[v.per!]}`,
      headline: { label: `Amount after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: rs(c.total) },
      figures: [
        { label: 'Interest in all', value: rs(c.interest), tone: 'good' },
        { label: 'Simple interest would pay', value: rs(c.simple) },
        { label: 'Extra from compounding', value: rs(c.extra), tone: 'good' },
      ],
      split: [{ label: 'Amount', value: c.principal, shown: short(c.principal) }, { label: 'Interest on the amount', value: c.simple, shown: short(c.simple) }, { label: 'Interest on interest', value: c.extra, shown: short(c.extra) }],
      insight: `Of the ${rs(c.interest)} interest, ${rs(c.extra)} is interest earned on earlier interest. That part is nothing in year one and grows every year after.`,
      working: [
        { title: 'One step, then all of them', lines: [
          { label: 'Amount', value: rs(v.amount!) },
          { op: '×', label: 'Interest for one step', note: `${pct(v.rate!)} ÷ ${v.per}, added ${HOW[v.per!]}`, value: `1 + ${pct(v.rate! / v.per!, 4)}` },
          { op: '=', label: 'After the first step', value: rs(Math.round(v.amount! * (1 + v.rate! / 100 / v.per!))) },
          { op: '×', label: `Repeated for ${v.per! * v.years!} steps in all`, value: (c.total / c.principal).toFixed(5) },
          { op: '=', label: `Amount after ${yrs(v.years!)}`, value: rs(c.total) },
        ] },
        { title: 'Against simple interest', lines: [
          { label: 'Simple interest', note: `${rs(v.amount!)} × ${pct(v.rate!)} × ${v.years}`, value: rs(c.simple) },
          { op: '+', label: 'Interest on interest', value: rs(c.extra) },
          { op: '=', label: 'Compound interest', value: rs(c.interest) },
        ] },
      ],
      years: { head: ['Year', 'Interest this year (₹)', 'Amount at year end (₹)', 'With simple interest (₹)'], partLabels: ['Amount', 'Interest on the amount', 'Interest on interest'], rows },
    };
  },
  title: (r) => `Compound Interest Calculator: ${r.caseLine.split(',')[0]!.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(',')[0]} grows to ${r.headline.value} with compound interest, against ${r.figures[1]!.value} of simple interest. See the interest earned on interest, year by year.`,
  capsule: (r, v) => `Compound interest adds each period's interest to the amount, so the next period's interest is worked on a larger sum. ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, with interest added ${HOW[v.per!]}, becomes ${r.headline.value}. Simple interest on the same figures would pay ${r.figures[1]!.value}; ${r.figures[2]!.value === rs(0) ? 'one year with interest added once pays the same, so nothing has yet been earned on interest' : `the extra ${r.figures[2]!.value} is interest earned on interest`}.`,
  quick(v: Values) {
    return {
      caption: `Simple against compound interest on ${short(v.amount!)} at ${pct(v.rate!)}, added ${HOW[v.per!]}`,
      head: ['After', 'Simple interest (₹)', 'Compound interest (₹)', 'Extra from compounding (₹)'],
      rows: [1, 5, 10, 20, 30].map((y) => {
        const c = compoundInterest(v.amount!, v.rate!, y, v.per as Compounding);
        return { cells: [yrs(y), rs(c.simple).slice(1), rs(c.interest).slice(1), rs(c.extra).slice(1)], set: { years: y } };
      }),
      note: 'Tap a period to set how long the money stays to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'It works for you and against you', body: [
      'On savings, compounding is why money left alone grows faster the longer it stays. On debt it runs the other way: unpaid interest on a credit card or an overdue loan is added to what you owe, and the next month\'s interest is charged on the larger sum. The arithmetic is identical; only the side you are on changes.',
      'How often interest is added matters a little. The same 8% added every quarter ends slightly higher than 8% added once a year, because each quarter\'s interest starts earning sooner. Try the choices above.',
    ] },
  ],
  conventions: [
    'Amount after n years = amount × (1 + rate ÷ steps a year) raised to (steps a year × years).',
    'Nothing is added or withdrawn in between.',
    'Tax on the interest is not deducted.',
  ],
  related: ['simple-interest-calculator', 'fd-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value}`,
};
export default spec;
