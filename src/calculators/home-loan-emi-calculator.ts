import type { Result, Spec } from '../kit/types';
import { OPENING_RATE } from '../../engine/home-loan';
import { emiLoan, rateChange } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 4000000, rate: OPENING_RATE.value, years: 20 };
// The words below quote the opening case at two tenures, from the engine.
const at = (y: number) => emiLoan({ amount: D.amount, ratePct: D.rate, months: y * 12 })!;
const short20 = at(20), long30 = at(30);

const spec: Spec = {
  slug: 'home-loan-emi-calculator',
  group: 'loans',
  rank: 2,
  name: 'Home loan EMI',
  h1: 'Home loan EMI calculator',
  lede: 'The EMI of a home loan, what the long tenure costs, and what a rate rise does to it.',
  fields: [
    rupees('amount', 'Home loan amount', D.amount, 100000, 500000000, 100000, [2500000, 4000000, 5000000, 7500000, 10000000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 20, 0.05, [8, 8.45, 9, 9.5]),
    years('years', 'Loan tenure', D.years, 1, 30, [10, 15, 20, 25, 30]),
    percent('rise', 'If the rate later rises by', 0.5, 0, 5, 0.25, [0.25, 0.5, 1, 2], { more: true, hint: 'In percentage points: 0.5 takes 8.45% to 8.95%.' }),
    years('after', 'The rise comes after', 2, 1, 29, [1, 2, 5, 10], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const months = v.years! * 12, s = emiLoan({ amount: v.amount!, ratePct: v.rate!, months });
    if (!s) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const first = s.rows[0]!, newPct = +(v.rate! + v.rise!).toFixed(2);
    const c = v.after! < v.years! && v.rise! > 0 ? rateChange({ amount: v.amount!, ratePct: v.rate!, months, after: v.after! * 12, newPct }) : undefined;
    const when = `a rise to ${pct(newPct)} after ${yrs(v.after!)}`;
    const riseFigure = !c
      ? { label: 'Number of EMIs', value: String(s.count) }
      : c.keepEmi
        ? { label: `With ${when}, the same EMI runs`, value: `${span(Math.max(0, c.monthsMore!))} longer`, tone: 'bad' as const }
        : { label: `With ${when}, the EMI must rise to`, value: rs(c.emiAfter), tone: 'bad' as const };
    const insight = !c
      ? `Over ${yrs(v.years!)} the interest comes to ${short(s.interest)} on a loan of ${short(v.amount!)}.`
      : c.keepEmi
        ? `With ${when}, the EMI can stay at ${rs(s.first)}: the loan then runs ${span(Math.max(0, c.monthsMore!))} longer and costs ${short(Math.max(0, c.moreIfEmiKept!))} more in interest. Keeping the end date instead lifts the EMI to ${rs(c.emiAfter)} and adds ${short(Math.max(0, c.moreIfEndKept))}.`
        : `With ${when}, a month's interest on what is still owed is ${rs(c.monthInterest!)}, more than the EMI of ${rs(s.first)}. The loan could never end at that EMI, so it has to rise: to ${rs(c.emiAfter)} to keep the end date.`;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total you repay', value: short(s.paid) },
        riseFigure,
      ],
      split: [{ label: 'Loan', value: v.amount!, shown: short(v.amount!) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight,
      working: [
        { title: 'The EMI, checked in its first month', lines: [
          { label: 'Interest for the month', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Loan repaid in the month', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'What the tenure costs', lines: [
          { label: `${s.count - 1} EMIs of ${rs(s.first)}`, value: rs(s.first * (s.count - 1)) },
          { op: '+', label: 'The last EMI', note: 'whatever is still owed', value: rs(s.last) },
          { op: '=', label: 'Total you repay', value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
        ...(c ? [{ title: `If the rate rises to ${pct(newPct)} after ${yrs(v.after!)}`, lines: [
          { label: `Still owed after ${v.after! * 12} EMIs`, value: rs(c.owed) },
          { label: 'Months left as planned', value: String(months - v.after! * 12) },
          ...(c.keepEmi
            ? [{ label: `Months the same EMI of ${rs(s.first)} then takes`, value: String(c.keepEmi.months) },
               { op: '=' as const, label: 'The loan runs longer by', value: span(Math.max(0, c.monthsMore!)) }]
            : [{ label: 'One month of interest at the new rate', note: `more than the EMI of ${rs(s.first)}`, value: rs(c.monthInterest!) }]),
          { label: 'Or, to end on the planned date, the EMI becomes', value: rs(c.emiAfter) },
        ] }] : []),
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Still owed at year end (₹)'],
        partLabels: ['Loan repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Home Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `A home loan of ${r.caseLine} costs ${r.headline.value} a month and ${r.figures[0]!.value} in interest. See the EMI by tenure and what a rate rise does.`,
  capsule: (r, v) => `A home loan of ${short(v.amount!)} at ${pct(v.rate!)} a year over ${yrs(v.years!)} has an EMI of ${r.headline.value}. Over the whole tenure the interest comes to ${r.figures[0]!.value}, so ${r.figures[1]!.value} is repaid in all. Most home loans carry a floating rate: when it rises, either the EMI goes up or the loan runs longer.`,
  quick(v) {
    return {
      caption: `EMI of a ${short(v.amount!)} home loan by tenure, at ${pct(v.rate!)}`,
      head: ['Tenure (years)', 'EMI a month (₹)', 'Total interest (₹)', 'Interest on every ₹100 borrowed (₹)'],
      rows: [10, 15, 20, 25, 30].flatMap((y) => {
        const s = emiLoan({ amount: v.amount!, ratePct: v.rate!, months: y * 12 });
        return s ? [{ cells: [String(y), rs(s.first).slice(1), rs(s.interest).slice(1), String(Math.round((s.interest / v.amount!) * 100))], set: { years: y } }] : [];
      }),
      note: 'Tap a tenure to set the loan to it. The amount and the rate stay as you set them.',
    };
  },
  sections: [
    { h: 'A long tenure buys a low EMI with a lot of interest', body: [
      `A home costs several years of income, so the loan is spread over 15, 20 or 30 years to bring the monthly payment within a salary. The price of that spread is interest on money owed for a very long time. On ${short(D.amount)} at ${pct(D.rate)}, stretching the loan from 20 years to 30 lowers the EMI from ${rs(short20.first)} to ${rs(long30.first)}, and raises the total interest from ${short(short20.interest)} to ${short(long30.interest)}. The table above works each tenure for the loan in the boxes. The length of a loan is its tenure.`,
    ] },
    { h: 'When the rate changes, the loan usually gets longer', body: [
      'Most home loans follow a benchmark rate, so the rate moves during the loan. After a rise the same EMI pays more interest and repays less of the loan each month, and the loan takes longer to finish. Lenders often leave the EMI alone and add months, which is why a borrower can find, years in, that the end date has moved out. Such a loan is called a floating-rate loan.',
      `RBI's rules for banks give the borrower the choice at each reset: a higher EMI, a longer loan, or some of both, and the right to prepay in part or in full. The longer loan has a floor. If the rate rises far enough, the old EMI no longer covers even one month's interest and the loan would grow instead of shrink; the rules do not allow that, so the EMI must go up. Open More options above to test a rise on your own loan.`,
    ] },
    { h: 'What this page leaves to others', body: [
      'This page works the cost of a home loan whose size you already know. How large a loan a salary and a property allow is the job of the <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a>. What a lump sum paid into the loan saves is worked by the <a href="/loan-prepayment-calculator/">prepayment calculator</a>, and whether a move to a cheaper lender pays for its fees by the <a href="/loan-balance-transfer-calculator/">balance transfer calculator</a>.',
    ] },
  ],
  conventions: [
    'Interest is charged each month on the balance at the start of that month, at the yearly rate divided by 12.',
    'The EMI is rounded up to the next rupee and each month\'s interest to the nearest rupee; the last EMI is whatever is still owed.',
    `The rate opens at ${pct(OPENING_RATE.value)}, the average rate banks charged on new rupee loans of every kind in October 2026 (RBI). It is an opening figure, not a home loan rate on offer; type your own.`,
    'A rate rise applies from the EMI after the year you name. "The same EMI runs longer" keeps the EMI and counts the months until nothing is owed; "to end on the planned date" works the EMI again on what is owed, over the months left.',
    'Processing fees, insurance, taxes and any later fall in the rate are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 349 (the borrower\'s choices when a floating rate is reset)', href: RULES.floatingReset.url, date: RULES.floatingReset.read },
    { label: 'RBI press release, Lending and Deposit Rates of Scheduled Commercial Banks, November 2026 (the rate the page opens at)', href: OPENING_RATE.url, date: OPENING_RATE.read },
  ],
  related: ['home-loan-eligibility-calculator', 'loan-prepayment-calculator', 'loan-balance-transfer-calculator', 'prepay-or-invest-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a month`,
};
export default spec;
