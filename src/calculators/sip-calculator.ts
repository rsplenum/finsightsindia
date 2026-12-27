import type { Spec } from '../kit/types';
import { grow, sipFactor } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { growthOvertakes, growthYears, percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'sip-calculator',
  group: 'invest',
  rank: 1,
  name: 'SIP',
  h1: 'SIP calculator',
  lede: 'Estimate the future value of a monthly mutual fund SIP.',
  fields: [
    rupees('monthly', 'Monthly investment', 10000, 100, 10000000, 500, [5000, 10000, 25000, 50000]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15], { half: true }),
    years('years', 'Investment period', 15, 1, 40, [10, 15, 20, 25], { half: true }),
    percent('inflation', 'Inflation a year', 6, 0, 15, 0.5, undefined, { more: true, hint: 'Used only to show the final value in today\'s money.' }),
  ],
  compute(v) {
    const g = grow({ monthly: v.monthly!, annualPct: v.rate!, years: v.years! });
    const n = v.years! * 12, today = Math.round(g.value / Math.pow(1 + v.inflation! / 100, v.years!));
    const over = growthOvertakes(g.years);
    return {
      caseLine: `${rs(v.monthly!)} a month at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'Total invested', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: `In today's money`, value: short(today) },
      ],
      split: [{ label: 'Total invested', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: over
        ? `From year ${over}, yearly growth exceeds what you invest in the year. That is compounding at work.`
        : `Over ${yrs(v.years!)}, yearly growth stays below what you invest in the year. A longer period gives compounding more time.`,
      working: [
        { title: 'Total invested', lines: [
          { label: 'Monthly investment', value: rs(v.monthly!) },
          { op: '×', label: 'Number of months', note: `${v.years} × 12`, value: String(n) },
          { op: '=', label: 'Total invested', value: rs(g.invested) },
        ] },
        { title: 'Future value', lines: [
          { label: 'Monthly investment', value: rs(v.monthly!) },
          { op: '×', label: 'Value of ₹1 a month', note: `${n} instalments at ${pct(v.rate! / 12, 4)} a month`, value: sipFactor(v.rate!, n).toFixed(4) },
          { op: '=', label: `Value after ${yrs(v.years!)}`, value: rs(g.value) },
          { op: '÷', label: 'Inflation factor', note: `${pct(v.inflation!)} a year`, value: times(Math.pow(1 + v.inflation! / 100, v.years!)) },
          { op: '=', label: `In today's money`, value: rs(today) },
        ] },
      ],
      years: growthYears(g.years, 'Total invested'),
    };
  },
  title: (r) => `SIP Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}: ${r.figures[0]!.value} invested and ${r.figures[1]!.value} of growth. Compare values after 5 to 25 years.`,
  capsule: (r, v) => `A SIP invests a fixed amount in a mutual fund every month. ${rs(v.monthly!)} a month for ${yrs(v.years!)} at an assumed ${pct(v.rate!)} yearly return grows to ${r.headline.value}. You invest ${r.figures[0]!.value} in total, and growth adds ${r.figures[1]!.value}.${v.inflation ? ` At ${pct(v.inflation)} inflation, the final value is worth ${r.figures[2]!.value} in today's money.` : ''}`,
  quick(v) {
    return {
      caption: `SIP value of ${rs(v.monthly!)} a month at ${pct(v.rate!)} a year`,
      head: ['Period', 'Total invested (₹)', 'Growth (₹)', 'Value (₹)'],
      rows: [5, 10, 15, 20, 25].map((y) => {
        const g = grow({ monthly: v.monthly!, annualPct: v.rate!, years: y });
        return { cells: [yrs(y), rs(g.invested).slice(1), rs(g.gain).slice(1), rs(g.value).slice(1)], set: { years: y } };
      }),
      note: 'Tap a period to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Each instalment is invested on the first day of the month.',
    'The yearly return is divided by 12 and applied monthly, as most Indian SIP calculators do. This is slightly more than the same rate compounded once a year.',
    'The return is an assumption and stays the same every year. Actual fund returns vary.',
    'Expense ratio, exit load and tax on gains are not deducted.',
  ],
  related: ['step-up-sip-calculator', 'sip-goal-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]} for ${r.caseLine.split(' for ')[1]}: ${r.headline.value}`,
};
export default spec;
