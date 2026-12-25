import type { Spec } from '../kit/types';
import { closureCut } from '../../engine/schemes';
import { MIS, monthlyIncome } from '../../engine/schemes/monthly-income';
import { pct, rs, short, span } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';
import { noAnswer, notified, postOfficeSources } from '../kit/scheme';

const S = MIS, TERM = span(S.termMonths), C = S.earlyClosure;

const spec: Spec = {
  slug: 'post-office-monthly-income-scheme-calculator',
  group: 'save',
  name: 'Post office MIS',
  h1: 'Post office Monthly Income Scheme calculator',
  lede: 'What a post office MIS deposit pays every month.',
  fields: [
    rupees('amount', 'Deposit', S.maxSingle, S.min, 100000000, S.multipleOf * 10, [100000, 450000, 900000, 1500000], { slide: [50000, S.maxJoint] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
    choice('joint', 'Account held by', 1, [{ value: 1, label: 'One person' }, { value: 2, label: 'Two or three people jointly' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`;
    const joint = v.joint === 2, limit = joint ? S.maxJoint : S.maxSingle;
    if (v.amount! > limit) return noAnswer(caseLine, joint
      ? `A joint Monthly Income Scheme account takes at most ${short(S.maxJoint)}. Type ${short(S.maxJoint)} or less.`
      : `One person's Monthly Income Scheme account takes at most ${short(S.maxSingle)}. Type ${short(S.maxSingle)} or less, or choose a joint account under More options (up to ${short(S.maxJoint)}).`);
    const p = monthlyIncome(v.amount!, v.rate!);
    return {
      caseLine,
      headline: { label: 'Paid to you every month', brief: 'Every month', value: rs(p.eachPayout) },
      figures: [
        { label: 'In a year', value: rs(p.years[0]!.paidOut), tone: 'good' },
        { label: `Over ${TERM}`, value: short(p.paidOut) },
        { label: 'Deposit returned', value: short(p.maturity) },
      ],
      split: [{ label: 'Deposit', value: p.maturity, shown: short(p.maturity) }, { label: `Interest over ${TERM}`, value: p.paidOut, shown: short(p.paidOut) }],
      insight: `The deposit can come out after one year, at a cost: ${rs(closureCut(v.amount!, C.cutPctBeforeYears3))} (${pct(C.cutPctBeforeYears3)}) before three years, ${rs(closureCut(v.amount!, C.cutPctAfter))} (${pct(C.cutPctAfter)}) after.`,
      working: [
        { title: 'One month', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Interest for one month', note: `${pct(v.rate!)} a year ÷ 12`, value: pct(v.rate! / 12, 4) },
          { op: '=', label: 'Paid to you every month', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `All ${TERM}`, lines: [
          { label: 'Paid every month', value: rs(p.eachPayout) },
          { op: '×', label: 'Months', value: String(S.termMonths) },
          { op: '=', label: `Interest paid over ${TERM}`, value: rs(p.paidOut) },
          { op: '+', label: 'Deposit back at the end', value: rs(p.maturity) },
          { op: '=', label: 'All you receive', value: rs(p.paidOut + p.maturity) },
        ] },
      ],
    };
  },
  title: (r) => `Post Office MIS Calculator: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a month`,
  description: (r) => `Post office Monthly Income Scheme on ${r.caseLine}: ${r.headline.value} every month, ${r.figures[0]!.value} a year. Single and joint limits, early-closure cost.`,
  capsule: (r, v) => `The post office Monthly Income Scheme takes one deposit and pays its interest out every month for ${TERM}. ${short(v.amount!)} at ${pct(v.rate!)} pays ${r.headline.value} a month, ${r.figures[0]!.value} in a year, and the deposit comes back at the end. One person can put in up to ${short(S.maxSingle)}; a joint account takes up to ${short(S.maxJoint)}.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `Monthly Income Scheme payout by deposit, at ${pct(v.rate!)}`,
      head: ['Deposit', 'Every month (₹)', 'In a year (₹)', `Over ${TERM} (₹)`],
      // A deposit above one person's limit can only be a joint account, so that row sets the account as well.
      rows: [...new Set([100000, 200000, 450000, 500000, S.maxSingle, S.maxJoint])].filter((amount) => amount <= S.maxJoint).map((amount) => {
        const p = monthlyIncome(amount, v.rate!);
        return { cells: [short(amount), rs(p.eachPayout).slice(1), rs(p.years[0]!.paidOut).slice(1), rs(p.paidOut).slice(1)], set: { amount, ...(amount > S.maxSingle ? { joint: 2 } : {}) } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.eachPayout)} a month for ${rs(S.worked.deposit)}. `}Tap a row to set the deposit to it. The rate stays as you set it. The ${short(S.maxJoint)} row is a joint account, and a tap on it sets that as well.`,
    };
  },
  sections: [
    { h: 'A fixed sum every month for five years', body: [
      'The interest is paid at the end of each month counted from the day of the deposit, and the same amount arrives every month until the five years are over. It can be sent straight to a post office savings account or a bank account. Interest that is not collected earns nothing while it waits, so the scheme never pays more than the rate times the deposit in a year. The account cannot be kept going after five years; a new one has to be opened at the rate of that day.',
    ] },
    { h: 'One person or a joint account', body: [
      `There is one deposit per account, in steps of ${rs(S.multipleOf)}. A person alone can hold up to ${short(S.maxSingle)} across all single accounts, and a joint account of up to three adults can hold ${short(S.maxJoint)}. Choose the joint account under More options to work a deposit above ${short(S.maxSingle)}. A guardian can open an account for a child, and a child of ten or more can hold one.`,
    ] },
    { h: 'Taking the deposit out early', body: [
      `Nothing can be withdrawn in the first year. After that the account can be closed, with ${pct(C.cutPctBeforeYears3)} of the deposit deducted before three years and ${pct(C.cutPctAfter)} after. The monthly interest already paid is kept.`,
      'A person of 60 or more can compare the <a href="/scss-calculator/">SCSS calculator</a>, which pays every quarter. For interest paid once a year over one to five years, see the <a href="/post-office-fd-calculator/">post office FD calculator</a>.',
    ] },
  ],
  conventions: [
    'Each month pays the deposit × the yearly rate ÷ 12, rounded to the nearest rupee, for 60 months.',
    'The rate in the box holds for the five years.',
    `The limit used is ${short(S.maxSingle)} for one person and ${short(S.maxJoint)} for a joint account.`,
    'Tax on the interest is left out.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings (Monthly Income Account) Scheme, 2019 (interest in paragraph 5, early closure in paragraph 6) and the 2023 amendment raising the limits (SB Order 07/2023)'),
  related: ['scss-calculator', 'post-office-fd-calculator', 'fd-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value} a month`,
};
export default spec;
