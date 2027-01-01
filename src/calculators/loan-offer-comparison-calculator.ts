import type { Field, Line, Result, Spec, Values } from '../kit/types';
import { FEE_GST_PCT as GST } from '../../engine/apr';
import { compareOffers, costAt, type Compared, type OfferIn } from '../../engine/loan-offers';
import { sources as LENDING_READ } from '../../engine/data/lending.json';
import { nbfc as NBFC } from '../../engine/data/loans.json';
import { pct, rs, short, span, yrs } from '../kit/format';
import { choice, number, percent, rupees, years } from '../kit/parts';
import { none, plain } from '../kit/lending';

/** The four offers a reader can set side by side, and what each opens at: rate, fee, other charges. */
const OPEN: [name: string, rate: number, fee: number, other: number][] = [['A', 8.45, 0.5, 25000], ['B', 8.65, 0, 5000], ['C', 8.55, 0.25, 10000], ['D', 8.75, 0, 0]];
const NAMES = OPEN.map(([n]) => n), offer = (i: number) => `Offer ${NAMES[i]}`;
const joined = (at: number[]) => { const all = at.map((i) => NAMES[i]!); return all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`; };
/** Offer A runs for the loan tenure; the others too, unless "Different" is chosen under More options. */
const tenure = (v: Values, i: number) => (i > 0 && v.own === 1 ? v[`years${NAMES[i]}`]! : v.years!);
const quotes = (v: Values): OfferIn[] => NAMES.slice(0, v.count).map((n, i) => ({ ratePct: v[`rate${n}`]!, feePct: v[`fee${n}`]!, other: v[`other${n}`]!, months: tenure(v, i) * 12 }));
const compared = (v: Values): Compared | undefined => compareOffers(v.amount!, quotes(v));
const apr = (x: number) => `${x.toFixed(2)}%`;

const lines = OPEN.flatMap(([n, rate, fee, other], i): Field[] => {
  const row = `Offer ${n}`, on = i > 1 ? { when: (v: Values) => v.count! > i } : {};
  return [
    percent(`rate${n}`, `${row} interest rate`, rate, 0, 48, 0.05, undefined, { cell: { row, col: 'Rate p.a.' }, ...on }),
    percent(`fee${n}`, `${row} processing fee`, fee, 0, 10, 0.05, undefined, { cell: { row, col: 'Fee' }, ...on }),
    rupees(`other${n}`, `${row} other charges`, other, 0, 5000000, 500, undefined, { cell: { row, col: 'Other charges' }, ...on }),
  ];
});

const spec: Spec = {
  slug: 'loan-offer-comparison-calculator',
  group: 'loans',
  rank: 5,
  name: 'Loan offer comparison',
  h1: 'Loan offer comparison calculator',
  lede: 'Compare 2 to 4 quotes by true APR, total cost and break-even.',
  fields: [
    rupees('amount', 'Loan amount', 4000000, 50000, 500000000, 100000, [1000000, 2500000, 4000000, 7500000]),
    years('years', 'Loan tenure', 20, 1, 30, [5, 10, 15, 20]),
    ...lines,
    number('count', 'Offers compared', 2, 2, 4, 1, '', undefined, { adds: ['Offer C', 'Offer D'], hint: `Fee is a share of the loan, and ${GST}% GST is added to it. Other charges are legal, valuation and insurance, as billed.` }),
    choice('how', 'How the charges are paid', 0, [{ value: 0, label: 'Deducted from the loan' }, { value: 1, label: 'Paid upfront' }], { more: true, words: { deducted: 0, upfront: 1 } }),
    choice('own', 'Tenure of the offers', 0, [{ value: 0, label: 'Same for all' }, { value: 1, label: 'Different' }], { more: true, words: { same: 0, different: 1 } }),
    ...NAMES.slice(1).map((n, i) => years(`years${n}`, `Offer ${n} tenure`, 20, 1, 30, [10, 15, 20, 25], { more: true, when: (v) => v.own === 1 && v.count! > i + 1, ...(i ? {} : { hint: 'Offer A uses the loan tenure entered above.' }) })),
  ],
  // Tenures set apart start from the one they shared, when it is the reader who parts them.
  follow: (v, id, byHand) => (id === 'own' && byHand && v.own === 1 ? { yearsB: v.years!, yearsC: v.years!, yearsD: v.years! } : undefined),
  compute(v): Result {
    const n = v.count!, caseLine = `${short(v.amount!)} over ${yrs(v.years!)}, ${n} offers compared`, c = compared(v);
    if (!c) return none(caseLine, 'The charges on one offer are too high for this loan amount. Check its fee and other charges.');
    const upfront = v.how === 1, agree = c.best.length > 0, tied = c.best.length > 1, cheap = c.byCost[0]!, top = agree ? c.best[0]! : c.byApr[0]!, a = c.offers[top]!, low = c.offers[cheap]!, next = offer(c.next), kept = span(c.evenAt), late = c.evenAt > 1;
    const breakEven = late ? kept : 'From the start', rival = c.before;
    const paid = (i: number) => { const o = c.offers[i]!, q = quotes(v)[i]!, out: Line[] = [
      { label: 'Processing fee', note: `${pct(q.feePct)} of the loan`, value: rs(o.fee) }, { op: '+', label: 'GST on the fee', note: `${GST}%`, value: rs(o.gst) }, { op: '+', label: 'Other charges', note: 'as billed', value: rs(o.other) },
      { op: '=', label: 'Fees with GST', value: rs(o.charges) }, { op: '+', label: 'Total interest', note: `${o.months} EMIs of ${rs(o.emi)}`, value: rs(o.interest) }, { op: '=', label: 'Total cost of credit', value: rs(o.cost) },
    ]; return { title: `${offer(i)}: total cost`, lines: out }; };
    const rate = (i: number) => { const o = c.offers[i]!; return { title: `${offer(i)}: true APR`, lines: [
      { label: 'Loan amount', value: rs(v.amount!) }, { op: '−' as const, label: 'Fees with GST', value: rs(o.charges) }, { op: '=' as const, label: 'Net money received', value: rs(o.net) },
      { label: 'Monthly rate', note: `at which ${o.months} EMIs repay it`, value: `${(o.aprPct / 12).toFixed(4)}%` }, { op: '×' as const, label: 'Months in a year', value: '12' }, { op: '=' as const, label: 'APR', value: apr(o.aprPct) },
    ] }; };
    const sofar = (i: number) => costAt(c.offers[i]!, c.evenAt) - c.offers[i]!.charges, extra = low.charges - c.offers[rival]!.charges, gained = sofar(rival) - sofar(cheap);
    return {
      caseLine,
      headline: agree ? { label: tied ? 'Lowest-cost offers, tied' : 'Lowest-cost offer', brief: tied ? 'Tied' : 'Lowest cost', value: tied ? joined(c.best) : offer(top) } : { label: 'Lowest true APR', brief: 'Lowest APR', value: offer(top) },
      figures: agree ? [
        { label: 'True APR', value: apr(a.aprPct) }, { label: tied ? 'Difference in cost' : `Saved against ${next}`, value: rs(tied ? 0 : c.saved), ...(c.saved > 0 && !tied ? { tone: 'good' as const } : {}) },
        { label: 'Monthly EMI', value: rs(a.emi) }, { label: 'Break-even', value: breakEven },
      ] : [{ label: 'True APR', value: apr(a.aprPct) }, { label: 'Monthly EMI', value: rs(a.emi) }, { label: 'Lowest total cost', value: offer(cheap) }, { label: `${offer(cheap)} costs less by`, value: rs(a.cost - low.cost) }],
      split: [{ label: 'Interest', value: a.interest, shown: short(a.interest) }, { label: 'Fees with GST', value: a.charges, shown: short(a.charges) }],
      insight: !agree ? `${offer(top)} has the lower APR, but ${offer(cheap)} costs ${short(a.cost - low.cost)} less in all.`
        : tied ? `Offers ${joined(c.best)} cost the same. Compare their service and terms.`
        : late ? `${offer(cheap)} is cheaper after ${kept}. Before that, ${offer(rival)} costs less.` : `${offer(cheap)} costs less from the first month, however early you close the loan.`,
      working: [
        ...c.offers.map((_, i) => paid(i)), ...c.offers.map((_, i) => rate(i)),
        { title: 'Rupees saved over the full tenure', lines: [{ label: `${next}: total cost`, value: rs(c.offers[c.next]!.cost) }, { op: '−', label: `${offer(cheap)}: total cost`, value: rs(low.cost) }, { op: '=', label: `Saved with ${offer(cheap)}`, value: rs(c.saved) }] },
        ...(late ? [{ title: `Break-even: ${kept}`, lines: [
          { label: `${offer(rival)}: interest by then`, note: `${c.evenAt} months`, value: rs(sofar(rival)) }, { op: '−' as const, label: `${offer(cheap)}: interest by then`, value: rs(sofar(cheap)) }, { op: '=' as const, label: 'Interest saved so far', value: rs(gained) },
          { op: '−' as const, label: `Extra charges on ${offer(cheap)}`, value: rs(extra) }, { op: '=' as const, label: `${offer(cheap)} is ahead by`, value: rs(gained - extra) },
        ] }] : []),
      ],
      bars: {
        title: 'Total cost and true APR',
        rows: c.offers.map((o, i) => ({ name: `${offer(i)}: ${apr(o.aprPct)} APR`, value: o.cost, of: o.charges, shown: short(o.cost), lit: agree ? c.best.includes(i) : i === top })),
        key: ['Interest', 'Fees with GST'],
        scale: { title: `When ${offer(cheap)} becomes cheaper`, at: { name: 'Break-even', value: late ? c.evenAt : 0, shown: breakEven }, to: { name: `${offer(cheap)} tenure`, value: low.months, shown: span(low.months) } },
        ledger: { title: upfront ? 'EMI, and charges paid upfront' : 'EMI, and money credited after charges', rows: c.offers.map((o, i) => ({ name: `${offer(i)}: EMI ${rs(o.emi)}`, shown: rs(upfront ? o.charges : o.net) })) },
      },
    };
  },
  title: () => 'Loan Offer Comparison Calculator: True APR and Total Cost',
  description: (r) => `Compare 2 to 4 loan quotes with fees and ${GST}% GST. On ${r.caseLine.split(',')[0]}, ${r.headline.value} is cheapest at ${r.figures[0]!.value} APR, with its break-even.`,
  quick() {
    const row = (name: string, set: Values) => {
      const v = { ...START, ...set }, c = compared(v)!, w = c.best[0], says = w === undefined ? `${NAMES[c.byApr[0]!]} by APR, ${NAMES[c.byCost[0]!]} by cost` : offer(w);
      return { cells: [name, `${pct(v.rateA!)} (${apr(c.offers[0]!.aprPct)})`, `${pct(v.rateB!)} (${apr(c.offers[1]!.aprPct)})`, says, plain(c.saved)], set: { count: 2, own: 0, ...set } };
    };
    return {
      caption: 'Sample quotes for home, personal and car loans',
      head: ['Loan', 'Offer A: rate (APR)', 'Offer B: rate (APR)', 'Lower cost', 'Saved (₹)'],
      rows: TRAPS.map(([name, set]) => row(name, set)),
      bar: -1,
      note: 'Example quotes, not the rates of any lender. The last row compares a 15-year offer with a 20-year one. Tap a row to load both of its offers.',
    };
  },
  conventions: [
    'APR is the monthly rate that repays the net money received, multiplied by 12, on the EMI before it is rounded. This is the method in RBI\'s own illustration, and the one the APR calculator uses.',
    `GST is taken at ${GST}% of the processing fee. Other charges are entered as billed, with any GST already in them.`,
    'Break-even counts the charges and the interest paid up to each month. It assumes the rates stay as quoted and that closing the loan costs nothing, as RBI requires of banks, NBFCs and housing finance companies for a floating-rate loan to an individual that is not for business.',
    'Two offers tie when their total cost is the same to the rupee and their APR is the same to two decimals.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks (Responsible Business Conduct) Directions, 2025, paragraphs 348 and 353 (the Key Facts Statement: what the APR counts, with a worked example, first issued as RBI/2024-25/18 of 15 April 2024; and no charge for closing a floating-rate personal loan early)', href: LENDING_READ.kfs.url, date: LENDING_READ.kfs.read },
    { label: 'RBI, NBFCs including housing finance companies (Responsible Business Conduct) Directions, 2025, paragraphs 29 and 34(1) (the same two rules)', href: NBFC.url, date: NBFC.read },
    { label: 'RBI, Commercial Banks (Responsible Business Conduct) Second Amendment Directions, 2026 (RBI/2026-27/115), paragraphs 85V and 85W (insurance sold with a loan, from 1 January 2027)', href: LENDING_READ.bundling.url, date: LENDING_READ.bundling.read },
    { label: 'RBI, NBFCs (Responsible Business Conduct) Second Amendment Directions, 2026 (RBI/2026-27/123), paragraphs 101V and 101W (the same rule for NBFCs and housing finance companies)', href: LENDING_READ.bundling.nbfcUrl, date: LENDING_READ.bundling.read },
  ],
  checked: '2026-12-30',
  related: ['apr-calculator', 'home-loan-emi-calculator', 'personal-loan-emi-calculator', 'car-loan-emi-calculator', 'home-loan-balance-transfer-calculator', 'flat-vs-reducing-rate-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.value} at ${r.figures[0]!.value} APR`,
};
const START: Values = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
const TRAPS: [string, Values][] = [
  ['Home loan, ₹40 lakh, 20 years', { amount: 4000000, years: 20, rateA: 8.45, feeA: 0.5, otherA: 25000, rateB: 8.65, feeB: 0, otherB: 5000 }],
  ['Personal loan, ₹5 lakh, 3 years', { amount: 500000, years: 3, rateA: 10.99, feeA: 2.5, otherA: 12000, rateB: 12.5, feeB: 0, otherB: 0 }],
  ['Car loan, ₹10 lakh, 5 years', { amount: 1000000, years: 5, rateA: 8.75, feeA: 1, otherA: 9500, rateB: 9.25, feeB: 0, otherB: 2000 }],
  ['Home loan, 15 years or 20', { amount: 4000000, years: 15, rateA: 8.6, feeA: 0.25, otherA: 10000, rateB: 8.45, feeB: 0.25, otherB: 10000, own: 1, yearsB: 20 }],
];
export default spec;
