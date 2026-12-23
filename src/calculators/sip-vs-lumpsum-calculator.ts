import type { Spec } from '../kit/types';
import { lumpOrSip } from '../../engine/planning';
import { sipFactor } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D = { total: 1200000, rate: 12 };

const spec: Spec = {
  slug: 'sip-vs-lumpsum-calculator',
  group: 'invest',
  name: 'SIP vs lump sum',
  h1: 'SIP vs lump sum calculator',
  lede: 'The same money invested all at once, or in equal monthly instalments.',
  fields: [
    rupees('total', 'Total amount', D.total, 12000, 10000000000, 100000, [120000, 600000, 1200000, 2400000, 6000000]),
    years('years', 'For how long', 10, 1, 40, [1, 3, 5, 10, 15, 20]),
    percent('rate', 'Expected return a year', D.rate, 0, 30, 0.5, [8, 10, 12, 15]),
  ],
  compute(v) {
    const x = lumpOrSip(v.total!, v.rate!, v.years!), months = v.years! * 12;
    return {
      caseLine: `${short(v.total!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Lump sum ends ahead by', brief: 'Lump sum ahead by', value: short(x.ahead) },
      figures: [
        { label: 'All in on day one', value: short(x.lump.value) },
        { label: `${rs(x.monthly)} a month instead`, value: short(x.sip.value) },
        { label: 'Money put in, either way', value: short(x.total) },
      ],
      split: x.ahead > 0 ? [{ label: 'Instalments grow to', value: x.sip.value, shown: short(x.sip.value) }, { label: 'Extra from the lump sum', value: x.ahead, shown: short(x.ahead) }] : undefined,
      insight: x.ahead > 0
        ? `Every rupee of the lump sum is invested for all ${yrs(v.years!)}; the instalments go in month by month, so on average a rupee of theirs is invested for about half the period. Growth on the lump sum is ${short(x.lump.gain)}, on the instalments ${short(x.sip.gain)}. Time invested is the whole of the gap.`
        : 'At no return there is nothing to be ahead by: both end with the money that was put in.',
      working: [
        { title: 'All in on day one', lines: [
          { label: 'Total amount', value: rs(x.total) },
          { op: '×', label: `Growth over ${yrs(v.years!)}`, note: `${pct(v.rate!)} a year, on the whole amount`, value: times(x.lump.value / x.total) },
          { op: '=', label: 'Lump sum grows to', value: rs(x.lump.value) },
        ] },
        { title: 'In monthly instalments', lines: [
          { label: 'Total amount', value: rs(x.total) },
          { op: '÷', label: 'Months', note: `${v.years} × 12`, value: String(months) },
          { op: '=', label: 'Each instalment', value: rs(x.monthly) },
          { op: '×', label: `What ₹1 a month becomes in ${yrs(v.years!)}`, note: `${months} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, months).toFixed(4) },
          { op: '=', label: 'Instalments grow to', value: rs(x.sip.value) },
        ] },
        { title: 'The gap', lines: [
          { label: 'Lump sum grows to', value: rs(x.lump.value) },
          { op: '−', label: 'Instalments grow to', value: rs(x.sip.value) },
          { op: '=', label: 'Lump sum ends ahead by', value: rs(x.ahead) },
        ] },
      ],
      years: {
        head: ['Year', 'Lump sum (₹)', 'Instalments (₹)', 'Instalments paid so far (₹)', 'Lump sum ahead by (₹)'],
        partLabels: ['Instalments', 'Lump sum ahead by'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.lump).slice(1), rs(r.sip).slice(1), rs(r.paidIn).slice(1), rs(r.gap).slice(1)], parts: [r.sip, r.gap] })),
      },
    };
  },
  title: (r) => `SIP vs Lump Sum Calculator: lump sum ahead by ${r.headline.value}`,
  description: (r) => `${r.caseLine}: ${r.figures[0]!.value} as a lump sum, ${r.figures[1]!.value} as monthly instalments. The gap year by year, and why it exists.`,
  // The bar is drawn only when the lump sum ends ahead; at no return the two end level and the words say so.
  capsule: (r, v) => (r.split
    ? `At one steady return, a lump sum always ends ahead of the same money paid in monthly, because all of it is invested from the first day. ${short(v.total!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)} becomes ${r.figures[0]!.value} as a lump sum and ${r.figures[1]!.value} as ${r.figures[1]!.label.replace(' instead', '')}: a gap of ${r.headline.value}.`
    : `A lump sum ends ahead of the same money paid in monthly only because all of it is invested from the first day. At no return that counts for nothing: ${short(v.total!)} is still ${r.figures[0]!.value} after ${yrs(v.years!)}, as a lump sum or as ${r.figures[1]!.label.replace(' instead', '')}.`),
  quick(v) {
    return {
      caption: `${short(v.total!)} at ${pct(v.rate!)} a year: one lump sum against monthly instalments`,
      head: ['Period', 'Lump sum grows to (₹)', 'Instalments grow to (₹)', 'Lump sum ahead by (₹)'],
      rows: [1, 3, 5, 10, 15, 20].map((y) => {
        const x = lumpOrSip(v.total!, v.rate!, y);
        return { cells: [yrs(y), rs(x.lump.value).slice(1), rs(x.sip.value).slice(1), rs(x.ahead).slice(1)], set: { years: y } };
      }),
      note: 'Tap a period to set the years to it. The total and the return stay as you set them.',
    };
  },
  sections: [
    { h: 'Why the lump sum wins this sum', body: [
      'The lump sum puts every rupee to work on the first day. The monthly route keeps most of the money out for most of the period: half-way through, only half of it has gone in. Money that is not yet invested earns nothing in this sum, so the instalments earn growth on a smaller amount for a shorter time. No skill or luck is involved. The whole gap is time invested.',
    ] },
    { h: 'Why real markets can turn it round', body: [
      'The sum uses one return for every year. Real prices rise and fall. A lump sum invested just before a large fall takes the whole fall, while instalments paid through the fall buy more units at the lower prices and can end ahead. Invested just before a rise, the lump sum\'s lead is larger than shown here.',
      'Nobody knows in advance which it will be. Spreading the money gives up some expected growth in return for not depending on one date. That trade, not the arithmetic above, is the real choice.',
    ] },
    { h: 'The choice only arises with money in hand', body: [
      'Most monthly investing is not a choice against a lump sum: the money arrives as pay each month, and there is nothing to invest earlier. The question on this page is for a sum already in hand, such as a bonus, a sale or an inheritance.',
      'Money waiting to be invested is rarely idle in practice. In a savings account or a liquid fund it earns a little, which narrows the gap shown here. Each side on its own is on the <a href="/lumpsum-calculator/">lump sum calculator</a> and the <a href="/sip-calculator/">SIP calculator</a>; the cost of putting off a SIP is on the <a href="/sip-delay-calculator/">SIP delay calculator</a>.',
    ] },
  ],
  conventions: [
    'The same total goes in both ways. The instalment is the total divided by the number of months, shown to the nearest rupee.',
    'The lump sum compounds once a year at the return, as on the lump sum calculator. Each instalment goes in on the first day of its month and earns one twelfth of the yearly return a month, as on the SIP calculator. The monthly convention is very slightly kinder to the instalments.',
    'Money not yet invested is taken to earn nothing.',
    'The return is your own assumption, the same every year; 12% is a worked example. Fund fees and tax are not deducted.',
  ],
  related: ['lumpsum-calculator', 'sip-calculator', 'sip-delay-calculator', 'step-up-sip-calculator'],
  card: (r) => `${r.caseLine}: lump sum ahead by ${r.headline.value}`,
};
export default spec;
