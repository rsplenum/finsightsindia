/**
 * From CTC to the amount credited each month.
 *   CTC - employer's provident fund share - gratuity set aside = salary before tax (what payslips add up to)
 *   a month of it - your provident fund - professional tax - a twelfth of the year's income tax = in hand
 * Income tax comes from `income-tax.ts`, the one tax module; provident fund rules from `data/epf.json` and gratuity rules
 * from `data/gratuity.json`, the same files the EPF and gratuity pages read.
 * Pay that is variable (a yearly bonus inside the CTC) is kept out of the monthly figure and shown on its own, after the
 * extra tax it brings. Pure, no DOM.
 */
import RULES from './data/salary.json';
import EPF from './data/epf.json';
import GRATUITY from './data/gratuity.json';
import { rules, taxFor, type Age, type Regime, type RegimeTax } from './income-tax';

/** 0: provident fund on the whole basic pay; 1: on the wage ceiling only; 2: no provident fund. */
export type PfMode = 0 | 1 | 2;
export interface SalaryIn { ctc: number; basicPct: number; pf: PfMode; gratuityInCtc: boolean; variable: number; profTaxMonth: number; regime: Regime; deductions: number; age: Age }
export interface SalaryOut {
  basic: number;
  /** Parts of the CTC that never reach a payslip. */
  employerPf: number; gratuity: number;
  /** Salary before tax for the year, variable pay included; and the fixed part of it. */
  gross: number; fixedGross: number; variable: number;
  employeePfMonth: number; employeePf: number; profTax: number;
  /** Tax on the whole year's salary, and the part of it the fixed pay alone would bear. */
  tax: RegimeTax; taxOnFixed: number;
  inHandMonth: number; inHandYear: number;
  /** What the variable pay leaves after the extra tax it brings. */
  variableInHand: number;
}

export const PF_CEILING_MONTH: number = EPF.wageCeilingMonth.value;
export const EMPLOYEE_PF_PCT: number = EPF.employeePct.value;
export const EMPLOYER_PF_PCT: number = EPF.employerPct.value;
/** A year's gratuity set aside, as a share of a year's basic pay: 15 days' pay for each year, a month taken as 26 days. */
export const GRATUITY_SHARE = GRATUITY.daysPerYear.value / GRATUITY.daysInMonth.value / 12;
/** Years of service before gratuity is payable on leaving. */
export const GRATUITY_MIN_YEARS: number = GRATUITY.minYears.value;

/** Undefined when the parts taken out of the CTC leave no salary. */
export function inHand(x: SalaryIn): SalaryOut | undefined {
  if (!(x.ctc > 0) || !(x.basicPct > 0) || x.basicPct > 100) return undefined;
  const basic = (x.ctc * x.basicPct) / 100;
  const pfWage = x.pf === 0 ? basic / 12 : x.pf === 1 ? Math.min(basic / 12, PF_CEILING_MONTH) : 0;
  const employerPf = Math.round((pfWage * EMPLOYER_PF_PCT) / 100) * 12;
  const employeePfMonth = Math.round((pfWage * EMPLOYEE_PF_PCT) / 100);
  const gratuity = x.gratuityInCtc ? basic * GRATUITY_SHARE : 0;
  const gross = x.ctc - employerPf - gratuity;
  const variable = Math.max(0, x.variable);
  const fixedGross = gross - variable;
  const profTax = Math.max(0, x.profTaxMonth) * 12;
  if (!(fixedGross > 0) || fixedGross / 12 - employeePfMonth - x.profTaxMonth <= 0) return undefined;
  // Professional tax is taken from pay but not from taxable income here: a reader who claims it types it with the deductions.
  const taxOn = (salary: number) => taxFor(x.regime, { salary, other: 0, age: x.age, deductions: x.regime === 'old' ? x.deductions : 0 });
  const tax = taxOn(gross), taxOnFixed = variable > 0 ? taxOn(fixedGross).tax : tax.tax;
  const inHandYear = fixedGross - employeePfMonth * 12 - profTax - taxOnFixed;
  return { basic, employerPf, gratuity, gross, fixedGross, variable, employeePfMonth, employeePf: employeePfMonth * 12, profTax, tax, taxOnFixed,
    inHandMonth: Math.round(inHandYear / 12), inHandYear: Math.round(inHandYear), variableInHand: Math.round(variable - (tax.tax - taxOnFixed)) };
}

/** The page's own starting case for a CTC: every other box at its stated assumption. */
export const usual = (ctc: number, regime: Regime = 'new', deductions = 0): SalaryIn =>
  ({ ctc, basicPct: RULES.assumptions.basicPctOfCtc.value, pf: 0, gratuityInCtc: true, variable: 0, profTaxMonth: RULES.assumptions.profTaxMonth.value, regime, deductions, age: 0 });

type Base = Omit<SalaryIn, 'ctc'>;
const TOP = 1e9;

/**
 * The CTCs at which taxable income reaches a line where a rebate ends or a surcharge begins. In-hand pay rises with the CTC
 * everywhere except just past these: there the extra tax is more than the extra salary, so each is a local high point.
 */
export function turningPoints(base: Base = usual(1)): number[] {
  const r = rules(base.regime);
  const taxable = (ctc: number) => inHand({ ...base, ctc })?.tax.taxable ?? 0;
  return [r.rebate.incomeUpTo, ...r.surcharge.map((s) => s[0]!)].map((line) => {
    let lo = 0, hi = TOP; // the last CTC whose taxable income is still within the line
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (taxable(mid) <= line) lo = mid; else hi = mid; }
    return lo;
  });
}

/** The stretch of CTC just past the rebate line in which in-hand pay is below what it was at the line: from the line's CTC
 * to the first CTC, to the nearest ₹1,000, that pays as much in hand again. */
export function dip(base: Base = usual(1)): { from: number; to: number; inHandAtFrom: number; lowest: number } | undefined {
  const from = turningPoints(base)[0]!, at = (ctc: number) => inHand({ ...base, ctc })?.inHandMonth ?? 0;
  const top = at(from);
  let lowest = top;
  for (let ctc = Math.ceil(from / 1000) * 1000 + 1000; ctc <= from + 2000000; ctc += 1000) {
    const m = at(ctc);
    if (m >= top) return lowest < top ? { from, to: ctc, inHandAtFrom: top, lowest } : undefined;
    lowest = Math.min(lowest, m);
  }
  return undefined;
}

/** The lowest CTC whose in-hand salary a month is at least `want`. The range is cut at the turning points, so each piece
 * ends at its own highest figure and the first piece that reaches `want` holds the answer. */
export function ctcFor(want: number, base: Base = usual(1)): number | undefined {
  const at = (ctc: number) => inHand({ ...base, ctc })?.inHandMonth ?? 0;
  if (!(want > 0) || at(TOP) < want) return undefined;
  let lo = 0;
  for (const end of [...turningPoints(base), TOP]) {
    if (at(end) >= want) {
      let hi = end;
      while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (at(mid) >= want) hi = mid; else lo = mid; }
      return hi;
    }
    lo = end;
  }
  return undefined;
}
