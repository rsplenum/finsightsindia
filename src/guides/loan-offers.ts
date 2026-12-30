/** Two loan offers set side by side: the rate, the charges, and how long the loan is kept. Every figure is asked of engine/loan-offers.ts and engine/apr.ts. What a
 * Key Facts Statement holds, and flat rates, are the other guide's (flat-vs-reducing.ts); this one links to it. */
import GST from '../../engine/data/gst.json';
import { aprOf } from '../../engine/apr';
import { rateOf } from '../../engine/irr';
import { compareOffers, costAt } from '../../engine/loan-offers';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short, span } from '../kit/format';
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
const same = { amount: LOAN, years: YEARS, rateA: A.ratePct, feeA: A.feePct, otherA: A.other, rateB: B.ratePct, feeB: B.feePct, otherB: B.other };

export const LOAN_OFFERS: Guide = {
  slug: 'how-to-compare-loan-offers-true-apr',
  name: 'How to compare loan offers',
  h1: 'How to compare two loan offers in India: interest rate, fees, GST and true APR',
  title: 'How to Compare Loan Offers in India: Rate, Fees and True APR',
  description: `A ${two(A.ratePct)} home loan can cost more than one at ${two(B.ratePct)}. How fees, ${GST_PCT}% GST, bundled insurance and the years you keep the loan decide the cheaper offer.`,
  lede: 'Why the lower rate is not always the cheaper loan, and how to check.',
  summary: `To compare two loan offers, put the interest and the upfront charges together, then ask how long you will keep the loan.

- Charges: Add the processing fee, ${GST_PCT}% GST on it, and any legal, valuation and insurance amounts. You pay these at the start.
- True APR: This is the yearly cost of the loan with those charges counted. Lenders must show it in the Key Facts Statement.
- Time: A lower rate saves a little every month. It needs time to earn back higher charges.

If you will keep the loan to the end, the lower APR is usually the cheaper one for the same tenure. If you may sell, prepay or move the loan early, low charges matter more than a low rate.`,
  sections: [
    { id: 'headline-rate', jump: 'Headline rate', h2: 'The advertised rate leaves out what you pay on day one', blocks: [
      `Take a ${short(LOAN)} home loan over ${YEARS} years. One lender quotes ${two(A.ratePct)}. Another quotes ${two(B.ratePct)}, with almost no charges. The first looks cheaper by ${(B.ratePct - A.ratePct).toFixed(2)} percentage points.`,
      { table: { caption: `Two offers on ${short(LOAN)} over ${YEARS} years`, head: ['What you compare', 'Offer A', 'Offer B'], rows: [
        ['Interest rate', two(A.ratePct), two(B.ratePct)], ['Processing fee', rs(a.fee), rs(b.fee)], [`GST on the fee`, rs(a.gst), rs(b.gst)], ['Legal, valuation and insurance', rs(a.other), rs(b.other)],
        ['Total charges', rs(a.charges), rs(b.charges)], ['EMI', rs(a.emi), rs(b.emi)], ['Total interest', rs(a.interest), rs(b.interest)], ['Total cost of credit', rs(a.cost), rs(b.cost)], ['True APR', two(a.aprPct), two(b.aprPct)],
      ] } },
      `Over all ${YEARS} years, Offer A does cost less, by ${rs(c.saved)}. But look at the APRs. The gap between the two offers is ${(b.aprPct - a.aprPct).toFixed(2)} percentage points, not ${(B.ratePct - A.ratePct).toFixed(2)}. The charges used up most of the advantage of the lower rate.`,
    ] },
    { id: 'true-apr', jump: 'True APR', h2: 'How charges become part of the yearly rate', blocks: [
      `The annual percentage rate, or APR, asks one question: what yearly rate are you paying on the money you really received?`,
      { steps: [
        `<b>Start with what reaches you.</b> Offer A lends ${rs(LOAN)} but its charges are ${rs(a.charges)}, so you really receive ${rs(a.net)}.`,
        `<b>Keep the EMI the same.</b> You still repay ${rs(a.emi)} per month, because the EMI is worked out on the full ${short(LOAN)}.`,
        `<b>Find the rate that joins the two.</b> The one monthly rate at which ${M} such EMIs repay ${rs(a.net)}, multiplied by 12, is ${two(a.aprPct)}. That is the APR.`,
      ] },
      `This is the method in RBI’s own worked example. A quick estimate that spreads the charges evenly over the years gives a different answer, because you owe far more in the first years than in the last. Our guide to ${guide('flat-rate-vs-reducing-balance-apr', 'flat rates and the Key Facts Statement')} lists what else that statement must show.`,
      `It makes no difference to the APR whether the lender deducts the charges from the loan or you pay them from savings. Either way, the same money leaves you on the first day. You can check one quote in the ${open('apr-calculator', { amount: LOAN, rate: A.ratePct, years: YEARS, fee: A.feePct, other: A.other }, 'APR calculator')}.`,
    ] },
    { id: 'gst-insurance', jump: 'GST and insurance', h2: 'GST and bundled insurance: the charges people miss', blocks: [
      `GST is charged on the fee, not on the loan. On a ${pct(A.feePct)} fee of ${rs(a.fee)}, ${GST_PCT}% GST adds ${rs(a.gst)}. On a personal loan, where the fee may be 2% or 3%, ask for the full amount in rupees.`,
      `Insurance is often the larger item. A lender may offer a loan-protection policy with a single premium collected when the loan starts. RBI counts it in the cost:`,
      { quote: RULES.kfs.insurance },
      { table: { caption: `What a single premium does to Offer A’s APR`, head: ['Premium collected', 'APR', 'Total charges (₹)', 'Total cost of credit (₹)'], rows: COVERS.map((p) => [p ? short(p) : 'No policy', two(cover(p).aprPct), plain(cover(p).charges), plain(cover(p).cost)]), note: `On ${short(LOAN)} at ${two(A.ratePct)} over ${YEARS} years, with a ${pct(A.feePct)} fee and GST. Legal and valuation charges are left out.` } },
      `With a premium of ${short(COVERS[2]!)}, the APR of Offer A rises to ${two(cover(COVERS[2]!).aprPct)}, above the ${two(b.aprPct)} on Offer B. Price the cover separately: ask the lender for a quote without the policy, and compare its premium with a term plan you buy yourself.`,
    ] },
    { id: 'financed', jump: 'Financed fees', h2: 'Paid upfront or added to the loan?', blocks: [
      `Some lenders offer to add the premium or the charges to the loan. You pay nothing now, but you pay interest on them until the last EMI.`,
      { list: [
        `<b>Paid from savings:</b> a ${short(PREMIUM)} premium costs ${rs(PREMIUM)}.`,
        `<b>Added to the loan:</b> the EMI rises by ${rs(more.first - bare.first)} per month. Over ${YEARS} years, that is ${rs(onIt)} of interest on top of the ${rs(PREMIUM)}.`,
      ] },
      `So the same policy costs about ${((PREMIUM + onIt) / PREMIUM).toFixed(1)} times as much when it is financed for the full tenure. An early part payment removes most of that interest.`,
    ] },
    { id: 'holding-period', jump: 'Holding period', h2: 'The years you keep the loan can change the winner', blocks: [
      `Many home loans end early, because the owner sells, prepays or moves to another lender. What counts then is the cost up to the day you close.`,
      { steps: [
        `<b>Offer A starts ${rs(extra)} behind.</b> That is its ${rs(a.charges)} of charges less the ${rs(b.charges)} on Offer B.`,
        `<b>It saves about ${rs(saved1)} of interest in the first year.</b> Later years save similar amounts.`,
        `<b>It draws level after ${even}.</b> By then the interest saved has covered the extra charges.`,
      ] },
      { table: { caption: 'Interest and charges paid by the year the loan is closed', head: ['Loan closed after', 'Offer A (₹)', 'Offer B (₹)', 'Cheaper offer', 'APR of Offer A until then'], rows: held.map((h) => [`${h.y} year${h.y > 1 ? 's' : ''}`, plain(h.a), plain(h.b), h.a < h.b ? 'Offer A' : 'Offer B', two(closedApr(a, A, h.y))]), note: 'Assumes the quoted rates do not change and there is no charge for closing the loan.' } },
      `In the last column, the same ${rs(a.charges)} is spread over fewer years. The APR you really paid is ${two(closedApr(a, A, 1))} if the loan ends after one year. The APR printed in the Key Facts Statement assumes that you stay to the end.`,
      `Leaving is usually free on a floating-rate home loan from a bank. For such loans to individuals, RBI’s rule is:`,
      { quote: RULES.home.noPrepayCharge },
      `A fixed-rate or business loan may carry a closing charge. Add it if you expect to leave early. To see whether moving an existing loan is worth its own charges, use the ${to('home-loan-balance-transfer-calculator', 'balance transfer calculator')}.`,
    ] },
    { id: 'steps', jump: 'Five steps', h2: 'Five steps to compare your own offers', blocks: [
      { steps: [
        'Ask every lender for the Key Facts Statement for the same loan amount and the same tenure.',
        'Write down the rate, the fee with GST, and each other charge in rupees. Ask for a version without insurance.',
        'Check whether the rate is fixed or floating, and when a floating rate is reset.',
        'Decide how long you are likely to keep the loan, and compare the cost up to that year.',
        `Check that you can afford the EMI with the ${open('home-loan-emi-calculator', { amount: LOAN, rate: A.ratePct, years: YEARS }, 'home loan EMI calculator')}.`,
      ] },
      `The ${open('loan-offer-comparison-calculator', same, 'loan offer comparison calculator')} does this for up to four quotes, and shows when the lower rate starts to win. Take the result to the lender with the higher charges, as fees are often open to negotiation.`,
    ] },
  ],
  faqs: [
    { q: 'Is the loan with the lowest APR always the best one?', a: 'For the same amount and tenure, it is normally the cheapest if you keep the loan to the end. It may not be if you close early, because the APR spreads the charges over the full tenure.' },
    { q: 'How much is a 0.20% lower home loan rate worth?', a: `On ${short(LOAN)} over ${YEARS} years, a rate of ${two(A.ratePct)} instead of ${two(B.ratePct)} lowers the EMI by ${rs(b.emi - a.emi)} per month and total interest by ${rs(b.interest - a.interest)}. Compare the saving with the extra charges you are asked to pay.` },
    { q: 'Can I compare a 15-year offer with a 20-year offer?', a: 'Yes, but look at two figures. The APR tells you which lender charges less per year. The total cost of credit tells you what you will pay in all, and a longer loan usually costs more even at a lower APR. First ask both lenders to quote the same tenure, then decide the tenure separately.' },
    { q: 'Are stamp duty and registration part of the APR?', a: 'Only what the lender collects for the loan belongs in its APR. Stamp duty and registration on the home itself are part of buying it, whichever lender you choose. Leave them out of the comparison, but keep the cash ready, as the loan normally does not cover them.' },
  ],
  related: ['loan-offer-comparison-calculator', 'apr-calculator', 'home-loan-emi-calculator', 'home-loan-balance-transfer-calculator'],
  sources: [{ ...source('kfs'), date: '2026-12-30' }, { ...source('conduct'), date: '2026-12-30' }, { label: GST.sources[0]!.label, href: GST.sources[0]!.url, date: GST.read }],
  also: ['compare two loans', 'true apr', 'loan protection insurance', 'bundled insurance home loan', 'lower rate or lower processing fee', 'holding period of a loan'],
  published: '2026-12-30', checked: '2026-12-30',
};
