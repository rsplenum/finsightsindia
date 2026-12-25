import type { Spec } from '../kit/types';
import { closureCut } from '../../engine/schemes';
import { SCSS, scss } from '../../engine/schemes/scss';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees } from '../kit/parts';
import { noAnswer, notified, postOfficeSources } from '../kit/scheme';

const S = SCSS, TERM = span(S.termMonths), C = S.earlyClosure;

const spec: Spec = {
  slug: 'scss-calculator',
  group: 'save',
  rank: 7,
  name: 'SCSS',
  h1: 'SCSS calculator',
  lede: 'What the Senior Citizens\' Savings Scheme pays every quarter.',
  fields: [
    rupees('amount', 'Deposit', 1500000, S.min, 100000000, S.multipleOf * 10, [500000, 1000000, 1500000, 3000000], { slide: [100000, S.max] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} a year for ${TERM}`;
    if (v.amount! > S.max) return noAnswer(caseLine, `One person can hold at most ${short(S.max)} in the Senior Citizens' Savings Scheme. Type ${short(S.max)} or less.`);
    const p = scss(v.amount!, v.rate!);
    const year = p.years[0]!.paidOut;
    return {
      caseLine,
      headline: { label: 'Paid to you every quarter', brief: 'Every quarter', value: rs(p.eachPayout) },
      figures: [
        { label: 'In a year', value: rs(year), tone: 'good' },
        { label: `Over ${TERM}`, value: short(p.paidOut) },
        { label: 'Deposit returned', value: short(p.maturity) },
      ],
      split: [{ label: 'Deposit', value: p.maturity, shown: short(p.maturity) }, { label: `Interest over ${TERM}`, value: p.paidOut, shown: short(p.paidOut) }],
      insight: `Closing between the first and second year costs ${rs(closureCut(v.amount!, C.cutPctBeforeYears2))}, which is ${pct(C.cutPctBeforeYears2)} of the deposit. After two years it costs ${rs(closureCut(v.amount!, C.cutPctAfter))}.`,
      working: [
        { title: 'One quarter', lines: [
          { label: 'Deposit', value: rs(v.amount!) },
          { op: '×', label: 'Interest for one quarter', note: `${pct(v.rate!)} a year ÷ 4`, value: pct(v.rate! / 4, 4) },
          { op: '=', label: 'Paid to you every quarter', note: 'to the nearest rupee', value: rs(p.eachPayout) },
        ] },
        { title: `All ${TERM}`, lines: [
          { label: 'Paid every quarter', value: rs(p.eachPayout) },
          { op: '×', label: 'Quarters', note: `${S.termMonths / 12} years × 4`, value: String(S.termMonths / 3) },
          { op: '=', label: `Interest paid over ${TERM}`, value: rs(p.paidOut) },
          { op: '+', label: 'Deposit back at the end', value: rs(p.maturity) },
          { op: '=', label: 'All you receive', value: rs(p.paidOut + p.maturity) },
        ] },
      ],
    };
  },
  title: (r) => `SCSS Calculator: ${r.caseLine.split(' at ')[0]} pays ${r.headline.value} a quarter`,
  description: (r) => `SCSS on ${r.caseLine}: ${r.headline.value} every quarter, ${r.figures[0]!.value} a year, and the deposit back at the end. Early-closure cost shown.`,
  capsule: (r, v) => `The Senior Citizens' Savings Scheme takes one deposit from a person of ${S.minAge} or more and pays the interest out every quarter. ${short(v.amount!)} at ${pct(v.rate!)} pays ${r.headline.value} each quarter, ${r.figures[0]!.value} in a year, for ${TERM}. The deposit of ${r.figures[2]!.value} comes back at the end. Interest that has been paid out does not earn any more.`,
  quick(v) {
    // India Post's own worked figure holds only at the rate it was notified with.
    const own = Math.abs(v.rate! - S.ratePct) >= 1e-9;
    return {
      caption: `SCSS interest by deposit, at ${pct(v.rate!)}`,
      head: ['Deposit', 'Every quarter (₹)', 'In a year (₹)', `Over ${TERM} (₹)`],
      rows: [...new Set([100000, 500000, 1000000, 1500000, 2000000, S.max])].filter((amount) => amount <= S.max).map((amount) => {
        const p = scss(amount, v.rate!);
        return { cells: [short(amount), rs(p.eachPayout).slice(1), rs(p.years[0]!.paidOut).slice(1), rs(p.paidOut).slice(1)], set: { amount } };
      }),
      note: `${own ? '' : `India Post's own figure is ${rs(S.worked.eachPayout)} a quarter for ${rs(S.worked.deposit)}. `}Tap a row to set the deposit to it. The rate stays as you set it.`,
    };
  },
  sections: [
    { h: 'Interest that is paid out, not added', body: [
      'The scheme sends the interest to the holder\'s savings account four times a year: on the first working day of April, July, October and January. The deposit itself never grows. Interest left unclaimed earns nothing, so the yearly income is the rate times the deposit and no more. Interest worked this way, on the first amount only, is called simple interest.',
      'The first payment is smaller than the rest unless the deposit is made on the first day of a quarter. It covers only the days from the deposit to the end of that quarter. This page shows full quarters.',
    ] },
    { h: 'Who can open one, and how much', body: [
      `The account is for a person aged ${S.minAge} or more. Someone between 55 and 60 who has retired can open one with retirement money. A person can hold several accounts, alone or with a spouse, but all of them together cannot hold more than ${short(S.max)}, and a joint account counts wholly against the first holder. A couple who both qualify can each use the full limit in separate accounts. Deposits are in steps of ${rs(S.multipleOf)}.`,
    ] },
    { h: 'After five years, or before', body: [
      `At the end of ${TERM} the deposit is paid back, or the account can be kept for a further ${yrs(S.extendBlockYears)} at a time. A kept account earns the rate in force on the day the first term ended, which may not be the rate it began with. The request has to be made within a year of that day.`,
      `The money can be taken out early at a cost. In the first year no interest is paid at all, and interest already received is taken back from the deposit. Between one and two years, ${pct(C.cutPctBeforeYears2)} of the deposit is deducted; after two years, ${pct(C.cutPctAfter)}.`,
      'For a monthly payment with no age condition, see the <a href="/post-office-monthly-income-scheme-calculator/">post office Monthly Income Scheme calculator</a>.',
    ] },
  ],
  conventions: [
    'Each quarter pays the deposit × the yearly rate ÷ 4, rounded to the nearest rupee.',
    'All twenty quarters are shown as full quarters. A first part-quarter, worked by days, is not shown.',
    'The rate in the box holds for the five years. An extension is not worked in.',
    'Tax on the interest, and any tax deducted before it is paid, are left out.',
  ],
  sources: postOfficeSources(S, 'India Post: Senior Citizens\' Savings Scheme, 2019 (interest in paragraph 5, early closure in paragraph 6, extension in paragraph 8)'),
  related: ['post-office-monthly-income-scheme-calculator', 'post-office-fd-calculator', 'fd-calculator', 'swp-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${r.headline.value} a quarter`,
};
export default spec;
