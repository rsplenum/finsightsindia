import type { Spec, Values } from '../kit/types';
import { realReturn } from '../../engine/planning';
import { percentOf } from '../../engine/arithmetic';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D = { amount: 100000, tax: 30, inflation: 6, years: 10 };
const run = (v: Values, rate = v.rate!) => realReturn({ amount: v.amount!, annualPct: rate, taxPct: v.tax!, inflationPct: v.inflation!, years: v.years! });
/** A rate that may be below zero, with a true minus sign: −1.04. */
const signed = (n: number) => (n < -0.005 ? '−' : '') + pct(Math.abs(n));

const spec: Spec = {
  slug: 'real-return-calculator',
  group: 'invest',
  name: 'Real return',
  h1: 'Real return calculator',
  lede: 'Your actual return after tax and inflation.',
  fields: [
    rupees('amount', 'Amount invested', D.amount, 1000, 10000000000, 10000, [100000, 500000, 1000000]),
    percent('rate', 'Return a year, before tax', 7, 0, 30, 0.25, [6, 7, 8, 10], { half: true }),
    percent('tax', 'Tax rate on the gain', D.tax, 0, 50, 1, undefined, { half: true, hint: 'Your tax slab for this income.' }),
    percent('inflation', 'Inflation a year', D.inflation, 0, 20, 0.5, [4, 5, 6, 7]),
    years('years', 'Investment period', D.years, 1, 40, [1, 5, 10, 20], { more: true }),
  ],
  compute(v) {
    const x = run(v);
    const behind = x.realPct < -0.005, level = Math.abs(x.realPct) <= 0.005;
    const label = behind ? 'Purchasing power lost each year' : 'Real return a year';
    return {
      caseLine: `${pct(v.rate!)} a year, ${pct(v.tax!)} tax, ${pct(v.inflation!)} inflation`,
      headline: { label, brief: behind ? 'Lost each year' : undefined, value: level ? '0%' : pct(Math.abs(x.realPct)) },
      figures: [
        { label: 'After tax', value: pct(x.afterTaxPct) },
        { label: `${short(v.amount!)} in ${yrs(v.years!)}`, value: short(x.value) },
        { label: 'Value in today\'s money', value: short(x.buys), tone: x.buys < v.amount! ? 'bad' : 'good' },
        { label: 'Break-even return', value: x.keepUpPct === undefined ? 'none can' : pct(x.keepUpPct) },
      ],
      split: [{ label: 'Value in today\'s money', value: x.buys, shown: short(x.buys) }, { label: 'Lost to inflation', value: x.value - x.buys, shown: short(x.value - x.buys) }],
      insight: behind
        ? `The balance grows to ${short(x.value)}, but its purchasing power falls below ${short(v.amount!)}. ${x.keepUpPct === undefined ? 'With the whole gain taxed away, no return can beat inflation.' : `You need ${pct(x.keepUpPct)} a year before tax just to match inflation.`}`
        : `After tax and inflation, ${short(v.amount!)} becomes ${short(x.buys)} in today's money after ${yrs(v.years!)}: a real gain of ${pct(Math.abs(x.realPct))} a year out of the stated ${pct(v.rate!)}.`,
      working: [
        // Printed to as many places as the two boxes can give (two each), so the three lines add up as printed.
        { title: 'Return after tax', lines: [
          { label: 'Return a year, before tax', value: pct(v.rate!) },
          { op: '−', label: 'Tax', note: `${pct(v.tax!)} of ${pct(v.rate!)}`, value: pct(percentOf(v.tax!, v.rate!), 6) },
          { op: '=', label: 'Return after tax', value: pct(x.afterTaxPct, 6) },
        ] },
        { title: 'Return after inflation', lines: [
          { label: '1 + return after tax', value: (1 + x.afterTaxPct / 100).toFixed(4) },
          { op: '÷', label: '1 + inflation', value: (1 + v.inflation! / 100).toFixed(4) },
          { op: '=', label: '1 + real return', value: (1 + x.realPct / 100).toFixed(4) },
          { op: '=', label, note: 'subtract 1', value: level ? '0%' : pct(Math.abs(x.realPct)) },
        ] },
      ],
      years: {
        head: ['Year', 'Value after tax (₹)', 'Value in today\'s money (₹)'],
        partLabels: ['Value in today\'s money', 'Lost to inflation'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.value).slice(1), rs(r.buys).slice(1)], parts: [r.buys, r.lost] })),
      },
    };
  },
  title: (r) => `Real Return Calculator: ${r.caseLine.split(' ')[0]} is really ${r.headline.label.startsWith('Purchasing') ? '−' : ''}${r.headline.value} a year`,
  description: (r) => `${r.caseLine}: ${r.figures[0]!.value} after tax and a real ${r.headline.label.startsWith('Purchasing') ? 'loss' : 'gain'} of ${r.headline.value} a year. Compare returns from 5% to 15%.`,
  capsule: (r, v) => {
    const x = run(v), moves = r.headline.value !== '0%';
    return `Real return is what you earn after tax and inflation. A ${pct(v.rate!)} return ${v.tax ? `taxed at ${pct(v.tax)}` : 'with no tax to pay'} leaves ${r.figures[0]!.value}. ${v.inflation ? `At ${pct(v.inflation)} inflation` : 'With no inflation'}, your money ` +
      (moves ? `${r.headline.label.startsWith('Purchasing') ? 'loses' : 'gains'} ${r.headline.value} of its purchasing power each year` : 'just keeps its purchasing power') +
      `: ${short(v.amount!)} ${x.value > v.amount! ? `grows to ${r.figures[1]!.value} in ${yrs(v.years!)}` : `is still ${r.figures[1]!.value} after ${yrs(v.years!)}`} ${v.inflation ? 'but is worth only' : 'and is worth'} ${r.figures[2]!.value} in today's money.`;
  },
  quick(v) {
    return {
      caption: `Real return at ${pct(v.tax!)} tax and ${pct(v.inflation!)} inflation`,
      head: ['Return before tax', 'After tax (%)', 'Real return (%)', `${short(v.amount!)} after ${yrs(v.years!)}, in today's money (₹)`],
      rows: [5, 6, 7, 8, 10, 12, 15].map((rate) => {
        const x = run(v, rate);
        return { cells: [pct(rate), pct(x.afterTaxPct).slice(0, -1), signed(x.realPct).slice(0, -1), rs(x.buys).slice(1)], set: { rate } };
      }),
      note: 'Tap a return to load it. A minus sign means the investment loses to inflation.',
    };
  },
  conventions: [
    'Tax is applied to each year\'s gain at one rate. The balance after tax compounds yearly.',
    'Real return = (1 + return after tax) ÷ (1 + inflation) − 1.',
    'The 7% return, 30% tax and 6% inflation are example assumptions. Enter your own.',
  ],
  related: ['inflation-calculator', 'fd-calculator', 'income-tax-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.label.startsWith('Purchasing') ? 'loses' : 'gains'} ${r.headline.value} a year`,
};
export default spec;
