/** Senior Citizens' Savings Scheme: its row of the data, and the deposit plan read from it. */
import SCSS from '../data/small-savings/scss.json';
import { depositPlan, settings, type Plan } from '../schemes';

export { SCSS };

/** Senior Citizens' Savings Scheme: one deposit, interest paid out every quarter, the deposit back at the end. */
export function scss(deposit: number, annualPct: number, years: number = SCSS.termMonths / 12): Plan {
  return depositPlan({ deposits: [deposit], months: years * 12, annualPct, ...settings(SCSS) });
}
