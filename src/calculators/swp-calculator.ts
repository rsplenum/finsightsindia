import type { Spec, Values } from '../kit/types';
import { withdraw } from '../../engine/everyday';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

/** Ready first withdrawals for an amount: 3.6% to 12% of it a year, each as a round monthly figure the box allows. */
const WITHDRAWALS = (corpus: number) => {
  const round = (x: number) => { const unit = Math.pow(10, Math.max(2, Math.floor(Math.log10(x)) - 1)); return Math.min(50000000, Math.max(500, Math.round(x / unit) * unit)); };
  return [...new Set([3.6, 4.8, 6, 7.2, 9.6, 12].map((share) => round((corpus * share) / 1200)))];
};
const rising = (v: Values) => (v.rise ? `withdrawals rising ${pct(v.rise)} a year` : 'the same withdrawal every month');

const spec: Spec = {
  slug: 'swp-calculator',
  group: 'invest',
  rank: 4,
  name: 'SWP',
  h1: 'SWP calculator',
  lede: 'How long a sum lasts when you draw a monthly income from it.',
  fields: [
    rupees('corpus', 'Amount invested', 10000000, 100000, 5000000000, 500000, [2500000, 5000000, 10000000, 20000000]),
    rupees('monthly', 'Withdrawn every month', 50000, 500, 50000000, 5000, [25000, 50000, 75000, 100000]),
    percent('rate', 'Expected return a year', 8, 0, 20, 0.5, [6, 7, 8, 10]),
    years('years', 'For how long', 25, 1, 50, [10, 15, 20, 25, 30]),
    percent('rise', 'Raise the withdrawal every year by', 6, 0, 15, 0.5, [0, 4, 6, 8], { hint: 'So the income keeps up with rising prices. Set 0 for the same rupees every month.' }),
  ],
  compute(v) {
    const w = withdraw(v.corpus!, v.monthly!, v.rate!, v.years!, v.rise!);
    const caseLine = `${rs(v.monthly!)} a month${v.rise ? `, rising ${pct(v.rise)} a year,` : ''} from ${short(v.corpus!)} at ${pct(v.rate!)} for ${yrs(v.years!)}`;
    const firstYear = w.rows[0]!;
    const rate = (v.monthly! * 12 * 100) / v.corpus!;
    const ranOut = w.lastsMonths !== undefined;
    return {
      caseLine,
      headline: ranOut ? { label: 'The money runs out after', brief: 'Runs out after', value: span(w.lastsMonths!) } : { label: `Left after ${yrs(v.years!)}`, value: short(w.left) },
      figures: [
        { label: 'Withdrawn in all', value: short(w.totalWithdrawn) },
        { label: 'Year 1 draw rate', value: `${pct(rate, 1)} of the amount` },
        { label: ranOut ? 'Final monthly draw' : `Monthly in year ${w.rows.length}`, value: rs(w.lastMonthly) },
      ],
      // The bar stays when the money runs out: it then shows how much of the time asked for the money covers.
      split: ranOut
        ? [{ label: 'The money lasts', value: w.lastsMonths!, shown: span(w.lastsMonths!) }, { label: `Short of ${yrs(v.years!)} by`, value: v.years! * 12 - w.lastsMonths!, shown: span(v.years! * 12 - w.lastsMonths!) }]
        : [{ label: 'Withdrawn', value: w.totalWithdrawn, shown: short(w.totalWithdrawn) }, { label: 'Still invested', value: w.left, shown: short(w.left) }],
      insight: ranOut
        ? `At this pace the money lasts ${span(w.lastsMonths!)}, not ${yrs(v.years!)}. Withdraw less, raise it more slowly, or start with more.`
        : firstYear.growth >= firstYear.withdrawn
          ? `In the first year the money earns ${short(firstYear.growth)} and you take out ${short(firstYear.withdrawn)}, so the balance grows. Watch the later years in the table: rising withdrawals overtake the growth.`
          : `From the first year you take out more (${short(firstYear.withdrawn)}) than the money earns (${short(firstYear.growth)}), so the balance falls every year.`,
      working: [
        { title: 'The first year', lines: [
          { label: 'Amount invested', value: rs(firstYear.open) },
          { op: '−', label: 'Withdrawn', note: `${rs(v.monthly!)} × 12`, value: rs(firstYear.withdrawn) },
          { op: '+', label: 'Growth on what stays', note: `${pct(v.rate! / 12, 4)} a month`, value: rs(firstYear.growth) },
          { op: '=', label: 'Left after year 1', value: rs(firstYear.close) },
        ] },
        { title: 'The whole plan', lines: [
          { label: 'Amount invested', value: rs(v.corpus!) },
          { op: '+', label: 'Growth over the years', value: rs(w.totalGrowth) },
          { op: '−', label: 'Withdrawn in all', value: rs(w.totalWithdrawn) },
          { op: '=', label: ranOut ? 'Left' : `Left after ${yrs(v.years!)}`, value: rs(w.left) },
        ] },
      ],
      years: {
        head: ['Year', 'Monthly withdrawal (₹)', 'Withdrawn in the year (₹)', 'Growth in the year (₹)', 'Left at year end (₹)'],
        partLabels: ['Left at year end'],
        ledger: { balance: 3, plus: [2], minus: [1], open: rs(w.rows[0]!.open).slice(1) },
        rows: w.rows.map((r) => ({ label: String(r.year), cells: [rs(r.monthly).slice(1), rs(r.withdrawn).slice(1), rs(r.growth).slice(1), rs(r.close).slice(1)], parts: [r.close] })),
        foot: ['All years', '', rs(w.totalWithdrawn).slice(1), rs(w.totalGrowth).slice(1), rs(w.left).slice(1)],
        mark: ranOut ? { row: w.rows.length - 1, note: `The money runs out in year ${w.rows.length}`, tone: 'bad' } : undefined,
      },
    };
  },
  title: (r) => `SWP Calculator: ${r.headline.label.toLowerCase()} ${r.headline.value}`,
  description: (r) => `${r.caseLine}: ${r.headline.label.toLowerCase()} ${r.headline.value}. Year-by-year balance, with the withdrawal rising with prices and the working shown.`,
  capsule: (r, v) => `A withdrawal plan pays you a monthly amount from an invested sum while the rest keeps growing. Taking ${rs(v.monthly!)} a month from ${short(v.corpus!)}, ${v.rise ? `raised ${pct(v.rise)} a year for prices` : 'the same amount every month'}, with the money earning ${pct(v.rate!)}: ${r.headline.label.toLowerCase()} ${r.headline.value}. In all, ${r.figures[0]!.value} is withdrawn.`,
  quick(v) {
    return {
      caption: `How long ${short(v.corpus!)} lasts at ${pct(v.rate!)}, ${rising(v)}`,
      head: ['First monthly withdrawal (₹)', 'First year, share of the amount', 'The money lasts', `Left after ${yrs(v.years!)} (₹)`],
      rows: WITHDRAWALS(v.corpus!).map((monthly) => {
        // Two runs of the same sum: one for as long as the money lasts, one for the years in the box, which the answer card shows.
        const long = withdraw(v.corpus!, monthly, v.rate!, 60, v.rise!), asked = withdraw(v.corpus!, monthly, v.rate!, v.years!, v.rise!);
        return { cells: [rs(monthly).slice(1), pct((monthly * 1200) / v.corpus!, 1), long.lastsMonths ? span(long.lastsMonths) : 'More than 60 years', rs(asked.left).slice(1)], set: { monthly } };
      }),
      note: 'Tap an amount to set the monthly withdrawal to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'The two rates that decide everything', body: [
      'Each year the money grows by its return and shrinks by what you take out. If the first year\'s withdrawals are a smaller share of the amount than the return, the balance rises at first. But if you raise the withdrawal every year to keep up with prices, it grows faster than the balance does, and at some point it overtakes. From there the balance falls faster each year.',
      'So the share you start with matters more than anything else. The table above shows how quickly the life of the money shortens as the first withdrawal rises.',
    ] },
    { h: 'What a steady return hides', body: [
      'This page uses one return for every year. Real markets do not: a bad run early, while you are withdrawing, does lasting damage, because units sold low are not there for the recovery. Two plans with the same average return can end decades apart. Treat the answer here as the calm-weather case and leave room below it.',
    ] },
  ],
  conventions: [
    'The month\'s amount is withdrawn on its first day; what stays earns one twelfth of the yearly return that month.',
    'The withdrawal rises once after every 12 withdrawals.',
    'If the money runs out, the last withdrawal is whatever was left.',
    'Each year\'s growth in the table is what makes its row add up to the rupee: the amount left, less the amount left a year before, plus what was withdrawn.',
    'Tax on gains and fund fees are not deducted.',
  ],
  related: ['sip-calculator', 'inflation-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]!.replace(/^(.*? a month)(?:, (rising [^ ]+) a year,)? from (.*)$/, (_, pay: string, rise: string | undefined, pot: string) => `${pot}, ${pay}${rise ? ` ${rise}` : ''}`)}: ${r.headline.label.startsWith('Left') ? `${r.headline.value} ${r.headline.label.toLowerCase()}` : `lasts ${r.headline.value}`}`,
};
export default spec;
