import type { Spec } from '../kit/types';
import type { DepositHabit } from '../../engine/schemes';
import { PPF, ppf } from '../../engine/schemes/ppf';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, percent, rupees } from '../kit/parts';
import { noAnswer, notified, oneRate, postOfficeSources } from '../kit/scheme';

const S = PPF;
const HABITS: Record<number, DepositHabit> = { 1: 'aprilBy5', 2: 'monthlyBy5', 3: 'marchEnd' };
const HOW: Record<number, string> = { 1: 'paid by 5 April each year', 2: 'paid monthly by the 5th', 3: 'paid in March each year' };
const TERMS = [S.termYears, S.termYears + S.extendBlockYears, S.termYears + 2 * S.extendBlockYears, S.termYears + 3 * S.extendBlockYears];

const spec: Spec = {
  slug: 'ppf-calculator',
  group: 'save',
  rank: 2,
  name: 'PPF',
  h1: 'PPF calculator',
  lede: 'Maturity value of a Public Provident Fund (PPF) account.',
  fields: [
    rupees('yearly', 'Yearly deposit', S.maxYear, S.minYear, 10000000, 500, [50000, 100000, 150000], { slide: [5000, S.maxYear] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
    choice('years', 'Tenure', TERMS[0]!, TERMS.map((y) => ({ value: y, label: yrs(y) }))),
    choice('when', 'Deposit timing', 1, [{ value: 1, label: 'Yearly, by 5 April' }, { value: 2, label: 'Monthly, by the 5th' }, { value: 3, label: 'Yearly, in March' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.yearly!)} a year at ${pct(v.rate!)} for ${yrs(v.years!)}`;
    if (v.yearly! > S.maxYear) return noAnswer(caseLine, `The PPF limit is ${rs(S.maxYear)} a year. Enter ${rs(S.maxYear)} or less.`);
    if (!TERMS.includes(v.years!) || !HABITS[v.when!]) return noAnswer(caseLine, `PPF runs for ${S.termYears} years and can be extended in blocks of ${S.extendBlockYears} years. Choose one of the options shown.`);
    const p = ppf(v.yearly!, v.rate!, v.years!, HABITS[v.when!]);
    const best = ppf(v.yearly!, v.rate!, v.years!, 'aprilBy5'), march = ppf(v.yearly!, v.rate!, v.years!, 'marchEnd');
    const first = p.years[0]!;
    return {
      caseLine,
      headline: { label: `Maturity value after ${yrs(v.years!)}`, brief: 'Maturity value', value: short(p.maturity) },
      figures: [
        { label: 'Total deposits', value: short(p.deposited) },
        { label: 'Interest', value: short(p.interest), tone: 'good' },
        { label: 'First year\'s interest', value: rs(first.growth) },
      ],
      split: [{ label: 'Total deposits', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: v.when === 1
        ? `Depositing in March instead of by 5 April would reduce the maturity value by ${short(best.maturity - march.maturity)}, to ${short(march.maturity)}.`
        : `Depositing the full amount by 5 April would increase the maturity value by ${short(best.maturity - p.maturity)}, to ${short(best.maturity)}.`,
      working: [
        { title: 'Year 1', lines: [
          { label: 'Deposit', note: HOW[v.when!], value: rs(first.paidIn) },
          { op: '+', label: 'Interest for the year', note: v.when === 1 ? `${pct(v.rate!)} on the deposit for all 12 months` : v.when === 2 ? `${pct(v.rate!)} a year, from the month of each deposit` : 'a March deposit earns nothing until April', value: rs(first.growth) },
          { op: '=', label: 'Balance on 31 March', value: rs(first.value) },
        ] },
        { title: `Full ${yrs(v.years!)}`, lines: [
          { label: 'Deposit each year', value: rs(v.yearly!) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: 'Total deposits', value: rs(p.deposited) },
          { op: '+', label: 'Interest', note: 'compounded yearly on 31 March', value: rs(p.interest) },
          { op: '=', label: 'Maturity value', value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'Total deposits', 'Interest'),
    };
  },
  title: (r) => `PPF Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `PPF of ${r.caseLine} grows to ${r.headline.value}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest. See the effect of the deposit date.`,
  capsule: (r, v) => `The Public Provident Fund (PPF) accepts up to ${rs(S.maxYear)} a year and credits interest every 31 March. ${short(v.yearly!)} a year for ${yrs(v.years!)} at ${pct(v.rate!)} grows to ${r.headline.value}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest. Interest each month is calculated on the lowest balance from the 5th to month-end, so depositing by 5 April earns the most.`,
  quick(v) {
    return {
      caption: `PPF maturity after ${yrs(v.years!)} at ${pct(v.rate!)}`,
      head: ['Yearly deposit', 'Total deposits (₹)', 'Interest (₹)', 'Maturity value (₹)'],
      rows: [...new Set([6000, 12000, 30000, 60000, 100000, S.maxYear])].filter((yearly) => yearly <= S.maxYear).map((yearly) => {
        const p = ppf(yearly, v.rate!, v.years!, HABITS[v.when!]);
        return { cells: [rs(yearly), rs(p.deposited).slice(1), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { yearly } };
      }),
      note: `The deposit is ${HOW[v.when!]}. Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'The account opens on 1 April, and each year is a financial year.',
    'Interest each month is one twelfth of the yearly rate on the lowest balance from the 5th to month-end, credited on 31 March.',
    'A March deposit is taken as made after 5 March, so it earns interest from April.',
    `${oneRate('PPF')}`,
    'Loans, partial withdrawals and early closure are not included.',
  ],
  sources: postOfficeSources(S, 'India Post: Public Provident Fund Scheme, 2019 (limits in paragraph 4, interest in paragraph 7, term in paragraphs 11 and 12)'),
  related: ['sukanya-samriddhi-calculator', 'epf-calculator', 'nsc-calculator', 'sip-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
