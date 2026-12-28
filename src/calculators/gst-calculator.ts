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
const STANDARD = RATES[1]!;

function work(v: Values): Result {
  const add = v.mode !== 2, rate = v.rate!, half = pct(rate / 2, 3);
  const g = add ? gstAdd(v.amount!, rate) : gstRemove(v.amount!, rate);
  const wrong = gstWrongBase(g.total, rate);
  return {
    caseLine: add ? `${money(v.amount!)} before GST, at ${pct(rate)}` : `${money(v.amount!)} including GST, at ${pct(rate)}`,
    headline: add ? { label: 'Price with GST', value: money(g.total) } : { label: 'Price before GST', value: money(g.base) },
    figures: [
      { label: `GST at ${pct(rate)}`, value: money(g.tax) },
      { label: `CGST at ${half}`, value: money(g.half) },
      { label: `SGST at ${half}`, value: money(g.half) },
    ],
    split: [{ label: 'Price before GST', value: g.base, shown: money(g.base) }, { label: 'GST', value: g.tax, shown: money(g.tax) }],
    insight: rate === 0
      ? 'At 0% there is no GST to add or remove.'
      : add
        ? `GST is ${pct(rate)} of the price before tax, or ${pct(whatPercent(g.tax, g.total)!)} of the final bill.`
        : `Do not subtract ${pct(rate)} from the bill. That gives ${money(wrong)}, which is ${money(g.base - wrong)} too low.`,
    bars: { title: 'Price and GST', rows: [{ name: 'Price before GST', value: g.base, shown: money(g.base), lit: !add }, { name: `GST at ${pct(rate)}`, value: g.tax, shown: money(g.tax) }, { name: 'Price with GST', value: g.total, shown: money(g.total), lit: add }],
      ledger: { title: add ? 'Price with GST at other rates' : 'Price before GST at other rates', rows: RATES.filter((x) => x !== rate).map((x) => ({ name: pct(x), shown: money(add ? gstAdd(v.amount!, x).total : gstRemove(v.amount!, x).base) })) } },
    working: add
      ? [
        { title: 'CGST and SGST', lines: [
          { label: 'Price before GST', value: money(g.base) },
          { op: '×', label: 'CGST rate', note: `half of ${pct(rate)}`, value: half },
          { op: '=', label: 'CGST', note: 'SGST is the same amount', value: money(g.half) },
        ] },
        { title: 'Price with GST', lines: [
          { label: 'Price before GST', value: money(g.base) },
          { op: '+', label: 'CGST', value: money(g.half) },
          { op: '+', label: 'SGST', value: money(g.half) },
          { op: '=', label: 'Price with GST', value: money(g.total) },
        ] },
      ]
      : [
        { title: 'CGST and SGST in the bill', lines: [
          { label: 'Price with GST', value: money(g.total) },
          { op: '×', label: 'CGST rate', note: `half of ${pct(rate)}`, value: half },
          { op: '÷', label: 'Bill as % of base price', note: `100% + ${pct(rate)}`, value: pct(100 + rate) },
          { op: '=', label: 'CGST', note: 'SGST is the same amount', value: money(g.half) },
        ] },
        { title: 'Price before GST', lines: [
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
  lede: 'Add or remove GST, with the CGST and SGST split.',
  fields: [
    choice('mode', 'Price type', 1, [{ value: 1, label: 'Excluding GST' }, { value: 2, label: 'Including GST' }]),
    rupees('amount', 'Price', 10000, 1, 1000000000, 1000, [1000, 10000, 50000, 100000]),
    percent('rate', 'GST rate', STANDARD, 0, 100, 1, RATES, { slide: [0, 50], hint: `Main rates since ${SINCE}. You can enter any other rate.` }),
  ],
  compute: work,
  title: (r) => `GST Calculator: ${r.caseLine.split(' before')[0]} + ${r.caseLine.split('at ')[1]} GST = ${r.headline.value}`,
  description: (r) => `${r.caseLine.split(' before')[0]} plus ${r.caseLine.split('at ')[1]} GST is ${r.headline.value}: ${r.figures[1]!.value} CGST and ${r.figures[2]!.value} SGST. Add GST to a price or remove it from a bill, at 5%, 18% or 40%.`,
  capsule: (r, v) => {
    const rate = v.rate!, halves = `split into ${r.figures[1]!.value} CGST and ${r.figures[2]!.value} SGST for a sale within the state`;
    // 1.18 for 18%, 1.05 for 5%, 1.0025 for a quarter percent: never rounded to a figure that would give a wrong answer.
    const by = String(+(1 + rate / 100).toFixed(4));
    if (rate === 0) return `GST is a tax on the supply of goods and services, charged as a percentage of the price. At a rate of 0% there is no tax to add or remove, so the price of ${money(v.amount!)} is the same with and without GST. Enter a rate above 0% to see the tax and its CGST and SGST split.`;
    return v.mode === 2
      ? `To remove GST from a price that includes it, divide by ${by}. A bill of ${money(v.amount!)} including ${pct(rate)} GST has a base price of ${r.headline.value} and GST of ${r.figures[0]!.value}, ${halves}. Subtracting ${pct(rate)} from the bill gives ${money(gstWrongBase(v.amount!, rate))}, which is too low.`
      : `GST is charged as a percentage of the price before tax. On ${money(v.amount!)} at ${pct(rate)}, GST is ${r.figures[0]!.value} and the final price is ${r.headline.value}. The tax is ${halves}. To remove GST from a price that already includes it, divide by ${by} instead of subtracting ${pct(rate)}.`;
  },
  quick(v: Values) {
    const add = v.mode !== 2, rate = v.rate!;
    return {
      caption: add ? `GST at ${pct(rate)} on common prices` : `GST at ${pct(rate)} included in common bills`,
      head: add ? ['Price before GST', 'GST (₹)', 'CGST / SGST each (₹)', 'Price with GST (₹)'] : ['Price with GST', 'GST included (₹)', 'CGST / SGST each (₹)', 'Price before GST (₹)'],
      rows: [500, 1000, 5000, 10000, 25000, 50000, 100000].map((amount) => {
        const g = add ? gstAdd(amount, rate) : gstRemove(amount, rate);
        return { cells: [money(amount), money(g.tax).slice(1), money(g.half).slice(1), money(add ? g.total : g.base).slice(1)], set: { amount } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'CGST and SGST are each half the GST rate, rounded to the nearest paisa.',
    'For a sale to another state, the same total is charged as IGST.',
    `Main rates are from the GST Council releases, as read on ${said(data.read)}.`,
    'Cess and rounding of the bill to a whole rupee are not included.',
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
