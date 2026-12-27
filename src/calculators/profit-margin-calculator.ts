import type { Result, Spec, Values } from '../kit/types';
import { discount, margin, marginForMarkup, priceForMargin, priceForMarkup, type Margin } from '../../engine/arithmetic';
import { inr, round2 } from '../../engine/util';
import { pct } from '../kit/format';
import { percent, rupees } from '../kit/parts';

/** Rupees with paise only when there are any. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
const EG = margin(800, 1000)!;
const WANT = 30, EG_RIGHT = priceForMargin(EG.cost, WANT)!, EG_WRONG = margin(EG.cost, priceForMarkup(EG.cost, WANT))!;
const EG_CUT = margin(EG.cost, discount(EG.price, 10).price)!;

const spec: Spec = {
  slug: 'profit-margin-calculator',
  group: 'basics',
  name: 'Profit margin',
  h1: 'Profit margin calculator',
  lede: 'The profit on a sale as a share of the price, and as a share of the cost.',
  fields: [
    rupees('cost', 'Cost price', 800, 1, 10000000000, 50, [500, 800, 1000, 5000]),
    rupees('price', 'Selling price', 1000, 1, 10000000000, 50, [1000, 1200, 1500, 10000]),
    percent('target', 'Margin you want', WANT, 0, 95, 1, [10, 20, 30, 40, 50], { more: true, hint: 'Used only to show the selling price that would leave this margin on the cost.' }),
  ],
  compute(v): Result {
    const caseLine = `Cost ${money(v.cost!)}, sold at ${money(v.price!)}`;
    const m = margin(v.cost!, v.price!);
    if (!m) return { caseLine, problem: 'Give the cost and the selling price a figure above 0.', headline: { label: '', value: '' }, figures: [], working: [] };
    const want = priceForMargin(v.cost!, v.target!)!;
    const gain = m.profit >= 0;
    const forTarget = { label: `Price for a ${pct(v.target!)} margin`, value: money(round2(want)) };
    return {
      caseLine,
      headline: gain ? { label: 'Profit margin', value: pct(m.marginPct) } : { label: 'Loss, as a share of the selling price', brief: 'Loss on the price', value: pct(-m.marginPct) },
      figures: gain
        ? [{ label: 'Profit', value: money(m.profit), tone: 'good' }, { label: 'Markup on cost', value: pct(m.markupPct) }, forTarget]
        : [{ label: 'Loss', value: money(-m.profit), tone: 'bad' }, { label: 'Loss, as a share of the cost', value: pct(-m.markupPct) }, forTarget],
      split: m.profit > 0 ? [{ label: 'Cost', value: m.cost, shown: money(m.cost) }, { label: 'Profit', value: m.profit, shown: money(m.profit) }] : undefined,
      insight: m.profit > 0
        ? `A ${pct(m.marginPct)} margin is a ${pct(m.markupPct)} markup: the same ${money(m.profit)}, set against the selling price and against the cost. To earn a ${pct(m.marginPct)} margin, a seller adds ${pct(m.markupPct)} to cost, not ${pct(m.marginPct)}.`
        : m.profit === 0
          ? 'The selling price only covers the cost: there is no profit and no loss.'
          : `Every sale at ${money(m.price)} loses ${money(-m.profit)}. The price has to pass ${money(m.cost)} before there is any margin at all.`,
      working: [
        { title: `The price for a ${pct(v.target!)} margin`, lines: [
          { label: 'Cost price', value: money(m.cost) },
          { op: '÷', label: 'The share of the price that is cost', note: `100% − ${pct(v.target!)}`, value: pct(100 - v.target!) },
          { op: '=', label: forTarget.label, value: forTarget.value },
        ] },
        { title: gain ? 'The profit' : 'The loss', lines: gain
          ? [{ label: 'Selling price', value: money(m.price) }, { op: '−', label: 'Cost price', value: money(m.cost) }, { op: '=', label: 'Profit', value: money(m.profit) }]
          : [{ label: 'Cost price', value: money(m.cost) }, { op: '−', label: 'Selling price', value: money(m.price) }, { op: '=', label: 'Loss', value: money(-m.profit) }] },
        { title: 'Measured two ways', lines: [
          { label: gain ? 'Profit' : 'Loss', value: money(Math.abs(m.profit)) },
          { op: '÷', label: 'Cost price', value: money(m.cost) },
          { op: '=', label: gain ? 'Markup on cost' : 'Loss, as a share of the cost', value: pct(Math.abs(m.markupPct)) },
          { label: gain ? 'Profit' : 'Loss', value: money(Math.abs(m.profit)) },
          { op: '÷', label: 'Selling price', value: money(m.price) },
          { op: '=', label: gain ? 'Profit margin' : 'Loss, as a share of the selling price', value: pct(Math.abs(m.marginPct)) },
        ] },
      ],
    };
  },
  title: (r) => `Profit Margin Calculator: ${r.headline.value} margin, ${r.figures[1]!.value} markup`,
  description: (r) => `${r.caseLine}: profit ${r.figures[0]!.value}, a ${r.headline.value} margin on price and a ${r.figures[1]!.value} markup on cost. Enter a cost and a selling price to see both, with the working.`,
  capsule: (r, v) => {
    const lead = 'Profit margin is the profit as a share of the selling price.', profit = margin(v.cost!, v.price!)?.profit ?? 0;
    if (profit > 0) return `${lead} An item that costs ${money(v.cost!)} and sells for ${money(v.price!)} leaves ${r.figures[0]!.value}: a margin of ${r.headline.value}. The same ${r.figures[0]!.value} is ${r.figures[1]!.value} of the cost, which is the markup. ${r.headline.value === r.figures[1]!.value ? 'On a profit this small the two round to the same figure, but the markup is always the larger: it is set against the cost, the smaller of the two prices.' : 'Margin and markup describe one profit against two different figures, so on a profit they are never equal.'}`;
    if (profit < 0) return `${lead} An item that costs ${money(v.cost!)} and sells for ${money(v.price!)} loses ${r.figures[0]!.value} on each sale: ${r.headline.value} of the selling price, and ${r.figures[1]!.value} of the cost. There is no margin until the price passes the cost. Above it, margin is the profit set against the price, and markup is the same profit set against the cost.`;
    return `${lead} An item that costs ${money(v.cost!)} and sells for the same ${money(v.price!)} only covers its cost: no profit, so no margin and no markup. Once the price passes the cost, margin is the profit set against the price, and markup is the same profit set against the cost.`;
  },
  quick(v: Values) {
    // Each row is a selling price: the cost with a markup added, to the paisa. A price past what its box takes is left
    // out; where none fits, the one row left is the price that only covers the cost.
    const top = spec.fields.find((f) => f.id === 'price')!.max;
    const prices = [10, 20, 25, 50, 100, 200].map((k) => round2(priceForMarkup(v.cost!, k))).filter((price) => price <= top);
    return {
      caption: `Markup and the margin it leaves, on a cost of ${money(v.cost!)}`,
      head: ['Markup on cost', 'Selling price (₹)', 'Profit (₹)', 'Margin on price (%)'],
      rows: (prices.length ? prices : [v.cost!]).flatMap((price) => {
        const m: Margin | undefined = margin(v.cost!, price);
        return m ? [{ cells: [pct(m.markupPct), money(price).slice(1), money(m.profit).slice(1), pct(m.marginPct).slice(0, -1)], set: { price } }] : [];
      }),
      note: 'Tap a markup to set the selling price to it. The cost stays as you set it.',
    };
  },
  sections: [
    { h: 'One profit, two bases', body: [
      `A trader buys at ${money(EG.cost)}, sells at ${money(EG.price)} and keeps ${money(EG.profit)}. Set against what the buyer paid, ${money(EG.profit)} is ${pct(EG.marginPct)}. Set against what the trader paid, it is ${pct(EG.markupPct)}. The first is the margin and the second the markup.`,
      `On any profit the markup is the larger of the two, and the gap widens as profit grows: a 100% markup is only a ${pct(marginForMarkup(100))} margin, and no markup, however large, reaches a 100% margin.`,
    ] },
    { h: 'How do you price for a margin?', body: [
      `To leave a ${pct(WANT)} margin, the cost must be the other ${pct(100 - WANT)} of the price, so the price is cost ÷ ${((100 - WANT) / 100).toFixed(2)}. On a cost of ${money(EG.cost)} that is ${money(round2(EG_RIGHT))}. Adding ${pct(WANT)} to the cost instead gives ${money(EG_WRONG.price)} and a margin of only ${pct(EG_WRONG.marginPct)}.`,
      'Quoting a margin and pricing by markup is the usual way a seller ends up earning less than planned. Set the margin you want under More options to see its price.',
    ] },
    { h: 'What does a discount do to the margin?', body: [
      `A discount comes straight out of the profit, because the cost does not fall with it. At a ${pct(EG.marginPct)} margin, 10% off the price takes half the profit: ${money(EG.price)} becomes ${money(EG_CUT.price)}, the cost is still ${money(EG_CUT.cost)}, and ${money(EG.profit)} of profit becomes ${money(EG_CUT.profit)}. The <a href="/discount-calculator/">discount calculator</a> works the price after any offer.`,
    ] },
    { h: 'What does this margin leave out?', body: [
      'The cost here is the direct cost of the item. Rent, wages, transport and interest are paid out of the margin, so this is a gross margin and what is left after them is smaller.',
      'For a business that charges GST, the tax collected from the buyer is passed on and is not part of the selling price here: enter both prices before GST. The <a href="/gst-calculator/">GST calculator</a> takes the tax out of a price that includes it.',
    ] },
  ],
  conventions: [
    'Profit = selling price − cost price. Margin = profit ÷ selling price. Markup = profit ÷ cost price.',
    'Both prices are for one unit, or for the same quantity, before GST.',
    'Overheads, interest and income tax are not deducted: the margin shown is a gross margin.',
    'The margin you want is your own figure. The price shown for it is cost ÷ (1 − margin), to the paisa.',
  ],
  related: ['discount-calculator', 'gst-calculator', 'percentage-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} margin`,
};
export default spec;
