/** The answer box of each worked salary page: "income tax on ₹15 lakh", "15 LPA in hand". Here the salary is the question, so its answer stands
 * in the first sentence; what follows gives the one plain reason that makes this salary different from the next (a slab's edge, the rebate, the cap on
 * tax just above it, the surcharge, the PF ceiling), and no two pages may give the same one. No paragraph is over 75 words. A figure from the working is here only with its plain arithmetic beside it; a longer proof
 * stands in the working and the questions of `tax.ts`. Every figure says what it is and, where it is compared, is compared with its own kind. A rule
 * is said in words before (or in place of) its legal name. Every figure is worked by `engine/`; `tests/summaries.test.ts` works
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
/** Tax with cess on each extra ₹1,000 in a slab. */
const onExtra = (ratePct: number) => rs(10 * ratePct * CESS);

const SD = rs(NEW.standardDeduction), LINE_SAID = short(LINE), CLAIMS = 'such as 80C, HRA and home loan interest';
const slabFrom = (ratePct: number) => NEW.slabs.find(([, p]) => p === ratePct)![0]!, slab = (ratePct: number) => short(slabFrom(ratePct));
const cess = `${DATA.cessPct}% cess`;
const nil = (said: string) => `${said} pays zero income tax in the new regime for FY ${FY}.`;
const due = (said: string, t: RegimeTax) => `Income tax on ${said} salary is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.`;

type Tell = (t: RegimeTax, o: RegimeTax, needed: string) => string;
/** Income tax on a salary, by the salary in lakh. */
const TAX_ON: Record<number, Tell> = {
  7: (t, o) => `${nil('A ₹7 lakh salary')} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}. The old regime's rebate stops at ${short(OLD.rebate.incomeUpTo)}. To pay zero there, you would need to claim ${short(o.taxable - OLD.rebate.incomeUpTo)} in deductions besides the standard one, which is the most that section 80C allows.`,
  8: (t, o) => `${nil('An ₹8 lakh salary')} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the new regime cancels all tax on income up to ${LINE_SAID} through a rebate. In the old regime, zero tax would take ${short(o.taxable - OLD.rebate.incomeUpTo)} of further deductions. Section 80C stops at ${short(PF_TAX.deduction.max)}, so you would also need others, such as HRA or health insurance.`,
  10: (t, o) => `${nil('A ₹10 lakh salary')} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}. That income is within the ${LINE_SAID} limit of the rebate, so all the tax on it is cancelled. The old regime gives a rebate only up to ${short(OLD.rebate.incomeUpTo)}, so the same salary pays ${rs(o.tax)} of income tax there before deductions such as 80C and HRA.`,
  12: (t, o) => `${nil('A ₹12 lakh salary')} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}. You are still below that limit, so your salary can rise to ${NIL} and stay tax-free. The old regime would charge ${rs(o.tax)} of income tax on this salary before deductions such as 80C and HRA.`,
  12.75: (t) => `${NIL} is the highest salary that pays zero income tax in the new regime for FY ${FY}. The ${SD} standard deduction brings taxable income to exactly ${short(t.taxable)}, the most on which a rebate cancels the whole tax. Any other income, such as interest on a fixed deposit, takes you above that limit, and some tax becomes payable.`,
  13: (t) => `${due('a ₹13 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, only ${rs(t.taxable - LINE)} above the ${LINE_SAID} tax-free limit. The law caps the tax at that extra ${rs(t.taxable - LINE)}, plus ${cess}, so that a small raise does not bring a large tax bill. This cap is called marginal relief.`,
  15: (t, _o, needed) => `${due('a ₹15 lakh', t)} A rebate cancels the tax only on taxable income up to ${LINE_SAID}. Yours is ${short(t.taxable)} after the ${SD} standard deduction, so you pay the full slab rates, which rise to 15%. The old regime costs less only with over ${short(+needed.replace(/\D/g, ''))} in extra deductions, ${CLAIMS}.`,
  18: (t, _o, needed) => `${due('an ₹18 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the part above ${slab(20)} is taxed at 20%. Any raise from here is taxed at that rate, plus ${cess}. The old regime costs less only if your extra deductions, ${CLAIMS}, cross ${short(+needed.replace(/\D/g, ''))}.`,
  20: (t) => `${due('a ₹20 lakh', t)} The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, so your highest rate is 20%. The next slab, at 25%, starts at ${slab(25)} of taxable income. You reach it when your salary crosses ${short(slabFrom(25) + NEW.standardDeduction)}, and only the part above that is taxed at the higher rate.`,
  25: (t) => `${due('a ₹25 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, just above the ${short(TOP!)} at which the highest slab of 30% starts. Only the part above ${short(TOP!)} is taxed at 30%, but every raise from here is taxed at that rate. So ${onExtra(30)} of each extra ₹1,000 goes in tax, including cess.`,
  30: (t, _o, needed) => `${due('a ₹30 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}, and the part above ${short(TOP!)} is taxed at the highest rate of 30%. The old regime also taxes extra income at 30%, so it costs less only with over ${short(+needed.replace(/\D/g, ''))} of extra deductions, ${CLAIMS}.`,
  40: (t) => `${due('a ₹40 lakh', t)} The tax is ${pct((t.tax / t.gross) * 100, 1)} of the salary, not 30%, because the 30% rate applies only to taxable income above ${short(TOP!)}. Everything below that is taxed at lower rates, from zero to 25%. Your taxable income is ${short(t.taxable)} after the ${SD} standard deduction, so part of it is in each slab.`,
  50: (t) => `${due('a ₹50 lakh', t)} After the ${SD} standard deduction, taxable income is ${short(t.taxable)}. You pay no surcharge, the extra ${SURCHARGE![1]}% added to the tax once taxable income crosses ${short(SURCHARGE![0])}. A bonus could take you over that line, but the law brings the surcharge in gradually, so a small bonus does not cost you all of it.`,
  75: (t) => `${due('a ₹75 lakh', t)} This includes a surcharge, an extra ${t.surchargePct}% added to the tax when taxable income is above ${short(SURCHARGE![0])}. Yours is ${short(t.taxable)} after the ${SD} standard deduction. The ${t.surchargePct}% surcharge is worked on the tax and not on the income, and it costs you ${rs(t.surcharge * CESS)} for the year, including ${cess}.`,
  100: (t) => `${due('a ₹1 crore', t)} This includes a ${t.surchargePct}% surcharge, an addition to the tax itself when taxable income is above ${short(SURCHARGE![0])}. The ${SD} standard deduction keeps taxable income at ${short(t.taxable)}, just below the ${short(SURCHARGE_2![0])} at which the surcharge rises to ${SURCHARGE_2![1]}%. A small raise can therefore bring in the higher rate.`,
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
  3: (s) => `Income tax is zero: after the standard deduction your taxable income is only ${short(s.tax.taxable)}, and tax starts above ${short(NIL_SLAB!)}. The largest deduction is PF, which is your own savings: ${rs(s.employeePfMonth)} per month from you and the same amount from your employer.`,
  4: (s) => `Income tax is zero: after the standard deduction your taxable income is ${short(s.tax.taxable)}, below the ${short(NIL_SLAB!)} at which tax starts. The old regime starts earlier, at ${OLD_FROM}, but it also charges nothing here, because a rebate cancels the tax.`,
  5: (s) => `Income tax is zero, because the new regime taxes only income above ${short(NIL_SLAB!)} and yours is ${short(s.tax.taxable)} after the standard deduction. Most of the gap between CTC and in-hand pay is PF: ${rs(s.employeePfMonth)} per month each from you and your employer.`,
  6: (s) => `Income tax is zero, because a rebate cancels the tax on taxable income up to ${LINE_SAID}. Basic pay is ${month(s.basic)} per month, the most on which the law requires PF, so your PF is ${rs(s.employeePfMonth)} per month whichever way it is calculated.`,
  7: (_s, o) => `Income tax is zero, because the new regime's rebate cancels the tax on taxable income up to ${LINE_SAID}. The old regime's rebate stops at ${short(OLD.rebate.incomeUpTo)}, so income tax there would be ${month(o.tax.tax)} per month unless you claim deductions such as 80C.`,
  8: (s, _o, ctc) => `Income tax is zero after a rebate, so PF is the largest deduction. Basic pay is ${month(s.basic)} per month, but the law requires PF only on the first ${rs(PF_CEILING_MONTH)}. If your employer stops there, in-hand pay rises to ${capped(ctc)} but PF savings fall.`,
  9: (s, o) => `Income tax is zero: after the standard deduction your taxable income is ${short(s.tax.taxable)}, within the ${LINE_SAID} on which a rebate cancels the tax. The old regime would charge nothing only with about ${short(o.tax.taxable - OLD.rebate.incomeUpTo)} in deductions, such as 80C and HRA.`,
  10: (s, o) => `Income tax is zero: taxable income after the standard deduction is ${short(s.tax.taxable)}, and a rebate cancels the tax up to ${LINE_SAID}. The old regime has no rebate at this level, so without deductions you would pay ${month(o.tax.tax)} per month in tax.`,
  12: () => `Income tax is zero, and stays zero up to a CTC of about ${NIL_CTC}. Employer PF, gratuity and the ${SD} standard deduction come off the CTC first, and a rebate cancels the tax if what remains is ${LINE_SAID} or less.`,
  18: (s) => `Income tax is ${month(s.tax.tax)} per month. Your taxable income after the standard deduction is ${short(s.tax.taxable)}, so your highest rate is 15%. The 20% slab starts at ${slab(20)}, so a good raise will put part of your income in it.`,
  20: (s) => `Income tax is ${month(s.tax.tax)} per month, more than your own PF of ${rs(s.employeePfMonth)}. Taxable income after the standard deduction is ${short(s.tax.taxable)}. Only the part above ${slab(20)} is taxed at 20%, and the rest at 15% or less.`,
  24: (s) => `Income tax is ${month(s.tax.tax)} per month. Taxable income after the standard deduction is ${short(s.tax.taxable)}, and only the part above ${slab(25)} is taxed at 25%. PF takes ${rs(s.employeePfMonth)} per month from your pay, but it stays yours for retirement.`,
  25: (s) => `Income tax is ${month(s.tax.tax)} per month. Your highest rate is 25%, not 30%: once employer PF, gratuity and the standard deduction come off the CTC, taxable income is ${short(s.tax.taxable)}, and the 30% slab starts at ${short(TOP!)}.`,
  30: (s) => `Income tax is ${month(s.tax.tax)} per month, because part of your taxable income is above ${short(TOP!)}, where the highest rate of 30% starts. The old regime costs less only with over ${short(breakEven(plain(s.gross))!)} in extra deductions, such as 80C and HRA.`,
  35: (s, _o, ctc) => `You take home about ${pct((s.inHandYear / ctc) * 100, 0)} of the CTC. Income tax is ${month(s.tax.tax)} per month, as taxable income above ${short(TOP!)} is taxed at 30%. PF takes ${rs(s.employeePfMonth)} per month from your pay, and your employer adds the same.`,
  40: (s) => `Income tax is ${month(s.tax.tax)} per month. More than half of it comes from the 30% slab, which starts at ${short(TOP!)} of taxable income. From here, each extra ₹1,000 of gross salary loses ${onExtra(30)} to tax, including cess.`,
  50: (s) => `Income tax is ${month(s.tax.tax)} per month. It includes no surcharge, the extra ${SURCHARGE![1]}% added to the tax when taxable income crosses ${short(SURCHARGE![0])}, because yours is ${short(s.tax.taxable)} after the standard deduction. A large bonus could take you over that line.`,
  60: (s) => `Income tax is ${month(s.tax.tax)} per month, your largest deduction. Your taxable income is above ${short(SURCHARGE![0])}, so a ${s.tax.surchargePct}% surcharge is added to the tax itself, not to your income. The surcharge costs about ${month(s.tax.surcharge * CESS)} per month, including cess.`,
};
/** The whole Summary, written for one salary from its first word (the calibration of 29-12-2026). The others still open with one shared sentence and
 * take their reason from `PAY_AT`; once the owner signs these two off, each of them moves here. */
const cap = (t: RegimeTax) => rs(t.taxable - LINE);
const WHOLE: Record<number, (s: Pay) => string> = {
  14: (s) => `A 14 LPA package puts about ${rs(s.inHandMonth)} per month in your bank account in FY ${FY}, under the new tax regime and with basic pay at half of CTC. Provident fund (PF), gratuity, professional tax and a small income tax make up the rest of the CTC.

Income tax is only ${month(s.tax.tax)} per month because you are barely over the tax-free limit. Take employer PF, gratuity and the ${SD} standard deduction out of the CTC, and your taxable income is ${rs(s.tax.taxable)}. Income up to ${LINE_SAID} pays zero tax, and you are just ${cap(s.tax)} above it.

The law does not let you lose more than that extra ${cap(s.tax)} to tax, before ${cess}. So the tax for the whole year is ${cap(s.tax)}, or ${month(s.tax.tax)} per month once cess is added.`,
  15: (s) => { const at14 = inHand(usual(1400000))!.tax; return `On a ₹15 lakh CTC, your in-hand salary is about ${rs(s.inHandMonth)} per month under the new tax regime in FY ${FY}, if basic pay is half of CTC. The rest goes to provident fund (PF), gratuity, professional tax and income tax.

Income tax is ${month(s.tax.tax)} per month, a big jump from ${month(at14.tax)} at 14 LPA. The reason is a rule that protects small raises. When your taxable income (CTC minus employer PF, gratuity and the ${SD} standard deduction) is just above ${LINE_SAID}, the year's tax cannot be more than the part above ${LINE_SAID}.

At 14 LPA, you have ${rs(at14.taxable)} of taxable income. The part above ${LINE_SAID} is only ${cap(at14)}, so the year's tax stops at ${cap(at14)}. At 15 LPA, that part is bigger than the tax at normal slab rates, so the rule no longer helps. You pay that tax in full: ${rs(s.tax.slabTax)} for the year, or ${month(s.tax.tax)} per month with ${cess}.`; },
};
export function paySummary(ctc: number): string {
  const n = ctc / 1e5, whole = WHOLE[n], tell = PAY_AT[n], s = inHand(usual(ctc))!, o = inHand(usual(ctc, 'old'))!;
  if (whole) return whole(s);
  if (!tell) throw new Error(`No summary for ${n} LPA in src/words/pay-cases.ts`);
  return `${/^(?:8|18)$/.test(String(n)) ? 'An' : 'A'} ${short(ctc)} CTC pays about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime (assuming basic pay is half of CTC), after PF, gratuity${s.tax.tax ? ', professional tax and income tax' : ' and professional tax'}. ${tell(s, o, ctc)}`;
}
