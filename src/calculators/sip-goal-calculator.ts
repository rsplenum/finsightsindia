import type { Spec, Values } from '../kit/types';
import { goalSip, grow, sipFactor } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { growthYears, percent, rupees, years } from '../kit/parts';

/** The SIP for the figures in the boxes, or for the same figures with another target or another number of years. */
const goal = (v: Values, target = v.target!, years = v.years!) => goalSip({ target, years, annualPct: v.rate!, start: v.start!, stepUpPct: v.step! });
/** The table's four periods: 5, 10, 15 and 20 years, with the one nearest the reader's own period giving way to it, so the
 * answer card's figure is always in the row tapped. */
const PERIODS = (years: number) => {
  const list = [5, 10, 15, 20];
  if (!list.includes(years)) list[list.reduce((best, y, i) => (Math.abs(y - years) < Math.abs(list[best]! - years) ? i : best), 0)] = years;
  return list;
};

const spec: Spec = {
  slug: 'sip-goal-calculator',
  group: 'invest',
  rank: 5,
  name: 'SIP for a goal',
  h1: 'SIP needed for a goal',
  lede: 'The monthly investment that reaches an amount by a date.',
  fields: [
    rupees('target', 'Amount you want', 10000000, 10000, 1000000000, 100000, [2500000, 5000000, 10000000, 20000000, 50000000]),
    years('years', 'In how many years', 15, 1, 40, [5, 10, 15, 20, 25]),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15]),
    rupees('start', 'Already invested for this goal', 0, 0, 1000000000, 50000, undefined, { more: true }),
    percent('step', 'Raise the SIP every year by', 0, 0, 50, 1, [0, 5, 10], { more: true }),
  ],
  compute(v) {
    const g = goal(v);
    const caseLine = `${short(v.target!)} in ${yrs(v.years!)} at ${pct(v.rate!)} a year`;
    if (g.alreadyThere) {
      return { caseLine, headline: { label: 'Monthly SIP needed', value: '₹0' },
        figures: [{ label: 'What you have will grow to', value: short(g.fromStart), tone: 'good' }, { label: 'Your target', value: short(v.target!) }],
        insight: `The ${short(v.start!)} already invested reaches the target on its own at this return. No SIP is needed.`,
        working: [{ title: 'What you already have', lines: [
          { label: 'Already invested', value: rs(v.start!) },
          { op: '×', label: `Growth over ${yrs(v.years!)}`, note: `${pct(v.rate!)} a year`, value: Math.pow(1 + v.rate! / 100, v.years!).toFixed(4) },
          { op: '=', label: 'It grows to', value: rs(g.fromStart) }] }] };
    }
    const run = grow({ start: v.start!, monthly: g.monthly, stepUpPct: v.step!, annualPct: v.rate!, years: v.years! });
    const n = v.years! * 12, late = goal(v, v.target!, Math.max(1, v.years! - 5)), growth = g.reached - g.invested;
    return {
      caseLine,
      headline: { label: v.step! ? 'Monthly SIP in the first year' : 'Monthly SIP needed', brief: v.step! ? 'SIP in year 1' : undefined, value: rs(g.monthly) },
      figures: [
        { label: 'You put in', value: short(g.invested) },
        { label: 'Growth does the rest', value: short(growth), tone: 'good' },
        ...(v.years! > 5 ? [{ label: 'If you start 5 years later', value: `${rs(late.monthly)} a month`, tone: 'bad' as const }] : []),
      ],
      split: [{ label: 'You put in', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: growth, shown: short(growth) }],
      insight: v.years! > 5
        ? `Waiting 5 years raises the monthly amount from ${rs(g.monthly)} to ${rs(late.monthly)}, because the money has less time to grow.`
        : growth < g.invested
          ? `With only ${yrs(v.years!)}, most of the target has to come from the money you put in, not from growth.`
          : `Even in ${yrs(v.years!)}, a return of ${pct(v.rate!)} a year makes more of the target than the money you put in.`,
      working: [
        { title: 'What the SIP has to make', lines: [
          { label: 'Amount you want', value: rs(v.target!) },
          { op: '−', label: 'What you already have grows to', note: v.start! ? `${rs(v.start!)} at ${pct(v.rate!)} a year` : 'nothing invested yet', value: rs(g.fromStart) },
          { op: '=', label: 'The SIP has to make', value: rs(v.target! - g.fromStart) },
        ] },
        { title: 'The monthly amount', lines: v.step! ? [
          { label: 'The SIP has to make', value: rs(v.target! - g.fromStart) },
          { op: '÷', label: 'What ₹1 a month becomes', note: `rising ${pct(v.step!)} a year, ${n} months`, value: ((v.target! - g.fromStart) / g.monthly).toFixed(2) },
          { op: '=', label: 'Monthly SIP in the first year', note: 'rounded up to the next rupee', value: rs(g.monthly) },
        ] : [
          { label: 'The SIP has to make', value: rs(v.target! - g.fromStart) },
          { op: '÷', label: 'What ₹1 a month becomes', note: `${n} instalments, each growing ${pct(v.rate! / 12, 4)} a month`, value: sipFactor(v.rate!, n).toFixed(4) },
          { op: '=', label: 'Monthly SIP needed', note: 'rounded up to the next rupee', value: rs(g.monthly) },
        ] },
      ],
      years: growthYears(run.years, 'You put in'),
    };
  },
  title: (r) => `SIP for ${r.caseLine.replace(' at ', ': ').replace(/: .*/, '')}: ${r.headline.value} a month`,
  description: (r) => `To reach ${r.caseLine}, invest ${r.headline.value} a month. You put in ${r.figures[0]!.value}; growth makes the rest. See what waiting five years costs.`,
  capsule: (r, v) => goal(v).alreadyThere
    ? `To have ${short(v.target!)} in ${yrs(v.years!)}, no SIP is needed if the money returns ${pct(v.rate!)} a year. The ${short(v.start!)} already invested grows to ${r.figures[0]!.value} by then on its own, which is the target or more. Any instalment added on top takes the total past it.`
    : `To have ${short(v.target!)} in ${yrs(v.years!)}, a SIP of ${r.headline.value} a month is needed if the fund returns ${pct(v.rate!)} a year${v.step ? `: that is the first year's amount, raised ${pct(v.step)} every year after` : ''}. ${v.start ? `With the ${short(v.start)} already invested, you put in ${r.figures[0]!.value} in all; growth` : `Your own instalments add up to ${r.figures[0]!.value}; growth on them`} makes the other ${r.figures[1]!.value}.${r.figures[2] ? ` Starting five years later needs ${r.figures[2].value} for the same target.` : ''}`,
  quick(v) {
    const periods = PERIODS(v.years!);
    return {
      caption: `${v.step ? 'First year\'s monthly SIP' : 'Monthly SIP'} for a target, at ${pct(v.rate!)} a year${v.step ? `, raised ${pct(v.step)} every year` : ''}${v.start ? `, with ${short(v.start)} already invested` : ''}`,
      head: ['Target', ...periods.map((y) => `In ${yrs(y)} (₹)`)],
      rows: [2500000, 5000000, 10000000, 20000000, 50000000].map((target) => ({
        cells: [short(target), ...periods.map((y) => rs(goal(v, target, y).monthly).slice(1))],
        set: { target },
      })),
      note: `Tap a target to set the amount you want to it. The answer is then the figure under "In ${yrs(v.years!)}"; the other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Time is the cheapest input', body: [
      'Read across any row of the table above. The same target needs a much smaller monthly amount when you give it more years, because growth has longer to work and you pay in over more months. Halving the time more than doubles the monthly amount.',
      'So the useful question is rarely "which fund". It is "how early can I start, and how much can I keep up". Under More options you can add what you have already invested for the goal, and a yearly rise in the SIP.',
    ] },
    { h: 'A target in tomorrow\'s prices', body: [
      'A crore fifteen years from now will not buy what a crore buys today. If your goal is a cost you know in today\'s prices, such as a degree or a house deposit, first work out what it will cost by then with the <a href="/inflation-calculator/">inflation calculator</a>, and use that larger figure as the target here.',
    ] },
  ],
  conventions: [
    'The monthly amount is rounded up to the next rupee, so the target is reached, not missed by a few rupees.',
    'Instalments are invested on the first day of each month, with the yearly return applied as one twelfth each month.',
    'Money already invested is taken to grow at the same return, compounded once a year.',
    'Fund fees and tax on gains are not deducted. A fund\'s return is never the same every year, so treat the answer as the middle of a range.',
  ],
  related: ['sip-calculator', 'step-up-sip-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]}: ${r.headline.value} a month`,
};
export default spec;
