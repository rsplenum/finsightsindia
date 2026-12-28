import type { Result, Spec, Values } from '../kit/types';
import { transferPlan } from '../../engine/loan-transfer';
import { pct, rs, short, span } from '../kit/format';
import { choice, months, percent, rupees } from '../kit/parts';
import { none, plain } from '../kit/lending';

const D = { owed: 4000000, left: 180, old: 9.25, next: 8.45, fees: 25000 };
const at = (v: Values, next = v.next!) => transferPlan({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: next, costs: v.fees!, keepEmi: v.keep === 1 });
const gains = (r: Result) => r.headline.label.startsWith('Net savings');
const costsOf = (v: Values) => (v.fees! > 0 ? `${rs(v.fees!)} costs` : 'no costs');
/** Ready rate cuts, never below what the box allows. */
const OFFERS = (old: number) => [...new Set([0.25, 0.5, 0.75, 1, 1.25].map((cut) => Math.max(1, +(old - cut).toFixed(2))))].filter((next) => next < old);

const spec: Spec = {
  slug: 'home-loan-balance-transfer-calculator',
  group: 'loans',
  rank: 5,
  name: 'Home loan balance transfer',
  h1: 'Home loan balance transfer calculator',
  lede: 'Net savings and the exact break-even month.',
  fields: [
    rupees('owed', 'Outstanding loan', D.owed, 50000, 500000000, 100000, [2000000, 4000000, 5000000, 7500000]),
    months('left', 'Remaining tenure', D.left, 6, 360, [60, 120, 180, 240], { read: (n) => span(n) }),
    percent('old', 'Current rate', D.old, 1, 36, 0.05, [8.75, 9.25, 9.5, 10], { half: true }),
    percent('next', 'New rate offered', D.next, 1, 36, 0.05, [8, 8.25, 8.45, 8.75], { half: true }),
    rupees('fees', 'Total switching costs', D.fees, 0, 5000000, 1000, [0, 10000, 25000, 50000], { more: true, hint: 'Processing fee with GST, legal and valuation charges, MODT and stamp duty.' }),
    choice('keep', 'After the transfer', 0, [{ value: 0, label: 'Lower the EMI' }, { value: 1, label: 'Keep the EMI, end sooner' }], { more: true, words: { lower: 0, keep: 1 } }),
  ],
  compute(v) {
    const caseLine = `${short(v.owed!)} for ${span(v.left!)}, from ${pct(v.old!)} to ${pct(v.next!)}, ${costsOf(v)}`;
    if (v.next! >= v.old!) return none(caseLine, `The new rate (${pct(v.next!)}) is not lower than your current rate (${pct(v.old!)}), so a transfer saves nothing.`);
    const t = at(v);
    if (!t) return none(caseLine, 'These figures do not make a loan. Check the outstanding loan and the remaining tenure.');
    const up = t.net >= 0, kept = v.keep === 1, costs = v.fees!, even = t.evenAt;
    const why = costs <= 0 ? 'With no switching costs, you save from month 1.' : even
      ? `You recover the switching costs in month ${even}.`
      : 'Never breaks even: costs exceed interest saved.';
    let sofar = 0;
    const by = t.old.years.map((_, i) => { const now = t.sofar[Math.min(t.sofar.length, (i + 1) * 12) - 1]!, year = now - sofar; sofar = now; return { year, now }; });
    const row = even ? Math.ceil(even / 12) - 1 : by.length - 1;
    return {
      caseLine,
      headline: up ? { label: 'Net savings after costs', brief: 'Net savings', value: short(t.net) } : { label: 'Net loss after costs', brief: 'Net loss', value: short(-t.net) },
      figures: [
        { label: kept ? 'EMI, unchanged' : 'New EMI', value: rs(t.emi) },
        kept ? { label: 'Loan ends sooner by', value: span(t.monthsLess), tone: 'good' } : { label: 'EMI reduction', value: `${rs(t.emiLess)}/mo`, tone: 'good' },
        { label: 'Gross interest saved', value: short(t.saved) },
        { label: 'Break-even month', value: costs <= 0 ? 'Month 1' : even ? `Month ${even}` : 'Never', ...(costs > 0 && !even ? { tone: 'bad' as const } : {}) },
      ],
      split: up ? [
        { label: 'Interest payable', value: t.interest, shown: short(t.interest) },
        { label: 'Switching costs', value: costs, shown: short(costs) },
        { label: 'Net savings', value: t.net, shown: short(t.net) },
      ] : undefined,
      insight: why,
      working: [
        { title: 'With the current lender', lines: [
          { label: 'Outstanding loan', value: rs(v.owed!) },
          { label: 'EMI', note: `${pct(v.old!)} over ${v.left} months`, value: rs(t.old.first) },
          { op: '=', label: 'Interest still to pay', value: rs(t.old.interest) },
        ] },
        { title: 'With the new lender', lines: [
          { label: 'Outstanding loan', value: rs(v.owed!) },
          { label: 'EMI', note: `${pct(v.next!)} over ${t.months} months`, value: rs(t.emi) },
          { op: '=', label: 'Interest still to pay', value: rs(t.interest) },
        ] },
        { title: 'Net savings', lines: [
          { label: 'Interest with current lender', value: rs(t.old.interest) },
          { op: '−', label: 'Interest with new lender', value: rs(t.interest) },
          { op: '=', label: 'Gross interest saved', value: rs(t.saved) },
          // A sum is written larger figure first, so it never ends below nothing: when the costs are the larger, they lead.
          ...(up
            ? [{ op: '−' as const, label: 'Switching costs', value: rs(costs) }, { op: '=' as const, label: 'Net savings after costs', value: rs(t.net) }]
            : [{ label: 'Switching costs', value: rs(costs) }, { op: '−' as const, label: 'Gross interest saved', value: rs(t.saved) }, { op: '=' as const, label: 'Net loss after costs', value: rs(-t.net) }]),
        ] },
        // With no costs there is nothing to earn back, so the block is not shown.
        ...(costs <= 0 ? [] : [{ title: 'Break-even', lines: even ? [
          { label: `Saved by the end of month ${even}`, note: kept ? 'interest no longer charged' : `${rs(t.emiLess)} a month`, value: rs(t.sofar[even - 1]!) },
          { op: '−' as const, label: 'Switching costs', value: rs(costs) },
          { op: '=' as const, label: 'Ahead by', value: rs(t.sofar[even - 1]! - costs) },
        ] : [
          { label: 'Switching costs', value: rs(costs) },
          { op: '−' as const, label: `Saved over all ${v.left} months`, value: rs(t.saved) },
          { op: '=' as const, label: 'Never recovered', value: rs(costs - t.saved) },
        ] }]),
      ],
      years: {
        title: 'Savings so far vs switching costs',
        head: ['Year', 'Saved this year (₹)', 'Saved so far (₹)', 'After costs (₹)'],
        partLabels: ['Recovering the costs', 'Saved after costs'],
        ledger: { balance: 1, plus: [0], open: '0' },
        rows: by.map((y, i) => ({ label: String(i + 1), cells: [plain(y.year), plain(y.now), plain(y.now - costs)], parts: [Math.max(0, Math.min(y.now, costs)), Math.max(0, y.now - costs)] })),
        mark: costs <= 0 ? undefined : even ? { row, note: `Break-even in month ${even}, in year ${row + 1}` } : { row, note: 'The savings never cover the costs', tone: 'bad' as const },
      },
    };
  },
  title: () => 'Home Loan Balance Transfer Calculator: Savings & Break-Even',
  description: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${gains(r) ? `a balance transfer saves ${r.headline.value} after costs and breaks even in ${r.figures[3]!.value.toLowerCase()}` : `a balance transfer loses ${r.headline.value} after costs`}. Check your own loan.`,
  capsule: (r, v) => `A home loan balance transfer moves your outstanding loan to a lender with a lower rate, for an upfront cost. With ${short(v.owed!)} outstanding for ${span(v.left!)}, going from ${pct(v.old!)} to ${pct(v.next!)} ${v.keep === 1 ? `ends the loan ${r.figures[1]!.value} sooner` : `cuts the EMI by ${r.figures[1]!.value.replace('/mo', ' a month')}`}. ${gains(r) ? (v.fees! > 0 ? `After ${rs(v.fees!)} of costs you save ${r.headline.value}, and break even in ${r.figures[3]!.value.toLowerCase()}.` : `With no costs, you save ${r.headline.value} over the remaining tenure.`) : `The ${rs(v.fees!)} of costs exceed the interest saved by ${r.headline.value}.`}`,
  quick(v) {
    const kept = v.keep === 1;
    return {
      caption: `Savings on ${short(v.owed!)} at ${pct(v.old!)} with ${span(v.left!)} left, by rate cut`,
      head: ['New rate', kept ? 'Months saved' : 'EMI reduction (₹)', 'Interest saved (₹)', 'Break-even month', 'Net savings (₹)'],
      rows: OFFERS(v.old!).flatMap((next) => {
        const t = at(v, next);
        // A move that loses money says so, as the answer does: the costs it falls short of, never a bare nought.
        return t ? [{ cells: [`${pct(next)} (${pct(v.old! - next)} less)`, kept ? String(t.monthsLess) : plain(t.emiLess), plain(t.saved), t.evenAt ? String(t.evenAt) : 'never', t.net >= 0 ? plain(t.net) : `${plain(-t.net)} lost`], set: { next } }] : [];
      }),
      note: `With ${costsOf(v)}. Tap a rate to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'Both loans start on the amount outstanding today, and both rates stay the same for the remaining tenure.',
    'Your current EMI is worked from the figures above. It can differ slightly from your bank\'s if the rate has changed over time.',
    'Switching costs are paid upfront and are not added to the loan. ₹25,000 is an example; enter the new lender\'s quote.',
    'With the EMI lowered, the saving is counted as EMIs you no longer pay. With the EMI kept, it is counted as interest no longer charged.',
  ],
  checked: '2026-12-28',
  related: ['loan-prepayment-calculator', 'home-loan-emi-calculator', 'apr-calculator', 'prepay-or-invest-calculator'],
  card: (r) => `${r.caseLine.split(',').slice(0, 2).join(',')}: ${r.headline.value} ${gains(r) ? 'saved' : 'lost'}`,
};
export default spec;
