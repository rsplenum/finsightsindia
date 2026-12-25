import type { Spec, Values } from '../kit/types';
import { GRATUITY_DATA, gratuity } from '../../engine/schemes/gratuity';
import { rs, short, span, yrs } from '../kit/format';
import { choice, months, rupees, years } from '../kit/parts';
import { noAnswer } from '../kit/scheme';

const G = GRATUITY_DATA, DAYS = G.daysPerYear.value, MONTH = G.daysInMonth.value, CEILING = G.ceiling.value, HALF = G.partYearOverMonths.value;
const count = (n: number) => `${+n.toFixed(2)} year${n === 1 ? '' : 's'}`;
/** The one call the answer and the table of ready cases both make. */
const worked = (v: Values) => gratuity({ wage: v.wage!, years: v.years!, months: v.months!, fixedTerm: v.fixed === 1, totalPay: v.total! });

const spec: Spec = {
  slug: 'gratuity-calculator',
  group: 'save',
  rank: 8,
  name: 'Gratuity',
  h1: 'Gratuity calculator',
  lede: 'The lump sum an employer pays on leaving after long service.',
  fields: [
    rupees('wage', 'Last monthly basic pay and DA', 50000, 1000, 100000000, 1000, [25000, 50000, 75000, 100000]),
    years('years', 'Completed years of service', 10, 0, 50, [5, 10, 15, 20, 30]),
    months('months', 'And months beyond that', 0, 0, 11, [0, 5, 6, 7]),
    choice('fixed', 'Kind of job', 0, [{ value: 0, label: 'Regular' }, { value: 1, label: 'Fixed-term contract' }], { more: true }),
    rupees('total', 'Whole monthly pay, with all allowances', 0, 0, 200000000, 1000, undefined, { more: true,
      hint: `Leave at 0 if basic pay and DA are at least half of whole pay. If they are less, type the whole pay and half of it is used as wages.` }),
  ],
  compute(v) {
    const g = worked(v);
    const served = span(v.years! * 12 + v.months!);
    const caseLine = `${rs(v.wage!)} basic pay and DA, ${served} of service`;
    if (!g.eligible) return noAnswer(caseLine, v.fixed === 1
      ? `Gratuity on a fixed-term contract needs at least ${yrs(g.needYears)} of service. This is ${served}.`
      : `Gratuity needs at least ${yrs(g.needYears)} of continuous service. This is ${served}. A fixed-term contract needs one year: choose it under More options. On death or disablement no minimum applies.`);
    const m = v.months!, fixed = v.fixed === 1;
    const insight = g.capped
      ? `The sum works out to ${short(g.worked)}, but the law stops gratuity at ${short(CEILING)}. An employer may pay more than that by its own choice.`
      : fixed ? `On a fixed-term contract every month counts: each one adds ${rs(Math.round(g.oneYear / 12))}.`
      : m > HALF ? `The extra ${span(m)} count as a full year, because they are more than six. That adds ${rs(g.oneYear)}.`
      : m > 0 ? `The extra ${span(m)} add nothing: a part year counts only when it is more than six months. ${span(HALF + 1 - m)} more of service would add ${rs(g.oneYear)}.`
      : `Each further year of service adds ${rs(g.oneYear)} at this pay. A rise in the last drawn pay lifts the amount for every year already served.`;
    return {
      caseLine,
      headline: { label: 'Gratuity payable', value: rs(g.payable) },
      figures: [
        { label: 'For each year counted', value: rs(g.oneYear) },
        { label: 'Years counted', value: count(g.countedYears) },
        g.capped ? { label: 'Cut off by the ceiling', value: rs(g.worked - g.payable), tone: 'bad' as const } : { label: 'Under the ceiling by', value: short(CEILING - g.payable) },
      ],
      compare: [{ label: 'Gratuity payable', value: g.payable, shown: short(g.payable), on: true }, { label: 'The ceiling', value: CEILING, shown: short(CEILING) }],
      insight,
      working: [
        { title: 'Fifteen days\' pay for one year', lines: [
          { label: 'Monthly wages', note: g.raised ? 'half of whole pay, as basic pay and DA are less than that' : 'last drawn basic pay and DA', value: rs(g.wages) },
          { op: '÷', label: 'Working days taken in a month', value: String(MONTH) },
          { op: '×', label: 'Days of pay for each year', value: String(DAYS) },
          { op: '=', label: 'For each year counted', value: rs(g.oneYear) },
        ] },
        { title: 'For the whole service', lines: [
          { label: 'For each year counted', value: rs(g.oneYear) },
          { op: '×', label: 'Years counted', note: fixed ? `${served}, each month as one twelfth of a year` : m > HALF ? `${v.years} years, and ${span(m)} counted as one more` : m > 0 ? `${v.years} years; the ${span(m)} are not counted` : undefined, value: `${+g.countedYears.toFixed(2)}` },
          ...(g.capped ? [{ op: '=' as const, label: 'Works out to', value: rs(g.worked) }, { op: '−' as const, label: 'Above the ceiling', note: `gratuity stops at ${short(CEILING)}`, value: rs(g.worked - g.payable) }] : []),
          { op: '=', label: 'Gratuity payable', value: rs(g.payable) },
        ] },
      ],
    };
  },
  title: (r) => `Gratuity Calculator: ${r.caseLine.split(' basic')[0]} pay, ${r.caseLine.split(', ')[1]!.replace(' of service', '')} is ${r.headline.value}`,
  description: (r) => `Gratuity on ${r.caseLine}: ${r.headline.value}. The six-month rule, the ${short(CEILING)} ceiling and fixed-term jobs worked in.`,
  capsule: (r, v) => {
    const g = worked(v), fixed = v.fixed === 1;
    return `Gratuity is a lump sum an employer pays a worker who leaves after at least ${yrs(fixed ? G.fixedTerm.minYears : G.minYears.value)}${fixed ? ' on a fixed-term contract' : ''}: ${DAYS} days of the last basic pay and DA for each year, taking a month as ${MONTH} days. On ${g.raised ? `wages of ${rs(g.wages)} a month, half of whole pay,` : `${rs(v.wage!)} a month`} and ${r.figures[1]!.value} counted, that ${g.capped ? `works out to ${short(g.worked)}, and the law stops it at ${short(CEILING)}` : `is ${r.headline.value}`}. ${fixed ? 'On such a contract each month counts as one twelfth of a year.' : 'More than six months of a part year count as a full year.'}`;
  },
  quick(v) {
    const m = v.months!, raised = worked(v).raised;
    // A fixed-term contract is short, so its rows are; a row with too little service to be paid is left out.
    const rows = (v.fixed === 1 ? [1, 2, 3, 4, 5, 7, 10] : [5, 7, 10, 15, 20, 25, 30]).map((y) => ({ y, g: worked({ ...v, years: y }) })).filter((x) => x.g.eligible);
    return {
      caption: `Gratuity by years of service${v.fixed === 1 ? ' on a fixed-term contract' : ''}, on ${raised ? `wages of ${rs(rows[0]!.g.wages)} a month, half of whole pay` : `${rs(v.wage!)} a month of basic pay and DA`}`,
      head: [m ? `Service, each with ${span(m)} more` : 'Service', 'Gratuity (₹)'],
      rows: rows.map(({ y, g }) => ({ cells: [yrs(y), rs(g.payable).slice(1)], set: { years: y } })),
      note: `${rows.some((x) => x.g.capped) ? `A row at ${rs(CEILING).slice(1)} has reached the ceiling. ` : ''}Tap a row to set the completed years to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'What the sum pays for', body: [
      `For every year worked, the employer owes ${DAYS} days of pay at the rate drawn in the last month. A monthly salary is turned into a daily rate by dividing it by ${MONTH}, not 30, which makes each day worth more. The pay used is basic pay and dearness allowance, not the whole salary. Because the last drawn pay is used for every year, a rise shortly before leaving lifts the amount for the whole service.`,
      `A part year is rounded, and the line falls at six months: ten years and seven months count as eleven years, ten years and six months count as ten. The whole amount cannot be more than ${short(CEILING)}, the ceiling the Government has notified.`,
    ] },
    { h: 'Five years, one year, or none', body: [
      `Gratuity is due after ${yrs(G.minYears.value)} of unbroken service, on retirement or resignation. Two cases need less. A worker on a fixed-term contract qualifies after ${yrs(G.fixedTerm.minYears)}, and is paid in proportion to the time served. Where service ends by death or disablement, no minimum applies. These rules are in the Code on Social Security, 2020, which replaced the Payment of Gratuity Act, 1972 on 21 November 2025.`,
      'The law does not say how the proportion for a fixed-term contract is to be worked. This page counts each month as one twelfth of a year.',
    ] },
    { h: 'When allowances are more than half of pay', body: [
      'Since the new Code, basic pay and dearness allowance are treated as at least half of whole pay. Where house rent, conveyance, bonus and other allowances add up to more than half, the part above half is added back to wages. A salary built mostly of allowances therefore earns more gratuity than its basic pay alone suggests. Type the whole monthly pay under More options to apply this.',
      'An employer may pay more than the law requires; the sum here is the least that is due. For the provident fund that builds alongside it, see the <a href="/epf-calculator/">EPF calculator</a>.',
    ] },
  ],
  conventions: [
    `Gratuity is last drawn monthly basic pay and DA ÷ ${MONTH} × ${DAYS} × years counted, rounded to the nearest rupee.`,
    'For a regular job, a part year above six months counts as one year and six months or less counts as none.',
    'For a fixed-term contract, each month counts as one twelfth of a year. The Code says "pro rata" and gives no formula; this is the page\'s reading.',
    `The amount stops at ${short(CEILING)}.`,
    'Whole monthly pay, if typed, sets wages at no less than half of it.',
    'A worker paid by the piece, seasonal work, and tax on the amount are not worked here.',
  ],
  sources: [
    { label: 'Code on Social Security, 2020, section 53 (Ministry of Labour and Employment)', href: G.lawUrl, date: G.readOn },
    { label: 'Ministry of Labour and Employment: FAQs on the four Labour Codes, as on 25 October 2026 (the ₹20 lakh ceiling)', href: G.ceiling.url, date: G.ceiling.readOn },
    { label: 'Press Information Bureau: Code on Social Security, 2020 (fixed-term employees, wages)', href: G.fixedTerm.url, date: G.fixedTerm.readOn },
  ],
  related: ['epf-calculator', 'nps-calculator', 'salary-calculator', 'income-tax-calculator'],
  card: (r) => `${r.caseLine.split(' basic')[0]} pay, ${r.caseLine.split(', ')[1]!.replace(' of service', '')}: ${r.headline.value}`,
};
export default spec;
