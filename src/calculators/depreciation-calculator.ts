import type { Result, Spec, Values } from '../kit/types';
import { depreciation } from '../../engine/arithmetic';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const spec: Spec = {
  slug: 'depreciation-calculator',
  group: 'basics',
  name: 'Depreciation',
  h1: 'Depreciation calculator',
  lede: 'Compare straight-line (SLM) and written-down value (WDV) methods.',
  fields: [
    rupees('cost', 'Asset cost', 1000000, 1000, 100000000000, 50000, [100000, 500000, 1000000, 5000000]),
    years('life', 'Useful life', 5, 1, 40, [3, 5, 10], { half: true }),
    percent('rate', 'WDV rate a year', 40, 1, 100, 1, undefined, { half: true, hint: 'Used only for the WDV method.' }),
    rupees('scrap', 'Scrap value', 50000, 0, 100000000000, 10000, undefined, { more: true, hint: 'Expected resale value at the end of its life.' }),
  ],
  compute(v): Result {
    const caseLine = `${short(v.cost!)} asset, ${yrs(v.life!)} life, WDV rate ${pct(v.rate!)}`;
    const d = depreciation(v.cost!, v.scrap!, v.life!, v.rate!);
    if (!d) return { caseLine, problem: 'Scrap value must be less than the cost. Change it under More options.', headline: { label: '', value: '' }, figures: [], working: [] };
    const last = d.rows.at(-1)!, second = d.rows[1];
    const when = d.crossover === undefined
      ? 'WDV depreciation is at least as high as SLM in every year.'
      : d.crossover === 1
        ? `At ${pct(v.rate!)}, WDV depreciation is lower than SLM from the first year.`
        : `WDV depreciation is higher than SLM for the first ${yrs(d.crossover - 1)} and lower from year ${d.crossover}.`;
    return {
      caseLine,
      headline: { label: 'Yearly depreciation (SLM)', brief: 'SLM a year', value: rs(d.lineYearly) },
      figures: [
        { label: 'WDV in year 1', value: rs(d.wdvFirst) },
        { label: `WDV in year ${v.life}`, value: rs(last.wdvCharge) },
        { label: 'End value (SLM)', value: rs(d.lineEnd) },
        { label: 'End value (WDV)', value: rs(d.wdvEnd) },
      ],
      insight: when + (d.matchRatePct === undefined ? '' : ` A WDV rate of ${pct(d.matchRatePct)} would reach the scrap value exactly.`),
      working: [
        { title: 'WDV method', lines: [
          { label: 'Asset cost', value: rs(v.cost!) },
          { op: '×', label: 'WDV rate', value: pct(v.rate!) },
          { op: '=', label: 'Depreciation in year 1', value: rs(d.wdvFirst) },
          ...(second ? [
            { label: 'Book value at start of year 2', value: rs(d.rows[0]!.wdvValue) },
            { op: '×' as const, label: 'WDV rate', value: pct(v.rate!) },
            { op: '=' as const, label: 'Depreciation in year 2', value: rs(second.wdvCharge) },
          ] : []),
        ] },
        { title: 'SLM method', lines: [
          { label: 'Asset cost', value: rs(v.cost!) },
          { op: '−', label: 'Scrap value', value: rs(v.scrap!) },
          { op: '=', label: 'Depreciable amount', value: rs(v.cost! - d.lineEnd) },
          { op: '÷', label: 'Useful life', value: yrs(v.life!) },
          { op: '=', label: 'Yearly depreciation (SLM)', value: rs(d.lineYearly) },
        ] },
      ],
      years: {
        head: ['Year', 'SLM depreciation (₹)', 'SLM book value (₹)', 'WDV depreciation (₹)', 'WDV book value (₹)'],
        partLabels: ['SLM depreciation', 'WDV depreciation'],
        rows: d.rows.map((r) => ({ label: String(r.year), cells: [rs(r.lineCharge).slice(1), rs(r.lineValue).slice(1), rs(r.wdvCharge).slice(1), rs(r.wdvValue).slice(1)], parts: [r.lineCharge, r.wdvCharge] })),
        foot: ['All years', rs(v.cost! - d.lineEnd).slice(1), '', rs(v.cost! - d.wdvEnd).slice(1), ''],
      },
    };
  },
  title: (r) => `Depreciation Calculator: ${short(+r.headline.value.replace(/[^0-9]/g, ''))} a year SLM, ${short(+r.figures[0]!.value.replace(/[^0-9]/g, ''))} WDV`,
  description: (r) => `A ${r.caseLine.split(', ')[0]} loses ${r.headline.value} a year under SLM, or ${r.figures[0]!.value} in year 1 under WDV. Compare both methods year by year.`,
  capsule: (r, v) => `Depreciation spreads the cost of an asset over its useful life. For an asset costing ${short(v.cost!)} with a life of ${yrs(v.life!)} and ${v.scrap! > 0 ? `a scrap value of ${short(v.scrap!)}` : 'no scrap value'}, the straight-line method (SLM) gives ${r.headline.value} a year. The written-down value method (WDV) at ${pct(v.rate!)} gives ${r.figures[0]!.value} in ${v.life === 1 ? 'that year' : v.rate! >= 100 ? 'the first year, which is the full cost' : 'the first year and a lower amount every year after that'}.`,
  quick(v: Values) {
    // With a scrap value, one written-down rate lands on it at the end of each life. With none, no rate ever reaches
    // nothing, so the last column shows what the reader's own rate leaves instead.
    const scrap = v.scrap! > 0;
    return {
      caption: `Depreciation on ${short(v.cost!)} by useful life, ${scrap ? `scrap value ${short(v.scrap!)}` : 'no scrap value'}`,
      head: ['Useful life', 'SLM depreciation a year (₹)', scrap ? 'WDV rate for the same scrap value (%)' : `WDV book value at ${pct(v.rate!)} (₹)`],
      rows: [3, 5, 8, 10, 15].flatMap((life) => {
        const d = depreciation(v.cost!, v.scrap!, life, v.rate!);
        return d ? [{ cells: [yrs(life), rs(d.lineYearly).slice(1), d.matchRatePct === undefined ? rs(d.wdvEnd).slice(1) : pct(d.matchRatePct).slice(0, -1)], set: { life } }] : [];
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'SLM = (cost − scrap value) ÷ useful life. WDV = book value at the start of the year × rate.',
    'A full year of depreciation is charged in the year of purchase.',
    'The default life and rates are examples, not rates prescribed under the Companies Act or the Income-tax Rules.',
    'WDV depreciation does not stop at the scrap value.',
  ],
  related: ['profit-margin-calculator', 'percentage-calculator', 'present-value-calculator', 'compound-interest-calculator'],
  card: (r) => `${r.caseLine.split(', ')[0]}: ${r.headline.value} a year (SLM)`,
};
export default spec;
