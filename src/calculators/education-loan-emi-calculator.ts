import type { Result, Spec } from '../kit/types';
import { studyLoan, type StudyLoanIn } from '../../engine/loans';
import { pct, rs, short, span, yrs } from '../kit/format';
import { choice, months, percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const HOW: Record<number, StudyLoanIn['interest']> = { 1: 'simple', 2: 'paid', 3: 'compound' };
const D = { amount: 1500000, rate: 10, course: 4, repay: 7, grace: 12, how: 1, drawn: 1 };
const work = (v: Record<string, number>, how = HOW[v.how!]!, parts = v.drawn === 1 ? v.course! : 1) =>
  studyLoan({ amount: v.amount!, ratePct: v.rate!, holidayMonths: v.course! * 12 + v.grace!, repayMonths: v.repay! * 12, interest: how, parts });
// The opening case worked every way, for the words below.

const spec: Spec = {
  slug: 'education-loan-emi-calculator',
  group: 'loans',
  rank: 7,
  name: 'Education loan EMI',
  h1: 'Education loan EMI calculator',
  lede: 'EMI after the moratorium and total interest.',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 50000, 200000000, 50000, [500000, 1000000, 1500000, 2500000]),
    percent('rate', 'Interest rate a year', D.rate, 4, 20, 0.05, [8.5, 9.5, 10, 11.5]),
    years('course', 'Course duration', D.course, 1, 7, [2, 3, 4, 5], { half: true }),
    years('repay', 'Repayment period', D.repay, 1, 15, [5, 7, 10, 15], { half: true }),
    months('grace', 'Moratorium after the course', D.grace, 0, 24, [0, 6, 12], { more: true, hint: 'As stated in the sanction letter.' }),
    choice('how', 'Interest during the course', D.how, [{ value: 1, label: 'Simple, added later' }, { value: 2, label: 'Paid monthly' }, { value: 3, label: 'Compounded monthly' }], { more: true }),
    choice('drawn', 'Disbursement', D.drawn, [{ value: 1, label: 'In yearly parts' }, { value: 0, label: 'All at once' }], { more: true }),
  ],
  compute(v) {
    const H = v.course! * 12 + v.grace!, how = HOW[v.how!] ?? 'simple', parts = v.drawn === 1 ? v.course! : 1;
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)}, ${v.course}-year course, ${v.repay}-year EMIs`;
    const s = work(v), alt = work(v, how === 'paid' ? 'simple' : 'paid');
    if (!s || !alt) return none(caseLine, 'These figures do not make a loan. Check the amount and the years.');
    const first = s.repay.rows[0]!, lastMonth = (how === 'paid' ? s : alt).holiday.at(-1)?.interest ?? 0;
    const drawnAs = parts > 1 ? `in ${parts} equal parts, one at the start of each year` : 'all at the start';
    return {
      caseLine,
      headline: { label: 'EMI after the course', brief: 'EMI after course', value: rs(s.emi) },
      figures: [
        { label: 'Loan when EMIs start', value: short(s.base) },
        how === 'paid' ? { label: 'Interest paid in course', value: short(s.holidayPaid) } : { label: 'Interest in moratorium', value: short(s.added), tone: 'bad' as const },
        { label: 'Total interest', value: short(s.interest) },
      ],
      split: [
        { label: 'Borrowed', value: v.amount!, shown: short(v.amount!) },
        { label: 'Course interest', value: s.holidayInterest, shown: short(s.holidayInterest) },
        { label: 'Interest in EMIs', value: s.repay.interest, shown: short(s.repay.interest) },
      ],
      insight: H === 0
        ? 'With no moratorium, EMIs start at once and no extra interest builds up.'
        : how === 'paid'
          ? `Paying interest during the course keeps the loan at ${short(s.base)}. If left unpaid, ${short(alt.added)} is added to the loan, the EMI becomes ${rs(alt.emi)} and the total cost rises by ${short(alt.paid - s.paid)}.`
          : `Paying the monthly interest during the course (up to ${rs(lastMonth)} a month) cuts the EMI to ${rs(alt.emi)} and saves ${short(s.paid - alt.paid)} in all.`,
      working: [
        { title: `Moratorium: ${span(H)} with no EMI`, lines: [
          { label: 'Loan amount', note: drawnAs, value: rs(v.amount!) },
          how === 'paid'
            ? { label: 'Interest in that period', note: 'paid monthly, so none is added', value: rs(s.holidayInterest) }
            : { op: '+' as const, label: 'Interest in that period', note: how === 'simple' ? 'simple interest on the amount disbursed' : 'compounded monthly on the amount disbursed', value: rs(s.added) },
          { op: '=', label: 'Loan when EMIs start', value: rs(s.base) },
        ] },
        { title: 'EMI split in month 1', lines: [
          { label: 'Interest in month 1', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Principal in month 1', value: rs(first.principal) },
          { op: '=', label: 'EMI after the course', value: rs(s.emi) },
        ] },
        { title: 'Total cost of the loan', lines: [
          { label: 'Course interest', value: rs(s.holidayInterest) },
          { op: '+', label: 'Interest in the EMIs', value: rs(s.repay.interest) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
          { op: '+', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total repayment', value: rs(s.paid) },
        ] },
      ],
      years: {
        head: ['Year', 'Disbursed (₹)', 'Interest (₹)', 'You pay (₹)', 'Outstanding (₹)'],
        partLabels: ['Outstanding at year end'],
        // Each year: what was owed, plus what the lender paid out and the year's interest, less what was paid.
        ledger: { balance: 3, plus: [0, 1], minus: [2], open: '0' },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.drawn).slice(1), rs(y.interest).slice(1), rs(y.paid).slice(1), rs(y.closing).slice(1)], parts: [y.closing] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(s.interest).slice(1), rs(s.paid).slice(1), '0'],
      },
    };
  },
  title: (r) => `Education Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `${r.caseLine}: the EMI is ${r.headline.value}, ${r.figures[1]!.label.includes('paid') ? `with ${r.figures[1]!.value} of interest paid during the course` : `on ${r.figures[0]!.value} once the moratorium interest is added`}.`,
  capsule: (r, v) => `An education loan charges interest from the day of disbursement, though EMIs start only after the course and the moratorium. For ${short(v.amount!)} at ${pct(v.rate!)} over a ${v.course}-year course, ${v.how === 2 ? `${r.figures[1]!.value} of interest is paid monthly during the course, so the loan stays at ${r.figures[0]!.value}` : `${r.figures[1]!.value} of interest builds up, taking the loan to ${r.figures[0]!.value} when EMIs start`}. Repaid over ${yrs(v.repay!)}, the EMI is ${r.headline.value}.`,
  quick(v) {
    const paidOut = v.drawn === 1 && v.course! > 1 ? 'Disbursed in yearly parts' : 'Disbursed at once';
    const charged = { simple: 'simple interest during the course', paid: 'interest paid monthly during the course', compound: 'interest compounded monthly during the course' }[HOW[v.how!] ?? 'simple'];
    return {
      caption: `Education loan EMI by amount, at ${pct(v.rate!)}, a ${v.course}-year course and ${yrs(v.repay!)} of EMIs`,
      head: ['Loan', 'Loan when EMIs start (₹)', 'EMI a month (₹)', 'Total interest (₹)'],
      rows: [500000, 750000, 1000000, 1500000, 2000000, 3000000, 4000000].flatMap((amount) => {
        const s = work({ ...v, amount });
        return s ? [{ cells: [short(amount), rs(s.base).slice(1), rs(s.emi).slice(1), rs(s.interest).slice(1)], set: { amount } }] : [];
      }),
      note: `${paidOut}, ${charged}, EMIs start ${v.grace ? `${span(v.grace)} after the course` : 'when the course ends'}. Tap a loan amount to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'EMIs start after the course and the moratorium you set (12 months unless changed).',
    'The loan is disbursed in equal parts at the start of each course year, unless you choose all at once.',
    'Interest is charged monthly on the amount disbursed, as simple interest added to the loan when EMIs start, unless you choose otherwise.',
    'Interest subsidy schemes, rate concessions, processing fees and tax benefits are not included.',
  ],
  related: ['emi-calculator', 'loan-prepayment-calculator', 'loan-amount-calculator', 'sip-goal-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month after the course`,
};
export default spec;
