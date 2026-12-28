import type { Result, Spec } from '../kit/types';
import { emiLoan } from '../../engine/loans';
import { feeLoan } from '../../engine/fee-loan';
import RULES from '../../engine/data/loans.json';
import { inr } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 500000, rate: 13, years: 3, fee: 2 };

/** The table: these loans, crossed with these years. */
const AMOUNTS = [100000, 200000, 300000, 500000, 750000, 1000000], TENURES = [1, 2, 3, 5];

/** What a lender takes for the loan, in rupees, where the page is that lender's: its fee held to its own least and most, and the GST on it (src/lenders/shared.ts). */
export interface Charge { fee: number; gst: number; total: number; gstPct: number }
export const personalSpec = (charge?: (loan: number, feePct: number) => Charge): Spec => ({
  slug: 'personal-loan-emi-calculator',
  group: 'loans',
  rank: 4,
  name: 'Personal loan EMI',
  h1: 'Personal loan EMI calculator',
  lede: 'EMI, amount credited after the processing fee, and the true annual cost (APR).',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 10000, 10000000, 10000, [100000, 300000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 40, 0.05, [10.5, 13, 15, 18]),
    years('years', 'Loan tenure', D.years, 1, 7, [1, 2, 3, 5], { half: true }),
    percent('fee', 'Processing fee', D.fee, 0, 10, 0.25, [0, 1, 2, 3], { half: true, hint: 'Deducted from the loan before it is credited. Include GST on the fee if you know it.' }),
  ],
  compute(v) {
    const own = charge?.(v.amount!, v.fee!), share = own ? (own.fee * 100) / v.amount! : v.fee!;
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}, ${share > 0 ? `${pct(share)} fee${own?.gst ? ' plus GST' : ''}` : 'no fee'}`;
    const months = v.years! * 12, f = feeLoan({ amount: v.amount!, ratePct: v.rate!, months, feePct: v.fee!, fee: own?.total });
    if (!f) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const s = f.schedule, first = s.rows[0]!;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        ...(own ? [{ label: `Processing fee (incl. ${own.gstPct}% GST)`, value: rs(own.total) }] : []),
        { label: 'Amount credited', value: rs(f.inHand) },
        { label: 'Total interest', value: short(s.interest) },
        { label: 'APR with fee', value: pct(f.truePct) },
      ],
      split: [
        { label: 'Credited to you', value: f.inHand, shown: short(f.inHand) },
        { label: own ? 'Fee with GST' : 'Fee', value: f.fee, shown: short(f.fee) },
        { label: 'Interest', value: s.interest, shown: short(s.interest) },
      ],
      insight: f.fee > 0
        ? `Only ${rs(f.inHand)} reaches you, so the true yearly cost (APR) is ${pct(f.truePct)}, not ${pct(v.rate!)}.`
        : `With no processing fee, the APR is the same as the ${pct(v.rate!)} interest rate.`,
      working: [
        { title: 'Amount credited', lines: [
          { label: 'Loan amount', value: rs(v.amount!) },
          { op: '−', label: 'Processing fee', note: `${pct(share)} of the loan`, value: rs(own?.fee ?? f.fee) },
          ...(own ? [{ op: '−' as const, label: 'GST on the fee', note: `${own.gstPct}%`, value: rs(own.gst) }] : []),
          { op: '=', label: 'Amount credited', value: rs(f.inHand) },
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
          { label: 'Amount credited', value: rs(f.inHand) },
          { label: `Repaid in ${months} EMIs of`, note: 'before rounding up', value: `₹${inr(f.exact, 2)}` },
          { op: '=', label: 'Annual rate that equates the two', note: 'solved by iteration, monthly rate × 12', value: pct(f.truePct) },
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
  title: (r) => `Personal Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `A personal loan of ${r.caseLine}: EMI ${r.headline.value}, ${r.figures[0]!.value} credited and an APR of ${r.figures[2]!.value} with the fee included.`,
  capsule: (r, v) => `A personal loan of ${short(v.amount!)} at ${pct(v.rate!)} a year over ${yrs(v.years!)} has an EMI of ${r.headline.value} and costs ${r.figures[1]!.value} in interest. ${v.fee! > 0 ? `A ${pct(v.fee!)} processing fee is deducted upfront, so only ${r.figures[0]!.value} is credited to your account. With that fee included, the annual percentage rate (APR) is ${r.figures[2]!.value}.` : `With no processing fee, the full ${r.figures[0]!.value} is credited to your account, and the annual percentage rate (APR) is ${r.figures[2]!.value}.`}`,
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
    'The processing fee is deducted upfront. GST on the fee is not added unless you include it.',
    'APR is the annual rate at which the EMIs repay exactly the amount credited, as in RBI\'s own illustration.',
    'Loan insurance and foreclosure charges are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the Key Facts Statement and the annual percentage rate, with a worked illustration)', href: RULES.apr.url, date: RULES.apr.read },
  ],
  related: ['flat-vs-reducing-rate-calculator', 'credit-card-interest-calculator', 'loan-amount-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month`,
});
export default personalSpec();
