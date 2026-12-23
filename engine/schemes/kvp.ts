/** Kisan Vikas Patra: its row of the data, and the deposit plan read from it. */
import KVP from '../data/small-savings/kvp.json';
import { depositPlan, rupee, settings, type Plan } from '../schemes';

export { KVP };

/**
 * Kisan Vikas Patra: the rule is not a rate but "the deposit doubles in the notified months". The years in between are the
 * plan at the rate, interest added once a year; the last row is then settled to exactly twice the deposit, as the rule says.
 */
export function kisanVikasPatra(deposit: number, annualPct: number, months: number): Plan {
  const p = depositPlan({ deposits: [deposit], months, annualPct, ...settings(KVP) });
  const maturity = rupee(deposit * 2), last = p.years[p.years.length - 1]!;
  last.growth += maturity - last.value; last.value = maturity;
  return { ...p, maturity, interest: maturity - p.deposited };
}
