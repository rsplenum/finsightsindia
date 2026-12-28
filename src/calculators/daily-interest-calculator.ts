import type { Result, Spec, Values } from '../kit/types';
import { dayInterest, interestFor, type DayMethod } from '../../engine/day-interest';
import { inr } from '../../engine/util';
import { pct, short } from '../kit/format';
import { choice, number, percent, rupees } from '../kit/parts';
import { none } from '../kit/lending';
import { date, dayOf, sayDay } from '../kit/day';

const METHODS: DayMethod[] = ['365', '366', 'daily'], SAID = ['simple interest, Actual/365', 'simple interest, Actual/366', 'daily compounding'];
/** Rupees and paise: a day's interest is often under a rupee. */
const paise = (x: number) => `₹${inr(x, 2)}`;
const days = (n: number) => `${n.toLocaleString('en-IN')} day${n === 1 ? '' : 's'}`;
const spanOf = (v: Values) => (v.mode === 1 ? v.end! - v.start! : v.days!);
const methodOf = (v: Values) => METHODS[v.method!]!;

const spec: Spec = {
  slug: 'daily-interest-calculator',
  group: 'basics',
  rank: 4,
  name: 'Daily interest',
  h1: 'Daily interest calculator: interest per day on a loan',
  lede: 'Interest for any number of days or between two dates.',
  fields: [
    rupees('amount', 'Principal', 200000, 1000, 10000000000, 10000, [50000, 100000, 200000, 500000]),
    percent('rate', 'Interest rate', 12, 0.25, 60, 0.25, undefined, { half: true }),
    choice('mode', 'Period', 0, [{ value: 0, label: 'Number of days' }, { value: 1, label: 'Between two dates' }], { half: true, words: { days: 0, dates: 1 } }),
    number('days', 'Number of days', 90, 1, 3650, 1, 'days', [30, 60, 90, 180], { when: (v) => v.mode !== 1 }),
    date('start', 'From', dayOf('2026-10-01'), { half: true, when: (v) => v.mode === 1 }),
    date('end', 'Repaid on', dayOf('2026-12-30'), { half: true, when: (v) => v.mode === 1 }),
    choice('method', 'Method', 0, [{ value: 0, label: 'Actual/365' }, { value: 1, label: 'Actual/366' }, { value: 2, label: 'Compounded daily' }], { words: { simple: 0, '365': 0, '366': 1, compound: 2 } }),
  ],
  compute(v): Result {
    const n = spanOf(v), m = methodOf(v), when = v.mode === 1 ? `from ${sayDay(v.start!)} to ${sayDay(v.end!)}` : `for ${days(n)}`, caseLine = `${short(v.amount!)} at ${pct(v.rate!)} ${when}`;
    const d = dayInterest({ principal: v.amount!, ratePct: v.rate!, days: n, method: m });
    if (!d) return none(caseLine, v.mode === 1 ? 'The repayment date must be after the start date.' : 'These figures do not make a case. Check the principal and the number of days.');
    const daily = m === 'daily', year = m === '366' ? 366 : 365, simple = daily ? interestFor(v.amount!, v.rate!, n, '365') : 0;
    return {
      caseLine,
      headline: { label: daily ? 'Interest on the first day' : 'Interest per day', value: paise(d.perDay) },
      figures: [{ label: `Interest for ${days(n)}`, value: paise(d.interest) }, { label: 'Total payable', value: paise(d.total) }, { label: 'Interest for 30 days', value: paise(d.month) }],
      split: [{ label: 'Principal', value: v.amount!, shown: short(v.amount!) }, { label: 'Interest', value: d.interest, shown: paise(d.interest) }],
      insight: daily ? `Compounding adds ${paise(Math.max(0, d.interest - simple))} over simple interest for the same days.` : `Repaying ten days early saves ${paise(interestFor(v.amount!, v.rate!, 10, m))}.`,
      working: [
        { title: daily ? 'Interest on the first day' : 'Interest per day', lines: [
          { label: 'Principal', value: paise(v.amount!) }, { op: '×', label: 'Interest rate a year', value: pct(v.rate!) }, { op: '÷', label: 'Days in the year', value: String(year) },
          { op: '=', label: daily ? 'Interest on the first day' : 'Interest per day', note: 'rounded to the paisa', value: paise(d.perDay) },
        ] },
        { title: `Interest for ${days(n)}`, lines: daily ? [
          { label: 'Principal', value: paise(v.amount!) }, { op: '×', label: `(1 + rate ÷ 365) for ${days(n)}, less 1`, value: (d.interest / v.amount!).toFixed(6) }, { op: '=', label: 'Interest', value: paise(d.interest) },
        ] : [
          { label: 'Interest rate a year on the principal', value: paise((v.amount! * v.rate!) / 100) }, { op: '×', label: 'Days', value: String(n) }, { op: '÷', label: 'Days in the year', value: String(year) }, { op: '=', label: 'Interest', value: paise(d.interest) },
        ] },
        { title: 'Total payable', lines: [{ label: 'Principal', value: paise(v.amount!) }, { op: '+', label: 'Interest', value: paise(d.interest) }, { op: '=', label: 'Total payable', value: paise(d.total) }] },
      ],
      bars: {
        title: 'Interest by number of days',
        rows: [30, 90, 180, 365].map((k) => { const x = interestFor(v.amount!, v.rate!, k, m); return { name: days(k), value: x, shown: paise(x), lit: k === n }; }),
        ledger: { title: `After ${days(n)}`, rows: [{ name: 'Principal', shown: paise(v.amount!) }, { name: 'Interest', shown: paise(d.interest) }, { name: 'Total payable', shown: paise(d.total), total: true }] },
      },
    };
  },
  title: () => 'Daily Interest Calculator: Per Day Interest on a Loan',
  description: (r) => `${r.caseLine}: interest is ${r.headline.value} a day and ${r.figures[0]!.value} in all. Use Actual/365, Actual/366 or daily compounding, by days or by dates.`,
  capsule: (r, v) => `Interest per day is the principal multiplied by the yearly rate and divided by the days in the year. On ${short(v.amount!)} at ${pct(v.rate!)}, that is ${r.headline.value} a day${v.method === 2 ? ' at the start' : ''}. For ${days(spanOf(v))}, using ${SAID[v.method!]}, the interest is ${r.figures[0]!.value} and the total payable is ${r.figures[1]!.value}. A 30-day month costs ${r.figures[2]!.value}.`,
  quick(v) {
    const m = methodOf(v), cell = (x: number) => inr(x, 2);
    return {
      caption: `Interest at ${pct(v.rate!)} a year, by principal`,
      head: ['Principal', 'A day (₹)', '30 days (₹)', '90 days (₹)', '180 days (₹)'],
      rows: [50000, 100000, 200000, 500000, 1000000].map((p) => ({ cells: [short(p), ...[1, 30, 90, 180].map((k) => cell(interestFor(p, v.rate!, k, m)))], set: { amount: p } })),
      bar: -1,
      note: `Using ${SAID[v.method!]}. Tap a principal to load it with your own period.`,
    };
  },
  conventions: [
    'The first day bears interest and the day of repayment does not, so 1 October to 30 December is 90 days.',
    'Actual/365 divides by 365 in every year. Actual/366 suits a lender that divides by 366 in a leap year.',
    'With daily compounding, each day\'s interest is added to the balance for the next day, on a 365-day year.',
    'The rate and the principal stay the same for the whole period. Part-payments, late fees and tax are not included.',
  ],
  checked: '2026-12-28',
  related: ['simple-interest-calculator', 'compound-interest-calculator', 'gold-loan-calculator', 'apr-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a day`,
};
export default spec;
