/** Public Provident Fund: its row of the data, and the deposit plan read from it. */
import PPF from '../data/small-savings/ppf.json';
import { depositPlan, habitPlan, settings, type DepositHabit, type Plan } from '../schemes';

export { PPF };

/** Public Provident Fund: a year's deposit, the lowest-balance month rule, interest added each 31 March, for 15 years or more. */
export function ppf(perYear: number, annualPct: number, years: number, habit: DepositHabit = 'aprilBy5'): Plan {
  return depositPlan({ ...habitPlan(perYear, years, habit), months: years * 12, annualPct, ...settings(PPF) });
}
