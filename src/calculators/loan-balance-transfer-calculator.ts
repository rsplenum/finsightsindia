import type { Result, Spec, Values } from '../kit/types';
import { balanceTransfer, emiLoan } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { pct, rs, short, span } from '../kit/format';
import { months, percent, rupees } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { owed: 4000000, left: 180, old: 9.25, next: 8.5, fees: 25000 };
// The same move with the new loan stretched by five years, for the words below.
const gains = (r: Result) => r.headline.label.startsWith('Net savings');
const costsOf = (v: Values) => (v.fees! > 0 ? `${rs(v.fees!)} costs` : 'no costs');
/** Ready rates on offer: a quarter point to a point and a half below the rate paid now, never below what the box allows. */
const OFFERS = (old: number) => [...new Set([0.25, 0.5, 0.75, 1, 1.25, 1.5].map((cut) => Math.max(1, +(old - cut).toFixed(2))))].filter((next) => next < old);

const spec: Spec = {
  slug: 'loan-balance-transfer-calculator',
  group: 'loans',
  name: 'Loan balance transfer',
  h1: 'Loan balance transfer calculator',
  lede: 'Net savings from moving to a lower rate.',
  fields: [
    rupees('owed', 'Outstanding loan', D.owed, 50000, 500000000, 100000, [2000000, 4000000, 5000000, 7500000]),
    months('left', 'Remaining tenure', D.left, 6, 360, [60, 120, 180, 240]),
    percent('old', 'Current rate', D.old, 1, 36, 0.05, [8.75, 9.25, 9.5, 10], { half: true }),
    percent('next', 'New rate offered', D.next, 1, 36, 0.05, [8, 8.25, 8.5, 8.75], { half: true }),
    rupees('fees', 'Total transfer costs', D.fees, 0, 5000000, 1000, [0, 10000, 25000, 50000], { more: true, hint: 'Processing fee, legal and valuation charges, stamp duty, and any foreclosure charge.' }),
  ],
  compute(v) {
    const caseLine = `${short(v.owed!)} for ${span(v.left!)}, from ${pct(v.old!)} to ${pct(v.next!)}, ${costsOf(v)}`;
    if (v.next! >= v.old!) return none(caseLine, `The new rate (${pct(v.next!)}) is not lower than your current rate (${pct(v.old!)}), so a transfer saves nothing.`);
    const t = balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: v.next!, fees: v.fees! });
    if (!t) return none(caseLine, 'These figures do not make a loan. Check the outstanding loan and the remaining tenure.');
    const quarter = +(v.old! - 0.25).toFixed(2) >= 1 ? balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: +(v.old! - 0.25).toFixed(2), fees: 0 }) : undefined;
    const gains = t.net >= 0;
    const back = v.fees! <= 0 ? 'With no transfer costs, you save from the first month.' : t.paysBackIn
      ? `You recover the costs in month ${t.paysBackIn}. If you close or move the loan before then, the transfer loses money.`
      : `The lower EMI never recovers the ${rs(v.fees!)} of costs over the ${span(v.left!)} left.`;
    return {
      caseLine,
      headline: gains ? { label: 'Net savings after costs', brief: 'Net savings', value: short(t.net) } : { label: 'Net loss after costs', brief: 'Net loss', value: short(-t.net) },
      figures: [
        { label: 'Current EMI', value: rs(t.old.first) },
        { label: 'New EMI', value: rs(t.next.first), tone: 'good' },
        v.fees! <= 0 ? { label: 'Transfer costs', value: 'None' } : { label: 'Costs recovered in', value: t.paysBackIn ? span(t.paysBackIn) : 'Never', tone: t.paysBackIn ? undefined : 'bad' as const },
      ],
      split: gains ? [
        { label: 'Interest payable', value: t.next.interest, shown: short(t.next.interest) },
        { label: 'Transfer costs', value: v.fees!, shown: short(v.fees!) },
        { label: 'Net savings', value: t.net, shown: short(t.net) },
      ] : undefined,
      insight: back + (quarter ? ` Every 0.25% off the rate saves about ${short(quarter.saved)} of interest on this loan.` : ''),
      working: [
        { title: 'With the current lender', lines: [
          { label: 'Outstanding loan', value: rs(v.owed!) },
          { label: `EMI at ${pct(v.old!)} over ${v.left} months`, value: rs(t.old.first) },
          { op: '=', label: 'Interest still to pay', value: rs(t.old.interest) },
        ] },
        { title: 'With the new lender', lines: [
          { label: `EMI at ${pct(v.next!)} over ${v.left} months`, value: rs(t.next.first) },
          { op: '=', label: 'Interest still to pay', value: rs(t.next.interest) },
        ] },
        { title: 'Net savings', lines: [
          { label: 'Interest with current lender', value: rs(t.old.interest) },
          { op: '−', label: 'Interest with new lender', value: rs(t.next.interest) },
          { op: '=', label: 'Interest saved', value: rs(t.saved) },
          // A sum is written larger figure first, so it never ends below nothing: when the costs are the larger, they lead.
          ...(gains
            ? [{ op: '−' as const, label: 'Transfer costs', value: rs(v.fees!) }, { op: '=' as const, label: 'Net savings after costs', value: rs(t.net) }]
            : [{ label: 'Transfer costs', value: rs(v.fees!) }, { op: '−' as const, label: 'Interest saved', value: rs(t.saved) }, { op: '=' as const, label: 'Net loss after costs', value: rs(-t.net) }]),
        ] },
        // With no costs there is nothing to earn back, so the block is not shown.
        ...(v.fees! <= 0 ? [] : [{ title: 'Break-even', lines: [
          { label: 'Transfer costs', value: rs(v.fees!) },
          { op: '÷' as const, label: 'EMI reduction a month', value: rs(t.emiLess) },
          { op: '=' as const, label: 'Costs recovered in', note: 'rounded up to a whole month', value: t.paysBackIn ? `${t.paysBackIn} month${t.paysBackIn === 1 ? '' : 's'}` : 'more months than are left' },
        ] }]),
      ],
      years: {
        head: ['Year', 'Interest now (₹)', 'Interest after transfer (₹)', 'Interest saved (₹)'],
        partLabels: ['Interest after transfer', 'Interest saved'],
        rows: t.old.years.map((y, i) => {
          const n = t.next.years[i]?.interest ?? 0;
          return { label: String(i + 1), cells: [rs(y.interest).slice(1), rs(n).slice(1), rs(Math.max(0, y.interest - n)).slice(1)], parts: [n, Math.max(0, y.interest - n)] };
        }),
        foot: ['All years', rs(t.old.interest).slice(1), rs(t.next.interest).slice(1), rs(t.saved).slice(1)],
      },
    };
  },
  title: (r) => `Balance Transfer Calculator: ${r.headline.value} ${gains(r) ? 'saved after costs' : 'lost to the costs'}`,
  description: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${gains(r) ? `a balance transfer saves ${r.headline.value} after costs, which you recover in ${r.figures[2]!.value}` : `a balance transfer loses ${r.headline.value}, because the costs outweigh the lower rate`}.`,
  capsule: (r, v) => `A balance transfer moves your outstanding loan to a lender with a lower rate, but it has upfront costs. With ${short(v.owed!)} outstanding for ${span(v.left!)}, a move from ${pct(v.old!)} to ${pct(v.next!)} lowers the EMI from ${r.figures[0]!.value} to ${r.figures[1]!.value}. ${gains(r) ? (v.fees! > 0 ? `After ${rs(v.fees!)} of costs, you save ${r.headline.value}${r.figures[2]!.tone ? '' : ` and recover the costs in ${r.figures[2]!.value}`}.` : `With no costs to pay, you save ${r.headline.value} over the remaining tenure.`) : `The ${rs(v.fees!)} of costs exceed the interest saved by ${r.headline.value}.`}`,
  quick(v) {
    // With no costs there is nothing to earn back: the saving is the interest saved, and the last column is not shown.
    const now = emiLoan({ amount: v.owed!, ratePct: v.old!, months: v.left! }), costs = v.fees! > 0;
    return {
      caption: `Savings on ${short(v.owed!)} at ${pct(v.old!)} with ${span(v.left!)} left, by new rate`,
      head: ['New rate', 'New EMI (₹)', ...(costs ? ['Net savings (₹)', 'Costs recovered in (months)'] : ['Interest saved (₹)'])],
      rows: OFFERS(v.old!).flatMap((next) => {
        const t = balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: next, fees: v.fees! });
        // A move that loses money says so, as the answer does: the costs it falls short of, never a bare nought.
        return t ? [{ cells: [pct(next), rs(t.next.first).slice(1), t.net >= 0 ? rs(t.net).slice(1) : `${rs(-t.net).slice(1)} lost`, ...(costs ? [t.paysBackIn ? String(t.paysBackIn) : 'never'] : [])], set: { next } }] : [];
      }),
      note: `With ${costsOf(v)}${now ? `; the current EMI is ${rs(now.first)}` : ''}. Tap a rate to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'Both loans run for the same remaining tenure, on the amount outstanding today.',
    'Your current EMI is calculated from the figures above. It can differ slightly from your bank\'s if the rate has changed over time.',
    'Transfer costs are paid upfront and are not added to the loan.',
    'Both rates stay the same for the remaining tenure.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraphs 352 and 353 (no charge for prepaying a floating-rate loan to an individual, other than for business)', href: RULES.prepaymentCharges.url, date: RULES.prepaymentCharges.read },
  ],
  related: ['loan-prepayment-calculator', 'home-loan-emi-calculator', 'prepay-or-invest-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${r.headline.value} ${gains(r) ? 'saved' : 'lost'}`,
};
export default spec;
