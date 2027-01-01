/** Two loan offers set side by side: the rate, the charges, and how long the loan is kept. Every figure is asked of engine/loan-offers.ts and engine/apr.ts. What a
 * Key Facts Statement holds, and flat rates, are the other guide's (flat-vs-reducing.ts); this one links to it. */
import GST from '../../engine/data/gst.json';
import { aprOf } from '../../engine/apr';
import { rateOf } from '../../engine/irr';
import { compareOffers, costAt } from '../../engine/loan-offers';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, span } from '../kit/format';
import { showDate } from '../kit/site';
import { RULES, guide, open, source, to } from './kit';
import type { Guide } from './types';

const LOAN = 4000000, YEARS = 20, M = YEARS * 12, GST_PCT = GST.rates.find((r) => r.name === 'standard rate')!.pct;
const A = { ratePct: 8.45, feePct: 0.5, other: 25000, months: M }, B = { ratePct: 8.65, feePct: 0, other: 5000, months: M };
const two = (n: number) => `${n.toFixed(2)}%`, plain = (n: number) => rs(n).slice(1);
const c = compareOffers(LOAN, [A, B])!, [a, b] = [c.offers[0]!, c.offers[1]!], extra = a.charges - b.charges, even = span(c.evenAt);
if (!(c.best[0] === 0 && c.evenAt > 36 && c.evenAt < 84)) throw new Error('Offer A no longer starts behind and ends ahead');
/** The APR of a loan closed after a number of years: the money received, the EMIs until then and the balance that clears it. */
const closedApr = (o: typeof a, q: typeof A, years: number) => {
  const n = years * 12, rows = emiLoan({ amount: LOAN, ratePct: q.ratePct, months: M })!.rows, i = q.ratePct / 1200, left = LOAN * (1 + i) ** n - (o.exact * ((1 + i) ** n - 1)) / i;
  if (rows.length !== M) throw new Error('The loan does not run its term');
  const yearly = rateOf([{ t: 0, amount: o.net }, ...Array.from({ length: n }, (_, k) => ({ t: (k + 1) / 12, amount: -(o.exact + (k + 1 === n ? left : 0)) }))])!.ratePct;
  return ((1 + yearly / 100) ** (1 / 12) - 1) * 1200;
};
const HELD = [1, 3, 5, 7, 10, 20], held = HELD.map((y) => ({ y, a: costAt(a, y * 12), b: costAt(b, y * 12) }));
const cover = (premium: number) => aprOf({ amount: LOAN, ratePct: A.ratePct, months: M, feePct: A.feePct, gstPct: GST_PCT, other: premium })!, COVERS = [0, 50000, 100000, 200000];
/** A premium of ₹1 lakh paid from savings, against the same premium added to the loan. */
const PREMIUM = 100000, bare = emiLoan({ amount: LOAN, ratePct: A.ratePct, months: M })!, more = emiLoan({ amount: LOAN + PREMIUM, ratePct: A.ratePct, months: M })!, onIt = more.interest - bare.interest;
const yearOne = (o: typeof a) => costAt(o, 12) - o.charges, saved1 = yearOne(b) - yearOne(a);
/** One fee, as a share of the loan, on a short loan and on a long one. */
const FEE = 2, SHORT = { amount: 500000, ratePct: 11, years: 3 }, CAR = { amount: 1000000, ratePct: 9, years: 5 }, LONG = { amount: LOAN, ratePct: A.ratePct, years: YEARS };
const feeOn = (x: typeof SHORT) => { const r = aprOf({ amount: x.amount, ratePct: x.ratePct, months: x.years * 12, feePct: FEE, gstPct: GST_PCT, other: 0 })!; return { ...r, added: r.aprPct - x.ratePct }; }, fShort = feeOn(SHORT), fLong = feeOn(LONG);
if (!(fShort.added > 4 * fLong.added)) throw new Error('The fee no longer weighs far more on the short loan');
/** RBI's own illustration, worked by the engine and held to the figure RBI prints. */
const RBI = RULES.kfs.illustration, rbi = aprOf({ amount: RBI.amount, ratePct: RBI.ratePct, months: RBI.months, feePct: 0, gstPct: 0, other: RBI.charges })!;
if (rbi.aprPct.toFixed(2) !== RBI.aprPct.toFixed(2)) throw new Error('The engine no longer gives the APR RBI prints');
const same = { amount: LOAN, years: YEARS, rateA: A.ratePct, feeA: A.feePct, otherA: A.other, rateB: B.ratePct, feeB: B.feePct, otherB: B.other };

export const LOAN_OFFERS: Guide = {
  slug: 'how-to-compare-loan-offers-true-apr',
  name: 'How to compare loan offers',
  h1: 'How to compare two loan offers in India: interest rate, fees, GST and true APR',
  title: 'How to Compare Loan Offers in India: Rate, Fees, GST & APR',
  description: `Compare home loan offers by interest rate, processing fee, ${GST_PCT}% GST, insurance and APR, with a worked example at ${two(A.ratePct)} and ${two(B.ratePct)} and its break-even.`,
  lede: 'Interest rate, processing fee, GST, insurance and APR, with a worked example.',
  summary: `To compare two loan offers, add the interest and the upfront charges on each one, up to the year you expect to close the loan. The offer with the lower total is cheaper.

- Charges: Include the processing fee, ${GST_PCT}% GST on it, and any legal, valuation and insurance amounts. These are paid when the loan starts.
- True APR: This is the yearly cost of the loan including those charges. Lenders must state it in the Key Facts Statement.
- Loan period: A lower rate saves a small amount of interest each month, so it can take some years to recover higher charges.

If you keep the loan for the full tenure, the offer with the lower APR is usually cheaper, provided both tenures are the same. If you may sell the home, prepay or transfer the loan early, give more weight to low charges.`,
  sections: [
    { id: 'headline-rate', jump: 'Interest rate', h2: 'What the interest rate does not include', blocks: [
      `Consider a home loan of ${short(LOAN)} over ${YEARS} years. One lender quotes ${two(A.ratePct)}. Another quotes ${two(B.ratePct)} with very low charges. On the interest rate alone, the first offer is lower by ${(B.ratePct - A.ratePct).toFixed(2)} percentage points.`,
      { table: { caption: `Two offers on ${short(LOAN)} over ${YEARS} years`, head: ['Item', 'Offer A', 'Offer B'], rows: [
        ['Interest rate', two(A.ratePct), two(B.ratePct)], ['Processing fee', rs(a.fee), rs(b.fee)], [`GST on the fee`, rs(a.gst), rs(b.gst)], ['Legal, valuation and insurance', rs(a.other), rs(b.other)],
        ['Total charges', rs(a.charges), rs(b.charges)], ['EMI', rs(a.emi), rs(b.emi)], ['Total interest', rs(a.interest), rs(b.interest)], ['Total cost of credit', rs(a.cost), rs(b.cost)], ['True APR', two(a.aprPct), two(b.aprPct)],
      ] } },
      `Over ${YEARS} years, Offer A costs ${rs(c.saved)} less. The difference in APR is only ${(b.aprPct - a.aprPct).toFixed(2)} percentage points, against ${(B.ratePct - A.ratePct).toFixed(2)} in the interest rate, because Offer A has higher charges.`,
    ] },
    { id: 'true-apr', jump: 'True APR', h2: 'How the APR is calculated', blocks: [
      `The annual percentage rate (APR) is the yearly rate you pay on the money you actually receive. It is calculated in three steps.`,
      { steps: [
        `<b>Deduct the charges from the loan.</b> Offer A lends ${rs(LOAN)} and its charges are ${rs(a.charges)}, so you receive ${rs(a.net)}.`,
        `<b>Keep the EMI the same.</b> You still repay ${rs(a.emi)} per month, because the EMI is calculated on the full ${short(LOAN)}.`,
        `<b>Find the rate at which the EMIs repay the amount received.</b> The monthly rate at which ${M} EMIs repay ${rs(a.net)}, multiplied by 12, is ${two(a.aprPct)}. This is the APR.`,
      ] },
      `This is the method RBI requires in the Key Facts Statement. Its example is a loan of ${rs(RBI.amount)} at ${pct(RBI.ratePct)} for ${RBI.months} months with ${rs(RBI.charges)} of charges. The borrower receives ${rs(RBI.amount - RBI.charges)} and pays ${rs(RBI.emi)} per month, so the APR is ${two(rbi.aprPct)} and not ${pct(RBI.ratePct)}.`,
      `Do not divide the charges by ${YEARS} years and add the result to the interest rate. That treats the loan as ${short(LOAN)} throughout, but the balance falls as you repay. Our guide to ${guide('flat-rate-vs-reducing-balance-apr', 'flat rates and the Key Facts Statement')} lists the other details the statement must show.`,
      `The APR is the same whether the lender deducts the charges from the loan or you pay them from savings. In both cases, you pay them on the first day. You can check a single quote in the ${open('apr-calculator', { amount: LOAN, rate: A.ratePct, years: YEARS, fee: A.feePct, other: A.other }, 'APR calculator')}.`,
    ] },
    { id: 'gst-insurance', jump: 'GST and insurance', h2: 'GST and loan insurance', blocks: [
      `GST is charged on the processing fee and not on the loan amount. On a ${pct(A.feePct)} fee of ${rs(a.fee)}, ${GST_PCT}% GST adds ${rs(a.gst)}. On a personal loan, where the fee may be 2% or 3%, ask for the full amount in rupees.`,
      `Insurance can cost more than the processing fee. A lender may offer a loan protection policy with a single premium, collected when the loan starts. RBI includes it in the APR:`,
      { quote: RULES.kfs.insurance },
      { table: { caption: `Effect of a single insurance premium on Offer A`, head: ['Premium collected', 'APR', 'Total charges (₹)', 'Total cost of credit (₹)'], rows: COVERS.map((p) => [p ? short(p) : 'No policy', two(cover(p).aprPct), plain(cover(p).charges), plain(cover(p).cost)]), note: `On ${short(LOAN)} at ${two(A.ratePct)} over ${YEARS} years, with a ${pct(A.feePct)} fee and GST. Legal and valuation charges are left out.` } },
      `With only the processing fee and GST, a premium of ${short(COVERS[2]!)} raises the APR from ${two(cover(COVERS[0]!).aprPct)} to ${two(cover(COVERS[2]!).aprPct)}. That is above the ${two(b.aprPct)} on Offer B. Ask the lender for a quote without the policy, and compare the premium with that of a term plan bought separately.`,
      `From ${showDate(RULES.selling.from.value)}, RBI does not let a bank, an NBFC or a housing finance company make your loan depend on an insurance policy it sells for another company. If the lender needs insurance to reduce the risk on the loan, you can buy it from any provider. RBI calls such a policy a third-party product or service (TPPS), and its rule for banks says:`,
      { quote: RULES.selling.anyProvider },
      `The lender also needs your explicit consent before it pays the premium out of your loan. If you were made to buy the policy, complain to the lender in writing. Once mis-selling is established, it must refund the full amount you paid for the policy.`,
    ] },
    { id: 'short-loans', jump: 'Short loans', h2: 'Why a processing fee costs more on a short loan', blocks: [
      `A processing fee is paid once, so its effect on the yearly cost depends on how long you repay the loan. Take the same ${FEE}% fee, with ${GST_PCT}% GST, on a personal loan, a car loan and a home loan:`,
      { table: { caption: `A ${FEE}% processing fee on three loans`, head: ['Loan', 'Fee with GST (₹)', 'Interest rate', 'APR', 'Added by the fee (points)'], rows: [[SHORT, fShort, 'Personal loan'] as const, [CAR, feeOn(CAR), 'Car loan'] as const, [LONG, fLong, 'Home loan'] as const].map(([x, r, kind]) => [`${kind}, ${short(x.amount)} for ${x.years} years`, plain(r.charges), two(x.ratePct), two(r.aprPct), r.added.toFixed(2)]) } },
      `The fee is ${pct(FEE * (1 + GST_PCT / 100))} of the loan in every case. The personal loan is repaid in ${SHORT.years} years, so the fee is spread over a short period and a balance that falls quickly. It adds ${fShort.added.toFixed(2)} percentage points to the yearly cost, against ${fLong.added.toFixed(2)} on the home loan. On a short loan, a lender with a slightly higher rate and no fee can be cheaper.`,
      `You can work out the EMI on each quote with the ${open('personal-loan-emi-calculator', { amount: SHORT.amount, rate: SHORT.ratePct, years: SHORT.years }, 'personal loan EMI calculator')}.`,
    ] },
    { id: 'financed', jump: 'Financed fees', h2: 'Charges paid upfront or added to the loan', blocks: [
      `Some lenders let you add the premium or the charges to the loan amount. You pay nothing at the start, but you pay interest on that amount until the loan is closed.`,
      { list: [
        `<b>Paid from savings:</b> a ${short(PREMIUM)} premium costs ${rs(PREMIUM)}.`,
        `<b>Added to the loan:</b> the EMI rises by ${rs(more.first - bare.first)} per month. Over ${YEARS} years, that is ${rs(onIt)} of interest on top of the ${rs(PREMIUM)}.`,
      ] },
      `So the ${short(PREMIUM)} policy costs ${rs(PREMIUM + onIt)} in all if it is added to the loan for the full tenure. An early part payment reduces this interest.`,
    ] },
    { id: 'holding-period', jump: 'Holding period', h2: 'Which offer is cheaper if you close the loan early', blocks: [
      `You may close a home loan early by selling the home, prepaying or transferring the loan to another lender. In that case, compare the total cost up to the month of closure.`,
      { steps: [
        `<b>Offer A costs ${rs(extra)} more at the start.</b> Its charges are ${rs(a.charges)}, against ${rs(b.charges)} on Offer B.`,
        `<b>It saves about ${rs(saved1)} of interest in the first year.</b> The saving is similar in the next few years.`,
        `<b>It becomes cheaper after ${even}.</b> By then, the interest saved is more than the extra charges.`,
      ] },
      { table: { caption: 'Interest and charges paid by the year the loan is closed', head: ['Loan closed after', 'Offer A (₹)', 'Offer B (₹)', 'Cheaper offer', 'APR of Offer A until then'], rows: held.map((h) => [`${h.y} year${h.y > 1 ? 's' : ''}`, plain(h.a), plain(h.b), h.a < h.b ? 'Offer A' : 'Offer B', two(closedApr(a, A, h.y))]), note: 'Assumes the quoted rates do not change and there is no charge for closing the loan.' } },
      `The last column shows how early closure raises the APR. If the loan is closed after one year, the APR of Offer A is ${two(closedApr(a, A, 1))}, because the ${rs(a.charges)} of charges is spread over 12 months. The APR in the Key Facts Statement assumes the full tenure.`,
      `Banks, NBFCs and housing finance companies cannot charge an individual for closing a floating-rate loan early, unless the loan was for business. RBI’s rule for banks is:`,
      { quote: RULES.home.noPrepayCharge },
      `The Directions for NBFCs and housing finance companies say the same. The rule applies to part and full prepayment, and also when another lender takes over the loan. A fixed-rate or business loan may have a foreclosure charge. Include it if you expect to close the loan early. To check whether transferring an existing loan saves money after its costs, use the ${to('home-loan-balance-transfer-calculator', 'balance transfer calculator')}.`,
    ] },
    { id: 'steps', jump: 'Steps', h2: 'Steps to compare your loan offers', blocks: [
      { steps: [
        'Ask every lender for the Key Facts Statement for the same loan amount and the same tenure.',
        'Write down the rate, the fee with GST, and each other charge in rupees. Ask for a version without insurance, or with a policy you choose yourself.',
        'Check whether the rate is fixed or floating, and when a floating rate is reset.',
        `For a home loan, check how much each lender can lend you. Our guide to ${guide('rbi-home-loan-ltv-foir-rules', 'home loan LTV and FOIR rules')} explains the limits.`,
        'Decide how long you are likely to keep the loan, and compare the cost up to that year.',
        `Check that you can afford the EMI with the ${open('home-loan-emi-calculator', { amount: LOAN, rate: A.ratePct, years: YEARS }, 'home loan EMI calculator')}.`,
      ] },
      `The ${open('loan-offer-comparison-calculator', same, 'loan offer comparison calculator')} does this for up to four quotes and shows the break-even period. Ask the lender with the higher charges to reduce them, as processing fees are often negotiable.`,
    ] },
  ],
  faqs: [
    { q: 'Is the loan with the lowest APR always the best one?', a: 'For the same amount and tenure, it is normally the cheapest if you keep the loan to the end. It may not be the cheapest if you close the loan early, because the APR assumes the full tenure.' },
    { q: 'How much is a 0.20% lower home loan rate worth?', a: `On ${short(LOAN)} over ${YEARS} years, a rate of ${two(A.ratePct)} instead of ${two(B.ratePct)} lowers the EMI by ${rs(b.emi - a.emi)} per month and total interest by ${rs(b.interest - a.interest)}. Compare the saving with the extra charges you are asked to pay.` },
    { q: 'Can I compare a 15-year offer with a 20-year offer?', a: 'Yes, but check both the APR and the total cost of credit. The APR shows which lender charges less per year. The total cost shows what you will pay in all, and a longer loan usually costs more even at a lower APR. Ask both lenders to quote the same tenure first, and choose the tenure separately.' },
    { q: 'Are stamp duty and registration part of the APR?', a: 'Only what the lender collects for the loan belongs in its APR. Stamp duty and registration on the home itself are part of buying it, whichever lender you choose. Leave them out of the comparison, but keep the cash ready, as the loan normally does not cover them.' },
  ],
  related: ['loan-offer-comparison-calculator', 'apr-calculator', 'personal-loan-emi-calculator', 'home-loan-emi-calculator', 'home-loan-balance-transfer-calculator'],
  sources: [source('conduct'), source('nbfc'), source('selling'), source('sellingNbfc'), { label: GST.sources[0]!.label, href: GST.sources[0]!.url, date: GST.read }],
  also: ['compare two loans', 'processing fee on personal loan', 'true apr', 'loan protection insurance', 'bundled insurance home loan', 'lower rate or lower processing fee', 'holding period of a loan'],
  published: '2026-12-30', checked: '2026-12-30', modified: '2027-01-01',
};
