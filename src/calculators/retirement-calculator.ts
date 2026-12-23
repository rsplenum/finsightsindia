import type { Spec, Values } from '../kit/types';
import { retirement } from '../../engine/planning';
import { sipFactor } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const plan = (v: Values) => retirement({ spendNow: v.spend!, yearsTo: v.yearsTo!, yearsIn: v.yearsIn!, inflationPct: v.inflation!, beforePct: v.before!, afterPct: v.after!, saved: v.saved! });
const D: Values = { spend: 50000, yearsTo: 25, yearsIn: 25, inflation: 6, before: 12, after: 8, saved: 0 };
const EG = plan(D), EG_LONGER = plan({ ...D, yearsIn: 30 });

const spec: Spec = {
  slug: 'retirement-calculator',
  group: 'invest',
  rank: 6,
  name: 'Retirement',
  h1: 'Retirement calculator',
  lede: 'The monthly SIP that pays for retirement, and the money it has to reach by the day work stops.',
  fields: [
    rupees('spend', 'Monthly spending today', D.spend!, 5000, 10000000, 5000, [30000, 50000, 75000, 100000]),
    years('yearsTo', 'Years until you retire', D.yearsTo!, 1, 45, [10, 15, 20, 25, 30]),
    years('yearsIn', 'Years in retirement', D.yearsIn!, 1, 45, [15, 20, 25, 30]),
    percent('inflation', 'Prices rising each year', D.inflation!, 0, 15, 0.5, undefined, { more: true }),
    percent('before', 'Return a year until you retire', D.before!, 0, 20, 0.5, undefined, { more: true }),
    percent('after', 'Return a year after you retire', D.after!, 0, 15, 0.5, undefined, { more: true, hint: 'Usually lower than before: money needed soon is kept in safer places.' }),
    rupees('saved', 'Already saved for retirement', D.saved!, 0, 10000000000, 100000, undefined, { more: true }),
  ],
  compute(v) {
    const r = plan(v);
    const lower = v.after! >= 1 ? plan({ ...v, after: v.after! - 1 }) : undefined;
    const months = v.yearsTo! * 12;
    return {
      caseLine: `${short(v.spend!)} a month today, retiring in ${yrs(v.yearsTo!)}, for ${yrs(v.yearsIn!)}`,
      headline: { label: r.alreadyThere ? 'Monthly SIP needed' : 'Monthly SIP from now', brief: 'Monthly SIP', value: rs(r.monthly) },
      figures: [
        { label: 'You need at retirement', value: short(r.corpus) },
        { label: 'Monthly spending when you retire', value: short(r.spendThen) },
        { label: 'You put in', value: short(r.invested) },
      ],
      split: r.reached > r.invested ? [{ label: 'You put in', value: r.invested, shown: short(r.invested) }, { label: 'Growth before retiring', value: r.reached - r.invested, shown: short(r.reached - r.invested) }] : undefined,
      insight: r.alreadyThere
        ? `What is already saved grows to ${short(r.fromSaved)} by retirement, which covers the ${short(r.corpus)} needed. On these figures no further SIP is needed.`
        : lower
          ? `If the money earns ${pct(v.after! - 1)} instead of ${pct(v.after!)} after you retire, the need rises to ${short(lower.corpus)} and the SIP to ${rs(lower.monthly)}. The return in retirement counts as much as the return before it.`
          : `With no return after retiring, the need is simply every month of spending added up: ${short(r.corpus)}.`,
      working: [
        { title: 'Spending when you retire', lines: [
          { label: 'Monthly spending today', value: rs(v.spend!) },
          { op: '×', label: 'Prices by then', note: `rising ${pct(v.inflation!)} a year for ${yrs(v.yearsTo!)}`, value: times(r.spendThen / v.spend!) },
          { op: '=', label: 'Monthly spending when you retire', value: rs(r.spendThen) },
        ] },
        { title: 'What retirement needs', lines: [
          { label: `Spending over ${yrs(v.yearsIn!)} of retirement`, note: `${v.yearsIn! * 12} months, rising ${pct(v.inflation!)} each year`, value: rs(r.need.spent) },
          { op: '−', label: 'Paid for by what the money earns while it lasts', note: `${pct(v.after!)} a year on what is not yet spent`, value: rs(r.need.earned) },
          ...(r.need.left > 0 ? [{ op: '+' as const, label: 'Left after the last month', note: 'the need is a whole number of rupees', value: rs(r.need.left) }] : []),
          { op: '=', label: 'You need at retirement', value: rs(r.corpus) },
        ] },
        r.alreadyThere
          ? { title: 'No SIP is needed', lines: [
            { label: 'What your savings grow to', note: `${short(v.saved!)} at ${pct(v.before!)} a year`, value: rs(r.fromSaved) },
            { op: '−', label: 'You need at retirement', value: rs(r.corpus) },
            { op: '=', label: 'The savings cover the need, and leave over', value: rs(r.fromSaved - r.corpus) },
            { label: 'Monthly SIP needed', value: rs(r.monthly) },
          ] }
          : { title: 'The SIP that reaches it', lines: [
            { label: 'You need at retirement', value: rs(r.corpus) },
            ...(v.saved! > 0 ? [{ op: '−' as const, label: 'What your savings grow to', note: `${short(v.saved!)} at ${pct(v.before!)} a year`, value: rs(r.fromSaved) }, { op: '=' as const, label: 'Left for the SIP to make', value: rs(r.corpus - r.fromSaved) }] : []),
            { op: '÷', label: `What ₹1 a month becomes in ${yrs(v.yearsTo!)}`, note: `${months} instalments at ${pct(v.before!)} a year`, value: sipFactor(v.before!, months).toFixed(2) },
            { op: '=', label: 'Monthly SIP from now', note: 'rounded up to the next rupee', value: rs(r.monthly) },
          ] },
      ],
      years: {
        head: ['Year', 'Paid in (₹)', 'Taken out (₹)', 'Growth (₹)', 'Value at year end (₹)'],
        partLabels: ['Value at year end'],
        ledger: { balance: 3, plus: [0, 2], minus: [1], open: '0' },
        rows: r.years.map((y) => ({ label: String(y.year), cells: [rs(y.paidIn).slice(1), rs(y.takenOut).slice(1), rs(y.growth).slice(1), rs(y.value).slice(1)], parts: [y.value] })),
      },
    };
  },
  title: (r) => `Retirement Calculator: ${r.figures[0]!.value} needed, SIP ${r.headline.value}`,
  description: (r) => `Spending ${r.caseLine.split(', ')[0]} and ${r.caseLine.split(', ')[1]} needs ${r.figures[0]!.value}, reached by a SIP of ${r.headline.value} a month. Change the years, inflation and returns.`,
  // The answer card names the SIP "needed" only when today's savings already cover the need, and the SIP is nothing.
  capsule: (r, v) => `To keep spending what ${short(v.spend!)} buys today, a household retiring in ${yrs(v.yearsTo!)} will need ${r.figures[1]!.value} a month by then, ${v.inflation ? `if prices rise ${pct(v.inflation)} a year` : 'if prices do not rise'}. Paying that for ${yrs(v.yearsIn!)}, with the money earning ${v.after ? pct(v.after) : 'nothing'}, takes ${r.figures[0]!.value} on the day of retiring. ` + (r.headline.label === 'Monthly SIP needed'
    ? `The ${short(v.saved!)} already saved ${v.before ? `grows at ${pct(v.before)} to cover that` : 'covers that'} on its own, so no SIP is needed.`
    : `A SIP of ${r.headline.value} a month${v.before ? ` at ${pct(v.before)}` : ' that earns nothing'}${v.saved ? `, on top of the ${short(v.saved)} already saved,` : ''} reaches it.`),
  quick(v) {
    return {
      caption: `What retirement needs, by monthly spending today (retiring in ${yrs(v.yearsTo!)}, for ${yrs(v.yearsIn!)})`,
      head: ['Monthly spending today', 'Monthly spending at retirement (₹)', 'Needed at retirement (₹)', 'Monthly SIP from now (₹)'],
      rows: [30000, 50000, 75000, 100000, 150000, 200000].map((spend) => {
        const r = plan({ ...v, spend });
        return { cells: [short(spend), rs(r.spendThen).slice(1), rs(r.corpus).slice(1), rs(r.monthly).slice(1)], set: { spend } };
      }),
      note: 'Tap an amount to set the monthly spending to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'Three sums, one after the other', body: [
      `First, prices: what ${short(D.spend!)} buys today will cost ${short(EG.spendThen)} a month by the time work stops, and goes on rising after. Second, the pot: enough money on the last working day to pay that rising bill every month for all the years of retirement, while whatever is not yet spent goes on earning. Third, the saving: the monthly amount that grows into that pot.`,
      'Each step uses the answer of the one before, and the working above shows all three. The pot is what planners call the retirement corpus.',
    ] },
    { h: 'Why the years after retiring matter so much', body: [
      `A retired household spends its money and invests it at the same time. In the early years most of the pot is still invested, and what it earns pays for a large part of the later years: in the worked case, ${short(EG.need.earned)} of the ${short(EG.need.spent)} spent comes from earnings, not from the pot itself. A lower return there has to be made up with a bigger pot on day one.`,
      `So does a longer life. Planning for 30 years of retirement instead of 25 raises the need from ${short(EG.corpus)} to ${short(EG_LONGER.corpus)}.`,
    ] },
    { h: 'What the sum leaves out', body: [
      'No return is steady. A fall in markets in the first years of retirement does more harm than the same fall later, because the withdrawals then come out of a smaller pot that has less left to recover with. Tax on gains and withdrawals, a pension, rent from a property, provident fund money and large one-off costs such as medical care are not in the sum. Money already set aside goes under More options.',
      'The result is the size of the task on these assumptions, and a lower return or a longer retirement makes it larger. The spending years on their own are on the <a href="/swp-calculator/">SWP calculator</a>, the saving years on the <a href="/sip-goal-calculator/">SIP goal calculator</a>, and a SIP that rises with pay on the <a href="/step-up-sip-calculator/">step-up SIP calculator</a>.',
    ] },
  ],
  conventions: [
    'Spending rises with prices once a year, before and after retiring. The first retirement year\'s monthly spending is today\'s spending grown for the years until then.',
    'In retirement each month\'s spending is taken out on the first day of the month. What is left earns one twelfth of the yearly return that month.',
    'The need is the smallest whole number of rupees that pays every month of retirement, so a rupee or two can be left after the last month.',
    'The SIP is paid on the first day of each month and earns one twelfth of the yearly return a month. Money already saved grows once a year, and counts as paid in during year 1 in the table. The SIP is rounded up to the next rupee, so the table ends with a little left over.',
    'Inflation and both returns are your own assumptions, the same every year: 6%, 12% and 8% are a worked example, not a forecast.',
    'Tax, fund fees and any pension or other income are not included.',
  ],
  related: ['sip-goal-calculator', 'swp-calculator', 'inflation-calculator', 'step-up-sip-calculator'],
  card: (r) => `${r.caseLine.split(', ')[0]}: ${r.figures[0]!.value} needed, SIP ${r.headline.value}`,
};
export default spec;
