import type { Result, Spec, Values } from '../kit/types';
import { afterChange, margin, percentChange, percentOf, whatPercent } from '../../engine/arithmetic';
import { inr } from '../../engine/util';
import { pct, times } from '../kit/format';
import { choice, number } from '../kit/parts';

/** A plain figure with Indian commas and up to two decimal places: 1,500 and 37.5. */
const num = (n: number) => inr(n, 2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });

function work(v: Values): Result {
  const x = v.x!, y = v.y!;
  if (v.ask === 2) {
    const caseLine = `${num(x)} is what percent of ${num(y)}`;
    const w = whatPercent(x, y);
    if (w === undefined) return none(caseLine, 'Y is 0, and nothing can be a share of 0. Give Y a figure above 0.');
    const back = whatPercent(y, x);
    return {
      caseLine,
      headline: { label: `${num(x)} as a percent of ${num(y)} is`, brief: 'The share', value: pct(w) },
      figures: [
        ...(x <= y ? [{ label: `The rest of ${num(y)}`, value: num(y - x) }, { label: 'Its share', value: pct(100 - w) }] : [{ label: `${num(x)} is`, value: `${times(w / 100)} ${num(y)}` }]),
        ...(back === undefined ? [] : [{ label: `${num(y)} as a percent of ${num(x)}`, value: pct(back) }]),
      ],
      compare: x > 0 && y > 0 ? [{ label: 'The part', value: x, shown: num(x), on: true }, { label: 'The whole', value: y, shown: num(y) }] : undefined,
      insight: x <= y
        ? `The other ${num(y - x)} is ${pct(100 - w)} of ${num(y)}. The two shares always make 100%.`
        : `${num(x)} is larger than ${num(y)}, so the answer is above 100%.`,
      working: [{ title: 'A share, out of a hundred', lines: [
        { label: 'X, the part', value: num(x) },
        { op: '÷', label: 'Y, the whole', value: num(y) },
        { op: '=', label: 'The part for each 1 of the whole', value: (w / 100).toFixed(4) },
        { op: '×', label: 'Out of a hundred', value: '100' },
        { op: '=', label: `${num(x)} as a percent of ${num(y)}`, value: pct(w) },
      ] }],
    };
  }
  if (v.ask === 3) {
    const caseLine = `Change from ${num(x)} to ${num(y)}`;
    const c = percentChange(x, y);
    if (!c) return none(caseLine, 'X is 0, and a change from 0 cannot be put as a percent. Give X a figure above 0.');
    const up = c.by > 0, word = c.by === 0 ? 'Change' : up ? 'Rise' : 'Fall';
    return {
      caseLine,
      headline: { label: `${word} from ${num(x)} to ${num(y)}`, brief: `The ${word.toLowerCase()}`, value: pct(Math.abs(c.pct)) },
      figures: [
        { label: c.by === 0 ? 'The change' : up ? 'The rise' : 'The fall', value: num(Math.abs(c.by)), tone: c.by === 0 ? undefined : up ? 'good' : 'bad' },
        { label: `To get back to ${num(x)}`, value: c.by === 0 ? 'nothing needed' : c.backPct === undefined ? 'no rise can' : `a ${pct(Math.abs(c.backPct))} ${up ? 'fall' : 'rise'}` },
        { label: 'Y is', value: `${times(c.times)} X` },
      ],
      compare: x > 0 && y > 0 ? [{ label: 'Where it started', value: x, shown: num(x) }, { label: 'Where it ended', value: y, shown: num(y), on: true }] : undefined,
      insight: c.by === 0
        ? 'The two figures are the same, so there is no change.'
        : c.backPct === undefined
          ? 'A fall of 100% leaves nothing, and no percent rise on nothing brings the figure back.'
          : up
            ? `A ${pct(c.pct)} rise is undone by a ${pct(-c.backPct)} fall, not by ${pct(c.pct)}: the fall is measured on ${num(y)}, the larger figure.`
            : `A ${pct(-c.pct)} fall needs a ${pct(c.backPct)} rise to get back, not ${pct(-c.pct)}: the rise is measured on ${num(y)}, the smaller figure.`,
      working: [{ title: 'The change, measured on where it started', lines: [
        { label: up || c.by === 0 ? 'Y, where it ended' : 'X, where it started', value: num(Math.max(x, y)) },
        { op: '−', label: up || c.by === 0 ? 'X, where it started' : 'Y, where it ended', value: num(Math.min(x, y)) },
        { op: '=', label: c.by === 0 ? 'The change' : up ? 'The rise' : 'The fall', value: num(Math.abs(c.by)) },
        { op: '÷', label: 'X, where it started', value: num(x) },
        { op: '×', label: 'Out of a hundred', value: '100' },
        { op: '=', label: `${word} from ${num(x)} to ${num(y)}`, value: pct(Math.abs(c.pct)) },
      ] }],
    };
  }
  const p = percentOf(x, y);
  return {
    caseLine: `What is ${num(x)}% of ${num(y)}`,
    headline: { label: `${num(x)}% of ${num(y)} is`, brief: 'The answer', value: num(p) },
    figures: [
      { label: `${num(y)} plus ${num(x)}%`, value: num(afterChange(y, x)) },
      ...(x <= 100 ? [{ label: `${num(y)} less ${num(x)}%`, value: num(afterChange(y, -x)) }] : []),
      { label: `1% of ${num(y)}`, value: num(percentOf(1, y)) },
    ],
    compare: p > 0 && y > 0 ? [{ label: `${num(x)}% of ${num(y)}`, value: p, shown: num(p), on: true }, { label: 'The whole', value: y, shown: num(y) }] : undefined,
    insight: `${num(x)}% of ${num(y)} and ${num(y)}% of ${num(x)} are the same figure, ${num(p)}. Whichever is easier in the head gives the same answer.`,
    working: [{ title: 'One percent, then as many as asked', lines: [
      { label: 'Y', value: num(y) },
      { op: '÷', label: 'A hundred', value: '100' },
      { op: '=', label: `1% of ${num(y)}`, value: num(percentOf(1, y)) },
      { op: '×', label: 'X, the percent asked for', value: num(x) },
      { op: '=', label: `${num(x)}% of ${num(y)}`, value: num(p) },
    ] }],
  };
}

/** Ready sums of each kind, as X and Y: a tap fills the two figures and leaves the kind of question as the reader chose it. */
const READY: Record<number, { caption: string; sums: [number, number][] }> = {
  1: { caption: 'A percent of a figure, in common cases', sums: [[10, 1000], [18, 5000], [20, 1500], [5, 12000], [75, 400]] },
  2: { caption: 'One figure as a percent of another, in common cases', sums: [[45, 60], [150, 600], [30, 200], [7, 8], [1200, 1000]] },
  3: { caption: 'The rise or fall between two figures, in common cases', sums: [[40000, 50000], [50000, 40000], [100, 50], [8, 9], [1000, 1500]] },
};
const UP = percentChange(40000, 50000)!, DOWN = percentChange(50000, 40000)!, HALF = percentChange(100, 50)!, SHOP = margin(800, 1000)!, POINT = percentChange(8, 9)!;

const spec: Spec = {
  slug: 'percentage-calculator',
  group: 'basics',
  rank: 2,
  name: 'Percentage',
  h1: 'Percentage calculator',
  lede: 'A percent of a figure, one figure as a percent of another, and the rise or fall between two.',
  fields: [
    choice('ask', 'The question', 1, [{ value: 1, label: 'What is X% of Y' }, { value: 2, label: 'X is what percent of Y' }, { value: 3, label: 'Change from X to Y' }]),
    number('x', 'X', 20, 0, 1000000000, 1, '', undefined, { slide: [0, 100] }),
    number('y', 'Y', 1500, 0, 1000000000, 1, '', undefined, { slide: [0, 10000] }),
  ],
  compute: work,
  title: (r) => `Percentage Calculator: ${r.headline.label} ${r.headline.value}`,
  description: (r) => `${r.headline.label} ${r.headline.value}. Three percentage sums in one place: X% of Y, X as a percent of Y, and the percent rise or fall from X to Y, each with its working.`,
  capsule: (r, v) => {
    const x = num(v.x!), y = num(v.y!), lead = 'A percent is a part out of every hundred.';
    if (v.ask === 2) return `${lead} ${r.headline.label} ${r.headline.value}: divide ${x} by ${y} to get the part for each 1 of the whole, then multiply by 100. The same page works out a percent of a figure, and the rise or fall from one figure to the next, each with its working.`;
    if (v.ask === 3) return `${lead} The ${r.headline.label.split(' ')[0]!.toLowerCase()} from ${x} to ${y} is ${r.headline.value}: take the difference, ${r.figures[0]!.value}, divide it by ${x}, the figure it started from, and multiply by 100. The same page works out a percent of a figure, and what percent one figure is of another, each with its working.`;
    return `${lead} ${r.headline.label} ${r.headline.value}: divide ${y} by 100 to get 1%, which is ${r.figures.at(-1)!.value}, then multiply by ${x}. The same page works out what percent one figure is of another, and the rise or fall from one figure to the next, each with its working.`;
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
      note: 'Tap a question to set X and Y to it. The kind of question stays as you chose it.',
    };
  },
  sections: [
    { h: 'Which figure the percent is measured on', body: [
      `Every percent is a share of some other figure, and most mistakes come from picking the wrong one. A shop that buys at ₹${num(SHOP.cost)} and sells at ₹${num(SHOP.price)} has added ₹${num(SHOP.profit)}. That is ${pct(SHOP.markupPct)} of what the shop paid and ${pct(SHOP.marginPct)} of what the buyer paid. Both are right; they answer different questions. Before working a percent, say what it is a percent of. That figure is the base.`,
      'The <a href="/profit-margin-calculator/">profit margin calculator</a> works those two shares for a cost and a selling price.',
    ] },
    { h: 'Why a fall and a rise of the same percent do not cancel', body: [
      `A figure of ${num(50000)} that falls ${pct(-DOWN.pct)} loses ${num(-DOWN.by)} and stands at ${num(40000)}. To climb back it must gain the same ${num(UP.by)}, but now on ${num(40000)}, which is ${pct(UP.pct)}. The deeper the fall, the steeper the climb: a ${pct(-HALF.pct)} fall needs a ${pct(HALF.backPct!)} rise.`,
      'The same catch sits in sale prices. Adding the discount percent back to a sale price does not return the marked price; the <a href="/discount-calculator/">discount calculator</a> has that sum.',
    ] },
    { h: 'Percent and percentage points', body: [
      `When a loan rate goes from 8% to 9% it has risen by one percentage point, yet the rate itself, and the interest it charges, is ${pct(POINT.pct)} higher. A report of "a 1% rise in rates" nearly always means one percentage point.`,
      'For growth over several years, the yearly rate is not the total change divided by the years: the <a href="/cagr-calculator/">CAGR calculator</a> works that. For a pay rise, see the <a href="/salary-hike-calculator/">salary hike calculator</a>.',
    ] },
  ],
  conventions: [
    'X% of Y is Y × X ÷ 100. X as a percent of Y is X ÷ Y × 100. The change from X to Y is (Y − X) ÷ X × 100, measured on X, the starting figure.',
    'Answers are shown to two decimal places.',
    'Figures are zero or more. A share of 0 and a change from 0 have no answer, and the page says so.',
  ],
  related: ['discount-calculator', 'profit-margin-calculator', 'salary-hike-calculator', 'cagr-calculator'],
  card: (r) => `${r.headline.label.replace(/ is$/, '')}: ${r.headline.value}`,
};
export default spec;
