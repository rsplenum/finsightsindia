import type { Spec } from '../kit/types';
import { doublingRate, monthsToDouble } from '../../engine/schemes';
import { KVP, kisanVikasPatra } from '../../engine/schemes/kvp';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, percent, rupees } from '../kit/parts';
import { notified, postOfficeSources } from '../kit/scheme';

const S = KVP;
const isNotified = (rate: number) => Math.abs(rate - S.ratePct) < 1e-9;
/** The notified months at the notified rate; for any other rate, the months worked from it. */
const monthsFor = (rate: number) => (isNotified(rate) ? S.termMonths : monthsToDouble(rate));

const spec: Spec = {
  slug: 'kisan-vikas-patra-calculator',
  group: 'save',
  name: 'Kisan Vikas Patra',
  h1: 'Kisan Vikas Patra (KVP) calculator',
  lede: 'When your KVP investment doubles and its value each year.',
  fields: [
    rupees('amount', 'Investment amount', 50000, S.min, 1000000000, 1000, [10000, 50000, 100000, 500000]),
    percent('rate', 'Interest rate a year', S.ratePct, 3, 15, 0.1, undefined, { hint: `${notified(S.ratePct)} Doubles in ${span(S.termMonths)}.` }),
  ],
  compute(v) {
    const months = monthsFor(v.rate!), k = kisanVikasPatra(v.amount!, v.rate!, months);
    const own = !isNotified(v.rate!);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year`,
      headline: { label: `Maturity value after ${span(months)}`, brief: 'Maturity value', value: rs(k.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(k.interest), tone: 'good' },
        { label: 'Doubles in', value: `${months} months` },
        { label: 'Effective yearly rate', value: pct(doublingRate(months)) },
      ],
      facts: { title: 'KVP at a glance', rows: [['Doubles in', span(months)], ['Minimum', `${rs(S.min)}, no upper limit`], ['Early closure', 'After 2 years 6 months'], ['Tax', 'Interest taxed at your slab rate']] },
      split: [{ label: 'Investment', value: k.deposited, shown: short(k.deposited) }, { label: 'Interest', value: k.interest, shown: short(k.interest) }],
      insight: own
        ? `At ${pct(v.rate!)} the doubling period is calculated from the rate. The period notified by the Government can differ by a month.`
        : `Your doubling period of ${span(months)} is fixed at purchase. Later rate changes apply only to new certificates.`,
      working: [
        { title: 'Doubling period', lines: [
          { label: 'Growth of ₹1 in one year', note: `${pct(v.rate!)}, compounded yearly`, value: (1 + v.rate! / 100).toFixed(3) },
          { op: '=', label: `Growth of ₹1 in ${months} months`, note: `${(months / 12).toFixed(2)} years`, value: Math.pow(1 + v.rate! / 100, months / 12).toFixed(4) },
          { op: '=', label: 'Multiple paid at maturity', value: '2' },
        ] },
        { title: 'Maturity value', lines: [
          { label: 'Investment', value: rs(k.deposited) },
          { op: '×', label: 'Doubles at maturity', note: `after ${span(months)}`, value: '2' },
          { op: '=', label: `Maturity value after ${span(months)}`, value: rs(k.maturity) },
        ] },
      ],
      years: growthYears(k.years, 'Investment', 'Interest'),
    };
  },
  title: () => 'Kisan Vikas Patra (KVP) Calculator 2026: Doubling & Maturity',
  description: (r) => `KVP calculator at the official ${pct(S.ratePct)}: ${r.caseLine.split(' at ')[0]} doubles to ${r.headline.value} in ${r.figures[1]!.value}. Maturity values from ₹50,000 to ₹25 lakh, early closure and tax.`,
  capsule: (r, v) => `Kisan Vikas Patra (KVP) is a post office certificate that doubles your investment over a fixed period. At ${pct(v.rate!)} a year it takes ${span(monthsFor(v.rate!))}, so ${short(v.amount!)} becomes ${r.headline.value}. Interest compounds annually and is paid at maturity. The doubling period is fixed at purchase, even if the rate changes later.`,
  quick(v) {
    const months = monthsFor(v.rate!);
    return {
      caption: `KVP maturity value at ${pct(v.rate!)}, doubling in ${span(months)}`,
      head: ['Investment', 'Interest earned (₹)', `Value after ${months} months (₹)`],
      rows: [50000, 100000, 250000, 500000, 1000000, 2500000].map((amount) => {
        const k = kisanVikasPatra(amount, v.rate!, months);
        return { cells: [short(amount), rs(k.interest).slice(1), rs(k.maturity).slice(1)], set: { amount } };
      }),
      note: `${isNotified(v.rate!) ? notified(S.ratePct) : `At ${pct(v.rate!)} the doubling period is calculated from the rate.`} Tap a row to load it.`,
    };
  },
  conventions: [
    `At the notified rate, the notified period applies: ${S.termMonths} months at ${pct(S.ratePct)}.`,
    'At any other rate, the period is calculated from yearly compounding, to the nearest month.',
    'The maturity value is exactly twice the investment. The value each year uses yearly compounding.',
    'Tax on the interest is not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: Kisan Vikas Patra Scheme, 2019 (deposits in paragraph 4, doubling in paragraph 5, early closure in paragraph 6)'),
  related: ['nsc-calculator', 'post-office-fd-calculator', 'cagr-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine}: doubles in ${r.figures[1]!.value}`,
};
export default spec;
