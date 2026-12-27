import type { Spec, Values } from '../kit/types';
import { retirement } from '../../engine/planning';
import { sipFactor } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const plan = (v: Values) => retirement({ spendNow: v.spend!, yearsTo: v.yearsTo!, yearsIn: v.yearsIn!, inflationPct: v.inflation!, beforePct: v.before!, afterPct: v.after!, saved: v.saved! });
const D: Values = { spend: 50000, yearsTo: 25, yearsIn: 25, inflation: 6, before: 12, after: 8, saved: 0 };

const spec: Spec = {
  slug: 'retirement-calculator',
  group: 'invest',
  rank: 6,
  name: 'Retirement',
  h1: 'Retirement planning calculator, India',
  lede: 'Retirement corpus and the SIP to build it.',
  fields: [
    rupees('spend', 'Monthly expenses today', D.spend!, 5000, 10000000, 5000, [30000, 50000, 75000, 100000]),
    years('yearsTo', 'Years to retirement', D.yearsTo!, 1, 45, [15, 20, 25, 30], { half: true }),
    years('yearsIn', 'Years in retirement', D.yearsIn!, 1, 45, [15, 20, 25, 30], { half: true }),
    percent('inflation', 'Inflation a year', D.inflation!, 0, 15, 0.5, undefined, { more: true }),
    percent('before', 'Return before retirement', D.before!, 0, 20, 0.5, undefined, { more: true }),
    percent('after', 'Return after retirement', D.after!, 0, 15, 0.5, undefined, { more: true, hint: 'Usually lower, as retirees keep more money in debt and deposits.' }),
    rupees('saved', 'Already saved for retirement', D.saved!, 0, 10000000000, 100000, undefined, { more: true }),
  ],
  compute(v) {
    const r = plan(v);
    const lower = v.after! >= 1 ? plan({ ...v, after: v.after! - 1 }) : undefined;
    const months = v.yearsTo! * 12;
    return {
      caseLine: `${short(v.spend!)} a month today, retiring in ${yrs(v.yearsTo!)}, for ${yrs(v.yearsIn!)}`,
      headline: { label: 'Monthly SIP needed', brief: 'Monthly SIP', value: rs(r.monthly) },
      figures: [
        { label: 'Corpus needed', value: short(r.corpus) },
        { label: 'Monthly expenses then', value: short(r.spendThen) },
        { label: 'Total invested', value: short(r.invested) },
      ],
      split: r.reached > r.invested ? [{ label: 'Total invested', value: r.invested, shown: short(r.invested) }, { label: 'Growth before retirement', value: r.reached - r.invested, shown: short(r.reached - r.invested) }] : undefined,
      insight: r.alreadyThere
        ? `Your existing savings grow to ${short(r.fromSaved)} by retirement, enough for the ${short(r.corpus)} needed. No SIP is needed.`
        : lower
          ? `If the corpus earns ${pct(v.after! - 1)} instead of ${pct(v.after!)} after retirement, you need ${short(lower.corpus)} and a SIP of ${rs(lower.monthly)}.`
          : `With no return after retirement, the corpus must equal all future expenses: ${short(r.corpus)}.`,
      working: [
        { title: 'Expenses at retirement', lines: [
          { label: 'Monthly expenses today', value: rs(v.spend!) },
          { op: '×', label: 'Inflation factor', note: `${pct(v.inflation!)} a year for ${yrs(v.yearsTo!)}`, value: times(r.spendThen / v.spend!) },
          { op: '=', label: 'Monthly expenses at retirement', value: rs(r.spendThen) },
        ] },
        { title: 'Corpus needed', lines: [
          { label: `Expenses over ${yrs(v.yearsIn!)}`, note: `${v.yearsIn! * 12} months, rising ${pct(v.inflation!)} each year`, value: rs(r.need.spent) },
          { op: '−', label: 'Returns earned during retirement', note: `${pct(v.after!)} a year on the balance`, value: rs(r.need.earned) },
          ...(r.need.left > 0 ? [{ op: '+' as const, label: 'Left after the last month', note: 'rounding to the rupee', value: rs(r.need.left) }] : []),
          { op: '=', label: 'Corpus needed at retirement', value: rs(r.corpus) },
        ] },
        r.alreadyThere
          ? { title: 'Existing savings', lines: [
            { label: 'Existing savings grow to', note: `${short(v.saved!)} at ${pct(v.before!)} a year`, value: rs(r.fromSaved) },
            { op: '−', label: 'Corpus needed at retirement', value: rs(r.corpus) },
            { op: '=', label: 'Surplus over the corpus needed', value: rs(r.fromSaved - r.corpus) },
            { label: 'Monthly SIP needed', value: rs(r.monthly) },
          ] }
          : { title: 'Monthly SIP needed', lines: [
            { label: 'Corpus needed at retirement', value: rs(r.corpus) },
            ...(v.saved! > 0 ? [{ op: '−' as const, label: 'Existing savings grow to', note: `${short(v.saved!)} at ${pct(v.before!)} a year`, value: rs(r.fromSaved) }, { op: '=' as const, label: 'Amount the SIP must build', value: rs(r.corpus - r.fromSaved) }] : []),
            { op: '÷', label: `Value of ₹1 a month`, note: `${months} instalments at ${pct(v.before!)} a year`, value: sipFactor(v.before!, months).toFixed(2) },
            { op: '=', label: 'Monthly SIP needed', note: 'rounded up to the next rupee', value: rs(r.monthly) },
          ] },
      ],
      years: {
        head: ['Year', 'Invested (₹)', 'Withdrawn (₹)', 'Growth (₹)', 'Closing balance (₹)'],
        partLabels: ['Closing balance'],
        ledger: { balance: 3, plus: [0, 2], minus: [1], open: '0' },
        rows: r.years.map((y) => ({ label: String(y.year), cells: [rs(y.paidIn).slice(1), rs(y.takenOut).slice(1), rs(y.growth).slice(1), rs(y.value).slice(1)], parts: [y.value] })),
      },
    };
  },
  title: () => 'Retirement Planning Calculator India: Corpus & Monthly SIP',
  description: (r) => `For expenses of ${r.caseLine.split(', ')[0]}, ${r.caseLine.split(', ')[1]}, you need ${r.figures[0]!.value} and a SIP of ${r.headline.value} a month, after inflation.`,
  // The answer card names the SIP "needed" only when today's savings already cover the need, and the SIP is nothing.
  capsule: (r, v) => `To maintain expenses of ${short(v.spend!)} a month in today's money, a household retiring in ${yrs(v.yearsTo!)} will need ${r.figures[1]!.value} a month, ${v.inflation ? `at ${pct(v.inflation)} inflation` : 'with no inflation'}. Funding ${yrs(v.yearsIn!)} of retirement, with the corpus earning ${v.after ? pct(v.after) : 'nothing'}, needs ${r.figures[0]!.value}. ` + (plan(v).alreadyThere
    ? `The ${short(v.saved!)} already saved ${v.before ? `grows at ${pct(v.before)} and covers it` : 'covers it'}, so no SIP is needed.`
    : `A SIP of ${r.headline.value} a month${v.before ? ` at ${pct(v.before)}` : ' at a 0% return'}${v.saved ? `, along with the ${short(v.saved)} already saved,` : ''} builds it.`),
  quick(v) {
    return {
      caption: `Retirement corpus by monthly expenses (${yrs(v.yearsTo!)} to retirement, ${yrs(v.yearsIn!)} after it)`,
      head: ['Monthly expenses today', 'Expenses at retirement (₹)', 'Corpus needed (₹)', 'Monthly SIP (₹)'],
      rows: [30000, 50000, 75000, 100000, 150000, 200000].map((spend) => {
        const r = plan({ ...v, spend });
        return { cells: [short(spend), rs(r.spendThen).slice(1), rs(r.corpus).slice(1), rs(r.monthly).slice(1)], set: { spend } };
      }),
      note: 'Tap an amount to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Expenses rise with inflation once a year, before and after retirement.',
    'After retirement, each month\'s expenses are withdrawn on the first day. The balance earns one twelfth of the yearly return that month.',
    'The SIP is invested on the first day of the month and rounded up to the next rupee. Existing savings compound yearly.',
    'Inflation of 6% and returns of 12% before and 8% after retirement are example assumptions, not forecasts.',
    'Tax, fund costs, pension and other income are not included.',
  ],
  related: ['sip-goal-calculator', 'swp-calculator', 'inflation-calculator', 'step-up-sip-calculator'],
  card: (r) => `Expenses of ${r.caseLine.split(', ')[0]}: SIP of ${r.headline.value} a month`,
};
export default spec;
