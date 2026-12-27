import type { Spec } from '../kit/types';
import { grow } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { growthYears, percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'step-up-sip-calculator',
  group: 'invest',
  rank: 2,
  name: 'Step-up SIP',
  h1: 'Step-up SIP calculator',
  lede: 'Future value of a SIP that you increase every year.',
  fields: [
    rupees('monthly', 'Monthly SIP in year 1', 10000, 100, 10000000, 500, [5000, 10000, 25000, 50000]),
    percent('step', 'Yearly step-up', 10, 0, 50, 1, [5, 10, 15, 20], { half: true }),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15], { half: true }),
    years('years', 'Investment period', 15, 1, 40, [10, 15, 20, 25]),
  ],
  compute(v) {
    const g = grow({ monthly: v.monthly!, stepUpPct: v.step!, annualPct: v.rate!, years: v.years! });
    const flat = grow({ monthly: v.monthly!, annualPct: v.rate!, years: v.years! });
    const lastMonthly = Math.round(g.years.at(-1)!.paidIn / 12);
    return {
      caseLine: `${rs(v.monthly!)} a month, rising ${pct(v.step!)} a year, at ${pct(v.rate!)} for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'Total invested', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: 'Without step-up', value: short(flat.value) },
      ],
      split: [{ label: 'Total invested', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: `The yearly step-up adds ${short(g.value - flat.value)} to the final value. Your SIP reaches ${rs(lastMonthly)} a month in the last year.`,
      working: [
        { title: 'Monthly SIP by year', lines: [
          { label: 'Year 1', value: rs(v.monthly!) },
          { op: '×', label: 'Yearly step-up', value: `1 + ${pct(v.step!)}` },
          { op: '=', label: 'Year 2', value: rs(Math.round(v.monthly! * (1 + v.step! / 100))) },
          { label: `Year ${v.years}`, note: `after ${v.years! - 1} step-ups`, value: rs(lastMonthly) },
        ] },
        { title: 'Gain from the step-up', lines: [
          { label: 'Value with step-up', value: rs(g.value) },
          { op: '−', label: 'Value without step-up', value: rs(flat.value) },
          { op: '=', label: 'Added by the step-up', value: rs(g.value - flat.value) },
          { label: 'Extra amount invested', value: rs(g.invested - flat.invested) },
        ] },
      ],
      years: growthYears(g.years, 'Total invested'),
    };
  },
  title: (r) => `Step-Up SIP Calculator: ${r.caseLine.split(', ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}, against ${r.figures[2]!.value} without a step-up. Compare 5 to 25 years.`,
  // With no rise typed, or one year only (the first rise comes after 12 instalments), there is no flat SIP to set it against.
  capsule: (r, v) => `A step-up SIP increases your monthly investment by a fixed percentage every year, usually in line with your salary. ` + (v.step && v.years! > 1
    ? `Starting at ${rs(v.monthly!)} a month with a ${pct(v.step)} step-up for ${yrs(v.years!)} at ${pct(v.rate!)} a year grows to ${r.headline.value}, against ${r.figures[2]!.value} without a step-up. You invest ${r.figures[0]!.value} in total.`
    : `${rs(v.monthly!)} a month for ${yrs(v.years!)}, at a ${pct(v.rate!)} yearly return, grows to ${r.headline.value}. ${v.step ? 'The first step-up comes after 12 instalments, so a one-year SIP has none' : 'With no step-up this is a regular SIP'}. You invest ${r.figures[0]!.value} in total.`),
  quick(v) {
    return {
      caption: `Step-up SIP value: ${rs(v.monthly!)} a month, ${pct(v.step!)} step-up, ${pct(v.rate!)} return`,
      head: ['Period', 'Total invested (₹)', 'Growth (₹)', 'Value (₹)', 'Monthly SIP in last year (₹)'],
      rows: [5, 10, 15, 20, 25].map((y) => {
        const g = grow({ monthly: v.monthly!, stepUpPct: v.step!, annualPct: v.rate!, years: y });
        return { cells: [yrs(y), rs(g.invested).slice(1), rs(g.gain).slice(1), rs(g.value).slice(1), rs(Math.round(g.years.at(-1)!.paidIn / 12)).slice(1)], set: { years: y } };
      }),
      bar: 2,
      note: 'Tap a period to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'The SIP increases once after every 12 instalments, by the percentage you enter.',
    'Instalments are invested on the first day of the month. The yearly return is divided by 12 and applied monthly.',
    'The return is an assumption and stays the same every year.',
    'Expense ratio, exit load and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'sip-goal-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine.split(', at')[0]}: ${r.headline.value}`,
};
export default spec;
