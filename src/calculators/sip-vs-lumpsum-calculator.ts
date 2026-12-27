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
  lede: 'One lump sum vs the same amount as a SIP.',
  fields: [
    rupees('total', 'Total amount to invest', D.total, 12000, 10000000000, 100000, [600000, 1200000, 2400000, 6000000]),
    years('years', 'Investment period', 10, 1, 40, [5, 10, 15, 20], { half: true }),
    percent('rate', 'Expected return a year', D.rate, 0, 30, 0.5, [8, 10, 12, 15], { half: true }),
  ],
  compute(v) {
    const x = lumpOrSip(v.total!, v.rate!, v.years!), months = v.years! * 12;
    return {
      caseLine: `${short(v.total!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)}`,
      headline: { label: 'Lump sum ends ahead by', brief: 'Lump sum ahead by', value: short(x.ahead) },
      figures: [
        { label: 'Lump sum value', value: short(x.lump.value) },
        { label: 'Monthly SIP value', value: short(x.sip.value) },
        { label: 'Invested either way', value: short(x.total) },
      ],
      split: x.ahead > 0 ? [{ label: 'SIP value', value: x.sip.value, shown: short(x.sip.value) }, { label: 'Lump sum lead', value: x.ahead, shown: short(x.ahead) }] : undefined,
      insight: x.ahead > 0
        ? `The lump sum is invested for the full ${yrs(v.years!)}. SIP money is invested for about half that time on average, so it earns ${short(x.sip.gain)} against ${short(x.lump.gain)}.`
        : 'At a 0% return, both options end with the amount invested.',
      working: [
        { title: 'Lump sum', lines: [
          { label: 'Total amount', value: rs(x.total) },
          { op: '×', label: `Growth over ${yrs(v.years!)}`, note: `${pct(v.rate!)} a year, on the whole amount`, value: times(x.lump.value / x.total) },
          { op: '=', label: 'Lump sum value', value: rs(x.lump.value) },
        ] },
        { title: 'Monthly SIP', lines: [
          { label: 'Total amount', value: rs(x.total) },
          { op: '÷', label: 'Months', note: `${v.years} × 12`, value: String(months) },
          { op: '=', label: 'Monthly SIP', value: rs(x.monthly) },
          { op: '×', label: `Value of ₹1 a month for ${yrs(v.years!)}`, note: `${months} instalments at ${pct(v.rate!)} a year`, value: sipFactor(v.rate!, months).toFixed(4) },
          { op: '=', label: 'SIP value', value: rs(x.sip.value) },
        ] },
        { title: 'Difference', lines: [
          { label: 'Lump sum value', value: rs(x.lump.value) },
          { op: '−', label: 'SIP value', value: rs(x.sip.value) },
          { op: '=', label: 'Lump sum ends ahead by', value: rs(x.ahead) },
        ] },
      ],
      years: {
        head: ['Year', 'Lump sum (₹)', 'SIP (₹)', 'SIP invested so far (₹)', 'Lump sum ahead by (₹)'],
        partLabels: ['SIP value', 'Lump sum lead'],
        rows: x.rows.map((r) => ({ label: String(r.year), cells: [rs(r.lump).slice(1), rs(r.sip).slice(1), rs(r.paidIn).slice(1), rs(r.gap).slice(1)], parts: [r.sip, r.gap] })),
      },
    };
  },
  title: (r) => `SIP vs Lump Sum Calculator: lump sum ahead by ${r.headline.value}`,
  description: (r) => `${r.caseLine}: ${r.figures[0]!.value} as a lump sum, ${r.figures[1]!.value} as a monthly SIP. See the difference year by year and when a SIP does better.`,
  // The bar is drawn only when the lump sum ends ahead; at no return the two end level and the words say so.
  capsule: (r, v) => (r.split
    ? `At a steady return, a lump sum beats a SIP of the same total, because the full amount is invested from day one. ${short(v.total!)} at ${pct(v.rate!)} a year for ${yrs(v.years!)} grows to ${r.figures[0]!.value} as a lump sum and ${r.figures[1]!.value} as a SIP, a difference of ${r.headline.value}. A SIP can win when the market falls first.`
    : `At a steady return, a lump sum beats a SIP of the same total because the full amount is invested from day one. At a 0% return there is no growth, so the timing makes no difference: ${short(v.total!)} is still ${r.figures[0]!.value} after ${yrs(v.years!)}, as a lump sum or as a SIP.`),
  quick(v) {
    return {
      caption: `Lump sum vs SIP: ${short(v.total!)} at ${pct(v.rate!)} a year`,
      head: ['Period', 'Lump sum value (₹)', 'SIP value (₹)', 'Lump sum ahead by (₹)'],
      rows: [1, 3, 5, 10, 15, 20].map((y) => {
        const x = lumpOrSip(v.total!, v.rate!, y);
        return { cells: [yrs(y), rs(x.lump.value).slice(1), rs(x.sip.value).slice(1), rs(x.ahead).slice(1)], set: { years: y } };
      }),
      note: 'Tap a period to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Both options invest the same total. The monthly SIP is the total divided by the number of months.',
    'The lump sum compounds once a year. The SIP applies one twelfth of the yearly return each month, which slightly favours the SIP.',
    'Money waiting to be invested through the SIP earns nothing.',
    'The return is an assumption and stays the same every year. Costs and tax are not deducted.',
  ],
  related: ['lumpsum-calculator', 'sip-calculator', 'sip-delay-calculator', 'step-up-sip-calculator'],
  card: (r) => `${r.caseLine}: lump sum ahead by ${r.headline.value}`,
};
export default spec;
