import type { Spec, Values } from '../kit/types';
import { prepayEffect } from '../../engine/loans';
import { pct, rs, short, span, yrs } from '../kit/format';
import { months, percent, rupees, years } from '../kit/parts';

/** The lump sum's effect at the figures in the boxes, paid with EMI `at`, taken the way chosen (or the other way). */
const effect = (v: Values, at = v.at!, sooner = v.then === 1) => prepayEffect({ amount: v.amount!, ratePct: v.rate!, months: v.years! * 12 }, at, v.lump!, sooner ? 'sooner' : 'smaller');
/** How much sooner the loan ends: a small lump sum only shrinks the last EMI, and "0 months" would say nothing. */
const by = (monthsSaved: number) => (monthsSaved > 0 ? span(monthsSaved) : 'less than a month');
/** Ready times to pay it, each before the loan's last EMI: year ends on a long loan, months on a short one. */
const WHEN = (years: number) => (years > 3
  ? [1, 2, 3, 5, 10, 15, 20, 25].filter((y) => y < years).map((y) => ({ at: y * 12, name: `Year ${y}` }))
  : [3, 6, 9, 12, 18, 24, 30].filter((m) => m < years * 12).map((m) => ({ at: m, name: `Month ${m}` })));

const spec: Spec = {
  slug: 'loan-prepayment-calculator',
  group: 'loans',
  rank: 6,
  name: 'Loan prepayment',
  h1: 'Loan prepayment calculator',
  lede: 'Interest and tenure saved by prepaying.',
  fields: [
    rupees('amount', 'Loan amount', 5000000, 10000, 500000000, 100000, [2500000, 5000000, 7500000, 10000000]),
    percent('rate', 'Interest rate a year', 8.5, 1, 36, 0.05, [7.5, 8.5, 9.5, 11], { half: true }),
    years('years', 'Loan tenure', 20, 1, 30, [10, 15, 20, 30], { half: true }),
    rupees('lump', 'Prepayment amount', 500000, 1000, 500000000, 50000, [100000, 500000, 1000000], { half: true }),
    months('at', 'Paid along with EMI no.', 24, 1, 359, [12, 24, 60, 120], { half: true, hint: 'EMI 24 is the last EMI of year 2.' }),
    { id: 'then', label: 'After the prepayment', kind: 'choice', value: 1, min: 0, max: 1, step: 1,
      options: [{ value: 1, label: 'Same EMI, shorter tenure' }, { value: 0, label: 'Same tenure, lower EMI' }] },
  ],
  compute(v) {
    const caseLine = `${short(v.lump!)} paid with EMI ${v.at} of a ${short(v.amount!)} loan at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const none = (problem: string) => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
    if (v.at! >= v.years! * 12) return none(`This loan has ${v.years! * 12} EMIs. Choose an EMI number before the last one.`);
    const sooner = v.then === 1;
    const e = effect(v);
    if (!e) return none('These figures do not make a loan. Check the amount and the tenure.');
    const owed = e.without.rows[v.at! - 1]!.closing;
    if (v.lump! >= owed) return none(`After EMI ${v.at} only ${rs(owed)} is outstanding, so this amount closes the loan. Try a smaller prepayment.`);
    const other = effect(v, v.at!, !sooner)!;
    const per = (e.interestSaved / v.lump!).toFixed(2);
    return {
      caseLine,
      headline: { label: 'Interest saved', value: short(e.interestSaved) },
      figures: sooner
        ? [{ label: 'Tenure reduced by', value: by(e.monthsSaved), tone: 'good' }, { label: 'EMI unchanged at', value: rs(e.emiBefore) }, { label: 'Saved per ₹1 prepaid', value: `₹${per}` }]
        : [{ label: 'EMI falls to', value: rs(e.emiAfter), tone: 'good' }, { label: 'EMI was', value: rs(e.emiBefore) }, { label: 'Saved per ₹1 prepaid', value: `₹${per}` }],
      split: [{ label: 'Interest payable', value: e.withIt.interest, shown: short(e.withIt.interest) }, { label: 'Interest saved', value: e.interestSaved, shown: short(e.interestSaved) }],
      insight: sooner
        ? `Keeping the same EMI saves ${short(e.interestSaved)}. Reducing the EMI instead saves only ${short(other.interestSaved)}, as the loan runs its full tenure.`
        : `A lower EMI saves ${short(e.interestSaved)}. If you keep the EMI at ${rs(e.emiBefore)} instead, you save ${short(other.interestSaved)} and close the loan ${by(other.monthsSaved)} earlier.`,
      working: [
        { title: `Prepayment with EMI ${v.at}`, lines: [
          { label: `Outstanding after EMI ${v.at}`, value: rs(owed) },
          { op: '−', label: 'Prepayment', value: rs(v.lump!) },
          { op: '=', label: 'Outstanding after prepayment', value: rs(owed - v.lump!) },
          { label: 'Interest saved next month', note: `${rs(v.lump!)} × ${pct(v.rate!)} ÷ 12`, value: rs(Math.round((v.lump! * v.rate!) / 1200)) },
        ] },
        { title: 'Interest saved', lines: [
          { label: 'Interest without prepayment', value: rs(e.without.interest) },
          { op: '−', label: 'Interest with prepayment', value: rs(e.withIt.interest) },
          { op: '=', label: 'Interest saved', value: rs(e.interestSaved) },
          sooner
            ? { label: 'Number of EMIs', note: `${e.without.count} before, ${e.withIt.count} after`, value: `${e.monthsSaved} fewer` }
            : { label: 'EMI', note: `${rs(e.emiBefore)} before, ${rs(e.emiAfter)} after`, value: `${rs(e.emiBefore - e.emiAfter)} less` },
        ] },
      ],
      years: {
        head: ['Year', 'Interest without prepayment (₹)', 'Interest with prepayment (₹)', 'Outstanding (₹)'],
        partLabels: ['Interest payable', 'Interest saved'],
        rows: e.without.years.map((y, i) => {
          const w = e.withIt.years[i];
          return { label: String(i + 1), cells: [rs(y.interest).slice(1), rs(w?.interest ?? 0).slice(1), rs(w?.closing ?? 0).slice(1)], parts: [w?.interest ?? 0, Math.max(0, y.interest - (w?.interest ?? 0))] };
        }),
        foot: ['All years', rs(e.without.interest).slice(1), rs(e.withIt.interest).slice(1), ''],
      },
    };
  },
  title: (r) => `Loan Prepayment Calculator: ${r.headline.value} saved by one part-payment`,
  description: (r) => `${r.caseLine} saves ${r.headline.value} of interest. Compare a shorter tenure with a lower EMI.`,
  capsule: (r, v) => `A part-payment reduces the principal, so every later EMI carries less interest. ${short(v.lump!)} paid with EMI ${v.at} of a ${short(v.amount!)} loan at ${pct(v.rate!)} saves ${r.headline.value} of interest ${v.then === 1 ? (r.figures[0]!.value === by(0) ? 'with the same EMI, though it is too small to shorten the tenure by a month' : `and closes the loan ${r.figures[0]!.value} earlier with the same EMI`) : `and lowers the EMI from ${r.figures[1]!.value} to ${r.figures[0]!.value} with the same tenure`}. Each rupee prepaid saves ₹${r.figures[2]!.value.slice(1)}.`,
  quick(v) {
    const sooner = v.then === 1;
    // A time by which the lump sum would clear the loan gives no answer and is left out; the first EMI always gives one.
    const row = (w: { at: number; name: string }) => {
      const e = effect(v, w.at);
      return e && v.lump! < e.without.rows[w.at - 1]!.closing ? [{ cells: [w.name, rs(e.interestSaved).slice(1), sooner ? by(e.monthsSaved) : rs(e.emiAfter).slice(1)], set: { at: w.at } }] : [];
    };
    const rows = WHEN(v.years!).flatMap(row);
    return {
      caption: `Savings by when you prepay: ${short(v.lump!)} on a ${short(v.amount!)} loan at ${pct(v.rate!)} over ${yrs(v.years!)}`,
      head: ['Paid at the end of', 'Interest saved (₹)', sooner ? 'Tenure reduced by' : 'EMI falls to (₹)'],
      rows: rows.length ? rows : row({ at: 1, name: 'Month 1' }),
      note: `${sooner ? 'The EMI stays the same.' : 'The tenure stays the same.'} Tap a row to load that timing. Other inputs stay the same.`,
    };
  },
  conventions: [
    'The prepayment is made along with the EMI you choose and reduces the principal after it.',
    'With "Same tenure, lower EMI", the EMI is recalculated on the reduced balance over the months left.',
    'EMIs are rounded up to the next rupee, and the rate stays the same throughout.',
    'Prepayment charges, if any, are not deducted.',
  ],
  related: ['emi-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(' of a ')[0]}: saves ${r.headline.value}`,
};
export default spec;
