import type { Spec } from '../kit/types';
import type { DepositHabit } from '../../engine/schemes';
import { PPF, ppf } from '../../engine/schemes/ppf';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, percent, rupees } from '../kit/parts';
import { noAnswer, notified, oneRate, postOfficeSources } from '../kit/scheme';

const S = PPF;
const HABITS: Record<number, DepositHabit> = { 1: 'aprilBy5', 2: 'monthlyBy5', 3: 'marchEnd' };
const HOW: Record<number, string> = { 1: 'paid by 5 April each year', 2: 'paid in twelve parts by the 5th of each month', 3: 'paid in March each year' };
const TERMS = [S.termYears, S.termYears + S.extendBlockYears, S.termYears + 2 * S.extendBlockYears, S.termYears + 3 * S.extendBlockYears];

const spec: Spec = {
  slug: 'ppf-calculator',
  group: 'save',
  rank: 2,
  name: 'PPF',
  h1: 'PPF calculator',
  lede: 'What a Public Provident Fund account holds after 15 years or more.',
  fields: [
    rupees('yearly', 'Deposit each year', S.maxYear, S.minYear, 10000000, 500, [12000, 50000, 100000, 150000], { slide: [5000, S.maxYear] }),
    percent('rate', 'Interest rate a year', S.ratePct, 1, 15, 0.1, undefined, { hint: notified(S.ratePct) }),
    choice('years', 'For how long', TERMS[0]!, TERMS.map((y) => ({ value: y, label: yrs(y) }))),
    choice('when', 'When the deposit goes in', 1, [{ value: 1, label: 'By 5 April, once a year' }, { value: 2, label: 'By the 5th, every month' }, { value: 3, label: 'In March, once a year' }], { more: true }),
  ],
  compute(v) {
    const caseLine = `${short(v.yearly!)} a year at ${pct(v.rate!)} for ${yrs(v.years!)}`;
    if (v.yearly! > S.maxYear) return noAnswer(caseLine, `A PPF account takes at most ${rs(S.maxYear)} in a year. Type ${rs(S.maxYear)} or less.`);
    if (!TERMS.includes(v.years!) || !HABITS[v.when!]) return noAnswer(caseLine, `A PPF account runs for ${S.termYears} years and then in further stretches of ${S.extendBlockYears}. Choose one of the terms shown.`);
    const p = ppf(v.yearly!, v.rate!, v.years!, HABITS[v.when!]);
    const best = ppf(v.yearly!, v.rate!, v.years!, 'aprilBy5'), march = ppf(v.yearly!, v.rate!, v.years!, 'marchEnd');
    const first = p.years[0]!;
    return {
      caseLine,
      headline: { label: `Balance after ${yrs(v.years!)}`, brief: `After ${yrs(v.years!)}`, value: short(p.maturity) },
      figures: [
        { label: 'You put in', value: short(p.deposited) },
        { label: 'Interest', value: short(p.interest), tone: 'good' },
        { label: 'First year\'s interest', value: rs(first.growth) },
      ],
      split: [{ label: 'You put in', value: p.deposited, shown: short(p.deposited) }, { label: 'Interest', value: p.interest, shown: short(p.interest) }],
      insight: v.when === 1
        ? `The same deposits made each March, at the end of the year, would end at ${short(march.maturity)}: ${short(best.maturity - march.maturity)} less.`
        : `Paying the whole year's deposit by 5 April instead would end at ${short(best.maturity)}: ${short(best.maturity - p.maturity)} more.`,
      working: [
        { title: 'The first year', lines: [
          { label: 'Deposit', note: HOW[v.when!], value: rs(first.paidIn) },
          { op: '+', label: 'Interest for the year', note: v.when === 1 ? `${pct(v.rate!)} on the deposit for all 12 months` : v.when === 2 ? `${pct(v.rate!)} a year, each part earning only from its own month` : 'a March deposit earns nothing until April', value: rs(first.growth) },
          { op: '=', label: 'Balance on 31 March', value: rs(first.value) },
        ] },
        { title: `All ${yrs(v.years!)}`, lines: [
          { label: 'Deposit each year', value: rs(v.yearly!) },
          { op: '×', label: 'Years', value: String(v.years) },
          { op: '=', label: 'You put in', value: rs(p.deposited) },
          { op: '+', label: 'Interest', note: 'added each 31 March, then earning interest itself', value: rs(p.interest) },
          { op: '=', label: `Balance after ${yrs(v.years!)}`, value: rs(p.maturity) },
        ] },
      ],
      years: growthYears(p.years, 'You put in', 'Interest'),
    };
  },
  title: (r) => `PPF Calculator: ${r.caseLine.split(' at ')[0]} becomes ${r.headline.value}`,
  description: (r) => `PPF of ${r.caseLine} grows to ${r.headline.value}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest. Deposit dates worked in.`,
  capsule: (r, v) => `A Public Provident Fund account takes up to ${rs(S.maxYear)} a year and adds interest every 31 March. ${short(v.yearly!)} a year for ${yrs(v.years!)} at ${pct(v.rate!)} grows to ${r.headline.value}: ${r.figures[0]!.value} of deposits and ${r.figures[1]!.value} of interest. A month's interest counts only money in the account by the 5th, so the date of each deposit changes the result.`,
  quick(v) {
    return {
      caption: `PPF after ${yrs(v.years!)}, by yearly deposit, at ${pct(v.rate!)}`,
      head: ['Deposit a year', 'You put in (₹)', 'Interest (₹)', `Balance after ${yrs(v.years!)} (₹)`],
      rows: [...new Set([6000, 12000, 30000, 60000, 100000, S.maxYear])].filter((yearly) => yearly <= S.maxYear).map((yearly) => {
        const p = ppf(yearly, v.rate!, v.years!, HABITS[v.when!]);
        return { cells: [rs(yearly), rs(p.deposited).slice(1), rs(p.interest).slice(1), rs(p.maturity).slice(1)], set: { yearly } };
      }),
      note: `The deposit is ${HOW[v.when!]}. Tap a row to set the yearly deposit to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Why does the 5th of the month matter?', body: [
      'For each month the account earns interest on the lowest amount it held from the end of the 5th day to the end of the month. Money that arrives on the 6th or later was not there for the whole of that stretch, so it earns nothing for that month and starts from the next.',
      'A year\'s deposit made by 5 April therefore earns for all twelve months. The same deposit made in March earns nothing in its first year. Over a full term that one habit is the difference shown under the answer. Deposits in monthly parts fall in between: each part earns only for the months left in the year. This is the lowest-balance rule.',
    ] },
    { h: 'What do the 15 years mean, and what comes after?', body: [
      `The ${S.termYears} years are counted from the end of the financial year in which the account is opened. An account opened in June 2026 can be closed from April 2042, so there is room for one more deposit than this page counts. This page counts ${S.termYears} full years, each with one year's deposit.`,
      `At the end the money can be taken out, left to earn interest with no new deposits, or kept going with deposits for another ${S.extendBlockYears} years at a time. Choose ${yrs(TERMS[1]!)} or more above to see a term kept going. The choice to continue with deposits has to be made within a year of the term ending. Each further stretch is called a block.`,
    ] },
    { h: 'What are the limits on PPF deposits?', body: [
      `The least in a year is ${rs(S.minYear)} and the most is ${rs(S.maxYear)}, in any number of deposits. The ${rs(S.maxYear)} covers a person's own account and any account they run for a child together. A deposit above the limit is against the scheme's rules, so this page does not work one.`,
      'A PPF account is for one person; there are no joint accounts. For a girl under ten, the <a href="/sukanya-samriddhi-calculator/">Sukanya Samriddhi calculator</a> works a scheme with its own rate and a different term. For a salaried member, the <a href="/epf-calculator/">EPF calculator</a> works the provident fund an employer also pays into.',
    ] },
  ],
  conventions: [
    'The account opens on 1 April and each year of the sum is a financial year, April to March.',
    'A month\'s interest is one twelfth of the yearly rate on the lowest balance from the 5th to the month\'s end. Interest is added to the balance once a year, on 31 March.',
    'A deposit "by the 5th" earns for its own month. A deposit "in March" is taken as made after 5 March, so it earns from April.',
    'Monthly deposits are twelve equal parts of the yearly amount.',
    oneRate('PPF'),
    'No loans, no part withdrawals and no early closure are worked in.',
  ],
  sources: postOfficeSources(S, 'India Post: Public Provident Fund Scheme, 2019 (limits in paragraph 4, interest in paragraph 7, term in paragraphs 11 and 12)'),
  related: ['sukanya-samriddhi-calculator', 'epf-calculator', 'nsc-calculator', 'sip-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
