import type { Spec } from '../kit/types';
import { recurringDeposit } from '../../engine/everyday';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, months, percent, rupees } from '../kit/parts';
import { QUARTER } from '../../engine/schemes/quarter';
import { rateSources, RATES_READ } from '../kit/scheme';
import { schemes } from '../../engine/data/small-savings.json';

/** The post office's rate, which the page opens at. */
const POST = schemes.rd.ratePct;

const spec: Spec = {
  slug: 'rd-calculator',
  group: 'save',
  rank: 5,
  name: 'RD',
  h1: 'RD calculator',
  lede: 'Maturity value and interest on a recurring deposit.',
  fields: [
    rupees('monthly', 'Monthly deposit', 5000, 100, 10000000, 500, [2000, 5000, 10000, 25000]),
    percent('rate', 'Interest rate p.a.', POST, 1, 15, 0.05, [6, POST, 7, 7.5], { half: true }),
    months('months', 'Tenure', 60, 6, 120, [12, 24, 36, 60], { half: true }),
  ],
  compute(v) {
    const d = recurringDeposit(v.monthly!, v.rate!, v.months!);
    const first = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, v.months! / 3)), last = Math.round(v.monthly! * Math.pow(1 + v.rate! / 400, 1 / 3));
    return {
      caseLine: `${rs(v.monthly!)} per month at ${pct(v.rate!)} per year for ${span(v.months!)}`,
      headline: { label: 'Maturity value', value: rs(d.maturity) },
      figures: [
        { label: 'Total deposits', value: short(d.principal) },
        { label: 'Interest earned', value: rs(d.interest), tone: 'good' },
      ],
      split: [{ label: 'Total deposits', value: d.principal, shown: short(d.principal) }, { label: 'Interest', value: d.interest, shown: short(d.interest) }],
      insight: 'The money goes in month by month, so it earns about half the interest of an equal FD.',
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
    `The rate opens at ${pct(POST)}, the post office RD rate for ${QUARTER}. Banks set their own rates, so enter the one you are offered.`,
    'Tax, TDS and penalties for missed instalments are not deducted.',
  ],
  sources: rateSources(),
  checked: RATES_READ,
  related: ['fd-calculator', 'sip-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine.replace(' per year for ', ' for ')}: ${r.headline.value}`,
};
export default spec;
