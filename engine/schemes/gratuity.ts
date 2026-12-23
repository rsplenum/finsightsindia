/** Gratuity: not a deposit at all, one small sum from its own rules. */
import GRATUITY_DATA from '../data/gratuity.json';
import { rupee } from '../schemes';

export { GRATUITY_DATA };

export interface GratuityInput {
  /** Last drawn monthly basic pay and dearness allowance. */
  wage: number;
  years: number;
  /** Months beyond the completed years, 0 to 11. */
  months?: number;
  /** True for fixed-term employment: one year is enough and the sum is pro rata. */
  fixedTerm?: boolean;
  /** Whole monthly pay, to apply the wages rule; 0 or absent leaves the wage as given. */
  totalPay?: number;
}
export interface Gratuity {
  /** The wages the sum uses, after the rule that adds back allowances above half of pay. */
  wages: number;
  /** Whether that rule raised the wage. */
  raised: boolean;
  /** Years the sum counts: a part year over six months is a full year; fixed-term counts months as twelfths. */
  countedYears: number;
  oneYear: number;
  /** The sum before the ceiling. */
  worked: number;
  payable: number;
  capped: boolean;
  eligible: boolean;
  /** Years of service the rule asks for in this case. */
  needYears: number;
}

/** Gratuity: wages × 15 ÷ 26 for each counted year, up to the notified ceiling. */
export function gratuity(x: GratuityInput): Gratuity {
  const g = GRATUITY_DATA, months = x.months ?? 0;
  const floor = ((x.totalPay ?? 0) * (100 - g.wagesRule.addBackOverPct)) / 100;
  const wages = Math.max(x.wage, floor);
  const served = x.years * 12 + months;
  const fixed = !!x.fixedTerm && g.fixedTerm.proRata;
  const countedYears = fixed ? served / 12 : x.years + (months > g.partYearOverMonths.value ? 1 : 0);
  const needYears = fixed ? g.fixedTerm.minYears : g.minYears.value;
  const oneYear = (wages * g.daysPerYear.value) / g.daysInMonth.value;
  const worked = rupee(oneYear * countedYears);
  const payable = Math.min(worked, g.ceiling.value);
  return { wages: rupee(wages), raised: wages > x.wage, countedYears, oneYear: rupee(oneYear), worked, payable, capped: worked > g.ceiling.value, eligible: served >= needYears * 12, needYears };
}
