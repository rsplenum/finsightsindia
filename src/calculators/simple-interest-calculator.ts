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
  lede: 'Interest on the principal alone, with the total amount.',
  fields: [
    rupees('amount', 'Principal', 100000, 1, 100000000000, 10000, [50000, 100000, 500000, 1000000]),
    percent('rate', 'Interest rate a year', 8, 0.1, 60, 0.25, [6, 8, 10, 12], { half: true }),
    years('years', 'Tenure', 5, 1, 50, [1, 3, 5, 10], { half: true }),
  ],
  compute(v) {
    const s = simpleInterest(v.amount!, v.rate!, v.years!), yearly = aYear(v.amount!, v.rate!);
    const c = compoundInterest(v.amount!, v.rate!, v.years!, 1);
    return {
      caseLine: `${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Simple interest', value: rs(s.interest) },
      figures: [
        { label: 'Total amount', value: rs(s.total) },
        { label: 'Interest a year', value: money(yearly) },
        { label: 'Compound interest', value: rs(c.interest) },
      ],
      split: [{ label: 'Principal', value: s.principal, shown: short(s.principal) }, { label: 'Interest', value: s.interest, shown: short(s.interest) }],
      insight: `Interest stays at ${money(yearly)} every year as it is worked on the original principal.`,
      working: [
        { title: 'Simple interest', lines: [
          { label: 'Principal', value: rs(v.amount!) },
          { op: '×', label: 'Rate a year', value: pct(v.rate!) },
          { op: '=', label: 'Interest a year', value: money(yearly) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: 'Simple interest', note: Number.isInteger(round2(yearly * v.years!)) ? undefined : 'to the rupee', value: rs(s.interest) },
          { op: '+', label: 'Principal', value: rs(v.amount!) },
          { op: '=', label: 'Total amount', value: rs(s.total) },
        ] },
      ],
      years: v.years! > 1 ? { head: ['Year', 'Interest so far (₹)', 'Total amount (₹)', 'With compound interest (₹)'], partLabels: ['Principal', 'Interest'],
        rows: Array.from({ length: v.years! }, (_, i) => { const y = simpleInterest(v.amount!, v.rate!, i + 1); return { label: String(i + 1), cells: [rs(y.interest).slice(1), rs(y.total).slice(1), rs(compoundInterest(v.amount!, v.rate!, i + 1, 1).total).slice(1)], parts: [y.principal, y.interest] }; }) } : undefined,
    };
  },
  title: (r) => `Simple Interest Calculator: ${r.headline.value} on ${r.caseLine.split(' at ')[0]}`,
  description: (r) => `Simple interest on ${r.caseLine} is ${r.headline.value}; the total amount is ${r.figures[0]!.value}. See the formula and a comparison with compound interest.`,
  capsule: (r, v) => `Simple interest is calculated only on the original principal, using the formula principal × rate × years ÷ 100. On ${short(v.amount!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}, it is ${v.years === 1 ? r.headline.value : `${r.figures[1]!.value} a year and ${r.headline.value} in total`}. The total amount is ${r.figures[0]!.value}. With yearly compounding, the interest would be ${r.figures[2]!.value}.`,
  quick(v: Values) {
    return {
      caption: `Simple interest on ${short(v.amount!)} for ${yrs(v.years!)}`,
      head: ['Interest rate', 'Interest a year (₹)', 'Total interest (₹)', 'Total amount (₹)'],
      rows: [6, 8, 10, 12, 18, 24].map((rate) => {
        const s = simpleInterest(v.amount!, rate, v.years!);
        return { cells: [pct(rate), money(aYear(v.amount!, rate)).slice(1), rs(s.interest).slice(1), rs(s.total).slice(1)], set: { rate } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Simple interest = principal × rate × years ÷ 100.',
    'The principal does not change during the tenure.',
    'Tenure is in whole years.',
  ],
  related: ['compound-interest-calculator', 'emi-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} interest`,
};
export default spec;
