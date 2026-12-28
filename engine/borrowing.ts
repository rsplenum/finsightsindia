/**
 * What an income lets someone borrow, and where that falls short of what they want: personal loans, car loans and loans against property.
 * The home loan has a module of its own (engine/home-loan.ts), because RBI sets its share of the price; here a lender's own policy does
 * (engine/data/lending.json), and the reader can change it.
 *
 * The income limit is one sum everywhere: income × the lender's share for EMIs (FOIR) − the EMIs already paid = room for a new EMI, and the loan that EMI
 * repays. Every EMI and every loan from an EMI is engine/loans.ts. Limits are to the thousand below, as on the home loan page. Pure, no screen code.
 */
import { carLtv, foir, household, propertyLtv } from './data/lending.json';
import { emiLoan, loanFromEmi, loanPerRupee } from './loans';
import type { Schedule } from './schedule';
import { leastWhole } from './util';

export const LENDING = { foir, carLtv, propertyLtv, household };
export const TO = 1000;
const down = (x: number) => Math.max(0, Math.floor(x / TO + 1e-9) * TO);
const up = (x: number) => Math.max(0, Math.ceil(x - 1e-6));

export interface IncomeIn { income: number; foirPct: number; otherEmi: number; ratePct: number; months: number }
export interface ByIncome { /** All EMIs together may take this much a month, and this is left for the new one (nil or less: no loan). */ share: number; room: number; perRupee: number; loan: number }
/** The loan an income carries. */
export function byIncome(x: IncomeIn): ByIncome | undefined {
  if (![x.income, x.foirPct, x.otherEmi, x.ratePct, x.months].every(Number.isFinite) || !(x.income > 0) || !(x.foirPct > 0) || x.otherEmi < 0 || x.ratePct < 0 || !(x.months >= 1)) return undefined;
  const share = (x.income * x.foirPct) / 100, room = share - x.otherEmi;
  return { share, room, perRupee: loanPerRupee(x.ratePct, x.months), loan: room > 0 ? loanFromEmi({ emi: room, ratePct: x.ratePct, months: x.months, roundTo: TO }) : 0 };
}
/** The least monthly income whose share covers a new EMI on top of the EMIs already paid, to the rupee above. */
export const incomeFor = (emi: number, foirPct: number, otherEmi = 0) => up(((emi + otherEmi) * 100) / foirPct);

export interface Gap {
  /** Wanted, and how much of it the eligible loan leaves uncovered. */
  needed: number; shortfall: number;
  /** The most of it an income could ever bring here (a limit on the security may be lower), its EMI, how far that EMI is over the room, and the income that covers it. */
  target: number; emiNeeded: number; emiGap: number; extraIncome: number;
}
/** What stands between an eligible loan and the loan wanted; none where it covers it (less than a thousand is the limits' own rounding). */
export function gapOf(x: IncomeIn, needed: number, loan: number, cap = Infinity): Gap | undefined {
  const inc = byIncome(x), shortfall = needed - loan;
  if (!inc || !(shortfall >= TO)) return undefined;
  const target = Math.min(needed, cap), emiNeeded = target > 0 ? emiLoan({ amount: target, ratePct: x.ratePct, months: x.months })?.first ?? 0 : 0;
  const over = inc.loan < target ? Math.max(0, emiNeeded - inc.room) : 0;
  return { needed, shortfall, target, emiNeeded, emiGap: up(over), extraIncome: up((over * 100) / x.foirPct) };
}

export interface Personal extends ByIncome { schedule: Schedule; emi: number; interest: number; /** The loan as so many months' pay. */ timesPay: number;
  /** How much smaller the loan is for each ₹1,000 a month of EMI already paid. */ perThousand: number }
/** A personal loan has no security: the income is the only limit. `pay` is the borrower's own salary, for the multiple. */
export function personalLoan(x: IncomeIn): Personal | undefined {
  const b = byIncome(x), schedule = b && b.loan > 0 ? emiLoan({ amount: b.loan, ratePct: x.ratePct, months: x.months }) : undefined;
  return b && schedule && { ...b, schedule, emi: schedule.first, interest: schedule.interest, timesPay: b.loan / x.income, perThousand: Math.round(b.perRupee * 1000) };
}
/** The fewest months, up to `most`, over which the room repays `amount`; none when even the longest does not. */
export function monthsFor(amount: number, room: number, ratePct: number, most: number): number | undefined {
  const fits = (m: number) => m >= 1 && (emiLoan({ amount, ratePct, months: m })?.first ?? Infinity) <= room;
  return fits(most) ? leastWhole(0, most, fits) : undefined;
}

export interface CarIn extends IncomeIn { price: number; cash: number; ltvPct: number }
export interface CarLoan extends ByIncome {
  /** The price less the cash (nil or more), what the lender finances of this price, and the lower of that and the income's loan. */
  needed: number; byPrice: number; eligible: number; sets: 'income' | 'price';
  /** The loan taken: what is needed, or all that is eligible where that is less. None when the cash covers the price. */
  taken: number; schedule?: Schedule;
  gap?: Gap;
  /** The down payment that closes the gap, and how much more cash that is; the dearest car the cash and an eligible loan buy. */
  cashNeeded: number; moreCash: number; budget: number;
}
export function carLoan(x: CarIn): CarLoan | undefined {
  const b = byIncome(x);
  if (!b || !(x.price > 0) || !(x.cash >= 0) || !(x.ltvPct > 0 && x.ltvPct <= 100)) return undefined;
  const needed = Math.max(0, x.price - x.cash), byPrice = down((x.price * x.ltvPct) / 100), eligible = Math.min(b.loan, byPrice), taken = Math.min(needed, eligible);
  const schedule = taken > 0 ? emiLoan({ amount: taken, ratePct: x.ratePct, months: x.months }) : undefined, gap = gapOf(x, needed, eligible, byPrice);
  return { ...b, needed, byPrice, eligible, sets: b.loan <= byPrice ? 'income' : 'price', taken, ...(schedule ? { schedule } : {}), ...(gap ? { gap } : {}), cashNeeded: Math.max(0, x.price - eligible), moreCash: Math.max(0, needed - eligible), budget: carBudget(b.loan, x.cash, x.ltvPct) };
}
/** The dearest car, to the thousand below, that `cash` and a loan buy: the price is the cash and the income's loan, or, where the lender's share ends first,
 * the price of which the cash is the buyer's whole share. */
export function carBudget(loan: number, cash: number, ltvPct: number): number {
  const byShare = ltvPct >= 100 ? Infinity : (cash * 100) / (100 - ltvPct);
  let b = down(Math.min(loan + cash, byShare));
  while (b > 0 && Math.min(loan, down((b * ltvPct) / 100)) + cash < b) b -= TO; // the lender's share is itself to the thousand below
  return b;
}

export type Property = 'home' | 'shop' | 'plot';
export interface PropertyLoan extends ByIncome { byValue: number; eligible: number; sets: 'income' | 'value'; schedule?: Schedule; gap?: Gap; /** The property, to the thousand above, that would cover the loan wanted. */ valueNeeded?: number }
/** A loan against a property already owned, or for a plot: the lower of the lender's share of its value and the income's loan. */
export function propertyLoan(x: IncomeIn & { value: number; ltvPct: number; wanted?: number }): PropertyLoan | undefined {
  const b = byIncome(x);
  if (!b || !(x.value > 0) || !(x.ltvPct > 0 && x.ltvPct <= 100)) return undefined;
  const byValue = down((x.value * x.ltvPct) / 100), eligible = Math.min(b.loan, byValue);
  const schedule = eligible > 0 ? emiLoan({ amount: eligible, ratePct: x.ratePct, months: x.months }) : undefined, gap = x.wanted ? gapOf(x, x.wanted, eligible, byValue) : undefined;
  return { ...b, byValue, eligible, sets: b.loan <= byValue ? 'income' : 'value', ...(schedule ? { schedule } : {}), ...(gap ? { gap } : {}), ...(gap && gap.needed > byValue ? { valueNeeded: Math.ceil((gap.needed * 100) / x.ltvPct / TO - 1e-9) * TO } : {}) };
}
