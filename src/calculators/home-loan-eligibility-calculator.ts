import type { Spec, Values } from '../kit/types';
import { CHARGES, FOIR, LTV, MAX_YEARS, OPENING_RATE, RENT, RETIRE_AGE, caseForSalary, incomeOf, loanInReach, shortfallOf, type EligibilityIn } from '../../engine/home-loan';
import { an, pct, rs, short, yrs } from '../kit/format';
import { number, percent, rupees, years } from '../kit/parts';
import { CHOOSE, bridge, incomeRule, loanYears, noRoom, none } from '../kit/lending';

const BASE = { rate: OPENING_RATE.value, years: MAX_YEARS, foir: FOIR.value, other: 0 };
// RBI's bands in words, from the data file, so the page cannot drift from it.
const BANDS = LTV.bands.map((b, i, all) => {
  const below = all[i - 1]?.upTo;
  return `${b.pct}% for a loan ${b.upTo === undefined ? `above ${short(below!)}` : below === undefined ? `up to ${short(b.upTo)}` : `above ${short(below)} and up to ${short(b.upTo)}`}`;
}).join(', ');
/** The names a figure has wherever the working prints it. */
const INCOME = 'Income limit (FOIR)', LIMIT = 'RBI LTV limit', CASH = 'Down-payment limit', LOAN = 'Eligible loan amount', SHORT = 'Eligibility shortfall', NEED = 'Loan required', PRICE = 'Price of the home';
/** How many rupees of loan go with each rupee of cash where a bank lends `pct` of the price: 80% lent is 4 to 1. */
const times = (pct: number) => { const k = pct / (100 - pct); return Number.isInteger(k) ? String(k) : k.toFixed(2); };
/** The case in the boxes, as the engine asks it. */
const asked = (v: Values): EligibilityIn => ({ salary: v.salary!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, value: v.value!, down: v.down!, age: v.age!, rent: v.rent!, rentPct: v.rentPct! });
const at = (v: Values) => loanInReach(asked(v));
const part = (label: string, value: number) => ({ label, value, shown: short(value) });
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
    rupees('salary', 'Monthly in-hand salary', 50000, 10000, 10000000, 5000, [30000, 50000, 75000, 100000]),
    rupees('value', 'Price of the home', 6000000, 500000, 500000000, 100000, [5000000, 6000000, 7500000, 10000000], { hint: 'Excluding stamp duty and registration.' }),
    rupees('down', 'Down payment', 1200000, 0, 500000000, 50000, [1000000, 1200000, 1500000, 2000000], { hint: 'The cash you have ready for the home, apart from stamp duty and registration.' }),
    rupees('other', 'Existing monthly EMIs', 0, 0, 5000000, 1000, undefined, { slide: [0, 200000], slim: true }),
    percent('rate', 'Interest rate p.a.', BASE.rate, 5, 20, 0.05, [8, 8.45, 9, 9.5], { more: true, half: true, hint: 'Opens at the average rate on new bank loans in October 2026. Enter the rate you are offered.' }),
    years('years', 'Loan tenure', BASE.years, 1, MAX_YEARS, [15, 20, 25, 30], { more: true, half: true }),
    percent('foir', 'FOIR: share of income for all EMIs', BASE.foir, FOIR.min, FOIR.max, 5, [40, 50, 60, 70], { more: true, hint: 'Fixed obligation to income ratio. Each lender sets its own, often lower on smaller salaries.' }),
    rupees('rent', 'Expected monthly rent from this property', 0, 0, 5000000, 1000, undefined, { more: true, hint: 'Only if you, or a co-applicant (spouse, father or mother), already own a house, so this one can be let out.' }),
    percent('rentPct', 'Share of rent the bank counts', RENT.pct, 0, 100, 5, [50, 60, 75], { more: true, hint: `Indicative lender policy, typically ${RENT.min}% to ${RENT.max}%. Check with your lender.` }),
    number('age', 'Your age', 30, 18, 70, 1, 'years', undefined, { more: true, hint: 'Used only to show your age at the last EMI.' }),
  ],
  compute(v) {
    const caseLine = `${rs(v.salary!)} per month in hand, ${an(short(v.value!))} home, ${cashOf(v)}`;
    const a = at(v);
    if (!a) return none(caseLine, 'These figures do not make a case. Check the salary and the price of the home.');
    if (a.loan <= 0 || !a.schedule) {
      if (a.bySalary <= 0) return none(caseLine, noRoom('Banks', v.foir!, a.share, v.other!));
      return none(caseLine, `RBI does not let a bank lend the full price of a home, so that the home still covers the loan if prices fall. The most you can borrow for this ${short(v.value!)} home is ${short(a.byHome)}, so you need a down payment of at least ${short(a.cashNeeded)}. Arrange this amount, or choose a lower-priced home.`);
    }
    const s = a.schedule, gap = shortfallOf(asked(v), a), needed = Math.max(0, v.value! - v.down!), income = incomeOf(asked(v)), counted = income - v.salary!;
    const by = { salary: 'income', rbi: 'RBI LTV', cash: 'down payment', none: '' }[a.sets], buyer = pct(100 - a.cashPct);
    const says = !gap
      ? needed > 0 ? `You qualify for the ${short(needed)} this home needs.${a.loan > needed ? ` You could borrow up to ${short(a.loan)}.` : ''}` : 'Your down payment covers the full price, so this home needs no loan.'
      : a.sets === 'salary'
        ? `Your income supports an EMI of ${rs(a.room)}. ${an(short(gap.target), 'A')} loan needs ${rs(gap.emiNeeded)}.`
        // At the top of a band RBI's limit can hold the loan although the cash would reach further.
        : a.sets === 'rbi' ? `RBI's limit on this home is ${short(a.loan)}, so you need ${short(gap.moreCash)} more cash.`
        : `Your down payment limits the loan. ${short(gap.moreCash)} more cash would raise it to ${short(a.byHome)}.`;
    const old = !a.pastRetire ? undefined : v.age! >= RETIRE_AGE ? `You repay until age ${a.ageAtEnd}, after salary usually stops. Show the bank a pension or other income.`
      : `You repay until age ${a.ageAtEnd}, but salary usually stops at ${RETIRE_AGE}. A shorter tenure ends the loan in time.`;
    return {
      caseLine,
      headline: { label: `Eligible home loan (limited by ${by})`, brief: 'Eligible loan', value: short(a.loan) },
      figures: gap ? [
        { label: NEED, value: short(gap.loanNeeded) },
        { label: SHORT, value: short(gap.shortfall), tone: 'bad' },
        ...(gap.emiGap > 0 ? [{ label: 'Monthly EMI gap', value: rs(gap.emiGap) }, { label: 'Extra income needed', value: `${rs(gap.extraIncomeNeeded)}/month` }]
          : [{ label: 'More cash needed', value: short(gap.moreCash) }, { label: 'EMI', value: rs(a.emi) }]),
      ] : [
        { label: 'EMI', value: rs(a.emi) },
        { label: NEED, value: short(needed) },
        { label: 'Total interest', value: short(a.interest) },
      ],
      // The price in parts: the loan, the cash, and what neither covers.
      split: gap
        ? [part('Eligible loan', a.loan), part('Down payment', v.down!), part('Shortfall', gap.shortfall)]
        : [part('Eligible loan', a.loan), part('Down payment', a.downNeeded)],
      insight: old ?? says,
      working: [
        { title: INCOME, lines: [
          { label: 'Monthly in-hand salary', value: rs(v.salary!) },
          ...(counted > 0 ? [{ op: '+' as const, label: 'Expected rent counted', note: `${pct(v.rentPct!)} of ${rs(v.rent!)}`, value: rs(counted) }, { op: '=' as const, label: 'Income considered', value: rs(income) }] : []),
          { op: '×', label: 'FOIR', value: pct(v.foir!) },
          { op: '=', label: 'Max EMI for all loans', value: rs(a.share) },
          { op: '−', label: 'Existing EMIs', value: rs(v.other!) },
          { op: '=', label: 'Available EMI capacity', value: rs(a.room) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${pct(v.rate!)} per year over ${yrs(v.years!)}`, value: a.perRupee.toFixed(4) },
          { op: '=', label: INCOME, note: 'rounded down to the thousand', value: rs(a.bySalary) },
        ] },
        { title: LIMIT, lines: [
          { label: PRICE, value: rs(v.value!) },
          { op: '×', label: 'Loan-to-value ratio allowed', value: pct(a.rbiPct) },
          ...(a.rbiTop ? [{ op: '=' as const, label: `${a.rbiPct}% of the price`, value: rs(a.rbiShare) }, { label: `${a.rbiPct}% applies to loans up to`, value: rs(a.rbiTop) }] : []),
          { op: '=', label: LIMIT, note: 'rounded down to the thousand', value: rs(a.byRbi) },
        ] },
        { title: CASH, lines: [
          { label: 'Down payment', value: rs(v.down!) },
          { op: '×', label: 'Loan per ₹1 of down payment', note: `bank ${pct(a.cashPct)}, buyer ${buyer}`, value: times(a.cashPct) },
          ...(a.cashTop !== undefined ? [{ op: '=' as const, label: `Loan at ${a.cashPct}% LTV`, value: rs(a.cashShare) }, { label: `${a.cashPct}% applies to loans up to`, value: rs(a.cashTop) }] : []),
          { op: '=', label: CASH, note: 'rounded down to the thousand', value: rs(a.byCash) },
        ] },
        { title: LOAN, lines: [
          { label: INCOME, value: rs(a.bySalary) },
          { label: LIMIT, value: rs(a.byRbi) },
          { label: CASH, value: rs(a.byCash) },
          { op: '=', label: LOAN, note: 'the lowest of the three', value: rs(a.loan) },
        ] },
        ...(gap ? [{ title: SHORT, lines: [
          { label: PRICE, value: rs(v.value!) },
          { op: '−' as const, label: 'Down payment', value: rs(v.down!) },
          { op: '=' as const, label: NEED, value: rs(gap.loanNeeded) },
          { op: '−' as const, label: LOAN, value: rs(a.loan) },
          { op: '=' as const, label: SHORT, value: rs(gap.shortfall) },
        ] }] : []),
        ...(gap && gap.emiGap > 0 ? [{ title: 'Extra income needed', lines: [
          { label: `EMI on ${short(gap.target)}`, note: gap.target < gap.loanNeeded ? 'the most RBI allows on this home' : undefined, value: rs(gap.emiNeeded) },
          { op: '−' as const, label: 'Available EMI capacity', value: rs(gap.emiNeeded - gap.emiGap) },
          { op: '=' as const, label: 'EMI gap', value: rs(gap.emiGap) },
          { op: '÷' as const, label: 'FOIR', value: pct(v.foir!) },
          { op: '=' as const, label: 'Extra monthly income needed', value: rs(gap.extraIncomeNeeded) },
        ] }] : []),
      ],
      years: loanYears(a.loan, s),
    };
  },
  gap(v) {
    const x = asked(v), a = at(v), g = a && a.loan > 0 ? shortfallOf(x, a) : undefined;
    if (!a || !g) return '';
    const all = g.target === g.loanNeeded, foir = pct(v.foir!);
    // The limit that decides the loan, why it is there, and what the limit that does not decide it would have allowed.
    const why = a.sets === 'salary' ? `${incomeRule('Banks', v.foir!, v.other!)} ${short(a.loan)}${a.byRbi > a.loan ? `, although RBI's limit would allow ${short(a.byRbi)} on this home` : ''}.`
      : `RBI lets a bank lend only a part of a home's value, so that the home still covers the loan if prices fall. You pay the rest from your own funds. ${a.sets === 'cash' ? `With ${an(short(v.down!))} down payment, this` : 'This'} limits your loan to ${short(a.loan)}${a.bySalary > a.loan ? `, although your income supports ${short(a.bySalary)}` : ''}.`;
    return bridge(short(g.shortfall), `${why} You need ${an(short(g.loanNeeded))} loan to buy this ${short(v.value!)} home, ${CHOOSE}`, [
      ['Increase the down payment', `${short(g.moreCash)} more cash`, `With a total down payment of ${short(g.totalDown)}, you need to borrow only the ${short(a.byHome)} you are eligible for.`],
      ['Lower the property budget', `Up to ${short(g.maxHomeWithCash)}`, `${an(short(a.loan), 'A')} loan plus your ${short(v.down!)} buys a home at this price. Stamp duty and registration are extra.`],
      ...(g.emiGap > 0 ? [['Add an earning co-applicant', `${rs(g.extraIncomeNeeded)}/month`, `A spouse, parent or other family member with at least this in-hand income can join the loan. The bank adds it to yours, so together you qualify for ${all ? 'the full ' : ''}${short(g.target)} at ${foir} FOIR.${all ? '' : ` RBI's limit on this home is ${short(g.target)}, so you also need ${short(g.loanNeeded - g.target)} more cash.`}`],
        ['Include expected rent', g.rentNeeded ? `${rs(g.rentNeeded)}/month rent` : 'Rent from this home', `Banks may count ${RENT.min}% to ${RENT.max}% of the rent this home could earn, to allow for vacancy and upkeep. You or a co-applicant must already own a house to live in, so that this one can be let out.${g.rentNeeded ? ` At ${pct(v.rentPct!)}, this ${v.rent! > 0 ? 'extra ' : ''}rent raises your income enough for ${short(g.target)}.` : ''} Test it under More options.`]] : [['Add a co-applicant or expected rent', 'Not needed for income', `Your income already supports ${short(a.bySalary)}, so more income would not raise the loan. A co-applicant helps here only by adding to the down payment.`]]) as [string, string, string][],
    ]);
  },
  title: () => 'Home Loan Eligibility Calculator Based on Salary (RBI LTV)',
  description: (r) => `${r.caseLine.split(' in hand')[0]} in hand qualifies for ${an(r.headline.value)} home loan. See which limit decides your loan: income (FOIR), RBI's LTV or down payment.`,
  quick(v) {
    // Each row is a whole case: the salary, the home and the cash it needs, so a tap sets all three.
    return {
      caption: `Home loan eligibility by salary at ${pct(v.foir!)} FOIR`,
      head: ['Monthly in-hand salary', 'Eligible loan (₹)', 'RBI LTV (%)', 'Price of the home (₹)', 'Down payment (₹)'],
      rows: READY(v).map(({ x, a }) => ({ cells: [rs(x.salary), rs(a.loan).slice(1), String(a.rbiPct), rs(x.value).slice(1), rs(x.down).slice(1)], set: { salary: x.salary, value: x.value, down: x.down } })),
      bar: 0,
      note: `At ${pct(v.rate!)} over ${yrs(v.years!)}${v.other! > 0 ? `, with existing EMIs of ${rs(v.other!)} per month` : ', with no existing EMIs'}. RBI caps the loan at ${BANDS}. The price shown is the lowest on which a bank can lend the full loan. Tap a salary to load that case.`,
    };
  },
  conventions: [
    'Eligibility is the lowest of the income limit, RBI\'s LTV limit and the down-payment limit, each rounded down to the thousand.',
    `FOIR opens at ${pct(FOIR.value)} and the rate at ${pct(OPENING_RATE.value)}, the average on all new rupee bank loans in October 2026 (RBI). Neither is any lender's offer; enter your own.`,
    `No expected rent is counted unless you enter it. The share counted, ${pct(RENT.pct)}, is an indicative lender practice, not a rule.`,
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
