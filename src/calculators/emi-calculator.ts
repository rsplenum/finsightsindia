import type { Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

/** The table: these loans, crossed with these years. */
const AMOUNTS = [1000000, 2000000, 3000000, 5000000, 7500000, 10000000], TENURES = [10, 15, 20, 25];

const spec: Spec = {
  slug: 'emi-calculator',
  group: 'loans',
  rank: 1,
  name: 'EMI',
  h1: 'EMI calculator',
  lede: 'Monthly EMI and total interest on any loan.',
  fields: [
    rupees('amount', 'Loan amount', 5000000, 10000, 500000000, 100000, [2500000, 5000000, 7500000, 10000000]),
    percent('rate', 'Interest rate a year', 8.5, 1, 36, 0.05, [7.5, 8.5, 9.5, 11]),
    years('years', 'Loan tenure', 20, 1, 30, [10, 15, 20, 30]),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const s = emiLoan({ amount: v.amount!, ratePct: v.rate!, months: v.years! * 12 });
    if (!s) return { caseLine, problem: 'These figures do not make a loan. Check the amount and the tenure.', headline: { label: '', value: '' }, figures: [], working: [] };
    const first = s.rows[0]!;
    const per100 = Math.round((s.interest / v.amount!) * 100);
    const flip = s.rows.find((r) => r.principal > r.interest);
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total repayment', value: short(s.paid) },
        { label: 'Interest per ₹100', value: `₹${per100}` },
      ],
      split: [{ label: 'Loan', value: v.amount!, shown: short(v.amount!) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: flip && flip.k > 1
        ? `Until instalment ${flip.k} (year ${Math.ceil(flip.k / 12)}), interest takes the larger share of each EMI. A part-payment before then saves the most.`
        : 'Principal takes the larger share of every EMI from the first one.',
      working: [
        { title: 'EMI split in month 1', lines: [
          { label: 'Loan balance', value: rs(first.opening) },
          { op: '×', label: 'Monthly interest rate', note: `${pct(v.rate!)} a year ÷ 12`, value: pct(v.rate! / 12, 4) },
          { op: '=', label: 'Interest in month 1', value: rs(first.interest) },
          { label: 'EMI', value: rs(s.first) },
          { op: '−', label: 'Interest in month 1', value: rs(first.interest) },
          { op: '=', label: 'Principal in month 1', value: rs(first.principal) },
        ] },
        { title: 'Total cost of the loan', lines: [
          { label: `${s.count - 1} EMIs of ${rs(s.first)}`, value: rs(s.first * (s.count - 1)) },
          { op: '+', label: 'The last EMI', note: 'the remaining balance', value: rs(s.last) },
          { op: '=', label: 'Total repayment', value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `EMI Calculator: ${r.headline.value} a month on ${r.caseLine.replace(' over ', ' for ')}`,
  description: (r) => `A loan of ${r.caseLine} costs ${r.headline.value} a month and ${r.figures[0]!.value} in interest. The EMI for other loans and years, and the working.`,
  capsule: (r, v) => `An EMI is a fixed monthly payment covering both interest and principal. A loan of ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)} has an EMI of ${r.headline.value}. Over the full tenure you repay ${r.figures[1]!.value}, of which ${r.figures[0]!.value} is interest: ₹${Math.round((+r.split![1]!.value / v.amount!) * 100)} for every ₹100 borrowed.`,
  quick(v) {
    return {
      caption: `EMI a month by loan and tenure, at ${pct(v.rate!)}`,
      head: ['Loan', ...TENURES.map((y) => `${yrs(y)} (₹)`)],
      rows: AMOUNTS.map((amount) => ({
        cells: [short(amount), ...TENURES.map((y) => rs(emiLoan({ amount, ratePct: v.rate!, months: y * 12 })!.first).slice(1))],
        sets: TENURES.map((years) => ({ amount, years })),
      })),
      note: `Tap an EMI to load that loan and tenure. The rate stays the same.`,
    };
  },
  conventions: [
    'Interest is charged monthly on the reducing balance, at the annual rate ÷ 12.',
    'The EMI is rounded up to the next rupee, and the last EMI clears the remaining balance.',
    'The rate stays the same for the whole tenure.',
    'Processing fees and insurance are not included.',
  ],
  related: ['loan-prepayment-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a month`,
};
export default spec;
