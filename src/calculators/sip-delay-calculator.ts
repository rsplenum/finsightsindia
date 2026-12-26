import type { Result, Spec } from '../kit/types';
import { sipDelay } from '../../engine/planning';
import { sipFactor } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D = { monthly: 10000, rate: 12, years: 15 };
const ONE = sipDelay(D.monthly, D.rate, D.years, 1)!, FIVE = sipDelay(D.monthly, D.rate, D.years, 5)!;

const spec: Spec = {
  slug: 'sip-delay-calculator',
  group: 'invest',
  name: 'SIP delay',
  h1: 'SIP delay calculator',
  lede: 'What starting a SIP some years late costs by the end.',
  fields: [
    rupees('monthly', 'Monthly SIP', D.monthly, 500, 10000000, 500, [5000, 10000, 25000, 50000]),
    years('delay', 'Years you wait before starting', 1, 1, 30, [1, 2, 3, 5], { slide: [1, 10] }),
    years('years', 'Years from today until the money is needed', D.years, 2, 40, [10, 15, 20, 25, 30]),
    percent('rate', 'Expected return a year', D.rate, 1, 30, 0.5, [8, 10, 12, 15]),
  ],
  compute(v): Result {
    const caseLine = `${rs(v.monthly!)} a month at ${pct(v.rate!)} for ${yrs(v.years!)}, started ${yrs(v.delay!)} late`;
    const d = sipDelay(v.monthly!, v.rate!, v.years!, v.delay!);
    if (!d) return { caseLine, problem: `A wait of ${yrs(v.delay!)} leaves no time before the money is needed in ${yrs(v.years!)}. Shorten the wait or lengthen the period.`, headline: { label: '', value: '' }, figures: [], working: [] };
    const left = v.years! - v.delay!;
    return {
      caseLine,
      headline: { label: `Cost of waiting ${yrs(v.delay!)}`, brief: 'Cost of waiting', value: short(d.cost) },
      figures: [
        { label: 'Starting today', value: short(d.now.value) },
        { label: `Starting ${yrs(v.delay!)} later`, value: short(d.later.value) },
        { label: 'Instalments skipped', value: short(d.skipped) },
        { label: 'SIP to catch up', value: rs(d.catchUp) },
      ],
      split: [{ label: 'Instalments skipped', value: d.skipped, shown: short(d.skipped) }, { label: 'Growth they would have earned', value: d.cost - d.skipped, shown: short(d.cost - d.skipped) }],
      insight: `The ${v.delay! * 12} skipped instalments add up to ${short(d.skipped)}, but they are the ones that would have grown longest. By the end they alone would be worth ${short(d.cost)}.`,
      working: [
        { title: 'Starting today', lines: [
          { label: 'Monthly SIP', value: rs(v.monthly!) },
          { op: '×', label: `What ₹1 a month becomes in ${yrs(v.years!)}`, note: `${v.years! * 12} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, v.years! * 12).toFixed(4) },
          { op: '=', label: 'Value at the end', value: rs(d.now.value) },
        ] },
        { title: `Starting ${yrs(v.delay!)} later`, lines: [
          { label: 'Monthly SIP', value: rs(v.monthly!) },
          { op: '×', label: `What ₹1 a month becomes in ${yrs(left)}`, note: `${left * 12} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, left * 12).toFixed(4) },
          { op: '=', label: 'Value at the end', value: rs(d.later.value) },
        ] },
        { title: 'What the wait costs', lines: [
          { label: 'Starting today', value: rs(d.now.value) },
          { op: '−', label: `Starting ${yrs(v.delay!)} later`, value: rs(d.later.value) },
          { op: '=', label: `Cost of waiting ${yrs(v.delay!)}`, value: rs(d.cost) },
        ] },
      ],
      years: {
        head: ['Year', 'Value if started today (₹)', 'Value if started late (₹)', 'Gap (₹)'],
        partLabels: ['If started late', 'Lost to the wait'],
        rows: d.rows.map((r) => ({ label: String(r.year), cells: [rs(r.now).slice(1), rs(r.later).slice(1), rs(r.gap).slice(1)], parts: [r.later, r.gap] })),
      },
    };
  },
  title: (r) => `SIP Delay Calculator: waiting ${r.headline.label.replace('Cost of waiting ', '')} costs ${r.headline.value}`,
  description: (r) => `${r.caseLine}, ends ${r.headline.value} short for ${r.figures[2]!.value} skipped. With the SIP that catches up.`,
  capsule: (r, v) => `Starting a SIP late costs more than the instalments skipped. ${rs(v.monthly!)} a month at ${pct(v.rate!)} for ${yrs(v.years!)} grows to ${r.figures[0]!.value}. Started ${yrs(v.delay!)} later with the same end date, it reaches ${r.figures[1]!.value}: ${r.headline.value} less, for skipping ${r.figures[2]!.value}. Catching up from then takes ${r.figures[3]!.value} a month.`,
  quick(v) {
    return {
      caption: `What waiting costs on ${rs(v.monthly!)} a month at ${pct(v.rate!)}, with the money needed in ${yrs(v.years!)}`,
      head: ['Wait', 'Ends with (₹)', 'Cost of waiting (₹)', 'SIP needed to catch up (₹)'],
      // A wait as long as the whole period leaves no SIP to work, so that row is left out.
      rows: [1, 2, 3, 5, 7, 10].flatMap((delay) => {
        const d = sipDelay(v.monthly!, v.rate!, v.years!, delay);
        return d ? [{ cells: [yrs(delay), rs(d.later.value).slice(1), rs(d.cost).slice(1), rs(d.catchUp).slice(1)], set: { delay } }] : [];
      }),
      note: 'Tap a wait to set the years you wait to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'The first instalments are the costly ones to skip', body: [
      'Every instalment earns from the month it goes in until the end date, and what it earns goes on earning. The instalments of the first year have the whole period ahead of them. Waiting a year does not remove twelve average instalments; it removes the twelve with the longest run.',
      'Every later instalment is still paid, on the same dates as before. The loss is the skipped instalments plus all they would have earned, which is known as the cost of delay.',
    ] },
    { h: 'Catching up gets dearer each year', body: [
      `The shortfall can be made good by paying more each month for the years that remain. After a wait of one year the SIP has to rise from ${rs(D.monthly)} to ${rs(ONE.catchUp)}; after five, to ${rs(FIVE.catchUp)}. The longer the wait, the fewer months are left to do the same work.`,
      'A SIP that rises a little every year is another way to close the gap: the <a href="/step-up-sip-calculator/">step-up SIP calculator</a> works that, and the <a href="/sip-goal-calculator/">SIP goal calculator</a> gives the SIP for any target.',
    ] },
    { h: 'What does a steady return hide?', body: [
      'The sum uses the same return every year, so the earlier start always wins. Real markets do not move like that. A year in which prices fell would have been a good year to have waited through, and nobody knows in advance which years those are.',
      'What the sum shows reliably is the size of the head start that time gives. It says nothing about money that will be needed soon, or about a debt that costs more than the SIP could earn. What a SIP grows to with no wait is on the <a href="/sip-calculator/">SIP calculator</a>.',
    ] },
  ],
  conventions: [
    'Both SIPs end on the same date. The late one has fewer instalments.',
    'Each instalment is invested on the first day of its month and earns one twelfth of the yearly return a month, as on the SIP calculator.',
    'The wait is in whole years.',
    'The catch-up SIP is rounded up to the next rupee, so it reaches the on-time amount or just passes it.',
    'The return is your own assumption, the same every year; 12% is a worked example. Fund fees and tax are not deducted.',
  ],
  related: ['sip-calculator', 'step-up-sip-calculator', 'sip-goal-calculator', 'sip-vs-lumpsum-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} less`,
};
export default spec;
