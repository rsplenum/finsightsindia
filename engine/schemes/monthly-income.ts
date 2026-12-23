/** Post office Monthly Income Scheme: its row of the data, and the deposit plan read from it. */
import MIS from '../data/small-savings/mis.json';
import { depositPlan, settings, type Plan } from '../schemes';

export { MIS };

/** Monthly Income Scheme: one deposit, interest paid out every month, the deposit back after five years. */
export function monthlyIncome(deposit: number, annualPct: number): Plan {
  const s = MIS;
  return depositPlan({ deposits: [deposit], months: s.termMonths, annualPct, ...settings(s) });
}
