import type { Spec, Values } from '../kit/types';
import { withdraw } from '../../engine/everyday';
import { pct, rs, short, span, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

/** Ready first withdrawals for an amount: 3.6% to 12% of it a year, each as a round monthly figure the box allows. */
const WITHDRAWALS = (corpus: number) => {
  const round = (x: number) => { const unit = Math.pow(10, Math.max(2, Math.floor(Math.log10(x)) - 1)); return Math.min(50000000, Math.max(500, Math.round(x / unit) * unit)); };
  return [...new Set([3.6, 4.8, 6, 7.2, 9.6, 12].map((share) => round((corpus * share) / 1200)))];
};
const rising = (v: Values) => (v.rise ? `withdrawals rising ${pct(v.rise)} a year` : 'fixed withdrawals');

const spec: Spec = {
  slug: 'swp-calculator',
  group: 'invest',
  rank: 4,
  name: 'SWP',
  h1: 'SWP calculator',
  lede: 'How long your corpus lasts with monthly withdrawals.',
  fields: [
    rupees('corpus', 'Total investment', 10000000, 100000, 5000000000, 500000, [5000000, 10000000, 20000000], { half: true }),
    rupees('monthly', 'Monthly withdrawal', 50000, 500, 50000000, 5000, [25000, 50000, 100000], { half: true }),
    percent('rate', 'Expected return a year', 8, 0, 20, 0.5, [6, 7, 8, 10], { half: true }),
    years('years', 'Withdrawal period', 25, 1, 50, [15, 20, 25, 30], { half: true }),
    percent('rise', 'Yearly increase in withdrawal', 6, 0, 15, 0.5, [0, 4, 6, 8], { hint: 'Helps your income keep up with inflation. Set 0 for a fixed withdrawal.' }),
  ],
  compute(v) {
    const w = withdraw(v.corpus!, v.monthly!, v.rate!, v.years!, v.rise!);
    const caseLine = `${rs(v.monthly!)} a month${v.rise ? `, rising ${pct(v.rise)} a year,` : ''} from ${short(v.corpus!)} at ${pct(v.rate!)} for ${yrs(v.years!)}`;
    const firstYear = w.rows[0]!;
    const rate = (v.monthly! * 12 * 100) / v.corpus!;
    const ranOut = w.lastsMonths !== undefined;
    return {
      caseLine,
      headline: ranOut ? { label: 'Corpus lasts', brief: 'Corpus lasts', value: span(w.lastsMonths!) } : { label: `Balance after ${yrs(v.years!)}`, value: short(w.left) },
      figures: [
        { label: 'Total withdrawn', value: short(w.totalWithdrawn) },
        { label: 'Year 1 withdrawal', value: pct(rate, 1) },
        { label: ranOut ? 'Final withdrawal' : `Monthly in year ${w.rows.length}`, value: rs(w.lastMonthly) },
      ],
      // The bar stays when the money runs out: it then shows how much of the time asked for the money covers.
      split: ranOut
        ? [{ label: 'Corpus lasts', value: w.lastsMonths!, shown: span(w.lastsMonths!) }, { label: `Short of ${yrs(v.years!)} by`, value: v.years! * 12 - w.lastsMonths!, shown: span(v.years! * 12 - w.lastsMonths!) }]
        : [{ label: 'Withdrawn', value: w.totalWithdrawn, shown: short(w.totalWithdrawn) }, { label: 'Balance', value: w.left, shown: short(w.left) }],
      insight: ranOut
        ? `The corpus runs out before ${yrs(v.years!)}. Reduce the withdrawal or its yearly increase, or start with a larger corpus.`
        : firstYear.growth >= firstYear.withdrawn
          ? `In year 1 the corpus earns ${short(firstYear.growth)} against ${short(firstYear.withdrawn)} withdrawn, so the balance grows.${v.rise ? ' Rising withdrawals can overtake growth later.' : ''}`
          : `Withdrawals of ${short(firstYear.withdrawn)} exceed growth of ${short(firstYear.growth)} in year 1, so the balance falls every year.`,
      working: [
        { title: 'Year 1', lines: [
          { label: 'Amount invested', value: rs(firstYear.open) },
          { op: '−', label: 'Withdrawn', note: `${rs(v.monthly!)} × 12`, value: rs(firstYear.withdrawn) },
          { op: '+', label: 'Growth on the balance', note: `${pct(v.rate! / 12, 4)} a month`, value: rs(firstYear.growth) },
          { op: '=', label: 'Balance after year 1', value: rs(firstYear.close) },
        ] },
        { title: 'Full period', lines: [
          { label: 'Amount invested', value: rs(v.corpus!) },
          { op: '+', label: 'Total growth', value: rs(w.totalGrowth) },
          { op: '−', label: 'Total withdrawn', value: rs(w.totalWithdrawn) },
          { op: '=', label: ranOut ? 'Balance' : `Balance after ${yrs(v.years!)}`, value: rs(w.left) },
        ] },
      ],
      years: {
        head: ['Year', 'Monthly withdrawal (₹)', 'Yearly total (₹)', 'Growth (₹)', 'Balance (₹)'],
        partLabels: ['Closing balance'],
        ledger: { balance: 3, plus: [2], minus: [1], open: rs(w.rows[0]!.open).slice(1) },
        rows: w.rows.map((r) => ({ label: String(r.year), cells: [rs(r.monthly).slice(1), rs(r.withdrawn).slice(1), rs(r.growth).slice(1), rs(r.close).slice(1)], parts: [r.close] })),
        foot: ['All years', '', rs(w.totalWithdrawn).slice(1), rs(w.totalGrowth).slice(1), rs(w.left).slice(1)],
        mark: ranOut ? { row: w.rows.length - 1, note: `Corpus runs out in year ${w.rows.length}`, tone: 'bad' } : undefined,
      },
    };
  },
  title: (r) => `SWP Calculator: ${r.headline.label.toLowerCase()} ${r.headline.value}`,
  description: (r) => `${r.caseLine}: ${r.headline.label.toLowerCase()} ${r.headline.value}. Total withdrawn ${r.figures[0]!.value}. Year-by-year balance.`,
  capsule: (r, v) => `A systematic withdrawal plan (SWP) pays you a monthly amount from your investment while the balance stays invested. Withdrawing ${rs(v.monthly!)} a month from ${short(v.corpus!)}, ${v.rise ? `increased by ${pct(v.rise)} a year` : 'with no yearly increase'}, at a ${pct(v.rate!)} return, ${r.headline.label === 'Corpus lasts' ? `the corpus lasts ${r.headline.value}` : `the balance is ${r.headline.value} after ${yrs(v.years!)}`}. Total withdrawals are ${r.figures[0]!.value}.`,
  quick(v) {
    return {
      caption: `How long ${short(v.corpus!)} lasts at ${pct(v.rate!)}, ${rising(v)}`,
      head: ['Monthly withdrawal', 'Withdrawal rate, year 1', 'Corpus lasts', `Balance after ${yrs(v.years!)} (₹)`],
      rows: WITHDRAWALS(v.corpus!).map((monthly) => {
        // Two runs of the same sum: one for as long as the money lasts, one for the years in the box, which the answer card shows.
        const long = withdraw(v.corpus!, monthly, v.rate!, 60, v.rise!), asked = withdraw(v.corpus!, monthly, v.rate!, v.years!, v.rise!);
        return { cells: [rs(monthly), pct((monthly * 1200) / v.corpus!, 1), long.lastsMonths ? span(long.lastsMonths) : 'More than 60 years', rs(asked.left).slice(1)], set: { monthly } };
      }),
      note: 'Tap an amount to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'The withdrawal is made on the first day of the month. The balance earns one twelfth of the yearly return that month.',
    'The withdrawal increases once after every 12 months.',
    'The return is an assumption and stays the same every year. A market fall in the early years would shorten the period.',
    'Tax on gains, exit load and expense ratio are not deducted.',
  ],
  related: ['sip-calculator', 'inflation-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]!.replace(/^(.*? a month)(?:, (rising [^ ]+) a year,)? from (.*)$/, (_, pay: string, rise: string | undefined, pot: string) => `${pot}, ${pay}${rise ? ` ${rise}` : ''}`)}: ${r.headline.label.startsWith('Balance') ? `${r.headline.value} left` : `lasts ${r.headline.value}`}`,
};
export default spec;
