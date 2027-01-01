/** What decides the size of a home loan: RBI's limit on the home's value, and a lender's limit on income. Every figure is asked of
 * engine/home-loan.ts, engine/borrowing.ts and engine/loan-transfer.ts. */
import { byIncome } from '../../engine/borrowing';
import { LENDING } from '../../engine/borrowing';
import { FOIR, LTV, OPENING_RATE, RENT, rbiCeiling } from '../../engine/home-loan';
import { transferPlan } from '../../engine/loan-transfer';
import CHARGES from '../../engine/data/home-loan.json';
import { pct, rs, short, span } from '../kit/format';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

/** The share lenders commonly allow, as the calculators' summaries say it. */
const SHARE = LENDING.foir.personal;
const R = RULES.home, RATE = OPENING_RATE.value, YEARS = 20, F = FOIR.value;
const [low, mid, high] = LTV.bands as [{ upTo: number; pct: number }, { upTo: number; pct: number }, { pct: number }];
const loanOn = (income: number, otherEmi = 0) => byIncome({ income, foirPct: F, otherEmi, ratePct: RATE, months: YEARS * 12 })!.loan;
const homes = [3000000, 3500000, 6000000, 10000000, 20000000];
const pay = 100000, price = 8000000, partner = 50000, rent = 20000;
const byPay = loanOn(pay), byHome = rbiCeiling(price).amount, both = loanOn(pay + partner), withRent = loanOn(pay + (rent * RENT.pct) / 100);
if (!(byPay < byHome && both > byHome)) throw new Error('The worked case no longer turns on the second income');
const T = { owed: 4000000, months: 180, oldPct: 9, costs: 25000, keepEmi: false };
const moves = [8.75, 8.45, 8.2].map((newPct) => ({ newPct, ...transferPlan({ ...T, newPct })! }));

export const HOME_RULES: Guide = {
  slug: 'rbi-home-loan-ltv-foir-rules',
  name: 'RBI home loan LTV and FOIR',
  h1: 'Home loan eligibility: RBI LTV and FOIR rules',
  title: 'Home Loan Eligibility in India: RBI LTV Limits and FOIR',
  description: `RBI caps a home loan at ${low.pct}%, ${mid.pct}% or ${high.pct}% of the home’s value. Includes FOIR, co-applicants, expected rent and balance transfer, with worked examples.`,
  lede: 'RBI’s loan-to-value limit and the lender’s limit on income, with worked examples.',
  summary: `Two limits decide your home loan, and you get the lower of the two. RBI sets the first, and your lender sets the second.

- Value of the home: RBI allows a loan of up to ${low.pct}% of it for loans up to ${short(low.upTo)}, ${mid.pct}% up to ${short(mid.upTo)} and ${high.pct}% above that. The percentage depends on the size of the loan, not on the price of the home.
- Income: Lenders allow a share of your income, often about ${F}%, for all your EMIs together. No RBI rule fixes this share, so it differs from one lender to another.

You pay the rest of the price yourself, plus stamp duty and registration.`,
  sections: [
    { id: 'ltv', jump: 'RBI LTV', h2: 'RBI’s limit on the home’s value', blocks: [
      `Loan to value (LTV) is the loan as a share of the home’s value. RBI caps it so that the home still covers the loan if prices fall. The percentage depends on the size of the loan, not the price of the home.`,
      { table: { caption: 'Largest home loan RBI permits, by home value', head: ['Home value', 'Largest loan', 'Share of value', 'Down payment'], rows: homes.map((v) => { const c = rbiCeiling(v); return [short(v), short(c.amount), pct((c.amount / v) * 100, 1), short(v - c.amount)]; }),
        note: `Limits: ${low.pct}% for loans up to ${short(low.upTo)}, ${mid.pct}% up to ${short(mid.upTo)}, ${high.pct}% above that. A lender may give less.` } },
      `Look at the ${short(homes[3]!)} home. At ${mid.pct}%, the loan would be ${short((homes[3]! * mid.pct) / 100)}, which is above ${short(mid.upTo)}, where only ${high.pct}% is allowed. So the loan stops at ${short(rbiCeiling(homes[3]!).amount)}, whichever way you calculate it.`,
      `Stamp duty and registration are your own cost. RBI’s rule reads:`,
      { quote: R.charges },
      `The exception is a home costing up to ${short(CHARGES.charges.upTo)}, where the bank may add them. For a home under construction, the loan is released in stages as the building progresses.`,
    ] },
    { id: 'foir', jump: 'FOIR', h2: 'Your lender’s limit on income', blocks: [
      `FOIR, the fixed obligation to income ratio, is the share of monthly income that goes to all EMIs. RBI sets no FOIR for home loans. Each lender has its own policy, commonly between ${SHARE.min}% and ${SHARE.max}%, so that the rest of the income is left for living expenses. Many allow a higher share on higher pay. This guide uses ${F}% of in-hand pay.`,
      { table: { caption: `Loan by in-hand pay at ${pct(RATE)} for ${YEARS} years`, head: ['Monthly in-hand pay', `All EMIs at ${F}% (₹)`, 'Loan, no other EMI', 'Loan, with a ₹10,000 EMI'], rows: [50000, 75000, 100000, 150000].map((m) => [rs(m), rs((m * F) / 100).slice(1), short(loanOn(m)), short(loanOn(m, 10000))]) } },
      `To see both limits on your own salary and home, use the ${to('home-loan-eligibility-calculator', 'home loan eligibility calculator')}.`,
      `A ₹10,000 car or personal loan EMI reduces the home loan by about ${short(loanOn(pay) - loanOn(pay, 10000))}. If a small loan is close to its end, repaying it before you apply can raise your eligibility more than a salary rise. If you plan to take another loan as well, find its EMI first: the ${to('personal-loan-emi-calculator', 'personal loan EMI calculator')} includes the processing fee, and ${to('car-loan-eligibility-calculator', 'car loan eligibility')} shows the loan and the down payment on a car.`,
      `A longer tenure or a lower rate also raises the loan on the same EMI, but a longer tenure adds interest. Compare both in the ${to('home-loan-emi-calculator', 'home loan EMI calculator')}. When you have quotes from two or more lenders, ${to('loan-offer-comparison-calculator', 'compare the loan offers')} by APR, because a lower rate can come with higher charges.`,
    ] },
    { id: 'co-applicant', jump: 'Co-applicant and rent', h2: 'Co-applicants and expected rent', blocks: [
      `Suppose you earn ${rs(pay)} per month and the home costs ${short(price)}. RBI’s limit allows ${short(byHome)}, but your income supports only ${short(byPay)}.`,
      { list: [
        `<b>Add a co-applicant.</b> A spouse or parent with ${rs(partner)} per month raises the income limit to ${short(both)}. RBI’s limit of ${short(byHome)} now decides the loan. A co-applicant is jointly responsible for the full loan, and it appears in both credit reports.`,
        `<b>Count expected rent.</b> If the home will be let out, some lenders add part of the expected rent, usually ${RENT.min}% to ${RENT.max}%. At ${RENT.pct}%, a rent of ${rs(rent)} adds ${rs((rent * RENT.pct) / 100)} to income and raises the loan to ${short(withRent)}. This is lender policy, not an RBI rule.`,
      ] },
      `Lenders usually ask for a rent agreement or a valuer’s rent estimate. If you will live in the home, expected rent is not counted. Try both changes in the ${open('home-loan-eligibility-calculator', { salary: pay, value: price, down: price - byHome }, 'home loan eligibility calculator')}.`,
      `Already own a property? A ${to('loan-against-property-calculator', 'loan against property')} follows a separate policy, usually with a lower LTV and a higher rate.`,
    ] },
    { id: 'transfer', jump: 'Balance transfer', h2: 'When a balance transfer saves money', blocks: [
      `Moving a loan has a cost: processing fee, legal and valuation charges, and stamp duty on the new mortgage in some states. It is worthwhile only if you keep the loan beyond the month in which the savings recover that cost.`,
      { table: { caption: `${short(T.owed)} owed at ${pct(T.oldPct)}, ${span(T.months)} left, ${rs(T.costs)} of costs`, head: ['New rate', 'EMI falls by (₹)', 'Costs recovered in', 'Net saving'], rows: moves.map((m) => [pct(m.newPct), rs(m.emiLess).slice(1), `Month ${m.evenAt}`, short(m.net)]) } },
      `RBI’s rules make the move easier. Your present lender must reply to a transfer request within ${R.transferReplyDays.value} days. On a floating-rate home loan it cannot charge you for paying early, even when another lender pays. After closure it must return your property papers within ${R.papersDays.value} days, or pay ${rs(R.papersDelayADay.value)} for each day of delay it causes.`,
      `First ask your present lender for a lower rate. For a small conversion fee, you may get most of the saving without a new mortgage. Then test the offer in the ${to('home-loan-balance-transfer-calculator', 'balance transfer calculator')}.`,
    ] },
  ],
  faqs: [
    { q: 'Can I get a home loan for 100% of the property value?', a: `No. RBI’s highest limit is ${low.pct}%, for loans of up to ${short(low.upTo)}. Above that it is ${mid.pct}%, and ${high.pct}% for loans over ${short(mid.upTo)}. You must pay the rest, and normally stamp duty and registration too, from your own funds.` },
    { q: 'How much home loan can I get on ₹1 lakh per month?', a: `About ${short(byPay)} on ${rs(pay)} of in-hand pay, at ${pct(RATE)} for ${YEARS} years, if the lender allows ${F}% of income for EMIs and you have no other loan. A ${rs(10000)} EMI elsewhere cuts this to ${short(loanOn(pay, 10000))}. The home’s value must support the loan too.` },
    { q: 'Is FOIR fixed by RBI?', a: `No. RBI requires banks to have their own policy on lending against property, but it does not fix a FOIR for home loans. Lenders commonly use ${SHARE.min}% to ${SHARE.max}%, depending on income and credit history. Ask your lender which percentage it applies to your pay.` },
    { q: 'Do banks count expected rent for a home loan?', a: `Some do, in part. Lenders that accept it commonly count ${RENT.min}% to ${RENT.max}% of the rent the home could earn, and only when it will be let out. No RBI rule entitles you to this, so confirm the policy before you decide on a price.` },
    { q: 'Is there a penalty for transferring a home loan?', a: 'Not on a floating-rate loan taken by an individual for a purpose other than business. RBI bars banks, NBFCs and housing finance companies from levying pre-payment charges on it. A fixed-rate loan may carry a charge under the lender’s policy, and the new lender will have its own fees.' },
  ],
  related: ['home-loan-eligibility-calculator', 'home-loan-emi-calculator', 'loan-offer-comparison-calculator', 'car-loan-eligibility-calculator', 'home-loan-balance-transfer-calculator', 'loan-against-property-calculator'],
  sources: [source('credit'), source('conduct'), source('nbfc')],
  also: ['home loan ltv', 'foir', 'down payment rules', 'home loan eligibility rules', 'co-applicant', 'rental income home loan', 'foreclosure charges'],
  published: '2026-12-28', checked: '2026-12-28', modified: '2027-01-01',
};
