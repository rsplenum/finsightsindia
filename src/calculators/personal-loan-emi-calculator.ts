import type { Result, Spec } from '../kit/types';
import { feeLoan } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { inr } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { amount: 500000, rate: 13, years: 3, fee: 2 };
const base = feeLoan({ amount: D.amount, ratePct: D.rate, months: D.years * 12, feePct: D.fee })!;
const oneYear = feeLoan({ amount: D.amount, ratePct: D.rate, months: 12, feePct: D.fee })!;

const spec: Spec = {
  slug: 'personal-loan-emi-calculator',
  group: 'loans',
  rank: 4,
  name: 'Personal loan EMI',
  h1: 'Personal loan EMI calculator',
  lede: 'The EMI of a personal loan, what reaches your account after the fee, and what the loan really costs a year.',
  fields: [
    rupees('amount', 'Loan amount', D.amount, 10000, 10000000, 10000, [100000, 200000, 300000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', D.rate, 5, 40, 0.05, [10.5, 12, 13, 15, 18]),
    years('years', 'Loan tenure', D.years, 1, 7, [1, 2, 3, 4, 5]),
    percent('fee', 'Processing fee', D.fee, 0, 10, 0.25, [0, 1, 2, 3], { hint: 'A share of the loan, taken out before the money reaches you. Type it with its tax if you know it.' }),
  ],
  compute(v) {
    const caseLine = `${short(v.amount!)} at ${pct(v.rate!)} over ${yrs(v.years!)}, ${v.fee! > 0 ? `${pct(v.fee!)} fee` : 'no fee'}`;
    const months = v.years! * 12, f = feeLoan({ amount: v.amount!, ratePct: v.rate!, months, feePct: v.fee! });
    if (!f) return none(caseLine, 'These figures do not make a loan. Check the amount and the tenure.');
    const s = f.schedule, first = s.rows[0]!;
    return {
      caseLine,
      headline: { label: 'Monthly EMI', value: rs(s.first) },
      figures: [
        { label: 'Reaches your account', value: rs(f.inHand) },
        { label: 'Total interest', value: short(s.interest) },
        { label: 'Cost a year with the fee counted', value: pct(f.truePct) },
      ],
      split: [
        { label: 'Reaches you', value: f.inHand, shown: short(f.inHand) },
        { label: 'Fee', value: f.fee, shown: short(f.fee) },
        { label: 'Interest', value: s.interest, shown: short(s.interest) },
      ],
      insight: f.fee > 0
        ? `You repay a loan of ${short(v.amount!)} but only ${rs(f.inHand)} reaches you. On the money you actually get, the loan costs ${pct(f.truePct)} a year, not ${pct(v.rate!)}.`
        : `With no fee, all ${short(v.amount!)} reaches you and the loan costs its stated ${pct(v.rate!)} a year.`,
      working: [
        { title: 'What reaches your account', lines: [
          { label: 'Loan amount', value: rs(v.amount!) },
          { op: '−', label: 'Processing fee', note: `${pct(v.fee!)} of the loan`, value: rs(f.fee) },
          { op: '=', label: 'Reaches your account', value: rs(f.inHand) },
        ] },
        { title: 'The EMI, checked in its first month', lines: [
          { label: 'Interest for the month', note: `${rs(first.opening)} × ${pct(v.rate!)} ÷ 12`, value: rs(first.interest) },
          { op: '+', label: 'Loan repaid in the month', value: rs(first.principal) },
          { op: '=', label: 'Monthly EMI', value: rs(s.first) },
        ] },
        { title: 'The whole loan', lines: [
          { label: `${s.count} EMIs`, note: `${s.count - 1} of ${rs(s.first)} and a last one of ${rs(s.last)}`, value: rs(s.paid) },
          { op: '−', label: 'Loan amount', value: rs(v.amount!) },
          { op: '=', label: 'Total interest', value: rs(s.interest) },
        ] },
        { title: 'The cost with the fee counted', lines: [
          { label: 'Money that reached you', value: rs(f.inHand) },
          { label: `Repaid by ${months} instalments of`, note: 'the EMI before it is rounded up', value: `₹${inr(f.exact, 2)}` },
          { op: '=', label: 'The yearly rate that makes those two match', note: 'found by trial, a monthly rate × 12', value: pct(f.truePct) },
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
  title: (r) => `Personal Loan EMI Calculator: ${r.headline.value} a month on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `A personal loan of ${r.caseLine}: EMI ${r.headline.value}, ${r.figures[0]!.value} in your account, and a true cost of ${r.figures[2]!.value} a year.`,
  capsule: (r, v) => `A personal loan of ${short(v.amount!)} at ${pct(v.rate!)} a year over ${yrs(v.years!)} has an EMI of ${r.headline.value} and costs ${r.figures[1]!.value} in interest. ${v.fee! > 0 ? `A processing fee of ${pct(v.fee!)} is taken out first, so ${r.figures[0]!.value} reaches your account. Counting that fee, the loan costs ${r.figures[2]!.value} a year.` : `With no processing fee, the whole ${r.figures[0]!.value} reaches your account, and the loan costs ${r.figures[2]!.value} a year.`}`,
  quick(v) {
    return {
      caption: `Personal loan EMI by amount, at ${pct(v.rate!)} over ${yrs(v.years!)} with ${v.fee! > 0 ? `a ${pct(v.fee!)} fee` : 'no fee'}`,
      head: ['Loan', 'EMI a month (₹)', 'Reaches your account (₹)', 'Total interest (₹)'],
      rows: [100000, 200000, 300000, 500000, 750000, 1000000].flatMap((amount) => {
        const f = feeLoan({ amount, ratePct: v.rate!, months: v.years! * 12, feePct: v.fee! });
        return f ? [{ cells: [short(amount), rs(f.schedule.first).slice(1), rs(f.inHand).slice(1), rs(f.schedule.interest).slice(1)], set: { amount } }] : [];
      }),
      note: 'Tap a loan amount to set the loan to it. The rate, the tenure and the fee stay as you set them.',
    };
  },
  sections: [
    { h: 'Nothing is pledged, so the rate is higher and the loan shorter', body: [
      'A home or car loan is backed by the home or the car: if the EMIs stop, the lender can sell it. A personal loan has nothing behind it but the borrower\'s income and repayment record. The lender prices that risk into the rate and keeps the loan short, a few years at most, and two borrowers can be quoted very different rates for the same amount. A loan with nothing pledged is called an unsecured loan.',
    ] },
    { h: 'The fee comes out before the money arrives', body: [
      `Most lenders charge a processing fee as a share of the loan and deduct it up front. On ${short(D.amount)} with a ${pct(D.fee)} fee, ${rs(base.inHand)} is paid out, yet the EMI and the interest are worked on the full ${short(D.amount)}. Paying interest on money never received makes the loan dearer than its rate says: ${pct(base.truePct)} a year here against a stated ${pct(D.rate)}. The shorter the loan, the more the fee weighs, since it is spread over fewer months: the same loan over one year costs ${pct(oneYear.truePct)}.`,
      'RBI requires a bank to give every borrower a statement of the loan\'s key facts before signing, with this all-in yearly cost worked out and every charge listed; a charge not on it cannot be added later without the borrower\'s consent. The all-in cost is the annual percentage rate, or APR, and the statement is the Key Facts Statement.',
    ] },
    { h: 'What the figures leave out', body: [
      'A lender may add insurance, documentation or other charges, and tax on the fee. Each one lowers what reaches you or adds to what you pay; put the total into the fee box as a share of the loan to see the full cost. Charges for closing the loan early, where the loan has them, are not counted.',
      'A card balance carried from month to month is charged interest by the month, which over a year is often well above a personal loan\'s rate; the <a href="/credit-card-interest-calculator/">credit card interest calculator</a> works out what it costs. If a lender quotes a flat rate, the <a href="/flat-vs-reducing-rate-calculator/">flat rate calculator</a> turns it into the kind of rate used on this page.',
    ] },
  ],
  conventions: [
    'Interest is charged each month on the balance at the start of that month, at the yearly rate divided by 12, on the full loan amount.',
    'The processing fee is the share typed, of the loan amount, to the nearest rupee, and is taken out of the money paid to you. Tax on the fee is not added; type the fee with its tax if you know it.',
    'The EMI is rounded up to the next rupee and each month\'s interest to the nearest rupee; the last EMI is whatever is still owed.',
    'The cost with the fee counted is the yearly rate, charged monthly on the falling balance, at which the instalments repay exactly the money that reached you. It is worked on the EMI before rounding, as in RBI\'s own illustration, and is a monthly rate times 12.',
    'Insurance sold with the loan, other charges and charges for early closure are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the Key Facts Statement and the annual percentage rate, with a worked illustration)', href: RULES.apr.url, date: RULES.apr.read },
  ],
  related: ['flat-vs-reducing-rate-calculator', 'credit-card-interest-calculator', 'loan-amount-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month`,
};
export default spec;
