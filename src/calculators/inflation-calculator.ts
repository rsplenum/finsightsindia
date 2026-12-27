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
  lede: 'Future cost of today\'s expenses after inflation.',
  fields: [
    rupees('amount', 'Cost today', 100000, 1, 100000000000, 10000, [50000, 100000, 1000000, 5000000]),
    percent('rate', 'Inflation rate a year', 6, 0.1, 30, 0.5, [4, 5, 6, 8], { half: true }),
    years('years', 'Years from now', 15, 1, 60, [5, 10, 15, 20], { half: true }),
  ],
  compute(v) {
    const x = inflation(v.amount!, v.rate!, v.years!);
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const y = inflation(v.amount!, v.rate!, i + 1);
      return { label: String(i + 1), cells: [rs(y.later).slice(1), rs(y.buys).slice(1)], parts: [y.later] };
    });
    const half = Math.log(2) / Math.log(1 + v.rate! / 100);
    return {
      caseLine: `${short(v.amount!)} today, ${pct(v.rate!)} inflation, ${yrs(v.years!)}`,
      headline: { label: `Cost after ${yrs(v.years!)}`, brief: 'Future cost', value: short(x.later) },
      figures: [
        { label: 'Price increase', value: `${times(x.later / v.amount!)}`.replace(' times', '×') },
        { label: 'Added by inflation', value: short(x.later - v.amount!) },
        { label: 'Cash will be worth', value: short(x.buys), tone: 'bad' },
      ],
      split: x.later > v.amount! ? [{ label: 'Cost today', value: v.amount!, shown: short(v.amount!) }, { label: 'Added by inflation', value: x.later - v.amount!, shown: short(x.later - v.amount!) }] : undefined,
      insight: `At ${pct(v.rate!)} inflation, prices double about every ${half.toFixed(1)} years.`,
      working: [
        { title: 'Future cost', lines: [
          { label: 'Cost today', value: rs(v.amount!) },
          { op: '×', label: 'Inflation for one year', value: `1 + ${pct(v.rate!)}` },
          { op: '=', label: 'Cost after 1 year', value: rs(inflation(v.amount!, v.rate!, 1).later) },
          // One year ahead, the line above is already the answer.
          ...(v.years! > 1 ? [
            { op: '×' as const, label: `Next ${yrs(v.years! - 1)}`, value: Math.pow(1 + v.rate! / 100, v.years! - 1).toFixed(4) },
            { op: '=' as const, label: `Cost after ${yrs(v.years!)}`, value: rs(x.later) },
          ] : []),
        ] },
        { title: 'Future value of cash', lines: [
          { label: 'Cash today', value: rs(v.amount!) },
          { op: '÷', label: `Price increase over ${yrs(v.years!)}`, value: times(x.later / v.amount!) },
          { op: '=', label: 'Value in today\'s money', value: rs(x.buys) },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Future cost (₹)', `Value of ${short(v.amount!)} cash (₹)`], partLabels: ['Future cost'], rows } : undefined,
    };
  },
  title: (r) => `Inflation Calculator India: ${r.caseLine.split(' today')[0]} in 15 Years`,
  description: (r) => `${r.caseLine}: the cost rises to ${r.headline.value}, and the same cash is worth only ${r.figures[1]!.value}. See the year-by-year schedule.`,
  capsule: (r, v) => `Inflation is the yearly rise in prices. At ${pct(v.rate!)} inflation, something that costs ${short(v.amount!)} today will cost ${r.headline.value} in ${yrs(v.years!)}. Over the same period, ${short(v.amount!)} kept as cash falls in value to ${r.figures[1]!.value} in today's money. Your savings must earn more than inflation after tax to grow in real terms.`,
  quick(v: Values) {
    return {
      caption: `Future cost of ${short(v.amount!)} after ${yrs(v.years!)}`,
      head: ['Inflation rate', 'Future cost (₹)', `Value of ${short(v.amount!)} cash (₹)`],
      rows: [4, 5, 6, 7, 8, 10].map((rate) => {
        const x = inflation(v.amount!, rate, v.years!);
        return { cells: [pct(rate), rs(x.later).slice(1), rs(x.buys).slice(1)], set: { rate } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Future cost = cost today × (1 + inflation)^years.',
    'The same inflation rate applies every year. Actual inflation varies.',
    'The 6% default is an assumption, not a forecast.',
  ],
  related: ['sip-goal-calculator', 'fd-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
