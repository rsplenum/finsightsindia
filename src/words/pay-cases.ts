/** The answer box of each worked salary page: "income tax on ₹15 lakh", "15 LPA in hand". Here the salary is the question, so its answer stands
 * in the first sentence; the second names the one rule that makes this salary different from the next (a slab's edge, the rebate, marginal relief,
 * the surcharge, the PF ceiling), and no two pages may give the same one. Every figure is worked by `engine/`; `tests/summaries.test.ts` works
 * each a second time from the slabs. Read when a page is built, never sent as script. */
import PF_TAX from '../../engine/data/savings-tax.json';
import DATA from '../../engine/data/income-tax.json';
import { breakEven, taxFor, type RegimeTax } from '../../engine/income-tax';
import { PF_CEILING_MONTH, inHand, turningPoints, usual } from '../../engine/salary';
import { pct, rs, short } from '../kit/format';

const FY = DATA.taxYear, NEW = DATA.new, OLD = DATA.old, CESS = 1 + DATA.cessPct / 100;
const LINE = NEW.rebate.incomeUpTo, NIL = short(LINE + NEW.standardDeduction), [NIL_SLAB, , , , , , TOP] = NEW.slabs.map(([from], i) => (i ? from! : NEW.slabs[1]![0]!)) as number[];
const [SURCHARGE, SURCHARGE_2] = NEW.surcharge as [number, number][];
const plain = (salary: number, deductions = 0) => ({ salary, other: 0, age: 0 as const, deductions });
/** What the tax would be on the slabs alone, cess included: what marginal relief saves a reader from. */
const unrelieved = (t: RegimeTax) => rs(t.slabTax * CESS);
/** Tax with cess on each extra ₹1,000 in a slab. */
const onExtra = (ratePct: number) => rs(10 * ratePct * CESS);

type Tell = (t: RegimeTax, o: RegimeTax, needed: string) => string;
/** Income tax on a salary, by the salary in lakh. */
const TAX_ON: Record<number, Tell> = {
  7: (t, o) => `No income tax is payable on a ₹7 lakh salary in the new regime in FY ${FY}. The rebate cancels the ${rs(t.slabTax)} of slab tax on ${short(t.taxable)} of taxable income. The old regime can also reach zero, but only if you claim ${short(o.taxable - OLD.rebate.incomeUpTo)} of deductions, the full section 80C limit, to bring taxable income down to ${short(OLD.rebate.incomeUpTo)}.`,
  8: (t, o) => `No income tax is payable on an ₹8 lakh salary in the new regime in FY ${FY}. Taxable income of ${short(t.taxable)} stays in the 5% slab, and the rebate cancels the ${rs(t.slabTax)} of tax. Paying nothing in the old regime takes ${short(o.taxable - OLD.rebate.incomeUpTo)} of deductions, which section 80C alone cannot give, since it stops at ${short(PF_TAX.deduction.max)}.`,
  10: (t, o) => `No income tax is payable on a ₹10 lakh salary in the new regime in FY ${FY}. Taxable income of ${short(t.taxable)} enters the 10% slab, but the rebate cancels all ${rs(t.slabTax)} because it applies up to ${short(LINE)}. The old regime gives no rebate above ${short(OLD.rebate.incomeUpTo)} and taxes this salary at up to 20%: ${rs(o.tax)} before other deductions.`,
  12: (t, o) => `No income tax is payable on a ₹12 lakh salary in the new regime in FY ${FY}. Taxable income is ${short(t.taxable)}, which leaves ${rs(LINE - t.taxable)} of room under the ${short(LINE)} rebate limit, so a raise of that size also stays tax-free. The old regime already taxes part of this salary at 30% and costs ${rs(o.tax)} before other deductions.`,
  12.75: (t) => `${NIL} is the highest salary with no income tax in the new regime in FY ${FY}. The ${rs(NEW.standardDeduction)} standard deduction brings taxable income to exactly ${short(t.taxable)}, where the rebate cancels the full ${rs(t.rebate)} of slab tax. Any other income, such as interest on a fixed deposit, takes you over the limit and makes tax payable.`,
  13: (t) => `Income tax on a ₹13 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, because marginal relief limits it. Taxable income is only ${rs(t.taxable - LINE)} above the ${short(LINE)} rebate limit, and tax before cess cannot exceed that excess. Without the relief, the slabs would charge ${unrelieved(t)}, more than the whole raise from ${NIL}.`,
  15: (t, _o, needed) => `Income tax on a ₹15 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, or ${rs(t.tax / 12)} a month. Taxable income of ${short(t.taxable)} is past both the rebate and marginal relief, so the slabs apply in full, up to the 15% slab. The old regime costs less only if your other deductions reach ${needed}.`,
  18: (t, _o, needed) => `Income tax on an ₹18 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, or ${rs(t.tax / 12)} a month. Taxable income of ${short(t.taxable)} enters the 20% slab, which starts at ₹16 lakh, so each extra ₹1,000 of salary costs ${onExtra(20)} with cess. The old regime wins only with ${needed} of other deductions.`,
  20: (t) => `Income tax on a ₹20 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, or ${rs(t.tax / 12)} a month. The standard deduction keeps taxable income at ${short(t.taxable)}, so none of it reaches the 25% slab that starts at ₹20 lakh. A raise of more than ${rs(2000000 - t.taxable)} does, and that part costs ${onExtra(25)} per ₹1,000.`,
  25: (t) => `Income tax on a ₹25 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, or ${rs(t.tax / 12)} a month. It has just reached the top slab: ${rs(t.taxable - TOP!)} of the ${short(t.taxable)} taxable income is above ${short(TOP!)} and taxed at 30%. From here, each extra ₹1,000 of salary costs ${onExtra(30)} with cess.`,
  30: (t, _o, needed) => `Income tax on a ₹30 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, with ${short(t.taxable - TOP!)} of the income taxed at 30%. The old regime also charges 30% at this level, so each further raise adds the same tax in both. The deductions that make the old regime cheaper therefore stop rising, at about ${short(+needed.replace(/\D/g, ''))}.`,
  40: (t) => `Income tax on a ₹40 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}. That is ${pct((t.tax / t.gross) * 100, 1)} of the salary, well under the 30% slab rate, because the first ${short(TOP!)} of taxable income bears only ${short(t.slabTax - (t.taxable - TOP!) * 0.3)} before cess. The remaining ${short(t.taxable - TOP!)} is taxed at 30%.`,
  50: (t) => `Income tax on a ₹50 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, with no surcharge. The standard deduction keeps taxable income at ${short(t.taxable)}, just under the ${short(SURCHARGE![0])} threshold where a ${SURCHARGE![1]}% surcharge begins. A bonus above ${rs(SURCHARGE![0] - t.taxable)} crosses it, though marginal relief limits the extra tax to the extra income.`,
  75: (t) => `Income tax on a ₹75 lakh salary is ${rs(t.tax)} in the new regime in FY ${FY}, including a ${t.surchargePct}% surcharge. The surcharge applies because taxable income of ${short(t.taxable)} is above ${short(SURCHARGE![0])}. It is charged on the tax and never on the income, so it adds ${rs(t.surcharge)} before the ${DATA.cessPct}% cess.`,
  100: (t) => `Income tax on a ₹1 crore salary is ${rs(t.tax)} in the new regime in FY ${FY}, with the surcharge still at ${t.surchargePct}%. The standard deduction keeps taxable income at ${short(t.taxable)}, under the ${short(SURCHARGE_2![0])} threshold where the surcharge rises to ${SURCHARGE_2![1]}%. A salary above ${rs(SURCHARGE_2![0] + NEW.standardDeduction)} crosses it, with marginal relief limiting the jump.`,
};
export function taxSummary(salary: number): string {
  const tell = TAX_ON[salary / 1e5], t = taxFor('new', plain(salary)), need = breakEven(plain(salary));
  if (!tell) throw new Error(`No summary for income tax on ${short(salary)} in src/words/pay-cases.ts`);
  return tell(t, taxFor('old', plain(salary)), need === undefined ? '' : rs(need));
}

type Pay = NonNullable<ReturnType<typeof inHand>>;
const month = (yearly: number) => rs(yearly / 12);
/** The in-hand pay where PF is worked on the wage ceiling alone. */
const capped = (ctc: number) => rs(inHand({ ...usual(ctc), pf: 1 })!.inHandMonth);
/** The last CTC with no income tax, in lakh to two places, never above the true line. */
const NIL_CTC = `₹${Math.floor(turningPoints()[0]! / 1000) / 100} lakh`;
/** What decides the pay at each CTC in lakh, after the first sentence has given it. */
const PAY_AT: Record<number, (s: Pay, o: Pay, ctc: number) => string> = {
  3: (s) => `No income tax applies in either regime: taxable income of ${short(s.tax.taxable)} is under the ${short(NIL_SLAB!)} at which the new regime starts to tax, so no rebate is needed. Only PF, gratuity and professional tax reduce your pay.`,
  4: (_s, o) => `Both regimes give the same amount. In the new one the pay stays under the ${short(NIL_SLAB!)} nil slab. In the old one taxable income of ${short(o.tax.taxable)} crosses the ₹2.5 lakh exemption, but the rebate cancels the tax.`,
  5: (s) => `Taxable income of ${short(s.tax.taxable)} is just inside the new regime's nil slab, which ends at ${short(NIL_SLAB!)}. The gap between monthly CTC and in-hand pay is therefore all savings and professional tax: your PF, employer PF and gratuity.`,
  6: (s) => `Basic pay of ${month(s.basic)} is exactly the PF wage ceiling, so PF is the same on full basic or on the ceiling. Taxable income enters the 5% slab, and the rebate cancels the ${rs(s.tax.slabTax)} of tax.`,
  7: (s, o) => `The choice of regime starts to matter here. In the old regime, taxable income of ${short(o.tax.taxable)} is past the ${short(OLD.rebate.incomeUpTo)} rebate limit and costs ${rs(o.tax.tax)} a year without deductions; the new regime's rebate runs up to ${short(LINE)}.`,
  8: (s, _o, ctc) => `No income tax is payable, but PF depends on your employer. Basic pay of ${month(s.basic)} is above the ${rs(PF_CEILING_MONTH)} PF wage ceiling; if PF is calculated only on the ceiling, in-hand pay rises to ${capped(ctc)}, with smaller retirement savings.`,
  9: (s, o) => `The rebate cancels ${rs(s.tax.slabTax)} of tax in the new regime, where taxable income of ${short(s.tax.taxable)} is near the top of the 5% slab. Paying nothing in the old regime takes ${rs(o.tax.taxable - OLD.rebate.incomeUpTo)} of deductions, more than section 80C allows.`,
  10: (s, o) => `Taxable income of ${short(s.tax.taxable)} enters the 10% slab, yet the rebate still cancels the full ${rs(s.tax.slabTax)} of tax. The old regime has no rebate at this level and would take ${rs(o.tax.tax)} a year before deductions.`,
  12: (s) => `Income tax is nil because it is charged on gross salary, which is ${short(s.gross)} after employer PF and gratuity. Pay stays free of income tax up to a CTC of about ${NIL_CTC}, where gross salary reaches ${NIL}.`,
  14: (s) => `This is just past the tax-free limit, so marginal relief applies: income tax is ${rs(s.tax.tax)} a year instead of ${unrelieved(s.tax)}. In-hand pay is still slightly lower than at ${NIL_CTC}, the last CTC with no tax.`,
  15: (s) => `The rebate and marginal relief have both ended, so income tax jumps to ${month(s.tax.tax)} a month. That is why 15 LPA pays only ${rs(s.inHandMonth - inHand(usual(1400000))!.inHandMonth)} a month more in hand than 14 LPA, although the CTC is ${rs(100000 / 12)} a month higher.`,
  18: (s) => `Taxable income of ${short(s.tax.taxable)} is close to the top of the 15% slab, which ends at ₹16 lakh, and income tax is ${month(s.tax.tax)} a month. Most of your next raise will be taxed at 20%.`,
  20: (s) => `Taxable income of ${short(s.tax.taxable)} is in the 20% slab, and income tax is ${month(s.tax.tax)} a month, more than your own PF of ${rs(s.employeePfMonth)}. Each extra ₹1,000 of gross salary costs ${onExtra(20)} of tax with cess.`,
  24: (s) => `Taxable income of ${short(s.tax.taxable)} has crossed ₹20 lakh into the 25% slab, so each extra ₹1,000 of gross salary costs ${onExtra(25)} with cess. PF from you and your employer adds ${rs(s.employeePf + s.employerPf)} a year to your savings, outside in-hand pay.`,
  25: (s, _o, ctc) => `The top rate you pay is 25% and not 30%. Employer PF and gratuity of ${short(ctc - s.gross)} are not taxed, and after the standard deduction taxable income is ${short(s.tax.taxable)}, under the ${short(TOP!)} at which the 30% slab starts.`,
  30: (s) => `Taxable income of ${short(s.tax.taxable)} has entered the 30% slab, with ${short(s.tax.taxable - TOP!)} of it taxed at that rate, and income tax is ${month(s.tax.tax)} a month. The old regime pays more only with about ${short(breakEven(plain(s.gross))!)} of deductions.`,
  35: (s, _o, ctc) => `That is ${pct((s.inHandYear / ctc) * 100, 0)} of the CTC. Income tax takes ${month(s.tax.tax)} a month, with ${short(s.tax.taxable - TOP!)} of taxable income in the 30% slab. PF from both sides takes ${short(s.employeePf + s.employerPf)} a year, which remains yours as retirement savings.`,
  40: (s) => `Income tax is ${month(s.tax.tax)} a month, and more than half of it now comes from the 30% slab, which holds ${short(s.tax.taxable - TOP!)} of your ${short(s.tax.taxable)} taxable income. Each extra ₹1,000 of gross salary costs ${onExtra(30)} with cess.`,
  50: (s) => `No surcharge applies, because taxable income is ${short(s.tax.taxable)} and the surcharge starts above ${short(SURCHARGE![0])}. Your own PF of ${short(s.employeePf)} a year crosses ${short(PF_TAX.pfInterest.ownAbove)}, so the interest on the excess is taxable, unlike other PF interest.`,
  60: (s) => `Taxable income of ${short(s.tax.taxable)} is above ${short(SURCHARGE![0])}, so a ${s.tax.surchargePct}% surcharge is added to the tax, about ${month(s.tax.surcharge * CESS)} a month with cess. Total income tax of ${month(s.tax.tax)} a month is the largest deduction from your pay.`,
};
export function paySummary(ctc: number): string {
  const n = ctc / 1e5, tell = PAY_AT[n], s = inHand(usual(ctc))!, o = inHand(usual(ctc, 'old'))!;
  if (!tell) throw new Error(`No summary for ${n} LPA in src/words/pay-cases.ts`);
  return `${n} LPA gives about ${rs(s.inHandMonth)} a month in hand in FY ${FY} (new regime, basic pay at half of CTC). ${tell(s, o, ctc)}`;
}
