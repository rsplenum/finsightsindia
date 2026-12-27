import type { Result, Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { price: 1200000, down: 200000, rate: 9, years: 5 };

/** The table: these loans, crossed with these years. */
const AMOUNTS = [500000, 750000, 1000000, 1250000, 1500000, 2000000], TENURES = [3, 4, 5, 7];

const spec: Spec = {
  slug: 'car-loan-emi-calculator',
  group: 'loans',
  rank: 5,
  name: 'Car loan EMI',
  h1: 'Car loan EMI calculator',
  lede: 'EMI from the on-road price and down payment, with the total cost of the car.',
  fields: [
    rupees('price', 'On-road price', D.price, 50000, 100000000, 50000, [700000, 1000000, 1200000, 2000000], { hint: 'Including registration, road tax and insurance, as in the dealer\'s quote.' }),
    rupees('down', 'Down payment', D.down, 0, 100000000, 25000, [100000, 200000, 300000, 500000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 25, 0.05, [8.5, 9, 9.5, 10.5], { half: true }),
    years('years', 'Loan tenure', D.years, 1, 8, [3, 4, 5, 7], { half: true }),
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
        { label: 'Loan amount', value: short(amount) },
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total cost of the car', value: short(v.down! + s.paid) },
      ],
      split: [
        { label: 'Down payment', value: v.down!, shown: short(v.down!) },
        { label: 'Loan', value: amount, shown: short(amount) },
        { label: 'Interest', value: s.interest, shown: short(s.interest) },
      ],
      insight: v.years! > 1
        ? `After ${yrs(half)}, ${short(owed)} is still outstanding. If you sell the car before the loan ends, this balance is paid first from the sale price.`
        : `The loan closes within a year. Interest adds ${short(s.interest)} to the on-road price.`,
      working: [
        { title: 'Loan amount', lines: [
          { label: 'On-road price', value: rs(v.price!) },
          { op: '−', label: 'Down payment', value: rs(v.down!) },
          { op: '=', label: 'Loan amount', value: rs(amount) },
        ] },
        { title: 'EMI split in month 1', lines: [
          { label: 'Interest in month 1', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Principal in month 1', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'Total cost of the car', lines: [
          { label: 'Down payment', value: rs(v.down!) },
          { op: '+', label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)}, then ${rs(s.last)}`, value: rs(s.paid) },
          { op: '=', label: 'Total cost of the car', value: rs(v.down! + s.paid) },
          { op: '−', label: 'On-road price', value: rs(v.price!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(amount).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(amount).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Car Loan EMI Calculator: ${r.headline.value} a month on ${r.figures[0]!.value}`,
  description: (r) => `${r.caseLine}: the EMI is ${r.headline.value} and the interest ${r.figures[1]!.value}. EMI by tenure, the balance year by year and the working.`,
  capsule: (r, v) => `A car loan covers the on-road price minus your down payment. For a car of ${short(v.price!)} with ${v.down! > 0 ? short(v.down!) : 'nothing'} paid down, the loan is ${r.figures[0]!.value}; at ${pct(v.rate!)} a year over ${yrs(v.years!)} the EMI is ${r.headline.value}. Interest adds ${r.figures[1]!.value}, taking the total cost of the car to ${r.figures[2]!.value}.`,
  quick(v) {
    return {
      caption: `Car loan EMI by amount and tenure, at ${pct(v.rate!)}`,
      head: ['Loan', ...TENURES.map((y) => `${yrs(y)} (₹)`)],
      rows: AMOUNTS.map((amount) => ({
        cells: [short(amount), ...TENURES.map((y) => rs(emiLoan({ amount, ratePct: v.rate!, months: y * 12 })!.first).slice(1))],
        sets: TENURES.map((years) => ({ price: amount + v.down!, years })),
      })),
      note: `${v.down! > 0 ? `Tap an EMI to load that loan and tenure, keeping your ${short(v.down!)} down payment.` : 'Tap an EMI to load that loan and tenure.'} The rate stays the same.`,
    };
  },
  conventions: [
    'The full loan is disbursed on day one, and interest is charged monthly on the reducing balance.',
    'The rate is a reducing-balance rate. If the dealer quotes a flat rate, convert it first.',
    'The EMI is rounded up to the next rupee, and the last EMI clears the remaining balance.',
    'Processing fees, foreclosure charges and running costs are not included.',
  ],
  related: ['flat-vs-reducing-rate-calculator', 'emi-calculator', 'loan-amount-calculator', 'personal-loan-emi-calculator'],
  card: (r) => `${r.figures[0]!.value} at ${r.caseLine.split(', at ')[1]}: ${r.headline.value} a month`,
};
export default spec;
