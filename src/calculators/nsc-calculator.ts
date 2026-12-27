import type { Spec } from '../kit/types';
import { NSC, nsc } from '../../engine/schemes/nsc';
import { pct, rs, short, span } from '../kit/format';
import { growthYears, percent, rupees } from '../kit/parts';
import { notified, postOfficeSources } from '../kit/scheme';

const S = NSC, TERM = span(S.termMonths);

const spec: Spec = {
  slug: 'nsc-calculator',
  group: 'save',
  rank: 3,
  name: 'NSC',
  h1: 'NSC calculator (National Savings Certificate)',
  lede: 'What a National Savings Certificate pays after five years.',
  fields: [
    rupees('amount', 'Deposit', 100000, S.min, 1000000000, 1000, [10000, 50000, 100000, 150000, 500000]),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: `${notified(S.ratePct)} A certificate keeps the rate of the day it was bought.` }),
  ],
  compute(v) {
    const p = nsc(v.amount!, v.rate!);
    const last = p.years[p.years.length - 1]!, first = p.years[0]!;
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`,
      headline: { label: `You get after ${TERM}`, brief: `After ${TERM}`, value: rs(p.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(p.interest), tone: 'good' },
        { label: 'Interest in year 1', value: rs(first.growth) },
        { label: `Interest in year ${last.year}`, value: rs(last.growth) },
      ],
      split: [{ label: 'Deposit', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: `Nothing is paid until the end. Each year's interest is added to the certificate, so the last year adds ${rs(last.growth)} against ${rs(first.growth)} in the first.`,
      working: [
        { title: 'Year by year, interest added to the certificate', lines: [
          { label: 'Deposit', value: rs(p.deposited) },
          ...p.years.map((y) => ({ op: '+' as const, label: `Interest in year ${y.year}`, note: `${pct(v.rate!)} on ${rs(y.value - y.growth)}`, value: rs(y.growth) })),
          { op: '=', label: `You get after ${TERM}`, value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'Deposit', 'Interest'),
    };
  },
  title: () => `NSC Calculator 2026: 5-Year Maturity at ${pct(S.ratePct)} Interest`,
  description: (r) => `NSC calculator at ${pct(S.ratePct)}: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} after 5 years, ${r.figures[0]!.value} of it interest. The section 80C deduction compared in the old and new tax regimes.`,
  capsule: (r, v) => `A National Savings Certificate is one deposit at a post office, locked for ${TERM}. ${short(v.amount!)} at ${pct(v.rate!)} pays ${r.headline.value} at the end: ${r.figures[0]!.value} of interest. The interest is added to the certificate once a year and paid only at maturity, and the rate on the day of buying holds for the whole term.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `NSC maturity value by deposit, at ${pct(v.rate!)}`,
      head: ['Deposit', 'Interest earned (₹)', `You get after ${TERM} (₹)`],
      rows: [1000, 10000, 50000, 100000, 150000, 500000, 1000000].map((amount) => {
        const p = nsc(amount, v.rate!);
        return { cells: [rs(amount), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { amount } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.maturity)} for ${rs(S.worked.deposit)}. `}Tap a row to set the deposit to it. The rate stays as you set it.`,
    };
  },
  sections: [
    { h: 'The interest of each year', body: [
      'No money comes out of a certificate before the end. At the close of each year the interest for that year is added to the certificate, and the next year\'s interest is worked on the larger amount. The table above lists the five amounts. The post office gives a certificate of these yearly amounts on request, for the holder\'s tax records. This yearly adding is called accrual.',
    ] },
    { h: 'The rate is fixed on the day of buying', body: [
      'The Government sets the NSC rate afresh every quarter, but a certificate already bought keeps its own rate to the end. A certificate bought in an earlier quarter may carry a different rate from the one in the box: type that rate to work an older certificate.',
      `Deposits start at ${rs(S.min)} and go up in steps of ${rs(S.multipleOf)}, with no upper limit and any number of certificates.`,
    ] },
    { h: 'Can the money be taken out early?', body: [
      'A certificate cannot be cashed before five years except when the holder dies, when a court orders it, or when it has been pledged and the pledge is called in. In those cases a closure in the first year returns the deposit alone, and one before three years pays only the lower rate of a post office savings account. A certificate can be pledged to a bank as security for a loan.',
      'For a deposit that pays its interest out every year, see the <a href="/post-office-fd-calculator/">post office FD calculator</a>. For one that doubles the money over a longer term, see the <a href="/kisan-vikas-patra-calculator/">Kisan Vikas Patra calculator</a>.',
    ] },
  ],
  conventions: [
    'Interest is added to the certificate once a year and paid with the deposit after five years.',
    'The maturity value is rounded to the nearest rupee, fifty paise or more counting as a rupee. The yearly amounts are each rounded for display.',
    'The rate in the box holds for all five years.',
    'Tax on the interest is not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings Certificates (VIII Issue) Scheme, 2019 (maturity in paragraph 5, early closure in paragraph 7)'),
  related: ['kisan-vikas-patra-calculator', 'post-office-fd-calculator', 'ppf-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value}`,
};
export default spec;
