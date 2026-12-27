import type { Spec, Values } from '../kit/types';
import { NPS_DATA, npsExit, npsGrowth, type NpsSector } from '../../engine/schemes/nps';
import { pct, rs, short } from '../kit/format';
import { choice, growthYears, number, percent, rupees } from '../kit/parts';
import { noAnswer } from '../kit/scheme';

const N = NPS_DATA, OTHER = N.sectors.other, GOVT = N.sectors.government, EXIT_AGE = N.exit.orAtAge;
const SECTOR: Record<number, NpsSector> = { 1: 'other', 2: 'government' };
/** The money at the exit age and how the rule splits it, for the figures in the boxes or for another monthly contribution. */
const run = (v: Values, monthly = v.monthly!) => {
  const g = npsGrowth(monthly, v.rate!, EXIT_AGE - v.age!, v.rise!);
  return { g, e: npsExit(g.value, v.share!, v.annuity!, SECTOR[v.sector!] ?? 'other') };
};

const spec: Spec = {
  slug: 'nps-calculator',
  group: 'save',
  rank: 9,
  name: 'NPS',
  h1: 'NPS calculator',
  lede: `Your NPS corpus, lump sum and monthly pension at ${EXIT_AGE}.`,
  fields: [
    rupees('monthly', 'Monthly contribution', 5000, 500, 10000000, 500, [2000, 5000, 10000, 25000]),
    number('age', 'Your current age', 30, 18, EXIT_AGE - 1, 1, 'years', [25, 30, 35, 40], { half: true }),
    percent('rate', 'Expected return a year', 10, 1, 20, 0.5, [8, 9, 10, 12], { half: true }),
    percent('rise', 'Yearly increase in contribution', 0, 0, 20, 1, [0, 5, 10], { more: true }),
    percent('share', 'Share used to buy an annuity', OTHER.minAnnuityPct, 0, 100, 5, [20, 40, 60, 100], { more: true, half: true,
      hint: `Minimum ${pct(OTHER.minAnnuityPct)}, or ${pct(GOVT.minAnnuityPct)} for government employees. A lower entry is raised to the minimum.` }),
    percent('annuity', 'Annuity rate a year', 6, 1, 15, 0.25, [5, 6, 7, 8], { more: true, half: true,
      hint: 'An example. Enter the rate quoted by your annuity provider.' }),
    choice('sector', 'Subscriber type', 1, [{ value: 1, label: 'Non-government' }, { value: 2, label: 'Government' }], { more: true }),
  ],
  compute(v) {
    const years = EXIT_AGE - v.age!;
    const caseLine = `${rs(v.monthly!)} a month from age ${v.age} to ${EXIT_AGE} at ${pct(v.rate!)} a year`;
    if (years < 1) return noAnswer(caseLine, `This calculator works up to age ${EXIT_AGE}. Enter an age below ${EXIT_AGE}.`);
    const { g, e } = run(v);
    return {
      caseLine,
      headline: { label: `NPS corpus at ${EXIT_AGE}`, value: short(g.value) },
      figures: [
        { label: 'Lump sum', value: short(e.lumpSum), tone: 'good' },
        { label: 'Annuity purchase', value: short(e.annuity) },
        { label: 'Monthly pension', value: rs(e.pensionMonth) },
      ],
      split: [{ label: 'Lump sum', value: e.lumpSum, shown: short(e.lumpSum) }, { label: 'Annuity', value: e.annuity, shown: short(e.annuity) }],
      insight: e.wholeAllowed
        ? `A corpus of up to ${short(OTHER.wholeLumpSumUpTo)} can be withdrawn whole. Above it, part must buy an annuity.`
        : `At least ${pct(e.mustPct)} must buy an annuity. The pension uses an example annuity rate of ${pct(v.annuity!)}.`,
      working: [
        { title: `Corpus at ${EXIT_AGE}`, lines: [
          { label: 'Total contributions', note: v.rise! > 0 ? `${rs(v.monthly!)} a month, rising ${pct(v.rise!)} a year` : `${rs(v.monthly!)} × ${years * 12} months`, value: rs(g.invested) },
          { op: '+', label: 'Growth', note: `at ${pct(v.rate!)} a year`, value: rs(g.gain) },
          { op: '=', label: `NPS corpus at ${EXIT_AGE}`, value: rs(g.value) },
        ] },
        { title: 'Lump sum and pension', lines: [
          { label: `NPS corpus at ${EXIT_AGE}`, value: rs(g.value) },
          { op: '×', label: 'Annuity share', note: e.usedPct > v.share! ? `raised to the minimum from ${pct(v.share!)}` : e.mustPct === 0 ? 'no minimum for this corpus' : `minimum ${pct(e.mustPct)}`, value: pct(e.usedPct) },
          { op: '=', label: 'Annuity purchase', value: rs(e.annuity) },
          { op: '×', label: 'Annuity rate a year', note: 'divided by 12 for a month', value: pct(v.annuity!) },
          { op: '=', label: 'Monthly pension', value: rs(e.pensionMonth) },
          { label: 'Lump sum', note: 'corpus less annuity purchase', value: rs(e.lumpSum) },
        ] },
      ],
      years: growthYears(g.years, 'Total contributions', 'Growth'),
    };
  },
  title: (r) => `NPS Calculator: ${r.caseLine.split(' from ')[0]} builds ${r.headline.value} by ${EXIT_AGE}`,
  description: (r) => `NPS at ${r.caseLine.split(' from ')[0]} builds ${r.headline.value} by ${EXIT_AGE}: a lump sum of ${r.figures[0]!.value} and a pension of ${r.figures[2]!.value} a month under the 2026 exit rules.`,
  capsule: (r, v) => {
    const used = run(v).e.usedPct;
    return `The National Pension System (NPS) invests your contributions until age ${EXIT_AGE}, when part of the corpus usually buys an annuity. ${rs(v.monthly!)} a month from age ${v.age}${v.rise ? `, increased by ${pct(v.rise)} a year` : ''}, at an assumed ${pct(v.rate!)} return, grows to ${r.headline.value}. ` + (used === 0
      ? `No annuity is required for a corpus of this size, so you can withdraw the full ${r.figures[0]!.value} as a lump sum.`
      : used === 100
        ? `If the full corpus buys an annuity, there is no lump sum and the pension is ${r.figures[2]!.value} a month at the example rate.`
        : `With ${pct(used)} used for an annuity, you get a lump sum of ${r.figures[0]!.value} and a pension of ${r.figures[2]!.value} a month at an example rate.`);
  },
  quick(v) {
    return {
      caption: `NPS corpus and pension at ${EXIT_AGE}, starting at age ${v.age} with a ${pct(v.rate!)} return${v.rise ? ` and a ${pct(v.rise)} yearly increase` : ''}`,
      head: [v.rise ? 'Paid a month, year 1' : 'Paid a month', `Corpus at ${EXIT_AGE} (₹)`, 'Lump sum (₹)', 'Pension a month (₹)'],
      rows: [1000, 2000, 5000, 10000, 20000, 50000].map((monthly) => {
        const { g, e } = run(v, monthly);
        return { cells: [rs(monthly), rs(g.value).slice(1), rs(e.lumpSum).slice(1), rs(e.pensionMonth).slice(1)], set: { monthly } };
      }),
      note: `Annuity share of ${pct(v.share!)} or the minimum, whichever is higher, at an example annuity rate of ${pct(v.annuity!)}. Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    `Contributions are made at the start of each month until age ${EXIT_AGE}. The yearly return is divided by 12 and applied monthly.`,
    `The annuity share is your entry or the minimum under the rules, whichever is higher. No minimum applies to a corpus of up to ${short(OTHER.wholeLumpSumUpTo)}.`,
    'The return and the annuity rate are assumptions, not notified rates.',
    'Fund charges and tax on the lump sum or pension are not deducted.',
  ],
  sources: [
    { label: 'PFRDA (Exits and Withdrawals under the National Pension System) Regulations, 2015, as amended to 20 July 2026', href: N.source.url, date: N.source.readOn },
    { label: 'PFRDA: list of regulations', href: N.source.listedAt, date: N.source.readOn },
  ],
  related: ['epf-calculator', 'sip-calculator', 'swp-calculator', 'ppf-calculator'],
  card: (r) => `${r.caseLine.split(' from ')[0]}: ${r.headline.value} by ${EXIT_AGE}`,
};
export default spec;
