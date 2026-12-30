/** The decisions that take more than one calculator, in the order a person meets them. A page on one says where the reader is ("Step 2 of 4 · Home buying
 * journey") and leads on to the steps after it, with the figures carried by src/data/next-steps.ts.
 *
 * A stop with no page yet is a place kept: it is not counted, drawn or linked until its `at` names one. A stop may stand for two pages that answer the same
 * step (SIP and step-up SIP); the first is the one linked. A page stands on one journey only. */
export interface Stop { name: string; at: string[] }
export interface Journey { name: string; stops: Stop[] }

const JOURNEYS: Journey[] = [
  { name: 'Home buying journey', stops: [
    { name: 'Eligibility', at: ['home-loan-eligibility-calculator'] },
    { name: 'EMI', at: ['home-loan-emi-calculator'] },
    { name: 'Compare offers', at: [] }, // the loan offer comparison, when it has a page
    { name: 'Prepayment', at: ['loan-prepayment-calculator'] },
    { name: 'Balance transfer', at: ['home-loan-balance-transfer-calculator'] },
  ] },
  { name: 'Salary and tax journey', stops: [
    { name: 'In-hand salary', at: ['salary-calculator'] },
    { name: 'HRA', at: ['hra-calculator'] },
    { name: 'Income tax', at: ['income-tax-calculator'] },
    { name: 'Capital gains', at: ['capital-gains-tax-calculator'] },
  ] },
  { name: 'Investing and retirement journey', stops: [
    { name: 'SIP', at: ['sip-calculator', 'step-up-sip-calculator'] },
    { name: 'Retirement', at: ['retirement-calculator'] },
    { name: 'SWP income', at: ['swp-calculator'] },
    { name: 'Buying power', at: ['purchasing-power-calculator'] },
  ] },
  { name: 'Business loan journey', stops: [
    { name: 'DSCR', at: ['dscr-calculator'] },
    { name: 'APR', at: ['apr-calculator'] },
    { name: 'EMI', at: ['emi-calculator'] },
  ] },
];
export const LIVE: Journey[] = JOURNEYS.map((j) => ({ ...j, stops: j.stops.filter((s) => s.at.length) }));
/** The journey a page stands on and its place in it, counted from 0. */
export function journeyOf(slug: string): { journey: Journey; at: number } | undefined {
  for (const journey of LIVE) { const at = journey.stops.findIndex((s) => s.at.includes(slug)); if (at >= 0) return { journey, at }; }
  return undefined;
}
