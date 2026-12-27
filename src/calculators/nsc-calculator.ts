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
  lede: 'Maturity value of a 5-year National Savings Certificate.',
  fields: [
    rupees('amount', 'Investment amount', 100000, S.min, 1000000000, 1000, [10000, 50000, 100000, 500000]),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: `${notified(S.ratePct)} Your rate is locked in for 5 years.` }),
  ],
  compute(v) {
    const p = nsc(v.amount!, v.rate!);
    const last = p.years[p.years.length - 1]!, first = p.years[0]!;
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`,
      headline: { label: `Maturity value after ${TERM}`, brief: 'Maturity value', value: rs(p.maturity) },
      figures: [
        { label: 'Interest earned', value: rs(p.interest), tone: 'good' },
        { label: 'Interest in year 1', value: rs(first.growth) },
        { label: `Interest in year ${last.year}`, value: rs(last.growth) },
      ],
      facts: { title: 'NSC at a glance', rows: [['Lock-in', TERM], ['Minimum', `${rs(S.min)}, no upper limit`], ['Interest', 'Compounded yearly, paid at maturity'], ['Tax', 'Interest taxed at your slab rate']] },
      split: [{ label: 'Investment', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: `Interest compounds annually and is paid at maturity. It rises from ${rs(first.growth)} in year 1 to ${rs(last.growth)} in year ${last.year}.`,
      working: [
        { title: 'Interest compounded yearly', lines: [
          { label: 'Investment', value: rs(p.deposited) },
          ...p.years.map((y) => ({ op: '+' as const, label: `Interest in year ${y.year}`, note: `${pct(v.rate!)} on ${rs(y.value - y.growth)}`, value: rs(y.growth) })),
          { op: '=', label: `Maturity value after ${TERM}`, value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'Investment', 'Interest'),
    };
  },
  title: () => `NSC Calculator 2026: 5-Year Maturity at ${pct(S.ratePct)} Interest`,
  description: (r) => `NSC at ${pct(S.ratePct)}: ${r.caseLine.split(' at ')[0]} grows to ${r.headline.value} in 5 years, with ${r.figures[0]!.value} of interest. Section 80C benefit and tax on NSC interest explained.`,
  capsule: (r, v) => `The National Savings Certificate (NSC) is a ${TERM} post office investment with a rate fixed at purchase. ${short(v.amount!)} at ${pct(v.rate!)} grows to ${r.headline.value} at maturity, including ${r.figures[0]!.value} of interest. Interest compounds annually and is paid at maturity. The investment qualifies for the section 80C deduction only in the old tax regime.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `NSC maturity value by deposit, at ${pct(v.rate!)}`,
      head: ['Investment', 'Interest earned (₹)', 'Maturity value (₹)'],
      rows: [1000, 10000, 50000, 100000, 150000, 500000, 1000000].map((amount) => {
        const p = nsc(amount, v.rate!);
        return { cells: [rs(amount), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { amount } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.maturity)} for ${rs(S.worked.deposit)}. `}Tap a row to load it.`,
    };
  },
  conventions: [
    'Interest compounds annually and is paid at maturity.',
    'The maturity value is rounded to the nearest rupee.',
    'The rate at purchase applies for all 5 years.',
    'Tax on the interest is not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings Certificates (VIII Issue) Scheme, 2019 (maturity in paragraph 5, early closure in paragraph 7)'),
  related: ['kisan-vikas-patra-calculator', 'post-office-fd-calculator', 'ppf-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value}`,
};
export default spec;
