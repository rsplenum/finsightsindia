import type { Spec } from '../kit/types';
import { fixedDeposit, type Compounding } from '../../engine/everyday';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, months, percent, rupees } from '../kit/parts';

const HOW: Record<number, string> = { 1: 'yearly', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' };

const spec: Spec = {
  slug: 'fd-calculator',
  group: 'save',
  rank: 4,
  name: 'FD',
  h1: 'FD calculator',
  lede: 'Maturity value and interest on a bank fixed deposit.',
  fields: [
    rupees('amount', 'Deposit amount', 100000, 1000, 1000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 7, 1, 15, 0.05, [6.5, 7, 7.5, 8], { half: true }),
    months('months', 'Tenure', 60, 1, 120, [12, 24, 36, 60], { half: true }),
    { id: 'per', label: 'Compounding frequency', kind: 'choice', value: 4, min: 1, max: 12, step: 1, more: true,
      options: [{ value: 4, label: 'Quarterly' }, { value: 12, label: 'Monthly' }, { value: 2, label: 'Half-yearly' }, { value: 1, label: 'Yearly' }],
      hint: 'Most Indian banks compound cumulative FDs quarterly.' },
  ],
  compute(v) {
    const d = fixedDeposit(v.amount!, v.rate!, v.months!, v.per as Compounding);
    const simple = Math.round((v.amount! * v.rate! * v.months!) / 1200);
    // A term shorter than one step earns a part of a step, which comes to a little less than simple interest for the same days.
    const extra = d.interest - simple, steps = (v.per! * v.months!) / 12;
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${span(v.months!)}`,
      headline: { label: 'Maturity value', value: rs(d.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(d.interest), tone: 'good' },
        { label: 'Effective yearly rate', value: pct(d.effectivePct) },
        extra >= 0 ? { label: 'Interest on interest', value: rs(extra) } : { label: 'Below simple interest by', value: rs(-extra) },
      ],
      split: [{ label: 'Deposit', value: d.principal, shown: short(d.principal) }, { label: 'Interest', value: d.interest, shown: short(d.interest) }],
      insight: `With ${HOW[v.per!]} compounding, a ${pct(v.rate!)} rate gives an effective yield of ${pct(d.effectivePct)} a year.`,
      working: [
        { title: 'Maturity value', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Growth per compounding period', note: `${pct(v.rate!)} ÷ ${v.per}, ${HOW[v.per!]}`, value: `1 + ${pct(v.rate! / v.per!, 4)}` },
          { op: '=', label: 'Value after the first period', value: rs(Math.round(v.amount! * (1 + v.rate! / 100 / v.per!))) },
          { op: '×', label: `Growth over ${+((v.per! * v.months!) / 12).toFixed(2)} periods`, note: span(v.months!), value: (d.maturity / d.principal).toFixed(5) },
          { op: '=', label: 'Maturity value', value: rs(d.maturity) },
        ] },
        { title: 'Interest earned', lines: [
          { label: 'Simple interest on the deposit', value: rs(simple) },
          extra >= 0
            ? { op: '+', label: 'Interest on interest', value: rs(extra) }
            : { op: '−', label: steps < 1 ? 'Adjustment for a part period' : 'Rounding, to the rupee', note: steps < 1 ? 'the tenure is shorter than one period' : undefined, value: rs(-extra) },
          { op: '=', label: 'Interest earned', value: rs(d.interest) },
        ] },
      ],
      years: d.years.length > 1 ? growthYears(d.years, 'Deposit', 'Interest') : undefined,
    };
  },
  title: (r) => `FD Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `An FD of ${r.caseLine} pays ${r.headline.value} at maturity, ${r.figures[0]!.value} of it interest. See interest by deposit, TDS limits and the FD formula.`,
  capsule: (r, v) => `A fixed deposit (FD) earns a fixed rate of interest for a chosen tenure. ${short(v.amount!)} at ${pct(v.rate!)} a year for ${span(v.months!)} grows to ${r.headline.value} at maturity, including ${r.figures[0]!.value} of interest. Interest is compounded ${HOW[v.per!]}, so the effective yearly rate is ${r.figures[1]!.value}. Tax and TDS are not deducted.`,
  quick(v) {
    return {
      caption: `FD maturity value at ${pct(v.rate!)} for ${span(v.months!)}, compounded ${HOW[v.per!]}`,
      head: ['Deposit', 'Interest earned (₹)', 'Maturity value (₹)'],
      rows: [50000, 100000, 200000, 500000, 1000000, 2500000].map((amount) => {
        const x = fixedDeposit(amount, v.rate!, v.months!, v.per as Compounding);
        return { cells: [short(amount), rs(x.interest).slice(1), rs(x.maturity).slice(1)], set: { amount } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Interest compounds quarterly unless you change it under More options.',
    'A part-quarter at the end is compounded for the time it covers.',
    'Tax, TDS and penalties for early withdrawal are not deducted.',
  ],
  related: ['rd-calculator', 'compound-interest-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
