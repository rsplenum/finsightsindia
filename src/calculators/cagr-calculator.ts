import type { Spec } from '../kit/types';
import { cagr } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'cagr-calculator',
  group: 'basics',
  rank: 4,
  name: 'CAGR',
  h1: 'CAGR calculator',
  lede: 'The steady yearly rate behind a start value and an end value.',
  fields: [
    rupees('from', 'Value at the start', 100000, 1, 100000000000, 10000, [100000, 500000, 1000000]),
    rupees('to', 'Value at the end', 250000, 1, 100000000000, 10000, [200000, 250000, 500000, 1000000]),
    years('years', 'Years between them', 7, 1, 60, [3, 5, 7, 10, 15]),
  ],
  compute(v) {
    const c = cagr(v.from!, v.to!, v.years!);
    const total = ((v.to! - v.from!) / v.from!) * 100, average = total / v.years!;
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const open = v.from! * Math.pow(1 + c / 100, i), close = v.from! * Math.pow(1 + c / 100, i + 1);
      return { label: String(i + 1), cells: [rs(Math.round(open)).slice(1), rs(Math.round(close - open)).slice(1), rs(Math.round(close)).slice(1)], parts: [Math.round(close)] };
    });
    return {
      caseLine: `${short(v.from!)} to ${short(v.to!)} in ${yrs(v.years!)}`,
      headline: { label: 'Growth rate a year (CAGR)', value: pct(c) },
      figures: [
        { label: 'Total change', value: pct(total, 1), tone: total >= 0 ? 'good' : 'bad' },
        { label: 'Total change ÷ years', value: pct(average, 1) },
        { label: 'End value is', value: `${times(v.to! / v.from!)} the start` },
      ],
      insight: c >= 0
        ? `Dividing the total change by the years gives ${pct(average, 1)}, which overstates it: that ignores growth on growth. Growing ${pct(c)} every year is what actually turns ${short(v.from!)} into ${short(v.to!)}.`
        : `The value fell. Losing ${pct(-c)} every year for ${yrs(v.years!)} takes ${short(v.from!)} down to ${short(v.to!)}.`,
      working: [
        { title: 'Undoing the compounding', lines: [
          { label: 'Value at the end', value: rs(v.to!) },
          { op: '÷', label: 'Value at the start', value: rs(v.from!) },
          { op: '=', label: 'Times it grew', value: (v.to! / v.from!).toFixed(4) },
          { label: `The number that, multiplied by itself ${v.years} times, gives that`, note: `the ${v.years}th root`, value: (1 + c / 100).toFixed(4) },
          { op: '−', label: 'One', value: '1' },
          { op: '=', label: 'Growth rate a year', value: pct(c) },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Start of year (₹)', `Growth at ${pct(c)} (₹)`, 'End of year (₹)'], partLabels: ['Value at year end'], rows } : undefined,
    };
  },
  title: (r) => `CAGR Calculator: ${r.caseLine} is ${r.headline.value} a year`,
  description: (r) => `${r.caseLine} is a compound annual growth rate of ${r.headline.value}, not the ${r.figures[1]!.value} that dividing by the years suggests. The working is shown step by step.`,
  capsule: (r, v) => `CAGR is the one steady yearly rate that would take a start value to an end value. ${short(v.from!)} becoming ${short(v.to!)} in ${yrs(v.years!)} is a CAGR of ${r.headline.value}. Simply dividing the ${r.figures[0]!.value} total change by the years gives ${r.figures[1]!.value}, which is too high because each year's growth also grows.`,
  quick() {
    return {
      caption: 'The yearly rate needed to multiply money',
      head: ['Money becomes', 'In 5 years', 'In 10 years', 'In 15 years', 'In 20 years'],
      rows: [2, 3, 5, 10].map((x) => ({ cells: [`${x} times`, ...[5, 10, 15, 20].map((y) => pct(cagr(1, x, y)))], set: { from: 100000, to: 100000 * x, years: 10 } })),
      note: 'Tap a row to set the calculator to it, over 10 years.',
    };
  },
  sections: [
    { h: 'When to use it, and when not to', body: [
      'Use CAGR to compare things that grew over different lengths of time: a share held for three years against a property held for twelve, or a fund\'s past record against a deposit rate. It puts them on the same yearly footing.',
      'It only looks at the first and last values. It says nothing about the path between them, so two investments with the same CAGR can have had very different falls along the way. It also does not fit money added or taken out in between; a SIP\'s return needs each instalment\'s own date, a method called XIRR.',
    ] },
  ],
  conventions: [
    'CAGR = (end value ÷ start value) raised to (1 ÷ years), minus 1.',
    'Whole years are used. For a period in months, convert it to years before reading the result.',
  ],
  related: ['lumpsum-calculator', 'compound-interest-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a year`,
};
export default spec;
