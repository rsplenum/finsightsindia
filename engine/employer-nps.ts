/**
 * What an employer's contribution to an employee's NPS account saves in income tax. It is the one large deduction that both regimes allow: up to 14% of
 * basic pay and dearness allowance in the new regime whoever the employer is, and 10% in the old regime where the employer is not a government.
 *
 * The contribution is taken out of the same yearly salary, so nothing is added to what the employer spends. Contributions to provident fund, NPS and
 * superannuation above one ceiling a year are taxed as salary, and that excess is put back here. (The yearly growth on the excess is taxed too; it is a
 * later year's sum and is left out.) The tax is `income-tax.ts`'s own. Rules in `data/employer-nps.json`. Pure, no DOM.
 */
import RULE from './data/employer-nps.json';
import { taxFor, type Regime } from './income-tax';

export type Employer = 'government' | 'private';
export const NPS_CEILING: number = RULE.ceiling;
export const npsPct = (regime: Regime, employer: Employer = 'private'): number => RULE.pct[regime][employer];

export interface NpsIn {
  /** Yearly salary before the standard deduction, with the contribution still in it and the employer's provident fund outside it. */
  salary: number; /** Basic pay and dearness allowance, as a share of that salary. */ basicPct: number;
  regime: Regime; employer?: Employer;
  /** The employer's own provident fund and superannuation contributions in the year. */ otherFunds?: number;
}
export interface NpsOut {
  basic: number; /** The most that may be deducted. */ nps: number;
  /** The part of all the employer's contributions above the ceiling, taxed as salary. */ excess: number;
  before: number; after: number; saved: number;
  /** How much less reaches the bank account in the year: the contribution less the tax it saves. */ lessInHand: number;
}
export function employerNps(x: NpsIn): NpsOut {
  const basic = (x.salary * x.basicPct) / 100, nps = Math.round((basic * npsPct(x.regime, x.employer)) / 100), funds = x.otherFunds ?? 0;
  // Provident fund already above the ceiling is taxed with or without this contribution, so it is in the tax before as well as after.
  const over = (sum: number) => Math.max(0, sum - NPS_CEILING), excess = over(funds + nps), tax = (salary: number) => taxFor(x.regime, { salary, other: 0, age: 0, deductions: 0 }).tax;
  const before = tax(x.salary + over(funds)), after = tax(x.salary - nps + excess);
  return { basic, nps, excess, before, after, saved: before - after, lessInHand: nps - (before - after) };
}
/** The highest salary, to the ₹1,000, on which the full contribution leaves no tax to pay. */
export function nilWithNps(basicPct: number, regime: Regime = 'new'): number {
  let s = 1000; while (employerNps({ salary: s + 1000, basicPct, regime }).after === 0) s += 1000;
  return s;
}
