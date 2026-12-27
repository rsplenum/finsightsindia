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
  lede: 'The maximum loan for the EMI you can afford, at any rate and tenure.',
  fields: [
    rupees('emi', 'EMI you can afford', D.emi, 500, 10000000, 1000, [10000, 20000, 30000, 50000]),
    percent('rate', 'Interest rate a year', D.rate, 1, 36, 0.05, [7.5, 8.5, 9.5, 11]),
    years('years', 'Loan tenure', D.years, 1, 30, [10, 15, 20, 30]),
  ],
  compute(v) {
    const caseLine = `${rs(v.emi!)} a month at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const months = v.years! * 12, loan = carry(v.emi!, v.rate!, v.years!);
    const s = loan > 0 ? emiLoan({ amount: loan, ratePct: v.rate!, months }) : undefined;
    if (!s) return none(caseLine, 'This EMI is too small to repay any loan at this rate and tenure.');
    const dearer = carry(v.emi!, v.rate! + 1, v.years!), per1000 = carry(1000, v.rate!, v.years!);
    const longer = v.years! + 5 <= 30 ? carry(v.emi!, v.rate!, v.years! + 5) : undefined;
    const first = s.rows[0]!;
    return {
      caseLine,
      headline: { label: 'Maximum loan amount', brief: 'Maximum loan', value: short(loan) },
      figures: [
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Total repayment', value: short(s.paid) },
        { label: 'Per ₹1,000 more EMI', value: rs(per1000) },
      ],
      split: [{ label: 'Loan', value: loan, shown: short(loan) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: `If the rate is 1% higher (${pct(v.rate! + 1)}), the maximum loan drops by ${short(loan - dearer)} to ${short(dearer)}.` + (longer ? ` A tenure 5 years longer raises it to ${short(longer)}.` : ''),
      working: [
        { title: 'Loan from the EMI', lines: [
          { label: 'EMI each month', value: rs(v.emi!) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${months} months at ${pct(v.rate! / 12, 4)} a month`, value: loanPerRupee(v.rate!, months).toFixed(4) },
          { op: '=', label: 'Maximum loan amount', note: 'rounded down to the rupee', value: rs(loan) },
        ] },
        { title: 'Cross-check: EMI split in month 1', lines: [
          { label: 'Interest in month 1', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Principal in month 1', value: rs(first.principal) },
          { op: '=', label: 'EMI on this loan', value: rs(s.first) },
        ] },
        { title: 'Total cost of the loan', lines: [
          { label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)}, then ${rs(s.last)}`, value: rs(s.paid) },
          { op: '−', label: 'Loan', value: rs(loan) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
      ],
      years: {
        head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest paid'],
        ledger: { balance: 2, minus: [0], open: rs(loan).slice(1) },
        rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.principal).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.principal, y.interest] })),
        foot: ['All years', rs(loan).slice(1), rs(s.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Loan Amount Calculator: ${r.caseLine.split(' at ')[0]} repays ${r.headline.value}`,
  description: (r) => `An EMI of ${r.caseLine} supports a loan of ${r.headline.value}. Check the maximum loan for any EMI, rate and tenure.`,
  capsule: (r, v) => `The loan you can take depends on the EMI you can afford, the rate and the tenure. An EMI of ${rs(v.emi!)} at ${pct(v.rate!)} a year over ${yrs(v.years!)} supports a loan of ${r.headline.value}. You repay ${r.figures[1]!.value} in all, of which ${r.figures[0]!.value} is interest. Every extra ₹1,000 of EMI adds ${r.figures[2]!.value} to the loan.`,
  quick(v) {
    return {
      caption: `Loan by EMI, at ${pct(v.rate!)} over ${yrs(v.years!)}`,
      head: ['EMI a month', 'Loan (₹)', 'Total interest (₹)'],
      rows: [10000, 20000, 30000, 40000, 50000, 75000, 100000].flatMap((emi) => {
        const loan = carry(emi, v.rate!, v.years!), s = loan > 0 ? emiLoan({ amount: loan, ratePct: v.rate!, months: v.years! * 12 }) : undefined;
        return s ? [{ cells: [rs(emi), rs(loan).slice(1), rs(s.interest).slice(1)], set: { emi } }] : [];
      }),
      note: 'Tap an EMI to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Interest is charged monthly on the reducing balance, at the annual rate ÷ 12. The first EMI is due one month after disbursement.',
    'The loan is the largest whole-rupee amount whose EMI, rounded up, stays within the EMI you entered.',
    'The rate stays the same for the whole tenure.',
    'Processing fees and insurance are not included.',
  ],
  related: ['emi-calculator', 'home-loan-eligibility-calculator', 'home-loan-emi-calculator', 'loan-prepayment-calculator'],
  card: (r) => `An EMI of ${r.caseLine.split(' at ')[0]}: a loan of ${r.headline.value}`,
};
export default spec;
