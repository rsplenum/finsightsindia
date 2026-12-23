import type { Result, Spec } from '../kit/types';
import { emiLoan, loanFromEmi, loanPerRupee } from '../../engine/loans';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { emi: 30000, rate: 8.5, years: 20 };
const carry = (emi: number, rate: number, y: number) => loanFromEmi({ emi, ratePct: rate, months: y * 12 });

const spec: Spec = {
  slug: 'loan-amount-calculator',
  group: 'loans',
  name: 'Loan amount from EMI',
  h1: 'Loan amount calculator',
  lede: 'The loan a monthly EMI can repay, at a rate and a tenure.',
  fields: [
    rupees('emi', 'EMI you can pay each month', D.emi, 500, 10000000, 1000, [10000, 20000, 30000, 50000, 100000]),
    percent('rate', 'Interest rate a year', D.rate, 1, 36, 0.05, [7.5, 8.5, 9.5, 11, 14]),
    years('years', 'Loan tenure', D.years, 1, 30, [5, 10, 15, 20, 25, 30]),
  ],
  compute(v) {
    const caseLine = `${rs(v.emi!)} a month at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const months = v.years! * 12, loan = carry(v.emi!, v.rate!, v.years!);
    const s = loan > 0 ? emiLoan({ amount: loan, ratePct: v.rate!, months }) : undefined;
    if (!s) return none(caseLine, 'This EMI is too small to carry a loan at this rate and tenure.');
    const dearer = carry(v.emi!, v.rate! + 1, v.years!), per1000 = carry(1000, v.rate!, v.years!);
    const longer = v.years! + 5 <= 30 ? carry(v.emi!, v.rate!, v.years! + 5) : undefined;
    const first = s.rows[0]!;
    return {
      caseLine,
      headline: { label: 'Loan this EMI can repay', brief: 'Loan from this EMI', value: short(loan) },
      figures: [
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total you repay', value: short(s.paid) },
        { label: 'Each ₹1,000 more of EMI adds', value: rs(per1000) },
      ],
      split: [{ label: 'Loan', value: loan, shown: short(loan) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: `At ${pct(v.rate! + 1)}, one point higher, the same EMI repays ${short(dearer)}: ${short(loan - dearer)} less.` + (longer ? ` Five more years would stretch it to ${short(longer)}.` : ''),
      working: [
        { title: 'From the EMI to the loan', lines: [
          { label: 'EMI each month', value: rs(v.emi!) },
          { op: '×', label: 'What ₹1 a month repays', note: `${months} payments, each set back by ${pct(v.rate! / 12, 4)} interest a month`, value: loanPerRupee(v.rate!, months).toFixed(4) },
          { op: '=', label: 'Loan this EMI can repay', note: 'to the rupee below', value: rs(loan) },
        ] },
        { title: 'Checked the other way: that loan\'s first EMI', lines: [
          { label: 'Interest for the month', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Loan repaid in the month', value: rs(first.principal) },
          { op: '=', label: 'EMI of that loan', value: rs(s.first) },
        ] },
        { title: 'The whole loan', lines: [
          { label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)} and a last one of ${rs(s.last)}`, value: rs(s.paid) },
          { op: '−', label: 'Loan', value: rs(loan) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Still owed at year end (₹)'],
        partLabels: ['Loan repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(loan).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(loan).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Loan Amount Calculator: ${r.caseLine.split(' at ')[0]} repays ${r.headline.value}`,
  description: (r) => `An EMI of ${r.caseLine} repays a loan of ${r.headline.value}. See the loan for any EMI, rate and tenure, with the working shown.`,
  capsule: (r, v) => `The loan an EMI can repay depends on the rate and the tenure. ${rs(v.emi!)} a month at ${pct(v.rate!)} a year over ${yrs(v.years!)} repays a loan of ${r.headline.value}. Of the ${r.figures[1]!.value} paid over those years, ${r.figures[0]!.value} is interest. Every ₹1,000 added to the EMI adds ${r.figures[2]!.value} to the loan.`,
  quick(v) {
    return {
      caption: `Loan by EMI, at ${pct(v.rate!)} over ${yrs(v.years!)}`,
      head: ['EMI a month', 'Loan (₹)', 'Total interest (₹)'],
      rows: [10000, 20000, 30000, 40000, 50000, 75000, 100000].flatMap((emi) => {
        const loan = carry(emi, v.rate!, v.years!), s = loan > 0 ? emiLoan({ amount: loan, ratePct: v.rate!, months: v.years! * 12 }) : undefined;
        return s ? [{ cells: [rs(emi), rs(loan).slice(1), rs(s.interest).slice(1)], set: { emi } }] : [];
      }),
      note: 'Tap an EMI to set the EMI to it. The rate and the tenure stay as you set them.',
    };
  },
  sections: [
    { h: 'Working backwards from what you can pay', body: [
      'Most people know what they can spare each month long before they know what to borrow. A fixed monthly payment repays a loan of one exact size: borrow more and the same payment never finishes the job in time, borrow less and it finishes early. Each payment is worth a little less to the lender the later it comes, because interest has to be paid for the wait, so 240 payments of ₹1 repay far less than ₹240. Adding up what each payment is worth today gives the loan.',
    ] },
    { h: 'The rate and the tenure matter as much as the EMI', body: [
      `For ${rs(D.emi)} a month over ${yrs(D.years)}, the loan is ${short(carry(D.emi, 7.5, D.years))} at 7.5%, ${short(carry(D.emi, 8.5, D.years))} at 8.5% and ${short(carry(D.emi, 9.5, D.years))} at 9.5%. At 8.5%, the same EMI repays ${short(carry(D.emi, 8.5, 10))} over 10 years and ${short(carry(D.emi, 8.5, 30))} over 30. A longer tenure adds less with each extra year, because the last years' payments are the ones worth least today, while the interest paid keeps growing.`,
    ] },
    { h: 'What a lender adds to this sum', body: [
      'This page does the arithmetic alone: an EMI in, a loan out. A lender also asks whether your income can carry that EMI beside the ones you already pay, and for a home it may lend only a share of the price. The <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a> works those limits. To go the usual way round, from a loan to its EMI, see the <a href="/emi-calculator/">EMI calculator</a>.',
    ] },
  ],
  conventions: [
    'Interest is charged each month on the balance at the start of that month, at the yearly rate divided by 12; the first EMI falls a month after the loan is taken.',
    'The loan is the largest whole-rupee amount whose own EMI, rounded up to the next rupee as lenders do, is no more than the EMI typed. One rupee more of loan would need a higher EMI.',
    'The interest and the schedule are those of that loan: each month\'s interest to the nearest rupee, the last EMI whatever is still owed.',
    'Processing fees, insurance and a rate that changes during the loan are not included.',
  ],
  related: ['emi-calculator', 'home-loan-eligibility-calculator', 'home-loan-emi-calculator', 'loan-prepayment-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]}: a loan of ${r.headline.value}`,
};
export default spec;
