import type { Line, Spec, Values } from '../kit/types';
import { purchasingPower } from '../../engine/everyday';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const run = (v: Values, n = v.years!) => purchasingPower(v.amount!, v.rate!, n, v.earn!);
/** The share of purchasing power gone or gained, to one place: 68.8%. */
const moved = (keptPct: number) => pct(Math.abs(100 - keptPct), 1);

/** The case the page opens at. */
const A = 100000, P = 6, N = 20;

const spec: Spec = {
  slug: 'purchasing-power-calculator',
  group: 'basics',
  rank: 0,
  name: 'Purchasing power',
  h1: 'Purchasing power calculator',
  lede: 'What your money will be worth in the future after inflation.',
  fields: [
    rupees('amount', 'Amount today', A, 1, 100000000000, 10000, [100000, 1000000, 5000000]),
    percent('rate', 'Inflation rate a year', P, 0.1, 30, 0.5, [4, 5, 6, 8], { half: true }),
    years('years', 'Years from now', N, 1, 60, [10, 20, 30], { half: true }),
    percent('earn', 'Return earned a year, after tax', 0, 0, 30, 0.5, [0, 3, 5, 7], { hint: 'Use 0 for cash that earns nothing.' }),
  ],
  compute(v) {
    const x = run(v), n = v.years!, idle = v.earn === 0;
    const behind = x.lost > 0, ahead = x.lost < 0;
    const answer = 'Value in today\'s money';
    const change: Line[] = behind
      ? [{ label: 'Amount today', value: rs(v.amount!) }, { op: '−', label: `Value after ${yrs(n)}, in today's money`, value: rs(x.buys) }, { op: '=', label: 'Purchasing power lost', value: rs(x.lost) }]
      : [{ label: `Value after ${yrs(n)}, in today's money`, value: rs(x.buys) }, { op: '−', label: 'Amount today', value: rs(v.amount!) }, { op: '=', label: 'Purchasing power gained', value: rs(-x.lost) }];
    return {
      caseLine: `${short(v.amount!)} ${idle ? 'in cash' : `earning ${pct(v.earn!)}`}, ${pct(v.rate!)} inflation, ${yrs(n)}`,
      headline: { label: answer, brief: 'In today\'s money', value: short(x.buys) },
      figures: [
        { label: behind ? 'Purchasing power lost' : ahead ? 'Purchasing power gained' : 'Purchasing power', value: behind || ahead ? moved(x.keptPct) : 'unchanged', tone: behind ? 'bad' : ahead ? 'good' : undefined },
        { label: 'Same goods cost', value: short(x.needs) },
        { label: 'Balance then', value: short(x.value) },
        x.halvesIn !== undefined ? { label: 'Value halves every', value: `${x.halvesIn.toFixed(1)} years` }
        : x.doublesIn !== undefined ? { label: 'Value doubles every', value: `${x.doublesIn.toFixed(1)} years` }
        : { label: 'Return needed to keep up', value: pct(v.rate!) },
      ],
      split: [{ label: 'Value in today\'s money', value: x.buys, shown: short(x.buys) }, { label: 'Lost to inflation', value: x.value - x.buys, shown: short(x.value - x.buys) }],
      insight: !behind && !ahead ? `The return matches inflation, so the money keeps its value.`
        : ahead ? `The return is above inflation, so the money gains real value every year.`
        : idle ? `To keep its value, the money must earn at least ${pct(v.rate!)} a year after tax.`
        : `The balance grows to ${short(x.value)} but loses real value, because ${pct(v.earn!)} is below the inflation rate of ${pct(v.rate!)}.`,
      working: [
        { title: 'Price increase', lines: [
          { label: 'Price factor for one year', value: (1 + v.rate! / 100).toFixed(4) },
          ...(n > 1 ? [
            { op: '×' as const, label: `Next ${yrs(n - 1)}`, value: Math.pow(1 + v.rate! / 100, n - 1).toFixed(4) },
            { op: '=' as const, label: `Price factor after ${yrs(n)}`, value: x.prices.toFixed(4) },
          ] : []),
        ] },
        ...(idle ? [] : [{ title: 'Future balance', lines: [
          { label: 'Amount today', value: rs(v.amount!) },
          { op: '×' as const, label: `Growth over ${yrs(n)} at ${pct(v.earn!)}`, value: Math.pow(1 + v.earn! / 100, n).toFixed(4) },
          { op: '=' as const, label: 'Balance then', value: rs(x.value) },
        ] }]),
        { title: 'Value in today\'s money', lines: [
          { label: idle ? 'Cash, earning nothing' : 'Balance then', value: rs(x.value) },
          { op: '÷', label: `Price factor after ${yrs(n)}`, value: x.prices.toFixed(4) },
          { op: '=', label: answer, value: rs(x.buys) },
        ] },
        ...(behind || ahead ? [{ title: behind ? 'Loss from inflation' : 'Real gain', lines: change }] : []),
      ],
      years: n > 1 ? {
        head: ['Year', 'Balance (₹)', 'In today\'s money (₹)'],
        partLabels: ['Value in today\'s money', 'Lost to inflation'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.value).slice(1), rs(r.buys).slice(1)], parts: [r.buys, r.taken] })),
      } : undefined,
    };
  },
  title: (r) => `Purchasing Power Calculator: ${r.caseLine.split(/ in cash| earning/)[0]} after ${r.caseLine.split(', ').at(-1)}`,
  description: (r) => `${r.caseLine}: worth ${r.headline.value} in today's money. You will need ${r.figures[1]!.value} to buy the same things.`,
  capsule: (r, v) => {
    const x = run(v), n = v.years!, holds = v.earn === 0 ? `kept as cash for ${yrs(n)}` : `earning ${pct(v.earn!)} a year grows to ${short(x.value)} in ${yrs(n)} and`;
    const verdict = x.lost > 0 ? `will be worth only ${r.headline.value} in today's money, a loss of ${moved(x.keptPct)}`
      : x.lost < 0 ? `will be worth ${r.headline.value} in today's money, a gain of ${moved(x.keptPct)}` : 'will keep exactly its present value';
    return `Purchasing power is the amount of goods and services your money can buy. At ${pct(v.rate!)} inflation, ${short(v.amount!)} ${holds} ${verdict}. You will need ${short(x.needs)} to buy what ${short(v.amount!)} buys today. To keep its value, your money must earn at least the inflation rate after tax.`;
  },
  quick(v) {
    return {
      caption: `Future value of ${short(v.amount!)} at ${pct(v.rate!)} inflation`,
      head: ['After', 'In today\'s money (₹)', 'Needed to buy the same (₹)', 'Value kept (%)'],
      rows: [5, 10, 15, 20, 25, 30].map((n) => {
        const x = run(v, n);
        return { cells: [yrs(n), rs(x.buys).slice(1), rs(x.needs).slice(1), pct(x.keptPct, 1).slice(0, -1)], set: { years: n } };
      }),
      note: `${v.earn ? `Return of ${pct(v.earn)} a year after tax.` : 'Cash earning nothing.'} Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'Value in today\'s money = future balance ÷ (1 + inflation)^years.',
    'The same inflation rate applies every year. The 6% default is an assumption, not a forecast.',
    'The return is after tax and compounds yearly.',
  ],
  related: ['inflation-calculator', 'real-return-calculator', 'fd-calculator', 'sip-goal-calculator', 'retirement-calculator', 'present-value-calculator'],
  card: (r) => `${r.caseLine.replace(' a year', '')}: worth ${r.headline.value} today`,
};
export default spec;
