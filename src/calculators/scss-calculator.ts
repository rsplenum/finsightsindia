import type { Spec } from '../kit/types';
import { closureCut } from '../../engine/schemes';
import { SCSS, scss } from '../../engine/schemes/scss';
import { pct, rs, short, span } from '../kit/format';
import { payoutYears, percent, rupees } from '../kit/parts';
import { noAnswer, notified, postOfficeSources } from '../kit/scheme';

const S = SCSS, TERM = span(S.termMonths), C = S.earlyClosure;

const spec: Spec = {
  slug: 'scss-calculator',
  group: 'save',
  rank: 7,
  name: 'SCSS',
  h1: 'SCSS calculator',
  lede: 'Quarterly interest from the Senior Citizens\' Savings Scheme.',
  fields: [
    rupees('amount', 'Deposit', 1500000, S.min, 100000000, S.multipleOf * 10, [500000, 1000000, 1500000, 3000000], { slide: [100000, S.max] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`;
    if (v.amount! > S.max) return noAnswer(caseLine, `The SCSS limit is ${short(S.max)} per person. Enter ${short(S.max)} or less.`);
    const p = scss(v.amount!, v.rate!);
    const year = p.years[0]!.paidOut;
    return {
      caseLine,
      headline: { label: 'Quarterly interest', value: rs(p.eachPayout) },
      figures: [
        { label: 'Yearly interest', value: rs(year), tone: 'good' },
        { label: `Interest over ${TERM}`, value: short(p.paidOut) },
        { label: 'Principal returned', value: short(p.maturity) },
      ],
      facts: { title: 'SCSS at a glance', rows: [['Eligible age', `${S.minAge} and above`], ['Maximum deposit', short(S.max)], ['Tenure', `${TERM}, extendable by ${S.extendBlockYears} years`], ['Tax', 'Interest taxed at your slab rate']] },
      years: payoutYears(p.years),
      split: [{ label: 'Principal returned', value: p.maturity, shown: short(p.maturity) }, { label: `Interest over ${TERM}`, value: p.paidOut, shown: short(p.paidOut) }],
      insight: `Closing early costs ${rs(closureCut(v.amount!, C.cutPctBeforeYears2))} in year 2 and ${rs(closureCut(v.amount!, C.cutPctAfter))} after that.`,
      working: [
        { title: 'Quarterly interest', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Quarterly rate', note: `${pct(v.rate!)} a year ÷ 4`, value: pct(v.rate! / 4, 4) },
          { op: '=', label: 'Quarterly interest', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `Full ${TERM}`, lines: [
          { label: 'Quarterly interest', value: rs(p.eachPayout) },
          { op: '×', label: 'Quarters', note: `${S.termMonths / 12} years × 4`, value: String(S.termMonths / 3) },
          { op: '=', label: `Interest over ${TERM}`, value: rs(p.paidOut) },
          { op: '+', label: 'Principal returned at maturity', value: rs(p.maturity) },
          { op: '=', label: 'Total received', value: rs(p.paidOut + p.maturity) },
        ] },
      ],
    };
  },
  title: (r) => `SCSS Calculator: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a quarter`,
  description: (r) => `SCSS on ${r.caseLine}: ${r.headline.value} every quarter, ${r.figures[0]!.value} a year, with the deposit returned at maturity. Limits and tax.`,
  capsule: (r, v) => `The Senior Citizens' Savings Scheme (SCSS) pays quarterly interest to investors aged ${S.minAge} or above, on deposits of up to ${short(S.max)}. ${short(v.amount!)} at ${pct(v.rate!)} pays ${r.headline.value} every quarter, or ${r.figures[0]!.value} a year, for ${TERM}. The deposit is returned at maturity. The rate is fixed when you open the account.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `SCSS interest by deposit at ${pct(v.rate!)}`,
      head: ['Deposit', 'Quarterly interest (₹)', 'Yearly interest (₹)', `Over ${TERM} (₹)`],
      rows: [...new Set([100000, 500000, 1000000, 1500000, 2000000, S.max])].filter((amount) => amount <= S.max).map((amount) => {
        const p = scss(amount, v.rate!);
        return { cells: [short(amount), rs(p.eachPayout).slice(1), rs(p.years[0]!.paidOut).slice(1), rs(p.paidOut).slice(1)], set: { amount } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.eachPayout)} a quarter for ${rs(S.worked.deposit)}. `}Tap a row to load it.`,
    };
  },
  conventions: [
    'Quarterly interest is the deposit × yearly rate ÷ 4, rounded to the nearest rupee.',
    'All 20 quarters are treated as full quarters. A shorter first quarter is not shown.',
    'The rate at opening applies for 5 years. An extension is not included.',
    'Tax and TDS on the interest are not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: Senior Citizens\' Savings Scheme, 2019 (interest in paragraph 5, early closure in paragraph 6, extension in paragraph 8)'),
  related: ['post-office-monthly-income-scheme-calculator', 'post-office-fd-calculator', 'fd-calculator', 'swp-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value} a quarter`,
};
export default spec;
