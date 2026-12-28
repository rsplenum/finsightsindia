import type { Result, Spec, Values } from '../kit/types';
import { margin, priceForMargin, priceForMarkup, type Margin } from '../../engine/arithmetic';
import { inr, round2 } from '../../engine/util';
import { pct } from '../kit/format';
import { percent, rupees } from '../kit/parts';

/** Rupees with paise only when there are any. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
const WANT = 30;

const spec: Spec = {
  slug: 'profit-margin-calculator',
  group: 'basics',
  name: 'Profit margin',
  h1: 'Profit margin calculator',
  lede: 'Margin, markup and the price for your target margin.',
  fields: [
    rupees('cost', 'Cost price', 800, 1, 10000000000, 50, [500, 800, 1000, 5000]),
    rupees('price', 'Selling price', 1000, 1, 10000000000, 50, [1000, 1200, 1500, 10000]),
    percent('target', 'Target margin', WANT, 0, 95, 1, [10, 20, 30, 40], { more: true, hint: 'Shows the selling price needed for this margin.' }),
  ],
  compute(v): Result {
    const caseLine = `Cost ${money(v.cost!)}, sold at ${money(v.price!)}`;
    const m = margin(v.cost!, v.price!);
    if (!m) return { caseLine, problem: 'Enter a cost and a selling price above 0.', headline: { label: '', value: '' }, figures: [], working: [] };
    const want = priceForMargin(v.cost!, v.target!)!;
    const gain = m.profit >= 0;
    const forTarget = { label: `Price for ${pct(v.target!)} margin`, value: money(round2(want)) };
    return {
      caseLine,
      headline: gain ? { label: 'Profit margin', value: pct(m.marginPct) } : { label: 'Loss margin', value: pct(-m.marginPct) },
      figures: gain
        ? [{ label: 'Profit', value: money(m.profit), tone: 'good' }, { label: 'Markup on cost', value: pct(m.markupPct) }, forTarget]
        : [{ label: 'Loss', value: money(-m.profit), tone: 'bad' }, { label: 'Loss on cost', value: pct(-m.markupPct) }, forTarget],
      split: m.profit > 0 ? [{ label: 'Cost', value: m.cost, shown: money(m.cost) }, { label: 'Profit', value: m.profit, shown: money(m.profit) }] : undefined,
      insight: m.profit > 0
        ? `To earn a ${pct(m.marginPct)} margin, you need to add ${pct(m.markupPct)} to the cost, not ${pct(m.marginPct)}.`
        : m.profit === 0
          ? 'The selling price equals the cost, so there is no profit or loss.'
          : `You lose ${money(-m.profit)} on every sale. Price above ${money(m.cost)} to make a profit.`,
      working: [
        { title: `Price for a ${pct(v.target!)} margin`, lines: [
          { label: 'Cost price', value: money(m.cost) },
          { op: '÷', label: 'Cost as % of price', note: `100% − ${pct(v.target!)}`, value: pct(100 - v.target!) },
          { op: '=', label: forTarget.label, value: forTarget.value },
        ] },
        { title: gain ? 'Profit' : 'Loss', lines: gain
          ? [{ label: 'Selling price', value: money(m.price) }, { op: '−', label: 'Cost price', value: money(m.cost) }, { op: '=', label: 'Profit', value: money(m.profit) }]
          : [{ label: 'Cost price', value: money(m.cost) }, { op: '−', label: 'Selling price', value: money(m.price) }, { op: '=', label: 'Loss', value: money(-m.profit) }] },
        { title: 'Markup and margin', lines: [
          { label: gain ? 'Profit' : 'Loss', value: money(Math.abs(m.profit)) },
          { op: '÷', label: 'Cost price', value: money(m.cost) },
          { op: '=', label: gain ? 'Markup on cost' : 'Loss on cost', value: pct(Math.abs(m.markupPct)) },
          { label: gain ? 'Profit' : 'Loss', value: money(Math.abs(m.profit)) },
          { op: '÷', label: 'Selling price', value: money(m.price) },
          { op: '=', label: gain ? 'Profit margin' : 'Loss margin', value: pct(Math.abs(m.marginPct)) },
        ] },
      ],
      bars: { title: 'Cost, price and profit', rows: [{ name: 'Cost price', value: m.cost, shown: money(m.cost) }, { name: 'Selling price', value: m.price, shown: money(m.price) }, { name: gain ? 'Profit' : 'Loss', value: Math.abs(m.profit), shown: money(Math.abs(m.profit)), lit: true }, { name: forTarget.label, value: want, shown: forTarget.value }],
        ledger: { title: 'Price for other margins', rows: [10, 20, 40, 50].filter((x) => x !== v.target).map((x) => ({ name: `${pct(x)} margin`, shown: money(round2(priceForMargin(v.cost!, x)!)) })) } },
    };
  },
  title: (r) => `Profit Margin Calculator: ${r.headline.value} margin, ${r.figures[1]!.value} markup`,
  description: (r) => `${r.caseLine}: profit ${r.figures[0]!.value}, a ${r.headline.value} margin and a ${r.figures[1]!.value} markup. Enter a cost and selling price, or find the price for a target margin.`,
  capsule: (r, v) => {
    const lead = 'Profit margin is profit as a percentage of the selling price, while markup is profit as a percentage of cost.', profit = margin(v.cost!, v.price!)?.profit ?? 0;
    if (profit > 0) return `${lead} An item that costs ${money(v.cost!)} and sells for ${money(v.price!)} earns a profit of ${r.figures[0]!.value}. That is a margin of ${r.headline.value} and a markup of ${r.figures[1]!.value}. When you make a profit, markup is always higher than margin, so do not use one in place of the other when setting prices.`;
    if (profit < 0) return `${lead} An item that costs ${money(v.cost!)} and sells for ${money(v.price!)} loses ${r.figures[0]!.value} on each sale. The loss is ${r.headline.value} of the selling price and ${r.figures[1]!.value} of the cost. You need a selling price above the cost to make a profit.`;
    return `${lead} An item that costs ${money(v.cost!)} and sells for the same ${money(v.price!)} makes no profit or loss, so both margin and markup are zero. You need a selling price above the cost to make a profit.`;
  },
  quick(v: Values) {
    // Each row is a selling price: the cost with a markup added, to the paisa. A price past what its box takes is left
    // out; where none fits, the one row left is the price that only covers the cost.
    const top = spec.fields.find((f) => f.id === 'price')!.max;
    const prices = [10, 20, 25, 50, 100, 200].map((k) => round2(priceForMarkup(v.cost!, k))).filter((price) => price <= top);
    return {
      caption: `Markup vs margin on a cost of ${money(v.cost!)}`,
      head: ['Markup', 'Selling price (₹)', 'Profit (₹)', 'Margin (%)'],
      rows: (prices.length ? prices : [v.cost!]).flatMap((price) => {
        const m: Margin | undefined = margin(v.cost!, price);
        return m ? [{ cells: [pct(m.markupPct), money(price).slice(1), money(m.profit).slice(1), pct(m.marginPct).slice(0, -1)], set: { price } }] : [];
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Margin = profit ÷ selling price. Markup = profit ÷ cost price.',
    'Both prices are for the same quantity and exclude GST.',
    'This is gross margin. Overheads, interest and income tax are not deducted.',
  ],
  related: ['discount-calculator', 'gst-calculator', 'percentage-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} margin`,
};
export default spec;
