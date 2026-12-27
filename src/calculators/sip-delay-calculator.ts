import type { Result, Spec } from '../kit/types';
import { sipDelay } from '../../engine/planning';
import { sipFactor } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D = { monthly: 10000, rate: 12, years: 15 };

const spec: Spec = {
  slug: 'sip-delay-calculator',
  group: 'invest',
  name: 'SIP delay',
  h1: 'SIP delay calculator',
  lede: 'How much a late start reduces your final SIP value.',
  fields: [
    rupees('monthly', 'Monthly SIP', D.monthly, 500, 10000000, 500, [5000, 10000, 25000, 50000]),
    years('delay', 'Delay before starting', 1, 1, 30, [1, 2, 3, 5], { half: true, slide: [1, 10] }),
    years('years', 'Years to your goal', D.years, 2, 40, [10, 15, 20, 25], { half: true }),
    percent('rate', 'Expected return a year', D.rate, 1, 30, 0.5, [8, 10, 12, 15]),
  ],
  compute(v): Result {
    const caseLine = `${rs(v.monthly!)} a month at ${pct(v.rate!)} for ${yrs(v.years!)}, starting ${yrs(v.delay!)} late`;
    const d = sipDelay(v.monthly!, v.rate!, v.years!, v.delay!);
    if (!d) return { caseLine, problem: `A delay of ${yrs(v.delay!)} leaves no time to invest before your goal in ${yrs(v.years!)}. Reduce the delay or extend the goal.`, headline: { label: '', value: '' }, figures: [], working: [] };
    const left = v.years! - v.delay!;
    return {
      caseLine,
      headline: { label: `Cost of a ${v.delay}-year delay`, brief: 'Cost of delay', value: short(d.cost) },
      figures: [
        { label: 'If you start today', value: short(d.now.value) },
        { label: `If you start ${yrs(v.delay!)} late`, value: short(d.later.value) },
        { label: 'Instalments missed', value: short(d.skipped) },
        { label: 'SIP to catch up', value: rs(d.catchUp) },
      ],
      split: [{ label: 'Instalments missed', value: d.skipped, shown: short(d.skipped) }, { label: 'Growth lost', value: d.cost - d.skipped, shown: short(d.cost - d.skipped) }],
      insight: `You miss ${v.delay! * 12} instalments worth ${short(d.skipped)}. They have the longest time to compound, so the final value falls by ${short(d.cost)}.`,
      working: [
        { title: 'If you start today', lines: [
          { label: 'Monthly SIP', value: rs(v.monthly!) },
          { op: '×', label: `Value of ₹1 a month for ${yrs(v.years!)}`, note: `${v.years! * 12} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, v.years! * 12).toFixed(4) },
          { op: '=', label: 'Value at the end', value: rs(d.now.value) },
        ] },
        { title: `If you start ${yrs(v.delay!)} late`, lines: [
          { label: 'Monthly SIP', value: rs(v.monthly!) },
          { op: '×', label: `Value of ₹1 a month for ${yrs(left)}`, note: `${left * 12} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, left * 12).toFixed(4) },
          { op: '=', label: 'Value at the end', value: rs(d.later.value) },
        ] },
        { title: 'Cost of the delay', lines: [
          { label: 'If you start today', value: rs(d.now.value) },
          { op: '−', label: `If you start ${yrs(v.delay!)} late`, value: rs(d.later.value) },
          { op: '=', label: `Cost of a ${v.delay}-year delay`, value: rs(d.cost) },
        ] },
      ],
      years: {
        head: ['Year', 'Start today (₹)', 'Start late (₹)', 'Difference (₹)'],
        partLabels: ['If you start late', 'Lost to the delay'],
        rows: d.rows.map((r) => ({ label: String(r.year), cells: [rs(r.now).slice(1), rs(r.later).slice(1), rs(r.gap).slice(1)], parts: [r.later, r.gap] })),
      },
    };
  },
  title: (r) => `SIP Delay Calculator: a ${r.headline.label.replace('Cost of a ', '')} costs ${r.headline.value}`,
  description: (r) => `${r.caseLine}: the final value is ${r.headline.value} lower. See the SIP needed to catch up.`,
  capsule: (r, v) => `Delaying a SIP costs far more than the instalments you miss, because the earliest instalments compound the longest. ${rs(v.monthly!)} a month at ${pct(v.rate!)} for ${yrs(v.years!)} grows to ${r.figures[0]!.value}. If you start ${yrs(v.delay!)} late, it reaches ${r.figures[1]!.value}, which is ${r.headline.value} less. To catch up you need ${r.figures[3]!.value} a month.`,
  quick(v) {
    return {
      caption: `Cost of delaying a ${rs(v.monthly!)} SIP at ${pct(v.rate!)}, goal in ${yrs(v.years!)}`,
      head: ['Delay', 'Final value (₹)', 'Cost of delay (₹)', 'SIP to catch up (₹)'],
      // A wait as long as the whole period leaves no SIP to work, so that row is left out.
      rows: [1, 2, 3, 5, 7, 10].flatMap((delay) => {
        const d = sipDelay(v.monthly!, v.rate!, v.years!, delay);
        return d ? [{ cells: [yrs(delay), rs(d.later.value).slice(1), rs(d.cost).slice(1), rs(d.catchUp).slice(1)], set: { delay } }] : [];
      }),
      note: 'Tap a delay to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Both SIPs end on the same date, so the late one has fewer instalments.',
    'Instalments are invested on the first day of the month. The yearly return is divided by 12 and applied monthly.',
    'The catch-up SIP is rounded up to the next rupee.',
    'The return is an assumption. Expense ratio, exit load and tax on gains are not deducted.',
  ],
  related: ['sip-calculator', 'step-up-sip-calculator', 'sip-goal-calculator', 'sip-vs-lumpsum-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} less`,
};
export default spec;
