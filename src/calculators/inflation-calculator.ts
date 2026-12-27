import type { Spec, Values } from '../kit/types';
import { inflation } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'inflation-calculator',
  group: 'basics',
  rank: 6,
  name: 'Inflation',
  h1: 'Inflation calculator',
  lede: 'What today\'s cost becomes later, and what today\'s money will buy.',
  fields: [
    rupees('amount', 'Cost today', 100000, 1, 100000000000, 10000, [50000, 100000, 1000000, 5000000]),
    percent('rate', 'Prices rising each year', 6, 0.1, 30, 0.5, [4, 5, 6, 7, 8]),
    years('years', 'How many years ahead', 15, 1, 60, [5, 10, 15, 20, 30]),
  ],
  compute(v) {
    const x = inflation(v.amount!, v.rate!, v.years!);
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const y = inflation(v.amount!, v.rate!, i + 1);
      return { label: String(i + 1), cells: [rs(y.later).slice(1), rs(y.buys).slice(1)], parts: [y.later] };
    });
    const half = Math.log(2) / Math.log(1 + v.rate! / 100);
    return {
      caseLine: `${short(v.amount!)} today, prices rising ${pct(v.rate!)} a year, ${yrs(v.years!)} ahead`,
      headline: { label: `The same thing will cost`, brief: 'Will cost', value: short(x.later) },
      figures: [
        { label: 'Price rises by', value: `${times(x.later / v.amount!)}`.replace(' times', '×') },
        { label: `${short(v.amount!)} in cash buys`, value: short(x.buys), tone: 'bad' },
      ],
      insight: `At ${pct(v.rate!)} a year, prices double about every ${half.toFixed(1)} years. Money that earns less than ${pct(v.rate!)} after tax is losing what it can buy.`,
      working: [
        { title: 'The cost later', lines: [
          { label: 'Cost today', value: rs(v.amount!) },
          { op: '×', label: 'One year of rising prices', value: `1 + ${pct(v.rate!)}` },
          { op: '=', label: 'Cost after 1 year', value: rs(inflation(v.amount!, v.rate!, 1).later) },
          // One year ahead, the line above is already the answer.
          ...(v.years! > 1 ? [
            { op: '×' as const, label: `The same again, ${v.years! - 1} more time${v.years === 2 ? '' : 's'}`, value: Math.pow(1 + v.rate! / 100, v.years! - 1).toFixed(4) },
            { op: '=' as const, label: `Cost after ${yrs(v.years!)}`, value: rs(x.later) },
          ] : []),
        ] },
        { title: 'What the same money buys later', lines: [
          { label: 'Money kept as cash', value: rs(v.amount!) },
          { op: '÷', label: `Prices after ${yrs(v.years!)}`, value: times(x.later / v.amount!) },
          { op: '=', label: 'What it buys, in today\'s terms', value: rs(x.buys) },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Cost by then (₹)', `What ${short(v.amount!)} buys (₹)`], partLabels: ['Cost by then'], rows } : undefined,
    };
  },
  title: (r) => `Inflation Calculator: ${r.caseLine.split(' today')[0]} today costs ${r.headline.value} later`,
  description: (r) => `${r.caseLine}: the same thing costs ${r.headline.value}, and the same money buys only ${r.figures[1]!.value} worth. Year-by-year table with the working.`,
  capsule: (r, v) => `Inflation is the yearly rise in prices. Something that costs ${short(v.amount!)} today will cost ${r.headline.value} in ${yrs(v.years!)} if prices rise ${pct(v.rate!)} a year. Seen the other way, ${short(v.amount!)} kept as cash for that long will buy only what ${r.figures[1]!.value} buys now.`,
  quick(v: Values) {
    return {
      caption: `What ${short(v.amount!)} of today's spending costs in ${yrs(v.years!)}`,
      head: ['Prices rising', 'Cost by then (₹)', `What ${short(v.amount!)} buys (₹)`],
      rows: [4, 5, 6, 7, 8, 10].map((rate) => {
        const x = inflation(v.amount!, rate, v.years!);
        return { cells: [`${pct(rate)} a year`, rs(x.later).slice(1), rs(x.buys).slice(1)], set: { rate } };
      }),
      note: 'Tap a rate to set the rise in prices to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'How do you plan a goal in future prices?', body: [
      'Plan goals in the prices of the year you will pay for them. If a course costs ₹10 lakh today and your child starts in 15 years, the figure to save for is what ₹10 lakh becomes by then, not ₹10 lakh. Work it out here, then put that amount into the <a href="/sip-goal-calculator/">SIP goal calculator</a>.',
      'Not everything rises at the same pace. Education and medical costs in India have often risen faster than everyday prices, so a higher rate is the cautious choice for those goals. The rate is yours to set: this page does not assume what prices will do.',
    ] },
  ],
  conventions: [
    'Cost later = cost today × (1 + rate) raised to the number of years.',
    'What money buys later = amount ÷ the same factor.',
    'One rate is used for every year. Actual inflation changes from year to year.',
  ],
  related: ['sip-goal-calculator', 'fd-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine.replace(', prices rising', ' at').replace(' ahead', '')}: ${r.headline.value}`,
};
export default spec;
