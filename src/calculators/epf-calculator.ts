import type { Spec, Values } from '../kit/types';
import { EPF_DATA, epf } from '../../engine/schemes/epf';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, percent, rupees, years } from '../kit/parts';

const D = EPF_DATA, CEILING = D.wageCeilingMonth.value;
/** The pension share at the ceiling now and before it was raised, each to the rupee. */

/** The account for the figures in the boxes, or for the same figures on another basic pay. */
const run = (v: Values, wage = v.wage!) => epf({ wage, years: v.years!, risePct: v.rise!, opening: v.opening!, annualPct: v.rate!, employeePct: v.own!, capped: v.capped === 1, pension: v.pension === 1 });

const spec: Spec = {
  slug: 'epf-calculator',
  group: 'save',
  rank: 1,
  name: 'EPF',
  h1: 'EPF calculator (provident fund)',
  lede: 'Your provident fund (PF) balance at retirement.',
  fields: [
    rupees('wage', 'Monthly basic + DA', 40000, 1000, 10000000, 1000, [25000, 40000, 60000, 100000]),
    years('years', 'Years to retirement', 25, 1, 40, [15, 20, 25], { half: true }),
    percent('rise', 'Yearly salary increase', 5, 0, 20, 0.5, [0, 5, 8, 10], { half: true }),
    rupees('opening', 'Current EPF balance', 0, 0, 1000000000, 10000, undefined, { slide: [0, 5000000] }),
    percent('rate', 'EPF interest rate a year', D.interestPct.value, 1, 15, 0.05, undefined, { more: true,
      hint: `EPFO board recommended ${pct(D.interestPct.value)} for ${D.interestPct.year}, the same as ${D.interestPct.yearBefore.year}.` }),
    percent('own', 'Your PF contribution', D.employeePct.value, D.employeePct.value, 100, 1, [12, 15, 20], { more: true,
      hint: `Statutory rate is ${pct(D.employeePct.value)}. Anything above it is voluntary (VPF); the employer still pays ${pct(D.employerPct.value)}.` }),
    choice('capped', 'PF calculated on', 0, [{ value: 0, label: 'Full basic pay' }, { value: 1, label: `Capped at ${rs(CEILING)}` }], { more: true }),
    choice('pension', 'Employer\'s pension (EPS) share', 1, [{ value: 1, label: 'Deducted' }, { value: 0, label: 'Not deducted' }], { more: true }),
  ],
  compute(v) {
    const e = run(v);
    const m = e.first, monthly = m.employee + m.employer;
    const split = [
      ...(e.opening > 0 ? [{ label: 'Current balance', value: e.opening, shown: short(e.opening) }] : []),
      { label: 'Your share', value: e.employee, shown: short(e.employee) },
      { label: 'Employer share', value: e.employer, shown: short(e.employer) },
      { label: 'Interest', value: e.interest, shown: short(e.interest) },
    ];
    return {
      caseLine: `${rs(v.wage!)} basic pay, rising ${pct(v.rise!)} a year, for ${yrs(v.years!)} at ${pct(v.rate!)}`,
      headline: { label: `EPF balance after ${yrs(v.years!)}`, brief: 'EPF balance', value: short(e.maturity) },
      figures: [
        { label: 'Monthly EPF deposit', value: rs(monthly) },
        { label: 'Total contributions', value: short(e.deposited) },
        { label: 'Interest', value: short(e.interest), tone: 'good' },
      ],
      split,
      insight: m.pension > 0
        ? `${rs(m.pension)} a month of the employer's share goes to the pension scheme (EPS) and is not part of this balance.`
        : `With no pension deduction, the employer's full ${pct(D.employerPct.value)} goes to EPF.`,
      working: [
        { title: 'Monthly contribution, year 1', lines: [
          { label: 'Wages for PF', note: v.capped === 1 ? `basic pay and DA, up to ${rs(CEILING)}` : 'basic pay and DA', value: rs(m.wage) },
          { op: '×', label: 'Your contribution rate', value: pct(v.own!) },
          { op: '=', label: 'Your contribution', value: rs(m.employee) },
          { label: 'Employer contribution', note: `${pct(D.employerPct.value)} of PF wages`, value: rs(m.employer + m.pension) },
          { op: '−', label: 'Pension scheme (EPS)', note: m.pension > 0 ? `${pct(D.epsPctOfEmployer.value)} of wages up to ${rs(CEILING)}` : 'none', value: rs(m.pension) },
          { op: '=', label: 'Employer share in EPF', value: rs(m.employer) },
          { op: '=', label: 'Monthly EPF deposit', note: 'yours and the employer\'s', value: rs(monthly) },
        ] },
        { title: `Full ${yrs(v.years!)}`, lines: [
          { label: 'Current balance', value: rs(e.opening) },
          { op: '+', label: 'Your contributions', note: v.rise! > 0 ? `rising ${pct(v.rise!)} a year with pay` : undefined, value: rs(e.employee) },
          { op: '+', label: 'Employer contributions', note: 'after the EPS share', value: rs(e.employer) },
          { op: '+', label: 'Interest', note: `${pct(v.rate!)} a year on monthly balances`, value: rs(e.interest) },
          { op: '=', label: `EPF balance after ${yrs(v.years!)}`, value: rs(e.maturity) },
        ] },
      ],
      years: growthYears(e.years, 'Contributions', 'Interest', e.opening),
    };
  },
  title: () => `EPF Calculator: Provident Fund Balance at ${pct(D.interestPct.value)} Interest`,
  description: (r) => `EPF on ${r.caseLine.split(' basic')[0]} basic pay grows to ${r.headline.value} at ${pct(D.interestPct.value)}. EPS share, section 80C and tax on PF interest above ₹2.5 lakh.`,
  capsule: (r, v) => `The Employees' Provident Fund (EPF) collects a share of basic pay from you and your employer every month. On ${rs(v.wage!)} basic pay, ${r.figures[0]!.value} is deposited each month. ${v.opening ? `Starting from ${short(v.opening)}, with` : 'With'} ${v.rise ? `salary rising ${pct(v.rise)} a year` : 'no salary increase'} and interest at ${pct(v.rate!)}, the balance after ${yrs(v.years!)} is ${r.headline.value}, including ${r.figures[2]!.value} of interest.`,
  quick(v) {
    return {
      caption: `EPF balance by basic pay after ${yrs(v.years!)}`,
      head: ['Monthly basic pay', 'Monthly EPF deposit (₹)', 'Monthly EPS share (₹)', `Balance after ${yrs(v.years!)} (₹)`],
      rows: [15000, 25000, 40000, 60000, 100000].map((wage) => {
        const e = run(v, wage);
        return { cells: [rs(wage), rs(e.first.employee + e.first.employer).slice(1), rs(e.first.pension).slice(1), rs(e.maturity).slice(1)], set: { wage } };
      }),
      note: `At ${pct(v.rate!)} interest with ${v.rise ? `salary rising ${pct(v.rise)} a year` : 'no salary increase'}, on ${v.capped === 1 ? `wages up to ${rs(CEILING)}` : 'full basic pay'}. Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    `You and your employer each contribute ${pct(D.employeePct.value)} of basic pay and DA, unless you enter a higher share for yourself.`,
    `The EPS share is ${pct(D.epsPctOfEmployer.value)} of wages up to ${rs(CEILING)} a month, taken from the employer's contribution.`,
    'Each contribution earns interest from the next month. Interest is credited once a year.',
    'Salary rises once a year, and one interest rate is used throughout.',
    'Withdrawals, breaks in service and tax on interest are not included.',
  ],
  sources: [
    { label: 'Ministry of Labour and Employment: FAQs on the four Labour Codes, as on 25 October 2026 (contribution rate, wage ceiling)', href: D.employeePct.url, date: D.employeePct.readOn },
    { label: 'Press Information Bureau: EPFO wage ceiling raised from ₹15,000 to ₹25,000 from 17 September 2026', href: D.wageCeilingMonth.url, date: D.wageCeilingMonth.readOn },
    { label: 'Press Information Bureau: pension share at 8.33% of ₹25,000', href: D.epsPctOfEmployer.url, date: D.epsPctOfEmployer.readOn },
    { label: `Press Information Bureau: EPFO board recommends ${pct(D.interestPct.value)} for ${D.interestPct.year}`, href: D.interestPct.url, date: D.interestPct.readOn },
  ],
  related: ['ppf-calculator', 'gratuity-calculator', 'nps-calculator', 'salary-calculator'],
  card: (r) => `${r.caseLine.split(' basic')[0]} basic pay: ${r.headline.value}`,
};
export default spec;
