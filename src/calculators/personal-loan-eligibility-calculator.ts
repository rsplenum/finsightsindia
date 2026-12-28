import type { Result, Spec, Values } from '../kit/types';
import { LENDING, byIncome, gapOf, monthsFor, personalLoan, type IncomeIn } from '../../engine/borrowing';
import { sources as LENDING_READ } from '../../engine/data/lending.json';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';
import { bridge, loanYears, none, plain } from '../kit/lending';

const F = LENDING.foir.personal, LONGEST = 7;
const asked = (v: Values): IncomeIn => ({ income: v.salary! + v.co!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, months: v.years! * 12 });
const multiple = (x: number) => `${x.toFixed(1)}×`;
const withEmis = (v: Values) => (v.other! > 0 ? `, ${rs(v.other!)} existing EMIs` : ', no existing EMIs');

const spec: Spec = {
  slug: 'personal-loan-eligibility-calculator',
  group: 'loans',
  rank: 7,
  name: 'Personal loan eligibility',
  h1: 'Personal loan eligibility calculator, based on salary',
  lede: 'Maximum loan by salary, existing EMIs and FOIR.',
  fields: [
    rupees('salary', 'In-hand salary a month', 75000, 10000, 10000000, 5000, [30000, 50000, 75000, 100000]),
    rupees('other', 'Existing EMIs a month', 0, 0, 5000000, 1000, [0, 5000, 10000, 15000], { slide: [0, 200000] }),
    percent('rate', 'Interest rate', 11.5, 1, 36, 0.25, [10.5, 11.5, 13, 16], { half: true }),
    years('years', 'Loan tenure', 5, 1, LONGEST, [2, 3, 5, 7], { half: true }),
    percent('foir', 'FOIR: share of income for all EMIs', F.value, F.min, F.max, 5, [40, 50, 60], { more: true, hint: 'Fixed obligation to income ratio. Each lender sets its own.' }),
    rupees('co', 'Co-applicant\'s in-hand salary a month', 0, 0, 10000000, 5000, undefined, { more: true, hint: 'Counted in full, if the lender accepts a co-applicant.' }),
    rupees('want', 'Loan you need', 0, 0, 100000000, 50000, undefined, { more: true, hint: 'Optional. Enter it to see the shortfall and how to close it.' }),
  ],
  compute(v): Result {
    const x = asked(v), caseLine = `${rs(x.income)} a month in hand at ${pct(v.rate!)} over ${yrs(v.years!)}${withEmis(v)}`, b = byIncome(x), p = personalLoan(x);
    if (!b) return none(caseLine, 'These figures do not make a case. Check the salary.');
    if (!p) return none(caseLine, `Your existing EMIs leave no capacity for a new loan within ${pct(v.foir!)} of income.`);
    const g = v.want! > 0 ? gapOf(x, v.want!, p.loan) : undefined;
    return {
      caseLine,
      headline: { label: 'Eligible personal loan', value: short(p.loan) },
      figures: g ? [
        { label: 'Loan required', value: short(g.needed) }, { label: 'Eligibility shortfall', value: short(g.shortfall), tone: 'bad' },
        { label: 'EMI gap a month', value: rs(g.emiGap) }, { label: 'Extra income needed', value: `${rs(g.extraIncome)}/mo` },
      ] : [
        { label: 'Maximum monthly EMI', value: rs(p.emi) }, { label: 'Multiple of monthly income', value: multiple(p.timesPay) },
        { label: 'Loan lost per ₹1,000 of EMI', value: rs(p.perThousand) }, { label: 'Total interest', value: short(p.interest) },
      ],
      split: g ? [{ label: 'Eligible loan', value: p.loan, shown: short(p.loan) }, { label: 'Shortfall', value: g.shortfall, shown: short(g.shortfall) }]
        : [{ label: 'Loan', value: p.loan, shown: short(p.loan) }, { label: 'Total interest', value: p.interest, shown: short(p.interest) }],
      insight: g ? `Your income supports an EMI of ${rs(p.room)}. A ${short(g.needed)} loan needs ${rs(g.emiNeeded)}.`
        : v.want! > 0 ? `You qualify for the ${short(v.want!)} you need.`
        : v.other! > 0 ? `Closing your existing EMIs would raise the loan by about ${short(v.other! * p.perRupee)}.` : `Every ₹1,000 of existing EMI would lower this loan by ${rs(p.perThousand)}.`,
      working: [
        { title: 'Income limit (FOIR)', lines: [
          { label: 'In-hand salary a month', value: rs(v.salary!) },
          ...(v.co! > 0 ? [{ op: '+' as const, label: 'Co-applicant\'s salary', value: rs(v.co!) }, { op: '=' as const, label: 'Income considered', value: rs(x.income) }] : []),
          { op: '×', label: 'FOIR', value: pct(v.foir!) },
          { op: '=', label: 'Room for all EMIs', value: rs(p.share) },
          { op: '−', label: 'Existing EMIs', value: rs(v.other!) },
          { op: '=', label: 'Room for a new EMI', value: rs(p.room) },
        ] },
        { title: 'Eligible personal loan', lines: [
          { label: 'Room for a new EMI', value: rs(p.room) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${pct(v.rate!)} a year over ${yrs(v.years!)}`, value: p.perRupee.toFixed(4) },
          { op: '=', label: 'Eligible personal loan', note: 'rounded down to the thousand', value: rs(p.loan) },
        ] },
        { title: 'Total repayment', lines: [
          { label: 'Loan', value: rs(p.loan) }, { op: '+', label: 'Interest', note: `EMI of ${rs(p.emi)}`, value: rs(p.interest) }, { op: '=', label: 'Total paid', value: rs(p.loan + p.interest) },
        ] },
        ...(g ? [{ title: 'Extra income needed', lines: [
          { label: `EMI on ${short(g.needed)}`, value: rs(g.emiNeeded) },
          { op: '−' as const, label: 'Room for a new EMI', value: rs(g.emiNeeded - g.emiGap) },
          { op: '=' as const, label: 'EMI gap', value: rs(g.emiGap) },
          { op: '÷' as const, label: 'FOIR', value: pct(v.foir!) },
          { op: '=' as const, label: 'Extra income needed a month', value: rs(g.extraIncome) },
        ] }] : []),
      ],
      years: loanYears(p.loan, p.schedule),
    };
  },
  gap(v) {
    const x = asked(v), p = personalLoan(x), g = p && v.want! > 0 ? gapOf(x, v.want!, p.loan) : undefined;
    if (!p || !g) return '';
    const m = v.years! < LONGEST ? monthsFor(g.needed, p.room, v.rate!, LONGEST * 12) : undefined;
    return bridge(short(g.shortfall), `You need ${short(g.needed)} and are eligible for ${short(p.loan)}. Choose one option, or combine them.`, [
      ['Add an earning co-applicant', `${rs(g.extraIncome)}/month`, `A spouse or parent with at least this in-hand income covers the full ${short(g.needed)} at ${pct(v.foir!)} FOIR.`],
      ['Take a longer tenure', m ? span(m) : 'Not enough alone', m ? `Over ${span(m)}, the EMI on ${short(g.needed)} fits your income. The total interest rises.` : `Even over ${yrs(LONGEST)}, the EMI on ${short(g.needed)} is above your ${rs(p.room)} limit.`],
      v.other! > 0 ? ['Close an existing loan', `${rs(Math.min(v.other!, g.emiGap))}/month less EMI`, g.emiGap <= v.other! ? `Bringing existing EMIs down by this much frees the room this loan needs.` : `Closing every existing EMI helps, but still leaves an EMI gap of ${rs(g.emiGap - v.other!)}.`]
        : ['Borrow less', short(p.loan), `This is the largest loan your present income supports at ${pct(v.rate!)} over ${yrs(v.years!)}.`],
    ]);
  },
  title: () => 'Personal Loan Eligibility Calculator Based on Salary (FOIR)',
  description: (r) => `${r.caseLine.split(' at ')[0]} qualifies for a personal loan of up to ${r.headline.value}. Check your maximum EMI, the effect of existing EMIs and any shortfall.`,
  capsule: (r, v) => `Personal loan eligibility depends on how much EMI your salary can support after existing EMIs. At ${pct(v.foir!)} FOIR, an in-hand income of ${rs(v.salary! + v.co!)} a month${v.other! > 0 ? ` with ${rs(v.other!)} of existing EMIs` : ''} supports a loan of ${r.headline.value} at ${pct(v.rate!)} over ${yrs(v.years!)}. ${r.figures[1]!.tone ? `That is ${r.figures[1]!.value} short of the ${r.figures[0]!.value} you need.` : `The EMI is ${r.figures[0]!.value}, and the total interest is ${r.figures[3]!.value}.`}`,
  quick(v) {
    const loan = (salary: number, otherEmi: number) => byIncome({ ...asked(v), income: salary + v.co!, otherEmi })?.loan ?? 0;
    return {
      caption: `Personal loan by salary at ${pct(v.foir!)} FOIR`,
      head: ['In-hand salary a month', 'No existing EMI (₹)', '₹15,000 existing EMI (₹)'],
      rows: [30000, 50000, 75000, 100000, 150000, 200000].map((salary) => ({ cells: [rs(salary), plain(loan(salary, 0)), plain(loan(salary, 15000))], ...(byIncome({ ...asked(v), income: salary + v.co! })!.loan > 0 ? { set: { salary } } : {}) })),
      bar: 0,
      note: `Loan at ${pct(v.rate!)} over ${yrs(v.years!)}${v.co! > 0 ? `, with a co-applicant earning ${rs(v.co!)} a month` : ''}. Tap a salary to load it with your own existing EMIs.`,
    };
  },
  conventions: [
    `FOIR opens at ${pct(F.value)}, an indicative lender practice. Lenders set their own share, commonly ${pct(F.min)} to ${pct(F.max)}, and many also cap the loan at a multiple of salary.`,
    'Income is net pay credited to your bank account. Bonus, overtime and reimbursements are left out.',
    'The loan is rounded down to the thousand, and the EMI is rounded up to the rupee.',
    'Credit score, employer, age and job stability also decide approval. They are not part of this estimate.',
    '11.5% is an example rate. Processing fees and insurance are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 61 and 66 (the 50% cap on EMIs that applies to microfinance loans)', href: LENDING_READ.household.url, date: LENDING_READ.household.read },
    { label: 'RBI, Key Facts Statement for Loans & Advances, RBI/2024-25/18 (what a lender must disclose before you sign)', href: LENDING_READ.kfs.url, date: LENDING_READ.kfs.read },
  ],
  checked: '2026-12-28',
  related: ['personal-loan-emi-calculator', 'apr-calculator', 'home-loan-eligibility-calculator', 'gold-loan-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]}: a loan of ${r.headline.value}`,
};
export default spec;
