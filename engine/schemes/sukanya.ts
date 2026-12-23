/** Sukanya Samriddhi: its row of the data, and the deposit plan read from it. */
import SSA from '../data/small-savings/ssa.json';
import { depositPlan, habitPlan, settings, type DepositHabit, type Plan } from '../schemes';

export { SSA };

/** Sukanya Samriddhi: deposits for the first 15 years, the account runs 21, the same month rule as PPF. */
export function sukanya(perYear: number, annualPct: number, habit: DepositHabit = 'aprilBy5'): Plan {
  const s = SSA;
  return depositPlan({ ...habitPlan(perYear, s.depositYears, habit), months: s.termYears * 12, annualPct, ...settings(s) });
}
