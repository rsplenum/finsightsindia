import type { Spec, Values } from '../kit/types';
import { NPS_DATA, npsExit, npsGrowth, type NpsSector } from '../../engine/schemes/nps';
import { pct, rs, short, yrs } from '../kit/format';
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
  lede: `What the National Pension System builds by ${EXIT_AGE}, and the pension it can buy.`,
  fields: [
    rupees('monthly', 'Monthly contribution', 5000, 500, 10000000, 500, [2000, 5000, 10000, 25000]),
    number('age', 'Your age now', 30, 18, EXIT_AGE - 1, 1, 'years', [25, 30, 35, 40, 45]),
    percent('rate', 'Expected return a year', 10, 1, 20, 0.5, [8, 9, 10, 12]),
    percent('rise', 'Contribution rises each year', 0, 0, 20, 1, [0, 5, 10], { more: true }),
    percent('share', 'Share used to buy a pension', OTHER.minAnnuityPct, 0, 100, 5, [20, 40, 60, 100], { more: true,
      hint: `The rule's minimum is used when it is higher: ${pct(OTHER.minAnnuityPct)}, or ${pct(GOVT.minAnnuityPct)} for a government employee.` }),
    percent('annuity', 'Pension paid a year, per ₹100 used', 6, 1, 15, 0.25, [5, 6, 7], { more: true,
      hint: 'An example, not a rate set by any rule. Annuity providers quote their own rate on the day; type the one quoted.' }),
    choice('sector', 'Account of', 1, [{ value: 1, label: 'Anyone else' }, { value: 2, label: 'A government employee' }], { more: true }),
  ],
  compute(v) {
    const years = EXIT_AGE - v.age!;
    const caseLine = `${rs(v.monthly!)} a month from age ${v.age} to ${EXIT_AGE} at ${pct(v.rate!)} a year`;
    if (years < 1) return noAnswer(caseLine, `This page works the money up to age ${EXIT_AGE}. Type an age below ${EXIT_AGE}.`);
    const { g, e } = run(v);
    return {
      caseLine,
      headline: { label: `NPS value at ${EXIT_AGE}`, value: short(g.value) },
      figures: [
        { label: 'Paid to you at once', value: short(e.lumpSum), tone: 'good' },
        { label: 'Used to buy a pension', value: short(e.annuity) },
        { label: 'Pension a month', value: rs(e.pensionMonth) },
      ],
      split: [{ label: 'Paid at once', value: e.lumpSum, shown: short(e.lumpSum) }, { label: 'Buys a pension', value: e.annuity, shown: short(e.annuity) }],
      insight: e.wholeAllowed
        ? `Up to ${short(OTHER.wholeLumpSumUpTo)} the rule lets the whole amount be taken at once; buying a pension is a choice. Above that, at least ${pct(N.sectors[SECTOR[v.sector!] ?? 'other'].minAnnuityPct)} must buy one.`
        : `At least ${pct(e.mustPct)} must buy a pension. The pension figure rests on the ${pct(v.annuity!)} a year under More options, which is an example and not a promise from anyone.`,
      working: [
        { title: `Building up, over ${yrs(years)}`, lines: [
          { label: 'You put in', note: v.rise! > 0 ? `${rs(v.monthly!)} a month, rising ${pct(v.rise!)} a year` : `${rs(v.monthly!)} × ${years * 12} months`, value: rs(g.invested) },
          { op: '+', label: 'Growth', note: `if the funds return ${pct(v.rate!)} a year`, value: rs(g.gain) },
          { op: '=', label: `NPS value at ${EXIT_AGE}`, value: rs(g.value) },
        ] },
        { title: `At ${EXIT_AGE}`, lines: [
          { label: `NPS value at ${EXIT_AGE}`, value: rs(g.value) },
          { op: '×', label: 'Share used to buy a pension', note: e.usedPct > v.share! ? `the rule's minimum, above the ${pct(v.share!)} typed` : e.mustPct === 0 ? 'no minimum at this size' : `the rule's minimum is ${pct(e.mustPct)}`, value: pct(e.usedPct) },
          { op: '=', label: 'Used to buy a pension', value: rs(e.annuity) },
          { op: '×', label: 'Pension for a year, per ₹100', note: 'then ÷ 12 for a month', value: pct(v.annuity!) },
          { op: '=', label: 'Pension a month', value: rs(e.pensionMonth) },
          { label: 'Paid to you at once', note: 'the value less the part that buys a pension', value: rs(e.lumpSum) },
        ] },
      ],
      years: growthYears(g.years, 'You put in', 'Growth'),
    };
  },
  title: (r) => `NPS Calculator: ${r.caseLine.split(' from ')[0]} builds ${r.headline.value} by ${EXIT_AGE}`,
  description: (r) => `NPS at ${r.caseLine.split(' from ')[0]} builds ${r.headline.value} by ${EXIT_AGE}: ${r.figures[0]!.value} paid at once and a pension of ${r.figures[2]!.value} a month under the 2026 exit rule.`,
  capsule: (r, v) => {
    const used = run(v).e.usedPct;
    return `The National Pension System invests a monthly contribution until ${EXIT_AGE}; part of the money must then buy a pension. ${rs(v.monthly!)} a month from age ${v.age}${v.rise ? `, raised ${pct(v.rise)} a year` : ''}, if the funds return ${pct(v.rate!)} a year, builds ${r.headline.value}. ` + (used === 0
      ? `At this size the rule asks for no pension and none is chosen, so the whole ${r.figures[0]!.value} is paid at once.`
      : used === 100
        ? `With all of it buying a pension, nothing is paid at once and the pension is ${r.figures[2]!.value} a month at the example rate.`
        : `With ${pct(used)} buying a pension, ${r.figures[0]!.value} is paid at once and the pension is ${r.figures[2]!.value} a month at the example rate.`);
  },
  quick(v) {
    return {
      caption: `NPS at ${EXIT_AGE} by monthly contribution, from age ${v.age} at ${pct(v.rate!)}${v.rise ? `, raised ${pct(v.rise)} a year` : ''}`,
      head: [v.rise ? 'A month at first' : 'A month', `Value at ${EXIT_AGE} (₹)`, 'Paid at once (₹)', 'Pension a month (₹)'],
      rows: [1000, 2000, 5000, 10000, 20000, 50000].map((monthly) => {
        const { g, e } = run(v, monthly);
        return { cells: [rs(monthly), rs(g.value).slice(1), rs(e.lumpSum).slice(1), rs(e.pensionMonth).slice(1)], set: { monthly } };
      }),
      note: `The share that buys a pension is ${pct(v.share!)}, or the rule's least where that is more; the pension pays ${pct(v.annuity!)} a year, an example rate. Tap an amount to set the monthly contribution to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'What happens to the money at 60?', body: [
      `For anyone who is not a government employee, at least ${pct(OTHER.minAnnuityPct)} of the money must be used to buy a pension, and up to ${pct(100 - OTHER.minAnnuityPct)} can be taken at once or in instalments. This has been the rule since 16 December 2025; before that the least was ${pct(OTHER.beforePct)}. A government employee still has to use at least ${pct(GOVT.minAnnuityPct)} for the pension.`,
      `Small amounts are treated differently. Up to ${short(OTHER.wholeLumpSumUpTo)}, all of it can be taken with no pension bought. Between ${short(OTHER.wholeLumpSumUpTo)} and ${short(OTHER.middleBandUpTo)} there is a further choice: take up to ${short(OTHER.middleBandLumpSum)} at once and draw the rest in instalments over at least six years, with no pension bought. The pension bought with the money is called an annuity.`,
    ] },
    { h: 'The two figures nobody sets', body: [
      'No rule fixes what the investments earn. The money sits in funds that hold shares and bonds, and their value moves every day. The return in the box is a steady stand-in for something that will not be steady; a lower figure shows a cautious case.',
      'No rule fixes the pension either. An insurance company quotes how much a year it will pay for each ₹100 handed over, and the quote depends on the buyer\'s age, the kind of pension chosen and interest rates on that day. The 6% on this page is only an example. A pension that also returns the purchase money to the family pays less each month than one that does not.',
    ] },
    { h: 'Leaving early, or staying longer', body: [
      `The exit described here is open at ${EXIT_AGE}, or after ${yrs(N.exit.afterYears)} in the scheme. Someone who leaves before that on their own has to put at least ${pct(N.earlyExit.minAnnuityPct)} into the pension, unless the whole amount is ${short(N.earlyExit.wholeLumpSumUpTo)} or less. The money can also stay invested past ${EXIT_AGE}, up to age ${N.exit.stayUntilAge}.`,
      'A <a href="/sip-calculator/">SIP</a> in a mutual fund grows by the same arithmetic but can be sold at any time and has no pension rule. For a salaried member, the <a href="/epf-calculator/">EPF calculator</a> works the provident fund, which pays a declared rate and no pension from the balance.',
    ] },
  ],
  conventions: [
    `Contributions are made at the start of each month until age ${EXIT_AGE}. The yearly return is applied as one twelfth each month, the same way as the SIP calculator.`,
    'A rise in the contribution, if any, takes effect after every 12 months.',
    `The share that buys a pension is the one typed or the rule's minimum, whichever is higher. Up to ${short(OTHER.wholeLumpSumUpTo)} there is no minimum.`,
    'The monthly pension is the amount used × the yearly pension rate ÷ 12. That rate is an example typed by the reader, not a quoted or notified rate.',
    'Fund charges, and tax on the amount paid at once or on the pension, are left out.',
  ],
  sources: [
    { label: 'PFRDA (Exits and Withdrawals under the National Pension System) Regulations, 2015, as amended to 20 July 2026', href: N.source.url, date: N.source.readOn },
    { label: 'PFRDA: list of regulations', href: N.source.listedAt, date: N.source.readOn },
  ],
  related: ['epf-calculator', 'sip-calculator', 'swp-calculator', 'ppf-calculator'],
  card: (r) => `${r.caseLine.split(' from ')[0]}: ${r.headline.value} by ${EXIT_AGE}`,
};
export default spec;
