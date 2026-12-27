import type { Result, Spec, Values } from '../kit/types';
import { CHARGES, FOIR, LTV, MAX_YEARS, OPENING_RATE, RENT, RETIRE_AGE, caseForSalary, incomeOf, loanInReach, shortfallOf, type EligibilityIn } from '../../engine/home-loan';
import { pct, rs, short, yrs } from '../kit/format';
import { number, percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const BASE = { rate: OPENING_RATE.value, years: MAX_YEARS, foir: FOIR.value, other: 0 };
// RBI's bands in words, from the data file, so the page cannot drift from it.
const BANDS = LTV.bands.map((b, i, all) => {
  const below = all[i - 1]?.upTo;
  return `${b.pct}% for a loan ${b.upTo === undefined ? `above ${short(below!)}` : below === undefined ? `up to ${short(b.upTo)}` : `above ${short(below)} and up to ${short(b.upTo)}`}`;
}).join(', ');
/** How many rupees of loan go with each rupee of cash where a bank lends `pct` of the price: 80% lent is 4 to 1. */
const times = (pct: number) => { const k = pct / (100 - pct); return Number.isInteger(k) ? String(k) : k.toFixed(2); };
/** The case in the boxes, as the engine asks it. */
const asked = (v: Values): EligibilityIn => ({ salary: v.salary!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, value: v.value!, down: v.down!, age: v.age!, rent: v.rent!, rentPct: v.rentPct! });
const at = (v: Values) => loanInReach(asked(v));
const cashOf = (v: Values) => (v.down! > 0 ? `${short(v.down!)} down payment` : 'no down payment');
/** Ready salaries, each with its loan and the least-priced home a bank may lend the whole of that loan on, the rest of the price as down
 * payment. EMIs already paid take their share of a salary first; where they leave most of the usual list with no room for a new EMI, the
 * list starts above the salary those EMIs alone use up. */
const MOST = 500000000;
const READY = (v: Values) => {
  const on = { foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, rent: v.rent!, rentPct: v.rentPct! };
  const rows = (salaries: number[]) => salaries.flatMap((salary) => { const c = salary <= 10000000 ? caseForSalary(salary, on) : undefined; return c && c.x.value >= 500000 && c.x.value <= MOST ? [c] : []; });
  const usual = rows([50000, 60000, 75000, 100000, 125000, 150000, 200000]);
  if (usual.length >= 4) return usual;
  const need = (v.other! * 100) / v.foir!, round = (x: number) => { const unit = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.ceil(x / unit) * unit; };
  return rows([...new Set([1.25, 1.5, 2, 3, 5].map((k) => round(Math.max(need, 50000) * k)))]);
};

const spec: Spec = {
  slug: 'home-loan-eligibility-calculator',
  group: 'loans',
  rank: 3,
  name: 'Home loan eligibility',
  h1: 'Home loan eligibility calculator, based on salary',
  lede: 'Loan by income, RBI limit and down payment.',
  fields: [
    rupees('salary', 'In-hand salary a month', 50000, 10000, 10000000, 5000, [30000, 50000, 75000, 100000]),
    rupees('value', 'Home price', 6000000, 500000, 500000000, 100000, [5000000, 6000000, 7500000], { half: true, hint: 'Excluding stamp duty and registration.' }),
    rupees('down', 'Down payment', 1200000, 0, 500000000, 50000, [1000000, 1200000, 1500000], { half: true, hint: 'The cash you have ready for the home, apart from stamp duty and registration.' }),
    rupees('other', 'Existing EMIs a month', 0, 0, 5000000, 1000, undefined, { slide: [0, 200000] }),
    percent('rate', 'Interest rate a year', BASE.rate, 5, 20, 0.05, [8, 8.45, 9, 9.5], { more: true, hint: 'Opens at the average rate on new bank loans in October 2026. Enter the rate you are offered.' }),
    years('years', 'Loan tenure', BASE.years, 1, MAX_YEARS, [15, 20, 25, 30], { more: true }),
    percent('foir', 'FOIR: share of income for all EMIs', BASE.foir, FOIR.min, FOIR.max, 5, [40, 50, 60, 70], { more: true, hint: 'Fixed obligation to income ratio. Each lender sets its own, often lower on smaller salaries.' }),
    rupees('rent', 'Expected monthly rent from this property', 0, 0, 5000000, 1000, undefined, { more: true, hint: 'Only if you, or a co-applicant (spouse, father or mother), already own a house, so this one can be let out.' }),
    percent('rentPct', 'Share of rent the bank counts', RENT.pct, 0, 100, 5, [50, 60, 75], { more: true, hint: `Indicative lender policy, typically ${RENT.min}% to ${RENT.max}%. Check with your lender.` }),
    number('age', 'Your age', 30, 18, 70, 1, 'years', undefined, { more: true, hint: 'Used only to show your age at the last EMI.' }),
  ],
  compute(v) {
    const caseLine = `${rs(v.salary!)} a month in hand, a ${short(v.value!)} home, ${cashOf(v)}`;
    const a = at(v);
    if (!a) return none(caseLine, 'These figures do not make a case. Check the salary and the home price.');
    if (a.loan <= 0 || !a.schedule) {
      if (a.bySalary <= 0) return none(caseLine, `Your existing EMIs use up the full ${pct(v.foir!)} of income allowed for EMIs, so there is no capacity for a new loan.`);
      if (a.byCash <= 0) return none(caseLine, `Banks cannot finance the full price of a home. For this ${short(v.value!)} home you need a down payment of at least ${short(a.cashNeeded)}.`);
      return none(caseLine, 'No loan can be calculated from these figures. Check the home price.');
    }
    const s = a.schedule, gap = shortfallOf(asked(v), a), needed = Math.max(0, v.value! - v.down!), income = incomeOf(asked(v)), counted = income - v.salary!;
    const by = { salary: 'income', rbi: 'RBI LTV', cash: 'down payment', none: '' }[a.sets], buyer = pct(100 - a.cashPct);
    const says = !gap
      ? needed > 0 ? `You qualify for the ${short(needed)} this home needs.${a.loan > needed ? ` You could borrow up to ${short(a.loan)}, limited by your ${by === 'RBI LTV' ? 'RBI LTV limit' : by}.` : ''}` : 'Your down payment covers the full price, so this home needs no loan.'
      : a.sets === 'salary'
        ? `At ${pct(v.foir!)} FOIR your income supports an EMI of ${rs(a.room)}, but a ${short(gap.target)} loan needs ${rs(gap.emiNeeded)}. See how to bridge the gap below.`
        : `Your down payment limits this loan. With ${short(gap.moreCash)} more cash, the loan on this home can go up to ${short(a.byHome)}. See the options below.`;
    const old = a.pastRetire ? ` The last EMI falls at age ${a.ageAtEnd}, past the usual retirement age of ${RETIRE_AGE}.` : '';
    return {
      caseLine,
      headline: { label: `Eligible home loan (limited by ${by})`, brief: 'Eligible loan', value: short(a.loan) },
      figures: gap ? [
        { label: 'Loan required', value: short(gap.loanNeeded) },
        { label: 'Eligibility shortfall', value: short(gap.shortfall), tone: 'bad' },
        ...(gap.emiGap > 0 ? [{ label: 'EMI gap a month', value: rs(gap.emiGap) }, { label: 'Extra income needed', value: `${rs(gap.extraIncomeNeeded)}/mo` }]
          : [{ label: 'More cash needed', value: short(gap.moreCash) }, { label: 'EMI', value: rs(a.emi) }]),
      ] : [
        { label: 'EMI', value: rs(a.emi) },
        { label: 'Loan required', value: short(needed) },
        { label: 'Total interest', value: short(a.interest) },
      ],
      // The price in parts: the loan, the cash, and what neither covers.
      split: gap
        ? [{ label: 'Eligible loan', value: a.loan, shown: short(a.loan) }, { label: 'Down payment', value: v.down!, shown: short(v.down!) }, { label: 'Shortfall', value: gap.shortfall, shown: short(gap.shortfall) }]
        : [{ label: 'Eligible loan', value: a.loan, shown: short(a.loan) }, { label: 'Down payment', value: a.downNeeded, shown: short(a.downNeeded) }],
      insight: says + old,
      working: [
        { title: 'Income limit (FOIR)', lines: [
          { label: 'In-hand salary a month', value: rs(v.salary!) },
          ...(counted > 0 ? [{ op: '+' as const, label: 'Expected rent counted', note: `${pct(v.rentPct!)} of ${rs(v.rent!)}`, value: rs(counted) }, { op: '=' as const, label: 'Income considered', value: rs(income) }] : []),
          { op: '×', label: 'FOIR', value: pct(v.foir!) },
          { op: '=', label: 'Max monthly EMI', value: rs(a.share) },
          { op: '−', label: 'Existing EMIs', value: rs(v.other!) },
          { op: '=', label: 'Available EMI capacity', value: rs(a.room) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${pct(v.rate!)} a year over ${yrs(v.years!)}`, value: a.perRupee.toFixed(4) },
          { op: '=', label: 'Income limit (FOIR)', note: 'rounded down to the thousand', value: rs(a.bySalary) },
        ] },
        { title: 'RBI LTV limit', lines: [
          { label: 'Home price', value: rs(v.value!) },
          { op: '×', label: 'Loan-to-value ratio allowed', value: pct(a.rbiPct) },
          ...(a.rbiTop ? [{ op: '=' as const, label: `${a.rbiPct}% of the price`, value: rs(a.rbiShare) }, { label: `${a.rbiPct}% applies to loans up to`, value: rs(a.rbiTop) }] : []),
          { op: '=', label: 'RBI LTV limit', note: 'rounded down to the thousand', value: rs(a.byRbi) },
        ] },
        { title: 'Down-payment limit', lines: [
          { label: 'Down payment', value: rs(v.down!) },
          { op: '×', label: 'Loan per ₹1 of down payment', note: `bank ${pct(a.cashPct)}, buyer ${buyer}`, value: times(a.cashPct) },
          ...(a.cashTop !== undefined ? [{ op: '=' as const, label: `Loan at ${a.cashPct}% LTV`, value: rs(a.cashShare) }, { label: `${a.cashPct}% applies to loans up to`, value: rs(a.cashTop) }] : []),
          { op: '=', label: 'Down-payment limit', note: 'rounded down to the thousand', value: rs(a.byCash) },
        ] },
        { title: 'Eligible loan amount', lines: [
          { label: 'Income limit (FOIR)', value: rs(a.bySalary) },
          { label: 'RBI LTV limit', value: rs(a.byRbi) },
          { label: 'Down-payment limit', value: rs(a.byCash) },
          { op: '=', label: 'Eligible loan amount', note: 'the lowest of the three', value: rs(a.loan) },
        ] },
        ...(gap ? [{ title: 'Eligibility shortfall', lines: [
          { label: 'Home price', value: rs(v.value!) },
          { op: '−' as const, label: 'Down payment', value: rs(v.down!) },
          { op: '=' as const, label: 'Loan required', value: rs(gap.loanNeeded) },
          { op: '−' as const, label: 'Eligible loan amount', value: rs(a.loan) },
          { op: '=' as const, label: 'Eligibility shortfall', value: rs(gap.shortfall) },
        ] }] : []),
        ...(gap && gap.emiGap > 0 ? [{ title: 'Extra income needed', lines: [
          { label: `EMI on ${short(gap.target)}`, note: gap.target < gap.loanNeeded ? 'the most RBI allows on this home' : undefined, value: rs(gap.emiNeeded) },
          { op: '−' as const, label: 'Available EMI capacity', value: rs(gap.emiNeeded - gap.emiGap) },
          { op: '=' as const, label: 'EMI gap', value: rs(gap.emiGap) },
          { op: '÷' as const, label: 'FOIR', value: pct(v.foir!) },
          { op: '=' as const, label: 'Extra income needed a month', value: rs(gap.extraIncomeNeeded) },
        ] }] : []),
      ],
      years: {
        head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(a.loan).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(a.loan).slice(1), rs(a.interest).slice(1), '0'],
      },
    };
  },
  gap(v) {
    const x = asked(v), a = at(v), g = a && a.loan > 0 ? shortfallOf(x, a) : undefined;
    if (!a || !g) return '';
    const way = (n: number, name: string, figure: string, says: string) => `<li><small>${n}. ${name}</small><b>${figure}</b><span>${says}</span></li>`;
    const all = g.target === g.loanNeeded, foir = pct(v.foir!), more = all ? '' : ` RBI's LTV limit caps the loan on this home at ${short(g.target)}, so you also need ${short(g.loanNeeded - g.target)} more cash.`;
    return `<h2>How to bridge this ${short(g.shortfall)} gap</h2><p>This ${short(v.value!)} home needs a loan of ${short(g.loanNeeded)}. You are eligible for ${short(a.loan)}. Choose one option, or combine them.</p><ol>`
      + way(1, 'Increase the down payment', `${short(g.moreCash)} more cash`, `A total down payment of ${short(g.totalDown)} buys this home with a ${short(a.byHome)} loan.`)
      + way(2, 'Lower the property budget', `Up to ${short(g.maxHomeWithCash)}`, `A ${short(a.loan)} loan plus your ${short(v.down!)} buys a home at this price, excluding stamp duty and registration.`)
      + (g.emiGap > 0
        ? way(3, 'Add an earning co-applicant', `${rs(g.extraIncomeNeeded)}/month`, `A spouse, parent or earning family member with at least this net income, at ${foir} FOIR, covers the ${all ? 'full ' : ''}${short(g.target)} loan.${more}`)
          + way(4, 'Include expected rent', g.rentNeeded ? `${rs(g.rentNeeded)}/month rent` : 'Rent from this home', `Banks may count ${RENT.min}% to ${RENT.max}% of the market rent from this home as income, per lender policy, if you or a co-applicant (spouse, father or mother) already own a house. ${g.rentNeeded ? `At ${pct(v.rentPct!)}, this ${v.rent! > 0 ? 'extra ' : ''}rent covers the ${all ? 'gap' : `income for ${short(g.target)}`}.` : ''} Test it under More options.`)
        : way(3, 'Add an earning co-applicant', 'Not needed for income', `Your income already supports ${short(g.target)}. A co-applicant helps here only by adding to the down payment.`)
          + way(4, 'Include expected rent', 'Not needed for income', `Rent adds to income, which is already enough. Banks may count ${RENT.min}% to ${RENT.max}% of it, per lender policy, if you or a co-applicant already own a house.`))
      + '</ol>';
  },
  title: () => 'Home Loan Eligibility Calculator Based on Salary (RBI LTV)',
  description: (r) => `${r.caseLine.split(' in hand')[0]} in hand qualifies for a ${r.headline.value} home loan. Check your loan by FOIR and RBI LTV, the shortfall, and 4 ways to bridge it.`,
  capsule: (r, v) => `Your home loan eligibility is the lowest of three limits: your income at the lender's FOIR, RBI's loan-to-value cap, and your down payment. On ${rs(v.salary!)} a month in hand, for a ${short(v.value!)} home with ${cashOf(v)}, you are eligible for ${r.headline.value}${/shortfall/.test(r.figures[1]!.label) ? `, against ${r.figures[0]!.value} required: a shortfall of ${r.figures[1]!.value}` : ''}.`,
  quick(v) {
    // Each row is a whole case: the salary, the home and the cash it needs, so a tap sets all three.
    return {
      caption: `Home loan eligibility by salary at ${pct(v.foir!)} FOIR`,
      head: ['In-hand salary a month', 'Eligible loan (₹)', 'RBI LTV (%)', 'Home price (₹)', 'Down payment (₹)'],
      rows: READY(v).map(({ x, a }) => ({ cells: [rs(x.salary), rs(a.loan).slice(1), String(a.rbiPct), rs(x.value).slice(1), rs(x.down).slice(1)], set: { salary: x.salary, value: x.value, down: x.down } })),
      bar: 0,
      note: `At ${pct(v.rate!)} over ${yrs(v.years!)}${v.other! > 0 ? `, with existing EMIs of ${rs(v.other!)} a month` : ', with no existing EMIs'}. RBI caps the loan at ${BANDS}. The home price is the lowest on which a bank can lend the full loan. Tap a salary to load that case.`,
    };
  },
  conventions: [
    'Eligibility is the lowest of the income limit, RBI\'s LTV limit and the down-payment limit, each rounded down to the thousand.',
    `FOIR opens at ${pct(FOIR.value)} and the rate at ${pct(OPENING_RATE.value)}, the average on all new rupee bank loans in October 2026 (RBI). Neither is any lender's offer; enter your own.`,
    `Expected rent is ₹0 unless you enter it. The ${pct(RENT.pct)} counted is an indicative lender practice, not a rule.`,
    `RBI's limit applies to the price without stamp duty and registration. The exception for homes up to ${short(CHARGES.upTo)} is not included.`,
    'Bonus, credit score, processing fees and insurance are not considered. The EMI and yearly schedule are for the eligible loan.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 111 and 113 (the share of a home\'s value a bank may lend, and the charges left out of the value)', href: LTV.url, date: LTV.read },
    { label: 'RBI press release, Lending and Deposit Rates of Scheduled Commercial Banks, November 2026 (the rate the page opens at)', href: OPENING_RATE.url, date: OPENING_RATE.read },
  ],
  related: ['home-loan-emi-calculator', 'loan-amount-calculator', 'emi-calculator', 'loan-prepayment-calculator'],
  card: (r) => `${r.caseLine.split(', ')[0]}: a loan of ${r.headline.value}`,
};
export default spec;
