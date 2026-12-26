import type { Spec } from '../kit/types';
import { grow } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { growthYears, percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'lumpsum-calculator',
  group: 'invest',
  rank: 3,
  name: 'Lump sum',
  h1: 'Lump sum calculator',
  lede: 'What a one-time investment grows to if left alone.',
  fields: [
    rupees('amount', 'Amount invested once', 500000, 1000, 1000000000, 50000, [100000, 500000, 1000000, 2500000]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [7, 10, 12, 15]),
    years('years', 'For how long', 10, 1, 40, [5, 10, 15, 20]),
  ],
  compute(v) {
    const g = grow({ start: v.amount!, annualPct: v.rate!, years: v.years! });
    const double = Math.log(2) / Math.log(1 + v.rate! / 100);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'You put in', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: 'Your money becomes', value: times(g.value / g.invested) },
      ],
      split: [{ label: 'You put in', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: `At ${pct(v.rate!)} a year, money doubles about every ${double.toFixed(1)} years. In ${yrs(v.years!)} that is ${(v.years! / double).toFixed(1)} doublings.`,
      working: [
        { title: 'Year one, then every year after', lines: [
          { label: 'Amount invested', value: rs(v.amount!) },
          { op: '×', label: 'One year of growth', value: `1 + ${pct(v.rate!)}` },
          { op: '=', label: 'After 1 year', value: rs(g.years[0]!.value) },
          { op: '×', label: `The same again, ${v.years! - 1} more time${v.years === 2 ? '' : 's'}`, note: `each year grows last year's total`, value: Math.pow(1 + v.rate! / 100, v.years! - 1).toFixed(4) },
          { op: '=', label: `After ${yrs(v.years!)}`, value: rs(g.value) },
        ] },
      ],
      years: growthYears(g.years, 'You put in'),
    };
  },
  title: (r) => `Lump Sum Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}, ${r.figures[2]!.value} what you put in. Year-by-year table and the working shown.`,
  capsule: (r, v) => `A lump sum is money invested once and left to grow. ${short(v.amount!)} at ${pct(v.rate!)} a year becomes ${r.headline.value} in ${yrs(v.years!)}, ${r.figures[2]!.value} what you put in. Each year's growth is added to the total and grows the next year too, which is why the later years add more rupees than the early ones.`,
  quick(v) {
    return {
      caption: `What ${short(v.amount!)} becomes at ${pct(v.rate!)} a year`,
      head: ['Left for', 'Growth (₹)', 'Value (₹)', 'Times your money'],
      rows: [3, 5, 10, 15, 20, 25].map((y) => {
        const g = grow({ start: v.amount!, annualPct: v.rate!, years: y });
        return { cells: [yrs(y), rs(g.gain).slice(1), rs(g.value).slice(1), (g.value / g.invested).toFixed(2)], set: { years: y } };
      }),
      note: 'Tap a period to set the years to it. The amount and the return stay as you set them.',
    };
  },
  sections: [
    { h: 'Is one payment better than many?', body: [
      'A lump sum has all its money working from the first day, so at the same steady return it ends higher than the same total spread over monthly instalments. The price is risk of timing: all of it is exposed to whatever the market does next. Monthly instalments buy at many prices instead of one.',
      'The <a href="/sip-calculator/">SIP calculator</a> works the monthly route. Many people with a large sum do both: part now, the rest in instalments over a year or two.',
    ] },
  ],
  conventions: [
    'Growth is added once a year: 12% a year means ₹1 lakh is ₹1.12 lakh after one year.',
    'The return is the same every year. Real returns differ year to year, and their order matters.',
    'Fund fees and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'cagr-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
