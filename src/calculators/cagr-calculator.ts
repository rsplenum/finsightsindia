import type { Spec, Values } from '../kit/types';
/** The years the table of ready rates always shows; the years in the box join them. */
const SPANS = [5, 10, 15, 20];
/** "3rd", "7th", "21st". */
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** Said when the yearly change is too small to show, so no sentence is built on "0%". */
const SLIGHT = 'The two values are almost equal, so the yearly growth is close to zero.';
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
  lede: 'Compound annual growth rate of any investment.',
  fields: [
    rupees('from', 'Initial value', 100000, 1, 100000000000, 10000, [50000, 100000, 500000, 1000000]),
    rupees('to', 'Final value', 250000, 1, 100000000000, 10000, [200000, 250000, 500000, 1000000]),
    years('years', 'Number of years', 7, 1, 60, [3, 5, 7, 10]),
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
      headline: { label: 'CAGR', brief: 'CAGR', value: said },
      figures: [
        { label: 'Total return', value: signed(total, 1), tone: total >= 0 ? 'good' : 'bad' },
        { label: 'Simple average a year', value: signed(average, 1) },
        { label: 'Growth multiple', value: times(v.to! / v.from!) },
      ],
      split: v.to! > v.from! ? [{ label: 'Initial value', value: v.from!, shown: short(v.from!) }, { label: 'Growth', value: v.to! - v.from!, shown: short(v.to! - v.from!) }] : undefined,
      insight: v.to === v.from ? 'The two values are the same, so the CAGR is 0%.'
        : slight(v) ? SLIGHT
        : v.years === 1 ? 'Over one year, CAGR is the same as the total return.'
        : c >= 0
        ? `The simple average of ${pct(average, 1)} overstates the return because it ignores compounding.`
        : `The investment lost ${pct(-c)} a year on average.`,
      working: [
        { title: 'CAGR calculation', lines: [
          { label: 'Final value', value: rs(v.to!) },
          { op: '÷', label: 'Initial value', value: rs(v.from!) },
          { op: '=', label: 'Growth multiple', value: (v.to! / v.from!).toFixed(4) },
          { label: 'Yearly growth factor', note: `${nth(v.years!)} root of the multiple`, value: (1 + c / 100).toFixed(4) },
          { op: '−', label: 'One', value: '1' },
          { op: '=', label: 'CAGR', value: said },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Opening value (₹)', fell ? `Fall at ${pct(-c)} (₹)` : `Growth at ${said} (₹)`, 'Closing value (₹)'], partLabels: ['Value at year end'],
        ledger: { balance: 2, [fell ? 'minus' : 'plus']: [1], open: rs(v.from!).slice(1) }, rows } : undefined,
    };
  },
  title: (r) => `CAGR Calculator: ${r.caseLine} is ${r.headline.value} a year`,
  description: (r) => `${r.caseLine} is a CAGR of ${r.headline.value}, against a simple average of ${r.figures[1]!.value} a year. See the formula and the CAGR needed to double money.`,
  capsule: (r, v) => {
    const open = `CAGR, or compound annual growth rate, is the steady yearly rate at which an investment grows from its initial value to its final value. ${short(v.from!)} growing to ${short(v.to!)} in ${yrs(v.years!)} is a CAGR of ${r.headline.value}.`;
    const total = ((v.to! - v.from!) / v.from!) * 100, average = total / v.years!;
    if (v.to === v.from) return `${open} There was no growth.`;
    if (slight(v)) return `${open} ${SLIGHT}`;
    if (v.years === 1) return `${open} Over one year, CAGR is the same as the total return.`;
    if (v.to! < v.from!) return `${open} The simple average is a fall of ${pct(-average, 1)} a year, which understates the yearly loss.`;
    return `${open} The simple average of ${r.figures[1]!.value} a year overstates the return because it ignores compounding.`;
  },
  quick(v) {
    // The years in the box take their place among the fixed ones, so the row tapped and the answer it leads to can be read together.
    const spans = [...new Set([...SPANS, v.years!])].sort((a, b) => a - b), most = spec.fields.find((f) => f.id === 'to')!.max;
    // A row sets only the end value, to that many times the start value in the box; one the box cannot hold is shown but not tapped.
    const rows = [1.5, 2, 3, 5, 10].map((x) => ({ cells: [`${x} times`, ...spans.map((y) => pct(cagr(1, x, y)))], ...(v.from! * x <= most ? { set: { to: v.from! * x } } : {}) }));
    return {
      caption: 'CAGR needed to multiply your money',
      head: ['Growth multiple', ...spans.map((y) => `In ${yrs(y)}`)],
      rows,
      note: rows.some((row) => row.set)
        ? 'Tap a row to load it. Other inputs stay the same.'
        : 'For reference only: these final values exceed the input limit.',
    };
  },
  conventions: [
    'CAGR = (final value ÷ initial value)^(1 ÷ years) − 1.',
    'There are no deposits or withdrawals in between. For a SIP, use XIRR.',
    'The period is in whole years.',
  ],
  related: ['lumpsum-calculator', 'compound-interest-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a year`,
};
export default spec;
