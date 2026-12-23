/** Post office time deposit: its row of the data, and the deposit plan read from it. */
import TD from '../data/small-savings/td.json';
import { depositPlan, settings, type Plan } from '../schemes';

export { TD };

/** Post office time deposit: interest compounded every quarter, paid out once a year, the deposit back at the end. */
export function timeDeposit(deposit: number, annualPct: number, years: number): Plan {
  return depositPlan({ deposits: [deposit], months: years * 12, annualPct, ...settings(TD) });
}
/** The notified rate for a time deposit of this many years, or undefined when there is no such term. */
export const timeDepositRate = (years: number) => TD.terms.find((t) => t.years === years)?.ratePct;
