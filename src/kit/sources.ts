/** Every official document the calculators lean on, once each, for "How we check". The day a document was read is not written
 * here: it is taken from the calculators that cite it, and a document no calculator cites stops the build. tests/site.test.ts holds
 * the other half: no calculator cites a document this list leaves out. */
import { SPECS } from './registry';
import { LAWS } from '../words';
import { GUIDES } from '../guides';

interface Doc { doc: string; sets: string; href: string }
const RBI = 'https://www.rbi.org.in/Scripts/', POST = 'https://www.indiapost.gov.in/documents/offerings/schemesandservices/posb/', PIB = 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=', BILLS = 'https://sansad.in/getFile/BillsTexts/LSBillTexts/PassedBothHouses/';
const LIST: { body: string; docs: Doc[] }[] = [
  { body: 'Reserve Bank of India', docs: [
    { doc: 'Commercial Banks, Responsible Business Conduct Directions, 2025, as updated to 1 October 2026', sets: 'the yearly cost of a loan with its fees, what happens when a floating rate is reset, and charges for paying early', href: RBI + 'BS_ViewMasDirections.aspx?id=13140' },
    { doc: 'Commercial Banks, Credit Cards and Debit Cards: Issuance and Conduct Directions, 2025, as updated to 1 October 2026', sets: 'the minimum due and when the interest-free period is lost', href: RBI + 'BS_ViewMasDirections.aspx?id=13155' },
    { doc: 'Commercial Banks, Credit Facilities Directions, 2025', sets: 'the share of a home\'s price a bank may lend, the limits on a loan against gold, and what a bank decides for itself on property and personal loans', href: RBI + 'BS_ViewMasDirections.aspx?id=13156' },
    { doc: 'Lending Against Gold and Silver Collateral Directions, 2025 (RBI/2025-26/47)', sets: 'the 85%, 80% and 75% limits, the 12-month cap on repayment at maturity and how gold is valued', href: RBI + 'NotificationUser.aspx?Id=12859&Mode=0' },
    { doc: 'Non-Banking Financial Companies, Responsible Business Conduct Directions, 2025, as updated to 1 July 2026', sets: 'the same rules for NBFCs and housing finance companies: the APR and every charge shown before a loan is signed, and no charge for paying a floating-rate personal loan early', href: 'https://rbidocs.rbi.org.in/rdocs/notification/PDFs/362MD26CA543937BA439A97E1BCFC08CF5808.PDF' },
    { doc: 'Commercial Banks, Responsible Business Conduct Second Amendment Directions, 2026 (RBI/2026-27/115)', sets: 'that a loan may not depend on an insurance policy the bank sells for another company, from 1 January 2027', href: RBI + 'NotificationUser.aspx?Id=13485&Mode=0' },
    { doc: 'Non-Banking Financial Companies, Responsible Business Conduct Second Amendment Directions, 2026 (RBI/2026-27/123)', sets: 'the same rule on insurance sold with a loan, for NBFCs and housing finance companies', href: RBI + 'NotificationUser.aspx?Id=13493&Mode=0' },
    { doc: 'Key Facts Statement for Loans and Advances (RBI/2024-25/18), withdrawn in November 2025 when its rules moved into the Directions for each kind of lender', sets: 'the first wording of what a loan\'s APR counts and how it is calculated', href: 'https://rbidocs.rbi.org.in/rdocs/notification/PDFs/CIRCULARKFS1504242AE2500BAF494C2A82442B0B642705C1.PDF' },
    { doc: 'FAQs on MSMEs, updated 29 July 2025', sets: 'the turnover norm for a small business\'s working capital limit, and how soon a small supplier must be paid', href: 'https://www.rbi.org.in/scripts/FAQDisplay.aspx?Id=84' },
    { doc: 'Master Direction, Lending to MSME Sector, updated 9 February 2026', sets: 'that banks follow the Nayak Committee on working capital', href: RBI + 'BS_ViewMasDirections.aspx?id=11060' },
    { doc: 'Urban Co-operative Banks, Credit Facilities Directions, 2025, as updated to 1 October 2026', sets: 'the turnover norm in full, and drawing power after unpaid stock', href: RBI + 'NotificationUser.aspx?Id=13028&Mode=0' },
    { doc: 'Master Circular on Management of Advances (RBI/2005-06/112), since replaced', sets: 'that the older formula for the most a bank may lend, called MPBF, is no longer prescribed', href: RBI + 'BS_CircularIndexDisplay.aspx?Id=2430' },
    { doc: 'Press release 2026-2027/1602, Lending and Deposit Rates of Scheduled Commercial Banks, November 2026', sets: 'the rate the home loan pages open at', href: RBI + 'BS_PressReleaseDisplay.aspx?prid=64080' },
  ] },
  { body: 'Income tax: Parliament, the Finance Ministry and the CBDT', docs: [
    { doc: 'Income-tax Act, 2025 (Act No. 30 of 2025)', sets: 'capital gains, house rent allowance, what counts for the old section 80C, tax on provident fund interest and when a life insurance payout is not taxed', href: BILLS + 'Income828202553007PM.pdf?source=legislation' },
    { doc: 'Income-tax Rules, 2026 (CBDT Notification No. 22/2026, 20 March 2026)', sets: 'the three limits on house rent allowance and the eight cities at 50%', href: 'https://www.incometax.gov.in/iec/foportal/sites/default/files/2026-03/En-Notified-IT-Rules-2026-20-03-2026.pdf' },
    { doc: 'Finance Bill, 2026 (Bill No. 3 of 2026)', sets: 'old-regime slabs by age, and surcharge', href: 'https://www.indiabudget.gov.in/doc/Finance_Bill.pdf' },
    { doc: 'Memorandum explaining the Finance Bill, 2026', sets: 'new-regime slabs for the tax year 2026-27, and cess', href: 'https://www.indiabudget.gov.in/doc/memo.pdf' },
    { doc: 'Finance Act, 2026 (Act No. 4 of 2026)', sets: 'tax on Sovereign Gold Bonds', href: BILLS + 'finance47202624824PM.pdf?source=legislation' },
    { doc: 'Income Tax Department, Salaried Individuals for AY 2026-27', sets: 'the rebate in each regime, and the savings listed under section 80C', href: 'https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1' },
    { doc: 'Income Tax Department, tutorial on section 80C', sets: 'how interest on NSC is taxed, and its deduction in the old regime', href: 'https://wm.incometaxindia.gov.in/web/guest/w/tax-benefits-due-to-life-insurance-policy-health-insurance-policy-and-expenditure-on-medical-treatment' },
    { doc: 'Income Tax Department, benefits allowable to a resident', sets: 'the deposits on which no TDS is deducted: NSC and KVP', href: 'https://wm.incometaxindia.gov.in/w/resident-benefits-allowable' },
    { doc: 'Income-tax Act, 2025, section 393', sets: 'the interest above which TDS applies to SCSS', href: 'https://wm.incometaxindia.gov.in/w/section-393-6' },
    { doc: 'Budget speech, 2024-25', sets: 'the standard deduction from salary', href: 'https://www.indiabudget.gov.in/budget2024-25/doc/budget_speech.pdf' },
  ] },
  { body: 'Small savings: the Finance Ministry\'s rates, through India Post', docs: [
    { doc: 'Ministry of Finance, DEA Office Memorandum F. No. 1/4/2019-NS (31 December 2026)', sets: 'the rates for Q4 FY 2026-27 (1 January – 31 March 2027), unchanged from October to December 2026', href: 'https://dea.gov.in/files/budget_division_documents/Revision_of_interest_rates_for_Small_Savings_Schemes_for_Q4_2026-27.pdf' },
    { doc: 'Department of Posts, SB Order 12/2026, 30 September 2026', sets: 'the rates of the quarter before, October to December 2026, which the memorandum keeps', href: 'https://www.indiapost.gov.in/api/documents/file/10377tf2qbr40e49l3bf2b07i860fgug0sj853hgej390ye01gjz3mnt034flt' },
    { doc: 'India Post, Post Office Small Savings Schemes', sets: 'each scheme\'s rate and how often interest is added', href: 'https://www.indiapost.gov.in/banking-services/savings' },
    { doc: 'Public Provident Fund Scheme, 2019', sets: 'deposit limits, the 5th-of-the-month rule and the term', href: POST + 'PublicProvidentFundScheme2019English.pdf' },
    { doc: 'Sukanya Samriddhi Account Scheme, 2019', sets: 'deposits, withdrawal for education and maturity', href: POST + 'SukanyaSamriddhiAccountScheme2019English.pdf' },
    { doc: 'Senior Citizens\' Savings Scheme, 2019', sets: 'interest, early closure and extension', href: POST + 'SeniorCitizensSavingsScheme2019English.pdf' },
    { doc: 'National Savings Certificates (VIII Issue) Scheme, 2019', sets: 'maturity and early closure', href: POST + 'NationalSavingsCertificates(VIIIthIssue)Scheme2019English.pdf' },
    { doc: 'Kisan Vikas Patra Scheme, 2019', sets: 'the time to double and early closure', href: POST + 'KisanVikasPatraScheme2019English.pdf' },
    { doc: 'National Savings Time Deposit Scheme, 2019', sets: 'interest and early closure of a post office deposit', href: POST + 'NationalSavingsTimeDepositScheme2019English.pdf' },
    { doc: 'National Savings (Monthly Income Account) Scheme, 2019', sets: 'monthly interest, limits and early closure', href: POST + 'MonthlyIncomeAccountScheme2019English.pdf' },
  ] },
  { body: 'Provident fund, gratuity and pension', docs: [
    { doc: 'Code on Social Security, 2020', sets: 'gratuity at 15 days of pay for each year', href: 'https://www.labour.gov.in/static/uploads/2025/07/b0620548445580767b5c0d18c95c26f7.pdf' },
    { doc: 'Ministry of Labour and Employment, FAQs on the four Labour Codes, 25 October 2026', sets: 'the provident fund contribution and the ceiling on gratuity', href: 'https://www.labour.gov.in/static/uploads/2026/11/da640b1558a315e81e22ce5ac12f463f.pdf' },
    { doc: 'Press Information Bureau, release 2310973', sets: 'the provident fund wage ceiling of ₹25,000 from 17 September 2026', href: PIB + '2310973' },
    { doc: 'Press Information Bureau, release 2314111', sets: 'the pension share of the employer\'s contribution', href: PIB + '2314111' },
    { doc: 'Press Information Bureau, release 2234502', sets: 'the provident fund rate recommended for 2025-26', href: PIB + '2234502' },
    { doc: 'Press Information Bureau, release 2192795', sets: 'gratuity for fixed-term employees, and what counts as wages', href: PIB + '2192795' },
    { doc: 'PFRDA, Exits and Withdrawals under the National Pension System Regulations, 2015, as amended to 20 July 2026', sets: 'how much of the money must buy a pension', href: 'https://pfrda.org.in/documents/33652/184762/PFRDA+Exits+and+Withdrawals+under+the+NPS+Regulations+2015+_Last+amended+on+20+July+2026_+%281%29.pdf' },
    { doc: 'PFRDA, list of regulations', sets: 'which version of the exit rules is in force', href: 'https://pfrda.org.in/regulatory-framework/regulations' },
  ] },
  { body: 'Goods and services tax', docs: [
    { doc: 'Central Goods and Services Tax Act, 2017', sets: 'the charge of tax', href: 'https://gstcouncil.gov.in/sites/default/files/2024-04/annexure-3_cgst-act_2017.pdf' },
    { doc: 'GST Council, 56th meeting, 3 September 2025', sets: 'the 5%, 18% and 40% rates', href: PIB + '2163555' },
    { doc: 'GST Council, 57th meeting, 8 October 2026', sets: 'changes since', href: 'https://gstcouncil.gov.in/sites/default/files/2026-10/press_release_0.pdf' },
  ] },
];

/** The latest day any calculator or guide read each document. */
const READ = new Map<string, string>();
for (const c of [...SPECS.flatMap((s) => s.sources ?? []), ...LAWS, ...GUIDES.flatMap((g) => g.sources)]) if (c.date > (READ.get(c.href) ?? '')) READ.set(c.href, c.date);
export const CITED = [...READ.keys()];
export const PRIMARY = LIST.map((g) => ({ body: g.body, docs: g.docs.map((d) => {
  const read = READ.get(d.href);
  if (!read) throw new Error(`"How we check" lists a document no calculator or guide cites: ${d.href}`);
  return { ...d, read };
}) }));
