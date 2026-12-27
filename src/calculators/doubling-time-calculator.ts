import type { Spec } from '../kit/types';
import { multiply, ruleYears, yearsToMultiply } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';

const WORD: Record<number, string> = { 2: 'double', 3: 'triple', 4: 'grow 4 times' };
const DOES: Record<number, string> = { 2: 'doubles', 3: 'triples', 4: 'grows to 4 times' };
const BRIEF: Record<number, string> = { 2: 'Doubles in', 3: 'Triples in', 4: 'Grows 4 times in' };
/** Years to two decimal places, without trailing zeros: 9.01, 9, 14.27. */
const y2 = (n: number) => n.toFixed(2).replace(/\.?0+$/, '');

const spec: Spec = {
  slug: 'doubling-time-calculator',
  group: 'basics',
  name: 'Doubling time',
  h1: 'Doubling time calculator',
  lede: 'Years to double, triple or quadruple your money.',
  fields: [
    percent('rate', 'Growth rate a year', 8, 1, 50, 0.5, [6, 8, 10, 12]),
    choice('times', 'Target', 2, [{ value: 2, label: 'Double' }, { value: 3, label: 'Triple' }, { value: 4, label: '4 times' }]),
    rupees('amount', 'Initial amount', 100000, 1, 10000000000, 10000, [50000, 100000, 500000, 1000000]),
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
        { label: 'Reached in', value: `Year ${m.wholeYears}` },
        { label: `${short(v.amount!)} becomes`, value: short(m.target) },
      ],
      insight: `The rule of ${m.ruleNumber} is ${offMonths === 0 ? 'accurate to within a month' : `off by ${offMonths} month${offMonths === 1 ? '' : 's'}`} at this rate.`,
      working: [
        { title: `Rule of ${m.ruleNumber}`, lines: [
          { label: 'Rule number', value: String(m.ruleNumber) },
          { op: '÷', label: 'Growth rate a year (%)', value: String(v.rate) },
          { op: '=', label: `Rule of ${m.ruleNumber}`, value: `${y2(m.rule!)} years` },
        ] },
        { title: 'Exact time', lines: [
          { label: 'Yearly growth factor', value: (1 + v.rate! / 100).toFixed(4) },
          ...(before ? [{ label: `After ${before.year} years`, note: `below ${short(m.target)}`, value: rs(before.value) }] : []),
          { label: `After ${last.year} year${last.year === 1 ? '' : 's'}`, note: `at or above ${short(m.target)}`, value: rs(last.value) },
          { op: '=' as const, label: `Time to ${WORD[v.times!]}`, note: `when the value is exactly ${short(m.target)}`, value: `${y2(m.exact)} years` },
        ] },
      ],
      years: m.rows.length >= 2 && m.rows.length <= 60 ? {
        head: ['Year', 'Growth (₹)', 'Closing value (₹)'],
        partLabels: ['Closing value'],
        rows: m.rows.map((r) => ({ label: String(r.year), cells: [rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.value] })),
      } : undefined,
    };
  },
  title: (r) => `Doubling Time Calculator: ${r.headline.value} years at ${r.caseLine.split('growing ')[1]!.replace(' a year', '')}`,
  description: (r) => `Money growing ${r.caseLine.split('growing ')[1]} doubles in ${r.headline.value} years; the ${r.figures[0]!.label.toLowerCase()} says ${r.figures[0]!.value}. Exact time to double or triple money at any rate.`,
  capsule: (r, v) => {
    const m = multiply(v.amount!, v.rate!, v.times!), near = Math.abs(m.ruleOff!) <= m.exact * 0.02;
    const others = [2, 3, 4].filter((t) => t !== v.times).map((t) => `to ${WORD[t]}`).join(' or ');
    return `Money growing at a steady ${pct(v.rate!)} a year ${DOES[v.times!]} in ${r.headline.value} years. The rule of ${m.ruleNumber} gives ${near ? 'nearly the same answer' : 'an estimate'}: ${m.ruleNumber} ÷ ${v.rate} = ${r.figures[0]!.value}. The exact figure allows for yearly compounding. Use the same calculator to find the time ${others} at any growth rate.`;
  },
  quick() {
    return {
      caption: 'Years to double, triple and quadruple by growth rate',
      head: ['Growth rate', 'To double (years)', 'Rule of 72 (years)', 'To triple (years)', 'To 4 times (years)'],
      rows: [4, 6, 7, 8, 10, 12, 15].map((rate) => ({
        cells: [pct(rate), y2(yearsToMultiply(rate, 2)), y2(ruleYears(rate, 2)!), y2(yearsToMultiply(rate, 3)), y2(yearsToMultiply(rate, 4))],
        set: { rate },
      })),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Exact time = log(multiple) ÷ log(1 + rate), with yearly compounding.',
    'Rule of 72, 114 and 144: divide the number by the yearly rate to estimate the years to double, triple and quadruple.',
    'The rate is the same every year. Tax and fees are not deducted.',
  ],
  related: ['compound-interest-calculator', 'cagr-calculator', 'inflation-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split('growing ')[1]}: ${r.headline.value} years to double`,
};
export default spec;
