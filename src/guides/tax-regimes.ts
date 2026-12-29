/** New and old tax regime side by side. Every figure is asked of engine/income-tax.ts and engine/salary.ts. */
import { breakEven, nilUpTo, rules, slabsOf, taxFor, CESS_PCT, TAX_YEAR, type Regime } from '../../engine/income-tax';
import { dip, inHand, usual } from '../../engine/salary';
import SALARY from '../../engine/data/salary.json';
import { pct, rs, short } from '../kit/format';
import { RULES, guide, open, source, to } from './kit';
import type { Guide } from './types';

const N = rules('new'), O = rules('old'), OLD = RULES.tax.old;
const tax = (regime: Regime, salary: number, deductions = 0) => taxFor(regime, { salary, other: 0, age: 0, deductions });
const needed = (salary: number) => breakEven({ salary, other: 0, age: 0, deductions: 0 })!;
const free = N.rebate.incomeUpTo + N.standardDeduction;
if (Math.abs(nilUpTo('new') - free) > 10) throw new Error('The salary with no tax is not the rebate limit and the standard deduction together');
/** The last salary, to the ₹1,000, on which marginal relief still takes something off. */
let reliefEnds = free; while (tax('new', reliefEnds + 1000).rebateRelief > 0) reliefEnds += 1000;
const flat = dip()!, pay = (ctc: number) => inHand(usual(ctc))!;
/** One rate, and the slice of income it falls on in a regime. */
const slice = (regime: Regime, rate: number) => {
  const s = slabsOf(regime, 0), i = s.findIndex(([, p]) => p === rate);
  if (i < 0) return 'No such slab';
  const from = s[i]![0]!, end = s[i + 1]?.[0];
  return end === undefined ? `Above ${short(from)}` : from ? `${short(from)} to ${short(end)}` : `Up to ${short(end)}`;
};
const rates = [...new Set([...slabsOf('new', 0), ...slabsOf('old', 0)].map(([, p]) => p!))].sort((a, b) => a - b);
const usualClaims = OLD.savings.value + OLD.homeInterest.value + OLD.health.value + OLD.npsMore.value, rentClaim = 180000;
/** Where the break-even stops rising: from the salary at which the new regime's last slab starts, both regimes tax each extra rupee at the same rate. */
const TOP_RATE = N.slabs.at(-1)![1]!, topFrom = N.slabs.at(-1)![0]!, top = topFrom + N.standardDeduction, before = { new: tax('new', top).slabTax, old: tax('old', top).slabTax };
const gap = before.old - before.new, limit = (gap / TOP_RATE) * 100;
if (slabsOf('old', 0).at(-1)![1] !== TOP_RATE || [top, 3000000, 5000000].some((s) => Math.abs(needed(s) - limit) > 100)) throw new Error('The break-even no longer settles where the three steps say');
if (!(needed(1300000) > needed(1500000) && tax('new', 1300000).rebateRelief > 0 && [15, 16, 18, 20, 22, 24].every((s) => needed(s * 1e5) < needed((s + 0.75) * 1e5)))) throw new Error('The break-even no longer falls after ₹13 lakh and rises from ₹15 lakh');
/** The surcharge moves it again: the salaries, to the ₹5,000, at which it first falls and is back; and the one from which it rises. */
const surFrom = N.surcharge[0]![0]! + N.standardDeduction; let surTo = surFrom + 5000; while (Math.abs(needed(surTo) - limit) > 100) surTo += 5000;
const hundred = (n: number) => rs(Math.round(n / 100) * 100).slice(1);
const at = 1500000, caseNew = tax('new', at).tax, caseOld = tax('old', at, usualClaims).tax, caseRent = tax('old', at, usualClaims + rentClaim).tax;
if (!(caseOld > caseNew && caseRent < caseNew)) throw new Error('The worked case no longer turns on the rent claim');

export const TAX_REGIMES: Guide = {
  slug: 'new-vs-old-tax-regime-fy-2026-27',
  name: 'New vs old tax regime',
  h1: 'New vs old tax regime, FY 2026-27',
  title: 'New vs Old Tax Regime FY 2026-27: Slabs and Break-Even',
  description: `FY 2026-27: zero tax up to a ${short(free)} salary in the new regime, and why the old regime needs ${short(limit)} in extra deductions above ${short(top)}.`,
  lede: `Slabs, the ${short(N.rebate.incomeUpTo)} rebate, and the deductions at which the old regime costs less.`,
  summary: `In the new tax regime, a salary of up to ${short(free)} pays zero income tax in FY 2026-27: the ${rs(N.standardDeduction)} standard deduction brings it down to ${short(N.rebate.incomeUpTo)}, and a rebate cancels the tax on that. On a higher salary, the old regime costs less only with large extra deductions, such as 80C, HRA and home loan interest: usually more than ${short(limit)} of them once salary crosses ${short(top)}.`,
  sections: [
    { id: 'slabs', jump: 'Slabs', h2: 'Tax slabs in both regimes', blocks: [
      `The Income-tax Act, 2025 replaced the 1961 Act on 1 April 2026. It calls FY 2026-27 the “tax year ${TAX_YEAR}”. The new regime moved from section 115BAC to section 202, and it is the default.`,
      { table: { caption: 'Income taxed at each rate, FY 2026-27', head: ['Rate', 'New regime', 'Old regime, below 60'], rows: rates.map((r) => [r ? pct(r) : 'Nil', slice('new', r), slice('old', r)]),
        note: `Taxable income, after deductions. Both regimes add ${pct(CESS_PCT)} cess, and a surcharge above ${short(N.surcharge[0]![0]!)} of income.` } },
      `Age matters only in the old regime. Its first slab is tax-free up to ${short(slabsOf('old', 1)[1]![0]!)} from age 60 and ${short(slabsOf('old', 2)[1]![0]!)} from age 80. The new regime has one set for everyone.`,
    ] },
    { id: 'rebate', jump: 'Rebate', h2: `The ${short(N.rebate.incomeUpTo)} rebate and marginal relief`, blocks: [
      `Income up to ${short(N.rebate.incomeUpTo)} is not exempt. It is taxed on the slabs, and a rebate of up to ${rs(N.rebate.max)} then cancels the tax under section 156, earlier section 87A. The standard deduction of ${rs(N.standardDeduction)} takes the tax-free salary to ${short(free)}. The rebate is for resident individuals. It does not cover tax at special rates, such as that on ${to('capital-gains-tax-calculator', 'capital gains from shares')}.`,
      `Without relief, one rupee over the limit would bring a bill of more than ${rs(N.rebate.max)}. Marginal relief prevents this: tax before cess cannot exceed the income above ${short(N.rebate.incomeUpTo)}. The Act reduces the tax by:`,
      { quote: RULES.tax.marginal },
      { table: { caption: 'New-regime tax just above the rebate limit', head: ['Salary', 'Taxable income (₹)', 'Slab tax (₹)', 'Tax payable (₹)'],
        rows: [free, 1300000, 1345000, 1350000, 1500000].map((s) => { const t = tax('new', s); return [short(s), rs(t.taxable).slice(1), rs(t.slabTax).slice(1), t.tax ? rs(t.tax).slice(1) : '0']; }), note: `Tax payable includes ${pct(CESS_PCT)} cess. Relief ends at a salary of about ${short(reliefEnds)}.` } },
      `The old regime has a smaller rebate: up to ${rs(O.rebate.max)}, for taxable income up to ${short(O.rebate.incomeUpTo)}, with no marginal relief.`,
    ] },
    { id: 'flat-zone', jump: 'CTC flat zone', h2: 'Where a higher CTC pays less in hand', blocks: [
      `Marginal relief takes nearly every extra rupee just above the limit. Provident fund and gratuity also rise with pay. So between a CTC of about ${short(flat.from)} and ${short(flat.to)}, a raise can lower the amount credited each month.`,
      { table: { caption: 'In-hand pay around the rebate limit, new regime', head: ['CTC', 'Annual income tax (₹)', 'Monthly in-hand (₹)'], rows: [flat.from, 1400000, 1440000, flat.to, 1500000].map((c) => { const p = pay(c); return [rs(c), p.tax.tax ? rs(p.tax.tax).slice(1) : '0', rs(p.inHandMonth).slice(1)]; }),
        note: `Assumes basic pay at ${SALARY.assumptions.basicPctOfCtc.value}% of CTC, provident fund on full basic pay, gratuity within the CTC and professional tax of ${rs(SALARY.assumptions.profTaxMonth.value)} per month.` } },
      `If an offer falls in this range, check it in the ${open('salary-calculator', { ctc: 1440000 }, 'in-hand salary calculator')}.`,
    ] },
    { id: 'deductions', jump: 'Deductions', h2: 'Deductions each regime allows', blocks: [
      { table: { caption: 'Old-regime deductions and their sections', head: ['Deduction', 'Yearly limit', 'Section, 2025 Act', 'Section, 1961 Act'], rows: [
        ['PPF, EPF, NSC, life insurance, home loan principal', short(OLD.savings.value), OLD.savings.where.replace('section ', ''), OLD.savings.was],
        ['Your own NPS deposit', rs(OLD.npsMore.value), OLD.npsMore.where.replace('section ', ''), OLD.npsMore.was],
        ['Health insurance, own family', `${rs(OLD.health.value)}, or ${rs(OLD.health.senior)} for a senior citizen`, OLD.health.where.replace('section ', ''), OLD.health.was],
        ['Interest on a loan for your own home', short(OLD.homeInterest.value), OLD.homeInterest.where.replace('section ', ''), OLD.homeInterest.was],
        ['Education loan interest', `No limit, for ${OLD.studyYears.value} years`, OLD.studyYears.where.replace('section ', ''), OLD.studyYears.was],
        ['House rent allowance', 'Lowest of three amounts', 'Schedule III', '10(13A)'],
      ] } },
      `The new regime allows none of these. It keeps a higher standard deduction, ${rs(N.standardDeduction)} against ${rs(O.standardDeduction)}, and the deduction for your employer’s NPS contribution.`,
    ] },
    { id: 'break-even', jump: 'Break-even', h2: 'Deductions needed for the old regime', blocks: [
      `The old regime costs less only above a certain amount of extra deductions. “Extra” means on top of its ${rs(O.standardDeduction)} standard deduction.`,
      { table: { caption: 'Break-even deductions by salary, below age 60', head: ['Salary', 'New-regime tax (₹)', 'Old-regime tax, no deductions (₹)', 'Extra deductions needed (₹)'], rows: [1300000, 1500000, 1800000, 2000000, top, 3000000].map((s) => [short(s), rs(tax('new', s).tax).slice(1), rs(tax('old', s).tax).slice(1), hundred(needed(s))]),
        note: 'Deductions to the nearest ₹100, with no other income.' } },
      `At ₹13 lakh the amount is high because marginal relief still holds down the new regime’s tax. From ₹15 lakh it rises with salary, then stays at about ${short(limit)} from ${short(top)}. Three steps show why:`,
      { steps: [
        `<b>Both regimes now tax extra income at ${TOP_RATE}%.</b> The new regime’s ${TOP_RATE}% slab starts at ${short(topFrom)} of taxable income, which is a salary of ${short(top)} after the ${rs(N.standardDeduction)} standard deduction. The old regime’s starts at ${short(slabsOf('old', 0).at(-1)![0]!)}. So a raise adds the same tax in both, and the gap stops growing.`,
        `<b>The gap is ${rs(gap)}.</b> At ${short(top)}, tax before ${pct(CESS_PCT)} cess is ${rs(before.old)} in the old regime and ${rs(before.new)} in the new, because the new regime has lower slabs and a larger standard deduction.`,
        `<b>Deductions must close that gap.</b> Each ₹100 of extra deductions saves ₹${TOP_RATE} in the old regime. So you need ${rs(gap)} ÷ ${TOP_RATE}% = ${rs(limit)}, on top of the ${rs(O.standardDeduction)} standard deduction. Cess is ${pct(CESS_PCT)} in both, so it does not change the answer.`,
      ] },
      `The surcharge on high incomes shifts this amount. It is lower for salaries between ${short(surFrom)} and about ${short(surTo)}, and higher above ₹5 crore.`,
      `Take a ₹15 lakh salary with the full ${short(OLD.savings.value)} of savings, ${short(OLD.homeInterest.value)} of home loan interest, ${rs(OLD.health.value)} of health insurance and ${rs(OLD.npsMore.value)} in NPS: ${short(usualClaims)} in all. Old-regime tax is ${rs(caseOld)} against ${rs(caseNew)} in the new. Add an ${guide('hra-exemption-rules-fy-2026-27', 'HRA exemption')} of ${short(rentClaim)} and it falls to ${rs(caseRent)}.`,
      `Try your own figures in the ${open('income-tax-calculator', { salary: at, deductions: usualClaims }, 'income tax calculator')}.`,
    ] },
    { id: 'choosing', jump: 'Choosing', h2: 'How and when to choose', blocks: [
      { list: [
        '<b>Salary, no business income:</b> choose afresh each year, in your return, under section 202(4).',
        '<b>Business or professional income:</b> opt for the old regime by the return’s due date. The choice continues, and it can be withdrawn only once.',
        '<b>During the year:</b> tell your employer which regime to use for TDS. The final choice is still made in the return.',
        '<b>Late return:</b> the old regime must be chosen in a return filed by the due date. After it, the new regime applies.',
      ] },
    ] },
  ],
  faqs: [
    { q: `Is a salary of ${short(free)} tax-free in FY 2026-27?`, a: `Yes, in the new regime, for a resident with no other income. The ${rs(N.standardDeduction)} standard deduction brings taxable income to ${short(N.rebate.incomeUpTo)}, and the section 156 rebate cancels the ${rs(tax('new', free).slabTax)} of slab tax. In the old regime the same salary pays ${rs(tax('old', free).tax)} without deductions.` },
    { q: 'Which tax regime is better on a ₹15 lakh salary?', a: `The new regime, unless your old-regime deductions are above about ${short(needed(at))}, apart from the standard deduction. New-regime tax is ${rs(caseNew)}. Old-regime tax is ${rs(tax('old', at).tax)} with no deductions, so rent, home loan interest and savings together must close that gap.` },
    { q: 'Can I switch between the tax regimes every year?', a: 'Yes, if you have no income from a business or profession. You make the choice in each year’s return, filed by the due date. With business income, you can opt for the old regime and withdraw that choice only once.' },
    { q: 'Is the section 80C deduction available in the new regime?', a: `No. The ${short(OLD.savings.value)} deduction, now section 123, is allowed only in the old regime. You can still invest in PPF or NSC for the return, but the deposit does not reduce new-regime tax. The employer’s contribution to your NPS account remains deductible.` },
    { q: 'What is marginal relief in the new tax regime?', a: `It limits tax just above ${short(N.rebate.incomeUpTo)} of taxable income to the amount earned above that limit. On a ₹13 lakh salary, slab tax of ${rs(tax('new', 1300000).slabTax)} falls to ${rs(tax('new', 1300000).taxable - N.rebate.incomeUpTo)}, or ${rs(tax('new', 1300000).tax)} with cess.` },
  ],
  related: ['income-tax-calculator', 'salary-calculator', 'hra-calculator', 'capital-gains-tax-calculator'],
  sources: [source('act'), source('bill')],
  also: ['tax slabs', 'old or new regime', '87a rebate', 'section 156', 'section 202', '115bac', 'marginal relief', 'break-even deductions'],
  published: '2026-12-28', checked: '2026-12-28',
};
