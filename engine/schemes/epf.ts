/** Employees' Provident Fund: its rules from the data, and the deposit plan read from them. */
import EPF_DATA from '../data/epf.json';
import { depositPlan, rupee, type Plan } from '../schemes';

export { EPF_DATA };

export interface EpfInput {
  /** Monthly basic pay and dearness allowance: the wages PF is worked on. */
  wage: number;
  years: number;
  /** Wages rise by this percent after every 12 months. */
  risePct?: number;
  /** EPF balance on day one. */
  opening?: number;
  annualPct?: number;
  /** The member's own share of wages; 12 by rule, more if the member chooses. */
  employeePct?: number;
  /** True when contributions are worked on wages only up to the ceiling; false when on the full wage. */
  capped?: boolean;
  /** False for a member outside the pension scheme: the employer's whole share then stays in EPF. */
  pension?: boolean;
}
export interface EpfMonth { wage: number; employee: number; employer: number; pension: number }
export interface Epf extends Plan {
  /** The first month's split, each part to the rupee. */
  first: EpfMonth;
  employee: number;
  /** The employer's share that stays in EPF. */
  employer: number;
  /** What went to the pension scheme instead: not in the balance. */
  pension: number;
}

/** One month's EPF split. The pension share is 8.33% of wages up to the ceiling, taken out of the employer's share. */
export function epfMonth(wage: number, employeePct: number = EPF_DATA.employeePct.value, capped = false, pension = true): EpfMonth {
  const ceiling = EPF_DATA.wageCeilingMonth.value;
  const on = capped ? Math.min(wage, ceiling) : wage;
  const employee = rupee((on * employeePct) / 100), whole = rupee((on * EPF_DATA.employerPct.value) / 100);
  const pens = pension ? Math.min(whole, rupee((Math.min(wage, ceiling) * EPF_DATA.epsPctOfEmployer.value) / 100)) : 0;
  return { wage: on, employee, employer: whole - pens, pension: pens };
}

/**
 * Employees' Provident Fund to retirement. It is the one deposit plan: a month's contribution reaches the account in the next
 * month, each month earns on its balance, and the interest is added once at the year's end.
 */
export function epf(x: EpfInput): Epf {
  const deposits: number[] = [];
  let employee = 0, employer = 0, pension = 0, wage = x.wage;
  const first = epfMonth(x.wage, x.employeePct, x.capped, x.pension);
  for (let y = 0; y < x.years; y++, wage *= 1 + (x.risePct ?? 0) / 100) {
    const m = epfMonth(wage, x.employeePct, x.capped, x.pension);
    for (let k = 0; k < 12; k++) deposits.push(m.employee + m.employer);
    employee += 12 * m.employee; employer += 12 * m.employer; pension += 12 * m.pension;
  }
  const plan = depositPlan({ deposits, months: x.years * 12, annualPct: x.annualPct ?? EPF_DATA.interestPct.value, addedPerYear: 1, counts: 'nextMonth', round: 'end', opening: x.opening });
  return { ...plan, first, employee, employer, pension };
}
