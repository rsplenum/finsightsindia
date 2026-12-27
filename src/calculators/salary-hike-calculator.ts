import type { Result, Spec, Values } from '../kit/types';
import { payAfterHike, payChange } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { percent, rupees } from '../kit/parts';

const spec: Spec = {
  slug: 'salary-hike-calculator',
  group: 'basics',
  name: 'Salary hike',
  h1: 'Salary hike calculator',
  lede: 'Hike percentage, or new salary from a hike.',
  fields: [
    rupees('old', 'Current monthly salary', 50000, 1000, 100000000, 1000, [25000, 50000, 100000], { half: true }),
    rupees('next', 'New monthly salary', 60000, 1000, 100000000, 1000, [55000, 60000, 75000], { half: true }),
    percent('hike', 'Or enter a hike %', 10, 0, 200, 0.5, [5, 10, 15, 20], { hint: 'Shows the new salary for this hike on your current salary.' }),
    percent('prices', 'Inflation over the year', 5, 0, 30, 0.5, undefined, { more: true, hint: 'Used to calculate your real hike after inflation.' }),
  ],
  compute(v): Result {
    const caseLine = `${rs(v.old!)} to ${rs(v.next!)} a month`;
    const c = payChange(v.old!, v.next!, v.prices!);
    if (!c) return { caseLine, problem: 'Enter a current salary above 0.', headline: { label: '', value: '' }, figures: [], working: [] };
    const h = payAfterHike(v.old!, v.hike!);
    const up = c.byMonth > 0, cut = c.byMonth < 0;
    const worth = Math.abs(c.realPct) < 0.005 ? 'No real change' : c.realPct > 0 ? `+${pct(c.realPct)}` : `−${pct(-c.realPct)}`;
    return {
      caseLine,
      headline: cut ? { label: 'Pay cut', value: pct(-c.pct) } : { label: 'Salary hike', brief: 'Hike', value: pct(c.pct) },
      figures: [
        { label: cut ? 'Monthly decrease' : 'Monthly increase', value: rs(Math.abs(c.byMonth)), tone: up ? 'good' : cut ? 'bad' : undefined },
        { label: cut ? 'Yearly decrease' : 'Yearly increase', value: short(Math.abs(c.byYear)) },
        { label: `Real hike`, value: worth },
        { label: `Pay at ${pct(v.hike!)} hike`, value: rs(h.pay) },
      ],
      insight: cut
        ? `You would need a ${pct(c.backPct!)} hike to return to ${rs(v.old!)}.`
        : c.realPct > 0.005
          ? `After ${pct(v.prices!)} inflation, your purchasing power rises by ${pct(c.realPct)}, not ${pct(c.pct)}.`
          : `The hike ${worth === 'No real change' ? 'only matches' : 'is below'} inflation of ${pct(v.prices!)}.`,
      working: [
        { title: `New salary at a ${pct(v.hike!)} hike`, lines: [
          { label: 'Current salary', value: rs(v.old!) },
          { op: '×', label: 'Hike', value: pct(v.hike!) },
          { op: '=', label: 'Monthly increase', value: rs(h.byMonth) },
          { label: 'Current salary', value: rs(v.old!) },
          { op: '+', label: 'Monthly increase', value: rs(h.byMonth) },
          { op: '=', label: `Pay at ${pct(v.hike!)} hike`, value: rs(h.pay) },
        ] },
        { title: cut ? 'Pay cut percentage' : 'Hike percentage', lines: [
          { label: cut ? 'Current salary' : 'New salary', value: rs(cut ? v.old! : v.next!) },
          { op: '−', label: cut ? 'New salary' : 'Current salary', value: rs(cut ? v.next! : v.old!) },
          { op: '=', label: cut ? 'Monthly decrease' : 'Monthly increase', value: rs(Math.abs(c.byMonth)) },
          { op: '÷', label: 'Current salary', value: rs(v.old!) },
          { op: '=', label: cut ? 'Pay cut' : 'Salary hike', value: pct(Math.abs(c.pct)) },
        ] },
      ],
      bars: { title: 'Monthly salary', rows: [{ name: 'Current salary', value: v.old!, shown: rs(v.old!) }, { name: 'New salary', value: v.next!, shown: rs(v.next!), lit: true }, { name: `At ${pct(v.hike!)} hike`, value: h.pay, shown: rs(h.pay) }, { name: `To match ${pct(v.prices!)} inflation`, value: payAfterHike(v.old!, v.prices!).pay, shown: rs(payAfterHike(v.old!, v.prices!).pay) }] },
    };
  },
  title: (r) => `Salary Hike Calculator: ${r.caseLine.replace(' a month', '')} is ${r.headline.value}`,
  description: (r) => `${r.caseLine} is a ${r.headline.value} hike: ${r.figures[0]!.value} more a month and ${r.figures[1]!.value} more a year. Or enter a hike percentage to find the new salary.`,
  capsule: (r, v) => {
    const cut = r.headline.label === 'Pay cut', same = v.next === v.old;
    const change = same
      ? `A salary that stays at ${rs(v.old!)} a month is a hike of ${r.headline.value}.`
      : cut
        ? `A change from ${rs(v.old!)} to ${rs(v.next!)} a month is a ${r.headline.value} pay cut, or ${r.figures[1]!.value} less a year.`
        : `An increase from ${rs(v.old!)} to ${rs(v.next!)} a month is a ${r.headline.value} hike, or ${r.figures[1]!.value} more a year.`;
    const other = v.hike! > 0 ? `A ${pct(v.hike!)} hike on ${rs(v.old!)} gives a new salary of ${r.figures[3]!.value}` : `A 0% hike leaves the salary at ${r.figures[3]!.value}`;
    return `A salary hike is the increase in pay as a percentage of your current salary. ${change} ${other}. Compare the hike with inflation to see your real increase, and use CTC or in-hand salary for both figures, not a mix of the two.`;
  },
  quick(v: Values) {
    // A tap sets the hike and, with it, the new pay that hike gives: the two boxes say one thing. Where the new pay of any
    // row is past what its box takes, the rows set the hike alone and the note says so.
    const top = spec.fields.find((f) => f.id === 'next')!.max;
    const rows = [5, 8, 10, 12, 15, 20, 30].map((hike) => ({ hike, h: payAfterHike(v.old!, hike) }));
    const fits = rows.every(({ h }) => h.pay <= top);
    return {
      caption: `New salary by hike percentage, on ${rs(v.old!)} a month`,
      head: ['Hike', 'New salary (₹)', 'Monthly increase (₹)', 'Yearly increase (₹)'],
      rows: rows.map(({ hike, h }) => ({ cells: [pct(hike), rs(h.pay).slice(1), rs(h.byMonth).slice(1), rs(h.byYear).slice(1)], set: (fits ? { next: h.pay, hike } : { hike }) as Values })),
      note: fits
        ? 'Tap a row to load it. Other inputs stay the same.'
        : 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Hike % = (new salary − current salary) ÷ current salary × 100.',
    'Use the same type of salary for both: CTC with CTC, or in-hand with in-hand.',
    'Real hike = (1 + hike) ÷ (1 + inflation) − 1. The 5% inflation default is an assumption.',
    'Tax and PF are not calculated here.',
  ],
  related: ['income-tax-calculator', 'salary-calculator', 'percentage-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
