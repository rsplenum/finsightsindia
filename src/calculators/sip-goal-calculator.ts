import type { Spec } from '../kit/types';
import { goalSip, grow, sipFactor } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { growthYears, percent, rupees, years } from '../kit/parts';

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
    const g = goalSip({ target: v.target!, years: v.years!, annualPct: v.rate!, start: v.start!, stepUpPct: v.step! });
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
    const n = v.years! * 12, late = goalSip({ target: v.target!, years: Math.max(1, v.years! - 5), annualPct: v.rate!, start: v.start!, stepUpPct: v.step! });
    return {
      caseLine,
      headline: { label: v.step! ? 'Monthly SIP in the first year' : 'Monthly SIP needed', value: rs(g.monthly) },
      figures: [
        { label: 'You put in', value: short(g.invested) },
        { label: 'Growth does the rest', value: short(g.reached - g.invested), tone: 'good' },
        ...(v.years! > 5 ? [{ label: 'If you start 5 years later', value: `${rs(late.monthly)} a month`, tone: 'bad' as const }] : []),
      ],
      split: [{ label: 'You put in', value: g.invested, shown: short(g.invested) }, { label: 'Growth', value: g.reached - g.invested, shown: short(g.reached - g.invested) }],
      insight: v.years! > 5
        ? `Waiting 5 years raises the monthly amount from ${rs(g.monthly)} to ${rs(late.monthly)}, because the money has less time to grow.`
        : `With only ${yrs(v.years!)}, most of the target has to come from your own instalments, not from growth.`,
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
  capsule: (r, v) => `To have ${short(v.target!)} in ${yrs(v.years!)}, a SIP of ${r.headline.value} a month is needed if the fund returns ${pct(v.rate!)} a year. Your own instalments add up to ${r.figures[0]!.value}; growth on them makes the other ${r.figures[1]!.value}. Starting five years later needs ${r.figures[2]?.value ?? 'far more'} for the same target.`,
  quick() {
    const d = { rate: 12, start: 0, step: 0 };
    const targets = [2500000, 5000000, 10000000, 20000000, 50000000];
    return {
      caption: `Monthly SIP for a target, at ${pct(d.rate)} a year`,
      head: ['Target', 'In 5 years (₹)', 'In 10 years (₹)', 'In 15 years (₹)', 'In 20 years (₹)'],
      rows: targets.map((target) => ({
        cells: [short(target), ...[5, 10, 15, 20].map((y) => rs(goalSip({ target, years: y, annualPct: d.rate }).monthly).slice(1))],
        set: { target, years: 15, ...d },
      })),
      note: 'Tap a target to set the calculator to it, at 15 years.',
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
