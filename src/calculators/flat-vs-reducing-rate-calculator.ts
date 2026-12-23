import type { Result, Spec } from '../kit/types';
import { flatLoan } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { castRunning, inr } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 500000, flat: 10, years: 3 };
const trueAt = (flat: number, y: number) => flatLoan({ amount: D.amount, flatPct: flat, months: y * 12 })!.truePct;

const spec: Spec = {
  slug: 'flat-vs-reducing-rate-calculator',
  group: 'loans',
  name: 'Flat vs reducing rate',
  h1: 'Flat rate to reducing rate calculator',
  lede: 'What a flat interest rate really costs, as the reducing-balance rate banks quote.',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 10000, 100000000, 10000, [100000, 300000, 500000, 1000000]),
    percent('flat', 'Flat rate quoted, a year', D.flat, 0.5, 30, 0.25, [6, 8, 10, 12, 15]),
    years('years', 'Loan tenure', D.years, 1, 10, [1, 2, 3, 5, 7]),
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
      headline: { label: 'The same loan as a reducing-balance rate', brief: 'On a reducing balance', value: pct(f.truePct), unit: 'a year' },
      figures: [
        { label: 'Instalment a month', value: rs(f.instalment) },
        { label: 'Interest at the flat rate', value: rs(f.interest) },
        { label: `Interest if ${pct(v.flat!)} were charged on what is owed`, value: rs(f.atQuoted.interest) },
        { label: 'The flat rate costs more by', value: rs(extra), tone: 'bad' },
      ],
      split: [
        { label: `Interest at ${pct(v.flat!)} on what is owed`, value: f.atQuoted.interest, shown: short(f.atQuoted.interest) },
        { label: 'Extra from charging it flat', value: extra, shown: short(extra) },
      ],
      insight: `A flat ${pct(v.flat!)} costs the same as ${pct(f.truePct)} on a reducing balance. The figure to set beside a bank's quoted rate is ${pct(f.truePct)}, not ${pct(v.flat!)}.`,
      working: [
        { title: 'The flat sum', lines: [
          { label: 'Loan amount', value: rs(v.amount!) },
          { op: '×', label: 'Flat rate for the whole tenure', note: `${pct(v.flat!)} × ${yrs(v.years!)}`, value: pct(f.wholePct) },
          { op: '=', label: 'Interest', value: rs(f.interest) },
          { op: '+', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total to repay', value: rs(f.paid) },
          { op: '÷', label: 'Number of instalments', value: String(months) },
          { op: '=', label: 'Instalment a month', note: 'collected to the rupee above', value: `₹${inr(f.exact, 2)}` },
        ] },
        { title: 'The rate on what is owed that gives the same instalment', lines: [
          { label: 'Month 1: interest on the full loan', note: `${rs(v.amount!)} × ${pct(f.truePct)} ÷ 12`, value: p2(paise(r1.interest)) },
          { op: '+', label: 'Month 1: loan repaid', value: p2(paise(f.asReducing.first) - paise(r1.interest)) },
          { op: '=', label: 'Instalment a month', value: p2(paise(f.asReducing.first)) },
          { label: `Owed after ${months} such instalments`, note: 'each month\'s interest on what is still owed', value: rs(Math.abs(f.asReducing.rows.at(-1)!.closing)) },
          { op: '=', label: 'Reducing-balance rate', note: 'found by trial until the loan ends at nothing', value: pct(f.truePct) },
        ] },
      ],
      years: {
        head: ['Year', 'Loan repaid (₹)', 'Interest inside the instalments (₹)', 'Still owed at year end (₹)'],
        partLabels: ['Loan repaid', 'Interest'],
        ledger: { balance: 2, minus: [0], open: rs(v.amount!).slice(1) },
        rows: yearRows.map((y, i) => ({ label: String(i + 1), cells: [rs(y.repaid).slice(1), rs(y.interest).slice(1), rs(y.owed).slice(1)], parts: [y.repaid, y.interest] })),
        foot: ['All years', rs(repaid.reduce((a, b) => a + b, 0)).slice(1), rs(interest.reduce((a, b) => a + b, 0)).slice(1), rs(owed).slice(1)],
      },
    };
  },
  title: (r) => `Flat to Reducing Rate Calculator: ${r.caseLine.split(' at ')[1]!.split(' over ')[0]} is really ${r.headline.value}`,
  description: (r) => `${r.caseLine} costs the same as ${r.headline.value} a year on a reducing balance. See the instalment, the extra interest and the working.`,
  capsule: (r, v) => `A flat rate charges interest on the full loan for the whole tenure, even as the loan is repaid. On ${short(v.amount!)} at ${pct(v.flat!)} flat over ${yrs(v.years!)}, the interest is ${r.figures[1]!.value} and the instalment ${r.figures[0]!.value}. The same instalments on a reducing balance, where interest is charged only on what is still owed, work out to ${r.headline.value} a year.`,
  quick(v) {
    return {
      caption: `What a flat rate really is, on ${short(v.amount!)} over ${yrs(v.years!)}`,
      head: ['Flat rate (%)', 'Reducing-balance rate (%)', 'Instalment a month (₹)', 'Interest (₹)'],
      rows: [5, 6, 7, 8, 10, 12, 15].flatMap((flat) => {
        const f = flatLoan({ amount: v.amount!, flatPct: flat, months: v.years! * 12 });
        return f ? [{ cells: [String(flat), f.truePct.toFixed(2), rs(f.instalment).slice(1), rs(f.interest).slice(1)], set: { flat } }] : [];
      }),
      note: 'Tap a flat rate to set the calculator to it. The amount and the tenure stay as you set them.',
    };
  },
  sections: [
    { h: 'One number, two different costs', body: [
      'With a flat rate the lender works the interest once, on the whole amount for the whole time, adds it to the loan and divides by the number of instalments. Yet with every instalment part of the loan goes back to the lender. By the middle of the tenure about half has been repaid, and the borrower is still charged as if all of it were owed.',
      'A bank loan is charged differently: each month\'s interest is on what is still owed that month, so it falls as the loan is repaid. That is why a flat rate works out close to double on the bank\'s scale. The bank\'s way is called the reducing-balance or diminishing-balance method.',
    ] },
    { h: 'The gap changes with the tenure', body: [
      `The two scales do not differ by a fixed amount. A flat ${pct(D.flat)} is ${pct(trueAt(D.flat, 1))} on a reducing balance over one year, ${pct(trueAt(D.flat, 3))} over three, ${pct(trueAt(D.flat, 5))} over five and ${pct(trueAt(D.flat, 10))} over ten. Two flat quotes can only be set side by side if their tenures match; changed to reducing-balance rates, any two loans can.`,
    ] },
    { h: 'Where flat rates turn up, and the figure to ask for', body: [
      'Flat rates are often quoted by dealers and finance companies for vehicles and consumer goods, and for small loans repaid weekly or monthly. The number sounds low because it is on a different scale.',
      'RBI requires a bank to hand every borrower a statement of the loan\'s key facts before signing, with the yearly cost of the loan worked out on the reducing balance and all charges counted. That figure is the annual percentage rate, or APR. It is on the same scale as the headline above, and it also counts fees, which this page leaves out; the <a href="/personal-loan-emi-calculator/">personal loan EMI calculator</a> adds a fee to the sum.',
    ] },
  ],
  conventions: [
    'Flat interest is the loan amount × the flat rate × the years, to the nearest rupee. The instalment is the loan plus that interest, divided by the number of months.',
    'The reducing-balance rate is the yearly rate, charged monthly on what is still owed, at which the same instalments repay the loan exactly. It is found by halving the range of possible rates until the loan ends at nothing, and is a monthly rate times 12.',
    'The rate is worked on the instalment before rounding. A lender collects the instalment rounded up to the rupee, which is shown beside the answer.',
    'The year-by-year table lays the flat loan\'s own instalments out at the reducing-balance rate found, to show how much of each year\'s payments is interest.',
    'Fees and charges are not included; with them the yearly cost is higher still.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the annual percentage rate, worked on the reducing balance)', href: RULES.apr.url, date: RULES.apr.read },
  ],
  related: ['car-loan-emi-calculator', 'personal-loan-emi-calculator', 'emi-calculator', 'simple-interest-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[1]!.split(' over ')[0]} for ${r.caseLine.split(' over ')[1]} is really ${r.headline.value}`,
};
export default spec;
