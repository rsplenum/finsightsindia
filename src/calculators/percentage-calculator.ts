import type { Result, Spec, Values } from '../kit/types';
import { afterChange, percentChange, percentOf, whatPercent } from '../../engine/arithmetic';
import { inr } from '../../engine/util';
import { pct, times } from '../kit/format';
import { choice, number } from '../kit/parts';

/** A plain figure with Indian commas and up to two decimal places: 1,500 and 37.5. */
const num = (n: number) => inr(n, 2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });

const shares = (y: number) => ({ title: `Other shares of ${num(y)}`, rows: [5, 10, 25, 50, 75].map((k) => ({ name: pct(k), shown: num(percentOf(k, y)) })) });

function work(v: Values): Result {
  const x = v.x!, y = v.y!;
  if (v.ask === 2) {
    const caseLine = `${num(x)} is what % of ${num(y)}`;
    const w = whatPercent(x, y);
    if (w === undefined) return none(caseLine, 'Y cannot be 0. Enter a value above 0.');
    const back = whatPercent(y, x);
    return {
      caseLine,
      headline: { label: `${num(x)} as a percent of ${num(y)} is`, brief: 'Answer', value: pct(w) },
      figures: [
        ...(x <= y ? [{ label: `Remainder of ${num(y)}`, value: num(y - x) }, { label: 'Remainder as a %', value: pct(100 - w) }] : [{ label: `${num(x)} is`, value: `${times(w / 100)} ${num(y)}` }]),
        ...(back === undefined ? [] : [{ label: `${num(y)} as a percent of ${num(x)}`, value: pct(back) }]),
      ],
      insight: x <= y
        ? `The remaining ${num(y - x)} is ${pct(100 - w)} of ${num(y)}.`
        : `${num(x)} is larger than ${num(y)}, so the answer is above 100%.`,
      bars: { title: 'Compared', rows: [{ name: `X, ${num(x)}`, value: x, shown: pct(w), lit: true }, { name: `Y, ${num(y)}`, value: y, shown: '100%' }], ledger: shares(y) },
      working: [{ title: 'X as a percentage of Y', lines: [
        { label: 'X', value: num(x) },
        { op: '÷', label: 'Y', value: num(y) },
        { op: '=', label: 'X ÷ Y', value: (w / 100).toFixed(4) },
        { op: '×', label: 'Convert to %', value: '100' },
        { op: '=', label: `${num(x)} as a percent of ${num(y)}`, value: pct(w) },
      ] }],
    };
  }
  if (v.ask === 3) {
    const caseLine = `Change from ${num(x)} to ${num(y)}`;
    const c = percentChange(x, y);
    if (!c) return none(caseLine, 'X cannot be 0. Enter a value above 0.');
    const up = c.by > 0, word = c.by === 0 ? 'Change' : up ? 'Increase' : 'Decrease';
    return {
      caseLine,
      headline: { label: `${word} from ${num(x)} to ${num(y)}`, brief: word, value: pct(Math.abs(c.pct)) },
      figures: [
        { label: 'Difference', value: num(Math.abs(c.by)), tone: c.by === 0 ? undefined : up ? 'good' : 'bad' },
        { label: `To get back to ${num(x)}`, value: c.by === 0 ? '0%' : c.backPct === undefined ? 'Not possible' : `${pct(Math.abs(c.backPct))} ${up ? 'decrease' : 'increase'}` },
        { label: 'Y ÷ X', value: times(c.times) },
      ],
      insight: c.by === 0
        ? 'Both values are the same, so there is no change.'
        : c.backPct === undefined
          ? 'A 100% decrease leaves zero, so no percentage increase can reverse it.'
          : up
            ? `A ${pct(-c.backPct)} decrease reverses this increase, because it applies to the larger value of ${num(y)}.`
            : `You need a ${pct(c.backPct)} increase to recover, because it applies to the smaller value of ${num(y)}.`,
      bars: { title: 'Compared', rows: [{ name: 'X, initial value', value: x, shown: num(x) }, { name: 'Y, final value', value: y, shown: num(y), lit: true }], ledger: { title: `Other changes from ${num(x)}`, rows: [10, 25, 50, -10, -25].map((k) => ({ name: `${pct(Math.abs(k))} ${k > 0 ? 'increase' : 'decrease'}`, shown: num(afterChange(x, k)) })) } },
      working: [{ title: 'Percentage change', lines: [
        { label: up || c.by === 0 ? 'Y, final value' : 'X, initial value', value: num(Math.max(x, y)) },
        { op: '−', label: up || c.by === 0 ? 'X, initial value' : 'Y, final value', value: num(Math.min(x, y)) },
        { op: '=', label: 'Difference', value: num(Math.abs(c.by)) },
        { op: '÷', label: 'X, initial value', value: num(x) },
        { op: '×', label: 'Convert to %', value: '100' },
        { op: '=', label: `${word} from ${num(x)} to ${num(y)}`, value: pct(Math.abs(c.pct)) },
      ] }],
    };
  }
  const p = percentOf(x, y);
  return {
    caseLine: `What is ${num(x)}% of ${num(y)}`,
    headline: { label: `${num(x)}% of ${num(y)} is`, brief: 'Answer', value: num(p) },
    figures: [
      { label: `${num(y)} plus ${num(x)}%`, value: num(afterChange(y, x)) },
      ...(x <= 100 ? [{ label: `${num(y)} minus ${num(x)}%`, value: num(afterChange(y, -x)) }] : []),
      { label: `1% of ${num(y)}`, value: num(percentOf(1, y)) },
    ],
    insight: `Shortcut: ${num(y)}% of ${num(x)} gives the same answer.`,
    bars: { title: 'Compared', rows: [{ name: `${num(x)}% of ${num(y)}`, value: p, shown: num(p), lit: true }, { name: `${num(y)}, or 100%`, value: y, shown: num(y) }], ledger: shares(y) },
    working: [{ title: 'X% of Y', lines: [
      { label: 'Y', value: num(y) },
      { op: '÷', label: 'Convert to 1%', value: '100' },
      { op: '=', label: `1% of ${num(y)}`, value: num(percentOf(1, y)) },
      { op: '×', label: 'X', value: num(x) },
      { op: '=', label: `${num(x)}% of ${num(y)}`, value: num(p) },
    ] }],
  };
}

/** Ready sums of each kind, as X and Y: a tap fills the two figures and leaves the kind of question as the reader chose it. */
const READY: Record<number, { caption: string; sums: [number, number][] }> = {
  1: { caption: 'Common percentages', sums: [[10, 1000], [18, 5000], [20, 1500], [5, 12000], [75, 400]] },
  2: { caption: 'Common percentage shares', sums: [[45, 60], [150, 600], [30, 200], [7, 8], [1200, 1000]] },
  3: { caption: 'Common percentage changes', sums: [[40000, 50000], [50000, 40000], [100, 50], [8, 9], [1000, 1500]] },
};

const spec: Spec = {
  slug: 'percentage-calculator',
  group: 'basics',
  rank: 2,
  name: 'Percentage',
  h1: 'Percentage calculator',
  lede: 'Percentage of a number, share, and percentage increase or decrease.',
  fields: [
    choice('ask', 'What do you want to calculate?', 1, [{ value: 1, label: 'X% of Y' }, { value: 2, label: 'X is what % of Y' }, { value: 3, label: '% change, X to Y' }]),
    number('x', 'X', 20, 0, 1000000000, 1, '', [5, 10, 20, 50], { slide: [0, 100] }),
    number('y', 'Y', 1500, 0, 1000000000, 1, '', [500, 1000, 1500, 5000], { slide: [0, 10000] }),
  ],
  compute: work,
  title: (r) => `Percentage Calculator: ${r.headline.label} ${r.headline.value}`,
  description: (r) => `${r.headline.label} ${r.headline.value}. Calculate X% of Y, X as a percentage of Y, or the percentage increase or decrease from X to Y.`,
  capsule: (r, v) => {
    const x = num(v.x!), y = num(v.y!), lead = 'A percentage expresses a number as a part of 100.';
    if (v.ask === 2) return `${lead} ${r.headline.label} ${r.headline.value}: divide ${x} by ${y} and multiply by 100. You can also calculate a percentage of any number, or the percentage increase or decrease between two values such as prices, marks or salaries.`;
    if (v.ask === 3) return `${lead} The ${r.headline.label.split(' ')[0]!.toLowerCase()} from ${x} to ${y} is ${r.headline.value}: divide the difference of ${r.figures[0]!.value} by the initial value of ${x} and multiply by 100. You can also calculate a percentage of any number, or one number as a percentage of another.`;
    return `${lead} ${r.headline.label} ${r.headline.value}: 1% of ${y} is ${r.figures.at(-1)!.value}, and multiplying it by ${x} gives the answer. You can also find what percentage one number is of another, or the percentage increase or decrease between two values such as prices, marks or salaries.`;
  },
  quick(v: Values) {
    const ask = v.ask === 2 || v.ask === 3 ? v.ask : 1, ready = READY[ask]!;
    return {
      caption: ready.caption,
      head: ['Question', 'Answer'],
      rows: ready.sums.map(([x, y]) => {
        const r = work({ ask, x, y });
        return { cells: [r.caseLine, ask === 3 ? `${r.headline.value} ${r.headline.label.split(' ')[0]!.toLowerCase()}` : r.headline.value], set: { x, y } };
      }),
      note: 'Tap a row to load it.',
    };
  },
  conventions: [
    'X% of Y = Y × X ÷ 100. X as a % of Y = X ÷ Y × 100. Change = (Y − X) ÷ X × 100.',
    'Answers are rounded to two decimal places.',
    'Negative numbers are not supported.',
  ],
  related: ['discount-calculator', 'profit-margin-calculator', 'salary-hike-calculator', 'cagr-calculator'],
  card: (r) => `${r.headline.label.replace(/ is$/, '')}: ${r.headline.value}`,
};
export default spec;
