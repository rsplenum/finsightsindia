import type { Result, Spec, Values } from '../kit/types';
import { balanceTransfer, emiLoan } from '../../engine/loans';
import RULES from '../../engine/data/loans.json';
import { pct, rs, short, span } from '../kit/format';
import { months, percent, rupees } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { owed: 4000000, left: 180, old: 9.25, next: 8.5, fees: 25000 };
const base = balanceTransfer({ owed: D.owed, months: D.left, oldPct: D.old, newPct: D.next, fees: D.fees })!;
// The same move with the new loan stretched by five years, for the words below.
const gains = (r: Result) => r.headline.label.startsWith('Saved');
const stretched = emiLoan({ amount: D.owed, ratePct: D.next, months: D.left + 60 })!;
const costsOf = (v: Values) => (v.fees! > 0 ? `${rs(v.fees!)} of costs` : 'no costs');
/** Ready rates on offer: a quarter point to a point and a half below the rate paid now, never below what the box allows. */
const OFFERS = (old: number) => [...new Set([0.25, 0.5, 0.75, 1, 1.25, 1.5].map((cut) => Math.max(1, +(old - cut).toFixed(2))))].filter((next) => next < old);

const spec: Spec = {
  slug: 'loan-balance-transfer-calculator',
  group: 'loans',
  name: 'Loan balance transfer',
  h1: 'Loan balance transfer calculator',
  lede: 'What moving a loan to a lower rate saves after the fees, and how long the fees take to come back.',
  fields: [
    rupees('owed', 'Loan still owed', D.owed, 50000, 500000000, 100000, [2000000, 3000000, 4000000, 5000000, 7500000]),
    months('left', 'Months left on the loan', D.left, 6, 360, [60, 120, 180, 240]),
    percent('old', 'Rate you pay now', D.old, 1, 36, 0.05, [8.75, 9, 9.25, 9.5, 10]),
    percent('next', 'Rate on offer', D.next, 1, 36, 0.05, [8, 8.25, 8.5, 8.75]),
    rupees('fees', 'All the costs of moving', D.fees, 0, 5000000, 1000, [0, 10000, 25000, 50000], { more: true, hint: 'The new lender\'s processing fee, legal and valuation charges, stamp duty, and any charge for closing the old loan.' }),
  ],
  compute(v) {
    const caseLine = `${short(v.owed!)} owed for ${span(v.left!)}, from ${pct(v.old!)} to ${pct(v.next!)}, ${costsOf(v)}`;
    if (v.next! >= v.old!) return none(caseLine, `The rate on offer (${pct(v.next!)}) is not lower than the rate you pay now (${pct(v.old!)}), so moving the loan saves nothing and costs the fees.`);
    const t = balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: v.next!, fees: v.fees! });
    if (!t) return none(caseLine, 'These figures do not make a loan. Check the amount owed and the months left.');
    const quarter = +(v.old! - 0.25).toFixed(2) >= 1 ? balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: +(v.old! - 0.25).toFixed(2), fees: 0 }) : undefined;
    const gains = t.net >= 0;
    const back = v.fees! <= 0 ? 'With no costs to earn back, the move saves from its first month.' : t.paysBackIn
      ? `The lower EMI earns back the costs in month ${t.paysBackIn}. A loan closed, or moved again, before then loses money on this move.`
      : `Over the ${span(v.left!)} left, the lower EMI never earns back the ${rs(v.fees!)} of costs.`;
    return {
      caseLine,
      headline: gains ? { label: 'Saved by moving, after the costs', brief: 'Saved after costs', value: short(t.net) } : { label: 'Moving costs more than it saves, by', brief: 'Lost by moving', value: short(-t.net) },
      figures: [
        { label: 'EMI now', value: rs(t.old.first) },
        { label: 'EMI at the new rate', value: rs(t.next.first), tone: 'good' },
        v.fees! <= 0 ? { label: 'Costs of moving', value: 'None' } : { label: 'Costs earned back in', value: t.paysBackIn ? span(t.paysBackIn) : 'Never', tone: t.paysBackIn ? undefined : 'bad' as const },
      ],
      split: gains ? [
        { label: 'Interest still paid', value: t.next.interest, shown: short(t.next.interest) },
        { label: 'Costs of moving', value: v.fees!, shown: short(v.fees!) },
        { label: 'Saved', value: t.net, shown: short(t.net) },
      ] : undefined,
      insight: back + (quarter ? ` On this loan each quarter point of rate is worth about ${short(quarter.saved)} of interest over the months left.` : ''),
      working: [
        { title: 'Staying where you are', lines: [
          { label: 'Loan still owed', value: rs(v.owed!) },
          { label: `EMI at ${pct(v.old!)} over ${v.left} months`, value: rs(t.old.first) },
          { op: '=', label: 'Interest still to pay', value: rs(t.old.interest) },
        ] },
        { title: 'Moving the loan', lines: [
          { label: `EMI at ${pct(v.next!)} over the same ${v.left} months`, value: rs(t.next.first) },
          { op: '=', label: 'Interest still to pay', value: rs(t.next.interest) },
        ] },
        { title: 'What the move is worth', lines: [
          { label: 'Interest if you stay', value: rs(t.old.interest) },
          { op: '−', label: 'Interest if you move', value: rs(t.next.interest) },
          { op: '=', label: 'Interest saved', value: rs(t.saved) },
          // A sum is written larger figure first, so it never ends below nothing: when the costs are the larger, they lead.
          ...(gains
            ? [{ op: '−' as const, label: 'Costs of moving', value: rs(v.fees!) }, { op: '=' as const, label: 'Saved by moving, after the costs', value: rs(t.net) }]
            : [{ label: 'Costs of moving', value: rs(v.fees!) }, { op: '−' as const, label: 'Interest saved', value: rs(t.saved) }, { op: '=' as const, label: 'Short of covering the costs by', value: rs(-t.net) }]),
        ] },
        // With no costs there is nothing to earn back, so the block is not shown.
        ...(v.fees! <= 0 ? [] : [{ title: 'When the costs come back', lines: [
          { label: 'Costs of moving', value: rs(v.fees!) },
          { op: '÷' as const, label: 'The EMI falls each month by', value: rs(t.emiLess) },
          { op: '=' as const, label: 'Costs earned back in', note: 'counted up to a whole month', value: t.paysBackIn ? `${t.paysBackIn} month${t.paysBackIn === 1 ? '' : 's'}` : 'more months than are left' },
        ] }]),
      ],
      years: {
        head: ['Year', 'Interest if you stay (₹)', 'Interest if you move (₹)', 'Saved in the year (₹)'],
        partLabels: ['Interest if you move', 'Saved in the year'],
        rows: t.old.years.map((y, i) => {
          const n = t.next.years[i]?.interest ?? 0;
          return { label: String(i + 1), cells: [rs(y.interest).slice(1), rs(n).slice(1), rs(Math.max(0, y.interest - n)).slice(1)], parts: [n, Math.max(0, y.interest - n)] };
        }),
        foot: ['All years', rs(t.old.interest).slice(1), rs(t.next.interest).slice(1), rs(t.saved).slice(1)],
      },
    };
  },
  title: (r) => `Balance Transfer Calculator: ${r.headline.value} ${gains(r) ? 'saved after costs' : 'lost to the costs'}`,
  description: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${gains(r) ? `moving saves ${r.headline.value} after costs, and the costs come back in ${r.figures[2]!.value}` : `moving costs ${r.headline.value} more than it saves, because the costs outweigh the lower rate`}.`,
  capsule: (r, v) => `Moving a loan to a lower rate cuts the interest on what is still owed, but the move has costs. With ${short(v.owed!)} owed for ${span(v.left!)}, a move from ${pct(v.old!)} to ${pct(v.next!)} lowers the EMI from ${r.figures[0]!.value} to ${r.figures[1]!.value}. ${gains(r) ? (v.fees! > 0 ? `After ${rs(v.fees!)} of costs it saves ${r.headline.value}${r.figures[2]!.tone ? '' : `, and the costs come back in ${r.figures[2]!.value}`}.` : `With no costs to pay, it saves ${r.headline.value} over the months left.`) : `The costs of ${rs(v.fees!)} are more than that saves over the months left, by ${r.headline.value}.`}`,
  quick(v) {
    // With no costs there is nothing to earn back: the saving is the interest saved, and the last column is not shown.
    const now = emiLoan({ amount: v.owed!, ratePct: v.old!, months: v.left! }), costs = v.fees! > 0;
    return {
      caption: `What a lower rate saves on ${short(v.owed!)} owed for ${span(v.left!)} at ${pct(v.old!)}`,
      head: ['Rate on offer', 'New EMI (₹)', ...(costs ? ['Saved after costs (₹)', 'Costs earned back in (months)'] : ['Interest saved (₹)'])],
      rows: OFFERS(v.old!).flatMap((next) => {
        const t = balanceTransfer({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: next, fees: v.fees! });
        // A move that loses money says so, as the answer does: the costs it falls short of, never a bare nought.
        return t ? [{ cells: [pct(next), rs(t.next.first).slice(1), t.net >= 0 ? rs(t.net).slice(1) : `${rs(-t.net).slice(1)} lost`, ...(costs ? [t.paysBackIn ? String(t.paysBackIn) : 'never'] : [])], set: { next } }] : [];
      }),
      note: `With ${costs ? costsOf(v) : 'no costs of moving'}${now ? `; the EMI now is ${rs(now.first)}` : ''}. Tap a rate to set the rate on offer to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'What does moving a loan change, and what does it not?', body: [
      'The new lender pays off what you owe the old one and you carry on repaying the new lender, at its rate. The amount owed is the same on the day of the move; only the interest charged on it from then on is lower. So the saving depends on three things: how much is still owed, how many months are left, and how far the rate falls. A move early in a long loan saves the most, because most of the interest is still to come. Lenders call this a balance transfer, or a takeover of the loan.',
    ] },
    { h: 'The costs come first, the saving month by month', body: [
      'A move has costs on day one: the new lender\'s processing fee, legal and valuation charges, stamp duty on the new mortgage papers in some states, and any charge for closing the old loan. The saving then arrives a little each month as a lower EMI. Until those monthly savings add up to the costs, the borrower is behind. The answer above gives that month; the move pays only on a loan that runs well past it.',
      'RBI\'s rules bar a bank from charging for the early closure of a floating-rate loan given to an individual for a purpose other than business. A fixed-rate loan, or a loan from a lender those rules do not cover, may carry a charge; the old lender\'s letter stating the amount to close the loan shows it.',
    ] },
    { h: 'A fresh, longer loan saves less than it seems', body: [
      `This page keeps the months left the same, so the two loans can be compared like for like. A new lender often offers a longer tenure instead, which lowers the EMI further and raises the interest. On the opening case, ${short(D.owed)} at ${pct(D.next)} over the same ${D.left} months costs ${short(base.next.interest)} of interest; spread over ${D.left + 60} months the EMI drops to ${rs(stretched.first)} and the interest rises to ${short(stretched.interest)}${stretched.interest > base.old.interest ? `, more than the ${short(base.old.interest)} of staying put` : ''}. A lower EMI from a longer loan is not a saving.`,
    ] },
    { h: 'The present lender can be asked first', body: [
      'A lender will often lower the rate on a running loan for a conversion fee rather than lose the borrower. That is the same sum with smaller costs: type the lender\'s new rate as the rate on offer and its fee as the costs. To see what a lump sum paid into the loan would save instead, use the <a href="/loan-prepayment-calculator/">prepayment calculator</a>; for the EMI of a home loan by tenure, the <a href="/home-loan-emi-calculator/">home loan EMI calculator</a>.',
    ] },
  ],
  conventions: [
    'Both loans are worked on the amount still owed today, over the same months left: one at the rate you pay now, one at the rate on offer.',
    'The EMI you pay now is worked from those figures. A lender\'s own EMI can differ a little if the loan\'s rate has changed along the way.',
    'The costs of moving are paid in cash on the day of the move and are not added to the loan.',
    'The costs are earned back in the first month by which the lower payments have added up to the costs.',
    'EMIs are rounded up to the next rupee and each month\'s interest to the nearest rupee. A later change in either rate is not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraphs 352 and 353 (no charge for prepaying a floating-rate loan to an individual, other than for business)', href: RULES.prepaymentCharges.url, date: RULES.prepaymentCharges.read },
  ],
  related: ['loan-prepayment-calculator', 'home-loan-emi-calculator', 'prepay-or-invest-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${r.headline.value} ${gains(r) ? 'saved' : 'lost'}`,
};
export default spec;
