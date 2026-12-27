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
  lede: 'What a lump sum paid into your loan saves, in interest and in time.',
  fields: [
    rupees('amount', 'Loan amount', 5000000, 10000, 500000000, 100000, [2500000, 5000000, 7500000, 10000000]),
    percent('rate', 'Interest rate a year', 8.5, 1, 36, 0.05, [7.5, 8.5, 9.5, 11]),
    years('years', 'Loan tenure', 20, 1, 30, [10, 15, 20, 25, 30]),
    rupees('lump', 'Lump sum you can pay', 500000, 1000, 500000000, 50000, [100000, 200000, 500000, 1000000]),
    months('at', 'Paid with EMI number', 24, 1, 359, [12, 24, 36, 60, 120], { hint: 'EMI 24 is the last EMI of the second year.' }),
    { id: 'then', label: 'After paying it', kind: 'choice', value: 1, min: 0, max: 1, step: 1,
      options: [{ value: 1, label: 'Keep the EMI, finish sooner' }, { value: 0, label: 'Keep the end date, pay a smaller EMI' }] },
  ],
  compute(v) {
    const caseLine = `${short(v.lump!)} paid with EMI ${v.at} of a ${short(v.amount!)} loan at ${pct(v.rate!)} over ${yrs(v.years!)}`;
    const none = (problem: string) => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
    if (v.at! >= v.years! * 12) return none(`This loan has ${v.years! * 12} EMIs. Pick an EMI number before the last one.`);
    const sooner = v.then === 1;
    const e = effect(v);
    if (!e) return none('These figures do not make a loan. Check the amount and the tenure.');
    const owed = e.without.rows[v.at! - 1]!.closing;
    if (v.lump! >= owed) return none(`After EMI ${v.at} only ${rs(owed)} is still owed. A lump sum of that size closes the loan; try a smaller one.`);
    const other = effect(v, v.at!, !sooner)!;
    const per = (e.interestSaved / v.lump!).toFixed(2);
    return {
      caseLine,
      headline: { label: 'Interest saved', value: short(e.interestSaved) },
      figures: sooner
        ? [{ label: 'Loan ends sooner by', value: by(e.monthsSaved), tone: 'good' }, { label: 'EMI stays', value: rs(e.emiBefore) }, { label: 'Saved per ₹1 prepaid', value: `₹${per}` }]
        : [{ label: 'EMI falls to', value: rs(e.emiAfter), tone: 'good' }, { label: 'From', value: rs(e.emiBefore) }, { label: 'Saved per ₹1 prepaid', value: `₹${per}` }],
      split: [{ label: 'Interest you still pay', value: e.withIt.interest, shown: short(e.withIt.interest) }, { label: 'Interest saved', value: e.interestSaved, shown: short(e.interestSaved) }],
      insight: sooner
        ? `Keeping the EMI saves ${short(e.interestSaved)}. Taking a smaller EMI instead would save ${short(other.interestSaved)}: less, because the loan runs its full length.`
        : `A smaller EMI saves ${short(e.interestSaved)}. Keeping the EMI at ${rs(e.emiBefore)} instead would save ${short(other.interestSaved)} and end the loan ${by(other.monthsSaved)} sooner.`,
      working: [
        { title: `The month you pay it (EMI ${v.at})`, lines: [
          { label: `Owed after EMI ${v.at}`, value: rs(owed) },
          { op: '−', label: 'Lump sum', value: rs(v.lump!) },
          { op: '=', label: 'Owed after the lump sum', value: rs(owed - v.lump!) },
          { label: 'Interest it stops next month', note: `${rs(v.lump!)} × ${pct(v.rate!)} ÷ 12`, value: rs(Math.round((v.lump! * v.rate!) / 1200)) },
        ] },
        { title: 'The whole loan', lines: [
          { label: 'Interest with no prepayment', value: rs(e.without.interest) },
          { op: '−', label: 'Interest with it', value: rs(e.withIt.interest) },
          { op: '=', label: 'Interest saved', value: rs(e.interestSaved) },
          sooner
            ? { label: 'EMIs', note: `${e.without.count} without, ${e.withIt.count} with`, value: `${e.monthsSaved} fewer` }
            : { label: 'EMI', note: `${rs(e.emiBefore)} before, ${rs(e.emiAfter)} after`, value: `${rs(e.emiBefore - e.emiAfter)} less` },
        ] },
      ],
      years: {
        head: ['Year', 'Interest with no prepayment (₹)', 'Interest with it (₹)', 'Still owed with it (₹)'],
        partLabels: ['Interest with it', 'Interest saved'],
        rows: e.without.years.map((y, i) => {
          const w = e.withIt.years[i];
          return { label: String(i + 1), cells: [rs(y.interest).slice(1), rs(w?.interest ?? 0).slice(1), rs(w?.closing ?? 0).slice(1)], parts: [w?.interest ?? 0, Math.max(0, y.interest - (w?.interest ?? 0))] };
        }),
        foot: ['All years', rs(e.without.interest).slice(1), rs(e.withIt.interest).slice(1), ''],
      },
    };
  },
  title: (r) => `Loan Prepayment Calculator: ${r.headline.value} saved by one part-payment`,
  description: (r) => `${r.caseLine} saves ${r.headline.value} of interest. Compare finishing sooner with a smaller EMI, year by year, with the working shown.`,
  capsule: (r, v) => `A lump sum paid into a loan cuts what you owe, so every later month charges less interest. ${short(v.lump!)} paid with EMI ${v.at} of a ${short(v.amount!)} loan at ${pct(v.rate!)} saves ${r.headline.value} of interest ${v.then === 1 ? (r.figures[0]!.value === by(0) ? 'with the EMI kept the same, though too little to end the loan a month sooner' : `and ends the loan ${r.figures[0]!.value} sooner, if the EMI stays the same`) : `and lowers the EMI from ${r.figures[1]!.value} to ${r.figures[0]!.value}, if the end date stays the same`}. That is ₹${r.figures[2]!.value.slice(1)} saved for each rupee prepaid.`,
  quick(v) {
    const sooner = v.then === 1;
    // A time by which the lump sum would clear the loan gives no answer and is left out; the first EMI always gives one.
    const row = (w: { at: number; name: string }) => {
      const e = effect(v, w.at);
      return e && v.lump! < e.without.rows[w.at - 1]!.closing ? [{ cells: [w.name, rs(e.interestSaved).slice(1), sooner ? by(e.monthsSaved) : rs(e.emiAfter).slice(1)], set: { at: w.at } }] : [];
    };
    const rows = WHEN(v.years!).flatMap(row);
    return {
      caption: `When you pay matters: ${short(v.lump!)} into a ${short(v.amount!)} loan at ${pct(v.rate!)} over ${yrs(v.years!)}`,
      head: ['Paid at the end of', 'Interest saved (₹)', sooner ? 'Loan ends sooner by' : 'EMI falls to (₹)'],
      rows: rows.length ? rows : row({ at: 1, name: 'Month 1' }),
      note: `${sooner ? 'The EMI stays the same and the loan ends sooner.' : 'The end date stays the same and the EMI falls.'} Tap a row to set when the lump sum is paid. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Why does early prepayment save more?', body: [
      'Interest is charged every month on what you still owe. A rupee repaid in year two stops interest on that rupee for all the years left; the same rupee repaid in year fifteen stops it for only a few. The table above shows the same lump sum paid at different times: the saving falls steadily the later it goes in.',
    ] },
    { h: 'Should the loan end sooner, or the EMI get smaller?', body: [
      'After a part-payment a lender offers two choices. Keep the same EMI and the loan ends sooner; this saves the most interest. Or keep the end date and pay a smaller EMI; this saves less in all but frees cash every month. Pick the first if you can afford the EMI, the second if your monthly budget is the problem. Lenders call these tenure reduction and EMI reduction.',
      'Whether to prepay at all, or invest the money instead, depends on your loan rate against what the money could reliably earn after tax. A loan at 8.5% is a certain 8.5% saved; an investment return is not certain.',
    ] },
  ],
  conventions: [
    'The lump sum is paid along with the EMI you name and reduces the balance after that EMI.',
    'With "keep the end date", the EMI is worked again on the smaller balance so the loan ends on its original last instalment.',
    'EMIs are rounded up to the next rupee and monthly interest to the nearest rupee, as lenders do.',
    'Prepayment charges, where a lender has them, are not deducted. Ask your lender whether your loan carries any.',
  ],
  related: ['emi-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(' of a ')[0]}: saves ${r.headline.value}`,
};
export default spec;
