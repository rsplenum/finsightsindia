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
  lede: 'Gratuity payable for your service and last drawn salary.',
  fields: [
    rupees('wage', 'Last drawn basic + DA (monthly)', 50000, 1000, 100000000, 1000, [25000, 50000, 75000, 100000]),
    years('years', 'Completed years', 10, 0, 50, [5, 10, 15, 20], { half: true }),
    months('months', 'Additional months', 0, 0, 11, [0, 6, 7], { half: true }),
    choice('fixed', 'Employment type', 0, [{ value: 0, label: 'Regular' }, { value: 1, label: 'Fixed-term' }], { more: true }),
    rupees('total', 'Total monthly pay', 0, 0, 200000000, 1000, undefined, { more: true,
      hint: `Enter only if basic + DA is below 50% of total pay. Half of total pay is then used as wages.` }),
  ],
  compute(v) {
    const g = worked(v);
    const served = span(v.years! * 12 + v.months!);
    const caseLine = `${rs(v.wage!)} basic pay and DA, ${served} of service`;
    if (!g.eligible) return noAnswer(caseLine, v.fixed === 1
      ? `Gratuity on a fixed-term contract needs at least ${yrs(g.needYears)} of service. Your entry is ${served}.`
      : `Gratuity needs at least ${yrs(g.needYears)} of continuous service. Your entry is ${served}. A fixed-term contract needs 1 year; select it under More options. No minimum applies on death or disablement.`);
    const m = v.months!, fixed = v.fixed === 1;
    const insight = g.capped
      ? `The formula gives ${short(g.worked)}, but the statutory maximum is ${short(CEILING)}. An employer may choose to pay more.`
      : fixed ? `For a fixed-term contract, each month of service adds ${rs(Math.round(g.oneYear / 12))}.`
      : m > HALF ? `${span(m)} counts as a full year because it is more than 6 months. That adds ${rs(g.oneYear)}.`
      : m > 0 ? `A part year counts only if it is more than 6 months. ${span(HALF + 1 - m)} more of service would add ${rs(g.oneYear)}.`
      : `Each additional year of service adds ${rs(g.oneYear)}. A salary increase raises the gratuity for all your years of service.`;
    return {
      caseLine,
      headline: { label: 'Gratuity payable', value: rs(g.payable) },
      figures: [
        { label: 'Gratuity per year', value: rs(g.oneYear) },
        { label: 'Years counted', value: count(g.countedYears) },
        g.capped ? { label: 'Above the maximum', value: rs(g.worked - g.payable), tone: 'bad' as const } : { label: 'Below maximum by', value: short(CEILING - g.payable) },
      ],
      bars: { title: 'Gratuity by service', rows: (fixed ? [1, 2, 3, 5] : [5, 10, 20, 30]).concat(v.years!).filter((y, i, a) => a.indexOf(y) === i).sort((a, b) => a - b).map((y) => ({ y, g: worked({ ...v, years: y }) })).filter((x) => x.g.eligible).map(({ y, g: x }) => ({ name: yrs(y), value: x.payable, shown: short(x.payable), lit: y === v.years })),
        scale: { title: 'Against the statutory maximum', at: { name: 'Gratuity by formula', value: g.worked, shown: rs(g.worked) }, to: { name: 'Maximum', value: CEILING, shown: rs(CEILING) } } },
      insight,
      working: [
        { title: 'Gratuity per year of service', lines: [
          { label: 'Monthly wages', note: g.raised ? '50% of total pay, as basic + DA is lower' : 'last drawn basic + DA', value: rs(g.wages) },
          { op: '÷', label: 'Working days in a month', value: String(MONTH) },
          { op: '×', label: 'Days of wages per year of service', value: String(DAYS) },
          { op: '=', label: 'Gratuity per year', value: rs(g.oneYear) },
        ] },
        { title: 'Total gratuity', lines: [
          { label: 'Gratuity per year', value: rs(g.oneYear) },
          { op: '×', label: 'Years counted', note: fixed ? `${served}, months counted pro rata` : m > HALF ? `${span(m)} rounded up to a full year` : m > 0 ? `${span(m)} not counted` : undefined, value: `${+g.countedYears.toFixed(2)}` },
          ...(g.capped ? [{ op: '=' as const, label: 'Gratuity by formula', value: rs(g.worked) }, { op: '−' as const, label: 'Above the maximum', note: `statutory maximum ${short(CEILING)}`, value: rs(g.worked - g.payable) }] : []),
          { op: '=', label: 'Gratuity payable', value: rs(g.payable) },
        ] },
      ],
    };
  },
  title: (r) => `Gratuity Calculator: ${r.caseLine.split(' basic')[0]} pay, ${r.caseLine.split(', ')[1]!.replace(' of service', '')} is ${r.headline.value}`,
  description: (r) => `Gratuity on ${r.caseLine}: ${r.headline.value}. Includes the 6-month rule, the ${short(CEILING)} maximum and fixed-term jobs.`,
  capsule: (r, v) => {
    const g = worked(v), fixed = v.fixed === 1;
    return `Gratuity is a lump sum your employer pays when you leave after at least ${yrs(fixed ? G.fixedTerm.minYears : G.minYears.value)} of service${fixed ? ' on a fixed-term contract' : ''}. It equals ${DAYS} days of last drawn basic pay and DA for each year, with a month taken as ${MONTH} days. On ${g.raised ? `wages of ${rs(g.wages)} a month (50% of total pay)` : `${rs(v.wage!)} a month`} and ${r.figures[1]!.value} counted, ${g.capped ? `the formula gives ${short(g.worked)}, limited to the ${short(CEILING)} maximum` : `gratuity is ${r.headline.value}`}. ${fixed ? 'Part years count pro rata.' : 'A part year above 6 months counts as a full year.'}`;
  },
  quick(v) {
    const m = v.months!, raised = worked(v).raised;
    // A fixed-term contract is short, so its rows are; a row with too little service to be paid is left out.
    const rows = (v.fixed === 1 ? [1, 2, 3, 4, 5, 7, 10] : [5, 7, 10, 15, 20, 25, 30]).map((y) => ({ y, g: worked({ ...v, years: y }) })).filter((x) => x.g.eligible);
    return {
      caption: `Gratuity by years of service${v.fixed === 1 ? ' on a fixed-term contract' : ''}, on ${raised ? `wages of ${rs(rows[0]!.g.wages)} a month` : `${rs(v.wage!)} basic + DA`}`,
      head: [m ? `Years of service, plus ${span(m)}` : 'Years of service', 'Gratuity (₹)'],
      rows: rows.map(({ y, g }) => ({ cells: [yrs(y), rs(g.payable).slice(1)], set: { years: y } })),
      note: `${rows.some((x) => x.g.capped) ? `${short(CEILING)} is the statutory maximum. ` : ''}Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    `Gratuity = last drawn basic + DA ÷ ${MONTH} × ${DAYS} × years counted, up to ${short(CEILING)}.`,
    'For regular employment, a part year above 6 months counts as one year; 6 months or less is ignored.',
    'For fixed-term contracts, months are counted pro rata. The Code gives no formula, so this is our reading.',
    'Piece-rate and seasonal work, and tax on gratuity, are not included.',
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
