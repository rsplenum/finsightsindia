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
  lede: 'What a deposit made every month pays at the end.',
  fields: [
    rupees('monthly', 'Deposit every month', 5000, 100, 10000000, 500, [1000, 2000, 5000, 10000, 25000]),
    percent('rate', 'Interest rate a year', 6.7, 1, 15, 0.05, [6, 6.5, 6.7, 7, 7.5]),
    months('months', 'For how long', 60, 6, 120, [12, 24, 36, 60, 120]),
  ],
  compute(v) {
    const d = recurringDeposit(v.monthly!, v.rate!, v.months!);
    const first = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, v.months! / 3)), last = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, 1 / 3));
    return {
      caseLine: `${rs(v.monthly!)} a month at ${pct(v.rate!)} a year for ${span(v.months!)}`,
      headline: { label: 'You get at maturity', brief: 'At maturity', value: rs(d.maturity) },
      figures: [
        { label: 'You deposit', value: short(d.principal) },
        { label: 'Interest earned', value: rs(d.interest), tone: 'good' },
      ],
      split: [{ label: 'You deposit', value: d.principal, shown: short(d.principal) }, { label: 'Interest', value: d.interest, shown: short(d.interest) }],
      insight: `The first deposit earns for all ${v.months} months and becomes ${rs(first)}. The last earns for one month and becomes ${rs(last)}. The interest is small next to the deposits because most of the money is in for only part of the time.`,
      working: [
        { title: 'Each deposit grows for the months it stays', lines: [
          { label: 'The first deposit', note: `stays ${v.months} months`, value: rs(first) },
          { op: '+', label: `The ${v.months! - 2} deposits in between`, value: rs(d.maturity - first - last) },
          { op: '+', label: 'The last deposit', note: 'stays 1 month', value: rs(last) },
          { op: '=', label: 'You get at maturity', value: rs(d.maturity) },
          { op: '−', label: 'You deposit', note: `${rs(v.monthly!)} × ${v.months}`, value: rs(d.principal) },
          { op: '=', label: 'Interest earned', value: rs(d.interest) },
        ] },
      ],
      years: d.years.length > 1 ? growthYears(d.years, 'You deposit', 'Interest') : undefined,
    };
  },
  title: (r) => `RD Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `A recurring deposit of ${r.caseLine} pays ${r.headline.value} at maturity, ${r.figures[1]!.value} of it interest. Quarterly compounding, with the working shown.`,
  capsule: (r, v) => `A recurring deposit takes the same amount every month and pays it back with interest at the end. ${rs(v.monthly!)} a month for ${span(v.months!)} at ${pct(v.rate!)} a year pays ${r.headline.value}. You deposit ${r.figures[0]!.value}; the interest is ${r.figures[1]!.value}, compounded every quarter.`,
  quick(v) {
    return {
      caption: `RD maturity by monthly deposit, at ${pct(v.rate!)} for ${span(v.months!)}`,
      head: ['Every month', 'You deposit (₹)', 'Interest (₹)', 'At maturity (₹)'],
      rows: [500, 1000, 2000, 5000, 10000, 25000].map((monthly) => {
        const x = recurringDeposit(monthly, v.rate!, v.months!);
        return { cells: [rs(monthly), rs(x.principal).slice(1), rs(x.interest).slice(1), rs(x.maturity).slice(1)], set: { monthly } };
      }),
      note: 'Tap an amount to set the monthly deposit to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'Why does an RD earn less than an FD at the same rate?', body: [
      'In a fixed deposit all the money is in from the first day. In a recurring deposit only the first instalment is; each later one earns for fewer months. On average your money is in for about half the tenure, so the interest is roughly half of what the same total would earn as a single deposit. Compare with the <a href="/fd-calculator/">FD calculator</a>.',
    ] },
  ],
  conventions: [
    'Each deposit is made on the first day of its month.',
    'Interest is compounded every quarter, the way Indian banks and the post office work a recurring deposit; a deposit that stays part of a quarter earns for that part.',
    'Tax on the interest and penalties for a missed instalment are not deducted.',
    'Put in the rate your own bank or post office is paying today; this page does not assume one.',
  ],
  related: ['fd-calculator', 'sip-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine.replace(' a year for ', ' for ')}: ${r.headline.value}`,
};
export default spec;
