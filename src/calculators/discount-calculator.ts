import type { Spec, Values } from '../kit/types';
import { discount, percentOf, whatPercent } from '../../engine/arithmetic';
import { inr } from '../../engine/util';
import { pct } from '../kit/format';
import { percent, rupees } from '../kit/parts';

/** Rupees with paise only when there are any. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
const TRY = 10; // the extra discount used to show what a second offer would do
const EG = discount(5000, 20, 10), EG_ONE = discount(5000, 20), EG_SWAP = discount(5000, 10, 20);

const spec: Spec = {
  slug: 'discount-calculator',
  group: 'basics',
  name: 'Discount',
  h1: 'Discount calculator',
  lede: 'The price after a discount, and after a second discount on top.',
  fields: [
    rupees('price', 'Marked price', 5000, 1, 1000000000, 100, [999, 2499, 5000, 20000, 50000]),
    percent('off', 'Discount', 20, 0, 100, 1, [10, 20, 25, 30, 50]),
    percent('extra', 'Extra discount on top', 0, 0, 100, 1, [0, 5, 10, 15], { hint: 'A second offer applied after the first: a coupon, a card offer, a member discount.' }),
  ],
  compute(v) {
    const d = discount(v.price!, v.off!, v.extra!), two = v.extra! > 0;
    const more = discount(v.price!, v.off!, TRY);
    return {
      caseLine: `${money(v.price!)} at ${pct(v.off!)} off${two ? `, then ${pct(v.extra!)} off` : ''}`,
      headline: { label: 'You pay', value: money(d.price) },
      figures: two
        ? [
          { label: 'You save', value: money(d.saved), tone: 'good' },
          { label: 'The two together', value: `${pct(d.totalPct)} off` },
          { label: 'Price after the first discount', value: money(d.afterFirst) },
        ]
        : [
          { label: 'You save', value: money(d.saved), tone: 'good' },
          { label: 'Each 1% off is worth', value: money(percentOf(1, v.price!)) },
          { label: `With ${pct(TRY)} more on top`, value: money(more.price) },
        ],
      split: [{ label: 'You pay', value: d.price, shown: money(d.price) }, { label: 'You save', value: d.saved, shown: money(d.saved) }],
      insight: v.off! >= 100 || v.extra! >= 100
        ? 'At 100% off there is nothing left to pay.'
        : two
          ? v.off! > 0
            ? `${pct(v.off!)} and ${pct(v.extra!)} come to ${pct(d.totalPct)} off, not ${pct(d.addedPct)}. The second discount is worked on ${money(d.afterFirst)}, the price already cut, so it takes off ${money(d.second)} and not ${money(percentOf(v.extra!, v.price!))}.`
            : `With no first discount, the extra ${pct(v.extra!)} is worked on the marked price itself.`
          : v.off! > 0
            ? `A further ${pct(TRY)} on top would take off ${money(more.second)}, not ${money(percentOf(TRY, v.price!))}: a second discount is worked on the price already cut. ${pct(v.off!)} and ${pct(TRY)} make ${pct(more.totalPct)}, not ${pct(more.addedPct)}.`
            : 'No discount is set, so the marked price is the price.',
      working: [
        { title: 'The discount', lines: [
          { label: 'Marked price', value: money(d.marked) },
          { op: '×', label: 'Discount', value: pct(v.off!) },
          { op: '=', label: 'Money off', value: money(d.first) },
          { label: 'Marked price', value: money(d.marked) },
          { op: '−', label: 'Money off', value: money(d.first) },
          { op: '=', label: two ? 'Price after the first discount' : 'You pay', value: money(d.afterFirst) },
        ] },
        ...(two ? [{ title: 'The extra discount on top', lines: [
          { label: 'Price after the first discount', value: money(d.afterFirst) },
          { op: '×' as const, label: 'Extra discount', value: pct(v.extra!) },
          { op: '=' as const, label: 'More money off', value: money(d.second) },
          { label: 'Price after the first discount', value: money(d.afterFirst) },
          { op: '−' as const, label: 'More money off', value: money(d.second) },
          { op: '=' as const, label: 'You pay', value: money(d.price) },
        ] }] : []),
      ],
    };
  },
  title: (r) => `Discount Calculator: ${r.caseLine} is ${r.headline.value}`,
  description: (r) => `${r.caseLine} is ${r.headline.value}: you save ${r.figures[0]!.value}. Add a second discount on top and see why ${pct(EG.addedPct - 10)} and 10% make ${pct(EG.totalPct)}, not ${pct(EG.addedPct)}.`,
  capsule: (r, v) => {
    const two = v.extra! > 0, second = two ? v.extra! : TRY, both = discount(v.price!, v.off!, second);
    const offer = v.off! > 0 ? `${money(v.price!)} at ${pct(v.off!)} off${two ? ` and then ${pct(v.extra!)} off` : ''}` : `${money(v.price!)} with only the extra ${pct(v.extra!)} off`;
    const answer = v.off! > 0 || two ? `${offer} costs ${r.headline.value}, a saving of ${r.figures[0]!.value}.` : `With no discount set, ${money(v.price!)} is the price to pay.`;
    // The worked pair is said only where it shows the point: two real discounts whose sum differs from what they come to.
    const pair = v.off! > 0 && v.off! < 100 && second < 100 && pct(both.totalPct) !== pct(both.addedPct);
    return `A discount is a percent taken off the marked price. ${answer} A second discount on top is worked on the price already cut, ${pair
      ? `so ${pct(v.off!)} and then ${pct(second)} come to ${pct(both.totalPct)} off in all, not ${pct(both.addedPct)}: the two percentages do not add.`
      : 'not on the marked price, so two discounts together come to less than their percentages added up.'}`;
  },
  quick(v: Values) {
    // With an extra discount set, every row carries it, as the answer does; with none, the last column tries one.
    const two = v.extra! > 0;
    return {
      caption: `What a discount takes off ${money(v.price!)}${two ? `, with ${pct(v.extra!)} more on top` : ''}`,
      head: two ? ['First discount', 'You save (₹)', 'You pay (₹)', 'The two together (%)'] : ['Discount', 'You save (₹)', 'You pay (₹)', `With ${pct(TRY)} more on top, you pay (₹)`],
      rows: [10, 20, 25, 30, 40, 50, 70].map((off) => {
        const d = discount(v.price!, off, v.extra!);
        return { cells: [pct(off), money(d.saved).slice(1), money(d.price).slice(1), two ? pct(d.totalPct).slice(0, -1) : money(discount(v.price!, off, TRY).price).slice(1)], set: { off } };
      }),
      note: `Tap a discount to set the discount to it. The price${two ? ' and the extra discount stay' : ' stays'} as you set ${two ? 'them' : 'it'}.`,
    };
  },
  sections: [
    { h: `Why do ${pct(EG.addedPct - 10)} and 10% not make ${pct(EG.addedPct)}?`, body: [
      `The first discount takes ${money(EG.first)} off a marked price of ${money(EG.marked)} and leaves ${money(EG.afterFirst)}. The second does not go back to the marked price: it takes 10% of what is left, which is ${money(EG.second)}, not ${money(percentOf(10, EG.marked))}. Together they take off ${money(EG.saved)}, or ${pct(EG.totalPct)} of the marked price.`,
      `The order makes no difference. Taking 10% first and 20% after ends at ${money(EG_SWAP.price)}, the same price. Discounts applied one after another like this are called successive discounts.`,
    ] },
    { h: 'Working back from the sale price', body: [
      `A tag that shows only the sale price and the percent off hides the marked price. A price of ${money(EG_ONE.price)} after ${pct(20)} off is ${pct(whatPercent(EG_ONE.price, EG_ONE.marked)!)} of the marked price, so the marked price is ${money(EG_ONE.price)} ÷ ${(whatPercent(EG_ONE.price, EG_ONE.marked)! / 100).toFixed(2)} = ${money(EG_ONE.marked)}. Adding ${pct(20)} back to ${money(EG_ONE.price)} gives only ${money(percentOf(120, EG_ONE.price))}.`,
      'A fall and a rise of the same percent never cancel, for the same reason: the <a href="/percentage-calculator/">percentage calculator</a> works any such change.',
    ] },
    { h: 'Offers that are not what they sound like', body: [
      `"Buy one, get one free" is ${pct(whatPercent(1, 2)!)} off each, but only for a buyer who wanted two. "Buy two, get one free" is three for the price of two, which is ${pct(whatPercent(1, 3)!)} off each and not ${pct(whatPercent(1, 2)!)}. "Up to" a percent promises that figure on some items only.`,
      'Where tax is added to the discounted price, the <a href="/gst-calculator/">GST calculator</a> works it. What a discount does to the seller\'s profit is on the <a href="/profit-margin-calculator/">profit margin calculator</a>.',
    ] },
  ],
  conventions: [
    'Each discount is rounded to the nearest paisa as it is worked.',
    'The extra discount is taken on the price after the first discount, which is how a coupon or card offer on a sale price is applied.',
    'An offer worded as a rupee amount off, or capped at a maximum amount, is not covered. Tax and delivery charges are not included.',
  ],
  related: ['percentage-calculator', 'gst-calculator', 'profit-margin-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
