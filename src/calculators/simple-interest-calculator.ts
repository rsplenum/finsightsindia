import type { Spec, Values } from '../kit/types';
import { percentOf } from '../../engine/arithmetic';
import { compoundInterest, simpleInterest } from '../../engine/everyday';
import { inr, round2 } from '../../engine/util';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

/** Rupees with paise only when there are any, so a year's interest times the years gives the interest as printed. */
const money = (n: number) => '₹' + inr(n, Number.isInteger(n) ? 0 : 2);
/** One year's interest, to the paisa. */
const aYear = (amount: number, rate: number) => round2(percentOf(rate, amount));

const spec: Spec = {
  slug: 'simple-interest-calculator',
  group: 'basics',
  rank: 5,
  name: 'Simple interest',
  h1: 'Simple interest calculator',
  lede: 'The same interest every year, on the first amount only.',
  fields: [
    rupees('amount', 'Amount', 100000, 1, 100000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 8, 0.1, 60, 0.25, [6, 8, 10, 12, 18]),
    years('years', 'For how long', 5, 1, 50, [1, 2, 3, 5, 10]),
  ],
  compute(v) {
    const s = simpleInterest(v.amount!, v.rate!, v.years!), yearly = aYear(v.amount!, v.rate!);
    const c = compoundInterest(v.amount!, v.rate!, v.years!, 1);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Interest', value: rs(s.interest) },
      figures: [
        { label: 'Amount plus interest', value: rs(s.total) },
        { label: 'Interest each year', value: money(yearly) },
        { label: 'At compound interest', value: rs(c.interest) },
      ],
      split: [{ label: 'Amount', value: s.principal, shown: short(s.principal) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: `The interest is ${money(yearly)} every year, because it is always worked on the first ${short(v.amount!)} and never on interest already earned.`,
      working: [
        { title: 'The sum', lines: [
          { label: 'Amount', value: rs(v.amount!) },
          { op: '×', label: 'Rate a year', value: pct(v.rate!) },
          { op: '=', label: 'Interest each year', value: money(yearly) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: 'Interest', note: Number.isInteger(round2(yearly * v.years!)) ? undefined : 'to the rupee', value: rs(s.interest) },
          { op: '+', label: 'Amount', value: rs(v.amount!) },
          { op: '=', label: 'Amount plus interest', value: rs(s.total) },
        ] },
      ],
    };
  },
  title: (r) => `Simple Interest Calculator: ${r.headline.value} on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `Simple interest on ${r.caseLine} is ${r.headline.value}; with the amount, ${r.figures[0]!.value}. The sum is shown line by line.`,
  capsule: (r, v) => `Simple interest is charged on the original amount only. On ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, it is ${v.years === 1 ? r.headline.value : `${r.figures[1]!.value} each year and ${r.headline.value} in all`}, so the amount with interest is ${r.figures[0]!.value}. The formula is amount × rate × years ÷ 100.`,
  quick(v: Values) {
    return {
      caption: `Simple interest on ${short(v.amount!)} for ${yrs(v.years!)}`,
      head: ['Rate a year', 'Interest each year (₹)', 'Interest in all (₹)', 'Amount plus interest (₹)'],
      rows: [6, 8, 10, 12, 18, 24].map((rate) => {
        const s = simpleInterest(v.amount!, rate, v.years!);
        return { cells: [pct(rate), money(aYear(v.amount!, rate)).slice(1), rs(s.interest).slice(1), rs(s.total).slice(1)], set: { rate } };
      }),
      note: 'Tap a rate to set the interest rate to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'Where do you meet simple interest?', body: [
      'Loans between people, some gold loans and short business credit are often quoted this way: a fixed interest per year on the amount lent. Bank deposits and most bank loans are not; they add or charge interest on a changing balance. If a lender quotes a "flat rate" on a loan you repay monthly, the true cost is much higher than the number sounds, because you pay interest on the full amount even after repaying most of it.',
    ] },
  ],
  conventions: ['Interest = amount × rate × years ÷ 100.', 'Whole years are used, and the amount stays the same throughout.'],
  related: ['compound-interest-calculator', 'emi-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} interest`,
};
export default spec;
