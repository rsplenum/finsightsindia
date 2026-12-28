import type { Result, Spec, Values } from '../kit/types';
import { LENDING, byIncome, carLoan, incomeFor, type CarIn } from '../../engine/borrowing';
import { sources as LENDING_READ } from '../../engine/data/lending.json';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';
import { bridge, loanYears, none, plain } from '../kit/lending';

const F = LENDING.foir.car, L = LENDING.carLtv;
const asked = (v: Values): CarIn => ({ income: v.salary!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, months: v.years! * 12, price: v.price!, cash: v.cash!, ltvPct: v.ltv! });
const cashOf = (v: Values) => (v.cash! > 0 ? `${short(v.cash!)} down payment` : 'no down payment');

const spec: Spec = {
  slug: 'car-loan-eligibility-calculator',
  group: 'loans',
  rank: 8,
  name: 'Car loan eligibility',
  h1: 'Car loan eligibility and down payment calculator',
  lede: 'Loan by salary, on-road price and lender LTV.',
  fields: [
    rupees('salary', 'In-hand salary a month', 85000, 10000, 10000000, 5000, [40000, 60000, 85000, 125000]),
    rupees('price', 'On-road car price', 1200000, 100000, 100000000, 50000, [600000, 1000000, 1200000, 2000000], { hint: 'Ex-showroom price with registration, road tax and insurance.' }),
    rupees('cash', 'Cash for the down payment', 200000, 0, 100000000, 10000, [100000, 200000, 300000, 500000]),
    rupees('other', 'Existing EMIs a month', 0, 0, 5000000, 1000, undefined, { slide: [0, 200000], slim: 'list' }),
    percent('rate', 'Interest rate', 9.2, 1, 30, 0.05, [8.5, 9.2, 10, 12], { more: true, half: true }),
    years('years', 'Loan tenure', 5, 1, 8, [3, 5, 7, 8], { more: true, half: true }),
    percent('ltv', 'Share of the on-road price financed (LTV)', L.pct, L.min, L.max, 1, [80, 85, 90, 100], { more: true, hint: 'Lender policy. Some lend up to 100% of the ex-showroom price, which excludes tax and insurance.' }),
    percent('foir', 'FOIR: share of income for all EMIs', F.value, F.min, F.max, 5, [40, 50, 60], { more: true, hint: 'Fixed obligation to income ratio. Each lender sets its own.' }),
  ],
  compute(v): Result {
    const caseLine = `${rs(v.salary!)} a month in hand, a ${short(v.price!)} car, ${cashOf(v)}`, c = carLoan(asked(v));
    if (!c) return none(caseLine, 'These figures do not make a case. Check the salary and the car price.');
    if (c.room <= 0) return none(caseLine, `Your existing EMIs leave no capacity for a new loan within ${pct(v.foir!)} of income.`);
    if (c.eligible <= 0) return none(caseLine, 'The EMI capacity left is too small for a car loan. Check the salary and existing EMIs.');
    const g = c.gap, s = c.schedule, byIncomeOnly = c.sets === 'income', part = Math.min(v.cash!, v.price!);
    return {
      caseLine,
      headline: { label: `Eligible car loan (limited by ${byIncomeOnly ? 'income' : 'LTV'})`, brief: 'Eligible loan', value: short(c.eligible) },
      figures: g ? [
        { label: 'Loan required', value: short(g.needed) }, { label: 'Eligibility shortfall', value: short(g.shortfall), tone: 'bad' },
        ...(g.emiGap > 0 ? [{ label: 'EMI gap a month', value: rs(g.emiGap) }, { label: 'Extra income needed', value: `${rs(g.extraIncome)}/mo` }]
          : [{ label: 'More cash needed', value: short(c.moreCash) }, { label: 'EMI', value: rs(s?.first ?? 0) }]),
      ] : [
        { label: 'Loan required', value: short(c.needed) }, { label: 'EMI', value: rs(s?.first ?? 0) },
        { label: 'Total interest', value: short(s?.interest ?? 0) }, { label: 'Minimum down payment', value: short(v.price! - c.byPrice) },
      ],
      // The price in parts: the loan, the cash, and what neither covers.
      split: g ? [{ label: 'Eligible loan', value: c.taken, shown: short(c.taken) }, { label: 'Down payment', value: part, shown: short(part) }, { label: 'Shortfall', value: g.shortfall, shown: short(g.shortfall) }]
        : [{ label: 'Loan', value: c.taken, shown: short(c.taken) }, { label: 'Down payment', value: part, shown: short(part) }],
      insight: !g ? c.needed > 0 ? `You qualify for the ${short(c.needed)} this car needs. With it, your EMIs take ${pct((((s?.first ?? 0) + v.other!) / v.salary!) * 100, 1)} of your salary.` : 'Your cash covers the full price, so this car needs no loan.'
        : byIncomeOnly ? `Your income supports an EMI of ${rs(c.room)}. A ${short(g.target)} loan needs ${rs(g.emiNeeded)}.`
        : `The lender finances ${pct(v.ltv!)} of the price. You need ${short(c.moreCash)} more cash.`,
      working: [
        { title: 'Income limit (FOIR)', lines: [
          { label: 'In-hand salary a month', value: rs(v.salary!) },
          { op: '×', label: 'FOIR', value: pct(v.foir!) },
          { op: '=', label: 'Room for all EMIs', value: rs(c.share) },
          { op: '−', label: 'Existing EMIs', value: rs(v.other!) },
          { op: '=', label: 'Room for a new EMI', value: rs(c.room) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${pct(v.rate!)} a year over ${yrs(v.years!)}`, value: c.perRupee.toFixed(4) },
          { op: '=', label: 'Income limit (FOIR)', note: 'rounded down to the thousand', value: rs(c.loan) },
        ] },
        { title: 'LTV limit', lines: [
          { label: 'On-road car price', value: rs(v.price!) }, { op: '×', label: 'Share the lender finances', value: pct(v.ltv!) },
          { op: '=', label: 'LTV limit', note: 'rounded down to the thousand', value: rs(c.byPrice) },
        ] },
        { title: 'Eligible loan amount', lines: [
          { label: 'Income limit (FOIR)', value: rs(c.loan) }, { label: 'LTV limit', value: rs(c.byPrice) },
          { op: '=', label: 'Eligible loan amount', note: 'the lower of the two', value: rs(c.eligible) },
        ] },
        { title: 'Loan required', lines: v.cash! > v.price! ? [{ label: 'On-road car price', value: rs(v.price!) }, { op: '=', label: 'Loan required', note: 'your cash covers the price', value: rs(0) }] : [
          { label: 'On-road car price', value: rs(v.price!) }, { op: '−', label: 'Down payment', value: rs(v.cash!) }, { op: '=', label: 'Loan required', value: rs(c.needed) },
          ...(g ? [{ op: '−' as const, label: 'Eligible loan amount', value: rs(c.eligible) }, { op: '=' as const, label: 'Eligibility shortfall', value: rs(g.shortfall) }] : []),
        ] },
        ...(g && g.emiGap > 0 ? [{ title: 'Extra income needed', lines: [
          { label: `EMI on ${short(g.target)}`, note: g.target < g.needed ? 'the most the lender finances on this car' : undefined, value: rs(g.emiNeeded) },
          { op: '−' as const, label: 'Room for a new EMI', value: rs(g.emiNeeded - g.emiGap) },
          { op: '=' as const, label: 'EMI gap', value: rs(g.emiGap) },
          { op: '÷' as const, label: 'FOIR', value: pct(v.foir!) },
          { op: '=' as const, label: 'Extra income needed a month', value: rs(g.extraIncome) },
        ] }] : []),
      ],
      years: s ? loanYears(c.taken, s) : undefined,
    };
  },
  gap(v) {
    const c = carLoan(asked(v)), g = c?.gap;
    if (!c || !g || c.eligible <= 0) return '';
    const rest = g.needed - g.target;
    return bridge(short(g.shortfall), `This ${short(v.price!)} car needs a loan of ${short(g.needed)}. You are eligible for ${short(c.eligible)}. Choose one option, or combine them.`, [
      ['Increase the down payment', `${short(c.moreCash)} more cash`, `A total down payment of ${short(c.cashNeeded)} buys this car with a ${short(c.eligible)} loan.`],
      ['Choose a lower-priced car', c.budget > 0 ? `Up to ${short(c.budget)}` : 'Needs some cash first', c.budget > 0 ? `Your ${short(v.cash!)} and the loan you qualify for buy a car at this on-road price.` : `The lender finances ${pct(v.ltv!)} of any price, so the rest must come from you.`],
      g.emiGap > 0 ? ['Add an earning co-applicant', `${rs(g.extraIncome)}/month`, `In-hand income of at least this much covers the ${short(g.target)} loan at ${pct(v.foir!)} FOIR.${rest > 0 ? ` The lender's LTV limit still leaves ${short(rest)} to pay in cash.` : ''}`]
        : ['Add an earning co-applicant', 'Not needed for income', `Your income already supports ${short(g.target)}. The gap here is the down payment.`],
    ]);
  },
  title: () => 'Car Loan Eligibility & Down Payment Calculator by Salary',
  description: (r) => `${r.caseLine.split(' in hand')[0]} in hand qualifies for a car loan of up to ${r.headline.value}. Check the down payment, the EMI and any shortfall on your on-road price.`,
  capsule: (r, v) => `Car loan eligibility is the lower of two limits: the EMI your salary supports, and the share of the on-road price the lender finances. On ${rs(v.salary!)} a month in hand, for a ${short(v.price!)} car with ${cashOf(v)}, you are eligible for ${r.headline.value}${r.figures[1]!.tone ? `, against ${r.figures[0]!.value} required: a shortfall of ${r.figures[1]!.value}` : `, and need a loan of ${r.figures[0]!.value}`}.`,
  quick(v) {
    return {
      caption: `Down payment, EMI and salary needed by car price`,
      head: ['On-road price', 'Down payment (₹)', 'Loan (₹)', 'EMI (₹)', 'Salary needed (₹)'],
      rows: [600000, 1000000, 1500000, 2000000, 3000000].flatMap((price) => {
        const loan = Math.floor((price * v.ltv!) / 100 / 1000 + 1e-9) * 1000, emi = emiLoan({ amount: loan, ratePct: v.rate!, months: v.years! * 12 })?.first ?? 0, salary = Math.max(10000, Math.ceil(incomeFor(emi, v.foir!, v.other!) / 1000) * 1000);
        return salary <= 10000000 ? [{ cells: [short(price), plain(price - loan), plain(loan), plain(emi), plain(salary)], ...(byIncome({ ...asked(v), income: salary }) ? { set: { price, cash: price - loan, salary } } : {}) }] : [];
      }),
      bar: 0,
      note: `Minimum down payment of ${pct(100 - v.ltv!)}, at ${pct(v.rate!)} over ${yrs(v.years!)} and ${pct(v.foir!)} FOIR${v.other! > 0 ? `, with existing EMIs of ${rs(v.other!)}` : ''}. Tap a price to load that case.`,
    };
  },
  conventions: [
    `The ${pct(L.pct)} LTV and ${pct(F.value)} FOIR are indicative lender practices, not rules. Change them to your lender's figures.`,
    'The on-road price is used throughout. If your lender finances a share of the ex-showroom price, the down payment is higher.',
    'The EMI, interest and yearly schedule are for the loan you need, or the eligible loan where that is smaller.',
    'Credit score, the car\'s age and its resale value also affect approval. Processing fees are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 61 and 66 (the 50% cap on EMIs that applies to microfinance loans)', href: LENDING_READ.household.url, date: LENDING_READ.household.read },
    { label: 'RBI, Key Facts Statement for Loans & Advances, RBI/2024-25/18 (the APR and every charge, disclosed before you sign)', href: LENDING_READ.kfs.url, date: LENDING_READ.kfs.read },
  ],
  checked: '2026-12-28',
  related: ['car-loan-emi-calculator', 'personal-loan-eligibility-calculator', 'flat-vs-reducing-rate-calculator', 'home-loan-eligibility-calculator'],
  card: (r) => `${r.caseLine.split(', ').slice(0, 2).join(', ')}: a loan of ${r.headline.value}`,
};
export default spec;
