import type { Spec, Values } from '../kit/types';
import { whatPercent, worthToday } from '../../engine/arithmetic';
import { grow } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'present-value-calculator',
  group: 'basics',
  name: 'Present value',
  h1: 'Present value calculator',
  lede: 'Today\'s value of a future payment.',
  fields: [
    rupees('amount', 'Future amount', 1000000, 100, 100000000000, 50000, [100000, 500000, 1000000, 10000000]),
    years('years', 'Years from now', 10, 1, 50, [5, 10, 20], { half: true }),
    percent('rate', 'Discount rate a year', 8, 0, 30, 0.5, [6, 8, 10, 12], { half: true }),
    choice('kind', 'Payment type', 1, [{ value: 1, label: 'One time' }, { value: 2, label: 'Every year' }]),
  ],
  compute(v) {
    const once = v.kind !== 2, n = v.years!;
    const w = worthToday(v.amount!, v.rate!, n, once);
    const higher = worthToday(v.amount!, v.rate! + 2, n, once);
    const first = w.rows[0]!, last = w.rows[n - 1]!;
    const back = grow({ start: w.today, annualPct: v.rate!, years: n }).years;
    return {
      caseLine: once ? `${short(v.amount!)} due in ${yrs(n)}, at ${pct(v.rate!)} a year` : `${short(v.amount!)} a year for ${yrs(n)}, at ${pct(v.rate!)}`,
      headline: { label: 'Present value', value: rs(w.today) },
      figures: once
        ? [
          { label: 'Discount for time', value: short(w.less) },
          { label: 'Value of each ₹100', value: `₹${whatPercent(w.today, w.due)!.toFixed(2)}` },
          { label: `At a ${pct(v.rate! + 2)} discount rate`, value: short(higher.today) },
        ]
        : [
          { label: 'Total payments', value: short(w.due) },
          { label: 'Discount for time', value: short(w.less) },
          { label: 'Value of the last payment', value: rs(last.today) },
        ],
      split: [{ label: 'Present value', value: w.today, shown: short(w.today) }, { label: 'Discount for time', value: w.less, shown: short(w.less) }],
      insight: v.rate === 0
        ? 'At a 0% discount rate, future money is worth the same as money today.'
        : once
          ? `If you can earn ${pct(v.rate!)} a year, accept any amount above ${short(w.today)} today instead of waiting.`
          : `A lump sum of ${short(w.today)} today equals ${short(v.amount!)} a year for ${yrs(n)}.`,
      working: once
        ? [
          { title: 'Discount factor', lines: [
            { label: 'Yearly growth factor', value: (1 + v.rate! / 100).toFixed(4) },
            { op: '×', label: 'Number of years', note: 'raised to this power', value: String(n) },
            { op: '=', label: `Growth of ₹1 over ${yrs(n)}`, value: w.factor.toFixed(4) },
          ] },
          { title: 'Present value', lines: [
            { label: 'Future amount', value: rs(v.amount!) },
            { op: '÷', label: `Growth of ₹1 over ${yrs(n)}`, value: w.factor.toFixed(4) },
            { op: '=', label: 'Present value', value: rs(w.today) },
          ] },
        ]
        : [
          { title: 'Present value of each payment', lines: [
            { label: 'Payment at the end of year 1', note: `${rs(v.amount!)} ÷ ${(1 + v.rate! / 100).toFixed(4)}`, value: rs(first.today) },
            ...(n >= 2 ? [{ op: '+' as const, label: 'Payment at the end of year 2', note: 'discounted for 2 years', value: rs(w.rows[1]!.today) }] : []),
            ...(n >= 3 ? [{ op: '+' as const, label: n === 3 ? 'Payment at the end of year 3' : `Payments at the end of years 3 to ${n}`, note: 'each discounted for its own period', value: rs(w.today - w.rows[1]!.soFar) }] : []),
            { op: '=', label: 'Present value', value: rs(w.today) },
          ] },
        ],
      years: once
        ? (n >= 2 ? {
          head: ['Year', 'Growth (₹)', 'Closing value (₹)'],
          partLabels: ['Value growing to the future amount'],
          rows: back.map((r) => ({ label: String(r.year), cells: [rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.value] })),
        } : undefined)
        : {
          head: ['Year', 'Payment (₹)', 'Present value (₹)', 'Cumulative present value (₹)'],
          partLabels: ['Present value', 'Discount for time'],
          rows: w.rows.map((r) => ({ label: String(r.year), cells: [rs(r.due).slice(1), rs(r.today).slice(1), rs(r.soFar).slice(1)], parts: [r.today, r.due - r.today] })),
          foot: ['All years', rs(w.due).slice(1), rs(w.today).slice(1), ''],
        },
    };
  },
  title: (r) => `Present Value Calculator: ${r.caseLine.split(', ')[0]!.replace(' due', '')} = ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(', ')[0]} is worth ${r.headline.value} today at a discount rate of ${r.caseLine.split('at ')[1]}. Present value of a one-time or yearly payment.`,
  capsule: (r, v) => {
    // One yearly payment is one amount due in a year, and is said as one.
    const once = v.kind !== 2, single = once || v.years === 1, amount = short(v.amount!), wait = yrs(v.years!);
    const what = once ? `${amount} due in ${wait}` : v.years === 1 ? `${amount} paid at the end of one year` : `${amount} paid at the end of every year for ${wait}`;
    if (v.rate === 0) return `Present value is what a future payment is worth today. At a discount rate of 0%, money does not lose value over time, so ${what} is worth the full ${r.headline.value} today. Enter a rate above 0%, such as the return you could earn on an investment, to see the effect of waiting.`;
    const lead = `Present value is what a future payment is worth today, given the return you could earn in the meantime. At a discount rate of ${pct(v.rate!)}, ${what} is worth ${r.headline.value} today`;
    return single
      ? `${lead}. If you invest that sum now at ${pct(v.rate!)} a year, it grows to ${amount} over the same period.`
      : `${lead}, against total payments of ${r.figures[0]!.value}. Each payment is discounted separately and the results are added.`;
  },
  quick(v: Values) {
    const once = v.kind !== 2;
    return {
      caption: `Present value of ${short(v.amount!)}${once ? '' : ' a year'} at ${pct(v.rate!)}`,
      head: once ? ['Due in', 'Present value (₹)', 'Discount for time (₹)'] : ['Paid for', 'Total payments (₹)', 'Present value (₹)', 'Discount for time (₹)'],
      rows: [1, 3, 5, 10, 15, 20, 30].map((y) => {
        const w = worthToday(v.amount!, v.rate!, y, once);
        return { cells: [yrs(y), ...(once ? [] : [rs(w.due).slice(1)]), rs(w.today).slice(1), rs(w.less).slice(1)], set: { years: y } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Present value = future amount ÷ (1 + rate)^years, with yearly compounding.',
    'Yearly payments are made at the end of each year.',
    'The discount rate is your assumption. Use the return you could earn at similar risk.',
    'Tax on returns is not included.',
  ],
  related: ['compound-interest-calculator', 'inflation-calculator', 'lumpsum-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} today`,
};
export default spec;
