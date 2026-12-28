import type { Spec } from '../kit/types';
import { closureCut } from '../../engine/schemes';
import { MIS, monthlyIncome } from '../../engine/schemes/monthly-income';
import { pct, rs, short, span } from '../kit/format';
import { choice, payoutYears, percent, rupees } from '../kit/parts';
import { noAnswer, notified, postOfficeSources } from '../kit/scheme';

const S = MIS, TERM = span(S.termMonths), C = S.earlyClosure;

const spec: Spec = {
  slug: 'post-office-monthly-income-scheme-calculator',
  group: 'save',
  name: 'Post office MIS',
  h1: 'POMIS calculator: Post Office Monthly Income Scheme',
  lede: 'Monthly interest from a Post Office MIS deposit.',
  fields: [
    rupees('amount', 'Deposit', S.maxSingle, S.min, 100000000, S.multipleOf * 10, [100000, 450000, 900000, 1500000], { slide: [50000, S.maxJoint] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
    choice('joint', 'Account type', 1, [{ value: 1, label: 'Single' }, { value: 2, label: 'Joint (2 or 3 adults)' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`;
    const joint = v.joint === 2, limit = joint ? S.maxJoint : S.maxSingle;
    if (v.amount! > limit) return noAnswer(caseLine, joint
      ? `The limit for a joint account is ${short(S.maxJoint)}. Enter ${short(S.maxJoint)} or less.`
      : `The limit for a single account is ${short(S.maxSingle)}. Enter ${short(S.maxSingle)} or less, or choose a joint account under More options (up to ${short(S.maxJoint)}).`);
    const p = monthlyIncome(v.amount!, v.rate!);
    return {
      caseLine,
      headline: { label: 'Monthly interest', value: rs(p.eachPayout) },
      figures: [
        { label: 'Yearly interest', value: rs(p.years[0]!.paidOut), tone: 'good' },
        { label: `Interest over ${TERM}`, value: short(p.paidOut) },
        { label: 'Principal returned', value: short(p.maturity) },
      ],
      facts: { title: 'POMIS at a glance', rows: [['Maximum, single', short(S.maxSingle)], ['Maximum, joint', short(S.maxJoint)], ['Tenure', TERM], ['Tax', 'Interest taxed at your slab rate']] },
      years: payoutYears(p.years),
      split: [{ label: 'Principal returned', value: p.maturity, shown: short(p.maturity) }, { label: `Interest over ${TERM}`, value: p.paidOut, shown: short(p.paidOut) }],
      insight: `Closing early (after 1 year) costs ${rs(closureCut(v.amount!, C.cutPctBeforeYears3))} before 3 years and ${rs(closureCut(v.amount!, C.cutPctAfter))} after that.`,
      working: [
        { title: 'Monthly interest', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Monthly rate', note: `${pct(v.rate!)} a year ÷ 12`, value: pct(v.rate! / 12, 4) },
          { op: '=', label: 'Monthly interest', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `Full ${TERM}`, lines: [
          { label: 'Monthly interest', value: rs(p.eachPayout) },
          { op: '×', label: 'Months', value: String(S.termMonths) },
          { op: '=', label: `Interest over ${TERM}`, value: rs(p.paidOut) },
          { op: '+', label: 'Principal returned at maturity', value: rs(p.maturity) },
          { op: '=', label: 'Total received', value: rs(p.paidOut + p.maturity) },
        ] },
      ],
    };
  },
  title: () => 'POMIS Calculator (Post Office Monthly Income Scheme) 2026',
  description: (r) => `POMIS at ${pct(S.ratePct)}: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a month for 5 years. Limits of ${short(S.maxSingle)} single and ${short(S.maxJoint)} joint, tax and early closure.`,
  capsule: (r, v) => `The Post Office Monthly Income Scheme (POMIS) pays fixed interest every month for ${TERM} and returns your deposit at maturity. ${short(v.amount!)} at ${pct(v.rate!)} pays ${r.headline.value} a month, or ${r.figures[0]!.value} a year. The limit is ${short(S.maxSingle)} for a single account and ${short(S.maxJoint)} for a joint account.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `POMIS interest by deposit at ${pct(v.rate!)}`,
      head: ['Deposit', 'Monthly interest (₹)', 'Yearly interest (₹)', `Over ${TERM} (₹)`],
      // A deposit above one person's limit can only be a joint account, so that row sets the account as well.
      rows: [...new Set([100000, 200000, 450000, 500000, S.maxSingle, S.maxJoint])].filter((amount) => amount <= S.maxJoint).map((amount) => {
        const p = monthlyIncome(amount, v.rate!);
        return { cells: [short(amount), rs(p.eachPayout).slice(1), rs(p.years[0]!.paidOut).slice(1), rs(p.paidOut).slice(1)], set: { amount, ...(amount > S.maxSingle ? { joint: 2 } : {}) } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.eachPayout)} a month for ${rs(S.worked.deposit)}. `}Tap a row to load it. ${short(S.maxJoint)} needs a joint account.`,
    };
  },
  conventions: [
    'Monthly interest is the deposit × yearly rate ÷ 12, rounded to the nearest rupee, for 60 months.',
    'The rate at opening applies for all 5 years.',
    'Interest that is not withdrawn does not earn further interest.',
    'Tax on the interest is not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings (Monthly Income Account) Scheme, 2019 (interest in paragraph 5, early closure in paragraph 6) and the 2023 amendment raising the limits (SB Order 07/2023)'),
  related: ['scss-calculator', 'post-office-fd-calculator', 'fd-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value} a month`,
};
export default spec;
