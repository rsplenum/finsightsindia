// The menus under the five families in a desk's header: each family's calculators in one column or two, with what each works out in a few
// words. Read only when a page is built. Every calculator of a family stands in its menu once (tests/shell.test.ts).
import type { Group } from '../kit/types';

export interface MenuColumn { title?: string; items: [slug: string, says: string][] }
export const MENUS: Record<Group, { all: string; columns: MenuColumn[] }> = {
  loans: { all: 'View all Loans', columns: [
    { title: 'Monthly payments', items: [
      ['emi-calculator', 'Any loan, any tenure'],
      ['home-loan-emi-calculator', 'With a rate hike tested'],
      ['car-loan-emi-calculator', 'From the on-road price'],
      ['personal-loan-emi-calculator', 'After the processing fee'],
      ['education-loan-emi-calculator', 'After the moratorium'],
      ['credit-card-interest-calculator', 'Time and cost to clear a balance'],
      ['apr-calculator', 'Interest, fee and GST in one rate'],
    ] },
    { title: 'How much you can borrow', items: [
      ['home-loan-eligibility-calculator', 'By income, RBI limit and down payment'],
      ['personal-loan-eligibility-calculator', 'By salary and existing EMIs'],
      ['car-loan-eligibility-calculator', 'With the down payment needed'],
      ['gold-loan-calculator', 'Loan per gram under RBI limits'],
      ['loan-against-property-calculator', 'Home, shop or plot'],
      ['dscr-calculator', 'Business loan size by cash flow'],
      ['working-capital-calculator', 'Cash held in stock and receivables'],
      ['loan-amount-calculator', 'The loan an EMI can support'],
    ] },
    { title: 'Compare and repay', items: [
      ['loan-offer-comparison-calculator', '2 to 4 quotes by APR and cost'],
      ['loan-prepayment-calculator', 'Interest and months saved'],
      ['home-loan-balance-transfer-calculator', 'Break-even month and net saving'],
      ['prepay-or-invest-calculator', 'The return you must beat'],
      ['flat-vs-reducing-rate-calculator', 'What a flat rate really costs'],
    ] },
  ] },
  invest: { all: 'View all Investing', columns: [
    { title: 'Build a corpus', items: [
      ['sip-calculator', 'Value of a monthly investment'],
      ['step-up-sip-calculator', 'A SIP that rises each year'],
      ['lumpsum-calculator', 'Value of one investment'],
      ['sip-goal-calculator', 'Monthly SIP for a target'],
      ['sip-vs-lumpsum-calculator', 'Same money, two ways'],
      ['sip-delay-calculator', 'What starting late costs'],
    ] },
    { title: 'Income and choices', items: [
      ['swp-calculator', 'How long withdrawals last'],
      ['retirement-calculator', 'The corpus and the SIP for it'],
      ['rent-vs-buy-calculator', 'Net worth either way'],
      ['insurance-policy-return-calculator', 'IRR against a term plan'],
      ['irr-calculator', 'Return on any cash flows'],
      ['real-return-calculator', 'After tax and inflation'],
    ] },
  ] },
  save: { all: 'View all Deposits and schemes', columns: [
    { title: 'Retirement and family', items: [
      ['epf-calculator', 'PF balance at retirement'],
      ['ppf-calculator', 'Maturity value, year by year'],
      ['nps-calculator', 'Corpus and pension at 60'],
      ['gratuity-calculator', 'From service and last salary'],
      ['sukanya-samriddhi-calculator', 'Savings for a daughter'],
      ['scss-calculator', 'Quarterly income for seniors'],
    ] },
    { title: 'Bank and post office', items: [
      ['fd-calculator', 'Interest on a fixed deposit'],
      ['rd-calculator', 'Value of monthly deposits'],
      ['post-office-fd-calculator', 'Yearly interest, 1 to 5 years'],
      ['post-office-monthly-income-scheme-calculator', 'Interest paid each month'],
      ['nsc-calculator', '5-year certificate at maturity'],
      ['kisan-vikas-patra-calculator', 'When the money doubles'],
    ] },
  ] },
  tax: { all: 'View all Tax and salary', columns: [
    { items: [
      ['income-tax-calculator', 'New regime against old'],
      ['salary-calculator', 'Take-home pay from CTC'],
      ['hra-calculator', 'The part of HRA not taxed'],
      ['capital-gains-tax-calculator', 'Shares, property and gold'],
    ] },
  ] },
  basics: { all: 'View all Money basics', columns: [
    { title: 'Interest and inflation', items: [
      ['simple-interest-calculator', 'Interest on the principal alone'],
      ['daily-interest-calculator', 'Per day, or between two dates'],
      ['compound-interest-calculator', 'Interest that earns interest'],
      ['effective-annual-rate-calculator', 'The rate after compounding'],
      ['cagr-calculator', 'Yearly growth of an investment'],
      ['doubling-time-calculator', 'Years to double your money'],
      ['inflation-calculator', 'Future cost of today’s expenses'],
      ['purchasing-power-calculator', 'What money buys later'],
    ] },
    { title: 'Prices, pay and business', items: [
      ['net-worth-calculator', 'What you own less what you owe'],
      ['gst-calculator', 'Add or remove GST'],
      ['discount-calculator', 'Final price and saving'],
      ['percentage-calculator', 'Share, increase or decrease'],
      ['salary-hike-calculator', 'Hike percentage or new salary'],
      ['profit-margin-calculator', 'Margin, markup and price'],
      ['depreciation-calculator', 'Straight-line and WDV'],
      ['present-value-calculator', 'Today’s value of a later sum'],
    ] },
  ] },
};
