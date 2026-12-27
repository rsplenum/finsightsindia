import type { Spec } from '../kit/types';
import { recurringDeposit } from '../../engine/everyday';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, months, percent, rupees } from '../kit/parts';

const spec: Spec = {
  slug: 'rd-calculator',
  group: 'save',
  rank: 5,
  name: 'RD',
  h1: 'RD calculator',
  lede: 'Maturity value and interest on a recurring deposit.',
  fields: [
    rupees('monthly', 'Monthly deposit', 5000, 100, 10000000, 500, [2000, 5000, 10000, 25000]),
    percent('rate', 'Interest rate a year', 6.7, 1, 15, 0.05, [6, 6.5, 6.7, 7], { half: true }),
    months('months', 'Tenure', 60, 6, 120, [12, 36, 60], { half: true }),
  ],
  compute(v) {
    const d = recurringDeposit(v.monthly!, v.rate!, v.months!);
    const first = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, v.months! / 3)), last = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, 1 / 3));
    return {
      caseLine: `${rs(v.monthly!)} a month at ${pct(v.rate!)} a year for ${span(v.months!)}`,
      headline: { label: 'Maturity value', value: rs(d.maturity) },
      figures: [
        { label: 'Total deposits', value: short(d.principal) },
        { label: 'Interest earned', value: rs(d.interest), tone: 'good' },
      ],
      split: [{ label: 'Total deposits', value: d.principal, shown: short(d.principal) }, { label: 'Interest', value: d.interest, shown: short(d.interest) }],
      insight: `The first instalment earns interest for ${v.months} months and the last for only 1 month, so total interest is about half that of an FD of the same amount.`,
      working: [
        { title: 'Maturity value and interest', lines: [
          { label: 'First instalment', note: `earns for ${v.months} months`, value: rs(first) },
          { op: '+', label: `Next ${v.months! - 2} instalments`, value: rs(d.maturity - first - last) },
          { op: '+', label: 'Last instalment', note: 'earns for 1 month', value: rs(last) },
          { op: '=', label: 'Maturity value', value: rs(d.maturity) },
          { op: '−', label: 'Total deposits', note: `${rs(v.monthly!)} × ${v.months}`, value: rs(d.principal) },
          { op: '=', label: 'Interest earned', value: rs(d.interest) },
        ] },
      ],
      years: d.years.length > 1 ? growthYears(d.years, 'Total deposits', 'Interest') : undefined,
    };
  },
  title: (r) => `RD Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `A recurring deposit of ${r.caseLine} pays ${r.headline.value} at maturity, including ${r.figures[1]!.value} of interest. See RD tax and the formula.`,
  capsule: (r, v) => `A recurring deposit (RD) lets you save a fixed amount every month at a fixed interest rate. ${rs(v.monthly!)} a month for ${span(v.months!)} at ${pct(v.rate!)} a year grows to ${r.headline.value} at maturity. You deposit ${r.figures[0]!.value} in total and earn ${r.figures[1]!.value} of interest, compounded quarterly.`,
  quick(v) {
    return {
      caption: `RD maturity value at ${pct(v.rate!)} for ${span(v.months!)}`,
      head: ['Monthly deposit', 'Total deposits (₹)', 'Interest (₹)', 'Maturity value (₹)'],
      rows: [500, 1000, 2000, 5000, 10000, 25000].map((monthly) => {
        const x = recurringDeposit(monthly, v.rate!, v.months!);
        return { cells: [rs(monthly), rs(x.principal).slice(1), rs(x.interest).slice(1), rs(x.maturity).slice(1)], set: { monthly } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Each instalment is paid on the first day of the month.',
    'Interest compounds quarterly, as banks and post offices calculate it.',
    'The rate is an example. Enter the rate your bank or post office offers.',
    'Tax, TDS and penalties for missed instalments are not deducted.',
  ],
  related: ['fd-calculator', 'sip-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine.replace(' a year for ', ' for ')}: ${r.headline.value}`,
};
export default spec;
