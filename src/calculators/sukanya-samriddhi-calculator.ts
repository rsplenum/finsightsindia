import type { Spec } from '../kit/types';
import type { DepositHabit } from '../../engine/schemes';
import { SSA, sukanya } from '../../engine/schemes/sukanya';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, number, percent, rupees } from '../kit/parts';
import { noAnswer, notified, oneRate, postOfficeSources } from '../kit/scheme';

const S = SSA, PAY = S.depositYears, TERM = S.termYears;
const HABITS: Record<number, DepositHabit> = { 1: 'aprilBy5', 2: 'monthlyBy5', 3: 'marchEnd' };
const HOW: Record<number, string> = { 1: 'paid by 5 April', 2: 'paid in twelve parts by the 5th of each month', 3: 'paid in March' };

const spec: Spec = {
  slug: 'sukanya-samriddhi-calculator',
  group: 'save',
  rank: 6,
  name: 'Sukanya Samriddhi',
  h1: 'Sukanya Samriddhi Yojana calculator',
  lede: 'What a Sukanya Samriddhi account pays a daughter when it matures.',
  fields: [
    rupees('yearly', 'Deposit each year', 100000, S.minYear, 10000000, 500, [12000, 60000, 100000, 150000], { slide: [5000, S.maxYear] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
    number('age', 'Her age when the account opens', 1, 0, S.maxAgeAtOpening - 1, 1, 'years', [0, 1, 3, 5, 9]),
    choice('when', 'When the deposit goes in', 1, [{ value: 1, label: 'By 5 April, once a year' }, { value: 2, label: 'By the 5th, every month' }, { value: 3, label: 'In March, once a year' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.yearly!)} a year at ${pct(v.rate!)}, opened at age ${v.age}`;
    if (v.yearly! > S.maxYear) return noAnswer(caseLine, `A Sukanya Samriddhi account takes at most ${rs(S.maxYear)} in a year. Type ${rs(S.maxYear)} or less.`);
    const p = sukanya(v.yearly!, v.rate!, HABITS[v.when!] ?? HABITS[1]);
    const atStop = p.years[PAY - 1]!.value, at18 = p.years[18 - v.age! - 1]!.value;
    const endAge = v.age! + TERM;
    return {
      caseLine,
      headline: { label: `She gets at ${endAge}, after ${yrs(TERM)}`, brief: `She gets at ${endAge}`, value: short(p.maturity) },
      figures: [
        { label: `Put in over ${yrs(PAY)}`, value: short(p.deposited) },
        { label: 'Interest', value: short(p.interest), tone: 'good' },
        { label: 'Balance at age 18', value: short(at18) },
      ],
      split: [{ label: 'You put in', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: `Deposits stop when she is ${v.age! + PAY}. The ${short(atStop)} in the account then grows with nothing added for ${yrs(TERM - PAY)} more, which adds ${short(p.maturity - atStop)}.`,
      working: [
        { title: `The ${yrs(PAY)} of deposits`, lines: [
          { label: 'Deposit each year', value: rs(v.yearly!) },
          { op: '×', label: 'Years of deposits', value: String(PAY) },
          { op: '=', label: 'You put in', value: rs(p.deposited) },
          { op: '+', label: `Interest in those ${yrs(PAY)}`, note: `${pct(v.rate!)} a year, added each 31 March`, value: rs(atStop - p.deposited) },
          { op: '=', label: `Balance when deposits stop, at age ${v.age! + PAY}`, value: rs(atStop) },
        ] },
        { title: `The last ${yrs(TERM - PAY)}, with nothing added`, lines: [
          { label: `Balance at age ${v.age! + PAY}`, value: rs(atStop) },
          { op: '+', label: `Interest over ${yrs(TERM - PAY)}`, note: `${pct(v.rate!)} a year on the whole balance`, value: rs(p.maturity - atStop) },
          { op: '=', label: `She gets at ${endAge}`, value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'You put in', 'Interest'),
    };
  },
  title: (r) => `Sukanya Samriddhi Calculator: ${r.caseLine.split(' at ')[0]}, ${r.headline.value}`,
  description: (r) => `Sukanya Samriddhi at ${r.caseLine}: ${r.headline.value} after 21 years, from ${r.figures[0]!.value} of deposits. Year-by-year balance shown.`,
  capsule: (r, v) => `A Sukanya Samriddhi account is opened for a girl under ${S.maxAgeAtOpening}. Deposits go in for ${yrs(PAY)} and the account pays out ${yrs(TERM)} after opening. ${short(v.yearly!)} a year at ${pct(v.rate!)}, opened at age ${v.age}, pays ${r.headline.value} when she is ${v.age! + TERM}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest.`,
  quick(v) {
    return {
      caption: `Sukanya Samriddhi maturity by yearly deposit, at ${pct(v.rate!)}`,
      head: ['Deposit a year', `You put in over ${yrs(PAY)} (₹)`, 'Interest (₹)', `She gets at ${v.age! + TERM}, after ${yrs(TERM)} (₹)`],
      rows: [...new Set([3000, 12000, 24000, 60000, 100000, S.maxYear])].filter((yearly) => yearly <= S.maxYear).map((yearly) => {
        const p = sukanya(yearly, v.rate!, HABITS[v.when!] ?? HABITS[1]);
        return { cells: [rs(yearly), rs(p.deposited).slice(1), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { yearly } };
      }),
      note: `Each year's deposit is ${HOW[v.when!] ?? HOW[1]}. Tap a row to set the yearly deposit to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Fifteen years of paying, twenty-one years of growing', body: [
      `Money goes into the account for the first ${yrs(PAY)} only. The account then stays open for ${yrs(TERM - PAY)} more, earning interest on everything in it, and pays the whole balance ${yrs(TERM)} after the day it was opened. So an account opened at age ${1} stops taking deposits at ${1 + PAY} and pays out at ${1 + TERM}. The date depends on when the account was opened, not on her birthday. The end of the ${yrs(TERM)} is the maturity of the account.`,
      `A year's deposit can be as little as ${rs(S.minYear)} and at most ${rs(S.maxYear)}, in any number of parts. A year with less than ${rs(S.minYear)} puts the account in default; it can be set right later by paying the missed minimum and a small penalty for each such year.`,
    ] },
    { h: 'Can money be taken out for her education?', body: [
      'Once she turns 18, or passes the tenth standard if that comes first, up to half of the balance at the end of the previous financial year can be taken out for her education. It can be taken at once or in yearly parts over at most five years, and only up to the fees shown by the school or college. The figure "Balance when she turns 18" above is the amount that half is measured on, give or take a year.',
      'The account can also be closed before the 21 years for her marriage, once she is 18. Money taken out early stops earning, so the amount paid at the end falls by more than what was taken.',
    ] },
    { h: 'Deposit dates and the rate', body: [
      'A month\'s interest counts only the lowest balance between the 5th and the end of the month, as in a Public Provident Fund account. A deposit by 5 April earns for the whole year; one made in March earns nothing that year. The option under More options shows the difference. The <a href="/ppf-calculator/">PPF calculator</a> explains the rule in full.',
      `The rate is set by the Government and can change every quarter, and a changed rate applies to the whole balance from then on. Over ${yrs(TERM)} it will not stay still: lower the rate in the box to see a cautious case.`,
    ] },
  ],
  conventions: [
    'The account opens on 1 April and each year of the sum is a financial year, April to March.',
    `Deposits are made for ${yrs(PAY)}; the account matures ${yrs(TERM)} after opening.`,
    'A month\'s interest is one twelfth of the yearly rate on the lowest balance from the 5th to the month\'s end. Interest is added once a year, on 31 March, rounded to the nearest rupee.',
    'A deposit "in March" is taken as made after 5 March, so it earns from April. Monthly deposits are twelve equal parts.',
    oneRate('Sukanya Samriddhi'),
    'No withdrawal for education and no early closure are worked in.',
  ],
  sources: postOfficeSources(S, 'India Post: Sukanya Samriddhi Account Scheme, 2019 (deposits in paragraph 4, interest in paragraph 5, withdrawal in paragraph 8, maturity in paragraph 9)'),
  related: ['ppf-calculator', 'nsc-calculator', 'sip-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value}`,
};
export default spec;
