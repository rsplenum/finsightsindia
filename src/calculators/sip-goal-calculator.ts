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
  h1: 'SIP goal calculator',
  lede: 'Monthly SIP needed to reach a target amount.',
  fields: [
    rupees('target', 'Target amount', 10000000, 10000, 1000000000, 100000, [2500000, 5000000, 10000000, 20000000]),
    years('years', 'Time to goal', 15, 1, 40, [10, 15, 20, 25], { half: true }),
    percent('rate', 'Expected return a year', 12, 1, 30, 0.5, [8, 10, 12, 15], { half: true }),
    rupees('start', 'Already invested for this goal', 0, 0, 1000000000, 50000, undefined, { more: true }),
    percent('step', 'Yearly step-up', 0, 0, 50, 1, [0, 5, 10], { more: true }),
  ],
  compute(v) {
    const g = goal(v);
    const caseLine = `${short(v.target!)} in ${yrs(v.years!)} at ${pct(v.rate!)} a year`;
    if (g.alreadyThere) {
      return { caseLine, headline: { label: 'Monthly SIP needed', value: '₹0' },
        figures: [{ label: 'Existing investment grows to', value: short(g.fromStart), tone: 'good' }, { label: 'Target amount', value: short(v.target!) }],
        insight: `Your existing ${short(v.start!)} reaches the target at this return. No SIP is needed.`,
        working: [{ title: 'Existing investment', lines: [
          { label: 'Already invested', value: rs(v.start!) },
          { op: '×', label: `Growth over ${yrs(v.years!)}`, note: `${pct(v.rate!)} a year`, value: Math.pow(1 + v.rate! / 100, v.years!).toFixed(4) },
          { op: '=', label: 'Existing investment grows to', value: rs(g.fromStart) }] }] };
    }
    const run = grow({ start: v.start!, monthly: g.monthly, stepUpPct: v.step!, annualPct: v.rate!, years: v.years! });
    const n = v.years! * 12, late = goal(v, v.target!, Math.max(1, v.years! - 5)), growth = g.reached - g.invested;
    return {
      caseLine,
      headline: { label: v.step! ? 'Monthly SIP in the first year' : 'Monthly SIP needed', brief: v.step! ? 'SIP in year 1' : undefined, value: rs(g.monthly) },
      figures: [
        { label: 'Total invested', value: short(g.invested) },
        { label: 'Growth', value: short(growth), tone: 'good' },
        ...(v.years! > 5 ? [{ label: 'If you start 5 years late', value: `${rs(late.monthly)} a month`, tone: 'bad' as const }] : []),
      ],
      split: [{ label: 'Total invested', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: growth, shown: short(growth) }],
      insight: v.years! > 5
        ? `Starting 5 years later raises the SIP needed from ${rs(g.monthly)} to ${rs(late.monthly)} a month.`
        : growth < g.invested
          ? `Over ${yrs(v.years!)}, most of the target comes from your own investment, not growth.`
          : `At ${pct(v.rate!)} a year, growth contributes more to the target than your own investment.`,
      working: [
        { title: 'Amount the SIP must build', lines: [
          { label: 'Target amount', value: rs(v.target!) },
          { op: '−', label: 'Existing investment grows to', note: v.start! ? `${rs(v.start!)} at ${pct(v.rate!)} a year` : 'nothing invested yet', value: rs(g.fromStart) },
          { op: '=', label: 'Amount the SIP must build', value: rs(v.target! - g.fromStart) },
        ] },
        { title: 'Monthly SIP', lines: v.step! ? [
          { label: 'Amount the SIP must build', value: rs(v.target! - g.fromStart) },
          { op: '÷', label: 'Value of ₹1 a month', note: `${pct(v.step!)} yearly step-up, ${n} months`, value: ((v.target! - g.fromStart) / g.monthly).toFixed(2) },
          { op: '=', label: 'Monthly SIP in the first year', note: 'rounded up to the next rupee', value: rs(g.monthly) },
        ] : [
          { label: 'Amount the SIP must build', value: rs(v.target! - g.fromStart) },
          { op: '÷', label: 'Value of ₹1 a month', note: `${n} instalments at ${pct(v.rate! / 12, 4)} a month`, value: sipFactor(v.rate!, n).toFixed(4) },
          { op: '=', label: 'Monthly SIP needed', note: 'rounded up to the next rupee', value: rs(g.monthly) },
        ] },
      ],
      years: growthYears(run.years, 'Total invested'),
    };
  },
  title: (r) => `SIP for ${r.caseLine.replace(' at ', ': ').replace(/: .*/, '')}: ${r.headline.value} a month`,
  description: (r) => `To reach ${r.caseLine}, you need a SIP of ${r.headline.value} a month: ${r.figures[0]!.value} invested, the rest from growth. Compare targets and time periods.`,
  capsule: (r, v) => goal(v).alreadyThere
    ? `To reach ${short(v.target!)} in ${yrs(v.years!)}, no SIP is needed if your existing investment earns ${pct(v.rate!)} a year. The ${short(v.start!)} already invested grows to ${r.figures[0]!.value} by then, which meets the target. Any SIP you add takes the final value above it.`
    : `To reach ${short(v.target!)} in ${yrs(v.years!)}, you need a SIP of ${r.headline.value} a month at an assumed ${pct(v.rate!)} yearly return${v.step ? `, stepped up ${pct(v.step)} every year` : ''}. ${v.start ? `Including the ${short(v.start)} already invested, your` : 'Your'} total investment is ${r.figures[0]!.value} and growth adds ${r.figures[1]!.value}.${r.figures[2] ? ` If you start 5 years later, the same target needs ${r.figures[2].value}.` : ''}`,
  quick(v) {
    const periods = PERIODS(v.years!);
    return {
      caption: `${v.step ? 'Monthly SIP in year 1' : 'Monthly SIP needed'} by target and period, at ${pct(v.rate!)} a year${v.step ? `, ${pct(v.step)} yearly step-up` : ''}${v.start ? `, with ${short(v.start)} already invested` : ''}`,
      head: ['Target', ...periods.map((y) => `In ${yrs(y)} (₹)`)],
      rows: [2500000, 5000000, 10000000, 20000000, 50000000].map((target) => ({
        cells: [short(target), ...periods.map((y) => rs(goal(v, target, y).monthly).slice(1))],
        set: { target },
      })),
      note: `Tap a target to load it. The answer above shows the figure for ${yrs(v.years!)}.`,
    };
  },
  conventions: [
    'The SIP is rounded up to the next rupee so the target is met.',
    'Instalments are invested on the first day of the month. The yearly return is divided by 12 and applied monthly.',
    'Money already invested grows at the same return, compounded yearly.',
    'The return is an assumption. Expense ratio, exit load and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'step-up-sip-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]}: ${r.headline.value} a month`,
};
export default spec;
