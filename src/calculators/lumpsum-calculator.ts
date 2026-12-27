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
  lede: 'Estimate the future value of a one-time investment.',
  fields: [
    rupees('amount', 'Investment amount', 500000, 1000, 1000000000, 50000, [100000, 500000, 1000000, 2500000]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [7, 10, 12, 15], { half: true }),
    years('years', 'Investment period', 10, 1, 40, [5, 10, 15, 20], { half: true }),
  ],
  compute(v) {
    const g = grow({ start: v.amount!, annualPct: v.rate!, years: v.years! });
    const double = Math.log(2) / Math.log(1 + v.rate! / 100);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'Amount invested', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: 'Growth multiple', value: times(g.value / g.invested) },
      ],
      split: [{ label: 'Amount invested', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: `At ${pct(v.rate!)} a year, money doubles about every ${double.toFixed(1)} years.`,
      working: [
        { title: 'Yearly compounding', lines: [
          { label: 'Amount invested', value: rs(v.amount!) },
          { op: '×', label: 'Growth in year 1', value: `1 + ${pct(v.rate!)}` },
          { op: '=', label: 'After 1 year', value: rs(g.years[0]!.value) },
          { op: '×', label: `Growth over the next ${yrs(v.years! - 1)}`, note: `compounded yearly`, value: Math.pow(1 + v.rate! / 100, v.years! - 1).toFixed(4) },
          { op: '=', label: `After ${yrs(v.years!)}`, value: rs(g.value) },
        ] },
      ],
      years: growthYears(g.years, 'Amount invested'),
    };
  },
  title: (r) => `Lump Sum Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}, ${r.figures[2]!.value} the amount invested. Year-by-year schedule, formula and calculation.`,
  capsule: (r, v) => `A lump sum is a one-time investment that compounds until you redeem it. ${short(v.amount!)} at an assumed ${pct(v.rate!)} a year grows to ${r.headline.value} in ${yrs(v.years!)}, which is ${r.figures[2]!.value} the amount invested. Each year's growth earns returns in the following years, so the later years add the most.`,
  quick(v) {
    return {
      caption: `Lump sum value of ${short(v.amount!)} at ${pct(v.rate!)} a year`,
      head: ['Period', 'Growth (₹)', 'Value (₹)', 'Growth multiple'],
      rows: [5, 10, 15, 20, 25].map((y) => {
        const g = grow({ start: v.amount!, annualPct: v.rate!, years: y });
        return { cells: [yrs(y), rs(g.gain).slice(1), rs(g.value).slice(1), (g.value / g.invested).toFixed(2)], set: { years: y } };
      }),
      bar: 1,
      note: 'Tap a period to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Growth is compounded once a year: at 12%, ₹1 lakh becomes ₹1.12 lakh after one year.',
    'The return is an assumption and stays the same every year. Actual returns vary.',
    'Expense ratio, exit load and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'cagr-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
