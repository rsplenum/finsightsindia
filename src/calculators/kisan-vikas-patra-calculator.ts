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
  lede: 'When a KVP deposit doubles, and what it is worth on the way.',
  fields: [
    rupees('amount', 'Deposit', 50000, S.min, 1000000000, 1000, [10000, 50000, 100000, 500000]),
    percent('rate', 'Interest rate a year', S.ratePct, 3, 15, 0.1, undefined, { hint: `${notified(S.ratePct)} At that rate the deposit doubles in ${span(S.termMonths)}.` }),
  ],
  compute(v) {
    const months = monthsFor(v.rate!), k = kisanVikasPatra(v.amount!, v.rate!, months);
    const own = !isNotified(v.rate!);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year`,
      headline: { label: `You get after ${span(months)}`, brief: 'At maturity', value: rs(k.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(k.interest), tone: 'good' },
        { label: 'Doubles in', value: `${months} months` },
        { label: 'Works out to, a year', value: pct(doublingRate(months)) },
      ],
      split: [{ label: 'Deposit', value: k.deposited, shown: short(k.deposited) }, { label: 'Interest', value: k.interest, shown: short(k.interest) }],
      insight: own
        ? `At ${pct(v.rate!)} the months are worked from the rate. The Government notifies the exact months with each rate, and its figure can differ from this one by a month.`
        : `A certificate keeps its ${span(months)} even if the rate is changed later. A lower rate in a later quarter lengthens the wait only for certificates bought then.`,
      working: [
        { title: 'How the rate gives the months', lines: [
          { label: 'What ₹1 becomes in one year', note: `${pct(v.rate!)}, added once a year`, value: (1 + v.rate! / 100).toFixed(3) },
          { op: '=', label: `What ₹1 becomes in ${months} months`, note: `that growth repeated for ${(months / 12).toFixed(2)} years`, value: Math.pow(1 + v.rate! / 100, months / 12).toFixed(4) },
          { op: '=', label: 'Which the rule settles at', value: '2' },
        ] },
        { title: 'The rule', lines: [
          { label: 'Deposit', value: rs(k.deposited) },
          { op: '×', label: 'Doubles at maturity', note: `after ${span(months)}`, value: '2' },
          { op: '=', label: `You get after ${span(months)}`, value: rs(k.maturity) },
        ] },
      ],
      years: growthYears(k.years, 'Deposit', 'Interest'),
    };
  },
  title: () => 'Kisan Vikas Patra (KVP) Calculator 2026 — Doubling & Maturity',
  description: (r) => `KVP calculator at the official ${pct(S.ratePct)}: ${r.caseLine.split(' at ')[0]} doubles to ${r.headline.value} in ${r.figures[1]!.value}. Deposits from ₹50,000 to ₹25 lakh, early closure and the proof.`,
  capsule: (r, v) => `Kisan Vikas Patra is a post office certificate with one promise: the deposit doubles. At ${pct(v.rate!)} a year that takes ${span(monthsFor(v.rate!))}, so ${short(v.amount!)} becomes ${r.headline.value}. Nothing is paid before then. The number of months is fixed on the day of buying and does not change if the rate is revised later.`,
  quick(v) {
    const months = monthsFor(v.rate!);
    return {
      caption: `Kisan Vikas Patra by deposit, at ${pct(v.rate!)}, doubling in ${span(months)}`,
      head: ['Deposit', 'Interest earned (₹)', `You get after ${months} months (₹)`],
      rows: [50000, 100000, 250000, 500000, 1000000, 2500000].map((amount) => {
        const k = kisanVikasPatra(amount, v.rate!, months);
        return { cells: [short(amount), rs(k.interest).slice(1), rs(k.maturity).slice(1)], set: { amount } };
      }),
      note: `${isNotified(v.rate!) ? notified(S.ratePct) : `At ${pct(v.rate!)} the months are worked from the rate.`} Tap a row to set the deposit to it. The rate stays as you set it.`,
    };
  },
  sections: [
    { h: 'A promise to double, not a rate to compound', body: [
      'Most deposits state a rate and leave the final amount to be worked out. This certificate does the reverse: it states the final amount, twice the deposit, and the Government sets how many months that takes. The months are chosen so that the rate, added once a year, comes to double. The link between the two is rough by a few rupees in ten thousand, which is why the rule and not the rate decides what is paid.',
      'When the rate is cut, new certificates take longer to double; when it is raised, they take less. A certificate already bought is not touched. The time to double is its maturity period.',
    ] },
    { h: 'The value on the way is not what early closure pays', body: [
      'The year-by-year table shows the deposit growing at the rate. That is the value building up, not an amount that can be collected. A certificate can be closed early only after two years and six months, and then at a set amount from the scheme\'s own table. Before that it can be closed only if the holder dies, a court orders it, or a pledge is called in.',
      'A certificate can be passed to another person in a few set cases and can be pledged as security for a loan.',
    ] },
    { h: 'How much can go in, and who can buy one?', body: [
      `The least is ${rs(S.min)}, in steps of ${rs(S.multipleOf)}, with no upper limit and any number of certificates. An adult can buy one alone, up to three adults can hold one jointly, a guardian can buy one for a child, and a child of ten or more can hold one.`,
      'For a five-year certificate at its own rate, see the <a href="/nsc-calculator/">NSC calculator</a>. To find the rate behind any doubling, the <a href="/cagr-calculator/">CAGR calculator</a> works it from two amounts and a period.',
    ] },
  ],
  conventions: [
    `At the notified rate the notified months are used: ${S.termMonths} months at ${pct(S.ratePct)}.`,
    'At any other rate the months are those in which the rate, added once a year, doubles the deposit, to the nearest month. The Government\'s own notified figure can differ by a month.',
    'The amount at maturity is exactly twice the deposit. The year-by-year values use the rate, added once a year; the last row is settled to the doubled amount.',
    'Tax on the interest is left out.',
  ],
  sources: postOfficeSources(S, 'India Post: Kisan Vikas Patra Scheme, 2019 (deposits in paragraph 4, doubling in paragraph 5, early closure in paragraph 6)'),
  related: ['nsc-calculator', 'post-office-fd-calculator', 'cagr-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine}: doubles in ${r.figures[1]!.value}`,
};
export default spec;
