import type { Result, Spec, Values } from '../kit/types';
import { READING, dscr } from '../../engine/dscr';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years, number } from '../kit/parts';
import { none, plain } from '../kit/lending';

const T = READING.target, x2 = (n: number) => `${(Math.floor(n * 100 + 1e-9) / 100).toFixed(2)}×`;
const at = (v: Values, set: Values = {}) => { const x = { ...v, ...set }; return dscr({ profit: x.profit!, depreciation: x.depreciation!, interest: x.interest!, repay: x.repay!, loan: x.loan!, ratePct: x.rate!, months: x.years! * 12, target: x.target! }); };
const SAYS: Record<string, string> = { Shortfall: 'cash does not cover the payments', Tight: 'little room if income falls', Acceptable: 'within the usual benchmark', Comfortable: 'room to spare after every payment' };

const spec: Spec = {
  slug: 'dscr-calculator',
  group: 'loans',
  rank: 11,
  name: 'DSCR and business loan',
  h1: 'DSCR calculator for a business loan',
  lede: 'A one-year check of cash against loan payments.',
  fields: [
    rupees('profit', 'Net profit after tax a year', 1800000, 0, 10000000000, 100000, [1000000, 1800000, 3000000, 5000000]),
    rupees('depreciation', 'Depreciation a year', 300000, 0, 10000000000, 50000, undefined, { slim: 'list' }),
    rupees('interest', 'Term loan interest a year', 250000, 0, 10000000000, 10000, undefined, { slim: 'list' }),
    rupees('repay', 'Existing repayments a year', 600000, 0, 10000000000, 10000, undefined, { slim: 'list' }),
    rupees('loan', 'Proposed new loan', 4000000, 0, 10000000000, 100000, [2000000, 4000000, 6000000, 10000000]),
    percent('rate', 'Proposed loan rate', 11.5, 1, 30, 0.25, [10, 11.5, 13, 15], { more: true, half: true }),
    years('years', 'Proposed tenure', 7, 1, 20, [3, 5, 7, 10], { more: true, half: true }),
    number('target', 'Target DSCR', T.value, T.min, T.max, 0.05, '×', [1.15, 1.25, 1.35, 1.5], { more: true, hint: 'The lender\'s benchmark. 1.25× is common; ask your bank for its own.' }),
  ],
  compute(v): Result {
    const caseLine = `${short(v.profit! + v.depreciation! + v.interest!)} of cash a year, ${short(v.loan!)} new loan over ${yrs(v.years!)}`, d = at(v);
    if (!d) return none(caseLine, 'These figures do not make a case. Check the loan and its tenure.');
    if (d.ratio === undefined) return none(caseLine, 'DSCR needs a loan payment to compare with. Enter existing repayments or a new loan.');
    const status = d.status!, meets = d.ratio >= v.target! - 1e-9, aim = `${v.target!.toFixed(2)}×`;
    return {
      caseLine,
      headline: { label: 'DSCR for the year', brief: 'DSCR', value: x2(d.ratio) },
      figures: [
        { label: 'Usual bank reading', value: status, ...(status === 'Shortfall' || status === 'Tight' ? { tone: 'bad' as const } : { tone: 'good' as const }) },
        { label: 'Cash available for debt', value: short(d.cash) }, { label: 'Loan payments in the year', value: short(d.due) },
        { label: `Largest new loan at ${aim}`, value: d.most > 0 ? short(d.most) : 'None' },
      ],
      insight: v.interest! > v.repay! ? 'Existing repayments are lower than the interest on those loans. Check both figures.'
        : meets ? `After every loan payment, ${short(d.left)} of the year's cash is left.`
        : d.left < 0 ? `The year's cash falls ${short(-d.left)} short of the loan payments.` : d.most > 0 ? `To reach ${aim}, limit the new loan to ${short(d.most)}.` : `Existing repayments alone take the DSCR below ${aim}.`,
      working: [
        { title: 'Cash available for debt service', lines: [
          { label: 'Net profit after tax', value: rs(v.profit!) }, { op: '+', label: 'Depreciation', note: 'a cost with no cash paid', value: rs(v.depreciation!) }, { op: '+', label: 'Interest on term loans', note: 'already deducted from profit', value: rs(v.interest!) },
          { op: '=', label: 'Cash available', value: rs(d.cash) },
        ] },
        { title: 'Loan payments in the year', lines: [
          { label: 'New loan, 12 EMIs', note: v.loan! > 0 ? `${rs(d.emi)} a month at ${pct(v.rate!)}` : undefined, value: rs(d.newYearly) }, { op: '+', label: 'Existing repayments', value: rs(v.repay!) }, { op: '=', label: 'Total loan payments', value: rs(d.due) },
        ] },
        { title: 'DSCR', lines: [{ label: 'Cash available', value: rs(d.cash) }, { op: '÷', label: 'Total loan payments', value: rs(d.due) }, { op: '=', label: 'DSCR', note: 'rounded down to two decimals', value: x2(d.ratio) }] },
        ...(d.room > 0 ? [{ title: `Largest new loan at ${aim}`, lines: [
          { label: 'Cash available', value: rs(d.cash) }, { op: '÷' as const, label: 'Target DSCR', value: aim }, { op: '=' as const, label: 'Payments that cash can cover', value: rs(d.cash / v.target!) },
          { op: '−' as const, label: 'Existing repayments', value: rs(v.repay!) }, { op: '=' as const, label: 'Room for new EMIs a year', value: rs(Math.round(d.cash / v.target!) - v.repay!) },
          { op: '=' as const, label: 'Largest new loan', note: `${pct(v.rate!)} over ${yrs(v.years!)}, rounded down`, value: rs(d.most) },
        ] }] : []),
      ],
      bars: {
        title: 'Cash against loan payments',
        rows: [{ name: 'Cash available', value: d.cash, shown: short(d.cash), lit: true }, { name: 'Existing repayments', value: v.repay!, shown: short(v.repay!) }, { name: 'New loan, 12 EMIs', value: d.newYearly, shown: short(d.newYearly) }],
        scale: { title: `DSCR on a scale of 0 to ${READING.scaleTo}×`, end: READING.scaleTo, at: { name: 'Your DSCR', value: d.ratio, shown: x2(d.ratio) }, to: { name: 'Target for sanction', value: v.target!, shown: aim } },
        ledger: { title: 'Cash after loan payments', rows: [{ name: 'Cash available', shown: rs(d.cash) }, { name: 'Total loan payments', shown: rs(d.due) }, { name: d.left < 0 ? 'Shortfall' : 'Cash left', shown: rs(Math.abs(d.left)), total: true }] },
      },
    };
  },
  title: () => 'DSCR Calculator: Formula, Ratio & Business Loan Size',
  description: (r) => `${r.caseLine}: a DSCR of ${r.headline.value}, read as ${r.figures[0]!.value.toLowerCase()}. See the largest loan your cash supports.`,
  capsule: (r, v) => `DSCR, the debt service coverage ratio, is a year's cash divided by the loan payments due in that year. With ${short(at(v)!.cash)} of cash and ${short(at(v)!.due)} of payments, including a new ${short(v.loan!)} loan, the DSCR is ${r.headline.value}. Banks usually look for ${v.target!.toFixed(2)}× or more. ${at(v)!.most > 0 ? `At that level, this business can support a new loan of ${r.figures[3]!.value}.` : 'Existing repayments leave no room for a new loan at that level.'}`,
  quick(v) {
    const names = READING.bands, floor = (ratio: number) => at(v, { target: ratio, loan: 0 })?.most ?? 0;
    const levels: [string, number, string][] = [['2.00× and above', 2, 'Comfortable'], ['1.50× to 1.99×', names[3]!.from, names[3]!.name], ['1.25× to 1.49×', names[2]!.from, names[2]!.name], ['1.00× to 1.24×', names[1]!.from, names[1]!.name]];
    const top = floor(1);
    return {
      caption: 'DSCR benchmarks and the largest new loan at each',
      head: ['DSCR', 'Largest new loan (₹)', 'Usual bank reading'],
      rows: [
        ...levels.map(([name, ratio, says]) => { const loan = floor(ratio); return { cells: [name, plain(loan), `${says}: ${SAYS[says]}`], ...(loan <= 1e10 && at(v, { loan })?.ratio !== undefined ? { set: { loan } } : {}) }; }),
        { cells: ['Below 1.00×', `Above ${plain(top)}`, `Shortfall: ${SAYS.Shortfall}`] },
      ],
      bar: -1,
      note: `Loans at ${pct(v.rate!)} over ${yrs(v.years!)}, on your cash and existing repayments. The readings are common practice, not a rule. Tap a row to load its loan.`,
    };
  },
  conventions: [
    'One year is checked, with a full 12 EMIs on the new loan. A moratorium or a part-year is not considered.',
    'Existing repayments are principal and interest together, so the interest on those loans is added back to the cash. Interest on cash credit is not added back.',
    `The benchmarks are indicative. Banks commonly look for ${T.value.toFixed(2)}×, and each sets its own.`,
    'Profit after tax is used as entered. The interest on the new loan would lower it in the first year, so test a lower profit too.',
  ],
  aside: { says: 'Need a year-by-year DSCR statement with moratorium, existing loan schedules, and lowest-year bank checks?', does: 'Build a bank-ready DSCR statement at ArthaGanit', href: 'https://arthaganit.com/dscr/' },
  checked: '2026-12-28',
  related: ['apr-calculator', 'emi-calculator', 'loan-against-property-calculator', 'loan-amount-calculator'],
  card: (r) => `${r.caseLine}: DSCR ${r.headline.value}`,
};
export default spec;
