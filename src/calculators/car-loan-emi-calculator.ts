import type { Result, Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { price: 1200000, down: 200000, rate: 9, years: 5 };
const loanAt = (y: number) => emiLoan({ amount: D.price - D.down, ratePct: D.rate, months: y * 12 })!;
const five = loanAt(5), seven = loanAt(7);

/** The table: these loans, crossed with these years. */
const AMOUNTS = [500000, 750000, 1000000, 1250000, 1500000, 2000000], TENURES = [3, 4, 5, 7];

const spec: Spec = {
  slug: 'car-loan-emi-calculator',
  group: 'loans',
  rank: 5,
  name: 'Car loan EMI',
  h1: 'Car loan EMI calculator',
  lede: 'The EMI on a car from its on-road price, and what the car costs in all.',
  fields: [
    rupees('price', 'On-road price of the car', D.price, 50000, 100000000, 50000, [700000, 1000000, 1200000, 1500000, 2000000], { hint: 'With registration, road tax and insurance, as on the dealer\'s quote.' }),
    rupees('down', 'Down payment', D.down, 0, 100000000, 25000, [100000, 200000, 300000, 500000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 25, 0.05, [8.5, 9, 9.5, 10.5]),
    years('years', 'Loan tenure', D.years, 1, 8, [3, 4, 5, 7]),
  ],
  compute(v) {
    const caseLine = `A ${short(v.price!)} car, ${v.down! > 0 ? `${short(v.down!)} down` : 'nothing down'}, at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const amount = v.price! - v.down!;
    if (amount <= 0) return none(caseLine, 'The down payment covers the price of the car, so there is nothing to borrow.');
    const s = emiLoan({ amount, ratePct: v.rate!, months: v.years! * 12 });
    if (!s) return none(caseLine, 'These figures do not make a loan. Check the price and the tenure.');
    const first = s.rows[0]!, half = Math.max(1, Math.floor(v.years! / 2)), owed = s.years[half - 1]!.closing;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: 'Loan', value: short(amount) },
        { label: 'Total interest', value: short(s.interest) },
        { label: 'The car costs in all', value: short(v.down! + s.paid) },
      ],
      split: [
        { label: 'Down payment', value: v.down!, shown: short(v.down!) },
        { label: 'Loan', value: amount, shown: short(amount) },
        { label: 'Interest', value: s.interest, shown: short(s.interest) },
      ],
      insight: v.years! > 1
        ? `After ${yrs(half)} of EMIs, ${short(owed)} is still owed. A car sold before the loan ends has to clear that balance out of the sale price first.`
        : `The loan is cleared within the year, and the car costs ${short(s.interest)} more than its on-road price.`,
      working: [
        { title: 'The loan', lines: [
          { label: 'On-road price', value: rs(v.price!) },
          { op: '−', label: 'Down payment', value: rs(v.down!) },
          { op: '=', label: 'Loan', value: rs(amount) },
        ] },
        { title: 'The EMI, checked in its first month', lines: [
          { label: 'Interest for the month', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Loan repaid in the month', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'What the car costs in all', lines: [
          { label: 'Down payment', value: rs(v.down!) },
          { op: '+', label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)} and a last one of ${rs(s.last)}`, value: rs(s.paid) },
          { op: '=', label: 'The car costs in all', value: rs(v.down! + s.paid) },
          { op: '−', label: 'On-road price', value: rs(v.price!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Still owed (₹)'],
        partLabels: ['Loan repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(amount).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(amount).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Car Loan EMI Calculator: ${r.headline.value} a month on ${r.figures[0]!.value}`,
  description: (r) => `${r.caseLine}: the EMI is ${r.headline.value} and the interest ${r.figures[1]!.value}. EMI by tenure, the balance year by year and the working.`,
  capsule: (r, v) => `A car loan is the on-road price less the down payment, repaid in equal monthly instalments. For a car of ${short(v.price!)} with ${v.down! > 0 ? short(v.down!) : 'nothing'} paid down, the loan is ${r.figures[0]!.value}; at ${pct(v.rate!)} a year over ${yrs(v.years!)} the EMI is ${r.headline.value}. Interest adds ${r.figures[1]!.value}, so the car costs ${r.figures[2]!.value} in all.`,
  quick(v) {
    return {
      caption: `Car loan EMI by amount and tenure, at ${pct(v.rate!)}`,
      head: ['Loan', ...TENURES.map((y) => `${yrs(y)} (₹)`)],
      rows: AMOUNTS.map((amount) => ({
        cells: [short(amount), ...TENURES.map((y) => rs(emiLoan({ amount, ratePct: v.rate!, months: y * 12 })!.first).slice(1))],
        sets: TENURES.map((years) => ({ price: amount + v.down!, years })),
      })),
      note: `${v.down! > 0 ? `A tap sets the tenure, and the car's price to the loan and your ${short(v.down!)} down payment together.` : 'A tap sets the tenure, and the car\'s price to the loan.'} The rate stays as you set it.`,
    };
  },
  sections: [
    { h: 'Start from the on-road price', body: [
      'The price in an advertisement is the ex-showroom price. Before the car can be driven away the buyer also pays registration, road tax and the first insurance, and often for accessories or an extended warranty. The total is the on-road price, and it is the figure on the dealer\'s final quote.',
      'Lenders differ in how much of which price they finance. Some lend a share of the ex-showroom price only, so the taxes and insurance come out of the buyer\'s pocket along with the down payment. The sanction letter says which price the share is worked on. The down payment to type above is all the cash the buyer pays on the day.',
    ] },
    { h: 'A loan shorter than the car\'s useful life', body: [
      `A car loses value fastest when new, while an EMI loan is repaid slowly at first. A long tenure stretches that gap. On ${short(D.price - D.down)} at ${pct(D.rate)}, ${short(five.years[2]!.closing)} is still owed after three years of a 5-year loan, and ${short(seven.years[2]!.closing)} after three years of a 7-year loan. If the car is sold or written off in an accident then, the lender is paid first, and with the longer loan there may be little or nothing left over.`,
      `The longer loan also costs more: ${short(seven.interest)} of interest over seven years against ${short(five.interest)} over five, for an EMI lower by ${rs(five.first - seven.first)}. The table above has each tenure.`,
    ] },
    { h: 'What does the EMI not include?', body: [
      'Fuel, service, insurance renewals from the second year and parking are costs of the car, not of the loan, and none is in the figures above. A processing fee, where the lender charges one, is extra too.',
      'A dealer or finance company may quote a flat rate, which sounds lower than a bank\'s rate and costs more. Turn it into the rate this page uses with the <a href="/flat-vs-reducing-rate-calculator/">flat rate calculator</a>. For a loan of any other kind, the <a href="/emi-calculator/">EMI calculator</a> does the plain sum.',
    ] },
  ],
  conventions: [
    'The loan is the on-road price less the down payment; the whole of it is taken on the first day.',
    'Interest is charged each month on the balance at the start of that month, at the yearly rate divided by 12. A flat rate is a different sum and is not worked here.',
    'The EMI is rounded up to the next rupee and each month\'s interest to the nearest rupee; the last EMI is whatever is still owed.',
    'Processing fees, prepayment charges and the running costs of the car are not included.',
  ],
  related: ['flat-vs-reducing-rate-calculator', 'emi-calculator', 'loan-amount-calculator', 'personal-loan-emi-calculator'],
  card: (r) => `${r.figures[0]!.value} at ${r.caseLine.split(', at ')[1]}: ${r.headline.value} a month`,
};
export default spec;
