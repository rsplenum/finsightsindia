import type { Spec } from '../kit/types';
import { fixedDeposit, simpleInterest } from '../../engine/everyday';
import { TD, timeDeposit, timeDepositRate } from '../../engine/schemes/time-deposit';
import { QUARTER } from '../../engine/schemes/quarter';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';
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
  lede: 'What a post office time deposit pays each year, and in all.',
  fields: [
    rupees('amount', 'Deposit', 100000, S.min, 1000000000, 1000, [10000, 50000, 100000, 500000, 1000000]),
    choice('years', 'For how long', LONG.years, S.terms.map((t) => ({ value: t.years, label: `${yrs(t.years)} at ${pct(t.ratePct)}` })),
      { hint: `The rates notified for ${QUARTER}.` }),
    percent('own', 'A different rate', 0, 0, 15, 0.1, undefined, { more: true, hint: 'Leave at 0 to use the notified rate for the term. A deposit made earlier keeps the rate of its opening day: type that rate here.' }),
  ],
  compute(v) {
    if (timeDepositRate(v.years!) === undefined) return noAnswer(short(v.amount!), `A post office time deposit runs for ${S.terms.map((t) => t.years).join(", ")} years only. Choose one of those terms.`);
    const rate = rateFor(v.years!, v.own!);
    const p = timeDeposit(v.amount!, rate, v.years!);
    const rolled = fixedDeposit(v.amount!, rate, v.years! * 12, 4), oneYear = fixedDeposit(v.amount!, rate, 12, 4);
    const all = p.paidOut + p.maturity;
    return {
      caseLine: `${short(v.amount!)} at ${pct(rate)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Interest paid to you each year', brief: 'Interest each year', value: rs(p.eachPayout) },
      figures: [
        { label: `Interest over ${yrs(v.years!)}`, value: rs(p.paidOut), tone: 'good' },
        { label: 'Deposit returned', value: short(p.maturity) },
        { label: 'All you receive', value: rs(all) },
      ],
      split: [{ label: 'Deposit', value: p.maturity, shown: short(p.maturity) }, { label: 'Interest', value: p.paidOut, shown: short(p.paidOut) }],
      insight: v.years! > 1
        ? `Each year's interest is paid out and earns nothing after that. Left to compound for all ${yrs(v.years!)}, the same deposit would reach ${rs(rolled.maturity)}; a post office time deposit gives ${rs(all)}.`
        : `Interest is added every quarter within the year, so ${pct(rate)} pays ${rs(p.eachPayout)} and not ${rs(simpleInterest(v.amount!, rate, 1).interest)}.`,
      working: [
        { title: 'One year', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'What ₹1 becomes in a year', note: `${pct(rate / 4, 4)} added each quarter (${pct(rate)} ÷ 4), four times over`, value: (1 + oneYear.effectivePct / 100).toFixed(5) },
          { op: '=', label: 'Value at the end of the year', value: rs(v.amount! + p.eachPayout) },
          { op: '−', label: 'The deposit itself', value: rs(v.amount!) },
          { op: '=', label: 'Interest paid to you each year', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `All ${yrs(v.years!)}`, lines: [
          { label: 'Interest paid each year', value: rs(p.eachPayout) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: `Interest over ${yrs(v.years!)}`, value: rs(p.paidOut) },
          { op: '+', label: 'Deposit back at the end', value: rs(p.maturity) },
          { op: '=', label: 'All you receive', value: rs(all) },
        ] },
      ],
    };
  },
  title: (r) => `Post Office FD Calculator: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a year`,
  description: (r) => `Post office time deposit of ${r.caseLine}: ${r.headline.value} of interest each year, ${r.figures[2]!.value} in all. Rates for ${TERMS('and')} years.`,
  capsule: (r, v) => `A post office time deposit, often called a post office FD, runs for ${TERMS('or')} years. Interest is worked every quarter but paid out once a year. ${short(v.amount!)} for ${yrs(v.years!)} at ${pct(rateFor(v.years!, v.own!))} pays ${r.headline.value} ${v.years! > 1 ? 'each year and returns the deposit at the end' : 'at the end of the year, along with the deposit'}: ${r.figures[2]!.value} in all. Interest already paid out does not earn more.`,
  quick(v) {
    const amount = v.amount!, own = v.own! > 0;
    return {
      caption: `Post office time deposit of ${short(amount)}, by term`,
      head: ['Term', 'Rate (%)', 'Interest each year (₹)', 'Interest over the term (₹)', 'All you receive (₹)'],
      rows: S.terms.map((t) => {
        // The same rate the answer uses: the reader's own if one is typed, else the rate notified for the row's term.
        const rate = rateFor(t.years, v.own!), p = timeDeposit(amount, rate, t.years);
        return { cells: [yrs(t.years), bare(rate), rs(p.eachPayout).slice(1), rs(p.paidOut).slice(1), rs(p.paidOut + p.maturity).slice(1)], set: { years: t.years } };
      }),
      note: `${own
        ? `Every row uses the rate you typed, ${pct(v.own!)}. Set it to 0 under More options to see each term at its notified rate.`
        : `Each term at its rate notified for ${QUARTER}. India Post's own figure for the ${LONG.years}-year term is ${rs(LONG.worked.eachPayout)} a year for ${rs(LONG.worked.deposit)}.`} Tap a row to set the term to it. The deposit stays as you set it.`,
    };
  },
  sections: [
    { h: 'Why is the total lower than a bank FD at the same rate?', body: [
      'In a bank\'s cumulative fixed deposit the interest stays in the deposit and earns interest itself until the end. A post office time deposit works the interest every quarter in the same way, but only inside each year: at the year\'s end that year\'s interest is paid out and the next year starts again from the deposit alone. Interest that is paid out and left lying earns nothing more.',
      'So two deposits at the same rate end with different totals, and the gap widens with the term. The line under the answer shows it for the term chosen. The <a href="/fd-calculator/">FD calculator</a> works a deposit whose interest stays in. Interest that leaves the deposit each year makes this a payout deposit.',
    ] },
    { h: 'Four terms, four rates', body: [
      `The deposit runs for ${S.terms.map((t) => t.years).slice(0, -1).join(', ')} or ${LONG.years} years, each with its own rate, and the rate on the opening day holds until the end. The least is ${rs(S.min)}, in steps of ${rs(S.multipleOf)}, with no upper limit. At the end the deposit can be carried on for the same term again, at the rate in force on that day, and this can be done twice.`,
      'Money cannot be taken out in the first six months. After that an early closure pays a lower rate than the one promised: the post office savings account rate if it comes within the first year, and after that a rate two percentage points below the one for the time the deposit was held.',
    ] },
    { h: 'The five-year term and its neighbours', body: [
      'The five-year time deposit pays its interest every year. A <a href="/nsc-calculator/">National Savings Certificate</a> also runs five years but keeps the interest in and pays everything at the end. The <a href="/post-office-monthly-income-scheme-calculator/">Monthly Income Scheme</a> pays every month. The choice between them turns on when the money is needed: each year, at the end, or each month.',
    ] },
  ],
  conventions: [
    'Interest is compounded every quarter and paid out at the end of each year, rounded to the nearest rupee. The next year starts from the deposit alone.',
    'Interest that has been paid out is not reinvested.',
    `The rate is the one notified for ${QUARTER} for the term chosen, unless a different rate is typed under More options.`,
    'Tax on the interest is left out.',
  ],
  sources: postOfficeSources(S, 'India Post: National Savings Time Deposit Scheme, 2019 (interest in paragraph 7, early closure in paragraph 8)'),
  related: ['fd-calculator', 'nsc-calculator', 'post-office-monthly-income-scheme-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a year`,
};
export default spec;
