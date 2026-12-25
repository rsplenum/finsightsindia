import type { Spec, Values } from '../kit/types';
import { effectiveRate, quotedFor, trueRate } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';

const HOW: Record<number, string> = { 2: 'every six months', 4: 'every quarter', 12: 'every month', 365: 'every day' };
const STEPS: Record<number, string> = { 2: 'half-years', 4: 'quarters', 12: 'months', 365: 'days' };
const STEP: Record<number, string> = { 2: 'half-year', 4: 'quarter', 12: 'month', 365: 'day' };
const CARD = effectiveRate(36, 12);

const spec: Spec = {
  slug: 'effective-annual-rate-calculator',
  group: 'basics',
  name: 'Effective annual rate',
  h1: 'Effective annual rate calculator',
  lede: 'What a quoted yearly rate really comes to when interest is added more than once a year.',
  fields: [
    percent('rate', 'Quoted rate a year', 12, 0.1, 100, 0.25, [6, 7, 9, 12, 18, 36]),
    choice('per', 'Interest is added', 12, [{ value: 12, label: 'Every month' }, { value: 4, label: 'Every quarter' }, { value: 2, label: 'Every six months' }, { value: 365, label: 'Every day' }]),
    rupees('amount', 'On an amount of', 100000, 100, 1000000000, 10000, [10000, 100000, 500000, 1000000]),
  ],
  compute(v) {
    const t = trueRate(v.rate!, v.per!, v.amount!);
    const other = v.per === 4 ? 12 : 4;
    return {
      caseLine: `${pct(v.rate!)} a year, added ${HOW[v.per!]}`,
      headline: { label: 'True yearly rate', value: pct(t.effectivePct) },
      figures: [
        { label: 'Above the quoted rate', value: `${pct(t.extraPct).slice(0, -1)} points` },
        { label: "Year's interest", value: rs(t.interest) },
        { label: 'At the quoted rate', value: rs(t.plainInterest) },
      ],
      compare: [{ label: 'Quoted rate', value: v.rate!, shown: pct(v.rate!) }, { label: 'True yearly rate', value: t.effectivePct, shown: pct(t.effectivePct), on: true }],
      insight: `To match this, a rate added once a year would have to be quoted at ${pct(t.effectivePct)}, and one added ${HOW[other]} at ${pct(quotedFor(t.effectivePct, other))}. Two offers compare fairly only on the true yearly rate.`,
      working: [
        { title: 'One step', lines: [
          { label: 'Quoted rate a year', value: pct(v.rate!) },
          { op: '÷', label: `${STEPS[v.per!]![0]!.toUpperCase()}${STEPS[v.per!]!.slice(1)} in a year`, value: String(v.per) },
          { op: '=', label: 'Rate for one step', value: pct(t.stepPct, 4) },
        ] },
        { title: 'A year of steps', lines: [
          { label: 'Amount', value: rs(v.amount!) },
          { op: '×', label: `Growth over ${v.per} steps`, note: `1 + ${pct(t.stepPct, 4)}, multiplied by itself ${v.per} times`, value: (1 + t.effectivePct / 100).toFixed(6) },
          { op: '=', label: 'After one year', value: rs(t.after) },
          { op: '−', label: 'Amount', value: rs(v.amount!) },
          { op: '=', label: 'A year\'s interest', value: rs(t.interest) },
          { op: '÷', label: 'Amount', note: 'before rounding to the rupee', value: rs(v.amount!) },
          { op: '=', label: 'True yearly rate', value: pct(t.effectivePct) },
        ] },
      ],
    };
  },
  title: (r) => `Effective Annual Rate Calculator: ${r.caseLine.split(' ')[0]} is really ${r.headline.value}`,
  description: (r) => `${r.caseLine}, is really ${r.headline.value} a year. The true yearly rate of any quoted rate, with interest added monthly, quarterly or daily.`,
  capsule: (r, v) => `A quoted yearly rate understates what is paid or earned when interest is added more than once a year, because each addition then earns interest too. ${pct(v.rate!)} a year added ${HOW[v.per!]} comes to ${r.headline.value} over the year${r.figures[1]!.value === r.figures[2]!.value ? '' : `: ${r.figures[1]!.value} on ${short(v.amount!)} instead of ${r.figures[2]!.value}`}. That true figure is the effective annual rate.`,
  quick(v: Values) {
    // The quoted rates are the same in every case; the first column says each as the rate for one step of the reader's choice.
    return {
      caption: `A rate charged by the ${STEP[v.per!]}, as its true yearly rate`,
      head: [`Rate a ${STEP[v.per!]}`, 'Quoted as a year (%)', 'True yearly rate (%)'],
      rows: [9, 12, 18, 24, 30, 36, 42].map((rate) => ({
        cells: [pct(rate / v.per!, 4), pct(rate).slice(0, -1), pct(effectiveRate(rate, v.per!)).slice(0, -1)],
        set: { rate },
      })),
      note: 'Tap a rate to set the quoted rate a year to it. How often interest is added stays as you set it.',
    };
  },
  sections: [
    { h: 'Why the quoted rate is not the whole rate', body: [
      'A bank or lender that adds interest every month adds one twelfth of the yearly rate each time, on a balance that already holds last month\'s interest. Over twelve months those additions on additions push the total above the quoted figure. The more often interest is added, the wider the gap, and the higher the rate, the wider again.',
      'The quoted figure is called the nominal rate. The full-year result is the effective annual rate, or on a deposit the annual yield.',
    ] },
    { h: 'A rate quoted by the month', body: [
      `Some borrowing is priced by the month. Multiplying by twelve gives the quoted yearly rate but not the cost: 3% a month is 36% a year on paper and ${pct(CARD)} in fact, when the unpaid balance and its interest are carried forward each month.`,
      'To use this page for a monthly rate, multiply it by 12, enter that as the quoted rate and choose "Every month". With that choice the table above has the common ones.',
    ] },
    { h: 'Where it applies and where it does not', body: [
      'On a deposit the true rate is what the money earns in a full year, and it lets a deposit that adds interest every quarter be set against one that adds it once a year. The <a href="/fd-calculator/">FD calculator</a> works a whole deposit to maturity.',
      'On a loan repaid by EMI, each month\'s interest is paid with the instalment and is not added to the loan, so nothing compounds unless an instalment is missed. The <a href="/emi-calculator/">EMI calculator</a> shows that schedule. For growth over many years at one rate, see the <a href="/compound-interest-calculator/">compound interest calculator</a>.',
    ] },
  ],
  conventions: [
    'True yearly rate = (1 + quoted rate ÷ steps in a year), multiplied by itself once for each step, less 1.',
    'Added every day means 365 steps a year.',
    'A year\'s interest is rounded to the rupee.',
    'Fees and charges that a lender adds on top of interest are not in this rate.',
  ],
  related: ['compound-interest-calculator', 'fd-calculator', 'emi-calculator', 'doubling-time-calculator'],
  card: (r) => `${r.caseLine}: really ${r.headline.value}`,
};
export default spec;
