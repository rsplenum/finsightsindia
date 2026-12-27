import type { Spec, Values } from '../kit/types';
import { rupee } from '../../engine/schemes';
import { EPF_DATA, epf, epfMonth } from '../../engine/schemes/epf';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, growthYears, percent, rupees, years } from '../kit/parts';

const D = EPF_DATA, CEILING = D.wageCeilingMonth.value;
/** The pension share at the ceiling now and before it was raised, each to the rupee. */
const pensionNow = rupee((CEILING * D.epsPctOfEmployer.value) / 100), pensionBefore = rupee((D.wageCeilingMonth.before * D.epsPctOfEmployer.value) / 100);

/** The account for the figures in the boxes, or for the same figures on another basic pay. */
const run = (v: Values, wage = v.wage!) => epf({ wage, years: v.years!, risePct: v.rise!, opening: v.opening!, annualPct: v.rate!, employeePct: v.own!, capped: v.capped === 1, pension: v.pension === 1 });

const spec: Spec = {
  slug: 'epf-calculator',
  group: 'save',
  rank: 1,
  name: 'EPF',
  h1: 'EPF calculator (provident fund)',
  lede: 'What a provident fund (PF) account holds when you stop working.',
  fields: [
    rupees('wage', 'Monthly basic pay and DA', 40000, 1000, 10000000, 1000, [15000, 25000, 40000, 60000, 100000]),
    years('years', 'Years of work left', 25, 1, 40, [10, 15, 20, 25, 30]),
    percent('rise', 'Pay rise each year', 5, 0, 20, 0.5, [0, 5, 8, 10]),
    rupees('opening', 'EPF balance today', 0, 0, 1000000000, 10000, undefined, { slide: [0, 5000000] }),
    percent('rate', 'EPF interest rate a year', D.interestPct.value, 1, 15, 0.05, undefined, { more: true,
      hint: `${pct(D.interestPct.value)} is the rate the EPFO board recommended for ${D.interestPct.year}. It was the same for ${D.interestPct.yearBefore.year}.` }),
    percent('own', 'Your own share of pay', D.employeePct.value, D.employeePct.value, 100, 1, [12, 15, 20], { more: true,
      hint: `The rule is ${pct(D.employeePct.value)}. A member may choose to pay more; the employer still pays ${pct(D.employerPct.value)}.` }),
    choice('capped', 'PF is worked on', 0, [{ value: 0, label: 'Full basic pay' }, { value: 1, label: `Pay up to ${rs(CEILING)}` }], { more: true }),
    choice('pension', 'Part of the employer\'s share goes to the pension scheme', 1, [{ value: 1, label: 'Yes' }, { value: 0, label: 'No, all of it stays in EPF' }], { more: true }),
  ],
  compute(v) {
    const e = run(v);
    const m = e.first, monthly = m.employee + m.employer;
    const split = [
      ...(e.opening > 0 ? [{ label: 'Balance today', value: e.opening, shown: short(e.opening) }] : []),
      { label: 'You', value: e.employee, shown: short(e.employee) },
      { label: 'Employer', value: e.employer, shown: short(e.employer) },
      { label: 'Interest', value: e.interest, shown: short(e.interest) },
    ];
    return {
      caseLine: `${rs(v.wage!)} basic pay, rising ${pct(v.rise!)} a year, for ${yrs(v.years!)} at ${pct(v.rate!)}`,
      headline: { label: `EPF balance after ${yrs(v.years!)}`, brief: 'EPF balance', value: short(e.maturity) },
      figures: [
        { label: 'Into EPF a month now', value: rs(monthly) },
        { label: 'Put in by you both', value: short(e.deposited) },
        { label: 'Interest', value: short(e.interest), tone: 'good' },
      ],
      split,
      insight: m.pension > 0
        ? `${rs(m.pension)} of the employer's share each month goes to the pension scheme and is not in this balance: ${short(e.pension)} over ${yrs(v.years!)}.`
        : `With no pension share, the employer's whole ${pct(D.employerPct.value)} stays in the balance.`,
      working: [
        { title: 'One month, in the first year', lines: [
          { label: 'Pay that PF is worked on', note: v.capped === 1 ? `basic pay and DA, up to ${rs(CEILING)}` : 'basic pay and DA', value: rs(m.wage) },
          { op: '×', label: 'Your share', value: pct(v.own!) },
          { op: '=', label: 'From you', value: rs(m.employee) },
          { label: 'From the employer', note: `${pct(D.employerPct.value)} of the same pay`, value: rs(m.employer + m.pension) },
          { op: '−', label: 'Sent to the pension scheme', note: m.pension > 0 ? `${pct(D.epsPctOfEmployer.value)} of pay up to ${rs(CEILING)}` : 'none', value: rs(m.pension) },
          { op: '=', label: 'From the employer into EPF', value: rs(m.employer) },
          { op: '=', label: 'Into EPF each month', note: 'you and the employer', value: rs(monthly) },
        ] },
        { title: `All ${yrs(v.years!)}`, lines: [
          { label: 'Balance today', value: rs(e.opening) },
          { op: '+', label: 'You put in', note: v.rise! > 0 ? `rising ${pct(v.rise!)} a year with pay` : undefined, value: rs(e.employee) },
          { op: '+', label: 'Employer put in', note: 'after the pension share', value: rs(e.employer) },
          { op: '+', label: 'Interest', note: `${pct(v.rate!)} a year on each month's balance, added once a year`, value: rs(e.interest) },
          { op: '=', label: `EPF balance after ${yrs(v.years!)}`, value: rs(e.maturity) },
        ] },
      ],
      years: growthYears(e.years, 'Put in', 'Interest', e.opening),
    };
  },
  title: () => `EPF Calculator: Provident Fund Balance at ${pct(D.interestPct.value)} Interest`,
  description: (r) => `EPF calculator: ${r.caseLine.split(' basic')[0]} of basic pay builds ${r.headline.value} at ${pct(D.interestPct.value)}. The pension share, section 80C by regime and tax on own PF over ₹2.5 lakh.`,
  capsule: (r, v) => `Each month a share of basic pay goes into the Employees' Provident Fund from the member and from the employer, and the balance earns interest. On ${rs(v.wage!)} of basic pay, ${r.figures[0]!.value} goes in each month now. ${v.opening ? `Starting from ${short(v.opening)} today, with` : 'With'} ${v.rise ? `pay rising ${pct(v.rise)} a year` : 'pay staying the same'} and interest at ${pct(v.rate!)}, the balance after ${yrs(v.years!)} is ${r.headline.value}, of which ${r.figures[2]!.value} is interest.`,
  quick(v) {
    return {
      caption: `EPF by basic pay, over ${yrs(v.years!)} with ${v.rise ? `pay rising ${pct(v.rise)} a year` : 'no rise in pay'}`,
      head: ['Basic pay a month', 'Into EPF a month (₹)', 'To pension a month (₹)', `Balance after ${yrs(v.years!)} (₹)`],
      rows: [15000, 25000, 40000, 60000, 100000].map((wage) => {
        const e = run(v, wage);
        return { cells: [rs(wage), rs(e.first.employee + e.first.employer).slice(1), rs(e.first.pension).slice(1), rs(e.maturity).slice(1)], set: { wage } };
      }),
      note: `At ${pct(v.rate!)}, PF on ${v.capped === 1 ? `pay up to ${rs(CEILING)}` : 'full basic pay'}, your share ${pct(v.own!)}, ${v.opening ? `${short(v.opening)} in the account today` : 'no balance to begin with'}. Tap a row to set the basic pay to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Where do the two PF shares go each month?', body: [
      `A member's ${pct(D.employeePct.value)} of basic pay and dearness allowance goes into the provident fund whole. The employer pays the same ${pct(D.employerPct.value)}, but not all of it reaches the fund: ${pct(D.epsPctOfEmployer.value)} of pay, counted only up to ${rs(CEILING)} a month, is sent to the pension scheme, and the rest goes into the fund. The pension share builds a monthly pension after retirement, not a balance, so it is left out of the figure above. It is called the Employees' Pension Scheme, or EPS.`,
      `The ${rs(CEILING)} mark was ${rs(D.wageCeilingMonth.before)} until 17 September 2026. Raising it moved the most that can go to pension from ${rs(pensionBefore)} to ${rs(pensionNow)} a month, so for anyone earning above the old mark a little less of the employer's share now lands in the fund. This mark is the wage ceiling.`,
    ] },
    { h: 'Is PF paid on full basic pay or up to the ceiling?', body: [
      `The rule asks for PF only on pay up to ${rs(CEILING)} a month. On that footing a member earning more pays ${rs(epfMonth(CEILING).employee)} and the employer pays the same. Many employers work PF on the full basic pay instead, which puts more in from both sides. The salary slip shows which one applies: a PF deduction equal to ${pct(D.employeePct.value)} of basic pay means the full basic pay is used. The choice is under More options.`,
      'Since 21 November 2025, basic pay and dearness allowance are counted as at least half of whole pay for PF. Where allowances are more than half, the extra is added back, so the pay that PF is worked on can be higher than the basic pay on the slip.',
    ] },
    { h: 'How is PF interest added?', body: [
      'Interest is worked on the balance of each month and added to the account once, at the end of the financial year. A month\'s contribution reaches the account in the following month and earns from then. Interest added in March earns interest itself from April.',
      `The rate for a year is declared after the year has begun, sometimes after it has ended. The EPFO board recommended ${pct(D.interestPct.value)} for ${D.interestPct.year} on 2 March 2026; ${D.interestPct.yearBefore.year} was also ${pct(D.interestPct.yearBefore.value)}. Later years may differ. This page uses the one rate in the box for every year.`,
    ] },
    { h: 'What does this balance leave out?', body: [
      'Money taken out along the way, for a house, an illness or a gap between jobs, lowers the final balance by more than the amount taken, because that money stops earning. The pension from the pension share, gratuity and any other retirement money are separate. The <a href="/gratuity-calculator/">gratuity calculator</a> works the lump sum an employer pays on leaving, and the <a href="/ppf-calculator/">PPF calculator</a> works a provident fund anyone can open.',
    ] },
  ],
  conventions: [
    `Your share and the employer's are each ${pct(D.employeePct.value)} of basic pay and dearness allowance, unless you set a higher share for yourself under More options.`,
    `The pension share is ${pct(D.epsPctOfEmployer.value)} of pay up to ${rs(CEILING)} a month, taken out of the employer's share. Each share is rounded to the rupee.`,
    'A month\'s contribution earns interest from the next month. Interest is worked on each month\'s balance at one twelfth of the yearly rate and added once a year.',
    'Pay rises once a year, after every 12 months. The same interest rate is used for every year.',
    'No withdrawals, no break in service, and no tax on the interest are worked in.',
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
