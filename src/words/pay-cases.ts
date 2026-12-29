/** The answer box of each worked salary page: "income tax on ₹15 lakh", "15 LPA in hand". Here the salary is the question, so its answer stands
 * in the first sentence; what follows names the one rule that makes this salary different from the next (a slab's edge, the rebate, the cap on
 * tax just above it, the surcharge, the PF ceiling), and no two pages may give the same one. 50 to 75 words, with no step skipped: the standard deduction
 * is named before a taxable income is, and a rule is said in words before (or in place of) its legal name. Every figure is worked by `engine/`; `tests/summaries.test.ts` works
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
/** What the slabs alone would charge, cess included, where the law caps the tax at the income above the rebate limit (marginal relief). */
const unrelieved = (t: RegimeTax) => rs(t.slabTax * CESS);
/** Tax with cess on each extra ₹1,000 in a slab. */
const onExtra = (ratePct: number) => rs(10 * ratePct * CESS);

const SD = rs(NEW.standardDeduction), LINE_SAID = short(LINE), CLAIMS = 'such as 80C, HRA and home loan interest';
const slab = (ratePct: number) => short(NEW.slabs.find(([, p]) => p === ratePct)![0]!);
const cess = `${DATA.cessPct}% cess`;
const nil = (said: string) => `${said} pays zero income tax in the new regime for FY ${FY}.`;
const due = (said: string, t: RegimeTax) => `Income tax on ${said} salary is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.`;

type Tell = (t: RegimeTax, o: RegimeTax, needed: string) => string;
/** Income tax on a salary, by the salary in lakh. */
const TAX_ON: Record<number, Tell> = {
  7: (t, o) => `${nil('A ₹7 lakh salary')} The ${SD} standard deduction leaves ${short(t.taxable)} of taxable income. The slabs charge ${rs(t.slabTax)} on it, and a rebate for income up to ${LINE_SAID} cancels all of that. The old regime can also reach zero, but only if you claim ${short(o.taxable - OLD.rebate.incomeUpTo)} in deductions, which is the full section 80C limit.`,
  8: (t, o) => `${nil('An ₹8 lakh salary')} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the rebate cancels the ${rs(t.slabTax)} that the slabs charge on it. To pay zero in the old regime, you would need ${short(o.taxable - OLD.rebate.incomeUpTo)} in deductions. Section 80C stops at ${short(PF_TAX.deduction.max)}, so you would also need others, such as HRA or health insurance.`,
  10: (t, o) => `${nil('A ₹10 lakh salary')} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}. That is within the ${LINE_SAID} limit of the rebate, so the full ${rs(t.slabTax)} of tax on it is cancelled. The old regime gives a rebate only up to ${short(OLD.rebate.incomeUpTo)}, so the same salary pays ${rs(o.tax)} there before deductions such as 80C and HRA.`,
  12: (t, o) => `${nil('A ₹12 lakh salary')} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}. You are ${rs(LINE - t.taxable)} below that limit, so a raise of up to ${rs(LINE - t.taxable)} also stays tax-free. The old regime would charge ${rs(o.tax)} on this salary before deductions such as 80C and HRA.`,
  12.75: (t) => `${NIL} is the highest salary that pays zero income tax in the new regime for FY ${FY}. The ${SD} standard deduction brings taxable income to exactly ${short(t.taxable)}, the most on which the rebate cancels the whole tax, here ${rs(t.rebate)}. Any other income, such as interest on a fixed deposit, takes you above that limit, and some tax becomes payable.`,
  13: (t) => `${due('a ₹13 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, only ${rs(t.taxable - LINE)} above the ${LINE_SAID} tax-free limit. The law caps the tax at that extra ${rs(t.taxable - LINE)}, plus ${cess}. Without this cap, called marginal relief, the slabs would charge ${unrelieved(t)}, far more than the whole raise from ${NIL}.`,
  15: (t, _o, needed) => `${due('a ₹15 lakh', t)} The ${SD} standard deduction leaves ${short(t.taxable)} of taxable income. That is above the ${LINE_SAID} rebate limit, so the slabs apply in full, rising to 15% above ${slab(15)}. The old regime costs less only with more than ${needed} in extra deductions, ${CLAIMS}.`,
  18: (t, _o, needed) => `${due('an ₹18 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the part above ${slab(20)} is taxed at 20%. Each extra ₹1,000 of salary therefore costs ${onExtra(20)} in tax, including ${cess}. The old regime costs less only if your extra deductions, ${CLAIMS}, cross ${needed}.`,
  20: (t) => `${due('a ₹20 lakh', t)} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, just below the ${slab(25)} at which the 25% slab starts, so your highest rate is 20%. A raise of up to ${rs(2000000 - t.taxable)} is taxed at 20% too. Beyond that, each extra ₹1,000 costs ${onExtra(25)} in tax instead of ${onExtra(20)}, including ${cess}.`,
  25: (t) => `${due('a ₹25 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}. Only the last ${rs(t.taxable - TOP!)} of it is above ${short(TOP!)}, where the highest slab of 30% starts. Every raise from here is taxed at that rate, so you keep ${rs(1000 - 10 * 30 * CESS)} of each extra ₹1,000 and ${onExtra(30)} goes in tax, including ${cess}.`,
  30: (t, _o, needed) => `${due('a ₹30 lakh', t)} After the ${SD} standard deduction, ${short(t.taxable - TOP!)} of your income is above ${short(TOP!)} and taxed at 30%. The old regime also taxes extra income at 30% here, so a raise adds the same tax in both. It costs less only with over ${short(+needed.replace(/\D/g, ''))} of extra deductions, such as 80C and HRA.`,
  40: (t) => `${due('a ₹40 lakh', t)} That is ${pct((t.tax / t.gross) * 100, 1)} of the salary and not 30%, because the 30% rate applies only to taxable income above ${short(TOP!)}. After the ${SD} standard deduction, taxable income is ${short(t.taxable)}: the first ${short(TOP!)} is charged ${rs(t.slabTax - (t.taxable - TOP!) * 0.3)} and the other ${short(t.taxable - TOP!)} is charged ${rs((t.taxable - TOP!) * 0.3)}, plus ${cess}.`,
  50: (t) => `${due('a ₹50 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}. You pay no surcharge, the extra ${SURCHARGE![1]}% added to the tax once taxable income crosses ${short(SURCHARGE![0])}. A bonus above ${rs(SURCHARGE![0] - t.taxable)} would cross that line, but the law then limits the extra tax to the extra income, before cess.`,
  75: (t) => `${due('a ₹75 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the slabs charge ${rs(t.slabTax)} on it. Because the income is above ${short(SURCHARGE![0])}, a ${t.surchargePct}% surcharge is added. It is ${t.surchargePct}% of the tax and not of the income, so it comes to ${rs(t.surcharge)}. Then ${cess} is charged on the total.`,
  100: (t) => `${due('a ₹1 crore', t)} This includes a ${t.surchargePct}% surcharge, an addition to the tax itself when taxable income is above ${short(SURCHARGE![0])}. The ${SD} standard deduction keeps taxable income at ${short(t.taxable)}, just below the ${short(SURCHARGE_2![0])} at which the surcharge rises to ${SURCHARGE_2![1]}%. Above that, the law limits the extra tax to the extra income, before cess.`,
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
const OLD_FROM = short(OLD.slabs.below60[1]![0]!);
/** What decides the pay at each CTC in lakh, after the first sentence has given it and said what comes out of the CTC. */
const PAY_AT: Record<number, (s: Pay, o: Pay, ctc: number) => string> = {
  3: (s) => `Income tax is zero in both regimes: after the standard deduction your taxable income is only ${short(s.tax.taxable)}, and tax starts above ${short(NIL_SLAB!)} in the new regime and ${OLD_FROM} in the old. The largest deduction is PF, ${rs(s.employeePf + s.employerPf)} per year with your employer's share.`,
  4: (s, o) => `Income tax is zero in both regimes. In the new one, taxable income after the standard deduction is ${short(s.tax.taxable)}, below the ${short(NIL_SLAB!)} at which tax starts. In the old one it is ${short(o.tax.taxable)}, above the ${OLD_FROM} starting point, but a rebate cancels the tax.`,
  5: (s, _o, ctc) => `Income tax is zero, because taxable income after the standard deduction is ${short(s.tax.taxable)} and the new regime taxes only income above ${short(NIL_SLAB!)}. Of a monthly CTC of ${rs(ctc / 12)}, ${month(s.employeePf + s.employerPf)} goes to PF from you and your employer, ${month(s.gratuity)} is kept for gratuity and ${month(s.profTax)} is professional tax.`,
  6: (s) => `Income tax is zero: the slabs charge ${rs(s.tax.slabTax)} for the year, and a rebate cancels it. Basic pay is ${month(s.basic)} per month, exactly the PF ceiling, the most on which an employer has to contribute. So your PF is ${rs(s.employeePfMonth)} on either basis.`,
  7: (s, o) => `Income tax is zero, because the new regime's rebate cancels the tax on taxable income up to ${LINE_SAID}. The old regime's rebate stops at ${short(OLD.rebate.incomeUpTo)}. After its standard deduction you would have ${short(o.tax.taxable)}, and pay ${rs(o.tax.tax)} per year unless you claim deductions such as 80C.`,
  8: (s, _o, ctc) => `Income tax is zero after the new regime's rebate, but PF depends on your employer. Basic pay is ${month(s.basic)} per month, and the law requires PF only on the first ${rs(PF_CEILING_MONTH)}. If your employer stops there, in-hand pay rises to ${capped(ctc)}, and less goes into your retirement savings.`,
  9: (s, o) => `Income tax is zero: after the standard deduction, the slabs charge ${rs(s.tax.slabTax)} on ${short(s.tax.taxable)} of taxable income, and the new regime's rebate cancels it. To pay zero in the old regime you would need ${rs(o.tax.taxable - OLD.rebate.incomeUpTo)} in deductions, more than the ${short(PF_TAX.deduction.max)} that section 80C allows.`,
  10: (s, o) => `Income tax is zero. After the standard deduction, taxable income is ${short(s.tax.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}. The old regime has no rebate at this level. It would take ${rs(o.tax.tax)} per year before deductions, or ${month(o.tax.tax)} per month.`,
  12: () => `Income tax is zero, because it is charged on gross salary, which is CTC less employer PF and gratuity. Gross salary is tax-free up to ${NIL} (${SD} standard deduction plus the ${LINE_SAID} rebate limit). Here, that is a CTC of about ${NIL_CTC}.`,
  14: (s) => `Income tax is only ${month(s.tax.tax)} per month, because you have just crossed the tax-free limit. After the standard deduction you are ${rs(s.tax.taxable - LINE)} above ${LINE_SAID}, and the law caps the tax at that extra amount, plus ${cess}. Without the cap, you would pay ${month(s.tax.slabTax * CESS)} per month.`,
  15: (s) => `Income tax is ${month(s.tax.tax)} per month, up from ${month(inHand(usual(1400000))!.tax.tax)} at 14 LPA. Just above ${LINE_SAID} of income after the standard deduction, the law caps tax at the extra amount. That is only ${rs(inHand(usual(1400000))!.tax.taxable - LINE)} at 14 LPA but ${rs(s.tax.taxable - LINE)} at 15 LPA, so full slab rates apply.`,
  18: (s) => `Income tax is ${month(s.tax.tax)} per month. After the standard deduction, taxable income is ${short(s.tax.taxable)}, so your highest rate is 15%, charged between ${slab(15)} and ${slab(20)}. The 20% slab starts only ${rs(1600000 - s.tax.taxable)} higher, so most of your next raise will be taxed at 20%.`,
  20: (s) => `Income tax is ${month(s.tax.tax)} per month, more than your own PF of ${rs(s.employeePfMonth)}. After the standard deduction, taxable income is ${short(s.tax.taxable)}. Most of it is taxed at 15% or less, and only the last ${short(s.tax.taxable - 1600000)}, above ${slab(20)}, is taxed at 20%.`,
  24: (s) => `Income tax is ${month(s.tax.tax)} per month. Taxable income after the standard deduction is ${short(s.tax.taxable)}, and only the part above ${slab(25)} is taxed at 25%. PF takes ${month(s.employeePf + s.employerPf)} per month, half from you and half from your employer, but it is your retirement money.`,
  25: (s, _o, ctc) => `Your highest tax rate is 25%, not 30%, because ${short(ctc - s.gross)} of employer PF and gratuity is not taxed and the standard deduction comes off too. Taxable income is ${short(s.tax.taxable)}, below the ${short(TOP!)} at which the 30% slab starts. Income tax is ${month(s.tax.tax)} per month.`,
  30: (s) => `Income tax is ${month(s.tax.tax)} per month, because, after the standard deduction, ${short(s.tax.taxable - TOP!)} of your income is above ${short(TOP!)} and taxed at 30%. The old regime leaves you more only with over ${short(breakEven(plain(s.gross))!)} in extra deductions, ${CLAIMS}.`,
  35: (s, _o, ctc) => `You take home about ${pct((s.inHandYear / ctc) * 100, 0)} of the CTC. Income tax takes ${month(s.tax.tax)} per month, as ${short(s.tax.taxable - TOP!)} of your income after the standard deduction is above ${short(TOP!)} and taxed at 30%. PF takes ${month(s.employeePf + s.employerPf)} per month from both sides, and it builds your retirement savings.`,
  40: (s) => `Income tax is ${month(s.tax.tax)} per month, and more than half of it comes from the 30% slab. That slab applies above ${short(TOP!)}, and after the standard deduction ${short(s.tax.taxable - TOP!)} of your income is there. Each extra ₹1,000 of gross salary loses ${onExtra(30)} to tax, including cess.`,
  50: (s) => `Income tax is ${month(s.tax.tax)} per month. You pay no surcharge, the ${SURCHARGE![1]}% added to the tax above ${short(SURCHARGE![0])} of taxable income, because yours is ${short(s.tax.taxable)} after the standard deduction. Your yearly PF is ${short(s.employeePf)}, and interest on the part above ${short(PF_TAX.pfInterest.ownAbove)} is taxable.`,
  60: (s) => `Income tax is ${month(s.tax.tax)} per month, your largest deduction. After the standard deduction, taxable income is ${short(s.tax.taxable)}. Above ${short(SURCHARGE![0])}, a ${s.tax.surchargePct}% surcharge is added to the tax (not to your income), which costs about ${month(s.tax.surcharge * CESS)} per month with cess.`,
};
export function paySummary(ctc: number): string {
  const n = ctc / 1e5, tell = PAY_AT[n], s = inHand(usual(ctc))!, o = inHand(usual(ctc, 'old'))!;
  if (!tell) throw new Error(`No summary for ${n} LPA in src/words/pay-cases.ts`);
  return `${n} LPA gives about ${rs(s.inHandMonth)} per month in hand in FY ${FY} (new regime, basic pay at half of CTC), after PF, gratuity${s.tax.tax ? ', professional tax and income tax' : ' and professional tax'}. ${tell(s, o, ctc)}`;
}
