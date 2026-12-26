import type { Spec, Values } from '../kit/types';
import { whatPercent, worthToday } from '../../engine/arithmetic';
import { grow } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, percent, rupees, years } from '../kit/parts';

const EG = worthToday(1000000, 8, 10, true), STREAM = worthToday(100000, 8, 15, false);

const spec: Spec = {
  slug: 'present-value-calculator',
  group: 'basics',
  name: 'Present value',
  h1: 'Present value calculator',
  lede: 'What money due in the future is worth today.',
  fields: [
    rupees('amount', 'Amount due', 1000000, 100, 100000000000, 50000, [100000, 500000, 1000000, 10000000]),
    years('years', 'Years away', 10, 1, 50, [1, 3, 5, 10, 15, 20]),
    percent('rate', 'Rate the money could earn a year', 8, 0, 30, 0.5, [6, 7, 8, 10, 12]),
    choice('kind', 'It is paid', 1, [{ value: 1, label: 'Once, at the end' }, { value: 2, label: 'Every year' }]),
  ],
  compute(v) {
    const once = v.kind !== 2, n = v.years!;
    const w = worthToday(v.amount!, v.rate!, n, once);
    const higher = worthToday(v.amount!, v.rate! + 2, n, once);
    const first = w.rows[0]!, last = w.rows[n - 1]!;
    const back = grow({ start: w.today, annualPct: v.rate!, years: n }).years;
    return {
      caseLine: once ? `${short(v.amount!)} due in ${yrs(n)}, at ${pct(v.rate!)} a year` : `${short(v.amount!)} a year for ${yrs(n)}, at ${pct(v.rate!)}`,
      headline: { label: 'Worth today', value: rs(w.today) },
      figures: once
        ? [
          { label: 'The wait takes off', value: short(w.less) },
          { label: '₹100 due is worth', value: `₹${whatPercent(w.today, w.due)!.toFixed(2)}` },
          { label: `If it could earn ${pct(v.rate! + 2)}`, value: short(higher.today) },
        ]
        : [
          { label: 'Paid in all', value: short(w.due) },
          { label: 'The wait takes off', value: short(w.less) },
          { label: 'The last payment alone is worth', value: rs(last.today) },
        ],
      split: [{ label: 'Worth today', value: w.today, shown: short(w.today) }, { label: 'Taken off by the wait', value: w.less, shown: short(w.less) }],
      insight: v.rate === 0
        ? 'At 0% the wait costs nothing: money later is worth the same as money now.'
        : once
          ? `${short(w.today)} in hand today and ${short(v.amount!)} in ${yrs(n)} are worth the same to someone who can earn ${pct(v.rate!)} a year. An offer of more than ${short(w.today)} today is the larger of the two; an offer of less is the smaller.`
          : `One payment of ${short(w.today)} today is worth the same as ${short(v.amount!)} every year for ${yrs(n)}. The first payment counts for ${rs(first.today)}; the last, ${yrs(n)} away, for only ${rs(last.today)}.`,
      working: once
        ? [
          { title: 'Growth over the wait', lines: [
            { label: 'One year of earning multiplies money by', value: (1 + v.rate! / 100).toFixed(4) },
            { op: '×', label: `Repeated for ${yrs(n)}`, note: 'that figure multiplied by itself', value: String(n) },
            { op: '=', label: `What ₹1 today becomes in ${yrs(n)}`, value: w.factor.toFixed(4) },
          ] },
          { title: 'The amount, brought back to today', lines: [
            { label: 'Amount due', value: rs(v.amount!) },
            { op: '÷', label: `What ₹1 today becomes in ${yrs(n)}`, value: w.factor.toFixed(4) },
            { op: '=', label: 'Worth today', value: rs(w.today) },
          ] },
        ]
        : [
          { title: 'Each payment, brought back to today', lines: [
            { label: 'Payment at the end of year 1', note: `${rs(v.amount!)} ÷ ${(1 + v.rate! / 100).toFixed(4)}`, value: rs(first.today) },
            ...(n >= 2 ? [{ op: '+' as const, label: 'Payment at the end of year 2', note: 'divided by that figure twice', value: rs(w.rows[1]!.today) }] : []),
            ...(n >= 3 ? [{ op: '+' as const, label: n === 3 ? 'Payment at the end of year 3' : `Payments at the end of years 3 to ${n}`, note: 'each divided once more than the one before', value: rs(w.today - w.rows[1]!.soFar) }] : []),
            { op: '=', label: 'Worth today', value: rs(w.today) },
          ] },
        ],
      years: once
        ? (n >= 2 ? {
          head: ['Year', 'Earned this year (₹)', 'Value at year end (₹)'],
          partLabels: ['Worth today, growing back to the amount due'],
          rows: back.map((r) => ({ label: String(r.year), cells: [rs(r.growth).slice(1), rs(r.value).slice(1)], parts: [r.value] })),
        } : undefined)
        : {
          head: ['Year', 'Paid this year (₹)', 'Worth today (₹)', 'Worth today, so far (₹)'],
          partLabels: ['Worth today', 'Taken off by the wait'],
          rows: w.rows.map((r) => ({ label: String(r.year), cells: [rs(r.due).slice(1), rs(r.today).slice(1), rs(r.soFar).slice(1)], parts: [r.today, r.due - r.today] })),
          foot: ['All years', rs(w.due).slice(1), rs(w.today).slice(1), ''],
        },
    };
  },
  title: (r) => `Present Value Calculator: ${r.caseLine.split(', ')[0]!.replace(' due', '')} = ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(', ')[0]} is worth ${r.headline.value} today if money can earn ${r.caseLine.split('at ')[1]}. Present value of one future amount or of a yearly payment.`,
  capsule: (r, v) => {
    // One yearly payment is one amount due in a year, and is said as one.
    const once = v.kind !== 2, single = once || v.years === 1, amount = short(v.amount!), wait = yrs(v.years!);
    const what = once ? `${amount} due in ${wait}` : v.years === 1 ? `${amount} paid at the end of one year` : `${amount} paid at the end of every year for ${wait}`;
    if (v.rate === 0) return `Money due later is worth less than the same money today only when money in hand can earn in the meantime. At 0% it earns nothing, so ${what} is worth the full ${r.headline.value} today. Set a rate above 0% to see what the wait takes off.`;
    const lead = `Money due later is worth less than the same money today, because money in hand can earn in the meantime. If it can earn ${pct(v.rate!)} a year, ${what} is worth ${r.headline.value} today`;
    return single
      ? `${lead}: that sum, invested now at ${pct(v.rate!)}, grows to ${amount} by then. This is its present value.`
      : `${lead}, against ${r.figures[0]!.value} paid in all: each payment is brought back to today for its own wait, and the results are added. This is its present value.`;
  },
  quick(v: Values) {
    const once = v.kind !== 2;
    return {
      caption: `What ${short(v.amount!)} ${once ? 'due later' : 'paid every year'} is worth today, at ${pct(v.rate!)} a year`,
      head: once ? ['Due in', 'Worth today (₹)', 'The wait takes off (₹)'] : ['Paid for', 'Paid in all (₹)', 'Worth today (₹)', 'The wait takes off (₹)'],
      rows: [1, 3, 5, 10, 15, 20, 30].map((y) => {
        const w = worthToday(v.amount!, v.rate!, y, once);
        return { cells: [yrs(y), ...(once ? [] : [rs(w.due).slice(1)]), rs(w.today).slice(1), rs(w.less).slice(1)], set: { years: y } };
      }),
      note: 'Tap a row to set the years to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'What does bringing money back to today mean?', body: [
      `Someone who holds ${short(EG.today)} today and can earn 8% a year on it will have ${short(EG.due)} in 10 years. So to that person a promise of ${short(EG.due)} in 10 years and ${short(EG.today)} in hand are the same thing. The first table above shows the smaller sum growing back, year by year, into the larger one.`,
      'Working backwards from a future amount like this is called discounting, and the rate used is the discount rate. A longer wait or a higher rate both shrink what the future amount is worth today.',
    ] },
    { h: 'A payment every year', body: [
      `A pension, a rent, a payout from a policy or an instalment plan pays the same sum year after year. Each payment has its own wait, so each is brought back on its own and the results are added. The early payments keep most of their worth and the late ones little. ${short(100000)} a year for 15 years is ${short(STREAM.due)} in all, yet worth ${short(STREAM.today)} today at 8%.`,
      'This is the sum that lets one amount offered now be set against a run of payments offered later. Choose "Every year" above to work it.',
    ] },
    { h: 'Which rate should you use?', body: [
      'The answer turns on the rate, and the rate is a judgement: what this money could earn elsewhere, at similar risk, over the same years. A deposit rate suits a payment that is certain; an uncertain one calls for more. The "if it could earn" figure shows how far two points move the answer.',
      'To see only what rising prices do to a future sum, enter the expected rise in prices as the rate, or use the <a href="/inflation-calculator/">inflation calculator</a>. The forward sum, what an amount grows to, is on the <a href="/compound-interest-calculator/">compound interest calculator</a>.',
    ] },
  ],
  conventions: [
    'Worth today = amount ÷ (1 + rate), divided once for each year of waiting. The rate compounds once a year.',
    'A yearly payment falls at the end of each year. Each one is brought back separately and the results are added.',
    'The rate is your own assumption, the same every year; 8% is a worked example.',
    'Results are rounded to the rupee, so the table that grows the answer back can end a few rupees from the amount due. Tax on what the money earns is not taken off.',
  ],
  related: ['compound-interest-calculator', 'inflation-calculator', 'lumpsum-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} today`,
};
export default spec;
