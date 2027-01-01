import type { Result, Spec, Values } from '../kit/types';
import { FEE_GST_PCT as GST, aprOf } from '../../engine/apr';
import { sources as LENDING_READ } from '../../engine/data/lending.json';
import { nbfc as NBFC } from '../../engine/data/loans.json';
import { pct, rs, short, yrs } from '../kit/format';
import { choice, percent, rupees, years } from '../kit/parts';
import { none } from '../kit/lending';

const at = (v: Values, set: Values = {}) => { const x = { ...v, ...set }; return aprOf({ amount: x.amount!, ratePct: x.rate!, months: x.years! * 12, flat: x.kind === 1, feePct: x.fee!, fee: x.feeRs!, gstPct: GST, other: x.other! }); };
const feeSaid = (v: Values) => (v.feeRs! > 0 ? `${rs(v.feeRs!)} fee` : v.fee! > 0 ? `${pct(v.fee!)} fee` : 'no fee');

const spec: Spec = {
  slug: 'apr-calculator',
  group: 'loans',
  rank: 10,
  name: 'Loan APR',
  h1: 'APR calculator: true cost of a loan with fees',
  lede: 'Interest rate, processing fee and GST in one yearly rate.',
  fields: [
    rupees('amount', 'Loan amount', 500000, 10000, 500000000, 50000, [100000, 300000, 500000, 1000000]),
    percent('rate', 'Interest rate', 10.5, 0, 48, 0.25, [9.5, 10.5, 12, 14], { half: true }),
    years('years', 'Loan tenure', 3, 1, 30, [1, 2, 3, 5], { half: true }),
    percent('fee', 'Processing fee, before GST', 2, 0, 10, 0.25, [0, 1, 2, 3], { hint: `${GST}% GST is added to the fee.` }),
    rupees('feeRs', 'Processing fee as a fixed amount', 0, 0, 5000000, 500, undefined, { more: true, hint: `Used in place of the percentage when above ₹0. ${GST}% GST is added.` }),
    rupees('other', 'Other upfront charges', 0, 0, 5000000, 500, undefined, { more: true, hint: 'Insurance, documentation, valuation and legal charges, as billed.' }),
    choice('how', 'How the charges are paid', 0, [{ value: 0, label: 'Deducted from the loan' }, { value: 1, label: 'Paid upfront' }], { more: true, words: { deducted: 0, upfront: 1 } }),
    choice('kind', 'Type of rate quoted', 0, [{ value: 0, label: 'Reducing balance' }, { value: 1, label: 'Flat' }], { more: true, words: { reducing: 0, flat: 1 } }),
  ],
  compute(v): Result {
    const flat = v.kind === 1, caseLine = `${short(v.amount!)} at ${pct(v.rate!)}${flat ? ' flat' : ''} over ${yrs(v.years!)}, ${feeSaid(v)}${v.other! > 0 ? `, ${rs(v.other!)} other charges` : ''}`, a = at(v);
    if (!a) return none(caseLine, 'The charges are too high for this loan amount. Check the fee and other charges.');
    const months = v.years! * 12, terms = [...new Set([1, 3, 5, v.years!])].sort((p, q) => p - q), upfront = v.how === 1;
    return {
      caseLine,
      headline: { label: 'True yearly cost (APR)', brief: 'APR', value: `${a.aprPct.toFixed(2)}%` },
      figures: [
        { label: flat ? 'APR above the flat rate' : 'APR above the stated rate', value: `+${a.spread.toFixed(2)}%`, ...(a.spread > 0 ? { tone: 'bad' as const } : {}) },
        upfront ? { label: 'Paid from your pocket', value: rs(a.charges) } : { label: 'Net amount credited', value: rs(a.net) },
        { label: 'Fees with GST', value: rs(a.charges) }, { label: 'Total cost of credit', value: rs(a.cost) },
      ].filter((f, i) => !(upfront && i === 2)).concat(upfront ? [{ label: 'Monthly EMI', value: rs(a.emi) }] : []),
      split: [{ label: 'Interest', value: a.interest, shown: short(a.interest) }, { label: 'Fees with GST', value: a.charges, shown: short(a.charges) }],
      insight: a.charges > 0 ? upfront ? `You pay ${rs(a.charges)} of fees on top of the interest, so the APR is higher than the rate.` : `You repay ${short(v.amount!)} with interest but receive only ${short(a.net)}, so the APR is higher.` : flat ? `With no fees, the APR is the flat rate turned into a reducing-balance rate.` : 'With no fees, the APR is the same as the interest rate.',
      working: [
        { title: 'Fees and GST', lines: [
          { label: 'Processing fee', note: v.feeRs! > 0 ? 'fixed amount' : `${pct(v.fee!)} of the loan`, value: rs(a.fee) },
          { op: '+', label: 'GST on the fee', note: `${GST}%`, value: rs(a.gst) },
          ...(a.other ? [{ op: '+' as const, label: 'Other upfront charges', value: rs(a.other) }] : []),
          { op: '=', label: 'Fees with GST', value: rs(a.charges) },
        ] },
        { title: upfront ? 'Loan less what you pay upfront' : 'Net amount credited', lines: [
          { label: 'Loan amount', value: rs(v.amount!) }, { op: '−', label: 'Fees with GST', value: rs(a.charges) }, { op: '=', label: upfront ? 'Net money received' : 'Net amount credited', value: rs(a.net) },
        ] },
        { title: 'Effective APR', lines: [
          { label: 'EMI before rounding', note: `on ${short(v.amount!)} for ${months} months`, value: `₹${a.exact.toFixed(2).replace(/\B(?=(\d\d)*\d{3}\.)/g, ',')}` },
          { op: '÷', label: 'Net money received', value: rs(a.net) },
          { op: '=', label: 'Monthly rate that repays it', value: `${(a.aprPct / 12).toFixed(4)}%` },
          { op: '×', label: 'Months in a year', value: '12' },
          { op: '=', label: 'APR', value: `${a.aprPct.toFixed(2)}%` },
        ] },
        { title: 'Total cost of credit', lines: [
          { label: 'Total interest', value: rs(a.interest) }, { op: '+', label: 'Fees with GST', value: rs(a.charges) }, { op: '=', label: 'Total cost of credit', value: rs(a.cost) },
        ] },
      ],
      bars: {
        title: 'Same fee, different tenures',
        rows: [{ name: flat ? 'Flat rate quoted' : 'Stated rate', value: v.rate!, shown: pct(v.rate!) }, ...terms.map((y) => { const t = at(v, { years: y })!; return { name: `APR over ${yrs(y)}`, value: t.aprPct, shown: `${t.aprPct.toFixed(2)}%`, lit: y === v.years }; })],
        ledger: { title: 'Total repayment', rows: [{ name: 'Loan amount', shown: rs(v.amount!) }, { name: 'Total interest', shown: rs(a.interest) }, { name: 'Fees with GST', shown: rs(a.charges) }, { name: 'Total paid', shown: rs(a.paid), total: true }] },
      },
    };
  },
  title: () => 'APR Calculator: True Loan Cost with Processing Fee & GST',
  description: (r) => `${r.caseLine}: the true yearly cost is ${r.headline.value} APR. Add fees and GST to compare loans as RBI's KFS does.`,
  quick(v) {
    const other = v.other! || 5000, TERMS = [1, 3, 5];
    return {
      caption: `APR on ${short(v.amount!)} at ${pct(v.rate!)}${v.kind === 1 ? ' flat' : ''}, by fee and tenure`,
      head: ['Processing fee', ...TERMS.map((y) => `Over ${yrs(y)} (%)`)],
      rows: [1, 2, 3, 4].map((fee) => {
        const on = TERMS.map((y) => at(v, { fee, feeRs: 0, other, years: y }));
        return { cells: [`${fee}% fee`, ...on.map((a) => (a ? a.aprPct.toFixed(2) : '–'))], sets: on.map((a, i) => (a ? { fee, feeRs: 0, other, years: TERMS[i]! } : undefined)) };
      }),
      note: `Each fee has ${GST}% GST added, plus ${rs(other)} of other upfront charges. Tap a figure to load that fee, tenure and charge.`,
    };
  },
  conventions: [
    'APR is the monthly rate that repays the net money received, multiplied by 12, on the EMI before it is rounded. This is the method in RBI\'s own illustration.',
    `GST is taken at ${GST}% of the processing fee. Other charges are entered as billed, with any GST already in them.`,
    'The APR is the same whether the charges are deducted from the loan or paid upfront on the same day. Only the amount credited differs.',
    'Late-payment and foreclosure charges depend on what you do later, so they are not part of the APR.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks (Responsible Business Conduct) Directions, 2025, paragraph 348 (the Key Facts Statement: what the APR counts, with a worked example; first issued as RBI/2024-25/18 of 15 April 2024)', href: LENDING_READ.kfs.url, date: LENDING_READ.kfs.read },
    { label: 'RBI, NBFCs including housing finance companies (Responsible Business Conduct) Directions, 2025, paragraph 29 (the same rule on the Key Facts Statement)', href: NBFC.url, date: NBFC.read },
  ],
  checked: '2026-12-28',
  related: ['loan-offer-comparison-calculator', 'flat-vs-reducing-rate-calculator', 'personal-loan-emi-calculator', 'home-loan-balance-transfer-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} APR`,
};
export default spec;
