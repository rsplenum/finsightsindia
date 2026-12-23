import type { Spec } from '../kit/types';
import { fixedDeposit, type Compounding } from '../../engine/everyday';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, months, percent, rupees } from '../kit/parts';

const HOW: Record<number, string> = { 1: 'once a year', 2: 'every six months', 4: 'every quarter', 12: 'every month' };

const spec: Spec = {
  slug: 'fd-calculator',
  group: 'save',
  rank: 4,
  name: 'FD',
  h1: 'FD calculator',
  lede: 'What a fixed deposit pays when it matures.',
  fields: [
    rupees('amount', 'Deposit', 100000, 1000, 1000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 7, 1, 15, 0.05, [6, 6.5, 7, 7.5, 8]),
    months('months', 'For how long', 60, 1, 120, [12, 24, 36, 60, 120]),
    { id: 'per', label: 'Interest is added', kind: 'choice', value: 4, min: 1, max: 12, step: 1, more: true,
      options: [{ value: 4, label: 'Every quarter' }, { value: 12, label: 'Every month' }, { value: 2, label: 'Every six months' }, { value: 1, label: 'Once a year' }],
      hint: 'Banks in India add interest to a cumulative FD every quarter. Change it only if yours says otherwise.' },
  ],
  compute(v) {
    const d = fixedDeposit(v.amount!, v.rate!, v.months!, v.per as Compounding);
    const simple = Math.round((v.amount! * v.rate! * v.months!) / 1200);
    // A term shorter than one step earns a part of a step, which comes to a little less than simple interest for the same days.
    const extra = d.interest - simple, steps = (v.per! * v.months!) / 12;
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${span(v.months!)}`,
      headline: { label: 'You get at maturity', brief: 'At maturity', value: rs(d.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(d.interest), tone: 'good' },
        { label: 'Real yearly rate', value: pct(d.effectivePct) },
        extra >= 0 ? { label: 'Interest earned on interest', value: rs(extra) } : { label: 'Short of simple interest by', value: rs(-extra) },
      ],
      split: [{ label: 'Deposit', value: d.principal, shown: short(d.principal) }, { label: 'Interest', value: d.interest, shown: short(d.interest) }],
      insight: `Because interest is added ${HOW[v.per!]} and then earns interest itself, ${pct(v.rate!)} works out to ${pct(d.effectivePct)} a year.`,
      working: [
        { title: 'One step, then all of them', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: `Interest for one step`, note: `${pct(v.rate!)} a year ÷ ${v.per}, added ${HOW[v.per!]}`, value: `1 + ${pct(v.rate! / v.per!, 4)}` },
          { op: '=', label: 'After the first step', value: rs(Math.round(v.amount! * (1 + v.rate! / 100 / v.per!))) },
          { op: '×', label: `Repeated for ${+((v.per! * v.months!) / 12).toFixed(2)} steps in all`, note: span(v.months!), value: (d.maturity / d.principal).toFixed(5) },
          { op: '=', label: 'You get at maturity', value: rs(d.maturity) },
        ] },
        { title: 'Where the interest comes from', lines: [
          { label: 'Interest on the deposit alone', note: 'what simple interest would pay', value: rs(simple) },
          extra >= 0
            ? { op: '+', label: 'Interest earned on interest', value: rs(extra) }
            : { op: '−', label: steps < 1 ? 'Less, as the term is shorter than one step' : 'Less, to the nearest rupee', note: steps < 1 ? 'part of a step earns a little under simple interest' : undefined, value: rs(-extra) },
          { op: '=', label: 'Interest earned', value: rs(d.interest) },
        ] },
      ],
      years: d.years.length > 1 ? growthYears(d.years, 'Deposit', 'Interest') : undefined,
    };
  },
  title: (r) => `FD Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `An FD of ${r.caseLine} pays ${r.headline.value} at maturity, ${r.figures[0]!.value} of it interest. Quarterly compounding, with the working shown.`,
  capsule: (r, v) => `A fixed deposit locks money with a bank at a set rate. ${short(v.amount!)} at ${pct(v.rate!)} a year for ${span(v.months!)} pays ${r.headline.value} at maturity: ${r.figures[0]!.value} of interest. The interest is added ${HOW[v.per!]} and then earns interest too, so the real yearly rate is ${r.figures[1]!.value}.`,
  quick(v) {
    return {
      caption: `FD maturity by deposit, at ${pct(v.rate!)} for ${span(v.months!)}, interest added ${HOW[v.per!]}`,
      head: ['Deposit', 'Interest earned (₹)', 'At maturity (₹)'],
      rows: [50000, 100000, 200000, 500000, 1000000, 2500000].map((amount) => {
        const x = fixedDeposit(amount, v.rate!, v.months!, v.per as Compounding);
        return { cells: [short(amount), rs(x.interest).slice(1), rs(x.maturity).slice(1)], set: { amount } };
      }),
      note: 'Tap a row to set the deposit to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'Cumulative and payout deposits', body: [
      'This page works a cumulative deposit: the bank keeps adding interest to the deposit and pays everything at the end. A payout deposit instead sends the interest to your account every month or quarter. It pays a little less in all, because the interest paid out stops earning.',
    ] },
    { h: 'What you actually keep', body: [
      'FD interest is added to your income for the year and taxed at your own rate, and a bank may deduct tax before paying it. So the figure above is before tax. Prices also rise while the money is locked: if they rise as fast as the deposit earns, the larger amount buys no more than the deposit did. The <a href="/inflation-calculator/">inflation calculator</a> shows that side.',
    ] },
  ],
  conventions: [
    'Interest is compounded every quarter unless you choose otherwise under More options.',
    'A tenure that is not a whole number of quarters is compounded for the part-quarter as well.',
    'Tax on the interest and any penalty for breaking the deposit early are not deducted.',
  ],
  related: ['rd-calculator', 'compound-interest-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
