import type { Result, Spec } from '../kit/types';
import { flatLoan } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { castRunning, inr } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 500000, flat: 10, years: 3 };

const spec: Spec = {
  slug: 'flat-vs-reducing-rate-calculator',
  group: 'loans',
  name: 'Flat vs reducing rate',
  h1: 'Flat rate to reducing rate calculator',
  lede: 'A flat rate as the reducing rate banks quote.',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 10000, 100000000, 10000, [100000, 300000, 500000, 1000000]),
    percent('flat', 'Flat interest rate a year', D.flat, 0.5, 30, 0.25, [8, 10, 12, 15]),
    years('years', 'Loan tenure', D.years, 1, 10, [2, 3, 5, 7]),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.flat!)} flat over ${yrs(v.years!)}`;
    const months = v.years! * 12, f = flatLoan({ amount: v.amount!, flatPct: v.flat!, months });
    if (!f) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const r1 = f.asReducing.rows[0]!, extra = f.extra;
    // Figures printed to the paisa or the rupee are cast, so each sum and each year adds up as printed.
    const paise = (x: number) => Math.round(x * 100), p2 = (n: number) => `₹${inr(n / 100, 2)}`;
    const repaid = castRunning(f.asReducing.years.map((y) => y.principal)), interest = castRunning(f.asReducing.years.map((y) => y.interest));
    let owed = Math.round(v.amount!);
    const yearRows = repaid.map((p, i) => { owed -= p; return { repaid: p, interest: interest[i]!, owed }; });
    return {
      caseLine,
      headline: { label: 'Equivalent reducing-balance rate', brief: 'Reducing rate', value: pct(f.truePct), unit: 'a year' },
      figures: [
        { label: 'Monthly EMI', value: rs(f.instalment) },
        { label: 'Flat-rate interest', value: rs(f.interest) },
        { label: `At ${pct(v.flat!)} reducing`, value: rs(f.atQuoted.interest) },
        { label: 'Extra interest', value: rs(extra), tone: 'bad' },
      ],
      split: [
        { label: `Interest at ${pct(v.flat!)} reducing`, value: f.atQuoted.interest, shown: short(f.atQuoted.interest) },
        { label: 'Extra due to flat rate', value: extra, shown: short(extra) },
      ],
      insight: `A ${pct(v.flat!)} flat rate costs the same as ${pct(f.truePct)} on a reducing balance. When you compare it with a bank loan, compare ${pct(f.truePct)}, not ${pct(v.flat!)}.`,
      working: [
        { title: 'Flat-rate EMI', lines: [
          { label: 'Loan amount', value: rs(v.amount!) },
          { op: '×', label: 'Flat rate for the full tenure', note: `${pct(v.flat!)} × ${yrs(v.years!)}`, value: pct(f.wholePct) },
          { op: '=', label: 'Interest', value: rs(f.interest) },
          { op: '+', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total repayment', value: rs(f.paid) },
          { op: '÷', label: 'Number of instalments', value: String(months) },
          { op: '=', label: 'Monthly EMI', note: 'rounded up when collected', value: `₹${inr(f.exact, 2)}` },
        ] },
        { title: 'Reducing rate with the same EMI', lines: [
          { label: 'Interest in month 1', note: `${rs(v.amount!)} × ${pct(f.truePct)} ÷ 12`, value: p2(paise(r1.interest)) },
          { op: '+', label: 'Principal in month 1', value: p2(paise(f.asReducing.first) - paise(r1.interest)) },
          { op: '=', label: 'Monthly EMI', value: p2(paise(f.asReducing.first)) },
          { label: `Balance after ${months} EMIs`, note: 'interest charged on the reducing balance', value: rs(Math.abs(f.asReducing.rows.at(-1)!.closing)) },
          { op: '=', label: 'Reducing-balance rate', note: 'solved by iteration', value: pct(f.truePct) },
        ] },
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal repaid', 'Interest'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: yearRows.map((y, i) => ({ label: String(i + 1), cells: [rs(y.repaid).slice(1), rs(y.interest).slice(1), rs(y.owed).slice(1)], parts: [y.repaid, y.interest] })),
        foot: ['All years', rs(repaid.reduce((a, b) => a + b, 0)).slice(1), rs(interest.reduce((a, b) => a + b, 0)).slice(1), rs(owed).slice(1)],
      },
    };
  },
  title: (r) => `Flat to Reducing Rate Calculator: ${r.caseLine.split(' at ')[1]!.split(' over ')[0]} = ${r.headline.value} reducing`,
  description: (r) => `${r.caseLine} equals ${r.headline.value} a year on a reducing balance. Check the EMI, the extra interest and the step-by-step conversion.`,
  capsule: (r, v) => `A flat rate charges interest on the original loan for the full tenure, even as you repay it. On ${short(v.amount!)} at ${pct(v.flat!)} flat over ${yrs(v.years!)}, the interest is ${r.figures[1]!.value} and the EMI ${r.figures[0]!.value}. On a reducing balance, where interest is charged only on the outstanding amount, the same EMI works out to ${r.headline.value} a year.`,
  quick(v) {
    return {
      caption: `Flat rate vs reducing rate on ${short(v.amount!)} over ${yrs(v.years!)}`,
      head: ['Flat rate', 'Reducing-balance rate (%)', 'Monthly EMI (₹)', 'Interest (₹)'],
      rows: [5, 6, 7, 8, 10, 12, 15].flatMap((flat) => {
        const f = flatLoan({ amount: v.amount!, flatPct: flat, months: v.years! * 12 });
        return f ? [{ cells: [pct(flat), f.truePct.toFixed(2), rs(f.instalment).slice(1), rs(f.interest).slice(1)], set: { flat } }] : [];
      }),
      note: 'Tap a flat rate to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Flat interest = loan × flat rate × years. The EMI is the loan plus that interest, divided by the number of months.',
    'The reducing rate is the annual rate, charged monthly on the outstanding balance, at which the same EMIs repay the loan exactly.',
    'Lenders round the EMI up to the next rupee; the rate is calculated before rounding.',
    'Processing fees and other charges are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the annual percentage rate, worked on the reducing balance)', href: RULES.apr.url, date: RULES.apr.read },
  ],
  related: ['car-loan-emi-calculator', 'personal-loan-emi-calculator', 'emi-calculator', 'simple-interest-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[1]!.split(' over ')[0]} for ${r.caseLine.split(' over ')[1]}: ${r.headline.value} reducing`,
};
export default spec;
