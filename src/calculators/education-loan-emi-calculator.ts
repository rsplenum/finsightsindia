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
const simple = work(D)!, paid = work(D, 'paid')!, compound = work(D, 'compound')!, atOnce = work(D, 'simple', 1)!;

const spec: Spec = {
  slug: 'education-loan-emi-calculator',
  group: 'loans',
  rank: 7,
  name: 'Education loan EMI',
  h1: 'Education loan EMI calculator',
  lede: 'The EMI after the course, with the interest that builds up while you study.',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 50000, 200000000, 50000, [500000, 1000000, 1500000, 2500000, 4000000]),
    percent('rate', 'Interest rate a year', D.rate, 4, 20, 0.05, [8.5, 9.5, 10, 11.5]),
    years('course', 'Length of the course', D.course, 1, 7, [1, 2, 3, 4, 5]),
    years('repay', 'Years of EMIs after that', D.repay, 1, 15, [5, 7, 10, 15]),
    months('grace', 'Months after the course before EMIs start', D.grace, 0, 24, [0, 6, 12], { more: true, hint: 'The sanction letter names it.' }),
    choice('how', 'Interest while studying is', D.how, [{ value: 1, label: 'Simple, added when EMIs start' }, { value: 2, label: 'Paid every month' }, { value: 3, label: 'Compounded every month' }], { more: true }),
    choice('drawn', 'The loan is paid out', D.drawn, [{ value: 1, label: 'A part at the start of each year' }, { value: 0, label: 'All at the start' }], { more: true }),
  ],
  compute(v) {
    const H = v.course! * 12 + v.grace!, how = HOW[v.how!] ?? 'simple', parts = v.drawn === 1 ? v.course! : 1;
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)}, a ${v.course}-year course, EMIs for ${yrs(v.repay!)}`;
    const s = work(v), alt = work(v, how === 'paid' ? 'simple' : 'paid');
    if (!s || !alt) return none(caseLine, 'These figures do not make a loan. Check the amount and the years.');
    const first = s.repay.rows[0]!, lastMonth = (how === 'paid' ? s : alt).holiday.at(-1)?.interest ?? 0;
    const drawnAs = parts > 1 ? `in ${parts} equal parts, one at the start of each year` : 'all at the start';
    return {
      caseLine,
      headline: { label: 'EMI after the course', brief: 'EMI after course', value: rs(s.emi) },
      figures: [
        { label: 'Owed when the EMIs start', value: short(s.base) },
        how === 'paid' ? { label: 'Interest paid while studying', value: short(s.holidayPaid) } : { label: 'Interest added while studying', value: short(s.added), tone: 'bad' as const },
        { label: 'Total interest', value: short(s.interest) },
      ],
      split: [
        { label: 'Borrowed', value: v.amount!, shown: short(v.amount!) },
        { label: 'Interest while studying', value: s.holidayInterest, shown: short(s.holidayInterest) },
        { label: 'Interest during the EMIs', value: s.repay.interest, shown: short(s.repay.interest) },
      ],
      insight: H === 0
        ? 'With no gap before the EMIs, nothing builds up: this is a plain EMI loan.'
        : how === 'paid'
          ? `Paying the interest as it falls keeps the loan at ${short(s.base)}. Left unpaid as simple interest, ${short(alt.added)} would be added and the EMI would be ${rs(alt.emi)}, with ${short(alt.paid - s.paid)} more paid in all.`
          : `Paying the interest each month while studying (${rs(lastMonth)} a month by the end of the course) would bring the EMI down to ${rs(alt.emi)} and save ${short(s.paid - alt.paid)} in all.`,
      working: [
        { title: `While studying: ${span(H)} with no EMI`, lines: [
          { label: 'Borrowed', note: drawnAs, value: rs(v.amount!) },
          how === 'paid'
            ? { label: 'Interest in that time', note: 'paid each month, so none is added', value: rs(s.holidayInterest) }
            : { op: '+' as const, label: 'Interest in that time', note: how === 'simple' ? 'each month on the money paid out so far, never on interest' : 'each month on the money paid out and on the interest already added', value: rs(s.added) },
          { op: '=', label: 'Owed when the EMIs start', value: rs(s.base) },
        ] },
        { title: 'The EMI, checked in its first month', lines: [
          { label: 'Interest for the month', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Loan repaid in the month', value: rs(first.principal) },
          { op: '=', label: 'EMI after the course', value: rs(s.emi) },
        ] },
        { title: 'The whole loan', lines: [
          { label: 'Interest while studying', value: rs(s.holidayInterest) },
          { op: '+', label: 'Interest during the EMIs', value: rs(s.repay.interest) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
          { op: '+', label: 'Borrowed', value: rs(v.amount!) },
          { op: '=', label: 'All that is paid, first to last', value: rs(s.paid) },
        ] },
      ],
      years: {
        head: ['Year', 'Paid out by the lender (₹)', 'Interest (₹)', 'You pay (₹)', 'Owed at year end (₹)'],
        partLabels: ['Owed at year end'],
        // Each year: what was owed, plus what the lender paid out and the year's interest, less what was paid.
        ledger: { balance: 3, plus: [0, 1], minus: [2], open: '0' },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.drawn).slice(1), rs(y.interest).slice(1), rs(y.paid).slice(1), rs(y.closing).slice(1)], parts: [y.closing] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(s.interest).slice(1), rs(s.paid).slice(1), '0'],
      },
    };
  },
  title: (r) => `Education Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `${r.caseLine}: the EMI is ${r.headline.value}, ${r.figures[1]!.label.includes('paid') ? `with ${r.figures[1]!.value} of interest paid during the study years` : `on ${r.figures[0]!.value} owed once interest from the study years is added`}.`,
  capsule: (r, v) => `An education loan charges interest from the day each part is paid out, though EMIs start only after the course. For ${short(v.amount!)} at ${pct(v.rate!)} over a ${v.course}-year course, ${v.how === 2 ? `${r.figures[1]!.value} of interest is paid month by month while studying, so ${r.figures[0]!.value} is still owed when the EMIs start` : `${r.figures[1]!.value} of interest builds up first, so ${r.figures[0]!.value} is owed when the EMIs start`}. Repaid over ${yrs(v.repay!)}, the EMI is ${r.headline.value}.`,
  quick(v) {
    const paidOut = v.drawn === 1 && v.course! > 1 ? 'Paid out a part each year' : 'Paid out all at the start';
    const charged = { simple: 'simple interest added when the EMIs start', paid: 'interest paid every month while studying', compound: 'interest compounded every month while studying' }[HOW[v.how!] ?? 'simple'];
    return {
      caption: `Education loan EMI by amount, at ${pct(v.rate!)}, a ${v.course}-year course and ${yrs(v.repay!)} of EMIs`,
      head: ['Loan', 'Owed when EMIs start (₹)', 'EMI a month (₹)', 'Total interest (₹)'],
      rows: [500000, 750000, 1000000, 1500000, 2000000, 3000000, 4000000].flatMap((amount) => {
        const s = work({ ...v, amount });
        return s ? [{ cells: [short(amount), rs(s.base).slice(1), rs(s.emi).slice(1), rs(s.interest).slice(1)], set: { amount } }] : [];
      }),
      note: `${paidOut}, ${charged}, EMIs start ${v.grace ? `${span(v.grace)} after the course` : 'when the course ends'}. Tap a loan amount to set the loan to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Interest starts when the fees are paid, not when you graduate', body: [
      `The lender usually pays the college as each year's fees fall due, and charges interest on that money from that day. No EMI is asked for during the course and for some months after it, but the interest does not wait. By the time the first EMI falls, the debt is larger than the amount borrowed: ${short(simple.base)} on a ${short(D.amount)} loan in the case this page opens with. The EMI is worked on that larger figure. The time with no EMI is called the moratorium, or repayment holiday.`,
    ] },
    { h: 'Three ways the study-years interest is handled', body: [
      `It can be paid each month as it falls; the loan then stays at what was borrowed, and the EMI on the opening case is ${rs(paid.emi)}. It can be charged as simple interest, on the money paid out and never on earlier interest, and added to the loan once when the EMIs start: the EMI is then ${rs(simple.emi)}. Or it can be added to the loan every month, so that interest is charged on interest: ${rs(compound.emi)}. Over the whole loan the three cost ${short(paid.interest)}, ${short(simple.interest)} and ${short(compound.interest)} in interest.`,
      'Lenders and schemes differ. The sanction letter says which way applies; it can be set under More options.',
    ] },
    { h: 'Paid out in parts, charged in parts', body: [
      `Fees are paid year by year, so the last year's part bears interest for far less time than the first. On the opening case, paying the loan out in ${D.course} yearly parts adds ${short(simple.added)} of interest before the EMIs start; if the whole ${short(D.amount)} went out on the first day it would be ${short(atOnce.added)}. A calculator that assumes one payment on day one overstates the EMI of a loan that is paid out in stages.`,
      'Government interest subsidies and any tax deduction on the interest are not worked here. For a loan with no study period, the <a href="/emi-calculator/">EMI calculator</a> does the plain sum, and the <a href="/loan-prepayment-calculator/">prepayment calculator</a> shows what an early lump sum saves once the EMIs have begun.',
    ] },
  ],
  conventions: [
    'The time with no EMI is the length of the course plus the months after it that you set (12 unless changed). The first EMI falls a month after it ends.',
    'Paid out in parts: equal parts, one at the start of each year of the course, the last part taking any odd rupees. Paid out at the start: the whole amount in month one.',
    'Interest is charged each month at the yearly rate divided by 12, to the nearest rupee, on the money paid out so far. Simple: it is kept apart and added to the loan when the EMIs start. Compounded: it is added to the loan each month. Paid: it is paid each month and nothing is added.',
    'The EMI is worked on what is owed when the EMIs start, rounded up to the next rupee; the last EMI is whatever is still owed.',
    'Interest subsidy schemes, any concession for paying interest during the course, processing fees, insurance and tax deductions are not included.',
  ],
  related: ['emi-calculator', 'loan-prepayment-calculator', 'loan-amount-calculator', 'sip-goal-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month after the course`,
};
export default spec;
