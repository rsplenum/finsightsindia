import type { Spec, Values, Result } from '../kit/types';
import { gstAdd, gstRemove, gstWrongBase, whatPercent } from '../../engine/arithmetic';
import { inr } from '../../engine/util';
import { pct } from '../kit/format';
import { choice, percent, rupees } from '../kit/parts';
import data from '../../engine/data/gst.json';

/** Rupees with paise only when there are any: ₹900, ₹900.45. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
const RATES = data.rates.map((r) => r.pct);
const said = (iso: string) => iso.split('-').reverse().join('-');
const SINCE = said(data.inForceFrom);
const [MERIT, STANDARD, SPECIAL] = RATES as [number, number, number];
// The worked case the words below lean on: a bill of ₹11,800 with the standard rate inside it.
const EG = gstRemove(gstAdd(10000, STANDARD).total, STANDARD), EG_WRONG = gstWrongBase(EG.total, STANDARD);

function work(v: Values): Result {
  const add = v.mode !== 2, rate = v.rate!, half = pct(rate / 2, 3);
  const g = add ? gstAdd(v.amount!, rate) : gstRemove(v.amount!, rate);
  const wrong = gstWrongBase(g.total, rate);
  return {
    caseLine: add ? `${money(v.amount!)} before GST, at ${pct(rate)}` : `${money(v.amount!)} with GST inside, at ${pct(rate)}`,
    headline: add ? { label: 'Price with GST', value: money(g.total) } : { label: 'Price before GST', value: money(g.base) },
    figures: [
      { label: `GST at ${pct(rate)}`, value: money(g.tax) },
      { label: `CGST at ${half}`, value: money(g.half) },
      { label: `SGST at ${half}`, value: money(g.half) },
    ],
    split: [{ label: 'Price before GST', value: g.base, shown: money(g.base) }, { label: 'GST', value: g.tax, shown: money(g.tax) }],
    insight: rate === 0
      ? 'At 0% there is no tax to add or to take out: the price is the same both ways.'
      : add
        ? `The tax is ${pct(rate)} of the price before GST but only ${pct(whatPercent(g.tax, g.total)!)} of the bill. That second share is the one to use when working back from a bill to its price.`
        : `Taking ${pct(rate)} straight off ${money(g.total)} would give ${money(wrong)}, which is ${money(g.base - wrong)} too low. The tax inside a bill is ${pct(rate)} of the price, not ${pct(rate)} of the bill.`,
    working: add
      ? [
        { title: 'Each half of the tax', lines: [
          { label: 'Price before GST', value: money(g.base) },
          { op: '×', label: 'Central tax (CGST)', note: `half of ${pct(rate)}`, value: half },
          { op: '=', label: 'CGST', note: 'SGST, the state\'s half, is the same', value: money(g.half) },
        ] },
        { title: 'The price with GST', lines: [
          { label: 'Price before GST', value: money(g.base) },
          { op: '+', label: 'CGST', value: money(g.half) },
          { op: '+', label: 'SGST', value: money(g.half) },
          { op: '=', label: 'Price with GST', value: money(g.total) },
        ] },
      ]
      : [
        { title: 'Each half of the tax inside the bill', lines: [
          { label: 'Price with GST', value: money(g.total) },
          { op: '×', label: 'Half the rate', note: `half of ${pct(rate)}`, value: half },
          { op: '÷', label: 'The bill as a share of the price', note: `100% + ${pct(rate)}`, value: pct(100 + rate) },
          { op: '=', label: 'CGST', note: 'SGST, the state\'s half, is the same', value: money(g.half) },
        ] },
        { title: 'The price before GST', lines: [
          { label: 'Price with GST', value: money(g.total) },
          { op: '−', label: 'CGST', value: money(g.half) },
          { op: '−', label: 'SGST', value: money(g.half) },
          { op: '=', label: 'Price before GST', value: money(g.base) },
        ] },
      ],
  };
}

const spec: Spec = {
  slug: 'gst-calculator',
  group: 'basics',
  rank: 1,
  name: 'GST',
  h1: 'GST calculator',
  lede: 'Add GST to a price, or take it out of a bill, with the CGST and SGST halves.',
  fields: [
    choice('mode', 'The price you have is', 1, [{ value: 1, label: 'Before GST' }, { value: 2, label: 'With GST inside' }]),
    rupees('amount', 'Price', 10000, 1, 1000000000, 1000, [1000, 5000, 10000, 50000, 100000]),
    percent('rate', 'GST rate', STANDARD, 0, 100, 1, RATES, { slide: [0, 50], hint: `The three are the main rates in force since ${SINCE}. Type any other rate your item carries.` }),
  ],
  compute: work,
  title: (r) => `GST Calculator: ${r.caseLine.split(' before')[0]} + ${r.caseLine.split('at ')[1]} GST = ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(' before')[0]} plus ${r.caseLine.split('at ')[1]} GST is ${r.headline.value}: ${r.figures[1]!.value} CGST and ${r.figures[2]!.value} SGST. Add GST to a price or take it out of a bill, at any rate.`,
  capsule: (r, v) => {
    const rate = v.rate!, halves = `shown on a bill within one state as ${r.figures[1]!.value} of CGST and ${r.figures[2]!.value} of SGST`;
    // 1.18 for 18%, 1.05 for 5%, 1.0025 for a quarter percent: never rounded to a figure that would give a wrong answer.
    const by = String(+(1 + rate / 100).toFixed(4));
    if (rate === 0) return `GST is a tax added on top of a price, at the rate its goods or service carries. At 0% there is nothing to add and nothing to take out: ${money(v.amount!)} is the price before GST and the price with it. Set a rate above 0% to see the tax and its two halves.`;
    return v.mode === 2
      ? `GST sits inside a price that includes it. A bill of ${money(v.amount!)} with ${pct(rate)} GST inside is ${r.headline.value} before tax and ${r.figures[0]!.value} of tax, ${halves}. To find the price, divide the bill by ${by}. Taking ${pct(rate)} straight off the bill gives ${money(gstWrongBase(v.amount!, rate))}, which is too low.`
      : `GST is added on top of a price. ${money(v.amount!)} before tax at ${pct(rate)} becomes ${r.headline.value}: ${r.figures[0]!.value} of tax, ${halves}. To take GST out of a price that already includes it, divide by ${by}; do not subtract ${pct(rate)}.`;
  },
  quick(v: Values) {
    const add = v.mode !== 2, rate = v.rate!;
    return {
      caption: add ? `GST on common prices, at ${pct(rate)}` : `GST inside common bills, at ${pct(rate)}`,
      head: add ? ['Price before GST', 'GST (₹)', 'CGST and SGST, each (₹)', 'Price with GST (₹)'] : ['Price with GST', 'GST inside (₹)', 'CGST and SGST, each (₹)', 'Price before GST (₹)'],
      rows: [500, 1000, 5000, 10000, 25000, 50000, 100000].map((amount) => {
        const g = add ? gstAdd(amount, rate) : gstRemove(amount, rate);
        return { cells: [money(amount), money(g.tax).slice(1), money(g.half).slice(1), money(add ? g.total : g.base).slice(1)], set: { amount } };
      }),
      note: `Tap a price to set the price ${add ? 'before GST' : 'with GST inside'} to it. The rate stays as you set it.`,
    };
  },
  sections: [
    { h: 'How is GST taken out of a bill?', body: [
      `A bill of ${money(EG.total)} that includes ${pct(STANDARD)} GST is the price plus ${pct(STANDARD)} of the price: ${100 + STANDARD} parts, of which 100 are the price and ${STANDARD} are tax. So the tax is ${STANDARD} parts in ${100 + STANDARD}, which is ${pct(whatPercent(EG.tax, EG.total)!)} of the bill, and the price before tax is ${money(EG.base)}.`,
      `Taking ${pct(STANDARD)} straight off the bill gives ${money(EG_WRONG)}, which is ${money(EG.base - EG_WRONG)} short, because it takes ${pct(STANDARD)} of the tax as well as of the price. Working back from a tax-inclusive price in this way is often called reverse GST.`,
    ] },
    { h: 'Which GST rates are in force?', body: [
      `Since ${SINCE} most goods and services carry one of two rates: ${pct(MERIT)}, the merit rate, or ${pct(STANDARD)}, the standard rate. A special rate of ${pct(SPECIAL)} applies to a select few goods and services. Some supplies carry no GST at all and a few goods have rates of their own, so the rate box takes any figure.`,
      'This page does the arithmetic. It does not say which rate an item carries: that is set in the government\'s rate schedules, item by item.',
    ] },
    { h: 'CGST, SGST and IGST on the bill', body: [
      `On a sale within one state the tax is charged in two equal halves: central tax (CGST) and state tax (SGST). At ${pct(STANDARD)} that is ${pct(STANDARD / 2)} and ${pct(STANDARD / 2)}. When the sale goes from one state to another, the bill shows a single integrated tax (IGST) at the whole rate. The total the buyer pays is the same either way; only the lines on the bill differ.`,
      'A discount on the price comes before the tax, and a profit margin is worked on prices before GST: see the <a href="/discount-calculator/">discount calculator</a> and the <a href="/profit-margin-calculator/">profit margin calculator</a>.',
    ] },
  ],
  conventions: [
    'Adding GST: each half of the tax is the price before GST × half the rate, rounded to the nearest paisa. The GST is the two halves together.',
    'Taking GST out: each half is the bill × half the rate ÷ (100 + rate), rounded to the nearest paisa. The price before GST is the bill less both halves, so the three lines always add up to the bill.',
    `The rate chips are the main rates in force, as the GST Council\'s releases stood when read on ${said(data.read)}. Any other rate can be typed.`,
    'Cess, and the rounding of a bill\'s total to a whole rupee, are not applied.',
  ],
  sources: [
    { label: data.sources[0]!.label, href: data.sources[0]!.url, date: data.sources[0]!.read },
    { label: data.sources[2]!.label, href: data.sources[2]!.url, date: data.sources[2]!.read },
    { label: data.split.sources[0]!.label, href: data.split.sources[0]!.url, date: data.split.sources[0]!.read },
  ],
  related: ['percentage-calculator', 'discount-calculator', 'profit-margin-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
