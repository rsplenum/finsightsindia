import type { Spec, Values } from '../kit/types';
/** The years the table of ready rates always shows; the years in the box join them. */
const SPANS = [5, 10, 15, 20];
/** "3rd", "7th", "21st". */
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** Said when the yearly change is too small to show, so no sentence is built on "0%". */
const SLIGHT = 'The two values are so close that the yearly change is next to nothing.';
const slight = (v: Values) => pct(Math.abs((v.to! - v.from!) / v.from! / v.years!) * 100, 1) === '0%';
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
    // Each year's change is the difference of the two printed values beside it, so every row adds up as printed.
    const fell = v.to! < v.from!, at = (year: number) => Math.round(year === v.years ? v.to! : v.from! * Math.pow(1 + c / 100, year));
    const rows = Array.from({ length: v.years! }, (_, i) => {
      const open = at(i), close = at(i + 1);
      return { label: String(i + 1), cells: [rs(open).slice(1), rs(Math.abs(close - open)).slice(1), rs(close).slice(1)], parts: [close] };
    });
    // A fall is written with a true minus sign, and a change too small to show as 0%, never as "-0%".
    const signed = (n: number, places?: number) => (pct(Math.abs(n), places) === '0%' ? '0%' : pct(n, places).replace('-', '−')), said = signed(c);
    return {
      caseLine: `${short(v.from!)} to ${short(v.to!)} in ${yrs(v.years!)}`,
      headline: { label: 'Growth rate a year (CAGR)', brief: 'Growth a year', value: said },
      figures: [
        { label: 'Total change', value: signed(total, 1), tone: total >= 0 ? 'good' : 'bad' },
        { label: 'Total change ÷ years', value: signed(average, 1) },
        { label: 'End value is', value: `${times(v.to! / v.from!)} the start` },
      ],
      insight: v.to === v.from ? 'The value is the same at both ends, so nothing grew and the rate is 0%.'
        : slight(v) ? SLIGHT
        : v.years === 1 ? `Over a single year the rate is the change in the value: ${short(v.from!)} to ${short(v.to!)}. Growth on growth begins to matter from the second year.`
        : c >= 0
        ? `Dividing the total change by the years gives ${pct(average, 1)}, which overstates it: that ignores growth on growth. Growing ${pct(c)} every year is what actually turns ${short(v.from!)} into ${short(v.to!)}.`
        : `The value fell. Losing ${pct(-c)} every year for ${yrs(v.years!)} takes ${short(v.from!)} down to ${short(v.to!)}.`,
      working: [
        { title: 'Undoing the compounding', lines: [
          { label: 'Value at the end', value: rs(v.to!) },
          { op: '÷', label: 'Value at the start', value: rs(v.from!) },
          { op: '=', label: 'Times it grew', value: (v.to! / v.from!).toFixed(4) },
          { label: `The number that, multiplied by itself ${v.years} time${v.years === 1 ? '' : 's'}, gives that`, note: `the ${nth(v.years!)} root`, value: (1 + c / 100).toFixed(4) },
          { op: '−', label: 'One', value: '1' },
          { op: '=', label: 'Growth rate a year', value: said },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Start of year (₹)', fell ? `Fall at ${pct(-c)} (₹)` : `Growth at ${said} (₹)`, 'End of year (₹)'], partLabels: ['Value at year end'],
        ledger: { balance: 2, [fell ? 'minus' : 'plus']: [1], open: rs(v.from!).slice(1) }, rows } : undefined,
    };
  },
  title: (r) => `CAGR Calculator: ${r.caseLine} is ${r.headline.value} a year`,
  description: (r) => `${r.caseLine} is a compound annual growth rate of ${r.headline.value}, not the ${r.figures[1]!.value} that dividing by the years suggests. The working is shown step by step.`,
  capsule: (r, v) => {
    const open = `CAGR is the one steady yearly rate that would take a start value to an end value. ${short(v.from!)} becoming ${short(v.to!)} in ${yrs(v.years!)} is a CAGR of ${r.headline.value}.`;
    const total = ((v.to! - v.from!) / v.from!) * 100, average = total / v.years!;
    if (v.to === v.from) return `${open} The value is the same at both ends, so nothing grew.`;
    if (slight(v)) return `${open} ${SLIGHT}`;
    if (v.years === 1) return `${open} Over a single year that is the change in the value, with no growth on growth to allow for.`;
    if (v.to! < v.from!) return `${open} The value fell. Simply dividing the ${pct(-total, 1)} total fall by the years gives ${pct(-average, 1)} a year, less than the real yearly fall, because each year's loss is taken on a smaller value.`;
    return `${open} Simply dividing the ${r.figures[0]!.value} total change by the years gives ${r.figures[1]!.value}, which is too high because each year's growth also grows.`;
  },
  quick(v) {
    // The years in the box take their place among the fixed ones, so the row tapped and the answer it leads to can be read together.
    const spans = [...new Set([...SPANS, v.years!])].sort((a, b) => a - b), most = spec.fields.find((f) => f.id === 'to')!.max;
    // A row sets only the end value, to that many times the start value in the box; one the box cannot hold is shown but not tapped.
    const rows = [2, 3, 5, 10].map((x) => ({ cells: [`${x} times`, ...spans.map((y) => pct(cagr(1, x, y)))], ...(v.from! * x <= most ? { set: { to: v.from! * x } } : {}) }));
    return {
      caption: 'The yearly rate needed to multiply money',
      head: ['Money becomes', ...spans.map((y) => `In ${yrs(y)}`)],
      rows,
      note: rows.some((row) => row.set)
        ? `Tap a row to set the end value to that many times the start value, ${short(v.from!)}. The start value and the years stay as you set them.`
        : `These rows are only to read: the end value box cannot hold a multiple of ${short(v.from!)}.`,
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
