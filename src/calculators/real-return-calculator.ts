import type { Spec, Values } from '../kit/types';
import { realReturn } from '../../engine/planning';
import { percentOf } from '../../engine/arithmetic';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D = { amount: 100000, tax: 30, inflation: 6, years: 10 };
const EG = realReturn({ amount: D.amount, annualPct: 7, taxPct: D.tax, inflationPct: D.inflation, years: 1 });
const run = (v: Values, rate = v.rate!) => realReturn({ amount: v.amount!, annualPct: rate, taxPct: v.tax!, inflationPct: v.inflation!, years: v.years! });
/** A rate that may be below zero, with a true minus sign: −1.04. */
const signed = (n: number) => (n < -0.005 ? '−' : '') + pct(Math.abs(n));

const spec: Spec = {
  slug: 'real-return-calculator',
  group: 'invest',
  name: 'Real return',
  h1: 'Real return calculator',
  lede: 'What is left of a return after tax and rising prices.',
  fields: [
    rupees('amount', 'Amount invested', D.amount, 1000, 10000000000, 10000, [100000, 500000, 1000000]),
    percent('rate', 'Return a year, before tax', 7, 0, 30, 0.25, [6, 7, 8, 10, 12]),
    percent('tax', 'Tax on the gain', D.tax, 0, 50, 1, undefined, { hint: 'Your own rate on this kind of income.' }),
    percent('inflation', 'Prices rising each year', D.inflation, 0, 20, 0.5, [4, 5, 6, 7]),
    years('years', 'For how long', D.years, 1, 40, [1, 5, 10, 20], { more: true }),
  ],
  compute(v) {
    const x = run(v);
    const behind = x.realPct < -0.005, level = Math.abs(x.realPct) <= 0.005;
    const label = behind ? 'Buying power lost each year' : 'Real return a year';
    return {
      caseLine: `${pct(v.rate!)} a year, ${pct(v.tax!)} tax, prices up ${pct(v.inflation!)}`,
      headline: { label, brief: behind ? 'Lost each year' : undefined, value: level ? '0%' : pct(Math.abs(x.realPct)) },
      figures: [
        { label: 'After tax', value: pct(x.afterTaxPct) },
        { label: `${short(v.amount!)} becomes, in ${yrs(v.years!)}`, value: short(x.value) },
        { label: 'Which buys what this much buys today', value: short(x.buys), tone: x.buys < v.amount! ? 'bad' : 'good' },
        { label: 'Return needed just to keep up', value: x.keepUpPct === undefined ? 'none can' : pct(x.keepUpPct) },
      ],
      split: [{ label: 'What it buys at today\'s prices', value: x.buys, shown: short(x.buys) }, { label: 'Taken by rising prices', value: x.value - x.buys, shown: short(x.value - x.buys) }],
      insight: behind
        ? `The balance grows from ${short(v.amount!)} to ${short(x.value)}, yet it buys less than ${short(v.amount!)} does today. ${x.keepUpPct === undefined ? 'With tax taking the whole gain, no return keeps up with prices.' : `Before tax, this money must earn ${pct(x.keepUpPct)} a year just to stand still.`}`
        : `After tax and rising prices, ${short(v.amount!)} grows in ${yrs(v.years!)} to what ${short(x.buys)} buys today: ${pct(Math.abs(x.realPct))} a year in buying power, out of a headline ${pct(v.rate!)}.`,
      working: [
        // Printed to as many places as the two boxes can give (two each), so the three lines add up as printed.
        { title: 'After tax', lines: [
          { label: 'Return a year, before tax', value: pct(v.rate!) },
          { op: '−', label: 'Tax on it', note: `${pct(v.tax!)} of ${pct(v.rate!)}`, value: pct(percentOf(v.tax!, v.rate!), 6) },
          { op: '=', label: 'Return after tax', value: pct(x.afterTaxPct, 6) },
        ] },
        { title: 'After rising prices', lines: [
          { label: 'A year after tax multiplies the money by', value: (1 + x.afterTaxPct / 100).toFixed(4) },
          { op: '÷', label: 'A year of rising prices multiplies costs by', value: (1 + v.inflation! / 100).toFixed(4) },
          { op: '=', label: 'What the money buys, against a year ago', value: (1 + x.realPct / 100).toFixed(4) },
          { op: '=', label, note: 'that figure, less 1', value: level ? '0%' : pct(Math.abs(x.realPct)) },
        ] },
      ],
      years: {
        head: ['Year', 'Value after tax (₹)', 'What it buys at today\'s prices (₹)'],
        partLabels: ['What it buys at today\'s prices', 'Taken by rising prices'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.value).slice(1), rs(r.buys).slice(1)], parts: [r.buys, r.lost] })),
      },
    };
  },
  title: (r) => `Real Return Calculator: ${r.caseLine.split(' ')[0]} is really ${r.headline.label.startsWith('Buying') ? '−' : ''}${r.headline.value} a year`,
  description: (r) => `${r.caseLine}: ${r.figures[0]!.value} after tax, and ${r.headline.value} of buying power ${r.headline.label.startsWith('Buying') ? 'lost' : 'gained'} each year. Any return after tax and inflation, year by year.`,
  capsule: (r, v) => {
    const x = run(v), moves = r.headline.value !== '0%';
    return `The real return is what is left of a return after tax and rising prices. A ${pct(v.rate!)} return ${v.tax ? `taxed at ${pct(v.tax)}` : 'with no tax to pay'} leaves ${r.figures[0]!.value}. ${v.inflation ? `If prices rise ${pct(v.inflation)} a year` : 'If prices do not rise'}, that money ` +
      (moves ? `${r.headline.label.startsWith('Buying') ? 'loses' : 'gains'} ${r.headline.value} of its buying power each year` : 'only just keeps its buying power') +
      `: ${short(v.amount!)} ${x.value > v.amount! ? `grows to ${r.figures[1]!.value} in ${yrs(v.years!)}` : `is still ${r.figures[1]!.value} after ${yrs(v.years!)}`} ${v.inflation ? 'but buys only' : 'and buys'} what ${r.figures[2]!.value} buys today.`;
  },
  quick(v) {
    return {
      caption: `Returns after ${v.tax ? pct(v.tax) : 'no'} tax, with prices ${v.inflation ? `rising ${pct(v.inflation)} a year` : 'not rising'}`,
      head: ['Return before tax', 'After tax (%)', 'Real return (%)', `${short(v.amount!)} buys, after ${yrs(v.years!)} (₹)`],
      rows: [5, 6, 7, 8, 10, 12, 15].map((rate) => {
        const x = run(v, rate);
        return { cells: [pct(rate), pct(x.afterTaxPct).slice(0, -1), signed(x.realPct).slice(0, -1), rs(x.buys).slice(1)], set: { rate } };
      }),
      note: 'Tap a return to set the return before tax to it. The other figures stay as you set them. A minus sign means the money buys less each year.',
    };
  },
  sections: [
    { h: 'Two things are taken from every return', body: [
      `Money earning 7% grows by ${rs(percentOf(7, D.amount))} on each ${short(D.amount)} in a year. Tax takes its share of that gain first: at ${pct(D.tax)} it takes ${rs(EG.taxPaid)} and leaves ${rs(EG.value - D.amount)}. Meanwhile prices have moved. If they rose ${pct(D.inflation)}, it now takes ${rs(D.amount + percentOf(D.inflation, D.amount))} to buy what ${short(D.amount)} bought, and the balance says ${rs(EG.value)}.`,
      'The money has grown and fallen behind at once. What is left after both tax and prices is the real return.',
    ] },
    { h: 'Why it is a division, not a subtraction', body: [
      `The quick way is to subtract: ${pct(EG.afterTaxPct)} less ${pct(D.inflation)} is ${signed(EG.roughPct)}. The exact way divides the growth of the money by the growth of prices: ${(1 + EG.afterTaxPct / 100).toFixed(3)} ÷ ${(1 + D.inflation / 100).toFixed(2)} = ${(1 + EG.realPct / 100).toFixed(4)}, which is ${signed(EG.realPct)}.`,
      'The shortcut is close at low rates and drifts as rates rise. Over many years the small difference compounds, so the table uses the exact figure.',
    ] },
    { h: 'When the tax falls', body: [
      'This page takes tax out of each year\'s gain, which is how interest on deposits and bonds is taxed for most people. Gains on shares, equity funds, gold and property are usually taxed only when sold, so the untaxed gain keeps growing until then and the real return comes out a little higher than shown. Such gains may also be taxed at a different rate from salary or interest.',
      'The tax rate here is the one that applies to your own income; the <a href="/income-tax-calculator/">income tax calculator</a> shows your slab. What prices alone do to an amount is on the <a href="/inflation-calculator/">inflation calculator</a>, and a deposit before tax on the <a href="/fd-calculator/">FD calculator</a>.',
    ] },
  ],
  conventions: [
    'Tax is taken each year from that year\'s gain, at one rate. What is left stays invested and compounds once a year.',
    'Real return = (1 + return after tax) ÷ (1 + rise in prices) − 1.',
    '"What it buys" divides the value by the rise in prices over the same years.',
    'The return, the tax rate and the rise in prices are your own figures, the same every year: 7%, 30% and 6% are a worked example, not a forecast and not a statement of any tax rate.',
  ],
  related: ['inflation-calculator', 'fd-calculator', 'income-tax-calculator', 'cagr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.label.startsWith('Buying') ? 'loses' : 'gains'} ${r.headline.value} a year`,
};
export default spec;
