import type { Result, Spec, Values } from '../kit/types';
import { payAfterHike, payChange } from '../../engine/arithmetic';
import { pct, rs, short } from '../kit/format';
import { percent, rupees } from '../kit/parts';

const EG = payChange(50000, 60000, 5)!, EG_BIG = payChange(100000, 110000)!;

const spec: Spec = {
  slug: 'salary-hike-calculator',
  group: 'basics',
  name: 'Salary hike',
  h1: 'Salary hike calculator',
  lede: 'A pay rise as a percent, or the pay a percent hike gives.',
  fields: [
    rupees('old', 'Pay now, a month', 50000, 1000, 100000000, 1000, [25000, 50000, 75000, 100000]),
    rupees('next', 'New pay, a month', 60000, 1000, 100000000, 1000, [55000, 60000, 65000, 75000]),
    percent('hike', 'Or a hike of', 10, 0, 200, 0.5, [5, 8, 10, 15, 20, 30], { hint: 'Shows the pay this percent would give on the pay now, whatever the new pay above says.' }),
    percent('prices', 'Prices rose over the year', 5, 0, 30, 0.5, undefined, { more: true, hint: 'Your own figure. Used to say what the hike is worth after rising prices.' }),
  ],
  compute(v): Result {
    const caseLine = `${rs(v.old!)} to ${rs(v.next!)} a month`;
    const c = payChange(v.old!, v.next!, v.prices!);
    if (!c) return { caseLine, problem: 'Give the pay now a figure above 0.', headline: { label: '', value: '' }, figures: [], working: [] };
    const h = payAfterHike(v.old!, v.hike!);
    const up = c.byMonth > 0, cut = c.byMonth < 0;
    const worth = Math.abs(c.realPct) < 0.005 ? 'no more and no less' : c.realPct > 0 ? `${pct(c.realPct)} more` : `${pct(-c.realPct)} less`;
    return {
      caseLine,
      headline: cut ? { label: 'Pay cut', value: pct(-c.pct) } : { label: 'Hike', value: pct(c.pct) },
      figures: [
        { label: cut ? 'Less a month' : 'More a month', value: rs(Math.abs(c.byMonth)), tone: up ? 'good' : cut ? 'bad' : undefined },
        { label: cut ? 'Less a year' : 'More a year', value: short(Math.abs(c.byYear)) },
        { label: `After ${pct(v.prices!)} inflation`, value: worth },
        { label: `A ${pct(v.hike!)} hike would give`, value: rs(h.pay) },
      ],
      compare: [{ label: 'Pay now', value: v.old!, shown: rs(v.old!) }, { label: 'New pay', value: v.next!, shown: rs(v.next!), on: true }],
      insight: cut
        ? `Getting back from ${rs(v.next!)} to ${rs(v.old!)} would take a ${pct(c.backPct!)} hike, not ${pct(-c.pct)}: it would be measured on the lower pay.`
        : c.realPct > 0.005
          ? `Prices rising ${pct(v.prices!)} take back part of it. The new pay buys ${pct(c.realPct)} more than the old pay did a year ago, not ${pct(c.pct)} more.`
          : `With prices up ${pct(v.prices!)}, this does not keep up: the new pay buys ${worth === 'no more and no less' ? 'the same as' : `${pct(-c.realPct)} less than`} the old pay did a year ago.`,
      working: [
        { title: `The pay a ${pct(v.hike!)} hike gives`, lines: [
          { label: 'Pay now', value: rs(v.old!) },
          { op: '×', label: 'Hike', value: pct(v.hike!) },
          { op: '=', label: 'More a month', value: rs(h.byMonth) },
          { label: 'Pay now', value: rs(v.old!) },
          { op: '+', label: 'More a month', value: rs(h.byMonth) },
          { op: '=', label: `Pay after a ${pct(v.hike!)} hike`, value: rs(h.pay) },
        ] },
        { title: cut ? 'The cut as a percent' : 'The hike as a percent', lines: [
          { label: cut ? 'Pay now' : 'New pay', value: rs(cut ? v.old! : v.next!) },
          { op: '−', label: cut ? 'New pay' : 'Pay now', value: rs(cut ? v.next! : v.old!) },
          { op: '=', label: cut ? 'Less a month' : 'More a month', value: rs(Math.abs(c.byMonth)) },
          { op: '÷', label: 'Pay now', note: 'the pay the change is measured on', value: rs(v.old!) },
          { op: '=', label: cut ? 'Pay cut' : 'Hike', value: pct(Math.abs(c.pct)) },
        ] },
      ],
    };
  },
  title: (r) => `Salary Hike Calculator: ${r.caseLine.replace(' a month', '')} is ${r.headline.value}`,
  description: (r) => `Pay going from ${r.caseLine} is a ${r.headline.value} hike: ${r.figures[0]!.value} more a month, ${r.figures[1]!.value} more a year. Or enter a percent to see the new pay. Before tax.`,
  capsule: (r, v) => {
    const cut = r.headline.label === 'Pay cut', same = v.next === v.old;
    const change = same
      ? `Pay that stays at ${rs(v.old!)} a month is a hike of ${r.headline.value}: nothing more a month or over a year.`
      : cut
        ? `Going from ${rs(v.old!)} to ${rs(v.next!)} a month is ${r.figures[0]!.value} less, a ${r.headline.value} cut, and ${r.figures[1]!.value} less over a year.`
        : `Going from ${rs(v.old!)} to ${rs(v.next!)} a month is ${r.figures[0]!.value} more, a ${r.headline.value} hike, and ${r.figures[1]!.value} more over a year.`;
    const other = v.hike! > 0 ? `a ${pct(v.hike!)} hike on ${rs(v.old!)} gives ${r.figures[3]!.value}` : `a hike of 0% leaves the pay at ${r.figures[3]!.value}`;
    return `A hike is the rise in pay as a percent of the old pay. ${change} Worked the other way, ${other}. Both are pay before tax.`;
  },
  quick(v: Values) {
    // A tap sets the hike and, with it, the new pay that hike gives: the two boxes say one thing. Where the new pay of any
    // row is past what its box takes, the rows set the hike alone and the note says so.
    const top = spec.fields.find((f) => f.id === 'next')!.max;
    const rows = [5, 8, 10, 12, 15, 20, 30].map((hike) => ({ hike, h: payAfterHike(v.old!, hike) }));
    const fits = rows.every(({ h }) => h.pay <= top);
    return {
      caption: `What a hike adds to ${rs(v.old!)} a month`,
      head: ['Hike', 'New pay a month (₹)', 'More a month (₹)', 'More a year (₹)'],
      rows: rows.map(({ hike, h }) => ({ cells: [pct(hike), rs(h.pay).slice(1), rs(h.byMonth).slice(1), rs(h.byYear).slice(1)], set: (fits ? { next: h.pay, hike } : { hike }) as Values })),
      note: fits
        ? 'Tap a hike to set the hike and the new pay it gives. The pay now and the rise in prices stay as you set them.'
        : 'Tap a hike to set the hike box to it. The new pay box takes no figure this large, so it stays as you set it.',
    };
  },
  sections: [
    { h: 'A hike is measured on the old pay', body: [
      `An employer adds an amount to the pay, and the percent is that amount set against what was paid before. ${rs(EG.byMonth)} more on ${rs(50000)} is ${pct(EG.pct)}. The same ${rs(EG_BIG.byMonth)} on ${rs(100000)} is ${pct(EG_BIG.pct)}. That is why the same rupee raise looks smaller every year: the pay it is measured on has grown.`,
      'The two figures have to be of the same kind. If the old figure is the yearly package (CTC) spread over twelve months, the new one must be too; if it is the amount that reaches the bank, so must the new one be.',
    ] },
    { h: 'What the hike is worth after prices', body: [
      `Rent, food and fees rise through the year, so part of any hike only keeps pay level with them. A ${pct(EG.pct)} hike in a year when prices rose 5% leaves the pay able to buy ${pct(EG.realPct)} more, not ${pct(EG.pct - 5)} more: the two are divided, not subtracted. A hike smaller than the rise in prices is a cut in what the pay buys.`,
      'The rise in prices is your own figure, under More options. What rising prices do over many years is on the <a href="/inflation-calculator/">inflation calculator</a>.',
    ] },
    { h: 'Tax is not in this sum', body: [
      'The figures here are pay before tax. More pay can move part of the income into a higher slab, so the rise that reaches the bank is usually a smaller percent than the hike on paper.',
      'The <a href="/income-tax-calculator/">income tax calculator</a> works the tax on the new pay, and the <a href="/salary-calculator/">salary calculator</a> turns a yearly package into monthly in-hand pay. For any other percent sum, see the <a href="/percentage-calculator/">percentage calculator</a>.',
    ] },
  ],
  conventions: [
    'Hike = (new pay − pay now) ÷ pay now × 100.',
    'Both figures are one month\'s pay of the same kind: both the package, or both in-hand. A year is twelve months of it.',
    'The pay a percent hike gives is rounded to the rupee.',
    'No tax, provident fund or other deduction is worked here.',
    'The rise in prices is your own figure; 5% is only a worked example. What the hike is worth after it is (1 + hike) ÷ (1 + rise in prices) − 1.',
  ],
  related: ['income-tax-calculator', 'salary-calculator', 'percentage-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value}`,
};
export default spec;
