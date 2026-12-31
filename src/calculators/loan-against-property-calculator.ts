import type { Result, Spec, Values } from '../kit/types';
import { LENDING, incomeFor, propertyLoan, type Property } from '../../engine/borrowing';
import { sources as LENDING_READ } from '../../engine/data/lending.json';
import { emiLoan } from '../../engine/loans';
import { an, pct, rs, short, yrs } from '../kit/format';
import { choice, percent, rupees, years } from '../kit/parts';
import { CHOOSE, bridge, incomeRule, loanYears, noRoom, none, plain } from '../kit/lending';

const F = LENDING.foir.property, KINDS: Property[] = ['home', 'shop', 'plot'], NAMES = ['home', 'commercial property', 'residential plot'];
const ltvOf = (v: Values, kind = v.kind!) => v.ltv! || LENDING.propertyLtv[KINDS[kind]!];
const asked = (v: Values) => ({ income: v.income!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, months: v.years! * 12, value: v.value!, ltvPct: ltvOf(v), wanted: v.want! });

const spec: Spec = {
  slug: 'loan-against-property-calculator',
  group: 'loans',
  rank: 9,
  name: 'Loan against property',
  h1: 'Loan against property and plot loan calculator',
  lede: 'Maximum loan by property value and income.',
  fields: [
    choice('kind', 'Property type', 0, [{ value: 0, label: 'Residential' }, { value: 1, label: 'Commercial' }, { value: 2, label: 'Plot' }], { words: { home: 0, residential: 0, shop: 1, commercial: 1, plot: 2 } }),
    rupees('value', 'Property market value', 10000000, 500000, 1000000000, 100000, [5000000, 7500000, 10000000, 20000000]),
    rupees('income', 'Net monthly income', 150000, 10000, 50000000, 5000, [75000, 100000, 150000, 250000]),
    years('years', 'Loan tenure', 15, 1, 20, [5, 10, 15, 20]),
    percent('rate', 'Interest rate', 9.75, 1, 30, 0.05, [9, 9.75, 10.5, 12], { more: true }),
    rupees('other', 'Existing monthly EMIs', 0, 0, 5000000, 1000, undefined, { more: true }),
    percent('ltv', 'Your lender\'s LTV limit', 0, 0, 90, 1, undefined, { more: true, hint: `Leave at 0 to use ${LENDING.propertyLtv.home}% for a home, ${LENDING.propertyLtv.shop}% for commercial property and ${LENDING.propertyLtv.plot}% for a plot.` }),
    percent('foir', 'FOIR: share of income for all EMIs', F.value, F.min, F.max, 5, [40, 50, 60], { more: true, hint: 'Fixed obligation to income ratio. Each lender sets its own.' }),
    rupees('want', 'Loan you need', 0, 0, 1000000000, 100000, undefined, { more: true, hint: 'Optional. Enter it to see the shortfall and how to close it.' }),
  ],
  compute(v): Result {
    const x = asked(v), what = NAMES[v.kind!]!, caseLine = `${short(v.value!)} ${what}, ${rs(v.income!)} per month income, ${yrs(v.years!)}`, p = propertyLoan(x);
    if (!p) return none(caseLine, 'These figures do not make a case. Check the property value and the income.');
    if (p.room <= 0) return none(caseLine, noRoom('Banks and NBFCs', v.foir!, p.share, v.other!));
    if (p.eligible <= 0 || !p.schedule) return none(caseLine, noRoom('Banks and NBFCs', v.foir!, p.share, v.other!));
    const g = p.gap, s = p.schedule, income = p.sets === 'income';
    return {
      caseLine,
      headline: { label: `Eligible loan (limited by ${income ? 'income' : 'LTV'})`, brief: 'Eligible loan', value: short(p.eligible) },
      figures: g ? [
        { label: 'Loan required', value: short(g.needed) }, { label: 'Eligibility shortfall', value: short(g.shortfall), tone: 'bad' },
        ...(g.emiGap > 0 ? [{ label: 'Monthly EMI gap', value: rs(g.emiGap) }, { label: 'Extra income needed', value: `${rs(g.extraIncome)}/month` }]
          : [{ label: 'Property value needed', value: short(p.valueNeeded ?? v.value!) }, { label: 'Monthly EMI', value: rs(s.first) }]),
      ] : [
        { label: 'Monthly EMI', value: rs(s.first) }, { label: 'Total interest', value: short(s.interest) }, { label: 'Total payable', value: short(p.eligible + s.interest) },
        income ? { label: 'Property limit (LTV)', value: short(p.byValue) } : { label: 'Income limit (FOIR)', value: short(p.loan) },
      ],
      split: g ? [{ label: 'Eligible loan', value: p.eligible, shown: short(p.eligible) }, { label: 'Shortfall', value: g.shortfall, shown: short(g.shortfall) }]
        : [{ label: 'Loan', value: p.eligible, shown: short(p.eligible) }, { label: 'Total interest', value: s.interest, shown: short(s.interest) }],
      insight: g ? g.emiGap > 0 ? `Your income supports an EMI of ${rs(p.room)}. ${an(short(g.target), 'A')} loan needs ${rs(g.emiNeeded)}.` : `The property limits the loan to ${short(p.byValue)}, ${pct(x.ltvPct)} of its value. More income would not raise it.`
        : v.want! > 0 ? `You qualify for the ${short(v.want!)} you need.`
        : income ? `The property would support ${short(p.byValue)}, but your income supports only ${short(p.eligible)}.` : `Your income supports ${short(p.loan)}, but the lender stops at ${pct(x.ltvPct)} of the property's value.`,
      working: [
        { title: 'Property limit (LTV)', lines: [
          { label: 'Property market value', value: rs(v.value!) }, { op: '×', label: 'Loan-to-value ratio', note: v.ltv! > 0 ? 'your lender\'s limit' : `typical for a ${what}`, value: pct(x.ltvPct) },
          { op: '=', label: 'Property limit (LTV)', note: 'rounded down to the thousand', value: rs(p.byValue) },
        ] },
        { title: 'Income limit (FOIR)', lines: [
          { label: 'Net monthly income', value: rs(v.income!) },
          { op: '×', label: 'FOIR', value: pct(v.foir!) },
          { op: '=', label: 'Max EMI for all loans', value: rs(p.share) },
          { op: '−', label: 'Existing EMIs', value: rs(v.other!) },
          { op: '=', label: 'Available EMI capacity', value: rs(p.room) },
          { op: '×', label: 'Loan per ₹1 of EMI', note: `${pct(v.rate!)} per year over ${yrs(v.years!)}`, value: p.perRupee.toFixed(4) },
          { op: '=', label: 'Income limit (FOIR)', note: 'rounded down to the thousand', value: rs(p.loan) },
        ] },
        { title: 'Eligible loan amount', lines: [
          { label: 'Property limit (LTV)', value: rs(p.byValue) }, { label: 'Income limit (FOIR)', value: rs(p.loan) },
          { op: '=', label: 'Eligible loan amount', note: 'the lower of the two', value: rs(p.eligible) },
          ...(g ? [{ label: 'Loan required', value: rs(g.needed) }, { op: '−' as const, label: 'Eligible loan amount', value: rs(p.eligible) }, { op: '=' as const, label: 'Eligibility shortfall', value: rs(g.shortfall) }] : []),
        ] },
        { title: 'Total repayment', lines: [
          { label: 'Loan', value: rs(p.eligible) }, { op: '+', label: 'Interest', note: `EMI of ${rs(s.first)}`, value: rs(s.interest) }, { op: '=', label: 'Total payable', value: rs(p.eligible + s.interest) },
        ] },
      ],
      years: loanYears(p.eligible, s),
    };
  },
  gap(v) {
    const x = asked(v), p = propertyLoan(x), g = p?.gap;
    if (!p || !g || p.eligible <= 0) return '';
    const rest = g.needed - g.target;
    const why = p.sets === 'income' ? `${incomeRule('Banks and NBFCs', v.foir!, v.other!)} ${short(p.eligible)}${p.byValue > p.eligible ? `, although this property would support ${short(p.byValue)}` : ''}.`
      : `Banks and NBFCs lend only a part of a property's market value (${pct(x.ltvPct)} here), so that a sale still covers the loan if prices fall. This limits your loan to ${short(p.eligible)}${p.loan > p.eligible ? `, although your income supports ${short(p.loan)}` : ''}.`;
    return bridge(short(g.shortfall), `${why} You need ${short(g.needed)}, ${CHOOSE}`, [
      p.valueNeeded ? ['Offer more property', `${short(p.valueNeeded - v.value!)} more value`, `Property worth ${short(p.valueNeeded)} in all supports ${short(g.needed)} at ${pct(x.ltvPct)} LTV${g.emiGap > 0 ? ', if your income supports the EMI' : ''}.`]
        : ['Offer more property', 'Not needed', `This property already supports ${short(p.byValue)}, so more property would not raise the loan. Your income sets the limit here.`],
      g.emiGap > 0 ? ['Add an earning co-applicant', `${rs(g.extraIncome)}/month`, `The lender adds a co-applicant's income to yours. With at least this much more, together you qualify for ${short(g.target)} at ${pct(v.foir!)} FOIR.${rest > 0 ? ` This property supports no more than that, so the other ${short(rest)} needs more property or your own funds.` : ''}`]
        : ['Add an earning co-applicant', 'Not needed for income', `Your income already supports ${short(p.loan)}, so more income would not raise the loan. The property's value sets the limit here.`],
      ['Borrow less', short(p.eligible), `This is the largest loan that your income and the property both support, with an EMI of ${rs(p.schedule!.first)}.`],
    ]);
  },
  title: () => 'Loan Against Property (LAP) & Plot Loan Calculator',
  description: (r) => `${an(r.caseLine.split(',')[0]!.replace(/^₹/, '₹'), 'A')} can support a loan of up to ${r.headline.value} over ${r.caseLine.split(', ')[2]}. Check the LTV limit, the income limit, the EMI and total interest.`,
  quick(v) {
    const on = (value: number, kind: number) => {
      const loan = Math.floor((value * ltvOf(v, kind)) / 100 / 1000 + 1e-9) * 1000, emi = emiLoan({ amount: loan, ratePct: v.rate!, months: v.years! * 12 })?.first ?? 0;
      return { loan, emi, income: Math.max(10000, Math.ceil(incomeFor(emi, v.foir!, v.other!) / 1000) * 1000) };
    };
    return {
      caption: `Loan, EMI and income needed by property value`,
      head: ['Property value', `Home, ${ltvOf(v, 0)}%: loan (₹)`, 'EMI (₹)', 'Income needed (₹)', `Commercial, ${ltvOf(v, 1)}%: loan (₹)`, 'EMI (₹)', 'Income needed (₹)'],
      rows: [4000000, 7500000, 10000000, 20000000, 50000000].map((value) => {
        const h = on(value, 0), c = on(value, 1), mine = on(value, v.kind!);
        return { cells: [short(value), ...[h.loan, h.emi, h.income, c.loan, c.emi, c.income].map(plain)], ...(mine.loan > 0 ? { set: { value, income: mine.income } } : {}) };
      }),
      bar: 0,
      note: `At ${pct(v.rate!)} over ${yrs(v.years!)} and ${pct(v.foir!)} FOIR${v.other! > 0 ? `, with existing EMIs of ${rs(v.other!)}` : ''}. Tap a value to load it with the income it needs.`,
    };
  },
  conventions: [
    `LTV opens at ${LENDING.propertyLtv.home}% for a home, ${LENDING.propertyLtv.shop}% for commercial property and ${LENDING.propertyLtv.plot}% for a residential plot. These are indicative: each bank fixes its own margins.`,
    'Market value is the lender\'s valuer\'s figure, which is often below the asking price.',
    `FOIR opens at ${pct(F.value)}, also a lender practice. For business income, lenders use the average of past tax returns.`,
    'The loan is rounded down to the thousand. Stamp duty on the mortgage, legal and valuation charges are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 88 and 90 (each bank\'s own policy on real estate loans, and loans to buy a plot)', href: LENDING_READ.realEstate.url, date: LENDING_READ.realEstate.read },
  ],
  checked: '2026-12-28',
  related: ['home-loan-balance-transfer-calculator', 'apr-calculator', 'gold-loan-calculator', 'dscr-calculator'],
  card: (r) => `${r.caseLine.split(', ').slice(0, 1)}: a loan of ${r.headline.value}`,
};
export default spec;
