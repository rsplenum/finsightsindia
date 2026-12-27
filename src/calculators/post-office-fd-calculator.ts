import type { Spec } from '../kit/types';
import { fixedDeposit, simpleInterest } from '../../engine/everyday';
import { TD, timeDeposit, timeDepositRate } from '../../engine/schemes/time-deposit';
import { QUARTER } from '../../engine/schemes/quarter';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, payoutYears, percent, rupees } from '../kit/parts';
import { noAnswer, postOfficeSources } from '../kit/scheme';

const S = TD, LONG = S.terms[S.terms.length - 1]!;
/** The rate the sum uses: the reader's own, or the notified rate for the term when the box is left at 0. */
const rateFor = (years: number, own: number) => (own > 0 ? own : timeDepositRate(years) ?? LONG.ratePct);
/** "1, 2, 3 or 5", from the terms in the data file. */
const TERMS = (last: string) => `${S.terms.map((t) => t.years).slice(0, -1).join(', ')} ${last} ${LONG.years}`;
/** A rate for a table column headed "(%)": one decimal place as the Government notifies it, two for a typed rate that needs them. */
const bare = (rate: number) => (rate.toFixed(2).endsWith('0') ? rate.toFixed(1) : rate.toFixed(2));

const spec: Spec = {
  slug: 'post-office-fd-calculator',
  group: 'save',
  name: 'Post office FD',
  h1: 'Post office FD calculator',
  lede: 'Yearly interest and total return on a post office time deposit.',
  fields: [
    rupees('amount', 'Deposit', 100000, S.min, 1000000000, 1000, [50000, 100000, 500000]),
    choice('years', 'Tenure and rate', LONG.years, S.terms.map((t) => ({ value: t.years, label: `${yrs(t.years)}, ${pct(t.ratePct)}` })),
      { hint: `Notified rates for ${QUARTER}.` }),
    percent('own', 'Use a different rate', 0, 0, 15, 0.1, undefined, { more: true, hint: 'Leave at 0 for the notified rate. For an older deposit, enter the rate at opening.' }),
  ],
  compute(v) {
    if (timeDepositRate(v.years!) === undefined) return noAnswer(short(v.amount!), `A post office time deposit is available for ${S.terms.map((t) => t.years).join(", ")} years only. Choose one of these.`);
    const rate = rateFor(v.years!, v.own!);
    const p = timeDeposit(v.amount!, rate, v.years!);
    const rolled = fixedDeposit(v.amount!, rate, v.years! * 12, 4), oneYear = fixedDeposit(v.amount!, rate, 12, 4);
    const all = p.paidOut + p.maturity;
    return {
      caseLine: `${short(v.amount!)} at ${pct(rate)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Yearly interest', value: rs(p.eachPayout) },
      figures: [
        { label: `Interest over ${yrs(v.years!)}`, value: rs(p.paidOut), tone: 'good' },
        { label: 'Principal returned', value: short(p.maturity) },
        { label: 'Total received', value: rs(all) },
      ],
      facts: { title: 'Post office FD at a glance', rows: [['Minimum', `${rs(S.min)}, no upper limit`], ['Early closure', 'After 6 months, at a lower rate'], ['Section 80C', 'Only the 5-year deposit, old regime'], ['Tax', 'Interest taxed at your slab rate']] },
      years: v.years! > 1 ? payoutYears(p.years) : undefined,
      split: [{ label: 'Deposit', value: p.maturity, shown: short(p.maturity) }, { label: 'Interest', value: p.paidOut, shown: short(p.paidOut) }],
      insight: v.years! > 1
        ? `Interest is paid out every year, so it does not compound across years. A cumulative FD at the same rate would grow to ${rs(rolled.maturity)}.`
        : `Interest compounds quarterly within the year, so ${pct(rate)} pays ${rs(p.eachPayout)} instead of ${rs(simpleInterest(v.amount!, rate, 1).interest)}.`,
      working: [
        { title: 'Yearly interest', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Growth of ₹1 in a year', note: `${pct(rate / 4, 4)} a quarter (${pct(rate)} ÷ 4), compounded 4 times`, value: (1 + oneYear.effectivePct / 100).toFixed(5) },
          { op: '=', label: 'Value at year end', value: rs(v.amount! + p.eachPayout) },
          { op: '−', label: 'Deposit', value: rs(v.amount!) },
          { op: '=', label: 'Yearly interest', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `Full ${yrs(v.years!)}`, lines: [
          { label: 'Yearly interest', value: rs(p.eachPayout) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: `Interest over ${yrs(v.years!)}`, value: rs(p.paidOut) },
          { op: '+', label: 'Principal returned at maturity', value: rs(p.maturity) },
          { op: '=', label: 'Total received', value: rs(all) },
        ] },
      ],
    };
  },
  title: (r) => `Post Office FD Calculator: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a year`,
  description: (r) => `Post office time deposit of ${r.caseLine}: ${r.headline.value} interest a year, ${r.figures[2]!.value} in total. See rates, tax and early closure rules.`,
  capsule: (r, v) => `A post office time deposit, or post office FD, is available for ${TERMS('or')} years. Interest compounds quarterly and is paid once a year. ${short(v.amount!)} for ${yrs(v.years!)} at ${pct(rateFor(v.years!, v.own!))} pays ${r.headline.value} ${v.years! > 1 ? 'every year and returns the deposit at maturity' : 'at the end of the year, along with the deposit'}: ${r.figures[2]!.value} in total. The rate is fixed when you open the deposit.`,
  quick(v) {
    const amount = v.amount!, own = v.own! > 0;
    return {
      caption: `Post office FD interest on ${short(amount)} by tenure`,
      head: ['Tenure', 'Rate (%)', 'Yearly interest (₹)', 'Total interest (₹)', 'Total received (₹)'],
      rows: S.terms.map((t) => {
        // The same rate the answer uses: the reader's own if one is typed, else the rate notified for the row's term.
        const rate = rateFor(t.years, v.own!), p = timeDeposit(amount, rate, t.years);
        return { cells: [yrs(t.years), bare(rate), rs(p.eachPayout).slice(1), rs(p.paidOut).slice(1), rs(p.paidOut + p.maturity).slice(1)], set: { years: t.years } };
      }),
      note: `${own
        ? `Every row uses your rate, ${pct(v.own!)}. Set it to 0 under More options for the notified rates.`
        : `Notified rates for ${QUARTER}. India Post's own figure for ${LONG.years} years is ${rs(LONG.worked.eachPayout)} a year for ${rs(LONG.worked.deposit)}.`} Tap a row to load it.`,
    };
  },
  conventions: [
    'Interest compounds quarterly and is paid at the end of each year, rounded to the nearest rupee.',
    'Interest paid out is not reinvested.',
    `The rate is the one notified for ${QUARTER}, unless you enter a different rate.`,
    'Tax and TDS on the interest are not deducted.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings Time Deposit Scheme, 2019 (interest in paragraph 7, early closure in paragraph 8)'),
  related: ['fd-calculator', 'nsc-calculator', 'post-office-monthly-income-scheme-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a year`,
};
export default spec;
