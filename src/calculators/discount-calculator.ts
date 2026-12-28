import type { Spec, Values } from '../kit/types';
import { discount, percentOf } from '../../engine/arithmetic';
import { inr } from '../../engine/util';
import { pct } from '../kit/format';
import { percent, rupees } from '../kit/parts';

/** Rupees with paise only when there are any. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
const TRY = 10; // the extra discount used to show what a second offer would do
const EG = discount(5000, 20, 10);

const spec: Spec = {
  slug: 'discount-calculator',
  group: 'basics',
  name: 'Discount',
  h1: 'Discount calculator',
  lede: 'Final price and savings, with an optional second discount.',
  fields: [
    rupees('price', 'Marked price', 5000, 1, 1000000000, 100, [999, 2499, 5000, 20000]),
    percent('off', 'Discount', 20, 0, 100, 1, [10, 20, 30, 50], { half: true }),
    percent('extra', 'Additional discount', 0, 0, 100, 1, [0, 5, 10, 15], { half: true, hint: 'Coupon, card offer or member discount applied after the first.' }),
  ],
  compute(v) {
    const d = discount(v.price!, v.off!, v.extra!), two = v.extra! > 0;
    const more = discount(v.price!, v.off!, TRY);
    return {
      caseLine: `${money(v.price!)} at ${pct(v.off!)} off${two ? `, then ${pct(v.extra!)} off` : ''}`,
      headline: { label: 'Final price', value: money(d.price) },
      figures: two
        ? [
          { label: 'You save', value: money(d.saved), tone: 'good' },
          { label: 'Total discount', value: pct(d.totalPct) },
          { label: 'Price after first discount', value: money(d.afterFirst) },
        ]
        : [
          { label: 'You save', value: money(d.saved), tone: 'good' },
          { label: 'Value of each 1%', value: money(percentOf(1, v.price!)) },
          { label: `With an extra ${pct(TRY)} off`, value: money(more.price) },
        ],
      split: [{ label: 'Final price', value: d.price, shown: money(d.price) }, { label: 'You save', value: d.saved, shown: money(d.saved) }],
      insight: v.off! >= 100 || v.extra! >= 100
        ? 'At 100% off, the item is free.'
        : two
          ? v.off! > 0
            ? `The total is ${pct(d.totalPct)}, not ${pct(d.addedPct)}: the second discount applies to the reduced price.`
            : 'Only the additional discount applies.'
          : v.off! > 0
            ? `An extra ${pct(TRY)} off would make the total discount ${pct(more.totalPct)}, not ${pct(more.addedPct)}.`
            : 'Enter a discount to see your savings.',
      working: [
        { title: 'Discount', lines: [
          { label: 'Marked price', value: money(d.marked) },
          { op: '×', label: 'Discount', value: pct(v.off!) },
          { op: '=', label: 'Discount amount', value: money(d.first) },
          { label: 'Marked price', value: money(d.marked) },
          { op: '−', label: 'Discount amount', value: money(d.first) },
          { op: '=', label: two ? 'Price after first discount' : 'Final price', value: money(d.afterFirst) },
        ] },
        ...(two ? [{ title: 'Additional discount', lines: [
          { label: 'Price after first discount', value: money(d.afterFirst) },
          { op: '×' as const, label: 'Additional discount', value: pct(v.extra!) },
          { op: '=' as const, label: 'Additional discount amount', value: money(d.second) },
          { label: 'Price after first discount', value: money(d.afterFirst) },
          { op: '−' as const, label: 'Additional discount amount', value: money(d.second) },
          { op: '=' as const, label: 'Final price', value: money(d.price) },
        ] }] : []),
      ],
      bars: { title: 'Price after discount', rows: [{ name: 'Marked price', value: d.marked, shown: money(d.marked) }, ...(two ? [{ name: 'Price after first discount', value: d.afterFirst, shown: money(d.afterFirst) }] : []), { name: 'Final price', value: d.price, shown: money(d.price), lit: true }, { name: 'You save', value: d.saved, shown: money(d.saved) }],
        ledger: { title: two ? 'Final price at other additional discounts' : 'Final price with an additional discount', rows: [5, 10, 15, 20].filter((x) => x !== v.extra).map((x) => ({ name: `Additional ${pct(x)} off`, shown: money(discount(v.price!, v.off!, x).price) })) } },
    };
  },
  title: (r) => `Discount Calculator: ${r.caseLine} is ${r.headline.value}`,
  description: (r) => `${r.caseLine} is ${r.headline.value}, a saving of ${r.figures[0]!.value}. Add a second discount to see why ${pct(EG.addedPct - 10)} plus 10% is ${pct(EG.totalPct)}, not ${pct(EG.addedPct)}.`,
  capsule: (r, v) => {
    const two = v.extra! > 0, second = two ? v.extra! : TRY, both = discount(v.price!, v.off!, second);
    const offer = v.off! > 0 ? `${money(v.price!)} at ${pct(v.off!)} off${two ? ` and then ${pct(v.extra!)} off` : ''}` : `${money(v.price!)} with only the extra ${pct(v.extra!)} off`;
    const answer = v.off! > 0 || two ? `${offer} costs ${r.headline.value}, a saving of ${r.figures[0]!.value}.` : `Without a discount, the price is ${money(v.price!)}.`;
    // The worked pair is said only where it shows the point: two real discounts whose sum differs from what they come to.
    const pair = v.off! > 0 && v.off! < 100 && second < 100 && pct(both.totalPct) !== pct(both.addedPct);
    return `A discount is a percentage reduction from the marked price. ${answer} A second discount, such as a coupon or card offer, applies to the reduced price${pair
      ? `. So ${pct(v.off!)} followed by ${pct(second)} is a total discount of ${pct(both.totalPct)}, not ${pct(both.addedPct)}.`
      : ', so the total is less than the two percentages added together.'}`;
  },
  quick(v: Values) {
    // With an extra discount set, every row carries it, as the answer does; with none, the last column tries one.
    const two = v.extra! > 0;
    return {
      caption: `Final price of ${money(v.price!)} by discount${two ? `, with an additional ${pct(v.extra!)} off` : ''}`,
      head: two ? ['First discount', 'You save (₹)', 'Final price (₹)', 'Total discount (%)'] : ['Discount', 'You save (₹)', 'Final price (₹)', `With extra ${pct(TRY)} off (₹)`],
      rows: [10, 20, 25, 30, 40, 50, 70].map((off) => {
        const d = discount(v.price!, off, v.extra!);
        return { cells: [pct(off), money(d.saved).slice(1), money(d.price).slice(1), two ? pct(d.totalPct).slice(0, -1) : money(discount(v.price!, off, TRY).price).slice(1)], set: { off } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'The additional discount applies to the price after the first discount.',
    'Each discount is rounded to the nearest paisa.',
    'Flat-amount offers, maximum caps, taxes and delivery charges are not included.',
  ],
  related: ['percentage-calculator', 'gst-calculator', 'profit-margin-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
