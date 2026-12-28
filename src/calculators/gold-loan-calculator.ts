import type { Result, Spec, Values } from '../kit/types';
import { GOLD, goldLoan, type GoldRepay } from '../../engine/gold-loan';
import { sources as GOLD_READ } from '../../engine/data/gold-loan.json';
import { pct, rs, short } from '../kit/format';
import { choice, months, number, percent, rupees } from '../kit/parts';
import { none, plain } from '../kit/lending';
import { showDate } from '../kit/site';

const WAYS: GoldRepay[] = ['emi', 'interest', 'bullet'], CAP = GOLD.weight, ON = showDate(GOLD.price.on);
/** A lender's own limits by loan size, and the lender's own weights for the table (src/lenders/gold-loan-lenders.ts); RBI's alone and the usual weights without them. */
export interface Own { bands?: { upTo?: number; pct: number }[]; weights?: number[]; /** What the lender takes for the loan, its GST apart; `gstIn` where the fee is published with the tax in it. */ charge?: (loan: number, feePct: number) => { fee: number; gst: number; total: number; gstPct: number; gstIn?: boolean } }
export const at = (v: Values, grams = v.grams!, own?: Own) => goldLoan({ ownBands: own?.bands, grams, karat: v.karat!, pricePerGram: v.price!, ratePct: v.rate!, months: v.months!, repay: WAYS[v.repay!]!, coins: v.kind === 1, ownLtvPct: v.ltv!, feePct: v.fee! });
const weight = (g: number) => (g >= 1000 && g % 100 === 0 ? `${g / 1000} kg` : `${g} g`);
/** The loans an RBI limit covers, in words, from the data file. */
const BAND = (share: number) => { const bands: { upTo?: number; pct: number }[] = GOLD.ltv.bands, i = bands.findIndex((b) => b.pct === share), to = bands[i]?.upTo; return to ? `loans up to ${short(to)}` : `loans above ${short(bands[i - 1]!.upTo!)}`; };
const term = (m: number) => `${m} month${m === 1 ? '' : 's'}`;
/** What is paid each month, or at the end where nothing is. */
const pays = (g: NonNullable<ReturnType<typeof at>>, repay: number) => (repay === 0 ? { label: 'Monthly EMI', value: rs(g.monthly) } : repay === 1 ? { label: 'Interest a month', value: rs(g.monthly) } : { label: 'Payable at maturity', value: rs(g.atEnd) });

export const goldSpec = (own?: Own): Spec => ({
  slug: 'gold-loan-calculator',
  group: 'loans',
  rank: 6,
  name: 'Gold loan',
  h1: 'Gold loan calculator: loan per gram and EMI',
  lede: 'Maximum loan on your gold under RBI\'s 2026 LTV limits.',
  fields: [
    number('grams', 'Net gold weight', 50, 1, 5000, 1, 'grams', [10, 20, 50, 100], { hint: 'Weigh the gold alone. Stones, gems and beads are not counted.' }),
    choice('karat', 'Purity', 22, [24, 22, 20, 18].map((k) => ({ value: k, label: `${k}K` }))),
    rupees('price', '24K gold price a gram', GOLD.price.perGram, 1000, 100000, 50, undefined, { slim: 'list', stamp: (v) => (v === GOLD.price.perGram ? `IBJA, ${ON.replace(/([A-Z][a-z]{2})[a-z]+/, '$1')}` : undefined) }),
    percent('rate', 'Interest rate', 9.5, 1, 36, 0.25, undefined, { half: true, slim: true }),
    months('months', 'Tenure', 12, 1, 36, undefined, { half: true, slim: true }),
    choice('repay', 'Repayment', 0, [{ value: 0, label: 'Monthly EMI' }, { value: 1, label: 'Interest monthly' }, { value: 2, label: 'All at maturity' }], { words: { emi: 0, interest: 1, bullet: 2 } }),
    percent('ltv', 'Lender\'s own LTV limit', 0, 0, 85, 1, undefined, { more: true, hint: 'Leave at 0 to apply RBI\'s limit. A lender may set a lower one.' }),
    choice('kind', 'Gold pledged', 0, [{ value: 0, label: 'Ornaments, up to 1 kg' }, { value: 1, label: 'Gold coins, up to 50 g' }], { more: true, words: { ornaments: 0, coins: 1 } }),
    percent('fee', 'Processing fee', 0, 0, 5, 0.25, [0, 0.5, 1, 2], { more: true, hint: 'As a share of the loan. Include GST if you know it.' }),
  ],
  compute(v): Result {
    const caseLine = `${weight(v.grams!)} of ${v.karat}K gold at ${rs(v.price!)} a gram (24K), ${pct(v.rate!)} for ${term(v.months!)}`, g = at(v, v.grams, own);
    if (!g) return none(caseLine, 'These figures do not make a loan. Check the weight, the gold price and the LTV limit.');
    const c = own?.charge?.(g.loan, v.fee!), fee = c?.total ?? g.fee, paid = pays(g, v.repay!), owed = v.repay === 2 ? g.atEnd : g.loan, line = GOLD.assessment.above, coins = v.kind === 1;
    const says = g.weightCap ? `RBI allows ${weight(g.weightCap)} of ${coins ? 'coins' : 'ornaments'} per borrower, so only ${weight(g.weightCap)} is counted.`
      : g.cut ? `RBI limits a loan repaid at maturity to ${GOLD.bullet.months} months, so ${GOLD.bullet.months} months are used.`
      : g.held ? `Held at ${short(g.held)}: a larger loan would fall under ${g.byLender ? 'the lender' : 'RBI'}'s lower LTV limit.`
      : g.assessed ? `Above ${short(line)}, RBI asks the lender for a detailed credit assessment.`
      : `Up to ${short(line)}, RBI does not ask for a detailed credit assessment.`;
    return {
      caseLine,
      headline: { label: 'Maximum gold loan', value: short(g.loan) },
      figures: [{ label: 'Loan per gram', value: rs(g.perGram) }, { label: g.byLender ? 'Lender\'s LTV limit' : 'RBI LTV limit', value: pct(g.sharePct) }, paid, { label: 'Total interest', value: rs(g.interest) }],
      split: [{ label: 'Loan', value: g.loan, shown: short(g.loan) }, { label: 'Value kept as margin', value: g.value - g.loan, shown: short(g.value - g.loan) }],
      insight: says,
      working: [
        { title: 'Value of the gold', lines: [
          { label: 'Net gold weight', note: g.weightCap ? `the most RBI allows, of the ${weight(v.grams!)} entered` : undefined, value: `${g.counted} g` },
          { op: '×', label: '24K price a gram', value: rs(v.price!) },
          { op: '×', label: 'Purity', note: `${v.karat} parts in 24`, value: pct((v.karat! / 24) * 100) },
          { op: '=', label: 'Gold value', value: rs(g.value) },
        ] },
        { title: 'LTV limit', lines: [
          { label: 'Gold value', value: rs(g.value) },
          { op: '×', label: g.byLender ? 'Lender\'s own LTV limit' : `RBI limit for ${BAND(g.ceiling.pct)}`, value: pct(g.sharePct) },
          { op: '=', label: v.repay === 2 ? 'Most payable at maturity' : 'Most you can borrow', note: g.held ? `held at the ${short(g.held)} top of this band` : undefined, value: rs(Math.floor(g.limit + 1e-6)) },
        ] },
        ...(v.repay === 2 ? [{ title: 'Loan paid out', lines: [
          { label: 'Most payable at maturity', value: rs(Math.floor(g.limit + 1e-6)) },
          { op: '÷' as const, label: 'Principal and interest per ₹1', note: `${pct(v.rate!)} for ${term(g.months)}`, value: (1 + (v.rate! * g.months) / 1200).toFixed(4) },
          { op: '=' as const, label: 'Maximum gold loan', note: 'rounded down to the rupee', value: rs(g.loan) },
        ] }] : []),
        { title: 'Loan per gram', lines: [
          { label: 'Maximum gold loan', value: rs(g.loan) },
          { op: '÷', label: 'Net gold weight', value: `${v.grams} g` },
          { op: '=', label: 'Loan per gram', value: rs(g.perGram) },
        ] },
        { title: 'Repayment', lines: [
          { label: 'Loan', value: rs(g.loan) },
          { op: '+', label: 'Interest', note: v.repay === 0 ? `${term(g.months)} of EMIs at ${rs(g.monthly)}` : v.repay === 1 ? `${rs(g.monthly)} a month for ${term(g.months)}` : `${pct(v.rate!)} for ${term(g.months)}`, value: rs(g.interest) },
          ...(c || fee ? [{ op: '+' as const, label: 'Processing fee', note: c?.gstIn ? 'GST included' : undefined, value: rs(c?.fee ?? fee) }] : []),
          ...(c && !c.gstIn ? [{ op: '+' as const, label: 'GST on the fee', note: `${c.gstPct}%`, value: rs(c.gst) }] : []),
          { op: '=', label: 'Total paid', value: rs(g.paid + fee) },
        ] },
      ],
      bars: {
        title: 'Gold value, limit and loan',
        rows: [{ name: 'Gold value', value: g.value, shown: short(g.value) }, { name: 'LTV limit', value: g.limit, shown: short(g.limit) }, { name: 'Maximum loan', value: g.loan, shown: short(g.loan), lit: true }],
        scale: { title: 'Detailed credit assessment', at: { name: v.repay === 2 ? 'Payable at maturity' : 'Your loan', value: owed, shown: short(owed) }, to: { name: 'Required above', value: line, shown: short(line) } },
        ledger: { title: 'Total repayment', rows: [{ name: 'Loan', shown: rs(g.loan) }, ...(c ? [{ name: 'Interest', shown: rs(g.interest) }, { name: c.gstIn ? 'Fee (incl. GST)' : `Fee (incl. ${c.gstPct}% GST)`, shown: rs(fee) }] : [{ name: fee ? 'Interest and fee' : 'Interest', shown: rs(g.interest + fee) }]), { name: 'Total paid', shown: rs(g.paid + fee), total: true }] },
      },
    };
  },
  title: () => 'Gold Loan Calculator: Loan Per Gram, EMI and RBI LTV 2026',
  description: (r) => `${r.caseLine.split(' at ')[0]} gives a gold loan of up to ${r.headline.value}, or ${r.figures[0]!.value} a gram. Check the EMI, the interest and RBI's 85%, 80% and 75% LTV limits.`,
  capsule: (r, v) => `A gold loan is a share of your gold's value, and RBI caps that share by loan size: 85%, 80% or 75%. ${weight(v.grams!)} of ${v.karat}K gold, with 24K gold at ${rs(v.price!)} a gram, supports a loan of up to ${r.headline.value}, or ${r.figures[0]!.value} a gram. At ${pct(v.rate!)}, the interest is ${r.figures[3]!.value}.`,
  quick(v) {
    const list = v.kind === 1 ? [5, 10, 20, 30, 40, 50] : own?.weights ?? [10, 20, 50, 100, 200, 500], last = ['EMI (₹)', 'Interest a month (₹)', 'Payable at maturity (₹)'][v.repay!]!;
    return {
      caption: `Gold loan by weight for ${v.karat}K gold`,
      head: ['Gold weight', 'Gold value (₹)', v.ltv! > 0 || own?.bands ? 'LTV limit (%)' : 'RBI LTV (%)', 'Maximum loan (₹)', 'Loan per gram (₹)', last],
      rows: list.flatMap((grams) => { const g = at(v, grams, own); return g ? [{ cells: [`${grams} g`, plain(g.value), String(g.sharePct), plain(g.loan), plain(g.perGram), plain(v.repay === 2 ? g.atEnd : g.monthly)], set: { grams } }] : []; }),
      bar: 2,
      note: `24K gold at ${rs(v.price!)} a gram, ${pct(v.rate!)} for ${term(v.repay === 2 ? Math.min(12, v.months!) : v.months!)}. Tap a weight to load it.`,
    };
  },
  conventions: [
    `The 24K price opens at ${rs(GOLD.price.perGram)} a gram: the India Bullion and Jewellers Association closing rate for 999 gold on ${ON}, before GST. Lenders use the lower of the previous day's price and the 30-day average.`,
    'The limits are RBI\'s for loans taken for personal needs, counted on all such gold loans you hold with the lender. This page treats the loan as your only one.',
    'A larger weight never gives a smaller loan here: the loan stays at ₹2.5 lakh or ₹5 lakh until the next limit allows more.',
    `One borrower may pledge up to ${weight(CAP.ornaments)} of gold ornaments and ${CAP.coins} g of gold coins. Bars, bullion and gold ETFs are not accepted.`,
    'Interest on a loan repaid at maturity is simple interest. Penal charges, auction costs and storage are not included.',
  ],
  sources: [
    { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 34 to 45 (loans against gold)', href: GOLD_READ.ltv.url, date: GOLD_READ.ltv.read },
    { label: 'RBI, Lending Against Gold and Silver Collateral Directions 2025, RBI/2025-26/47 (the same limits for every lender, NBFCs included)', href: GOLD_READ.all.url, date: GOLD_READ.all.read },
  ],
  checked: '2026-12-28',
  related: ['daily-interest-calculator', 'apr-calculator', 'personal-loan-eligibility-calculator', 'loan-against-property-calculator'],
  card: (r) => `${r.caseLine.split(' at ')[0]}: a loan of ${r.headline.value}`,
});
export default goldSpec();
