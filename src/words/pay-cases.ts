/** The answer box of each worked salary page: "income tax on ₹15 lakh", "15 LPA in hand". Here the salary is the question, so its answer stands
 * in the first sentence; what follows gives the one plain reason that makes this salary different from the next (a slab's edge, the rebate, the cap on
 * tax just above it, the surcharge, the PF ceiling), and no two pages may give the same one. No paragraph is over 75 words. A figure from the working is here only with its plain arithmetic beside it; a longer proof
 * stands in the working and the questions of `tax.ts`. Every figure says what it is and, where it is compared, is compared with its own kind. A rule
 * is said in words before (or in place of) its legal name. Every figure is worked by `engine/`; `tests/summaries.test.ts` works
 * each a second time from the slabs. Read when a page is built, never sent as script. */
import PF_TAX from '../../engine/data/savings-tax.json';
import DATA from '../../engine/data/income-tax.json';
import { taxFor, type RegimeTax } from '../../engine/income-tax';
import { PF_CEILING_MONTH, inHand, turningPoints, usual } from '../../engine/salary';
import { GRATUITY_DATA } from '../../engine/schemes/gratuity';
import { an, pct, rs, short } from '../kit/format';

const FY = DATA.taxYear, NEW = DATA.new, OLD = DATA.old, CESS = 1 + DATA.cessPct / 100;
const LINE = NEW.rebate.incomeUpTo, NIL = short(LINE + NEW.standardDeduction), [NIL_SLAB, , , , , , TOP] = NEW.slabs.map(([from], i) => (i ? from! : NEW.slabs[1]![0]!)) as number[];
const [SURCHARGE, SURCHARGE_2] = NEW.surcharge as [number, number][];
const plain = (salary: number, deductions = 0) => ({ salary, other: 0, age: 0 as const, deductions });
/** Tax with cess on each extra ₹1,000 in a slab. */
const onExtra = (ratePct: number) => rs(10 * ratePct * CESS);

const SD = rs(NEW.standardDeduction), LINE_SAID = short(LINE);
const slabFrom = (ratePct: number) => NEW.slabs.find(([, p]) => p === ratePct)![0]!, slab = (ratePct: number) => short(slabFrom(ratePct));
const cess = `${DATA.cessPct}% cess`, OLD_LINE = short(OLD.rebate.incomeUpTo);
/** The slab tax on all income below a line: "the first ₹24 lakh is taxed ₹3 lakh in all". */
const taxBelow = (line: number) => NEW.slabs.reduce((sum, [from, p], i) => sum + Math.max(0, Math.min(line, NEW.slabs[i + 1]?.[0] ?? Infinity) - from!) * p! / 100, 0);
/** The tax in one slab, and its rate. */
const inSlab = (t: RegimeTax, ratePct: number) => rs(t.slabs.find((l) => l.ratePct === ratePct)!.tax);

type Tell = (t: RegimeTax, o: RegimeTax) => string;
/** Income tax on a salary, by the salary in lakh. Each is written whole and on its own: two neighbours share facts, never sentences. */
const TAX_ON: Record<number, Tell> = {
  7: (t, o) => `A ₹7 lakh salary pays zero income tax in the new regime for FY ${FY}. The ${SD} standard deduction brings your taxable income to ${short(t.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}.

The old regime can also bring your tax to zero, but only if you invest. Its rebate stops at ${OLD_LINE}, and your taxable income there is ${short(o.taxable)} after ${an(rs(OLD.standardDeduction))} standard deduction. To close that gap of ${short(o.taxable - OLD.rebate.incomeUpTo)}, you would have to use the whole section 80C limit, through PPF, PF or life insurance.`,
  8: (t, o) => `You pay zero income tax on an ₹8 lakh salary in FY ${FY} if you are in the new regime, which applies unless you choose the old one. After the ${SD} standard deduction, your taxable income is ${short(t.taxable)}. A rebate cancels all the tax on it, because it is below ${LINE_SAID}.

Reaching zero in the old regime takes more work. Taxable income there is ${short(o.taxable)} after ${an(rs(OLD.standardDeduction))} standard deduction, and the rebate stops at ${OLD_LINE}, so you need ${short(o.taxable - OLD.rebate.incomeUpTo)} of deductions. Section 80C gives ${short(PF_TAX.deduction.max)} at most. The other ${short(o.taxable - OLD.rebate.incomeUpTo - PF_TAX.deduction.max)} must come from claims such as HRA or health insurance.`,
  10: (t, o) => `On a ₹10 lakh salary, the new regime charges zero income tax for FY ${FY}.

The new regime does have tax slabs of 5% and 10% at this level. They apply to your taxable income of ${short(t.taxable)} (₹10 lakh less the ${SD} standard deduction). But a rebate then cancels the whole amount, because that income is within ${LINE_SAID}.

The old regime gives a rebate only up to ${OLD_LINE} of taxable income, so you get none there. The same salary pays ${rs(o.tax)} of income tax before deductions such as 80C and HRA.`,
  12: (t) => `A ₹12 lakh salary is tax-free in FY ${FY}: you pay zero income tax in the new regime. The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, and a rebate cancels the tax on income up to ${LINE_SAID}.

You are still ${rs(LINE - t.taxable)} below that limit, so your salary can rise to ${NIL} before any tax is due. Other income counts towards the same limit, so add your fixed deposit interest before you count on paying nothing.`,
  12.75: (t) => { const extra = 5000, over = taxFor('new', { ...plain(1275000), other: extra }); return `${NIL} is the highest salary that pays zero income tax in the new regime for FY ${FY}. The ${SD} standard deduction brings taxable income to exactly ${short(t.taxable)}, the most on which a rebate cancels the whole tax.

You have no room left for other income. Suppose you also earn ${rs(extra)} of interest on a fixed deposit. Your taxable income becomes ${rs(over.taxable)}, and tax is due. The law limits it to the ${rs(extra)} above ${LINE_SAID}, so with ${cess} you pay ${rs(over.tax)}.`; },
  13: (t) => `Income tax on a ₹13 lakh salary is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.

After the ${SD} standard deduction, your taxable income is ${short(t.taxable)}, only ${rs(t.taxable - LINE)} above the ${LINE_SAID} tax-free limit. The law caps the tax at that extra ${rs(t.taxable - LINE)}, so that a small raise does not bring a large tax bill. This cap is called marginal relief.

The ${cess} is added on top of the cap. It adds ${rs(t.tax - (t.taxable - LINE))} to the ${rs(t.taxable - LINE)}, so you pay ${rs(t.tax)} in all.`,
  15: (t) => `On a ₹15 lakh salary, you pay ${rs(t.tax)} of income tax in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.

The ${SD} standard deduction leaves a taxable income of ${short(t.taxable)}. A rebate cancels the tax only up to ${LINE_SAID}, so you now pay tax on every slab above the first ${short(NIL_SLAB!)}:

- ${inSlab(t, 5)} on income from ${short(NIL_SLAB!)} to ${slab(10)}, at 5%
- ${inSlab(t, 10)} on income from ${slab(10)} to ${slab(15)}, at 10%
- ${inSlab(t, 15)} on income from ${slab(15)} to ${short(t.taxable)}, at 15%

These add up to ${rs(t.slabTax)}, and ${cess} takes the total to ${rs(t.tax)}.`,
  18: (t) => `Income tax on an ₹18 lakh salary is ${rs(t.tax)} in the new regime for FY ${FY}. Your employer deducts about ${rs(t.tax / 12)} per month.

Your highest rate is 20%, but it applies to a small part of your income. After the ${SD} standard deduction, taxable income is ${short(t.taxable)}. Only the ${short(t.taxable - slabFrom(20))} above ${slab(20)} is taxed at 20%, and everything below that is taxed at 15% or less.

A raise is taxed at your highest rate, though. Each extra ₹1,000 of salary now adds ${onExtra(20)} of tax: ${rs(200)} at 20%, and ${rs(200 * (CESS - 1))} of cess.`,
  20: (t) => `A ₹20 lakh salary pays ${rs(t.tax)} of income tax in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.

You are near the end of the 20% slab. The ${SD} standard deduction brings taxable income to ${short(t.taxable)}, and the 25% slab starts at ${slab(25)}. So your salary can rise by another ${rs(slabFrom(25) - t.taxable)} before the higher rate begins.

Crossing that line does not raise the tax on what you already earn. Only the income above ${slab(25)} is taxed at 25%.`,
  25: (t) => `Income tax on a ₹25 lakh salary is ${rs(t.tax)} for FY ${FY} in the new regime, or ${rs(t.tax / 12)} per month.

You have just entered the highest slab. Taxable income after the ${SD} standard deduction is ${short(t.taxable)}, and the 30% rate starts at ${short(TOP!)}. Only ${rs(t.taxable - TOP!)} of your income is taxed at 30%, so the new slab costs you ${inSlab(t, 30)} before cess.

You will notice it more in your next raise. Each extra ₹1,000 of salary now costs ${onExtra(30)} in tax, cess included, against ${onExtra(25)} in the 25% slab.`,
  30: (t) => `You pay ${rs(t.tax)} of income tax on a ₹30 lakh salary in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month.

Both regimes have a top rate of 30%, but they start it at very different points. In the new regime it starts at ${short(TOP!)}. Your taxable income is ${short(t.taxable)} after the ${SD} standard deduction, so only ${short(t.taxable - TOP!)} is taxed at 30%. In the old regime it starts at ${short(OLD.slabs.below60.at(-1)![0]!)}, so far more of your income is taxed at the top rate.

That is why the old regime costs less only with several large deductions together, such as 80C, HRA and home loan interest.`,
  40: (t) => `Income tax on a ₹40 lakh salary is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month. The total is ${pct((t.tax / t.gross) * 100, 1)} of your salary, although your highest rate is 30%.

The average is lower because each slab has its own rate. Your taxable income is ${short(t.taxable)} after the ${SD} standard deduction. The first ${short(TOP!)} is taxed at rates from zero to 25%, and only the remaining ${short(t.taxable - TOP!)} at 30%.

Use the 30% rate when you plan for a bonus. With cess, you keep ${rs(1000 - 300 * CESS)} of every extra ₹1,000.`,
  50: (t) => `At a salary of ₹50 lakh, income tax is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month. You pay no surcharge.

The surcharge is an extra ${SURCHARGE![1]}% added to the tax once taxable income crosses ${short(SURCHARGE![0])}. Yours is ${short(t.taxable)} after the ${SD} standard deduction, so you are ${rs(SURCHARGE![0] - t.taxable)} below that line.

A bonus could take you over it, but not all of the surcharge falls on you at once. Just above that level, the law limits the extra tax, before cess, to the income you earned above ${short(SURCHARGE![0])}.`,
  75: (t) => `Income tax on a ₹75 lakh salary is ${rs(t.tax)} in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month. It is made up of three charges:

- Slab tax: ${rs(t.slabTax)}, on a taxable income of ${short(t.taxable)} after the ${SD} standard deduction.
- Surcharge: ${rs(t.surcharge)}. ${an(t.surchargePct, 'A')}% surcharge is added to the tax when taxable income is above ${short(SURCHARGE![0])}.
- Cess: ${rs(t.tax - t.slabTax - t.surcharge)}, at ${DATA.cessPct}% of the other two together.

The surcharge is ${t.surchargePct}% of your tax, not of your income, so it costs much less than the rate suggests.`,
  100: (t) => `A ₹1 crore salary pays ${rs(t.tax)} of income tax in the new regime for FY ${FY}, or ${rs(t.tax / 12)} per month. The total includes ${an(t.surchargePct)}% surcharge, an amount added to the tax because taxable income is above ${short(SURCHARGE![0])}.

You are close to a higher surcharge. It rises to ${SURCHARGE_2![1]}% when taxable income crosses ${short(SURCHARGE_2![0])}, and the ${SD} standard deduction keeps yours at ${short(t.taxable)}.

Interest, rent or a bonus of more than ${rs(SURCHARGE_2![0] - t.taxable)} would take you past that line. The law then brings in the higher rate gradually, so crossing it by a small amount does not cost you the full increase at once.`,
};
export function taxSummary(salary: number): string {
  const tell = TAX_ON[salary / 1e5];
  if (!tell) throw new Error(`No summary for income tax on ${short(salary)} in src/words/pay-cases.ts`);
  return tell(taxFor('new', plain(salary)), taxFor('old', plain(salary)));
}

type Pay = NonNullable<ReturnType<typeof inHand>>;
const month = (yearly: number) => rs(yearly / 12), over = (t: RegimeTax) => rs(t.taxable - LINE);
/** The last CTC with no income tax, in lakh to two places, never above the true line. */
const NIL_CTC = `₹${Math.floor(turningPoints()[0]! / 1000) / 100} lakh`;
const OLD_FROM = short(OLD.slabs.below60[1]![0]!);
/** In-hand pay by CTC in lakh, each written whole from its first word (the pattern the owner signed off on 29-12-2026). The first sentence gives the pay with what
 * is assumed; then what leaves the CTC on the way; then the one rule that drives this salary's own numbers. A yearly tax is said with its cess
 * beside the monthly one, so that the two agree on a calculator. */
const PAY_AT: Record<number, (s: Pay, o: Pay, ctc: number) => string> = {
  3: (s) => `At 3 LPA, about ${rs(s.inHandMonth)} per month reaches your bank account in FY ${FY}, under the new tax regime and with basic pay at half of CTC. Provident fund (PF), gratuity and professional tax make up the rest.

You pay zero income tax. After employer PF, gratuity and the ${SD} standard deduction, your taxable income is only about ${short(s.tax.taxable)}, and tax starts above ${short(NIL_SLAB!)}.

PF is the largest amount taken out, and it is your own savings: ${rs(s.employeePfMonth)} per month from your pay, and another ${rs(s.employerPf / 12)} from your employer.`,
  4: (s, _o, ctc) => `A ₹4 lakh CTC gives you about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, assuming basic pay is half of CTC.

One-twelfth of the CTC is ${rs(ctc / 12)}, so about ${rs(Math.round(ctc / 12) - Math.round(s.inHandMonth))} per month does not reach you. It goes to PF, gratuity and professional tax, and none of it is income tax.

The new regime taxes only income above ${short(NIL_SLAB!)}, and yours is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction. The old regime starts at ${OLD_FROM}, but a rebate cancels the tax there at your income. So your in-hand pay is the same in both.`,
  5: (s, _o, ctc) => { const gap = Math.round(ctc / 12) - Math.round(s.inHandMonth), pf = Math.round(s.employeePfMonth + s.employerPf / 12); return `On 5 LPA, your in-hand salary is about ${rs(s.inHandMonth)} per month in FY ${FY} under the new tax regime, if basic pay is half of CTC.

₹5 lakh divided by 12 is ${rs(ctc / 12)}, so about ${rs(gap)} goes elsewhere each month. PF takes ${rs(pf)} of it, half from your pay and half from your employer. The other ${rs(gap - pf)} is gratuity and professional tax.

Income tax is zero. The new regime taxes only income above ${short(NIL_SLAB!)}. After employer PF, gratuity and the ${SD} standard deduction, your taxable income is ${short(s.tax.taxable)}.`; },
  6: (s) => `A 6 LPA offer means about ${rs(s.inHandMonth)} per month in your bank account in FY ${FY}, under the new tax regime and with basic pay at half of CTC. PF, gratuity and professional tax come out before that.

You are now in the 5% slab, which starts at ${short(NIL_SLAB!)}, because your taxable income is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction. You still pay zero income tax, as a rebate cancels the tax on income up to ${LINE_SAID}.

Your basic pay is ${month(s.basic)} per month, exactly the wage up to which the law requires PF. So your PF is ${rs(s.employeePfMonth)} per month, whether your employer counts the full basic pay or only the legal minimum.`,
  7: (s, o) => `A ₹7 lakh CTC pays about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, with basic pay at half of CTC. PF, gratuity and professional tax take the rest, and income tax is zero.

At this salary, the choice of regime begins to matter. Your taxable income in the new regime is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction, well within the ${LINE_SAID} on which a rebate cancels the tax.

The old regime's rebate stops at ${OLD_LINE}. Unless you claim deductions such as 80C, income tax there is ${rs(o.tax.tax)} for the year, or ${month(o.tax.tax)} per month.`,
  8: (s, _o, ctc) => { const c = inHand({ ...usual(ctc), pf: 1 })!; return `An 8 LPA package gives you about ${rs(s.inHandMonth)} per month in hand in FY ${FY}, under the new tax regime and with basic pay at half of CTC. You pay no income tax, because your taxable income of ${short(s.tax.taxable)} (after employer PF, gratuity and the ${SD} standard deduction) is within the ${LINE_SAID} that a rebate covers.

The rest of the CTC is PF, gratuity and professional tax. PF is the largest: ${rs(s.employeePfMonth)} per month from your pay and the same from your employer.

This part can change. The law requires PF only on the first ${rs(PF_CEILING_MONTH)} of basic pay, and yours is ${month(s.basic)}. If your employer stops there, each share falls to ${rs(c.employeePfMonth)}. In-hand pay rises to ${rs(c.inHandMonth)}, but you save less for retirement.`; },
  9: (s, o) => `With a ₹9 lakh CTC, expect about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, if basic pay is half of CTC. PF, gratuity and professional tax account for the difference.

None of it is income tax. Take employer PF, gratuity and the ${SD} standard deduction out of the CTC, and ${short(s.tax.taxable)} is left as taxable income. A rebate cancels the tax up to ${LINE_SAID}.

To pay zero in the old regime, you must bring taxable income down to ${OLD_LINE}. Yours is ${short(o.tax.taxable)} there (after its ${rs(OLD.standardDeduction)} standard deduction), so you need about ${short(o.tax.taxable - OLD.rebate.incomeUpTo)} of deductions. Section 80C covers only ${short(PF_TAX.deduction.max)} of that.`,
  10: (s, o, ctc) => `At 10 LPA, you take home about ${rs(s.inHandMonth)} per month in FY ${FY} under the new tax regime, assuming basic pay is half of CTC. The other ${rs(Math.round(ctc / 12) - Math.round(s.inHandMonth))} of your monthly CTC is PF, gratuity and professional tax.

Income tax is zero. Your taxable income is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction, and the new regime gives a rebate that cancels all the tax up to ${LINE_SAID}.

Your employer uses the new regime unless you ask for the old one, so check before you switch. Without deductions, the old regime takes ${rs(o.tax.tax)} of income tax for the year. Your in-hand pay then falls by ${month(o.tax.tax)} per month, to ${rs(o.inHandMonth)}.`,
  12: (s) => `A ₹12 lakh CTC puts about ${rs(s.inHandMonth)} per month in your bank account in FY ${FY}, under the new tax regime and with basic pay at half of CTC. PF, gratuity and professional tax are taken out, and income tax is zero.

The ${LINE_SAID} tax-free limit applies to taxable income, not to CTC. Your taxable income is only ${short(s.tax.taxable)}, because employer PF, gratuity and the ${SD} standard deduction are deducted from the CTC first. A rebate then cancels the tax on it.

A raise can still be tax-free. You keep paying zero income tax until your CTC reaches about ${NIL_CTC}, the point at which taxable income reaches ${LINE_SAID}.`,
  14: (s) => `A 14 LPA package puts about ${rs(s.inHandMonth)} per month in your bank account in FY ${FY}, under the new tax regime and with basic pay at half of CTC. Provident fund (PF), gratuity, professional tax and a small income tax make up the rest of the CTC.

Income tax is only ${month(s.tax.tax)} per month because you are barely over the tax-free limit. Take employer PF, gratuity and the ${SD} standard deduction out of the CTC, and your taxable income is ${rs(s.tax.taxable)}. Income up to ${LINE_SAID} pays zero tax, and you are just ${over(s.tax)} above it.

The law does not let you lose more than that extra ${over(s.tax)} to tax, before ${cess}. So your base tax for the year is ${over(s.tax)}, which becomes ${rs(s.tax.tax)} with ${cess}, or ${month(s.tax.tax)} per month.`,
  15: (s) => { const at14 = inHand(usual(1400000))!.tax; return `On a ₹15 lakh CTC, about ${rs(s.inHandMonth)} per month reaches your bank account under the FY ${FY} new tax regime (assuming basic pay is half of CTC), after provident fund (PF), gratuity, professional tax and income tax.

After employer PF, gratuity and the ${SD} standard deduction, your taxable income is ${rs(s.tax.taxable)}. Because the ${over(s.tax)} above the ${LINE_SAID} tax-free limit is higher than the normal slab tax (${rs(s.tax.slabTax)}), full slab rates apply. They bring annual tax to ${rs(s.tax.tax)} with ${cess}, or ${month(s.tax.tax)} per month.

That is why tax jumps sharply from 14 LPA (${month(at14.tax)} per month), where taxable income is just ${over(at14)} above ${LINE_SAID}, so a cap limits base tax to ${over(at14)} (${rs(at14.tax)} with cess).`; },
  18: (s) => `An ₹18 lakh CTC pays about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, with basic pay at half of CTC. PF, gratuity, professional tax and income tax take the rest.

Employer PF, gratuity and the ${SD} standard deduction bring your taxable income to ${rs(s.tax.taxable)}. The first ${LINE_SAID} is taxed ${rs(taxBelow(LINE))} in all, at rates up to 10%. The ${over(s.tax)} above it is taxed at 15%, which adds ${inSlab(s.tax, 15)}. With ${cess}, the year's income tax is ${rs(s.tax.tax)}, or ${month(s.tax.tax)} per month.

The 20% slab starts at ${slab(20)} of taxable income, so a good raise will put a part of your pay in it.`,
  20: (s) => `Of a ₹20 lakh CTC, about ${rs(s.inHandMonth)} per month reaches you in hand in FY ${FY} under the new tax regime, assuming basic pay is half of CTC. The rest is PF, gratuity, professional tax and income tax.

Income tax is ${rs(s.tax.tax)} for the year with cess, or ${month(s.tax.tax)} per month. It is more than the ${rs(s.employeePfMonth)} of PF taken from your pay each month.

You have entered the 20% slab, but it does not touch most of your income. After employer PF, gratuity and the ${SD} standard deduction, taxable income is ${short(s.tax.taxable)}. Only the ${short(s.tax.taxable - slabFrom(20))} above ${slab(20)} is taxed at 20%, and the rest at 15% or less.`,
  24: (s) => `A 24 LPA salary comes to about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, if basic pay is half of CTC. What you do not receive is PF, gratuity, professional tax and income tax.

Income tax takes ${month(s.tax.tax)} per month, or ${rs(s.tax.tax)} for the year including ${cess}. Your highest slab is 25%, and it applies only above ${slab(25)}. Your taxable income is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction, so just ${short(s.tax.taxable - slabFrom(25))} is taxed at that rate.

PF takes ${rs(s.employeePfMonth)} per month from your pay, and your employer puts in as much again from the CTC. Both amounts are saved for your retirement, so count them as savings and not as a cost.`,
  25: (s) => `A ₹25 lakh CTC works out to about ${rs(s.inHandMonth)} per month in hand in FY ${FY}, under the new tax regime and with basic pay at half of CTC. PF, gratuity, professional tax and income tax account for the rest.

You might expect to be in the 30% slab, which starts at ${short(TOP!)}. That line is for taxable income, not CTC. Employer PF of ${rs(s.employerPf)}, gratuity of ${rs(s.gratuity)} and the ${SD} standard deduction are deducted first, which leaves about ${short(s.tax.taxable)}. So your highest rate is 25%.

Income tax for the year is ${rs(s.tax.tax)} with ${cess}, or ${month(s.tax.tax)} per month.`,
  30: (s) => `At 30 LPA, about ${rs(s.inHandMonth)} per month is credited to your account in FY ${FY} under the new tax regime, with basic pay at half of CTC. The rest goes to PF, gratuity, professional tax and income tax.

You are now in the highest slab of 30%, which starts at ${short(TOP!)}. Your taxable income is ${rs(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction. The part up to ${short(TOP!)} costs ${rs(taxBelow(TOP!))} in tax. The ${rs(s.tax.taxable - TOP!)} beyond it is taxed at 30%, which adds ${inSlab(s.tax, 30)}.

Together with ${cess}, income tax is ${rs(s.tax.tax)} for the year, or ${month(s.tax.tax)} per month.`,
  35: (s, _o, ctc) => `About ${pct((s.inHandYear / ctc) * 100, 0)} of a ₹35 lakh CTC reaches your bank account: ${rs(s.inHandMonth)} per month in FY ${FY}, under the new tax regime and with basic pay at half of CTC. The rest goes to three places:

- Income tax: ${month(s.tax.tax)} per month, or ${rs(s.tax.tax)} for the year with ${cess}. Your taxable income above ${short(TOP!)} is taxed at 30%.
- Provident fund (PF): ${rs(s.employeePfMonth)} per month from your pay and ${rs(s.employerPf / 12)} from your employer, saved for your retirement.
- Gratuity and professional tax: ${rs((s.gratuity + s.profTax) / 12)} per month. Your employer pays the gratuity when you leave, usually after ${GRATUITY_DATA.minYears.value} years of service.`,
  40: (s) => `On a ₹40 lakh CTC, you receive about ${rs(s.inHandMonth)} per month in hand in FY ${FY} under the new tax regime, assuming basic pay is half of CTC. PF, gratuity, professional tax and income tax are taken out before that.

Income tax is ${month(s.tax.tax)} per month, or ${rs(s.tax.tax)} for the year with cess. More than half of it comes from the 30% slab. That slab starts at ${short(TOP!)}, and your taxable income is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction.

Every raise from here is taxed at 30%. Out of each extra ₹1,000 of gross salary, ${onExtra(30)} goes in tax: ₹300 at 30%, and ${rs(300 * (CESS - 1))} of cess.`,
  50: (s) => `At 50 LPA, your in-hand salary is about ${rs(s.inHandMonth)} per month in FY ${FY} under the new tax regime, with basic pay at half of CTC. The remainder is PF, gratuity, professional tax and income tax.

Income tax is ${rs(s.tax.tax)} for the year with cess, or ${month(s.tax.tax)} per month. It includes no surcharge, which is an extra ${SURCHARGE![1]}% added to the tax once taxable income crosses ${short(SURCHARGE![0])}.

Your CTC is ${short(SURCHARGE![0])}, but your taxable income is ${short(s.tax.taxable)}, because employer PF, gratuity and the ${SD} standard deduction are deducted first. A bonus of more than about ${short(SURCHARGE![0] - s.tax.taxable)} would take your taxable income above the surcharge limit.`,
  60: (s) => `A ₹60 lakh CTC gives you about ${rs(s.inHandMonth)} per month in hand in FY ${FY}, under the new tax regime and with basic pay at half of CTC. Income tax is the largest part of what is taken out, followed by PF, gratuity and professional tax.

Your taxable income is ${short(s.tax.taxable)} after employer PF, gratuity and the ${SD} standard deduction. Since it is above ${short(SURCHARGE![0])}, ${an(s.tax.surchargePct)}% surcharge is added to the tax.

The surcharge is calculated on your tax, not on your income. Tax at the slab rates is ${rs(s.tax.slabTax)}, so the surcharge is ${rs(s.tax.surcharge)}. With ${cess} on both, you pay ${rs(s.tax.tax)} for the year, or ${month(s.tax.tax)} per month.`,
};
export function paySummary(ctc: number): string {
  const n = ctc / 1e5, tell = PAY_AT[n];
  if (!tell) throw new Error(`No summary for ${n} LPA in src/words/pay-cases.ts`);
  return tell(inHand(usual(ctc))!, inHand(usual(ctc, 'old'))!, ctc);
}
