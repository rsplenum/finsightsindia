import type { Spec } from '../kit/types';
import type { DepositHabit } from '../../engine/schemes';
import { SSA, sukanya } from '../../engine/schemes/sukanya';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, number, percent, rupees } from '../kit/parts';
import { noAnswer, notified, oneRate, postOfficeSources } from '../kit/scheme';

const S = SSA, PAY = S.depositYears, TERM = S.termYears;
const HABITS: Record<number, DepositHabit> = { 1: 'aprilBy5', 2: 'monthlyBy5', 3: 'marchEnd' };
const HOW: Record<number, string> = { 1: 'paid by 5 April', 2: 'paid monthly by the 5th', 3: 'paid in March' };

const spec: Spec = {
  slug: 'sukanya-samriddhi-calculator',
  group: 'save',
  rank: 6,
  name: 'Sukanya Samriddhi',
  h1: 'Sukanya Samriddhi Yojana calculator',
  lede: 'Maturity value of a Sukanya Samriddhi account for your daughter.',
  fields: [
    rupees('yearly', 'Yearly deposit', 100000, S.minYear, 10000000, 500, [12000, 60000, 150000], { slide: [5000, S.maxYear] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { half: true, hint: notified(S.ratePct) }),
    number('age', 'Daughter\'s age at opening', 1, 0, S.maxAgeAtOpening - 1, 1, 'years', [0, 1, 5, 9], { half: true }),
    choice('when', 'Deposit timing', 1, [{ value: 1, label: 'Yearly, by 5 April' }, { value: 2, label: 'Monthly, by the 5th' }, { value: 3, label: 'Yearly, in March' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.yearly!)} a year at ${pct(v.rate!)}, opened at age ${v.age}`;
    if (v.yearly! > S.maxYear) return noAnswer(caseLine, `The Sukanya Samriddhi limit is ${rs(S.maxYear)} a year. Enter ${rs(S.maxYear)} or less.`);
    const p = sukanya(v.yearly!, v.rate!, HABITS[v.when!] ?? HABITS[1]);
    const atStop = p.years[PAY - 1]!.value, at18 = p.years[18 - v.age! - 1]!.value;
    const endAge = v.age! + TERM;
    return {
      caseLine,
      headline: { label: `Maturity value at age ${endAge}`, brief: 'Maturity value', value: short(p.maturity) },
      figures: [
        { label: 'Total deposits', value: short(p.deposited) },
        { label: 'Interest', value: short(p.interest), tone: 'good' },
        { label: 'Balance at age 18', value: short(at18) },
      ],
      split: [{ label: 'Total deposits', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: `Deposits end when she is ${v.age! + PAY}. The balance of ${short(atStop)} then earns ${short(p.maturity - atStop)} over the last ${yrs(TERM - PAY)}.`,
      working: [
        { title: `Deposit period, ${yrs(PAY)}`, lines: [
          { label: 'Deposit each year', value: rs(v.yearly!) },
          { op: '×', label: 'Years of deposits', value: String(PAY) },
          { op: '=', label: 'Total deposits', value: rs(p.deposited) },
          { op: '+', label: `Interest over ${yrs(PAY)}`, note: `${pct(v.rate!)} a year, credited on 31 March`, value: rs(atStop - p.deposited) },
          { op: '=', label: `Balance at age ${v.age! + PAY}`, value: rs(atStop) },
        ] },
        { title: `Last ${yrs(TERM - PAY)}, no deposits`, lines: [
          { label: `Balance at age ${v.age! + PAY}`, value: rs(atStop) },
          { op: '+', label: `Interest over ${yrs(TERM - PAY)}`, note: `${pct(v.rate!)} a year on the full balance`, value: rs(p.maturity - atStop) },
          { op: '=', label: `Maturity value at age ${endAge}`, value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'Total deposits', 'Interest'),
    };
  },
  title: (r) => `Sukanya Samriddhi Calculator: ${r.caseLine.split(' at ')[0]}, ${r.headline.value}`,
  description: (r) => `Sukanya Samriddhi at ${r.caseLine}: ${r.headline.value} after 21 years, from ${r.figures[0]!.value} of deposits. Limits, tax and year-by-year balance.`,
  capsule: (r, v) => `Sukanya Samriddhi Yojana is a government savings scheme for a girl below age ${S.maxAgeAtOpening}. You deposit for ${yrs(PAY)} and the account matures ${yrs(TERM)} after opening. ${short(v.yearly!)} a year at ${pct(v.rate!)}, opened at age ${v.age}, grows to ${r.headline.value} when she is ${v.age! + TERM}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest.`,
  quick(v) {
    return {
      caption: `Sukanya Samriddhi maturity value at ${pct(v.rate!)}`,
      head: ['Yearly deposit', 'Total deposits (₹)', 'Interest (₹)', `Value at age ${v.age! + TERM} (₹)`],
      rows: [...new Set([3000, 12000, 24000, 60000, 100000, S.maxYear])].filter((yearly) => yearly <= S.maxYear).map((yearly) => {
        const p = sukanya(yearly, v.rate!, HABITS[v.when!] ?? HABITS[1]);
        return { cells: [rs(yearly), rs(p.deposited).slice(1), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { yearly } };
      }),
      note: `Each year's deposit is ${HOW[v.when!] ?? HOW[1]}. Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'The account opens on 1 April, and each year is a financial year.',
    `Deposits are made for ${yrs(PAY)}. The account matures ${yrs(TERM)} after opening.`,
    'Interest each month is one twelfth of the yearly rate on the lowest balance from the 5th to month-end, credited on 31 March.',
    `${oneRate('Sukanya Samriddhi')}`,
    'Withdrawals for education and early closure are not included.',
  ],
  sources: postOfficeSources(S, 'India Post: Sukanya Samriddhi Account Scheme, 2019 (deposits in paragraph 4, interest in paragraph 5, withdrawal in paragraph 8, maturity in paragraph 9)'),
  related: ['ppf-calculator', 'nsc-calculator', 'sip-calculator', 'rd-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value}`,
};
export default spec;
