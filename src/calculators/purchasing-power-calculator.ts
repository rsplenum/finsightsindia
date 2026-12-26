import type { Line, Spec, Values } from '../kit/types';
import { purchasingPower } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const run = (v: Values, n = v.years!) => purchasingPower(v.amount!, v.rate!, n, v.earn!);
/** The share of buying power gone or gained, to one place: 68.8%. */
const moved = (keptPct: number) => pct(Math.abs(100 - keptPct), 1);

// The cases the words below lean on, each worked by the engine so the prose cannot drift from the calculator.
const A = 100000, P = 6, N = 20;
const YEAR1 = purchasingPower(A, P, 1), IDLE = purchasingPower(A, P, N), SLOW = purchasingPower(A, P, N, 5), LEVEL = purchasingPower(A, P, N, P), AHEAD = purchasingPower(A, P, N, 9);

const spec: Spec = {
  slug: 'purchasing-power-calculator',
  group: 'basics',
  rank: 0,
  name: 'Purchasing power',
  h1: 'Purchasing power calculator',
  lede: 'What money will buy years from now, and what it must earn to buy as much as it does today.',
  fields: [
    rupees('amount', 'Money today', A, 1, 100000000000, 10000, [100000, 1000000, 5000000, 10000000]),
    percent('rate', 'Prices rising each year', P, 0.1, 30, 0.5, [4, 5, 6, 7, 8]),
    years('years', 'How many years ahead', N, 1, 60, [5, 10, 15, 20, 30]),
    percent('earn', 'What the money earns a year, after tax', 0, 0, 30, 0.5, [0, 3, 5, 7, 10], { hint: 'Leave it at 0 for cash, or money in an account that pays nothing.' }),
  ],
  compute(v) {
    const x = run(v), n = v.years!, idle = v.earn === 0;
    const behind = x.lost > 0, ahead = x.lost < 0;
    const answer = 'What it will buy, in today\'s money';
    const change: Line[] = behind
      ? [{ label: 'What the money buys today', value: rs(v.amount!) }, { op: '−', label: `What it buys in ${yrs(n)}`, value: rs(x.buys) }, { op: '=', label: 'Buying power lost', value: rs(x.lost) }]
      : [{ label: `What it buys in ${yrs(n)}`, value: rs(x.buys) }, { op: '−', label: 'What the money buys today', value: rs(v.amount!) }, { op: '=', label: 'Buying power gained', value: rs(-x.lost) }];
    return {
      caseLine: `${short(v.amount!)} ${idle ? 'in cash' : `earning ${pct(v.earn!)}`}, prices up ${pct(v.rate!)} a year, ${yrs(n)}`,
      headline: { label: answer, brief: 'Will buy', value: short(x.buys) },
      figures: [
        { label: behind ? 'Buying power lost' : ahead ? 'Buying power gained' : 'Buying power', value: behind || ahead ? moved(x.keptPct) : 'unchanged', tone: behind ? 'bad' : ahead ? 'good' : undefined },
        { label: 'To buy the same then', value: short(x.needs) },
        { label: 'The balance will say', value: short(x.value) },
        x.halvesIn !== undefined ? { label: 'It halves every', value: `${x.halvesIn.toFixed(1)} years` }
        : x.doublesIn !== undefined ? { label: 'It doubles every', value: `${x.doublesIn.toFixed(1)} years` }
        : { label: 'Return that keeps up', value: pct(v.rate!) },
      ],
      split: [{ label: 'Still buys', value: x.buys, shown: short(x.buys) }, { label: 'Taken by rising prices', value: x.value - x.buys, shown: short(x.value - x.buys) }],
      insight: !behind && !ahead ? `Earning just what prices rise by, the money buys in ${yrs(n)} what it buys today. Any less and it falls behind.`
        : ahead ? `Earning ${pct(v.earn!)} while prices rise ${pct(v.rate!)}, the money buys more each year: what ${short(x.buys)} buys today, from ${short(v.amount!)}.`
        : idle ? `The money still says ${short(v.amount!)} in ${yrs(n)}, but it buys ${moved(x.keptPct)} less. To buy as much as today it must earn ${pct(v.rate!)} a year after tax, the pace of prices.`
        : `The balance grows to ${short(x.value)}, yet it buys less than ${short(v.amount!)} does today: ${pct(v.earn!)} a year is slower than prices at ${pct(v.rate!)}.`,
      working: [
        { title: 'How far prices rise', lines: [
          { label: 'One year of rising prices multiplies costs by', value: (1 + v.rate! / 100).toFixed(4) },
          ...(n > 1 ? [
            { op: '×' as const, label: `The same again, ${n - 1} more time${n === 2 ? '' : 's'}`, value: Math.pow(1 + v.rate! / 100, n - 1).toFixed(4) },
            { op: '=' as const, label: `Prices after ${yrs(n)}, against today`, value: x.prices.toFixed(4) },
          ] : []),
        ] },
        ...(idle ? [] : [{ title: 'What the money becomes', lines: [
          { label: 'Money today', value: rs(v.amount!) },
          { op: '×' as const, label: `${yrs(n)} of earning ${pct(v.earn!)}`, value: Math.pow(1 + v.earn! / 100, n).toFixed(4) },
          { op: '=' as const, label: 'The balance then', value: rs(x.value) },
        ] }]),
        { title: 'What it buys', lines: [
          { label: idle ? 'Money kept, earning nothing' : 'The balance then', value: rs(x.value) },
          { op: '÷', label: `Prices after ${yrs(n)}, against today`, value: x.prices.toFixed(4) },
          { op: '=', label: answer, value: rs(x.buys) },
        ] },
        ...(behind || ahead ? [{ title: behind ? 'What rising prices took' : 'What the money gained on prices', lines: change }] : []),
      ],
      years: n > 1 ? {
        head: ['Year', 'The balance says (₹)', 'What it buys (₹)'],
        partLabels: ['What it buys at today\'s prices', 'Taken by rising prices'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.value).slice(1), rs(r.buys).slice(1)], parts: [r.buys, r.taken] })),
      } : undefined,
    };
  },
  title: (r) => `Purchasing power calculator: what ${r.caseLine.split(/ in cash| earning/)[0]} buys in ${r.caseLine.split(', ').at(-1)}`,
  description: (r) => `${r.caseLine}: it will buy what ${r.headline.value} buys today, and ${r.figures[1]!.value} will be needed to buy the same. Year by year, with the working.`,
  capsule: (r, v) => {
    const x = run(v), n = v.years!, holds = v.earn === 0 ? `kept for ${yrs(n)} still says ${short(x.value)}` : `earning ${pct(v.earn!)} a year becomes ${short(x.value)} in ${yrs(n)}`;
    const verdict = x.lost > 0 ? `but buys only what ${r.headline.value} buys today: ${moved(x.keptPct)} of its buying power is gone`
      : x.lost < 0 ? `and buys what ${r.headline.value} buys today: ${moved(x.keptPct)} more than it buys now` : 'and buys exactly what it buys today';
    return `Purchasing power is what money can buy. If prices rise ${pct(v.rate!)} a year, ${short(v.amount!)} ${holds} ${verdict}. To buy then what ${short(v.amount!)} buys now will take ${short(x.needs)}.`;
  },
  quick(v) {
    return {
      caption: `What ${short(v.amount!)} buys as the years pass, prices rising ${pct(v.rate!)} a year`,
      head: ['After', 'What it buys (₹)', 'Needed to buy the same (₹)', 'Buying power kept (%)'],
      rows: [5, 10, 15, 20, 25, 30].map((n) => {
        const x = run(v, n);
        return { cells: [yrs(n), rs(x.buys).slice(1), rs(x.needs).slice(1), pct(x.keptPct, 1).slice(0, -1)], set: { years: n } };
      }),
      note: `Tap a row to set the years to it. ${v.earn ? `The money earns ${pct(v.earn)} a year, as set above.` : 'The money earns nothing, as set above.'} "Kept" above 100 means it buys more than today.`,
    };
  },
  sections: [
    { h: 'A note keeps its number, not its worth', body: [
      `A ₹500 note will still say ₹500 in twenty years. What changes is what it pays for. If prices rise ${pct(P)} a year, what costs ${short(A)} today costs ${rs(YEAR1.needs)} a year from now, so ${short(A)} then buys only what ${rs(YEAR1.buys)} buys now. Each year takes a little more, and takes it from what the year before left.`,
      `After ${yrs(N)} at that pace prices stand ${times(IDLE.prices)} as high, and ${short(A)} left idle buys what ${rs(IDLE.buys)} buys today. Nothing was spent and the balance never fell, yet ${moved(IDLE.keptPct)} of what the money could do is gone. What money can buy is its purchasing power.`,
    ] },
    { h: 'Why does every other sum rest on this one?', body: [
      `A return, a pay rise, a pension and a savings goal are each a number of rupees, and a number of rupees says little until it is set against prices. A deposit paying ${pct(5)} after tax while prices rise ${pct(P)} turns ${short(A)} into ${short(SLOW.value)} in ${yrs(N)}. That larger sum buys what ${rs(SLOW.buys)} buys today, less than the money bought at the start.`,
      'So the first thing to ask of any figure that lies years away is what it will buy. The <a href="/real-return-calculator/">real return calculator</a> takes tax and rising prices out of a return. The <a href="/inflation-calculator/">inflation calculator</a> shows what a cost becomes. The <a href="/sip-goal-calculator/">SIP goal</a> and <a href="/retirement-calculator/">retirement</a> calculators plan for a sum in the prices of the year it will be spent.',
    ] },
    { h: 'What keeps money whole?', body: [
      `Money holds what it buys only when it earns, after tax, as fast as prices rise. With both at ${pct(P)}, ${short(A)} becomes ${short(LEVEL.value)} in ${yrs(N)} and buys just what ${short(A)} buys now. Earning ${pct(9)}, it becomes ${short(AHEAD.value)} and buys what ${short(AHEAD.buys)} buys now.`,
      'Set "What the money earns" to try each case. That rate is yours to choose, and so is the pace of prices: this page forecasts neither.',
    ] },
  ],
  conventions: [
    'Prices after the years = (1 + the yearly rise in prices) raised to the number of years.',
    'What the money buys = the balance at that time ÷ that rise in prices: its worth at today\'s prices.',
    'The balance grows once a year at the rate in "What the money earns". At 0% it is cash that earns nothing. The rate is after tax.',
    'One pace of rising prices is used for every year. It is your figure, not a forecast, and no price index is used: 6% is a worked example.',
  ],
  related: ['inflation-calculator', 'real-return-calculator', 'fd-calculator', 'sip-goal-calculator', 'retirement-calculator', 'present-value-calculator'],
  card: (r) => `${r.caseLine.replace(' a year', '')}: buys ${r.headline.value} worth`,
};
export default spec;
