import type { Result, Spec, Values } from '../kit/types';
import { datedReturn, yearlyReturn, type Return } from '../../engine/irr';
import { ratePct as PPF } from '../../engine/data/small-savings/ppf.json';
import { pct, rs, short, times, yrs } from '../kit/format';
import { choice, percent, rupees, years } from '../kit/parts';
import { none, plain } from '../kit/lending';
import { date, dayOf, sayDay } from '../kit/day';

/** Three ready cases in the yearly tab: an endowment policy, a flat let out and sold, a small business. */
const ENDOWMENT = { start: 0, yearly: 100000, payYears: 10, back: 0, final: 2400000, years: 20, rise: 0 };
const FLAT = { start: 6000000, yearly: 0, payYears: 1, back: 180000, final: 9500000, years: 10, rise: 5 };
const BUSINESS = { start: 1000000, yearly: 0, payYears: 1, back: 260000, final: 400000, years: 5, rise: 8 };
/** PPF at the notified rate: a full deposit on the first day of each of 15 years. */
const PPF_CASE = { start: 0, yearly: 150000, payYears: 15, back: 0, final: Math.round(Array.from({ length: 15 }).reduce((b: number) => (b + 150000) * (1 + PPF / 100), 0)), years: 15, rise: 0 };
const READY: [number, Values][] = [[1, ENDOWMENT], [2, FLAT], [3, BUSINESS]];
const DATED = { d1: dayOf('2023-01-10'), a1: 100000, d2: dayOf('2023-09-05'), a2: 60000, d3: dayOf('2024-06-20'), a3: 150000, dr: dayOf('2026-12-15'), ar: 430000, a4: 0, a5: 0, aw: 0 };
const yearly = (v: Values) => v.mode !== 1, dated = (v: Values) => v.mode === 1;
const at = (v: Values): Return => (yearly(v)
  ? yearlyReturn({ start: v.start!, yearly: v.yearly!, payYears: v.payYears!, back: v.back!, risePct: v.rise!, final: v.final!, years: v.years! })
  : datedReturn([[v.d1, -v.a1!], [v.d2, -v.a2!], [v.d3, -v.a3!], [v.d4, -v.a4!], [v.d5, -v.a5!], [v.dw, v.aw], [v.dr, v.ar]].map(([day, amount]) => ({ day: day!, amount: amount! }))));
const caseOf = (v: Values, r: Return) => (yearly(v) ? `${short(r.paid)} paid and ${short(r.received)} received over ${yrs(v.years!)}` : `${short(r.paid)} paid from ${sayDay(v.d1!)}, ${short(r.received)} received by ${sayDay(v.dr!)}`);
const slim = { slim: 'list' as const, when: yearly }, on = { half: true, when: dated }, sum = { slim: 'list' as const, when: dated };

const spec: Spec = {
  slug: 'irr-calculator',
  group: 'invest',
  rank: 8,
  name: 'IRR and XIRR',
  h1: 'IRR and XIRR calculator',
  lede: 'Yearly return on any run of payments and receipts.',
  fields: [
    choice('mode', 'When the money moves', 0, [{ value: 0, label: 'Yearly (IRR)' }, { value: 1, label: 'On dates (XIRR)' }], { words: { irr: 0, xirr: 1 } }),
    choice('preset', 'Start from', 1, [{ value: 1, label: 'Endowment' }, { value: 2, label: 'Rental flat' }, { value: 3, label: 'Business' }, { value: 0, label: 'Own' }], { when: yearly, words: { endowment: 1, flat: 2, business: 3, own: 0 } }),
    rupees('start', 'Paid at the start', ENDOWMENT.start, 0, 1000000000, 50000, undefined, slim),
    rupees('yearly', 'Paid every year', ENDOWMENT.yearly, 0, 1000000000, 10000, undefined, slim),
    rupees('back', 'Received every year', ENDOWMENT.back, 0, 1000000000, 10000, undefined, slim),
    rupees('final', 'Received at the end', ENDOWMENT.final, 0, 10000000000, 50000, undefined, slim),
    years('payYears', 'Years you pay', ENDOWMENT.payYears, 1, 40, undefined, { half: true, slim: true, when: yearly }),
    years('years', 'Total years', ENDOWMENT.years, 1, 40, undefined, { half: true, slim: true, when: yearly }),
    date('d1', 'Investment 1 on', DATED.d1, on), date('d2', 'Investment 2 on', DATED.d2, on),
    rupees('a1', 'Investment 1', DATED.a1, 0, 1000000000, 10000, undefined, sum), rupees('a2', 'Investment 2', DATED.a2, 0, 1000000000, 10000, undefined, sum),
    date('d3', 'Investment 3 on', DATED.d3, on), date('dr', 'Redeemed on', DATED.dr, on),
    rupees('a3', 'Investment 3', DATED.a3, 0, 1000000000, 10000, undefined, sum), rupees('ar', 'Redemption value', DATED.ar, 0, 10000000000, 10000, undefined, sum),
    percent('rise', 'Yearly rise in receipts', ENDOWMENT.rise, 0, 30, 1, undefined, { more: true, when: yearly, hint: 'For rent or profit that grows each year.' }),
    date('d4', 'Investment 4 on', dayOf('2025-02-14'), { more: true, ...on }), date('d5', 'Investment 5 on', dayOf('2025-11-03'), { more: true, ...on }),
    rupees('a4', 'Investment 4', 0, 0, 1000000000, 10000, undefined, { more: true, when: dated }), rupees('a5', 'Investment 5', 0, 0, 1000000000, 10000, undefined, { more: true, when: dated }),
    date('dw', 'Dividend or withdrawal on', dayOf('2025-06-30'), { more: true, when: dated }), rupees('aw', 'Dividend or withdrawal', 0, 0, 1000000000, 10000, undefined, { more: true, when: dated }),
  ],
  follow: (v, id) => (id === 'preset' ? READY.find(([k]) => k === v.preset)?.[1] : id in ENDOWMENT ? { preset: READY.find(([, set]) => Object.entries(set).every(([k, x]) => v[k] === x))?.[0] ?? 0 } : undefined),
  compute(v): Result {
    const r = at(v), caseLine = caseOf(v, r), name = yearly(v) ? 'IRR' : 'XIRR';
    if (!(r.paid > 0) || !(r.received > 0)) return none(caseLine, `${name} needs money paid and money received. Enter at least one amount of each.`);
    if (!r.found) return none(caseLine, yearly(v) ? 'No yearly return fits these figures. Check the amounts.' : 'No yearly return fits these figures. Check that the dates differ and the money goes in before it comes out.');
    const rate = r.found.ratePct, up = r.gain >= 0, cash = times(r.multiple);
    return {
      caseLine,
      headline: { label: `${name} a year`, value: pct(rate) },
      figures: [{ label: 'Total invested', value: short(r.paid) }, { label: 'Total received', value: short(r.received) }, { label: up ? 'Net gain' : 'Net loss', value: short(Math.abs(r.gain)), tone: up ? 'good' : 'bad' }, { label: 'Cash multiple', value: `${r.multiple.toFixed(2)}×` }],
      split: up ? [{ label: 'Invested', value: r.paid, shown: short(r.paid) }, { label: 'Gain', value: r.gain, shown: short(r.gain) }] : undefined,
      insight: up ? `You get back ${cash} what you paid, which is ${pct(rate)} a year for the time it was invested.` : `You get back less than you paid, a loss of ${pct(-rate)} a year.`,
      working: [
        { title: 'Money paid and received', lines: up ? [
          { label: 'Total received', value: rs(r.received) }, { op: '−', label: 'Total invested', value: rs(r.paid) }, { op: '=', label: 'Net gain', value: rs(r.gain) },
        ] : [{ label: 'Total invested', value: rs(r.paid) }, { op: '−', label: 'Total received', value: rs(r.received) }, { op: '=', label: 'Net loss', value: rs(-r.gain) }] },
        { title: 'Cash multiple', lines: [{ label: 'Total received', value: rs(r.received) }, { op: '÷', label: 'Total invested', value: rs(r.paid) }, { op: '=', label: 'Cash multiple', note: 'takes no account of time', value: `${r.multiple.toFixed(2)}×` }] },
        { title: `${name}, proved`, lines: [
          { label: 'Total invested', value: rs(r.paid) },
          { op: up ? '+' : '−', label: up ? 'Growth' : 'Loss', note: `at ${pct(rate)} a year on the balance`, value: rs(Math.abs(r.gain)) },
          { op: '−', label: 'Total received', value: rs(r.received) },
          { op: '=', label: 'Balance left at the end', note: `the ${name} is the rate that leaves nothing`, value: rs(0) },
        ] },
      ],
      years: {
        title: yearly(v) ? 'Cash flows by year' : 'Cash flows by calendar year',
        head: ['Year', 'Invested (₹)', 'Growth (₹)', 'Received (₹)', 'Balance (₹)'],
        partLabels: ['Invested', 'Received'],
        ledger: { balance: 3, plus: [0, 1], minus: [2], open: '0' },
        rows: r.years.map((y) => ({ label: y.label, cells: [y.paid, y.growth, y.received, y.balance].map(plain), parts: [y.paid, y.received] })),
        foot: ['All years', plain(r.paid), plain(r.gain), plain(r.received), '0'],
      },
    };
  },
  title: () => 'IRR and XIRR Calculator: Yearly Return on Any Cash Flow',
  description: (r) => `${r.caseLine} is ${r.headline.label.startsWith('X') ? 'an XIRR' : 'an IRR'} of ${r.headline.value} a year. Work out the return on a policy, a flat, a business or an irregular SIP.`,
  capsule: (r, v) => `${yearly(v) ? 'IRR is the one yearly rate at which everything you paid grows to exactly what you received' : 'XIRR is the yearly return on payments made on irregular dates, with each amount counted from its own day'}. ${short(at(v).paid)} paid and ${short(at(v).received)} received ${yearly(v) ? `over ${yrs(v.years!)}` : `by ${sayDay(v.dr!)}`} is ${yearly(v) ? 'an IRR' : 'an XIRR'} of ${r.headline.value} a year. The money came back ${times(at(v).multiple)} over, but timing decides the yearly return.`,
  quick() {
    const row = (name: string, set: Values) => { const v = { ...START, ...set }, r = at(v); return { cells: [name, plain(r.paid), plain(r.received), r.multiple.toFixed(2), r.found!.ratePct.toFixed(2)], set }; };
    return {
      caption: 'IRR and XIRR on common investments',
      head: ['Investment', 'Paid (₹)', 'Received (₹)', 'Cash multiple (×)', 'Yearly return (%)'],
      rows: [
        row('Endowment policy, 20 years', { mode: 0, preset: 1, ...ENDOWMENT }), row('PPF, 15 years', { mode: 0, preset: 0, ...PPF_CASE }), row('Rental flat, 10 years', { mode: 0, preset: 2, ...FLAT }),
        row('Small business, 5 years', { mode: 0, preset: 3, ...BUSINESS }), row('Equity SIP, irregular dates', { mode: 1, ...DATED }),
      ],
      bar: -1,
      note: `Example cases. Only the PPF rate of ${pct(PPF)} is an official one. Tap a row to load its payments and receipts.`,
    };
  },
  conventions: [
    'In the yearly tab, payments fall at the start of a year and receipts at the end. The first payment is on day one.',
    'In the dated tab, a year is counted as 365 days, as spreadsheet XIRR functions do.',
    'The result is before tax. Enter receipts after tax, brokerage and charges to get your own post-tax return.',
    'If the money changes direction more than once, more than one rate can fit. The page shows the one nearest an ordinary return.',
  ],
  checked: '2026-12-28',
  related: ['insurance-policy-return-calculator', 'cagr-calculator', 'sip-calculator', 'real-return-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} a year`,
};
const START: Values = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
export default spec;
