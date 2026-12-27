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
  lede: 'A SIP that rises every year, as your pay does.',
  fields: [
    rupees('monthly', 'Monthly investment in the first year', 10000, 100, 10000000, 500, [5000, 10000, 25000, 50000]),
    percent('step', 'Raise it every year by', 10, 0, 50, 1, [5, 10, 15, 20]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15]),
    years('years', 'For how long', 15, 1, 40, [10, 15, 20, 25]),
  ],
  compute(v) {
    const g = grow({ monthly: v.monthly!, stepUpPct: v.step!, annualPct: v.rate!, years: v.years! });
    const flat = grow({ monthly: v.monthly!, annualPct: v.rate!, years: v.years! });
    const lastMonthly = Math.round(g.years.at(-1)!.paidIn / 12);
    return {
      caseLine: `${rs(v.monthly!)} a month, rising ${pct(v.step!)} a year, at ${pct(v.rate!)} for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'You put in', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: 'With no yearly rise', value: short(flat.value) },
      ],
      split: [{ label: 'You put in', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: `Raising the SIP adds ${short(g.value - flat.value)} to the final value. By the last year you would be investing ${rs(lastMonthly)} a month.`,
      working: [
        { title: 'The monthly amount, year by year', lines: [
          { label: 'Year 1', value: rs(v.monthly!) },
          { op: '×', label: 'Rise each year', value: `1 + ${pct(v.step!)}` },
          { op: '=', label: 'Year 2', value: rs(Math.round(v.monthly! * (1 + v.step! / 100))) },
          { label: `Year ${v.years}`, note: `after ${v.years! - 1} rises`, value: rs(lastMonthly) },
        ] },
        { title: 'What the rise is worth', lines: [
          { label: 'Value with the yearly rise', value: rs(g.value) },
          { op: '−', label: 'Value with no rise', value: rs(flat.value) },
          { op: '=', label: 'Added by the rise', value: rs(g.value - flat.value) },
          { label: 'Extra money you put in for it', value: rs(g.invested - flat.invested) },
        ] },
      ],
      years: growthYears(g.years, 'You put in'),
    };
  },
  title: (r) => `Step-Up SIP Calculator: ${r.caseLine.split(', ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}, against ${r.figures[2]!.value} with no yearly rise. The value after 5 to 25 years.`,
  // With no rise typed, or one year only (the first rise comes after 12 instalments), there is no flat SIP to set it against.
  capsule: (r, v) => `A step-up SIP raises the monthly amount once a year, usually when pay rises. ` + (v.step && v.years! > 1
    ? `Starting at ${rs(v.monthly!)} a month and raising it ${pct(v.step)} every year for ${yrs(v.years!)}, at a ${pct(v.rate!)} yearly return, grows to ${r.headline.value}. The same SIP kept flat reaches ${r.figures[2]!.value}. You put in ${r.figures[0]!.value} in all.`
    : `${rs(v.monthly!)} a month for ${yrs(v.years!)}, at a ${pct(v.rate!)} yearly return, grows to ${r.headline.value}. ${v.step ? 'The first rise comes after 12 instalments, so one year has none' : 'With no yearly rise this is a flat SIP'}: you put in ${r.figures[0]!.value} in all.`),
  quick(v) {
    return {
      caption: `What a ${rs(v.monthly!)} SIP rising ${pct(v.step!)} a year becomes, at ${pct(v.rate!)}`,
      head: ['After', 'You put in (₹)', 'Growth (₹)', 'Value (₹)', 'Last year\'s monthly SIP (₹)'],
      rows: [5, 10, 15, 20, 25].map((y) => {
        const g = grow({ monthly: v.monthly!, stepUpPct: v.step!, annualPct: v.rate!, years: y });
        return { cells: [yrs(y), rs(g.invested).slice(1), rs(g.gain).slice(1), rs(g.value).slice(1), rs(Math.round(g.years.at(-1)!.paidIn / 12)).slice(1)], set: { years: y } };
      }),
      bar: 2,
      note: 'A tap sets the years. The first SIP, the yearly rise and the return stay as you set them.',
    };
  },
  sections: [
    { h: 'Why does a small yearly rise add so much?', body: [
      'A flat SIP takes a smaller share of your pay every year, because pay rises and the SIP does not. A step-up keeps the share roughly steady. The extra instalments are small at first, but the early ones have many years to grow, so the final value rises by far more than the extra money you put in.',
      'The catch is the last column of the table above: the monthly amount in the final years. A 10% rise every year nearly quadruples the SIP in 15 years. Pick a rise your pay can actually carry; a 5% rise you keep beats a 15% rise you stop.',
    ] },
  ],
  conventions: [
    'The monthly amount rises once after every 12 instalments, by the percentage you give.',
    'Each instalment is invested on the first day of its month and the yearly return is applied as one twelfth each month.',
    'Fund fees and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'sip-goal-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine.split(', at')[0]}: ${r.headline.value}`,
};
export default spec;
