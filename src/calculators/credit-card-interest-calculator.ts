import type { Result, Spec } from '../kit/types';
import { clears, payDown, yearlyOfMonthly } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { pct, rs, short, span } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const MIN = RULES.cardMinimum;
const D = { balance: 100000, rate: 3.5, mode: 1, pay: 5000, min: MIN.pct, floor: MIN.floor };
const yearly = (monthly: number) => +(monthly * 12).toFixed(4);
const fixed = (v: Record<string, number>, pay = v.pay!) => payDown({ balance: v.balance!, ratePct: yearly(v.rate!), payment: pay });
const least = (v: Record<string, number>) => payDown({ balance: v.balance!, ratePct: yearly(v.rate!), minPct: v.min!, floor: v.floor! });
/** The minimum due in words: its share (`of` says of what), and its floor where there is one. */
const minimum = (v: Record<string, number>, of = '') => `${pct(v.min!)}${of}${v.floor! > 0 ? `, at least ${rs(v.floor!)}` : ''}`;
/** Ready fixed payments for a balance: 4% to 25% of it a month, each a round figure the box allows. */
const PAYMENTS = (balance: number) => {
  const round = (x: number) => { const unit = Math.pow(10, Math.max(2, Math.floor(Math.log10(x)) - 1)); return Math.min(10000000, Math.max(100, Math.round(x / unit) * unit)); };
  return [...new Set([4, 5, 7.5, 10, 15, 25].map((share) => round((balance * share) / 100)))];
};

const spec: Spec = {
  slug: 'credit-card-interest-calculator',
  group: 'loans',
  name: 'Credit card interest',
  h1: 'Credit card interest calculator',
  lede: 'Time and interest to clear a card balance.',
  fields: [
    rupees('balance', 'Outstanding card balance', D.balance, 1000, 10000000, 5000, [50000, 100000, 200000, 500000]),
    choice('mode', 'Monthly payment', D.mode, [{ value: 1, label: 'A fixed amount' }, { value: 0, label: 'Only the minimum due' }]),
    percent('rate', 'Interest rate a month', D.rate, 0.5, 5, 0.05, [2.5, 3, 3.5, 3.75], { half: true, hint: 'Cards quote a monthly rate. Check your statement.' }),
    rupees('pay', 'Fixed amount a month', D.pay, 100, 10000000, 500, [5000, 10000, 20000], { half: true }),
    percent('min', 'Minimum due (% of balance)', D.min, 1, 25, 0.5, [5, 10], { more: true, hint: 'Set by the card issuer. Check your statement.' }),
    rupees('floor', 'Lowest minimum due', D.floor, 0, 10000, 50, [100, 200, 500], { more: true }),
  ],
  compute(v) {
    const isFixed = v.mode === 1;
    const caseLine = `${short(v.balance!)} at ${pct(v.rate!)} a month, paying ${isFixed ? `${rs(v.pay!)} a month` : `the minimum due (${minimum(v)})`}`;
    const p = isFixed ? fixed(v) : least(v);
    if (!clears(p)) {
      return none(caseLine, isFixed
        ? `At ${rs(v.pay!)} a month this balance never clears, because the first month's interest alone is ${rs(p.never.interest)}. Pay more than that to bring it down.`
        : `A minimum due of ${minimum(v)}${v.floor! > 0 ? ',' : ''} does not clear this balance at ${pct(v.rate!)} a month: in month ${p.never.k} the interest is ${rs(p.never.interest)} and the payment ${rs(p.never.payment)}.`);
    }
    const r1 = p.rows[0]!, other = isFixed ? least(v) : fixed(v, p.first);
    const insight = !clears(other) ? `${pct(v.rate!)} a month compounds to ${pct(yearlyOfMonthly(v.rate!))} a year on an unpaid balance.`
      : isFixed
        ? `Paying only the minimum due (${minimum(v, ' of the balance')}) would take ${span(other.months)} and cost ${short(other.interest)} in interest, against ${short(p.interest)} here.`
        : `The minimum due falls as the balance falls, so the debt drags on. Paying a steady ${rs(p.first)} a month clears it in ${span(other.months)} with ${short(other.interest)} of interest, against ${short(p.interest)}.`;
    return {
      caseLine,
      headline: { label: 'Time to clear the balance', brief: 'Time to clear', value: span(p.months) },
      figures: [
        { label: 'Total interest', value: short(p.interest), tone: 'bad' },
        { label: 'Total paid', value: short(p.paid) },
        { label: 'Effective yearly rate', value: pct(yearlyOfMonthly(v.rate!)) },
      ],
      split: [{ label: 'Balance', value: v.balance!, shown: short(v.balance!) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight,
      working: [
        { title: 'Month 1', lines: [
          { label: 'Balance', value: rs(r1.opening) },
          { op: '×', label: 'Monthly interest rate', value: pct(v.rate!) },
          { op: '=', label: 'Interest charged', value: rs(r1.interest) },
          { op: '+', label: 'Balance', value: rs(r1.opening) },
          { op: '−', label: isFixed ? 'Your payment' : 'Minimum due', note: isFixed ? undefined : minimum(v, ' of the balance with its interest'), value: rs(r1.paid) },
          { op: '=', label: 'Outstanding after month 1', value: rs(r1.closing) },
        ] },
        { title: 'Until the balance is zero', lines: [
          ...(p.months === 1 ? [{ label: 'One payment of the full balance', value: rs(p.last) }] : [
            isFixed
              ? { label: `${p.months - 1} payments of ${rs(v.pay!)}`, value: rs(p.paid - p.last) }
              : { label: `${p.months - 1} payments, falling from ${rs(p.first)}`, value: rs(p.paid - p.last) },
            { op: '+' as const, label: 'Last payment', note: 'the remaining balance', value: rs(p.last) },
          ]),
          { op: '=', label: 'Total paid', value: rs(p.paid) },
          { op: '−', label: 'Balance at the start', value: rs(v.balance!) },
          { op: '=', label: 'Total interest', value: rs(p.interest) },
          { label: 'Number of payments', value: String(p.months) },
          { op: '=', label: 'Time to clear the balance', value: span(p.months) },
        ] },
      ],
      years: {
        head: ['Year', 'You pay (₹)', 'Interest (₹)', 'Outstanding (₹)'],
        partLabels: ['Principal cleared', 'Interest'],
        // Each year: what was owed, plus the year's interest, less what was paid.
        ledger: { balance: 2, plus: [1], minus: [0], open: rs(v.balance!).slice(1) },
        rows: p.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.paid).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.paid - y.interest, y.interest] })),
        foot: ['All years', rs(p.paid).slice(1), rs(p.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Credit Card Interest: ${r.caseLine.split(' at ')[0]} takes ${r.headline.value}`,
  description: (r) => `${r.caseLine}: cleared in ${r.headline.value} with ${r.figures[0]!.value} of interest. Compare a fixed payment with the minimum due.`,
  capsule: (r, v) => `A credit card balance that is not paid in full is charged interest every month on the outstanding amount. ${short(v.balance!)} at ${pct(v.rate!)} a month, with ${v.mode === 1 ? `a fixed ${rs(v.pay!)} paid every month` : 'only the minimum due paid each month'} and no new spending, takes ${r.headline.value} to clear and costs ${r.figures[0]!.value} in interest. Compounded, ${pct(v.rate!)} a month is ${r.figures[2]!.value} a year.`,
  quick(v) {
    // A row is a way of paying: the minimum due, or a fixed amount. One that never clears the balance is left out.
    const row = (first: string, p: ReturnType<typeof payDown>, set: Record<string, number>) => (clears(p) ? [{ cells: [first, span(p.months), rs(p.interest).slice(1), rs(p.paid).slice(1)], set }] : []);
    return {
      caption: `Time to clear ${short(v.balance!)} at ${pct(v.rate!)} a month, by payment`,
      head: ['Paid each month', 'Time to clear', 'Total interest (₹)', 'Total paid (₹)'],
      rows: [
        ...row('Minimum due only', least(v), { mode: 0 }),
        ...PAYMENTS(v.balance!).flatMap((pay) => row(rs(pay), fixed(v, pay), { mode: 1, pay })),
      ],
      note: `The minimum due is ${minimum(v, ' of the balance')}; each issuer sets its own. Tap a row to load that payment. Other inputs stay the same.`,
    };
  },
  conventions: [
    'No new spending on the card, and every payment is made on time.',
    'Interest is charged once a month on the opening balance. Actual cards calculate it daily from the date of each purchase.',
    `The minimum due opens at ${pct(MIN.pct)} of the balance or ${rs(MIN.floor)}, whichever is higher. This is an example, not any issuer's terms.`,
    'GST on interest, late fees, annual fees and cash-advance charges are not included, so the actual cost is higher.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Cards and Debit Cards: Issuance and Conduct Directions 2025, paragraph 23 (the minimum due, the warning on statements, and the loss of the interest-free period)', href: RULES.cards.url, date: RULES.cards.read },
  ],
  related: ['personal-loan-emi-calculator', 'emi-calculator', 'compound-interest-calculator', 'loan-amount-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]} on a card: ${r.headline.value} to clear`,
};
export default spec;
