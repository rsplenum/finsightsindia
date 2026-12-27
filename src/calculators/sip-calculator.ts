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
  lede: 'What a fixed amount invested every month can grow to.',
  fields: [
    rupees('monthly', 'Monthly investment', 10000, 100, 10000000, 500, [1000, 5000, 10000, 25000, 50000]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15]),
    years('years', 'For how long', 15, 1, 40, [5, 10, 15, 20, 25, 30]),
    percent('inflation', 'Prices rising each year', 6, 0, 15, 0.5, undefined, { more: true, hint: 'Used only to say what the final amount would buy at today\'s prices.' }),
  ],
  compute(v) {
    const g = grow({ monthly: v.monthly!, annualPct: v.rate!, years: v.years! });
    const n = v.years! * 12, today = Math.round(g.value / Math.pow(1 + v.inflation! / 100, v.years!));
    const over = growthOvertakes(g.years);
    return {
      caseLine: `${rs(v.monthly!)} a month at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: `Value after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(g.value) },
      figures: [
        { label: 'You put in', value: short(g.invested) },
        { label: 'Growth', value: short(g.gain), tone: 'good' },
        { label: `In today's prices`, value: short(today) },
      ],
      split: [{ label: 'You put in', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.gain, shown: short(g.gain) }],
      insight: over
        ? `From year ${over}, the money earns more in a year than you add in that year. Before that, most of the value is your own instalments.`
        : `Over ${yrs(v.years!)}, each year's instalments stay larger than that year's growth. Time is what lets growth take over.`,
      working: [
        { title: 'What you put in', lines: [
          { label: 'Monthly investment', value: rs(v.monthly!) },
          { op: '×', label: 'Number of months', note: `${v.years} × 12`, value: String(n) },
          { op: '=', label: 'You put in', value: rs(g.invested) },
        ] },
        { title: 'What it grows to', lines: [
          { label: 'Monthly investment', value: rs(v.monthly!) },
          { op: '×', label: '₹1 a month becomes', note: `${n} instalments, each growing ${pct(v.rate! / 12, 4)} a month`, value: sipFactor(v.rate!, n).toFixed(4) },
          { op: '=', label: `Value after ${yrs(v.years!)}`, value: rs(g.value) },
          { op: '÷', label: 'Prices by then', note: `rising ${pct(v.inflation!)} a year`, value: times(Math.pow(1 + v.inflation! / 100, v.years!)) },
          { op: '=', label: `In today's prices`, value: rs(today) },
        ] },
      ],
      years: growthYears(g.years, 'You put in'),
    };
  },
  title: (r) => `SIP Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `${r.caseLine} grows to ${r.headline.value}: ${r.figures[0]!.value} of your own money and ${r.figures[1]!.value} of growth. Year-by-year table and the working shown.`,
  capsule: (r, v) => `A SIP puts the same amount into a mutual fund every month. ${rs(v.monthly!)} a month for ${yrs(v.years!)}, if the fund returns ${pct(v.rate!)} a year, grows to ${r.headline.value}. You put in ${r.figures[0]!.value}; the other ${r.figures[1]!.value} is growth on money that stayed invested.${v.inflation ? ` With prices rising ${pct(v.inflation)} a year, that amount would buy what ${r.figures[2]!.value} buys now.` : ''}`,
  quick(v) {
    return {
      caption: `What a monthly SIP becomes, at ${pct(v.rate!)} for ${yrs(v.years!)}`,
      head: ['Monthly SIP', 'You put in (₹)', 'Growth (₹)', 'Value (₹)'],
      rows: [1000, 2000, 5000, 10000, 20000, 50000, 100000].map((monthly) => {
        const g = grow({ monthly, annualPct: v.rate!, years: v.years! });
        return { cells: [short(monthly), rs(g.invested).slice(1), rs(g.gain).slice(1), rs(g.value).slice(1)], set: { monthly } };
      }),
      note: 'Tap an amount to set the monthly investment to it. The return and the years stay as you set them.',
    };
  },
  sections: [
    { h: 'Why do the last years do most of the work?', body: [
      'Each instalment starts earning the month it goes in, and what it earns stays invested and earns too. An instalment from the first year has the whole period to grow; one from the last year has only months. So the value rises slowly at first and quickly at the end, and stopping a few years early costs far more than those years\' instalments. This growth on growth is called compounding.',
    ] },
    { h: 'What does this figure leave out?', body: [
      'No fund returns the same percentage every year. The result above is what a steady return would give; real years come in a different order, some of them losses, and the order matters when you are adding money every month. A fund also charges a yearly fee, and gains are taxed when you sell.',
      'Read the figure as the middle of a range, not a promise. Try a lower return above (8% or 10%) to see a cautious case, and use the "today\'s prices" figure to judge what the money will really buy.',
    ] },
  ],
  conventions: [
    'Each instalment is invested on the first day of its month.',
    'The yearly return is applied as one twelfth each month (12% a year is 1% a month), the convention fund houses and most Indian SIP calculators use. It is slightly more than 12% compounded once a year.',
    'Fund fees, exit load and tax on gains are not deducted.',
    'The "today\'s prices" figure divides the final value by the rise in prices at the rate under More options.',
  ],
  related: ['step-up-sip-calculator', 'sip-goal-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]} for ${r.caseLine.split(' for ')[1]}: ${r.headline.value}`,
};
export default spec;
