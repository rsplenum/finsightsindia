import type { Result, Spec } from '../kit/types';
import { rate as OPENING_RATE } from '../../engine/data/home-loan.json';
import { emiLoan } from '../../engine/loans';
import { afterChange, rateChange } from '../../engine/rate-change';
import RULES from '../../engine/data/loans.json';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 4000000, rate: OPENING_RATE.value, years: 20 };
// The words below quote the opening case at two tenures, from the engine.

/** The table: these loans, crossed with these years. */
const AMOUNTS = [2000000, 3000000, 4000000, 5000000, 7500000, 10000000], TENURES = [15, 20, 25, 30];

const spec: Spec = {
  slug: 'home-loan-emi-calculator',
  group: 'loans',
  rank: 2,
  name: 'Home loan EMI',
  h1: 'Home loan EMI calculator',
  lede: 'Your EMI, total interest, and the effect of a rate hike on a floating-rate loan.',
  fields: [
    rupees('amount', 'Home loan amount', D.amount, 100000, 500000000, 100000, [2500000, 4000000, 5000000, 10000000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 20, 0.05, [8, 8.45, 9, 9.5], { half: true }),
    years('years', 'Loan tenure', D.years, 1, 30, [15, 20, 25, 30], { half: true }),
    percent('rise', 'Rate hike to test', 0.5, 0, 5, 0.25, [0.25, 0.5, 1, 2], { more: true, half: true, hint: 'In percentage points: 0.5 takes 8.45% to 8.95%.' }),
    years('after', 'Hike happens after', 2, 1, 29, [1, 2, 5, 10], { more: true, half: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const months = v.years! * 12, s = emiLoan({ amount: v.amount!, ratePct: v.rate!, months });
    if (!s) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const first = s.rows[0]!, newPct = +(v.rate! + v.rise!).toFixed(2);
    const c = v.after! < v.years! && v.rise! > 0 ? rateChange({ amount: v.amount!, ratePct: v.rate!, months, after: v.after! * 12, newPct }) : undefined;
    // Once a hike is being tested, the chart, the table and the bar are all the loan with the hike in it, and the card says that loan's
    // interest and its length beside the plain loan's.
    const run = c ? afterChange(c, v.after! * 12) : { years: s.years, months: s.count, interest: s.interest, paid: s.paid };
    const hiked: Result['figures'] = !c
      ? [{ label: 'Number of EMIs', value: String(s.count) }]
      : [{ label: 'Interest with the hike', value: short(run.interest), tone: 'bad' },
         c.keepEmi ? { label: 'Tenure with the hike', value: span(run.months), tone: 'bad' } : { label: 'EMI after the hike', value: rs(c.emiAfter), tone: 'bad' }];
    const insight = !c
      ? `Over ${yrs(v.years!)} the interest comes to ${short(s.interest)} on a loan of ${short(v.amount!)}.`
      : c.keepEmi
        ? `At ${pct(newPct)} from year ${v.after! + 1}, the same EMI adds ${span(Math.max(0, c.monthsMore!))} and ${short(Math.max(0, c.moreIfEmiKept!))} interest.`
        : `At ${pct(newPct)} from year ${v.after! + 1}, the old EMI would not cover the interest. It must rise to ${rs(c.emiAfter)}.`;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total repayment', value: short(s.paid) },
        ...hiked,
      ],
      split: [{ label: 'Loan', value: v.amount!, shown: short(v.amount!) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }, ...(c ? [{ label: 'Added by the hike', value: run.interest - s.interest, shown: short(run.interest - s.interest) }] : [])],
      insight,
      working: [
        { title: 'EMI split in month 1', lines: [
          { label: 'Interest in month 1', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Principal in month 1', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'Total cost of the loan', lines: [
          { label: `${s.count - 1} EMIs of ${rs(s.first)}`, value: rs(s.first * (s.count - 1)) },
          { op: '+', label: 'The last EMI', note: 'the remaining balance', value: rs(s.last) },
          { op: '=', label: 'Total repayment', value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
        ...(c ? [{ title: `If the rate rises to ${pct(newPct)} after ${yrs(v.after!)}`, lines: [
          { label: `Outstanding after ${v.after! * 12} EMIs`, value: rs(c.owed) },
          { label: 'Months left on schedule', value: String(months - v.after! * 12) },
          ...(c.keepEmi
            ? [{ label: `Months needed at the same ${rs(s.first)} EMI`, value: String(c.keepEmi.months) },
               { op: '=' as const, label: 'Tenure increases by', value: span(Math.max(0, c.monthsMore!)) }]
            : [{ label: 'One month of interest at the new rate', note: `more than the EMI of ${rs(s.first)}`, value: rs(c.monthInterest!) }]),
          { label: 'New EMI to keep the original tenure', value: rs(c.emiAfter) },
        ] }] : []),
      ],
      years: {
        ...(c ? { title: 'Year by year, with the hike', mark: { row: v.after!, note: `${pct(newPct)} from year ${v.after! + 1}; the loan ends in year ${run.years.length}` } } : {}),
        head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: run.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(run.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Home Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `A home loan of ${r.caseLine} costs ${r.headline.value} a month and ${r.figures[0]!.value} in interest. Compare EMIs by tenure and test a rate hike.`,
  capsule: (r, v) => `A home loan of ${short(v.amount!)} at ${pct(v.rate!)} a year over ${yrs(v.years!)} has an EMI of ${r.headline.value}. Total interest is ${r.figures[0]!.value}, so you repay ${r.figures[1]!.value} in all. Most home loans are floating-rate: when the rate rises, either the EMI increases or the tenure gets longer.`,
  quick(v) {
    return {
      caption: `Home loan EMI by amount and tenure, at ${pct(v.rate!)}`,
      head: ['Loan', ...TENURES.map((y) => `${yrs(y)} (₹)`)],
      rows: AMOUNTS.map((amount) => ({
        cells: [short(amount), ...TENURES.map((y) => rs(emiLoan({ amount, ratePct: v.rate!, months: y * 12 })!.first).slice(1))],
        sets: TENURES.map((years) => ({ amount, years })),
      })),
      note: `Tap an EMI to load that loan and tenure. The rate stays the same.`,
    };
  },
  conventions: [
    'Interest is charged monthly on the reducing balance, at the annual rate ÷ 12. The EMI is rounded up to the next rupee.',
    `The rate opens at ${pct(OPENING_RATE.value)}, the average on all new rupee bank loans in October 2026 (RBI). It is not a home loan offer; enter your own rate.`,
    'A rate hike applies from the EMI after the year you choose.',
    'Processing fees, insurance and tax benefits are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 349 (the borrower\'s choices when a floating rate is reset)', href: RULES.floatingReset.url, date: RULES.floatingReset.read },
    { label: 'RBI press release, Lending and Deposit Rates of Scheduled Commercial Banks, November 2026 (the rate the page opens at)', href: OPENING_RATE.url, date: OPENING_RATE.read },
  ],
  related: ['home-loan-eligibility-calculator', 'loan-prepayment-calculator', 'home-loan-balance-transfer-calculator', 'prepay-or-invest-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a month`,
};
export default spec;
