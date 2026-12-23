import type { Spec } from '../kit/types';
import { multiply, ruleYears, yearsToMultiply } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';

const WORD: Record<number, string> = { 2: 'double', 3: 'triple', 4: 'reach four times' };
const DOES: Record<number, string> = { 2: 'doubles', 3: 'triples', 4: 'reaches four times its size' };
const BRIEF: Record<number, string> = { 2: 'Doubles in', 3: 'Triples in', 4: 'Four times in' };
/** Years to two decimal places, without trailing zeros: 9.01, 9, 14.27. */
const y2 = (n: number) => n.toFixed(2).replace(/\.?0+$/, '');
const AT8 = [2, 4, 8].map((t) => Math.round(yearsToMultiply(8, t)));
const LOW = { rule: ruleYears(2, 2)!, exact: yearsToMultiply(2, 2) }, HIGH = { rule: ruleYears(20, 2)!, exact: yearsToMultiply(20, 2) };

const spec: Spec = {
  slug: 'doubling-time-calculator',
  group: 'basics',
  name: 'Doubling time',
  h1: 'Doubling time calculator',
  lede: 'How long money takes to double, triple or reach four times at a steady rate, beside the rule of 72.',
  fields: [
    percent('rate', 'Rate of growth a year', 8, 1, 50, 0.5, [6, 7, 8, 10, 12, 15]),
    choice('times', 'For the money to', 2, [{ value: 2, label: 'Double' }, { value: 3, label: 'Triple' }, { value: 4, label: 'Reach four times' }]),
    rupees('amount', 'Starting amount', 100000, 1, 10000000000, 10000, [100000, 500000, 1000000]),
  ],
  compute(v) {
    const m = multiply(v.amount!, v.rate!, v.times!);
    const offMonths = Math.round(Math.abs(m.ruleOff!) * 12);
    const before = m.rows.at(-2), last = m.rows.at(-1)!;
    return {
      caseLine: `${short(v.amount!)} growing ${pct(v.rate!)} a year`,
      headline: { label: `Time to ${WORD[v.times!]}`, brief: BRIEF[v.times!], value: y2(m.exact), unit: 'years' },
      figures: [
        { label: `Rule of ${m.ruleNumber}`, value: `${y2(m.rule!)} years` },
        { label: 'First year-end at or past it', value: `Year ${m.wholeYears}` },
        { label: `${short(v.amount!)} becomes`, value: short(m.target) },
      ],
      insight: `The rule of ${m.ruleNumber} says ${y2(m.rule!)} years against an exact ${y2(m.exact)}: ${offMonths === 0 ? 'right to within a month' : `${offMonths} month${offMonths === 1 ? '' : 's'} too ${m.ruleOff! > 0 ? 'long' : 'short'}`} at this rate. The same wait again multiplies the money by ${v.times} once more.`,
      working: [
        { title: 'The shortcut', lines: [
          { label: `The rule's number`, value: String(m.ruleNumber) },
          { op: '÷', label: 'Rate of growth a year, in percent', value: String(v.rate) },
          { op: '=', label: `Rule of ${m.ruleNumber}`, value: `${y2(m.rule!)} years` },
        ] },
        { title: 'The exact time', lines: [
          { label: 'Each year multiplies the money by', value: (1 + v.rate! / 100).toFixed(4) },
          ...(before ? [{ label: `After ${before.year} years`, note: `still short of ${short(m.target)}`, value: rs(before.value) }] : []),
          { label: `After ${last.year} year${last.year === 1 ? '' : 's'}`, note: 'at or past it', value: rs(last.value) },
          { op: '=' as const, label: `Time to ${WORD[v.times!]}`, note: `the point between them where it is exactly ${short(m.target)}`, value: `${y2(m.exact)} years` },
        ] },
      ],
      years: m.rows.length >= 2 && m.rows.length <= 60 ? {
        head: ['Year', 'Growth this year (₹)', 'Value at year end (₹)'],
        partLabels: ['Value at year end'],
        rows: m.rows.map((r) => ({ label: String(r.year), cells: [rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.value] })),
      } : undefined,
    };
  },
  title: (r) => `Doubling Time Calculator: ${r.headline.value} years at ${r.caseLine.split('growing ')[1]!.replace(' a year', '')}`,
  description: (r) => `Money growing ${r.caseLine.split('growing ')[1]} doubles in ${r.headline.value} years; the ${r.figures[0]!.label.toLowerCase()} says ${r.figures[0]!.value}. Exact time to double, triple or reach four times at any rate.`,
  capsule: (r, v) => {
    const m = multiply(v.amount!, v.rate!, v.times!), near = Math.abs(m.ruleOff!) <= m.exact * 0.02;
    const others = [2, 3, 4].filter((t) => t !== v.times).map((t) => `to ${WORD[t]}`).join(' or ');
    return `Money growing at a steady ${pct(v.rate!)} a year ${DOES[v.times!]} in ${r.headline.value} years. The rule of ${m.ruleNumber} gives ${near ? 'nearly the same answer' : 'a rough answer'} in the head: ${m.ruleNumber} ÷ ${v.rate} = ${r.figures[0]!.value}. The exact figure counts growth on growth, year after year, and the same sum gives the time ${others}.`;
  },
  quick() {
    return {
      caption: 'Years to double, triple and reach four times, by rate',
      head: ['Rate a year', 'To double (years)', 'Rule of 72 (years)', 'To triple (years)', 'Four times (years)'],
      rows: [4, 6, 7, 8, 10, 12, 15].map((rate) => ({
        cells: [pct(rate), y2(yearsToMultiply(rate, 2)), y2(ruleYears(rate, 2)!), y2(yearsToMultiply(rate, 3)), y2(yearsToMultiply(rate, 4))],
        set: { rate },
      })),
      note: 'Tap a rate to set the rate of growth to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'Why the amount makes no difference', body: [
      'Growth at a steady rate multiplies money by the same figure every year, whatever its size. ₹1 lakh and ₹1 crore double in the same number of years at the same rate; the starting amount on this page only fills the table.',
      `Each doubling also takes as long as the last. At 8% money doubles in about ${AT8[0]} years, is four times in about ${AT8[1]} and eight times in about ${AT8[2]}. Most of a long-held amount comes from the last doubling, which is why the final years matter so much.`,
    ] },
    { h: 'How good the rule of 72 is', body: [
      `Dividing 72 by the rate is almost exact near 8% and close from about 5% to 12%. Outside that it drifts: at 2% it says ${y2(LOW.rule)} years against an exact ${y2(LOW.exact)}, and at 20% it says ${y2(HIGH.rule)} against ${y2(HIGH.exact)}. It reads too long at low rates and too short at high ones.`,
      `The matching shortcuts are 114 for tripling and 144 for four times: at 8%, ${y2(ruleYears(8, 3)!)} and ${y2(ruleYears(8, 4)!)} years against an exact ${y2(yearsToMultiply(8, 3))} and ${y2(yearsToMultiply(8, 4))}.`,
    ] },
    { h: 'The same sum runs against you', body: [
      `Prices compound as well. Rising 6% a year they double in about ${Math.round(yearsToMultiply(6, 2))} years, which halves what a fixed sum of money buys. A debt left unpaid doubles at its own rate in the same way.`,
      'What rising prices do to an amount is on the <a href="/inflation-calculator/">inflation calculator</a>. To find the rate when the start, the end and the years are known, use the <a href="/cagr-calculator/">CAGR calculator</a>; for the amount after a set number of years, the <a href="/compound-interest-calculator/">compound interest calculator</a>.',
    ] },
  ],
  conventions: [
    'Growth is added once a year and stays invested. Exact time = log of the multiple ÷ log of (1 + rate).',
    'The exact time can fall part-way through a year. The table shows year-ends, so its last row is the first year-end at or past the target.',
    'The rate is your own assumption, held steady every year. No tax or fee is taken off.',
    'Rule of 72, 114 and 144: the number divided by the yearly rate in percent.',
  ],
  related: ['compound-interest-calculator', 'cagr-calculator', 'inflation-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split('growing ')[1]}: ${r.headline.value} years to double`,
};
export default spec;
