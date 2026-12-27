import type { Result, Spec, Values } from '../kit/types';
import { CHARGES, FOIR, LTV, MAX_YEARS, OPENING_RATE, RETIRE_AGE, caseForSalary, cashCeiling, loanInReach, rbiCeiling } from '../../engine/home-loan';
import { loanFromEmi } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { number, percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const BASE = { rate: OPENING_RATE.value, years: MAX_YEARS, foir: FOIR.value, other: 0 };
// RBI's bands in words, from the data file, so the page cannot drift from it.
const BANDS = LTV.bands.map((b, i, all) => {
  const below = all[i - 1]?.upTo;
  return `${b.pct}% for a loan ${b.upTo === undefined ? `above ${short(below!)}` : below === undefined ? `up to ${short(b.upTo)}` : `above ${short(below)} and up to ${short(b.upTo)}`}`;
}).join(', ');
// The example the words use: a home whose 90% share passes the first band's top.
const EDGE = 3500000, edge = rbiCeiling(EDGE);
// The example of the cash as a limit: the opening cash, and the loan it can be the down payment for.
const CASH = 1200000, reach = cashCeiling(CASH)!;
/** How many rupees of loan go with each rupee of cash where a bank lends `pct` of the price: 80% lent is 4 to 1. */
const times = (pct: number) => { const k = pct / (100 - pct); return Number.isInteger(k) ? String(k) : k.toFixed(2); };
const per1000 = loanFromEmi({ emi: 1000, ratePct: BASE.rate, months: BASE.years * 12 });
/** The case in the boxes, at the salary typed or at another one: the answer card and the table of salaries are both this. */
const at = (v: Values, salary = v.salary!) => loanInReach({ salary, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, value: v.value!, down: v.down!, age: v.age! });
const cashOf = (v: Values) => (v.down! > 0 ? `${short(v.down!)} of cash` : 'no cash');
/** Ready salaries, each with the loan it carries and the least-priced home a bank may lend the whole of that loan on, the rest of the
 * price in cash. EMIs already paid take their share of a salary first; where they leave most of the usual list with no room for a new
 * EMI, the list starts above the salary those EMIs alone use up. */
const MOST = 500000000;
const READY = (v: Values) => {
  const on = { foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years! };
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
  lede: 'The home loan your salary, the home\'s price and your cash allow, and which of the three set it.',
  fields: [
    rupees('salary', 'In-hand salary a month', 50000, 10000, 10000000, 5000, [30000, 50000, 75000, 100000, 200000]),
    rupees('value', 'Price of the home', 6000000, 500000, 500000000, 100000, [3000000, 5000000, 7500000, 10000000], { hint: 'Without stamp duty and registration.' }),
    rupees('down', 'Cash you have for the down payment', CASH, 0, 500000000, 50000),
    rupees('other', 'EMIs you already pay each month', 0, 0, 5000000, 1000, undefined, { slide: [0, 200000] }),
    percent('rate', 'Interest rate a year', BASE.rate, 5, 20, 0.05, [8, 8.45, 9, 9.5], { more: true, hint: 'Opens at the average rate on new bank loans in October 2026. Type the rate you are offered.' }),
    years('years', 'Loan tenure', BASE.years, 1, MAX_YEARS, [10, 15, 20, 25, 30], { more: true }),
    percent('foir', 'Share of salary all EMIs may take', BASE.foir, FOIR.min, FOIR.max, 5, [40, 50, 60, 70], { more: true, hint: 'Lenders call this FOIR. Each sets its own, often lower on a smaller salary.' }),
    number('age', 'Your age', 30, 18, 70, 1, 'years', undefined, { more: true, hint: 'Used only to say how old you are at the last EMI.' }),
  ],
  compute(v) {
    const caseLine = `${rs(v.salary!)} a month in hand, a ${short(v.value!)} home, ${cashOf(v)}`;
    const a = at(v);
    if (!a) return none(caseLine, 'These figures do not make a case. Check the salary and the price of the home.');
    if (a.loan <= 0 || !a.schedule) {
      if (a.bySalary <= 0) return none(caseLine, `The EMIs you already pay take the whole ${pct(v.foir!)} of your salary that this page allows for EMIs, so there is no room for a new one.`);
      if (a.byCash <= 0) return none(caseLine, `A bank may not lend the whole price of a home, so with no cash there is no loan. This ${short(v.value!)} home needs at least ${short(a.cashNeeded)} of cash.`);
      return none(caseLine, 'No loan can be worked from these figures. Check the price of the home.');
    }
    const s = a.schedule;
    const have = cashOf(v), buyer = pct(100 - a.cashPct);
    const byCash = `your cash could be the down payment for a loan of ${short(a.byCash)}`;
    const others = a.sets === 'salary'
      ? `Your salary sets this loan. RBI's limit would allow ${short(a.byRbi)} on this home, and ${byCash}.`
      : a.sets === 'rbi'
        ? `RBI's limit sets this loan: ${a.rbiTop ? `${a.rbiPct}% of the price is allowed only on loans up to ${short(a.rbiTop)}, so that is the most a bank may lend here` : `a bank may lend ${a.rbiPct}% of this home's price`}. Your salary could carry ${short(a.bySalary)}, and ${byCash}.`
        : `Your cash sets this loan: ${a.cashTop !== undefined
          ? `a bank lends ${pct(a.cashPct)} of a price only on loans up to ${short(a.cashTop)}, and above that the buyer's share is larger than ${have} can meet`
          : `the buyer pays at least ${buyer} of a home's price, and ${have} is ${buyer} of a ${short(a.cashHome)} home`}. Your salary could carry ${short(a.bySalary)} and RBI's limit would allow ${short(a.byRbi)} on this home.`;
    const cash = a.short > 0
      ? ` With your cash the loan buys a ${short(a.home)} home. The ${short(v.value!)} home needs ${short(a.cashShort)} more cash than you have.`
      : a.spare ? (a.spare.needed > 0 ? ` This home needs only ${short(a.spare.needed)} of it borrowed.` : ' Your cash covers the price of this home, so it needs no loan.') : '';
    const old = a.pastRetire ? ` At ${v.age} now, the last EMI falls at ${a.ageAtEnd}, past the age of ${RETIRE_AGE} by which many lenders want a salaried borrower's loan repaid.` : '';
    return {
      caseLine,
      headline: { label: 'Home loan you can get', brief: 'Loan you can get', value: short(a.loan) },
      figures: [
        { label: 'EMI a month', value: rs(a.emi) },
        { label: 'Down payment needed', value: short(a.cashNeeded) },
        a.short > 0 ? { label: 'More cash to find', value: short(a.cashShort), tone: 'bad' as const } : { label: 'Total interest', value: short(a.interest) },
        { label: 'Set by', value: a.sets === 'salary' ? 'Your salary' : a.sets === 'rbi' ? 'RBI\'s limit' : 'Your cash' },
      ],
      // The home the loan buys: with the cash in hand where that falls short of the home priced, else the home priced.
      split: [{ label: 'Loan', value: a.loan, shown: short(a.loan) }, a.short > 0 ? { label: 'Your cash', value: v.down!, shown: short(v.down!) } : { label: 'Down payment', value: a.downNeeded, shown: short(a.downNeeded) }],
      insight: others + cash + old,
      working: [
        { title: 'What your salary can carry', lines: [
          { label: 'In-hand salary a month', value: rs(v.salary!) },
          { op: '×', label: 'Share all EMIs may take', value: pct(v.foir!) },
          { op: '=', label: 'EMIs the salary can carry', value: rs(a.share) },
          { op: '−', label: 'EMIs you already pay', value: rs(v.other!) },
          { op: '=', label: 'Room for the new EMI', value: rs(a.room) },
          { op: '×', label: 'What ₹1 a month of EMI repays', note: `${pct(v.rate!)} a year over ${yrs(v.years!)}`, value: a.perRupee.toFixed(4) },
          { op: '=', label: 'Loan the salary can carry', note: 'to the thousand below', value: rs(a.bySalary) },
        ] },
        { title: 'What RBI lets a bank lend', lines: [
          { label: 'Price of the home', value: rs(v.value!) },
          { op: '×', label: 'Share RBI allows at this size of loan', value: pct(a.rbiPct) },
          ...(a.rbiTop ? [{ op: '=' as const, label: `${a.rbiPct}% of the price`, value: rs(a.rbiShare) }, { label: `The ${a.rbiPct}% share is for loans up to`, value: rs(a.rbiTop) }] : []),
          { op: '=', label: 'Most a bank may lend', note: 'to the thousand below', value: rs(a.byRbi) },
        ] },
        { title: 'What your cash can be the down payment for', lines: [
          { label: 'Cash for the down payment', value: rs(v.down!) },
          { op: '×', label: 'Loan for each ₹1 of cash', note: `a bank lends ${pct(a.cashPct)} of the price, the buyer pays ${buyer}`, value: times(a.cashPct) },
          ...(a.cashTop !== undefined ? [{ op: '=' as const, label: `Loan at the ${a.cashPct}% share`, value: rs(a.cashShare) }, { label: `The ${a.cashPct}% share is for loans up to`, value: rs(a.cashTop) }] : []),
          { op: '=', label: 'Loan the cash allows', note: 'to the thousand below', value: rs(a.byCash) },
        ] },
        { title: 'The least of the three', lines: [
          { label: 'The salary can carry', value: rs(a.bySalary) },
          { label: 'RBI lets a bank lend', value: rs(a.byRbi) },
          { label: 'The cash allows', value: rs(a.byCash) },
          { op: '=', label: 'Home loan you can get', note: 'the smallest of them', value: rs(a.loan) },
        ] },
        { title: 'The cash this home needs', lines: [
          { label: 'Price of the home', value: rs(v.value!) },
          { op: '−', label: 'Most the salary and RBI allow', note: 'the smaller of the two', value: rs(a.byHome) },
          { op: '=', label: 'Least cash the home needs', note: a.cashShort > 0 ? undefined : 'your cash covers it', value: rs(a.cashNeeded) },
          ...(a.cashShort > 0 ? [{ op: '−' as const, label: 'Cash you have', value: rs(v.down!) }, { op: '=' as const, label: 'More cash to find', value: rs(a.cashShort) }] : []),
        ] },
        ...(a.ageAtEnd !== undefined ? [{ title: 'Your age at the last EMI', lines: [
          { label: 'Age now', value: `${v.age} years` },
          { op: '+' as const, label: 'Loan tenure', value: yrs(v.years!) },
          { op: '=' as const, label: 'Age at the last EMI', note: a.pastRetire ? `past ${RETIRE_AGE}` : `within ${RETIRE_AGE}`, value: `${a.ageAtEnd} years` },
        ] }] : []),
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Still owed (₹)'],
        partLabels: ['Loan repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(a.loan).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(a.loan).slice(1), rs(a.interest).slice(1), '0'],
      },
    };
  },
  title: () => 'Home Loan Eligibility Calculator Based on Salary (RBI LTV)',
  description: (r) => `${r.caseLine.split(' in hand')[0]} in hand carries a home loan of ${r.headline.value} at an EMI of ${r.figures[0]!.value}. The loan for ₹50,000 to ₹2 lakh, with RBI's 90%, 80% and 75% limits.`,
  capsule: (r, v) => `A home loan is the smallest of three amounts: what your salary can carry, what RBI lets a bank lend on the home's price, and what your cash can be the down payment for. On ${rs(v.salary!)} a month in hand, for a ${short(v.value!)} home with ${cashOf(v)}, the loan is ${r.headline.value} at an EMI of ${r.figures[0]!.value}.`,
  quick(v) {
    // Each row is a whole case: the salary, the home and the cash it needs, so a tap sets all three.
    return {
      caption: `Home loan by in-hand salary, all EMIs at ${pct(v.foir!)} of it`,
      head: ['In-hand salary a month', 'Home loan (₹)', 'RBI limit (%)', 'Home it buys (₹)', 'Own money (₹)'],
      rows: READY(v).map(({ x, a }) => ({ cells: [rs(x.salary), rs(a.loan).slice(1), String(a.rbiPct), rs(x.value).slice(1), rs(x.down).slice(1)], set: { salary: x.salary, value: x.value, down: x.down } })),
      bar: 0,
      note: `At ${pct(v.rate!)} over ${yrs(v.years!)}${v.other! > 0 ? `, with ${rs(v.other!)} a month going to EMIs already paid` : ', with no other EMI'}. RBI lets a bank lend ${BANDS}; the home is the least-priced one on which it may lend the whole loan. Stamp duty and registration are extra. A tap sets the salary, the price and the cash.`,
    };
  },
  sections: [
    { h: 'Three limits, and the lowest one is your loan', body: [
      'A lender first asks how much of your salary can go to EMIs each month, and turns that monthly amount into a loan at its rate and tenure. It then asks what the home is worth, because it may lend only a share of that. Last comes your own cash. The part of the price a bank does not lend is paid by the buyer, so the cash in hand decides how large a loan it can stand beside. The loan is the smallest of the three, and the calculator names the one that held it.',
      'This matters because each limit is moved by something different. If the salary set the loan, a longer tenure, a lower rate or closing another EMI raises it. If RBI\'s limit set it, only more cash or a cheaper home helps. If your cash set it, more cash raises it, until the salary or RBI\'s limit takes over.',
    ] },
    { h: 'How much of a home\'s price may a bank lend?', body: [
      `A bank may not lend the whole price of a home. The share depends on the size of the loan: ${BANDS}. The rest is the down payment. A ${short(EDGE)} home shows the step between bands: ${edge.pct}% of it would be ${short(edge.share)}, but that share is only for loans up to ${short(edge.top ?? edge.amount)}, so the bank may lend ${short(edge.amount)} and the buyer puts down ${short(EDGE - edge.amount)}. Banks call this share the loan-to-value ratio, or LTV.`,
      `The price here leaves out stamp duty, registration and other documentation charges, so the buyer pays those in cash on top of the down payment. The one exception is a home of ${short(CHARGES.upTo)} or less, where a bank may count those charges in the price; this page does not work that exception.`,
    ] },
    { h: 'Your cash as a limit', body: [
      `Where a bank lends ${pct(reach.pct)} of a price, the buyer pays the other ${pct(100 - reach.pct)}. So ${short(CASH)} of cash is the buyer's share of a ${short(reach.home)} home at most, and the loan beside it is ${short(reach.amount)}: ₹${times(reach.pct)} of loan for each ₹1 of cash. More cash raises this limit, and less lowers it.`,
    ] },
    { h: 'The EMIs you already pay count first', body: [
      `Lenders let all your EMIs together take only a share of your in-hand salary. A car loan or personal loan EMI comes out of that share before the home loan does. At ${pct(BASE.rate)} over ${yrs(BASE.years)}, every ₹1,000 a month of other EMIs lowers the home loan the salary can carry by ${rs(per1000)}. The share is called the fixed obligation to income ratio, or FOIR.`,
      `No rule fixes that share. Each lender sets its own, often lower on a smaller salary and higher on a larger one. The page opens at ${pct(FOIR.value)} and lets you change it under More options, from ${pct(FOIR.min)} to ${pct(FOIR.max)}. A lender also reads income its own way: a bonus, rent or a second earner may count in part or not at all.`,
    ] },
    { h: 'How does age limit the tenure?', body: [
      `A salary usually stops at retirement, so many lenders want the last EMI paid by about ${RETIRE_AGE}. Lenders differ on this, so the calculator never shortens the tenure by itself: it says how old you would be at the last EMI and leaves the choice of tenure to you. A shorter tenure raises the EMI, which lowers the loan the salary can carry.`,
      'This page owns the question of how much can be borrowed. For what a loan of a known size costs each month, see the <a href="/home-loan-emi-calculator/">home loan EMI calculator</a>; to turn an EMI you can afford straight into a loan, with no salary or property in the sum, see the <a href="/loan-amount-calculator/">loan amount calculator</a>.',
    ] },
  ],
  conventions: [
    'The loan is the smallest of three amounts, each rounded down to the thousand: what the salary can carry, RBI\'s limit on the home\'s price, and the largest loan your cash can be the down payment for under the same RBI shares.',
    'The EMI, the interest and the year table are for the whole loan you can get, even where the home priced needs less.',
    `The share of salary all EMIs may take opens at ${pct(FOIR.value)}. That is a stated assumption, not a rule and not any lender's figure; lenders set their own.`,
    `The rate opens at ${pct(OPENING_RATE.value)}, the average rate banks charged on new rupee loans of every kind in October 2026 (RBI). A home loan's own rate differs by lender and borrower.`,
    'The salary is the amount that reaches your account each month. Bonus, rent and a co-applicant\'s income are not added.',
    `RBI's limit is taken on the price typed, without stamp duty and registration. The exception for homes of ${short(CHARGES.upTo)} or less is not worked.`,
    `Age is in whole years. The age at the last EMI is your age now plus the tenure; ${RETIRE_AGE} as the usual retirement age is a stated assumption, and the tenure is never cut to fit it.`,
    'The EMI is rounded up to the next rupee and each month\'s interest to the nearest rupee; the last EMI is whatever is still owed. Processing fees and insurance are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 111 and 113 (the share of a home\'s value a bank may lend, and the charges left out of the value)', href: LTV.url, date: LTV.read },
    { label: 'RBI press release, Lending and Deposit Rates of Scheduled Commercial Banks, November 2026 (the rate the page opens at)', href: OPENING_RATE.url, date: OPENING_RATE.read },
  ],
  related: ['home-loan-emi-calculator', 'loan-amount-calculator', 'emi-calculator', 'loan-prepayment-calculator'],
  card: (r) => `${r.caseLine.split(', ')[0]}: a loan of ${r.headline.value}`,
};
export default spec;
