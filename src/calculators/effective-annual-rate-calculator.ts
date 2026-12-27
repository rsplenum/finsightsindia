import type { Spec, Values } from '../kit/types';
import { effectiveRate, quotedFor, trueRate } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';

const HOW: Record<number, string> = { 2: 'half-yearly', 4: 'quarterly', 12: 'monthly', 365: 'daily' };
const STEPS: Record<number, string> = { 2: 'half-years', 4: 'quarters', 12: 'months', 365: 'days' };
const STEP: Record<number, string> = { 2: 'half-year', 4: 'quarter', 12: 'month', 365: 'day' };

const spec: Spec = {
  slug: 'effective-annual-rate-calculator',
  group: 'basics',
  name: 'Effective annual rate',
  h1: 'Effective annual rate calculator',
  lede: 'The actual yearly rate after compounding.',
  fields: [
    percent('rate', 'Quoted rate a year', 12, 0.1, 100, 0.25, [7, 9, 12, 36]),
    choice('per', 'Compounding frequency', 12, [{ value: 12, label: 'Monthly' }, { value: 4, label: 'Quarterly' }, { value: 2, label: 'Half-yearly' }, { value: 365, label: 'Daily' }]),
    rupees('amount', 'Principal', 100000, 100, 1000000000, 10000, [10000, 100000, 500000]),
  ],
  compute(v) {
    const t = trueRate(v.rate!, v.per!, v.amount!);
    const other = v.per === 4 ? 12 : 4;
    return {
      caseLine: `${pct(v.rate!)} a year, compounded ${HOW[v.per!]}`,
      headline: { label: 'Effective annual rate', brief: 'Effective rate', value: pct(t.effectivePct) },
      figures: [
        { label: 'Above the quoted rate', value: `${pct(t.extraPct).slice(0, -1)} points` },
        { label: 'Interest in one year', value: rs(t.interest) },
        { label: 'At the quoted rate', value: rs(t.plainInterest) },
      ],
      insight: `A rate of ${pct(quotedFor(t.effectivePct, other))} compounded ${HOW[other]} gives the same effective rate. Compare offers on this figure, not the quoted rate.`,
      working: [
        { title: 'Rate per period', lines: [
          { label: 'Quoted rate a year', value: pct(v.rate!) },
          { op: '÷', label: `${STEPS[v.per!]![0]!.toUpperCase()}${STEPS[v.per!]!.slice(1)} in a year`, value: String(v.per) },
          { op: '=', label: 'Rate per period', value: pct(t.stepPct, 4) },
        ] },
        { title: 'Effective annual rate', lines: [
          { label: 'Principal', value: rs(v.amount!) },
          { op: '×', label: `Growth over ${v.per} periods`, note: `(1 + ${pct(t.stepPct, 4)})^${v.per}`, value: (1 + t.effectivePct / 100).toFixed(6) },
          { op: '=', label: 'Value after one year', value: rs(t.after) },
          { op: '−', label: 'Principal', value: rs(v.amount!) },
          { op: '=', label: 'Interest in one year', value: rs(t.interest) },
          { op: '÷', label: 'Principal', note: 'before rounding to the rupee', value: rs(v.amount!) },
          { op: '=', label: 'Effective annual rate', value: pct(t.effectivePct) },
        ] },
      ],
      bars: { title: `Effective rate of ${pct(v.rate!)} by compounding frequency`, rows: [[1, 'Yearly'], [2, 'Half-yearly'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily']].map(([m, name]) => { const e = effectiveRate(v.rate!, m as number); return { name: name as string, value: e, shown: pct(e), lit: m === v.per }; }) },
    };
  },
  title: (r) => `Effective Annual Rate Calculator: ${r.caseLine.split(' ')[0]} is ${r.headline.value}`,
  description: (r) => `${r.caseLine}, is an effective annual rate of ${r.headline.value}. Convert any quoted rate with monthly, quarterly, half-yearly or daily compounding.`,
  capsule: (r, v) => `The effective annual rate is the actual yearly rate after compounding. It is higher than the quoted rate when interest is compounded more than once a year. A quoted rate of ${pct(v.rate!)} compounded ${HOW[v.per!]} is an effective ${r.headline.value}${r.figures[1]!.value === r.figures[2]!.value ? '' : `, which gives ${r.figures[1]!.value} of interest on ${short(v.amount!)} in one year instead of ${r.figures[2]!.value}`}.`,
  quick(v: Values) {
    // The quoted rates are the same in every case; the first column says each as the rate for one step of the reader's choice.
    return {
      caption: `Effective annual rate with ${HOW[v.per!]} compounding`,
      head: [`Rate per ${STEP[v.per!]}`, 'Quoted yearly rate (%)', 'Effective annual rate (%)'],
      rows: [9, 12, 18, 24, 30, 36, 42].map((rate) => ({
        cells: [pct(rate / v.per!, 4), pct(rate).slice(0, -1), pct(effectiveRate(rate, v.per!)).slice(0, -1)],
        set: { rate },
      })),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Effective annual rate = (1 + quoted rate ÷ periods a year)^(periods a year) − 1.',
    'Daily compounding uses 365 days.',
    'Fees and charges are not included. For a loan, check the APR as well.',
  ],
  related: ['compound-interest-calculator', 'fd-calculator', 'emi-calculator', 'doubling-time-calculator'],
  card: (r) => `${r.caseLine}: effective ${r.headline.value}`,
};
export default spec;
