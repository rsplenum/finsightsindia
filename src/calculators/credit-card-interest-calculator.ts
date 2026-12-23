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
const dMin = least(D), dFixed = fixed(D);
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
  lede: 'How long a card balance takes to clear, and the interest it costs, at a fixed payment or the minimum due.',
  fields: [
    rupees('balance', 'Balance on the card', D.balance, 1000, 10000000, 5000, [25000, 50000, 100000, 200000, 500000]),
    percent('rate', 'Interest rate a month', D.rate, 0.5, 5, 0.05, [2.5, 3, 3.5, 3.75], { hint: 'Cards quote the rate by the month. It is on the statement.' }),
    choice('mode', 'Each month you pay', D.mode, [{ value: 1, label: 'A fixed amount' }, { value: 0, label: 'Only the minimum due' }]),
    rupees('pay', 'Fixed payment a month', D.pay, 100, 10000000, 500, [4000, 5000, 10000, 20000]),
    percent('min', 'Minimum due, as a share of what is owed', D.min, 1, 25, 0.5, [5, 10], { more: true, hint: 'Each card sets its own. The statement shows it.' }),
    rupees('floor', 'Smallest minimum due', D.floor, 0, 10000, 50, [100, 200, 500], { more: true }),
  ],
  compute(v) {
    const isFixed = v.mode === 1;
    const caseLine = `${short(v.balance!)} at ${pct(v.rate!)} a month, paying ${isFixed ? `${rs(v.pay!)} a month` : `the minimum due (${minimum(v)})`}`;
    const p = isFixed ? fixed(v) : least(v);
    if (!clears(p)) {
      return none(caseLine, isFixed
        ? `At ${rs(v.pay!)} a month this balance never clears: the first month's interest alone is ${rs(p.never.interest)}. Only a payment above that brings the balance down.`
        : `A minimum due of ${minimum(v)}${v.floor! > 0 ? ',' : ''} does not clear this balance at ${pct(v.rate!)} a month: in month ${p.never.k} the interest is ${rs(p.never.interest)} and the payment ${rs(p.never.payment)}.`);
    }
    const r1 = p.rows[0]!, other = isFixed ? least(v) : fixed(v, p.first);
    const insight = !clears(other) ? `Interest is ${pct(v.rate!)} a month, which grows to ${pct(yearlyOfMonthly(v.rate!))} over a year when it is left to build.`
      : isFixed
        ? `Paying only the minimum due instead (${minimum(v, ' of what is owed')}) would take ${span(other.months)} and cost ${short(other.interest)} in interest, against ${short(p.interest)} here.`
        : `The minimum due shrinks as the balance does, which is what stretches the debt. Holding the payment at the first month's ${rs(p.first)} would clear the card in ${span(other.months)} and cost ${short(other.interest)} in interest, against ${short(p.interest)}.`;
    return {
      caseLine,
      headline: { label: 'Time to clear the balance', brief: 'Time to clear', value: span(p.months) },
      figures: [
        { label: 'Total interest', value: short(p.interest), tone: 'bad' },
        { label: 'Total you pay', value: short(p.paid) },
        { label: `${pct(v.rate!)} a month, over a year`, value: pct(yearlyOfMonthly(v.rate!)) },
      ],
      split: [{ label: 'Balance', value: v.balance!, shown: short(v.balance!) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight,
      working: [
        { title: 'The first month', lines: [
          { label: 'Balance', value: rs(r1.opening) },
          { op: '×', label: 'Interest for the month', value: pct(v.rate!) },
          { op: '=', label: 'Interest charged', value: rs(r1.interest) },
          { op: '+', label: 'Balance', value: rs(r1.opening) },
          { op: '−', label: isFixed ? 'Your payment' : 'Minimum due', note: isFixed ? undefined : minimum(v, ' of the balance with its interest'), value: rs(r1.paid) },
          { op: '=', label: 'Owed after the first month', value: rs(r1.closing) },
        ] },
        { title: 'Until nothing is owed', lines: [
          ...(p.months === 1 ? [{ label: 'One payment, of all that is owed', value: rs(p.last) }] : [
            isFixed
              ? { label: `${p.months - 1} payments of ${rs(v.pay!)}`, value: rs(p.paid - p.last) }
              : { label: `${p.months - 1} payments, falling from ${rs(p.first)}`, value: rs(p.paid - p.last) },
            { op: '+' as const, label: 'The last payment', note: 'whatever is still owed', value: rs(p.last) },
          ]),
          { op: '=', label: 'Total you pay', value: rs(p.paid) },
          { op: '−', label: 'Balance at the start', value: rs(v.balance!) },
          { op: '=', label: 'Total interest', value: rs(p.interest) },
          { label: 'Number of payments', value: String(p.months) },
          { op: '=', label: 'Time to clear the balance', value: span(p.months) },
        ] },
      ],
      years: {
        head: ['Year', 'You pay (₹)', 'Of which interest (₹)', 'Still owed at year end (₹)'],
        partLabels: ['Balance cleared', 'Interest'],
        // Each year: what was owed, plus the year's interest, less what was paid.
        ledger: { balance: 2, plus: [1], minus: [0], open: rs(v.balance!).slice(1) },
        rows: p.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.paid).slice(1), rs(y.interest).slice(1), rs(y.closing).slice(1)], parts: [y.paid - y.interest, y.interest] })),
        foot: ['All years', rs(p.paid).slice(1), rs(p.interest).slice(1), '0'],
      },
    };
  },
  title: (r) => `Credit Card Interest: ${r.caseLine.split(' at ')[0]} takes ${r.headline.value}`,
  description: (r) => `${r.caseLine}: cleared in ${r.headline.value} with ${r.figures[0]!.value} of interest. Compare a fixed payment with the minimum due.`,
  capsule: (r, v) => `A card balance that is not paid in full is charged interest every month on what is still owed. ${short(v.balance!)} at ${pct(v.rate!)} a month, with ${v.mode === 1 ? `${rs(v.pay!)} paid every month` : 'only the minimum due paid each month'} and nothing new spent, takes ${r.headline.value} to clear and costs ${r.figures[0]!.value} in interest. Left to build, ${pct(v.rate!)} a month comes to ${r.figures[2]!.value} a year.`,
  quick(v) {
    // A row is a way of paying: the minimum due, or a fixed amount. One that never clears the balance is left out.
    const row = (first: string, p: ReturnType<typeof payDown>, set: Record<string, number>) => (clears(p) ? [{ cells: [first, span(p.months), rs(p.interest).slice(1), rs(p.paid).slice(1)], set }] : []);
    return {
      caption: `Clearing ${short(v.balance!)} at ${pct(v.rate!)} a month, by what is paid each month`,
      head: ['Paid each month', 'Time to clear', 'Total interest (₹)', 'Total paid (₹)'],
      rows: [
        ...row('Minimum due only', least(v), { mode: 0 }),
        ...PAYMENTS(v.balance!).flatMap((pay) => row(rs(pay), fixed(v, pay), { mode: 1, pay })),
      ],
      note: `The minimum due is ${minimum(v, ' of what is owed')}; each card sets its own. Tap a row to pay that way. The balance and the rate stay as you set them.`,
    };
  },
  sections: [
    { h: 'Interest starts when a bill is not paid in full', body: [
      'A card bill paid in full by its due date costs nothing: the weeks between a purchase and the due date are free. Pay less than the full bill and that changes. Interest is charged on what is left, and the free period is gone for new purchases too, until the card is cleared; RBI requires issuers to say so in their terms. From then on the balance behaves like a loan at the card\'s monthly rate. Issuers call a balance carried over in this way revolving credit.',
      `Card rates are quoted by the month, which hides their size. ${pct(D.rate)} a month is ${pct(yearly(D.rate))} a year if the interest is paid off each month, and ${pct(yearlyOfMonthly(D.rate))} if it is left to build on itself.`,
    ] },
    { h: 'The minimum due keeps the card running, not the debt falling', body: [
      `Each statement shows a small amount that must be paid to avoid a late fee: a share of what is owed. Because it is a share, it shrinks as the balance shrinks, so the balance falls ever more slowly. On ${short(D.balance)} at ${pct(D.rate)} a month, paying only a minimum of ${pct(D.min)} takes ${clears(dMin) ? span(dMin.months) : 'longer than this page counts'} and costs ${clears(dMin) ? short(dMin.interest) : 'far more'} in interest; a fixed ${rs(D.pay)} a month takes ${clears(dFixed) ? span(dFixed.months) : 'longer'} and costs ${clears(dFixed) ? short(dFixed.interest) : 'more'}. The amount is called the minimum amount due.`,
      'RBI\'s rules say the minimum due must be set so that the debt cannot grow while it is being paid, which means it has to cover at least the month\'s interest and charges, and that statements must warn that paying only the minimum stretches repayment over months or years. RBI\'s own example: on ₹10,000 at 2% a month, the month\'s interest is ₹200, so the minimum due cannot be less than that plus the month\'s tax and charges.',
    ] },
    { h: 'What a real statement adds', body: [
      'This sum assumes nothing more is spent on the card and counts interest alone. A real statement adds GST on the interest and on fees, a late fee if the minimum is missed, and interest worked by the day from the date of each purchase. All of these make the true cost higher than the figure above; none makes it lower.',
      'A loan at a lower rate that clears the card at once can cost much less: the <a href="/personal-loan-emi-calculator/">personal loan EMI calculator</a> works that EMI and its true yearly cost, to set beside the figures here.',
    ] },
  ],
  conventions: [
    'Nothing new is spent on the card, and each payment is made on time.',
    'Interest is charged once a month, at the monthly rate, on the balance at the start of the month, to the nearest rupee. A real card works interest by the day from each purchase.',
    'A fixed payment is the same every month; the last payment is whatever is still owed.',
    `The minimum due is the share typed, of the balance with that month's interest, rounded up to the rupee and never below the smallest amount typed. It opens at ${pct(MIN.pct)} and ${rs(MIN.floor)}: an example, not any issuer's terms.`,
    'GST on interest and fees is not included: its rate was not read from an official source for this page, so it is left out, not guessed. Late fees, annual fees and cash-advance charges are not included either.',
    'The yearly figure beside the answer is the monthly rate left to build on itself for twelve months.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Cards and Debit Cards: Issuance and Conduct Directions 2025, paragraph 23 (the minimum due, the warning on statements, and the loss of the interest-free period)', href: RULES.cards.url, date: RULES.cards.read },
  ],
  related: ['personal-loan-emi-calculator', 'emi-calculator', 'compound-interest-calculator', 'loan-amount-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]} on a card: ${r.headline.value} to clear`,
};
export default spec;
