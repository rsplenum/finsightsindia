/** What each lender publishes about its own loans, and where: the one list behind every lender page (src/lenders/) and every table that compares lenders.
 *
 * Each figure was read on the lender's own site, or in its own filing with the exchange, on `lastVerified`; nothing here is from an aggregator or from
 * memory. Where two pages of one lender disagree, the table of rates and charges is used and the difference is said in `rateNote`. A figure the lender does not
 * publish is left out (`maxRate` of a lender that says only "from"), never filled in. An entry with `hold` lacks a figure that could not be read at an official
 * source: it has no page, stands in no table, and says what would release it.
 *
 * Read only when the site is built. What a page's script needs of its own lender is written into that page (`briefOf` in src/lenders/pages.ts). */
import type { FeeBand } from '../../engine/lender-loans';

export type LoanProduct = 'gold-loan' | 'home-loan' | 'personal-loan' | 'education-loan';
export type LenderType = 'Public Sector Bank' | 'Private Bank' | 'NBFC' | 'HFC';

export interface Lender {
  /** The last part of the page's address: "sbi" in /gold-loan-calculator/sbi/. */
  slug: string;
  name: string; shortName: string; lenderType: LenderType; product: LoanProduct;
  /** Yearly rates in per cent, least and most, as published. No most: the lender gives only a starting rate. */
  minRate?: number; maxRate?: number;
  /** What the page opens at, and why that figure. */
  defaultRate?: number; defaultNote?: string;
  /** The lowest rate published for a loan repaid by EMI, where `minRate` is for another kind of loan: the rate the table of lenders works at. And what to say of it. */
  emiRate?: number; emiNote?: string;
  /** What the published range covers, and the day it took effect where the lender says so. */
  rateNote: string;
  /** The charge in full; the same in a table's cell; and in figures, for the sums. All before GST unless said. */
  processingFeeNote: string; feeShort: string; fees: FeeBand[];
  /** Months. */
  maxTenure: number;
  ltvOrEligibilityNote: string; prepaymentRule: string;
  /** GST on the fee, where the lender does not say it comes on top: already in the published figure, or not mentioned beside it. */
  feeGst?: 'included' | 'unsaid';
  sourceUrl: string; sourceLabel: string; lastVerified: string;
  /** The last day the lender's own paper gives a figure for, and which figure that is. `npm run rates` names every one that has passed. */
  validThrough?: string; expires?: string;
  /** Other pages of the same lender the entry was read from. */
  also?: { label: string; href: string }[];
  /** Compared with others only: no page of its own here. */
  peerOnly?: boolean;
  hold?: string;
}

const ON = '2026-12-28';
const GOLD: Lender[] = [
  { slug: 'sbi', name: 'State Bank of India', shortName: 'SBI', lenderType: 'Public Sector Bank', product: 'gold-loan',
    minRate: 9.3, maxRate: 10.35, emiRate: 10.35, emiNote: 'SBI\'s EMI loans are at 10.35%; its lower rates are for loans repaid at maturity.', defaultRate: 10.35, defaultNote: 'the rate for a gold loan repaid by EMI (one-year MCLR of 8.95% plus 1.40%)',
    rateNote: '10.35% for EMI and overdraft gold loans, 9.40% for a 12-month and 9.30% for a 6-month loan repaid at maturity.',
    processingFeeNote: '0.25% on loans of ₹50,000 to ₹2 lakh (minimum ₹250), 0.15% from ₹2 lakh to ₹25 lakh (minimum ₹500), and 0.15% above that (₹3,750 to ₹7,500), plus GST, until 31 March 2027. The appraiser\'s charge is extra.',
    feeShort: '0.15% to 0.25%', fees: [{ upTo: 200000, pct: 0.25, min: 250 }, { upTo: 2500000, pct: 0.15, min: 500 }, { pct: 0.15, min: 3750, max: 7500 }],
    maxTenure: 36, ltvOrEligibilityNote: 'SBI keeps a margin of 28% on an EMI loan, 26% on an overdraft, 30% on a 6-month and 35% on a 12-month loan repaid at maturity, so it lends 72%, 74%, 70% and 65% of the gold\'s value.',
    prepaymentRule: 'No prepayment penalty and no foreclosure charge.',
    sourceUrl: 'https://sbi.bank.in/web/personal-banking/loans/gold-loan/personal-gold-loans', sourceLabel: 'State Bank of India, Personal Gold Loans (rates, margins and charges)', lastVerified: ON,
    validThrough: '2027-03-31', expires: 'its processing fees' },
  { slug: 'hdfc', name: 'HDFC Bank', shortName: 'HDFC Bank', lenderType: 'Private Bank', product: 'gold-loan',
    minRate: 9.1, maxRate: 24, defaultRate: 11.22, defaultNote: 'the average rate HDFC Bank publishes for its gold loans',
    rateNote: '9.10% to 24.00%, with a published average of 11.22%.',
    processingFeeNote: 'Up to 1% of the loan plus taxes; none on loans below ₹2.5 lakh. Valuation costs ₹350 to ₹1,500 by loan size.',
    feeShort: 'Up to 1%', fees: [{ upTo: 249999, pct: 0 }, { pct: 1 }],
    maxTenure: 42, ltvOrEligibilityNote: 'HDFC Bank says a loan above 75% of the gold\'s value is only for business and farm borrowers, so a personal loan is held at 75% here.',
    prepaymentRule: '2% if closed within 30 days, 1% up to 180 days, nothing after that.',
    sourceUrl: 'https://www.hdfc.bank.in/gold-loan/interest-rates-and-charges', sourceLabel: 'HDFC Bank, Gold Loan interest rates and charges', lastVerified: ON,
    also: [{ label: 'HDFC Bank, Gold Loan (tenure, repayment and the 75% limit)', href: 'https://www.hdfc.bank.in/gold-loan' }] },
  { slug: 'icici', name: 'ICICI Bank', shortName: 'ICICI Bank', lenderType: 'Private Bank', product: 'gold-loan',
    minRate: 9, maxRate: 16, defaultRate: 10.96, defaultNote: 'the mean rate ICICI Bank publishes for its gold loans',
    rateNote: '9.00% to 16.00%, with a published mean of 10.96%. The same page advertises rates from 8.75%.',
    processingFeeNote: 'Up to 2% of the loan. Valuation costs ₹500 on loans up to ₹3 lakh, ₹1,000 up to ₹5 lakh and ₹1,500 up to ₹10 lakh, plus GST.',
    feeShort: 'Up to 2%', fees: [{ pct: 2 }], feeGst: 'unsaid',
    maxTenure: 36, ltvOrEligibilityNote: 'ICICI Bank\'s rate page states no lower limit of its own, so RBI\'s 85%, 80% and 75% apply here.',
    prepaymentRule: '2% within 30 days, 1% within 90, 0.50% within 180, nothing after. On a 6-month loan the steps are 30, 60 and 120 days.',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/loans/gold-loan/interest-rate-and-charges', sourceLabel: 'ICICI Bank, Gold Loan interest rates and charges', lastVerified: ON },
  { slug: 'muthoot', name: 'Muthoot Finance', shortName: 'Muthoot Finance', lenderType: 'NBFC', product: 'gold-loan',
    minRate: 9, maxRate: 25, emiNote: 'Muthoot Finance\'s 9% is for interest paid monthly; it publishes no rate for EMIs.', defaultRate: 18, defaultNote: 'the rate of its Medium Value scheme (MVI, loans up to ₹5 lakh) when each month\'s interest is paid on time',
    rateNote: 'From 9% when interest is paid every month. Schemes start from a base rate of up to 25%, less a rebate for paying monthly.',
    processingFeeNote: 'A security charge of 0.30%, from ₹150 to ₹1,500, outside South India; 1% plus a token charge in the south.',
    feeShort: '0.30%, up to ₹1,500', fees: [{ pct: 0.3, min: 150, max: 1500 }], feeGst: 'unsaid',
    maxTenure: 36, ltvOrEligibilityNote: 'Its monthly-interest schemes lend 85% up to ₹2.5 lakh, 80% up to ₹5 lakh and 75% above, the full RBI limit.',
    prepaymentRule: 'No foreclosure or prepayment charge.',
    sourceUrl: 'https://www.muthootfinance.com/gold-loan/interest-rate', sourceLabel: 'Muthoot Finance, Gold Loan interest rates and schemes', lastVerified: ON,
    also: [{ label: 'Muthoot Finance, Gold Loan (charges and early closure)', href: 'https://www.muthootfinance.com/gold-loan' }, { label: 'Muthoot Finance, loan policy (tenure and LTV)', href: 'https://cdn.muthootfinance.com/sites/default/files/files/2026-08/loan-policy-updated-v3.pdf' }] },
  { slug: 'pnb', name: 'Punjab National Bank', shortName: 'PNB', lenderType: 'Public Sector Bank', product: 'gold-loan',
    rateNote: 'RLLR of 8.85% from 5 December 2026, read in the bank\'s exchange filing.', processingFeeNote: 'Not read at an official source.', feeShort: 'Not verified', fees: [],
    maxTenure: 12, ltvOrEligibilityNote: 'Not read at an official source.', prepaymentRule: 'Not read at an official source.',
    sourceUrl: 'https://www.bseindia.com/xml-data/corpfiling/AttachHis/c2d014a9-0ca7-400b-93c8-9d962d5a6a52.pdf', sourceLabel: 'Punjab National Bank, exchange filing on its RLLR', lastVerified: ON,
    hold: 'PNB\'s site refuses automated reading. Its RLLR is verified, but not the spread it adds for a gold loan, nor its processing fee. Needed: the bank\'s own gold loan rate page or rate circular dated on or after 5 December 2026.' },
  { slug: 'canara-bank', name: 'Canara Bank', shortName: 'Canara Bank', lenderType: 'Public Sector Bank', product: 'gold-loan',
    rateNote: 'Not read at an official source.', processingFeeNote: 'Not read at an official source.', feeShort: 'Not verified', fees: [],
    maxTenure: 12, ltvOrEligibilityNote: 'Not read at an official source.', prepaymentRule: 'Not read at an official source.',
    sourceUrl: 'https://canarabank.bank.in/', sourceLabel: 'Canara Bank', lastVerified: ON,
    hold: 'Canara Bank\'s site refuses automated reading, and no filing with its current RLLR was found. Needed: the bank\'s own gold loan rate page or rate circular dated on or after 5 December 2026.' },
  { slug: 'iob', name: 'Indian Overseas Bank', shortName: 'IOB', lenderType: 'Public Sector Bank', product: 'gold-loan',
    minRate: 9.55, maxRate: 9.65, emiRate: 9.65, emiNote: 'IOB\'s 9.55% is for women and repaid at maturity, so its EMI is at 9.65%.', defaultRate: 9.65, defaultNote: 'the rate of its general jewel loan (RLLR of 8.85% plus 0.80%)',
    rateNote: 'RLLR of 8.85% plus 0.80% on jewel loans, and plus 0.70% on Swarna Lakshmi, its scheme for women.',
    processingFeeNote: '0.30% on loans up to ₹3 lakh and 0.50% above, plus GST, in the bank\'s schedule of 10 July 2024. No charge for releasing the jewels.',
    feeShort: '0.30% to 0.50%', fees: [{ upTo: 300000, pct: 0.3 }, { pct: 0.5 }],
    maxTenure: 60, ltvOrEligibilityNote: 'IOB lends up to ₹50 lakh for each borrower. Its Suvidha scheme states a 25% margin, which is 75% of the value; RBI\'s limits apply here.',
    prepaymentRule: 'No foreclosure or prepayment charge on any jewel loan scheme.',
    sourceUrl: 'https://www.iob.bank.in/en/advance-jewel-loan-interest-rates', sourceLabel: 'Indian Overseas Bank, jewel loan interest rates', lastVerified: ON,
    also: [{ label: 'Indian Overseas Bank, Jewel Loan (schemes, limits and early closure)', href: 'https://www.iob.bank.in/en/jewel-loan' }, { label: 'Indian Overseas Bank, service charges on advances, 10 July 2024', href: 'https://www.iob.bank.in/documents/d/guest/iobservice-charges-related-to-general-advances-priority-non-priority-10072024' }] },
  { slug: 'bank-of-baroda', name: 'Bank of Baroda', shortName: 'Bank of Baroda', lenderType: 'Public Sector Bank', product: 'gold-loan',
    minRate: 9, maxRate: 9.75, defaultRate: 9.65, defaultNote: 'the floating rate for EMI and maturity loans (BRLLR of 8.65%, 0.25% strategic premium and 0.75%)',
    rateNote: '9.65% floating on EMI and maturity loans, 9.75% on an overdraft, or a fixed 9.00%.',
    processingFeeNote: 'None up to ₹3 lakh; above that 0.50%, up to ₹3,500, plus GST. The assayer\'s charge is ₹100 to ₹600.',
    feeShort: 'Nil to 0.50%', fees: [{ upTo: 300000, pct: 0 }, { pct: 0.5, max: 3500 }],
    maxTenure: 36, ltvOrEligibilityNote: 'Bank of Baroda\'s own limits are lower than RBI\'s: 75% below ₹2.25 lakh, 70% up to ₹5 lakh and 65% above.',
    prepaymentRule: 'No prepayment or foreclosure charge.',
    sourceUrl: 'https://bankofbaroda.bank.in/loans/lending-against-collaterals/lending-against-gold-collateral/consumption-purposes', sourceLabel: 'Bank of Baroda, loans against gold for consumption', lastVerified: ON,
    also: [{ label: 'Bank of Baroda, retail loan rates (BRLLR and strategic premium)', href: 'https://bankofbaroda.bank.in/interest-rate-and-service-charges/retail-loans-interest-rates' }] },
  { slug: 'bajaj-finserv', name: 'Bajaj Finserv', shortName: 'Bajaj Finserv', lenderType: 'NBFC', product: 'gold-loan',
    minRate: 9.5, maxRate: 24.75, emiNote: 'Bajaj Finserv collects interest in between and the loan at the end, so its EMI is for comparison only.', defaultRate: 9.5, defaultNote: 'its lowest published rate, as it publishes no average',
    rateNote: '9.50% to 24.75%.',
    processingFeeNote: '0.25% of the loan with taxes included, from ₹150 to ₹5,000, taken out of the loan. Part-release of ornaments costs ₹149.',
    feeShort: '0.25%, up to ₹5,000', fees: [{ pct: 0.25, min: 150, max: 5000 }], feeGst: 'included',
    maxTenure: 12, ltvOrEligibilityNote: 'It lends up to RBI\'s limits: 85% to ₹2.5 lakh, 80% to ₹5 lakh and 75% above, from ₹5,000 to ₹2 crore.',
    prepaymentRule: 'No charge for full or part prepayment.',
    sourceUrl: 'https://www.bajajfinserv.in/gold-loan-interest-rate-and-charges', sourceLabel: 'Bajaj Finserv, Gold Loan interest rate and charges', lastVerified: ON },
  { slug: 'manappuram', name: 'Manappuram Finance', shortName: 'Manappuram', lenderType: 'NBFC', product: 'gold-loan',
    minRate: 9.5, maxRate: 24, emiRate: 11.35, emiNote: 'Manappuram\'s EMI schemes start at 11.35%.', defaultRate: 11.5, defaultNote: 'the rate of its SA+1 scheme (loans of ₹1.95 lakh to ₹20 lakh) when interest is paid every month',
    rateNote: '9.50% to 24% by scheme and by how often interest is paid; 24% is the base rate. It gives an annualised 26.82% for its 12-month scheme.',
    processingFeeNote: 'A flat ₹30 with tax included. Its rates page says insurance, postage and stationery may be charged as well.',
    feeShort: '₹30', fees: [{ flat: 30 }], feeGst: 'included',
    maxTenure: 12, ltvOrEligibilityNote: 'Loans from ₹10,000; the rate falls as the loan grows. RBI\'s limits of 85%, 80% and 75% apply to it as to every lender.',
    prepaymentRule: 'No prepayment line is published on its rates page, so ask for it in the Key Facts Statement.',
    sourceUrl: 'https://www.manappuram.com/gold-loan/gold-loan-interest-rates', sourceLabel: 'Manappuram Finance, Gold Loan interest rates by scheme', lastVerified: ON,
    also: [{ label: 'Manappuram Finance, operational gold loan schemes (rates by size and tenure)', href: 'https://www.manappuram.com/gold-loan/operational-schemes' }] },
  { slug: 'axis-bank', name: 'Axis Bank', shortName: 'Axis Bank', lenderType: 'Private Bank', product: 'gold-loan', peerOnly: true,
    minRate: 9.75, maxRate: 17, rateNote: '9.75% to 17%.', processingFeeNote: 'Up to 1.5% of the sanctioned loan plus taxes.', feeShort: 'Up to 1.5%', fees: [{ pct: 1.5 }],
    maxTenure: 36, ltvOrEligibilityNote: '₹50,001 to ₹40 lakh.', prepaymentRule: '2% within 6 months, nothing after.',
    sourceUrl: 'https://www.axis.bank.in/loans/gold-loan/interest-rates-charges', sourceLabel: 'Axis Bank, Gold Loan interest rates and charges', lastVerified: ON },
];

const HOME: Lender[] = [
  { slug: 'hdfc', name: 'HDFC Bank', shortName: 'HDFC Bank', lenderType: 'Private Bank', product: 'home-loan',
    minRate: 8.6, maxRate: 14.05, defaultRate: 8.6, defaultNote: 'the lowest rate in HDFC Bank\'s rate table; the rate you are offered may be higher',
    rateNote: 'RBI\'s repo rate of 6.00% plus 2.60% to 8.05%, which is 8.60% to 14.05%. Other pages of the bank advertise rates from 8.10%.',
    processingFeeNote: 'Up to 0.50% of the loan or ₹3,000, whichever is higher, plus taxes.',
    feeShort: 'Up to 0.50%', fees: [{ pct: 0.5, min: 3000 }],
    maxTenure: 360, ltvOrEligibilityNote: 'RBI allows a loan of up to 90%, 80% or 75% of the home\'s price by loan size.',
    prepaymentRule: 'No charge on a floating-rate loan to an individual, unless it is for business. On a fixed rate, 2% plus taxes, except from your own funds.',
    sourceUrl: 'https://homeloans.hdfc.bank.in/checklist/home-loan-interest-rates', sourceLabel: 'HDFC Bank, home loan interest rates', lastVerified: ON,
    also: [{ label: 'HDFC Bank, home loan fees and prepayment charges', href: 'https://homeloans.hdfc.bank.in/checklist/documents-charges' }] },
  { slug: 'sbi', name: 'State Bank of India', shortName: 'SBI', lenderType: 'Public Sector Bank', product: 'home-loan',
    minRate: 8, maxRate: 9.3, defaultRate: 8, defaultNote: 'the lowest rate on SBI\'s card, for the best credit scores',
    rateNote: '8.00% to 9.30% on a home term loan by CIBIL score, from 15 December 2026. SBI\'s external benchmark rate is 8.65%; Maxgain overdraft runs from 8.50% to 9.80%.',
    processingFeeNote: 'SBI advertises 50% off its card rate, and a full waiver in selected cases. The card amount itself could not be read, so ask for it in writing.',
    feeShort: '50% off card rate', fees: [],
    maxTenure: 360, ltvOrEligibilityNote: 'The rate follows the CIBIL score, with 0.10% more for a borrower without a salary whose score is under 825.',
    prepaymentRule: 'No prepayment penalty.',
    sourceUrl: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/home-loans-interest-rates-current', sourceLabel: 'State Bank of India, home loan interest rate card from 15 December 2026', lastVerified: ON,
    also: [{ label: 'State Bank of India, processing fees', href: 'https://sbi.bank.in/web/interest-rates/interest-rates/processing-fees' }, { label: 'State Bank of India, YONO home loan (tenure)', href: 'https://sbi.bank.in/web/yono/home-loan' }, { label: 'State Bank of India, NRI home loan (prepayment)', href: 'https://sbi.bank.in/web/nri/loans/home-loan' }] },
  { slug: 'icici', name: 'ICICI Bank', shortName: 'ICICI Bank', lenderType: 'Private Bank', product: 'home-loan',
    minRate: 9.25, maxRate: 10.55, defaultRate: 9.25, defaultNote: 'the lowest rate in ICICI Bank\'s table, for salaried borrowers with a score of 750 or more',
    rateNote: '9.25% to 10.55% on a floating rate by loan size, credit score and income type, valid to 31 December 2026. A pre-approved loan is advertised from 8.50%.',
    processingFeeNote: '0.50% of the loan plus taxes.',
    feeShort: '0.50%', fees: [{ pct: 0.5 }],
    maxTenure: 360, ltvOrEligibilityNote: 'The top of the range rises with the loan: 10.15% up to ₹35 lakh, 10.30% to ₹75 lakh and 10.40% above, for a salaried borrower.',
    prepaymentRule: 'No charge on a floating-rate loan.',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/loans/home-loan/interest-rates', sourceLabel: 'ICICI Bank, home loan interest rates, December 2026', lastVerified: ON,
    validThrough: '2026-12-31', expires: 'its home loan rates',
    also: [{ label: 'ICICI Bank, Home Loan (tenure and prepayment)', href: 'https://www.icici.bank.in/personal-banking/loans/home-loan' }] },
  { slug: 'pnb', name: 'PNB and PNB Housing Finance', shortName: 'PNB', lenderType: 'Public Sector Bank', product: 'home-loan',
    rateNote: 'PNB\'s RLLR of 8.85% from 5 December 2026 was read in its exchange filing.', processingFeeNote: 'Not read at an official source.', feeShort: 'Not verified', fees: [],
    maxTenure: 360, ltvOrEligibilityNote: 'Not read at an official source.', prepaymentRule: 'Not read at an official source.',
    sourceUrl: 'https://www.bseindia.com/xml-data/corpfiling/AttachHis/c2d014a9-0ca7-400b-93c8-9d962d5a6a52.pdf', sourceLabel: 'Punjab National Bank, exchange filing on its RLLR', lastVerified: ON,
    hold: 'Both lenders\' sites refuse automated reading. PNB Housing\'s exchange filing gives the yield on its loans, not the rates it offers. Needed: each lender\'s own home loan rate page or rate card dated on or after 5 December 2026.' },
  { slug: 'axis-bank', name: 'Axis Bank', shortName: 'Axis Bank', lenderType: 'Private Bank', product: 'home-loan', peerOnly: true,
    minRate: 8.4, maxRate: 9.8, rateNote: 'Repo rate plus 2.40% to 3.80%.', processingFeeNote: 'Up to 1% or ₹10,000, whichever is higher, plus GST.', feeShort: 'Up to 1%', fees: [{ pct: 1, min: 10000 }],
    maxTenure: 360, ltvOrEligibilityNote: 'By profile.', prepaymentRule: 'No charge on a floating rate.',
    sourceUrl: 'https://www.axis.bank.in/loans/home-loan/interest-rates-charges', sourceLabel: 'Axis Bank, home loan interest rates and charges', lastVerified: ON },
  { slug: 'bank-of-baroda', name: 'Bank of Baroda', shortName: 'Bank of Baroda', lenderType: 'Public Sector Bank', product: 'home-loan', peerOnly: true,
    minRate: 7.9, maxRate: 9.65, rateNote: 'BRLLR less 0.75% to plus 1.00%, at its present BRLLR of 8.65%.', processingFeeNote: '₹8,500 to ₹25,000 by loan size, plus GST.', feeShort: '₹8,500 to ₹25,000', fees: [{ upTo: 5000000, flat: 15000 }, { flat: 25000 }],
    maxTenure: 360, ltvOrEligibilityNote: 'By loan size and CIBIL score.', prepaymentRule: 'No prepayment penalty.',
    sourceUrl: 'https://bankofbaroda.bank.in/loans/home-loan/baroda-home-loan', sourceLabel: 'Bank of Baroda, Baroda Home Loan', lastVerified: ON },
  { slug: 'kotak', name: 'Kotak Mahindra Bank', shortName: 'Kotak Bank', lenderType: 'Private Bank', product: 'home-loan', peerOnly: true,
    minRate: 8.25, rateNote: 'From 8.25%; no upper rate is published.', processingFeeNote: 'Up to 2% plus taxes.', feeShort: 'Up to 2%', fees: [{ pct: 2 }],
    maxTenure: 300, ltvOrEligibilityNote: 'By profile.', prepaymentRule: 'No charge to an individual on a floating rate.',
    sourceUrl: 'https://www.kotak.bank.in/en/personal-banking/loans/home-loan.html', sourceLabel: 'Kotak Mahindra Bank, Home Loan', lastVerified: ON },
];

const PERSONAL: Lender[] = [
  { slug: 'icici', name: 'ICICI Bank', shortName: 'ICICI Bank', lenderType: 'Private Bank', product: 'personal-loan',
    minRate: 10.25, maxRate: 16.5, defaultRate: 11.6, defaultNote: 'the mean rate ICICI Bank publishes for its personal loans',
    rateNote: '10.25% to 16.50%, with a published mean of 11.60%.',
    processingFeeNote: 'Up to 2% of the loan plus taxes.', feeShort: 'Up to 2%', fees: [{ pct: 2 }],
    maxTenure: 84, ltvOrEligibilityNote: 'Up to ₹50 lakh for 12 to 84 months.',
    prepaymentRule: '3% of the balance, and nothing once 24 EMIs are paid.',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/loans/personal-loan/personal-loan-interest-rates', sourceLabel: 'ICICI Bank, personal loan interest rates and charges', lastVerified: ON,
    also: [{ label: 'ICICI Bank, Personal Loan (amount and tenure)', href: 'https://www.icici.bank.in/personal-banking/loans/personal-loan' }] },
  { slug: 'hdfc', name: 'HDFC Bank', shortName: 'HDFC Bank', lenderType: 'Private Bank', product: 'personal-loan',
    minRate: 10.5, maxRate: 24, defaultRate: 12.16, defaultNote: 'the mean rate HDFC Bank publishes for its personal loans',
    rateNote: '10.50% to 24.00% for salaried borrowers, with a published mean of 12.16%.',
    processingFeeNote: 'Up to ₹6,500 plus GST, whatever the loan.', feeShort: 'Up to ₹6,500', fees: [{ flat: 6500 }],
    maxTenure: 84, ltvOrEligibilityNote: 'Up to ₹1 crore for up to 84 months.',
    prepaymentRule: '4% of the balance up to 24 EMIs, 3% up to 36 and 2% after that.',
    sourceUrl: 'https://www.hdfc.bank.in/personal-loan/interest-rates-and-charges', sourceLabel: 'HDFC Bank, personal loan interest rates and charges', lastVerified: ON,
    also: [{ label: 'HDFC Bank, Personal Loan (amount and tenure)', href: 'https://www.hdfc.bank.in/personal-loan' }] },
  { slug: 'sbi', name: 'State Bank of India', shortName: 'SBI', lenderType: 'Public Sector Bank', product: 'personal-loan',
    minRate: 10, maxRate: 15, defaultRate: 11.54, defaultNote: 'the mean rate SBI publishes for its personal loans in the first quarter of 2026-27',
    rateNote: '10.00% to 15.00%: the two-year MCLR of 8.75% plus 1.25% to 6.25%.',
    processingFeeNote: 'Up to 1.50%, from ₹1,000 to ₹15,000, plus GST. Half of that for government staff and for a CIBIL score of 800 or more.', feeShort: 'Up to 1.50%', fees: [{ pct: 1.5, min: 1000, max: 15000 }],
    maxTenure: 84, ltvOrEligibilityNote: 'Up to ₹50 lakh or 30 times net monthly income, with EMIs of up to 65% of that income.',
    prepaymentRule: '2% of the amount prepaid, with waivers for some borrowers.',
    sourceUrl: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/personal-loans-schemes', sourceLabel: 'State Bank of India, personal loan interest rates', lastVerified: ON,
    also: [{ label: 'State Bank of India, SBI Personal Loan (eligibility, fee and prepayment)', href: 'https://sbi.bank.in/web/personal-banking/loans/personal-loans/sbi-personal-loan' }] },
  { slug: 'axis-bank', name: 'Axis Bank', shortName: 'Axis Bank', lenderType: 'Private Bank', product: 'personal-loan',
    minRate: 9.4, maxRate: 21.55, defaultRate: 12.79, defaultNote: 'the mean rate on loans Axis Bank gave out from July to September 2026',
    rateNote: '9.40% to 21.55% on a fixed rate. Loans given out from July to September 2026 ran from 8.75%, with a mean of 12.79%.',
    processingFeeNote: 'Up to 2% of the loan plus GST.', feeShort: 'Up to 2%', fees: [{ pct: 2 }],
    maxTenure: 84, ltvOrEligibilityNote: '₹50,000 to ₹50 lakh for up to 84 months.',
    prepaymentRule: '3% up to 36 EMIs and 2% after. On loans of ₹15 lakh or more closed from your own funds, nothing after 12 EMIs.',
    sourceUrl: 'https://www.axis.bank.in/loans/personal-loan/interest-rates-charges', sourceLabel: 'Axis Bank, personal loan interest rates and charges', lastVerified: ON },
  { slug: 'kotak', name: 'Kotak Mahindra Bank', shortName: 'Kotak Bank', lenderType: 'Private Bank', product: 'personal-loan', peerOnly: true,
    minRate: 9.99, rateNote: 'From 9.99%; no upper rate is published.', processingFeeNote: 'Up to 5% plus taxes.', feeShort: 'Up to 5%', fees: [{ pct: 5 }],
    maxTenure: 72, ltvOrEligibilityNote: 'By profile.', prepaymentRule: '4% up to 3 years, 2% after.',
    sourceUrl: 'https://www.kotak.bank.in/en/personal-banking/loans/personal-loan.html', sourceLabel: 'Kotak Mahindra Bank, Personal Loan', lastVerified: ON },
  { slug: 'idfc-first', name: 'IDFC FIRST Bank', shortName: 'IDFC FIRST', lenderType: 'Private Bank', product: 'personal-loan', peerOnly: true,
    minRate: 9.99, rateNote: 'From 9.99%; no upper rate is published.', processingFeeNote: 'None.', feeShort: 'Nil', fees: [{ pct: 0 }],
    maxTenure: 60, ltvOrEligibilityNote: '₹50,000 to ₹15 lakh.', prepaymentRule: 'No foreclosure charge.',
    sourceUrl: 'https://www.idfcfirst.bank.in/personal-banking/loans/personal-loan', sourceLabel: 'IDFC FIRST Bank, Personal Loan', lastVerified: ON },
];

const EDUCATION: Lender[] = [
  { slug: 'sbi', name: 'State Bank of India', shortName: 'SBI', lenderType: 'Public Sector Bank', product: 'education-loan',
    minRate: 7.5, maxRate: 10.65, emiRate: 7.65, emiNote: 'SBI\'s 7.50% is an offer for listed premier institutes to 31 December 2026, so its EMI is at 7.65%, the lowest of its regular schemes.', defaultRate: 10.15, defaultNote: 'the SBI Student Loan rate for more than ₹7.5 lakh',
    rateNote: 'By scheme, from 15 December 2026: Student Loan 10.15% above ₹7.5 lakh and 10.65% up to it, Scholar 7.65% to 8.40%, Global Ed-Vantage 9.65% to 10.15%. The lowest, 7.50%, is for listed premier institutes to 31 December 2026.',
    processingFeeNote: 'None up to ₹10 lakh, ₹5,000 from ₹10 lakh to ₹20 lakh, and 0.50% up to ₹25,000 above that, plus GST.', feeShort: 'Nil to 0.50%', fees: [{ upTo: 1000000, flat: 0 }, { upTo: 2000000, flat: 5000 }, { pct: 0.5, max: 25000 }],
    maxTenure: 180, ltvOrEligibilityNote: 'SBI asks for no margin up to ₹4 lakh. Above that the family pays 5% of the cost for study in India and 15% for study abroad.',
    prepaymentRule: 'RBI bars a bank from charging an individual for prepaying a floating-rate loan that is not for business.',
    sourceUrl: 'https://sbi.bank.in/web/interest-rates/interest-rates/loan-schemes-interest-rates/education-loan-scheme', sourceLabel: 'State Bank of India, education loan interest rates from 15 December 2026', lastVerified: ON,
    validThrough: '2026-12-31', expires: 'its 7.50% offer for premier institutes' },
  { slug: 'hdfc-credila', name: 'Credila Financial Services (formerly HDFC Credila)', shortName: 'Credila', lenderType: 'NBFC', product: 'education-loan',
    minRate: 9.5, defaultRate: 9.95, defaultNote: 'the starting rate on its table of rates and charges, for a loan with security',
    rateNote: 'From 9.95% for a loan with security in its table of rates; its home page says from 9.5%. No upper rate is published.',
    processingFeeNote: 'An origination fee of up to 1.25% of the loan plus taxes.', feeShort: 'Up to 1.25%', fees: [{ pct: 1.25 }],
    maxTenure: 180, ltvOrEligibilityNote: 'It asks for no margin money and offers loans with or without security. Loans for a first degree may run for up to 20 years.',
    prepaymentRule: 'No prepayment or foreclosure charge.',
    sourceUrl: 'https://www.credila.com/education-loan-interest-rates-charges', sourceLabel: 'Credila Financial Services, education loan interest rates and charges', lastVerified: ON,
    also: [{ label: 'Credila Financial Services, education loan features', href: 'https://www.credila.com/' }] },
  { slug: 'icici', name: 'ICICI Bank', shortName: 'ICICI Bank', lenderType: 'Private Bank', product: 'education-loan', peerOnly: true,
    minRate: 8.5, maxRate: 13, rateNote: '8.50% to 13.00%, mean 10.43%.', processingFeeNote: 'Up to 2% plus GST.', feeShort: 'Up to 2%', fees: [{ pct: 2 }],
    maxTenure: 180, ltvOrEligibilityNote: 'By course and institute.', prepaymentRule: 'No charge on a floating rate.',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/loans/education-loan/interest-rates', sourceLabel: 'ICICI Bank, education loan interest rates', lastVerified: ON },
  { slug: 'hdfc', name: 'HDFC Bank', shortName: 'HDFC Bank', lenderType: 'Private Bank', product: 'education-loan', peerOnly: true,
    minRate: 10.5, rateNote: 'From 10.50%; no current upper rate is published.', processingFeeNote: 'None up to ₹7.5 lakh, 1% above.', feeShort: 'Nil to 1%', fees: [{ upTo: 750000, pct: 0 }, { pct: 1 }],
    maxTenure: 180, ltvOrEligibilityNote: 'By course and institute.', prepaymentRule: 'No prepayment charge.',
    sourceUrl: 'https://www.hdfc.bank.in/education-loan/interest-rates-and-charges', sourceLabel: 'HDFC Bank, education loan interest rates and charges', lastVerified: ON },
  { slug: 'idfc-first', name: 'IDFC FIRST Bank', shortName: 'IDFC FIRST', lenderType: 'Private Bank', product: 'education-loan', peerOnly: true,
    minRate: 9.5, rateNote: 'From 9.5% for study abroad and 11.25% in India; no upper rate is published.', processingFeeNote: 'None up to ₹7.5 lakh, up to 1.5% above.', feeShort: 'Nil to 1.5%', fees: [{ upTo: 750000, pct: 0 }, { pct: 1.5 }],
    maxTenure: 180, ltvOrEligibilityNote: 'By course and country.', prepaymentRule: 'No foreclosure charge.',
    sourceUrl: 'https://www.idfcfirst.bank.in/personal-banking/loans/education-loan', sourceLabel: 'IDFC FIRST Bank, Education Loan', lastVerified: ON },
];

export const LENDERS: Lender[] = [...GOLD, ...HOME, ...PERSONAL, ...EDUCATION];
/** An entry with every figure a page or a table needs. */
export type Ready = Lender & { minRate: number };
export type Paged = Ready & { defaultRate: number; defaultNote: string };
export const HELD_LENDERS = LENDERS.filter((l) => l.hold);
/** Every entry with a figure whose last day has passed on `day` (yyyy-mm-dd). */
export const staleOn = (day: string) => LENDERS.filter((l) => l.validThrough !== undefined && day > l.validThrough);
export const PAGED = LENDERS.filter((l): l is Paged => !l.hold && !l.peerOnly);
/** Whom each page is set beside: five at most, in this order. */
const BESIDE: Record<string, string[]> = {
  'gold-loan/sbi': ['bank-of-baroda', 'iob', 'hdfc', 'muthoot', 'icici'], 'gold-loan/hdfc': ['icici', 'axis-bank', 'sbi', 'bajaj-finserv', 'muthoot'],
  'gold-loan/icici': ['hdfc', 'axis-bank', 'sbi', 'bank-of-baroda', 'manappuram'], 'gold-loan/muthoot': ['manappuram', 'bajaj-finserv', 'sbi', 'iob', 'icici'],
  'gold-loan/iob': ['sbi', 'bank-of-baroda', 'muthoot', 'manappuram', 'hdfc'], 'gold-loan/bank-of-baroda': ['sbi', 'iob', 'icici', 'hdfc', 'bajaj-finserv'],
  'gold-loan/bajaj-finserv': ['muthoot', 'manappuram', 'hdfc', 'axis-bank', 'bank-of-baroda'], 'gold-loan/manappuram': ['muthoot', 'bajaj-finserv', 'iob', 'sbi', 'icici'],
};
export function peersOf(l: Lender): Ready[] {
  const ready = LENDERS.filter((x): x is Ready => x.product === l.product && !x.hold && x.minRate !== undefined && x.slug !== l.slug), named = BESIDE[`${l.product}/${l.slug}`];
  return named ? named.map((s) => ready.find((x) => x.slug === s)!) : ready.slice(0, 5);
}
