import type { Result, Spec, Values } from '../kit/types';
import { depreciation } from '../../engine/arithmetic';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const EG = depreciation(1000000, 50000, 5, 40)!;

const spec: Spec = {
  slug: 'depreciation-calculator',
  group: 'basics',
  name: 'Depreciation',
  h1: 'Depreciation calculator',
  lede: 'An asset written off two ways, side by side: straight line and written-down value.',
  fields: [
    rupees('cost', 'Cost of the asset', 1000000, 1000, 100000000000, 50000, [100000, 500000, 1000000, 5000000]),
    years('life', 'Useful life', 5, 1, 40, [3, 5, 8, 10, 15]),
    percent('rate', 'Written-down rate a year', 40, 1, 100, 1, undefined, { hint: 'Your own rate for the written-down value method.' }),
    rupees('scrap', 'Scrap value at the end', 50000, 0, 100000000000, 10000, undefined, { more: true, hint: 'What the asset can be sold for when its life is over.' }),
  ],
  compute(v): Result {
    const caseLine = `${short(v.cost!)} asset, ${yrs(v.life!)} of life, written down at ${pct(v.rate!)}`;
    const d = depreciation(v.cost!, v.scrap!, v.life!, v.rate!);
    if (!d) return { caseLine, problem: 'The scrap value must be less than the cost. Lower it under More options, or raise the cost.', headline: { label: '', value: '' }, figures: [], working: [] };
    const last = d.rows.at(-1)!, second = d.rows[1];
    const when = d.crossover === undefined
      ? `The written-down method charges at least as much as straight line in every one of the ${yrs(v.life!)}.`
      : d.crossover === 1
        ? `At ${pct(v.rate!)} the written-down charge is below the straight-line charge from the first year.`
        : `The written-down method charges more than straight line for the first ${yrs(d.crossover - 1)} and less from year ${d.crossover}: the same asset shows lower profit early and higher profit later.`;
    return {
      caseLine,
      headline: { label: 'Straight-line depreciation a year', brief: 'Straight line, a year', value: rs(d.lineYearly) },
      figures: [
        { label: 'Written down, year 1', value: rs(d.wdvFirst) },
        { label: `Written down, year ${v.life}`, value: rs(last.wdvCharge) },
        { label: `Value left after ${yrs(v.life!)}, straight line`, value: rs(d.lineEnd) },
        { label: 'Value left, written down', value: rs(d.wdvEnd) },
      ],
      insight: when + (d.matchRatePct === undefined ? '' : ` A rate of ${pct(d.matchRatePct)} would bring the written-down value to the scrap value exactly.`),
      working: [
        { title: 'Written-down value', lines: [
          { label: 'Cost of the asset', value: rs(v.cost!) },
          { op: '×', label: 'Written-down rate', value: pct(v.rate!) },
          { op: '=', label: 'Charge in year 1', value: rs(d.wdvFirst) },
          ...(second ? [
            { label: 'Value left at the start of year 2', value: rs(d.rows[0]!.wdvValue) },
            { op: '×' as const, label: 'Written-down rate', value: pct(v.rate!) },
            { op: '=' as const, label: 'Charge in year 2', note: 'smaller, because the value it is worked on is smaller', value: rs(second.wdvCharge) },
          ] : []),
        ] },
        { title: 'Straight line', lines: [
          { label: 'Cost of the asset', value: rs(v.cost!) },
          { op: '−', label: 'Scrap value at the end', value: rs(v.scrap!) },
          { op: '=', label: 'Cost to spread', value: rs(v.cost! - d.lineEnd) },
          { op: '÷', label: 'Useful life', value: yrs(v.life!) },
          { op: '=', label: 'Straight-line depreciation a year', value: rs(d.lineYearly) },
        ] },
      ],
      years: {
        head: ['Year', 'Straight-line charge (₹)', 'Straight-line value (₹)', 'Written-down charge (₹)', 'Written-down value (₹)'],
        partLabels: ['Straight-line charge', 'Written-down charge'],
        rows: d.rows.map((r) => ({ label: String(r.year), cells: [rs(r.lineCharge).slice(1), rs(r.lineValue).slice(1), rs(r.wdvCharge).slice(1), rs(r.wdvValue).slice(1)], parts: [r.lineCharge, r.wdvCharge] })),
        foot: ['All years', rs(v.cost! - d.lineEnd).slice(1), '', rs(v.cost! - d.wdvEnd).slice(1), ''],
      },
    };
  },
  title: (r) => `Depreciation Calculator: ${short(+r.headline.value.replace(/[^0-9]/g, ''))} a year SLM, ${short(+r.figures[0]!.value.replace(/[^0-9]/g, ''))} WDV`,
  description: (r) => `A ${r.caseLine.split(', ')[0]}: ${r.headline.value} a year by straight line, or ${r.figures[0]!.value} in year 1 by written-down value. Both methods side by side, year by year.`,
  capsule: (r, v) => `Depreciation spreads the cost of an asset over the years it is used. An asset that cost ${short(v.cost!)}, with a life of ${yrs(v.life!)} and ${v.scrap! > 0 ? `a scrap value of ${short(v.scrap!)}` : 'no scrap value'}, loses ${r.headline.value} a year by the straight-line method. Written down at ${pct(v.rate!)} a year instead, it loses ${r.figures[0]!.value} in ${v.life === 1 ? 'that year' : v.rate! >= 100 ? 'the first year, which is the whole cost' : 'the first year and less in each year after'}.`,
  quick(v: Values) {
    // With a scrap value, one written-down rate lands on it at the end of each life. With none, no rate ever reaches
    // nothing, so the last column shows what the reader's own rate leaves instead.
    const scrap = v.scrap! > 0;
    return {
      caption: `An asset that cost ${short(v.cost!)}, with ${scrap ? `a scrap value of ${short(v.scrap!)}` : 'no scrap value'}, by useful life`,
      head: ['Useful life (years)', 'Straight-line charge a year (₹)', scrap ? 'Written-down rate that ends at the same scrap value (%)' : `Value left, written down at ${pct(v.rate!)} a year (₹)`],
      rows: [3, 5, 8, 10, 15].flatMap((life) => {
        const d = depreciation(v.cost!, v.scrap!, life, v.rate!);
        return d ? [{ cells: [String(life), rs(d.lineYearly).slice(1), d.matchRatePct === undefined ? rs(d.wdvEnd).slice(1) : pct(d.matchRatePct).slice(0, -1)], set: { life } }] : [];
      }),
      note: 'Tap a life to set the useful life to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'The cash goes out once; the cost is counted over years', body: [
      `A machine bought for ${short(1000000)} is paid for on the day it arrives, yet it earns for years. Charging the whole price against the first year's profit would make that year look far worse than it was and the later years better. So the books charge a part of the cost each year. No cash moves when that charge is made: the money left on the day of purchase.`,
      'That yearly charge is depreciation. What is left of the cost after it is the book value, also called the written-down value.',
    ] },
    { h: 'Two ways to spread it', body: [
      `The straight-line method charges the same amount every year: the cost less the scrap value, divided by the life. Here that is ${rs(EG.lineYearly)} a year. The written-down value method charges a fixed percent of whatever value is left, so the charge starts large and shrinks: at 40%, ${rs(EG.rows[0]!.wdvCharge)} in year 1, ${rs(EG.rows[1]!.wdvCharge)} in year 2 and ${rs(EG.rows[4]!.wdvCharge)} in year 5. The value never quite reaches nothing.`,
      'With a matching rate both methods write off the same cost over the life. They differ in when: written-down value shows lower profit in the early years and higher profit later.',
    ] },
    { h: 'Rates and lives come from elsewhere', body: [
      'This page takes your own life, rate and scrap value. Tax law and company law each lay down their own rates, lives and methods for different kinds of asset, and the two do not match, which is why a business often carries one depreciation figure in its tax working and another in its accounts. The figures that apply to an asset come from those laws; none are quoted here.',
      'Depreciation lowers reported profit without using cash, which matters when profit is set against sales on the <a href="/profit-margin-calculator/">profit margin calculator</a>.',
    ] },
  ],
  conventions: [
    'Straight line: (cost − scrap value) ÷ useful life, to the rupee. The last year takes any rounding, so the value ends on the scrap value.',
    'Written-down value: the rate × the value at the start of each year, to the rupee. It is not stopped at the scrap value.',
    'A full year is charged in the first year, whenever in the year the asset was bought.',
    'The life, the rate and the scrap value are your own figures. The defaults are a worked example, not rates from any law.',
  ],
  related: ['profit-margin-calculator', 'percentage-calculator', 'present-value-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine.split(', ')[0]}: ${r.headline.value} a year, straight line`,
};
export default spec;
