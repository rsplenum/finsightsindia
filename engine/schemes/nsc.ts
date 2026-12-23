/** National Savings Certificate: its row of the data, and the deposit plan read from it. */
import NSC from '../data/small-savings/nsc.json';
import { depositPlan, settings, type Plan } from '../schemes';

export { NSC };

/** National Savings Certificate: one deposit, interest added once a year, everything paid at the end of five years. */
export function nsc(deposit: number, annualPct: number): Plan {
  const s = NSC;
  return depositPlan({ deposits: [deposit], months: s.termMonths, annualPct, ...settings(s) });
}
