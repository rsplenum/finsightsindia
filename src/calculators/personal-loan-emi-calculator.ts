import type { Result, Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { FEE_GST_PCT as GST, aprOf } from '../../engine/apr';
import RULES from '../../engine/data/loans.json';
import { nbfc as NBFC } from '../../engine/data/loans.json';
import { inr } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 500000, rate: 13, years: 3, fee: 2 };

/** The table: these loans, crossed with these years. */
const AMOUNTS = [100000, 200000, 300000, 500000, 750000, 1000000], TENURES = [1, 2, 3, 5];

const spec: Spec = {
  slug: 'personal-loan-emi-calculator',
  group: 'loans',
  rank: 4,
  name: 'Personal loan EMI',
  h1: 'Personal loan EMI calculator',
  lede: 'EMI, amount credited after the processing fee, and the true annual cost (APR).',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 10000, 10000000, 10000, [100000, 300000, 500000, 1000000]),
    percent('rate', 'Interest rate p.a.', D.rate, 5, 40, 0.05, [10.5, 13, 15, 18]),
    years('years', 'Loan tenure', D.years, 1, 7, [1, 2, 3, 5], { half: true }),
    percent('fee', 'Processing fee', D.fee, 0, 10, 0.25, [0, 1, 2, 3], { half: true, hint: `Before GST. The fee and ${GST}% GST are deducted from the loan.` }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}, ${v.fee! > 0 ? `${pct(v.fee!)} fee plus GST` : 'no fee'}`;
    const months = v.years! * 12, loan = { amount: v.amount!, ratePct: v.rate!, months };
    const s = emiLoan(loan), f = aprOf({ ...loan, feePct: v.fee!, gstPct: GST, other: 0 });
    if (!s || !f) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const first = s.rows[0]!;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: `Processing fee (incl. ${GST}% GST)`, value: rs(f.charges) },
        { label: 'Amount credited', value: rs(f.net) },
        { label: 'Total interest', value: short(s.interest) },
        { label: 'APR with fee', value: `${f.aprPct.toFixed(2)}%` },
      ],
      split: [
        { label: 'Credited to you', value: f.net, shown: short(f.net) },
        { label: 'Fee with GST', value: f.charges, shown: short(f.charges) },
        { label: 'Interest', value: s.interest, shown: short(s.interest) },
      ],
      insight: f.charges > 0
        ? `Only ${rs(f.net)} reaches you, so the true yearly cost (APR) is ${`${f.aprPct.toFixed(2)}%`}, not ${pct(v.rate!)}.`
        : `With no processing fee, the APR is the same as the ${pct(v.rate!)} interest rate.`,
      working: [
        { title: 'Amount credited', lines: [
          { label: 'Loan amount', value: rs(v.amount!) },
          { op: '−', label: 'Processing fee', note: `${pct(v.fee!)} of the loan`, value: rs(f.fee) },
          { op: '−', label: 'GST on the fee', note: `${GST}%`, value: rs(f.gst) },
          { op: '=', label: 'Amount credited', value: rs(f.net) },
        ] },
        { title: 'EMI split in month 1', lines: [
          { label: 'Interest in month 1', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Principal in month 1', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'Total cost of the loan', lines: [
          { label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)}, then ${rs(s.last)}`, value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
        { title: 'APR with the fee included', lines: [
          { label: 'Amount credited', value: rs(f.net) },
          { label: `${months} EMIs of`, note: 'before rounding up', value: `₹${inr(f.exact, 2)}` },
          { op: '=', label: 'APR with the fee included', note: 'the yearly rate at which these EMIs repay the amount credited', value: `${f.aprPct.toFixed(2)}%` },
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
  title: (r) => `Personal Loan EMI Calculator: ${r.headline.value} per month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `A personal loan of ${r.caseLine}: EMI ${r.headline.value}, ${r.figures[1]!.value} credited and an APR of ${r.figures[3]!.value} with the fee included.`,
  quick(v) {
    return {
      caption: `Personal loan EMI by amount and tenure, at ${pct(v.rate!)}`,
      head: ['Loan', ...TENURES.map((y) => `${yrs(y)} (₹)`)],
      rows: AMOUNTS.map((amount) => ({
        cells: [short(amount), ...TENURES.map((y) => rs(emiLoan({ amount, ratePct: v.rate!, months: y * 12 })!.first).slice(1))],
        sets: TENURES.map((years) => ({ amount, years })),
      })),
      note: `EMIs are on the full loan, before the fee. Tap an EMI to load that loan and tenure.`,
    };
  },
  conventions: [
    'Interest is charged monthly on the reducing balance of the full loan, at the annual rate ÷ 12.',
    `The processing fee is deducted upfront, with GST at ${GST}% of the fee. If your quote already includes GST, enter the fee before GST.`,
    'APR is the annual rate at which the EMIs repay exactly the amount credited, as in RBI\'s own illustration.',
    'Loan insurance and foreclosure charges are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the Key Facts Statement and the annual percentage rate, with a worked illustration)', href: RULES.apr.url, date: RULES.apr.read },
    { label: 'RBI, NBFCs including housing finance companies (Responsible Business Conduct) Directions, 2025, paragraph 29 (the same rule on the Key Facts Statement)', href: NBFC.url, date: NBFC.read },
  ],
  related: ['loan-offer-comparison-calculator', 'flat-vs-reducing-rate-calculator', 'credit-card-interest-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} per month`,
};
export default spec;
