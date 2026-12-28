/** The lender pages, made when the site is built: each lender's figures (src/data/indian-lenders.ts) put into its parent calculator's sum, with the words that
 * are true of that lender alone. No page's script reads this file. */
import type { Source, Spec, Values } from '../kit/types';
import { HELD_LENDERS, PAGED, type LoanProduct, type Paged } from '../data/indian-lenders';
import { FEE_GST_PCT as GST, feeWithGst, lenderFee } from '../../engine/lender-loans';
import { sources as GOLD_READ } from '../../engine/data/gold-loan.json';
import RULES from '../../engine/data/loans.json';
import { pct } from '../kit/format';
import type { Brief, Core } from './shared';
import { make as gold } from './gold-loan-lenders';
import { make as home } from './home-loan-lenders';
import { make as personal } from './personal-loan-lenders';
import { make as education } from './education-loan-lenders';

export type LenderPage = Spec & { under: string; lender: Paged; brief: Brief; also: string[] };

const PARENT: Record<LoanProduct, string> = { 'gold-loan': 'gold-loan-calculator', 'home-loan': 'home-loan-emi-calculator', 'personal-loan': 'personal-loan-emi-calculator', 'education-loan': 'education-loan-emi-calculator' };
const MAKE: Record<LoanProduct, (b: Brief) => Core> = { 'gold-loan': gold, 'home-loan': home, 'personal-loan': personal, 'education-loan': education };
const WHAT: Record<LoanProduct, string> = { 'gold-loan': 'gold loan', 'home-loan': 'home loan', 'personal-loan': 'personal loan', 'education-loan': 'education loan' };

/** What a page says of its own lender. `set` holds the opening figures that are not the parent's; the rate is the registry's. */
interface Own { h1: string; lede: string; says: string; before: string; after: string; also: string[]; set?: Values; max?: Values; chips?: Brief['chips']; hints?: Brief['hints']; bands?: Brief['bands']; ways?: Values[]; notes?: string[] }
const PAGES: Record<string, Own> = {
  'gold-loan/sbi': { h1: 'SBI Gold Loan Rate & Per-Gram Calculator', lede: 'Loan per gram and EMI at SBI\'s published indicative rate and margin.',
    says: 'SBI lends 72% of the gold\'s value on an EMI loan and charges nothing to close early.',
    before: 'SBI charges 9.30% to 10.35% on gold loans; the lower rates are for loans repaid at maturity.', after: 'The fee is 0.15% plus GST on most loans, and closing early is free.',
    also: ['sbi gold loan rate', 'state bank of india gold loan', 'sbi gold loan per gram', 'sbi gold loan interest rate', 'sbi jewel loan'], set: { ltv: 72, fee: 0.15 },
    ways: [{ rate: 10.35, ltv: 72 }, { rate: 10.35, ltv: 74 }, { rate: 9.4, ltv: 65 }],
    notes: ['Choosing a way to repay sets SBI\'s own rate and limit for it: 10.35% and 72% for EMIs, 10.35% and 74% for interest paid monthly (its overdraft), 9.40% and 65% for 12 months at maturity.'] },
  'gold-loan/hdfc': { h1: 'HDFC Bank Gold Loan Interest Rate & EMI Calculator', lede: 'EMI and loan per gram at HDFC Bank\'s published average rate.',
    says: 'The bank holds personal loans to 75% of the gold\'s value and charges for closing within 180 days.',
    before: 'HDFC Bank\'s gold loan rates run from 9.10% to 24.00% and average 11.22%.', after: 'A fee of up to 1% applies from ₹2.5 lakh. Closing within 180 days costs 1% to 2%.',
    also: ['hdfc gold loan rate', 'hdfc gold loan emi', 'hdfc gold loan interest rate', 'hdfc gold loan per gram'], set: { ltv: 75, fee: 1 }, max: { months: 42 } },
  'gold-loan/icici': { h1: 'ICICI Bank Gold Loan Rate & EMI Calculator', lede: 'EMI and loan per gram at ICICI Bank\'s published mean rate.',
    says: 'Foreclosure costs 0.50% to 2% in the first 180 days and nothing after.',
    before: 'ICICI Bank prices gold loans at 9.00% to 16.00%, with a mean of 10.96%.', after: 'The fee is up to 2%, and foreclosure is free only after 180 days.',
    also: ['icici gold loan rate', 'icici gold loan emi', 'icici gold loan interest rate', 'icici gold loan per gram'], set: { fee: 2 } },
  'gold-loan/muthoot': { h1: 'Muthoot Finance Gold Loan Rate & EMI Calculator', lede: 'Loan per gram and monthly interest at Muthoot Finance\'s published scheme rate.',
    says: 'The low rate holds only while interest is paid every month.',
    before: 'Muthoot Finance starts at 9%, and gives its lower rates only when interest is paid every month.', after: 'Outside South India its charge is 0.30%, up to ₹1,500, and closing early is free.',
    also: ['muthoot gold loan', 'muthoot finance gold loan rate', 'muthoot gold loan interest rate', 'muthoot gold loan per gram', 'muthoot gold loan emi'], set: { repay: 1, fee: 0.3 },
    notes: ['The page opens on interest paid every month, as its schemes ask. A month missed loses the rebate, and the base rate applies.'] },
  'gold-loan/iob': { h1: 'Indian Overseas Bank (IOB) Gold Loan Rate & Calculator', lede: 'Jewel loan per gram and EMI at IOB\'s published repo-linked rate.',
    says: 'EMIs can run for up to 60 months, and there is no foreclosure charge.',
    before: 'IOB charges 9.65% on a jewel loan and 9.55% on its scheme for women.', after: 'The fee is 0.30% up to ₹3 lakh and 0.50% above; closing early is free.',
    also: ['iob gold loan rate', 'iob jewel loan', 'iob jewel loan interest rate', 'iob gold loan per gram', 'indian overseas bank jewel loan'], set: { fee: 0.5 }, max: { months: 60 } },
  'gold-loan/bank-of-baroda': { h1: 'Bank of Baroda Gold Loan Rate & Calculator', lede: 'Loan per gram and EMI at Bank of Baroda\'s published rate and limits.',
    says: 'Its own limits of 75%, 70% and 65% sit below RBI\'s.',
    before: 'Bank of Baroda charges 9.65% floating, or a fixed 9.00%, but lends less on the gold than RBI allows.', after: 'There is no fee up to ₹3 lakh and no charge for prepaying.',
    also: ['bank of baroda gold loan rate', 'bob gold loan', 'bob gold loan rate', 'baroda gold loan per gram'], set: { fee: 0.5 }, bands: [{ upTo: 225000, pct: 75 }, { upTo: 500000, pct: 70 }, { pct: 65 }],
    hints: { ltv: 'Leave at 0 to apply Bank of Baroda\'s 75%, 70% and 65%.' },
    notes: ['The bank\'s limits are 75% for a loan below ₹2.25 lakh, 70% up to ₹5 lakh and 65% above. As with RBI\'s, a larger weight never gives a smaller loan here.'] },
  'gold-loan/bajaj-finserv': { h1: 'Bajaj Finserv Gold Loan Calculator & Rates', lede: 'Loan per gram and monthly interest at Bajaj Finserv\'s lowest published rate.',
    says: 'The term is 12 months at most, and prepaying in full or part is free.',
    before: 'Bajaj Finserv lends against gold at 9.50% to 24.75% for up to 12 months.', after: 'The fee is 0.25% with tax included, up to ₹5,000, and prepaying in full or part is free.',
    also: ['bajaj gold loan', 'bajaj finserv gold loan rate', 'bajaj finance gold loan', 'bajaj gold loan interest rate', 'bajaj gold loan per gram'], set: { repay: 1, fee: 0.25 }, max: { months: 12 },
    notes: ['The page opens at the lowest published rate because no average is published. The top of the range, 24.75%, costs more than twice as much interest.'] },
  'gold-loan/manappuram': { h1: 'Manappuram Finance Gold Loan Rate & Per-Gram Calculator', lede: 'Loan per gram and monthly interest at Manappuram\'s published SA+1 rate.',
    says: 'Paying interest every month keeps the rate low, and the processing fee is a flat ₹30.',
    before: 'Manappuram\'s gold loan rates run from 9.50% to 24%, and the low ones need interest paid monthly.', after: 'The fee is a flat ₹30. Ask whether prepayment is charged.',
    also: ['manappuram gold loan', 'manappuram gold loan rate', 'manappuram gold loan interest rate', 'manappuram gold loan per gram'], set: { repay: 1, fee: 0 }, max: { months: 12 },
    notes: ['The page opens on interest paid every month. On this scheme the rate rises to 20% if interest is paid every two months and 24% if every three.'] },

  'home-loan/hdfc': { h1: 'HDFC Bank Home Loan EMI & Eligibility Calculator', lede: 'EMI, total interest and income needed at HDFC Bank\'s published indicative rates.',
    says: 'The fee is up to 0.50%, and prepaying a floating-rate loan is free.',
    before: 'HDFC Bank links home loans to RBI\'s repo rate, at 8.60% to 14.05% by profile.', after: 'The fee is up to 0.50%, and prepaying a floating-rate loan is free.',
    also: ['hdfc home loan emi', 'hdfc home loan', 'hdfc home loan interest rate', 'hdfc housing loan', 'hdfc home loan eligibility'], set: { amount: 5000000 }, chips: { rate: [8.6, 9, 10, 12] } },
  'home-loan/sbi': { h1: 'SBI Home Loan EMI & Eligibility Calculator', lede: 'EMI, total interest and income needed at SBI\'s published indicative rates.',
    says: 'The rate follows your CIBIL score, and there is no prepayment penalty.',
    before: 'SBI\'s home loan rate is 8.00% to 9.30% by CIBIL score, from 15 December 2026.', after: 'SBI advertises half off its processing fee and charges no prepayment penalty.',
    also: ['sbi home loan emi', 'sbi home loan', 'sbi home loan interest rate', 'sbi housing loan', 'sbi home loan eligibility', 'state bank of india home loan'], set: { amount: 5000000 }, chips: { rate: [8, 8.5, 9, 9.3] } },
  'home-loan/icici': { h1: 'ICICI Bank Home Loan EMI & Eligibility Calculator', lede: 'EMI, total interest and income needed at ICICI Bank\'s published indicative rates.',
    says: 'The processing fee is 0.50%, and prepaying a floating-rate loan is free.',
    before: 'ICICI Bank offers home loans at 9.25% to 10.55%, by loan size, score and income.', after: 'The processing fee is 0.50% plus taxes, and prepaying a floating-rate loan is free.',
    also: ['icici home loan emi', 'icici home loan', 'icici home loan interest rate', 'icici housing loan', 'icici home loan eligibility'], set: { amount: 5000000 }, chips: { rate: [9.25, 9.5, 10, 10.55] } },

  'personal-loan/icici': { h1: 'ICICI Bank Personal Loan EMI & Eligibility Calculator', lede: 'EMI, amount credited, APR and income needed at ICICI Bank\'s indicative rates.',
    says: 'Foreclosure costs 3%, and nothing once 24 EMIs are paid.',
    before: 'ICICI Bank\'s personal loan rates run from 10.25% to 16.50%, with a mean of 11.60%.', after: 'Closing early costs 3%, and nothing once 24 EMIs are paid.',
    also: ['icici personal loan', 'icici personal loan emi', 'icici personal loan interest rate', 'icici personal loan eligibility'], set: { fee: 2 }, chips: { rate: [10.25, 11.6, 14, 16.5] } },
  'personal-loan/hdfc': { h1: 'HDFC Bank Personal Loan EMI & Eligibility Calculator', lede: 'EMI, amount credited, APR and income needed at HDFC Bank\'s indicative rates.',
    says: 'The fee is capped at ₹6,500 whatever the loan; closing early costs 2% to 4%.',
    before: 'HDFC Bank charges salaried borrowers 10.50% to 24.00%, with a mean of 12.16%.', after: 'The fee stops at ₹6,500 plus GST; closing early costs 2% to 4%.',
    also: ['hdfc personal loan', 'hdfc personal loan emi', 'hdfc personal loan interest rate', 'hdfc personal loan eligibility'], set: { fee: 1.3 }, chips: { rate: [10.5, 12.16, 15, 18] },
    hints: { fee: 'Opens at HDFC Bank\'s most, ₹6,500 on any loan. Change it to your own quote. 18% GST is added.' } },
  'personal-loan/sbi': { h1: 'SBI Personal Loan EMI & Eligibility Calculator', lede: 'EMI, amount credited, APR and income needed at SBI\'s indicative rates.',
    says: 'SBI allows EMIs of up to 65% of net monthly income and lends up to 30 times it.',
    before: 'SBI\'s personal loan rates run from 10.00% to 15.00%, with a mean of 11.54%.', after: 'SBI allows EMIs of up to 65% of net income and charges 2% on a prepayment.',
    also: ['sbi personal loan', 'sbi personal loan emi', 'sbi personal loan interest rate', 'sbi personal loan eligibility', 'sbi xpress credit'], set: { fee: 1.5, foir: 65 }, chips: { rate: [10, 11.54, 13, 15] },
    hints: { fee: 'Opens at SBI\'s most: 1.50%, from ₹1,000 to ₹15,000. 18% GST is added.', foir: 'SBI\'s own limit is 65% of net monthly income.' } },
  'personal-loan/axis-bank': { h1: 'Axis Bank Personal Loan EMI Calculator', lede: 'EMI, amount credited and the true yearly cost at Axis Bank\'s indicative rates.',
    says: 'From the 12th EMI you may prepay 25% of the balance each year free of charge.',
    before: 'Axis Bank\'s fixed personal loan rates run from 9.40% to 21.55%; recent loans averaged 12.79%.', after: 'After 12 EMIs you may prepay a quarter of the balance each year free.',
    also: ['axis personal loan', 'axis bank personal loan emi', 'axis personal loan interest rate', 'axis bank loan emi'], set: { fee: 2 }, chips: { rate: [9.4, 12.79, 15, 18] } },

  'education-loan/sbi': { h1: 'SBI Education Loan EMI & Moratorium Calculator', lede: 'EMI after the course, and what the moratorium adds, at SBI\'s indicative rates.',
    says: 'Repayment runs for up to 15 years, starting 12 months after the course.',
    before: 'SBI\'s Student Loan costs 10.15% above ₹7.5 lakh and 10.65% up to it, or 0.50% less for women.', after: 'There is no fee up to ₹10 lakh.',
    also: ['sbi education loan', 'sbi student loan', 'sbi education loan interest rate', 'sbi education loan emi', 'sbi global ed vantage', 'sbi scholar loan'], set: { amount: 2000000, repay: 10 }, chips: { rate: [8.4, 9.65, 10.15, 10.65], amount: [1000000, 2000000, 3000000, 5000000] },
    notes: ['The page opens on more than ₹7.5 lakh at the Student Loan rate. Set 10.65% for a smaller loan, or the rate of the scheme your institute falls under.'] },
  'education-loan/hdfc-credila': { h1: 'HDFC Credila Education Loan EMI & Moratorium Calculator', lede: 'EMI after the course, and what the moratorium adds, at Credila\'s published starting rate.',
    says: 'Its fee is up to 1.25%, and there is no prepayment charge.',
    before: 'Credila, formerly HDFC Credila, starts at 9.95% for a loan with security and publishes no upper rate.', after: 'Its fee is up to 1.25%, and prepaying is free.',
    also: ['hdfc credila', 'credila education loan', 'hdfc credila education loan', 'credila interest rate', 'hdfc education loan', 'credila emi'], set: { amount: 4000000, course: 2, repay: 10 }, chips: { rate: [9.95, 11, 12, 13], amount: [2000000, 3000000, 4000000, 5000000] } },
};

const LAW: Record<LoanProduct, (l: Paged) => Source[]> = {
  'gold-loan': (l) => [l.lenderType === 'NBFC'
    ? { label: 'RBI, Lending Against Gold and Silver Collateral Directions 2025, RBI/2025-26/47 (the limits for every lender, NBFCs included)', href: GOLD_READ.all.url, date: GOLD_READ.all.read }
    : { label: 'RBI, Commercial Banks - Credit Facilities Directions 2025, paragraphs 34 to 45 (loans against gold)', href: GOLD_READ.ltv.url, date: GOLD_READ.ltv.read }],
  'home-loan': () => [{ label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraphs 349, 352 and 353(1) (rate resets and prepayment)', href: RULES.floatingReset.url, date: RULES.floatingReset.read }],
  'personal-loan': () => [{ label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraph 348 (the annual percentage rate)', href: RULES.apr.url, date: RULES.apr.read }],
  'education-loan': (l) => (l.lenderType === 'NBFC' ? [] : [{ label: 'RBI, Commercial Banks - Responsible Business Conduct Directions 2025, paragraphs 352 and 353(1) (prepayment)', href: RULES.prepaymentCharges.url, date: RULES.prepaymentCharges.read }]),
};
const SUM: Record<LoanProduct, string> = {
  'gold-loan': 'The gold is valued at the 24K price shown, by weight and purity. Lenders use the lower of the previous day\'s price and the 30-day average.',
  'home-loan': 'Interest is charged monthly on the reducing balance.',
  'personal-loan': 'The fee and its GST are taken out of the loan before it is credited. APR counts the interest, the fee and the GST, as the APR calculator does.',
  'education-loan': 'The loan is paid out in yearly parts, with simple interest added when EMIs start, unless you choose otherwise. Subsidies are not included.',
};

/** What GST does to the fee on this page, and on whose word. */
const gstSaid = (l: Paged) => (l.feeGst === 'included' ? `${l.shortName} publishes this fee with tax included, so no GST is added to it.`
  : l.feeGst === 'unsaid' ? `${l.shortName} does not say beside this fee whether GST is in it. ${GST}% is added here as an assumption, so your fee may be lower.`
  : `GST is assumed at ${GST}% of the processing fee, which ${l.shortName} charges on top of it.`);
/** Where the income a page asks for comes from: a share of income, which is the lender's own only where it publishes one. */
const foirSaid = (l: Paged, own: Own) => `Income needed is worked at ${own.set?.foir ?? 50}% FOIR (indicative): all EMIs take that share of in-hand income, and you have no other EMI. ${own.set?.foir ? `${own.set.foir}% is the most ${l.shortName} publishes.` : `${l.shortName} sets its own share.`}`;

function page(l: Paged): LenderPage {
  const key = `${l.product}/${l.slug}`, own = PAGES[key], under = PARENT[l.product], what = WHAT[l.product];
  if (!own) throw new Error(`${key} is in the registry but has no words in src/lenders/pages.ts`);
  const brief: Brief = { slug: `${under}/${l.slug}`, under, short: l.shortName, set: { ...own.set, rate: l.defaultRate }, max: own.max, chips: own.chips, fees: l.fees, gst: GST, gstIn: l.feeGst === 'included' || undefined, bands: own.bands, ways: own.ways, before: own.before, after: own.after,
    hints: { ...(own.set?.fee !== undefined ? { fee: `Opens at ${l.shortName}'s published charge: ${l.feeShort[0]!.toLowerCase() + l.feeShort.slice(1)}. ${l.feeGst === 'included' ? 'GST is in it already.' : `${GST}% GST is added.`}` } : {}), ...own.hints } };
  const core = MAKE[l.product](brief), rate = pct(l.defaultRate), titled = `${own.h1}: ${rate}`;
  return {
    ...core, under, lender: l, brief, also: own.also, name: `${l.shortName} ${what}`, h1: own.h1, lede: own.lede,
    title: () => (titled.length <= 65 ? titled : own.h1),
    description: (r) => `${l.shortName} ${what} at ${rate}: ${l.product === 'gold-loan' ? `${r.figures[0]!.value} a gram on 22K gold` : l.product === 'education-loan' ? `EMI ${r.headline.value} after the course` : `EMI ${r.headline.value} on ${r.caseLine.split(' at ')[0]}`}. ${own.says}`,
    conventions: [
      `The rate opens at ${rate}, ${l.defaultNote}. It is indicative: your own depends on your profile and the day.`,
      `Published rates: ${l.rateNote}`,
      `Processing fee: ${l.processingFeeNote}`,
      ...(l.product === 'gold-loan' || l.product === 'personal-loan' ? [gstSaid(l)] : []), ...(l.product === 'home-loan' || l.product === 'personal-loan' ? [foirSaid(l, own)] : []),
      l.ltvOrEligibilityNote, ...(own.notes ?? []), SUM[l.product],
      'Fees and rates of other lenders in the table are what each publishes. It is not a ranking, and other lenders offer these loans too.',
    ],
    sources: [{ label: l.sourceLabel, href: l.sourceUrl, date: l.lastVerified }, ...(l.also ?? []).map((s) => ({ ...s, date: l.lastVerified })), ...LAW[l.product](l)],
    checked: l.lastVerified, related: [under, ...RELATED[l.product]],
    card: (r) => `${l.shortName} ${what}: ${r.headline.value}`,
  };
}
const RELATED: Record<LoanProduct, string[]> = {
  'gold-loan': ['daily-interest-calculator', 'apr-calculator', 'personal-loan-eligibility-calculator'], 'home-loan': ['home-loan-eligibility-calculator', 'home-loan-balance-transfer-calculator', 'loan-prepayment-calculator'],
  'personal-loan': ['personal-loan-eligibility-calculator', 'apr-calculator', 'credit-card-interest-calculator'], 'education-loan': ['home-loan-eligibility-calculator', 'sip-goal-calculator', 'loan-prepayment-calculator'],
};
/** The fee a page opens with, in rupees, for its words. */
export const feeOn = (l: Paged, loan: number) => lenderFee(l.fees, loan);
/** The same with GST, as the page adds it. */
export const feePaid = (l: Paged, loan: number) => feeWithGst(feeOn(l, loan), l.feeGst === 'included' ? 0 : GST).total;
export const FILES: Record<LoanProduct, string> = { 'gold-loan': 'gold-loan-lenders', 'home-loan': 'home-loan-lenders', 'personal-loan': 'personal-loan-lenders', 'education-loan': 'education-loan-lenders' };
export const LENDER_PAGES: LenderPage[] = PAGED.map(page);
export const HELD_PAGES = HELD_LENDERS.map((l) => ({ slug: `${PARENT[l.product]}/${l.slug}`, why: l.hold! }));
const lawful = (l: Paged) => l.name.replace(/ \(formerly.*\)$/, '');
/** The line under every lender page's summary, word for word the owner's (28-12-2026). `scripts/audit-aio.mjs` and `scripts/check.mjs` look for it. */
export const disclaimer = (l: Paged) => { const name = lawful(l); return `Independent reference calculator by ArthaMetic — not affiliated with or endorsed by ${name}. Confirm final rates and fees directly on ${name}${name.endsWith('s') ? "'" : "'s"} official website.`; };
