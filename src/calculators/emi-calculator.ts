import type { Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'emi-calculator',
  group: 'loans',
  rank: 1,
  name: 'EMI',
  h1: 'EMI calculator',
  lede: 'What a home, car or personal loan costs each month, and in all.',
  fields: [
    rupees('amount', 'Loan amount', 5000000, 10000, 500000000, 100000, [1000000, 2500000, 5000000, 7500000, 10000000]),
    percent('rate', 'Interest rate a year', 8.5, 1, 36, 0.05, [7.5, 8.5, 9.5, 11, 14]),
    years('years', 'Loan tenure', 20, 1, 30, [5, 10, 15, 20, 25, 30]),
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
        { label: 'Total you repay', value: short(s.paid) },
        { label: 'Interest on every ₹100 borrowed', value: `₹${per100}` },
      ],
      split: [{ label: 'Loan', value: v.amount!, shown: short(v.amount!) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: flip && flip.k > 1
        ? `Until instalment ${flip.k} (year ${Math.ceil(flip.k / 12)}), more of each EMI goes to interest than to the loan itself. A part-payment before then saves the most.`
        : 'From the first instalment, more of each EMI repays the loan than pays interest.',
      working: [
        { title: 'The first EMI', lines: [
          { label: 'Loan balance', value: rs(first.opening) },
          { op: '×', label: 'One month of interest', note: `${pct(v.rate!)} a year ÷ 12`, value: pct(v.rate! / 12, 4) },
          { op: '=', label: 'Interest this month', value: rs(first.interest) },
          { label: 'EMI', value: rs(s.first) },
          { op: '−', label: 'Interest this month', value: rs(first.interest) },
          { op: '=', label: 'Loan repaid this month', value: rs(first.principal) },
        ] },
        { title: 'The whole loan', lines: [
          { label: `${s.count - 1} EMIs of ${rs(s.first)}`, value: rs(s.first * (s.count - 1)) },
          { op: '+', label: 'The last EMI', note: 'whatever is still owed', value: rs(s.last) },
          { op: '=', label: 'Total you repay', value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Still owed at year end (₹)'],
        partLabels: ['Loan repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(v.amount!).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `EMI Calculator: ${r.headline.value} a month on ${r.caseLine.replace(' over ', ' for ')}`,
  description: (r) => `A loan of ${r.caseLine} costs ${r.headline.value} a month and ${r.figures[0]!.value} in interest. Change any figure and see the EMI, the year-by-year schedule and the working.`,
  capsule: (r, v) => `An EMI is one fixed monthly payment that clears a loan and its interest together. A loan of ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)} costs ${r.headline.value} every month. Over the whole tenure you repay ${r.figures[1]!.value}, of which ${r.figures[0]!.value} is interest: ₹${Math.round((+r.split![1]!.value / v.amount!) * 100)} for every ₹100 borrowed.`,
  quick(v) {
    return {
      caption: `EMI by loan amount, at ${pct(v.rate!)} for ${yrs(v.years!)}`,
      head: ['Loan', 'EMI a month (₹)', 'Total interest (₹)', 'Total repaid (₹)'],
      rows: [1000000, 2000000, 3000000, 4000000, 5000000, 7500000, 10000000].map((amount) => {
        const s = emiLoan({ amount, ratePct: v.rate!, months: v.years! * 12 })!;
        return { cells: [short(amount), rs(s.first).slice(1), rs(s.interest).slice(1), rs(s.paid).slice(1)], set: { amount } };
      }),
      note: 'Tap a loan amount to set the loan to it. The rate and the tenure stay as you set them.',
    };
  },
  sections: [
    { h: 'Where each EMI goes', body: [
      'Every month the lender first charges interest on what you still owe. Whatever is left of the EMI then reduces the loan. In the early years you owe the most, so interest takes most of each payment and the loan falls slowly. As the balance falls, the interest falls with it, and more of the same EMI goes to the loan.',
      'That is why the year-by-year table above starts with large interest and small repayment and ends the other way round. Banks call this a reducing-balance loan, and the table an amortisation schedule.',
    ] },
    { h: 'What changes the EMI most', body: [
      'A longer tenure lowers the EMI and raises the total interest, because you owe money for more months. A higher rate raises both. Change the tenure above and watch the two figures move in opposite directions: that trade is the real choice in any loan.',
      'A lump sum paid early does more than the same sum paid late, because it stops interest on that amount for all the years left. The <a href="/loan-prepayment-calculator/">prepayment calculator</a> works that out for your loan.',
    ] },
  ],
  conventions: [
    'Interest is charged each month on the balance at the start of that month, at the yearly rate divided by 12.',
    'The EMI is rounded up to the next rupee, as lenders do, and the last EMI is whatever is still owed. Calculators that round to the nearest rupee can show an EMI ₹1 lower.',
    'Each month\'s interest is rounded to the nearest rupee, so every column adds up exactly.',
    'Processing fees, insurance and a rate that changes during the loan are not included.',
  ],
  related: ['loan-prepayment-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a month`,
};
export default spec;
