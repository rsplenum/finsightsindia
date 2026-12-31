import CG from '../../engine/data/capital-gains.json';
import TAXDATA from '../../engine/data/income-tax.json';
import SAVINGS from '../../engine/data/savings-tax.json';
import { LIMITS } from '../../engine/deductions';
import { fy } from '../../engine/capital-gains';
import { HRA_CITIES, cityPct, rentThatFillsIt } from '../../engine/hra';
import { breakEven, nilUpTo, taxFor } from '../../engine/income-tax';
import { PF_CEILING_MONTH, ctcFor, dip, inHand, usual } from '../../engine/salary';
import { pct, rs, short } from '../kit/format';
import type { Ctx, QA, Words } from './types';
import { bars, curve } from './visuals';

const N = TAXDATA.new, LINE = N.rebate.incomeUpTo, CAP = SAVINGS.deduction.max;
const plain = (salary: number, deductions = 0) => ({ salary, other: 0, age: 0 as const, deductions });
const newTax = (s: number) => taxFor('new', plain(s)), oldTax = (s: number, d = 0) => taxFor('old', plain(s, d));
const NIL = Math.floor(nilUpTo('new') / 1000) * 1000;
const pay = (ctc: number, regime: 'new' | 'old' = 'new', d = 0) => inHand(usual(ctc, regime, d))!;
const lpa = (ctc: number) => `${+(ctc / 1e5).toFixed(2)} LPA`;
const ADDED = HRA_CITIES.filter((c) => !['Mumbai', 'Kolkata', 'Delhi', 'Chennai'].includes(c));
const list = (a: string[]) => `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

export const TAX: Record<string, Words> = {
  'salary-calculator': {
    formula: ['Gross salary = CTC − employer PF − gratuity', 'Monthly in-hand salary = (Gross salary − your PF − professional tax − income tax) ÷ 12'],
    where: [['CTC', 'yearly cost to company'], ['PF', '12% of basic pay from you and your employer'], ['gratuity', 'monthly basic pay × 15 ÷ 26 for each year']],
    proof: (c) => { const s = pay(c.v.ctc!); return `(${rs(s.gross)} − ${rs(s.employeePf)} − ${rs(s.profTax)} − ${rs(s.taxOnFixed)}) ÷ 12 = ${rs(s.inHandMonth)} per month`; },
    rule: () => { const d = dip()!, pts: [number, number][] = []; for (let x = 1200000; x <= 1700000; x += 5000) pts.push([x, pay(x).inHandMonth]); const lo = 80000; return curve('Where a raise does not increase take-home pay', [{ label: 'Monthly in-hand salary, new regime', points: pts.map(([a, b]) => [a, b - lo]), lit: true }], [lpa(1200000), lpa(1700000)], rs(pay(1700000).inHandMonth), `Income tax starts at a CTC of about ${short(d.from)}. Between that and ${short(d.to)}, in-hand salary stays below ${rs(d.inHandAtFrom)}. The scale starts at ${rs(lo)}.`); },
    faqs: () => { const d = dip()!; const c12 = pay(1200000); return [
      { q: 'What is the in-hand salary for 10 LPA?', a: `${rs(pay(1000000).inHandMonth)} per month in the new regime for FY 2026-27. This assumes basic pay at half of CTC, PF on full basic, gratuity included in CTC and ₹200 of professional tax. No income tax is payable at this salary. See the full breakup on <a href="/10-lpa-in-hand-salary/">the 10 LPA page</a>.` },
      { q: 'Is employer PF part of CTC?', a: `Yes, at most companies. The employer's 12% of basic pay is counted in CTC but goes to your PF account, not your bank account. At 12 LPA it is ${rs(c12.employerPf)} per year. Your own contribution of ${rs(c12.employeePf)} is also deducted from your salary.` },
      { q: 'Which tax regime gives a higher in-hand salary at 15 LPA?', a: `The new regime, unless you claim large deductions. At 15 LPA it gives ${rs(pay(1500000).inHandMonth)} per month, against ${rs(pay(1500000, 'old', CAP).inHandMonth)} in the old regime with ${short(CAP)} of deductions. The old regime is better only if deductions other than the standard deduction exceed about ${short(breakEven(plain(pay(1500000).gross))!)}.` },
      { q: 'How much CTC gives ₹1 lakh per month in hand?', a: `About ${short(ctcFor(100000)!)} per year in the new regime, with a typical salary structure. For ₹50,000 per month you need about ${short(ctcFor(50000)!)}, and for ₹1.5 lakh about ${short(ctcFor(150000)!)}. If part of your CTC is a bonus, you need a higher CTC for the same monthly amount.` },
      { q: 'Does a lower basic pay increase take-home salary?', a: `Yes, because less goes into PF and gratuity, but your retirement savings also fall. At 12 LPA, if PF is calculated on ${rs(PF_CEILING_MONTH)} per month instead of full basic, in-hand salary rises from ${rs(c12.inHandMonth)} to ${rs(inHand({ ...usual(1200000), pf: 1 })!.inHandMonth)} per month.` },
      { q: `Why does in-hand salary not rise near ${short(d.from)}?`, a: `Because income tax starts there. In the new regime no tax is payable on taxable income up to ${short(LINE)}. Just above it, each extra ₹100 of salary adds ₹104 of tax including cess. In-hand salary crosses ${rs(d.inHandAtFrom)} per month again only at a CTC of about ${short(d.to)}.` },
    ]; },
  },
  'income-tax-calculator': {
    formula: ['Taxable income = Salary − standard deduction − deductions (old regime)', 'Income tax = (Σ income in each slab × slab rate − rebate) + 4% cess'],
    where: [['standard deduction', `${rs(N.standardDeduction)} in the new regime, ${rs(TAXDATA.old.standardDeduction)} in the old`], ['rebate', `full slab tax, if taxable income is up to ${short(LINE)} in the new regime`]],
    proof: (c) => { const t = newTax(c.v.salary!); return `${t.slabs.filter((l) => l.tax > 0).map((l) => `${rs(l.amount)} × ${l.ratePct}%`).join(' + ')} = ${rs(t.slabTax)}; with 4% cess, ${rs(t.tax)}`; },
    rule: () => { const pts: [number, number][] = [], full: [number, number][] = []; for (let s = 1200000; s <= 1450000; s += 5000) { const t = newTax(s); pts.push([s, t.tax]); full.push([s, t.slabTax * 1.04]); } return curve(`Marginal relief above ${short(NIL)}`, [{ label: 'Tax payable', points: pts, lit: true }, { label: 'Tax without relief', points: full }], ['₹12 lakh salary', '₹14.5 lakh'], rs(newTax(1450000).tax), `Up to a salary of ${short(NIL)}, the rebate covers the full tax. Just above it, marginal relief limits the tax to the income above ${short(LINE)}, plus cess.`); },
    faqs: () => [
      { q: 'How much salary is tax-free in FY 2026-27?', a: `Up to ${short(NIL)} in the new regime. The ${rs(N.standardDeduction)} standard deduction reduces it to ${short(LINE)}, and the rebate covers the tax up to that level. In the old regime, a person below 60 pays no tax up to ${short(Math.floor(nilUpTo('old') / 1000) * 1000)}, or more with deductions.` },
      { q: 'What is the income tax on a ₹20 lakh salary?', a: `${rs(newTax(2000000).tax)} per year in the new regime including cess, or ${rs(newTax(2000000).tax / 12)} per month. In the old regime it is ${rs(oldTax(2000000, CAP).tax)} with ${short(CAP)} of deductions. On ₹30 lakh, the new regime tax is ${rs(newTax(3000000).tax)}. These figures are for a person below 60 with only salary income.` },
      { q: 'What are the old regime deduction limits for FY 2026-27?', a: `${short(LIMITS.savings)} for 80C investments, ${short(LIMITS.nps)} more for your own NPS deposits, and ${short(LIMITS.homeInterest)} for interest on the loan for a home you live in. Health insurance has two limits of ${short(LIMITS.health)} each, one for your family and one for your parents. Each rises to ${short(LIMITS.healthSenior)} when a person insured is 60 or older. Exempt HRA is counted apart from all of these.` },
      { q: 'What is marginal relief under section 87A?', a: `It prevents a small raise from costing you more in tax than you earn. Just above ${short(LINE)} of taxable income, tax cannot exceed the income above that limit, plus cess. A salary ₹10,000 above ${short(NIL)} pays ${rs(newTax(NIL + 10000).tax)} instead of ${rs(newTax(NIL + 10000).slabTax * 1.04)}.` },
      { q: 'Is section 80C available in the new regime?', a: `No. The deduction of up to ${short(CAP)} per year for PF, life insurance and similar payments, now under section 123 of the Income-tax Act, 2025, is available only in the old regime. At a salary of ₹15 lakh, the old regime is cheaper only if your total deductions exceed ${rs(breakEven(plain(1500000))!)}.` },
      { q: 'Can I switch tax regimes every year?', a: `Yes, if you have salary and no business income. You can choose each year when filing your return, and the new regime applies by default. If you have business or professional income, switching is restricted. The choice you give your employer only decides how much TDS is deducted each month.` },
    ],
    law: [{ label: 'Income-tax Act, 2025', href: SAVINGS.deduction.url, date: SAVINGS.read }],
  },
  'hra-calculator': {
    formula: ['Exempt HRA = lowest of:', '(a) HRA received', '(b) Rent paid − 10% of salary', '(c) 50% of salary in 8 metro cities, 40% elsewhere'],
    where: [['salary', 'yearly basic pay, plus dearness allowance where the terms of employment provide for it'], ['rent', 'yearly rent for the home you live in']],
    proof: (c) => `Lowest of ${rs(c.v.hra!)}, ${rs(c.v.rent!)} − ${rs(c.v.salary! / 10)} = ${rs(c.v.rent! - c.v.salary! / 10)}, and ${cityPct(true)}% × ${rs(c.v.salary!)} = ${rs((c.v.salary! * cityPct(true)) / 100)}: ${c.main}`,
    rule: () => bars('8 cities at 50% from 1 April 2026', [
      { name: 'Mumbai, Kolkata, Delhi, Chennai', value: cityPct(true), shown: `${cityPct(true)}% of salary, as before` },
      { name: list(ADDED), value: cityPct(true), shown: `${cityPct(true)}%, up from ${cityPct(false)}%`, lit: true },
      { name: 'All other places', value: cityPct(false), shown: `${cityPct(false)}% of salary` },
    ], 'The city limit is one of three. It matters only when both rent and HRA are high.'),
    faqs: (c) => [
      { q: 'Is Bengaluru a metro city for HRA?', a: `Yes, from the tax year 2026-27. The Income-tax Rules, 2026, in force from 1 April 2026, add ${list(ADDED)} to Mumbai, Delhi, Kolkata and Chennai at 50% of salary. For your FY 2025-26 return, the 40% limit still applies in these four cities.` },
      { q: 'How much rent do I need to pay for full HRA exemption?', a: `With ${short(c.v.salary!)} of salary and ${short(c.v.hra!)} of HRA in a metro city, you need to pay ${rs(rentThatFillsIt({ salary: c.v.salary!, received: c.v.hra!, namedCity: true }) / 12)} per month. That is your HRA plus 10% of salary. A higher rent does not help, because the exemption cannot exceed the HRA you receive.` },
      { q: 'Can I claim HRA if I live with my parents?', a: `Yes, if your parents own the home and you actually pay them rent. Pay by bank transfer and keep a rent agreement and receipts. Your parents must report the rent as their income. You cannot claim HRA for a home that you own.` },
      { q: 'Can I claim both HRA and home loan interest?', a: `Yes, in the old regime, if you pay rent for the home you live in and the loan is for another property, such as a house in a different city. Each claim has its own conditions. The HRA exemption is not available in the new regime.` },
      { q: 'What if my rent is less than 10% of my salary?', a: `You get no HRA exemption, because the second limit is rent less 10% of salary. On ${short(c.v.salary!)} of salary, this applies if your rent is ${rs(c.v.salary! / 120)} per month or less, whatever your HRA is. Your full HRA is then taxable as salary.` },
    ],
    law: [{ label: 'Income-tax Act, 2025', href: SAVINGS.deduction.url, date: SAVINGS.read }],
  },
  'capital-gains-tax-calculator': {
    formula: ['Capital gain = Sale value − purchase cost − selling expenses', 'Tax = (Capital gain − exemption) × rate + 4% cess'],
    where: [['exemption', `${rs(CG.listedEquity.longExemptAYear)} per year, for long-term gains on listed shares and equity funds`], ['rate', `${pct(CG.listedEquity.longPct)} long term; ${pct(CG.listedEquity.shortPct)} short term on listed equity; the slab rate on other short-term gains`]],
    proof: (c) => { const g = c.v.sale! - c.v.cost!, e = CG.listedEquity.longExemptAYear; return `(${rs(g)} − ${rs(e)}) × ${pct(CG.listedEquity.longPct)} = ${rs(((g - e) * CG.listedEquity.longPct) / 100)}; with 4% cess, ${c.main}`; },
    rule: (c) => { const e = CG.listedEquity.longExemptAYear; return bars('Tax on long-term equity gains', [100000, 200000, 400000, 600000].map((g) => { const x = c.at({ sale: c.v.cost! + g }); return { name: `${short(g)} gain`, value: g, shown: x.main === '₹0' ? 'No tax' : `${x.main} tax`, lit: g === c.v.sale! - c.v.cost! }; }), `Only the gain above ${rs(e)} is taxed, at ${pct(CG.listedEquity.longPct)} plus cess. The exemption covers all such sales in the year together.`, { value: e, shown: `Exempt up to ${rs(e)} per year` }); },
    faqs: (c) => { const prop = (bought: number, cost: number, sale: number) => c.at({ asset: 2, bought, cost, sale }); return [
      { q: 'How much long-term capital gain on shares is tax-free?', a: `${rs(CG.listedEquity.longExemptAYear)} per year, across all your sales of listed shares and equity funds held for more than 12 months. On a gain of ₹2 lakh, ₹75,000 is taxable and the tax is ${c.at({ sale: c.v.cost! + 200000 }).main}. You cannot carry forward any unused exemption.` },
      { q: 'What is the tax on shares sold within one year?', a: `${pct(CG.listedEquity.shortPct)} of the full gain plus 4% cess, with no exemption. On a gain of ${rs(c.v.sale! - c.v.cost!)}, the tax is ${c.at({ held: 8 }).main}, compared with ${c.main} if you hold the shares for more than 12 months. Check the exact purchase date before you sell.` },
      { q: 'Is indexation still available on property?', a: `Only if you are a resident individual or HUF and bought the property before 23 July 2024. You then pay the lower of the two options. A home bought in ${fy(2010)} for ₹50 lakh and sold for ₹1.2 crore attracts ${prop(2010, 5000000, 12000000).main}. For later purchases the rate is ${pct(CG.other.longPct)} without indexation.` },
      { q: 'How are debt mutual fund gains taxed?', a: `At your slab rate for any holding period, if you bought the units on or after 1 April 2023. In the 30% slab, tax on a ₹4 lakh gain is ${c.at({ asset: 4, debt: 1, slab: 30 }).main}. Units bought earlier and held for more than 24 months are taxed at ${pct(CG.other.longPct)}.` },
      { q: 'Can I set off a loss on shares against other gains?', a: `Yes. You can set off a short-term loss against any capital gain, and a long-term loss only against long-term gains. The balance can be carried forward for ${CG.lossCarriedForYears} years if you file your return on time. This calculator covers one sale at a time.` },
    ]; },
  },
};

/** A worked page answers for one salary, so its questions are about that salary and no other. */
export function variantFaqs(c: Ctx): QA[] {
  if (c.spec.under === 'salary-calculator') {
    const ctc = c.v.ctc!, n = lpa(ctc), s = pay(ctc), o = pay(ctc, 'old'), o80 = pay(ctc, 'old', CAP), t = s.tax;
    const emi = Math.floor((s.inHandMonth * 0.5) / 100) * 100;
    // The cap just above the rebate limit, rupee by rupee: the two salaries on either side of its end. Their summaries say only what it does.
    const a = pay(1400000).tax, b = pay(1500000).tax, over = (t: typeof a) => rs(t.taxable - LINE), cap: QA[] = ctc === 1400000 ? [
      { q: 'Why is income tax so low at 14 LPA?', a: `Because the law caps it (marginal relief). Taxable income is ${rs(a.taxable)}, which is ${over(a)} above the ${short(LINE)} tax-free limit. The slabs would charge ${rs(a.slabTax)}, but the tax cannot be more than that extra ${over(a)}. With 4% cess, the year's tax is ${rs(a.tax)}, or ${rs(a.tax / 12)} per month.` },
    ] : ctc === 1500000 ? [
      { q: 'Why is income tax so much higher at 15 LPA than at 14 LPA?', a: `Because a cap on tax helps at 14 LPA but not at 15. Just above ${short(LINE)} of taxable income, base tax cannot be more than the part above ${short(LINE)}. At 14 LPA that part is ${over(a)}, so base tax stops there: ${rs(a.tax)} for the year with 4% cess. At 15 LPA it is ${over(b)}, more than the slab tax of ${rs(b.slabTax)}. So you pay the slab tax, ${rs(b.tax)} for the year with cess.` },
    ] : [];
    return [
      ...cap,
      { q: `Is ${n} the same as ${rs(ctc / 12)} per month?`, a: `No. ${rs(ctc / 12)} is one-twelfth of CTC, while ${rs(s.inHandMonth)} reaches your bank account in the new regime. The difference of ${rs(ctc / 12 - s.inHandMonth)} per month is PF from you and your employer, gratuity, professional tax and any income tax.` },
      { q: `Which tax regime is better at ${n}?`, a: t.tax === 0 && o.tax.tax === 0 ? `Both give the same result. No income tax is payable in either regime at this salary, so your in-hand salary is ${rs(s.inHandMonth)} per month in both. The new regime applies by default if you do not choose one.` : `${t.tax === 0 ? 'The new regime.' : 'The new regime, for most people.'} It gives ${rs(s.inHandMonth)} per month, against ${rs(o.inHandMonth)} in the old regime without deductions and ${rs(o80.inHandMonth)} with ${short(CAP)} of deductions.${t.tax === 0 ? ' No income tax is payable in the new regime at this salary, so the old regime cannot be cheaper.' : ' The old regime helps only if you have large deductions, such as HRA and home loan interest together.'}` },
      { q: `How much PF is deposited in a year at ${n}?`, a: `${rs(s.employeePf + s.employerPf)}, half from you and half from your employer, if PF is calculated on the full basic pay of ${rs(s.basic / 12)} per month. Part of the employer's share goes to the pension scheme. Use the <a href="/epf-calculator/">EPF calculator</a> to estimate your balance at retirement.` },
      { q: `How much home loan can I get at ${n}?`, a: `About ${c.of('home-loan-eligibility-calculator', { salary: s.inHandMonth, value: 200000000, down: 100000000 }).main}, if EMIs can take up to 50% of your in-hand salary (about ${rs(emi)} per month) and you have no other EMIs. Each lender sets its own limit. The <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a> also considers price and down payment.` },
    ];
  }
  const S = c.v.salary!, t = newTax(S), o = oldTax(S), o80 = oldTax(S, CAP), b = t.tax ? breakEven(plain(S)) : undefined, name = short(S);
  return [
    ...(t.rebateRelief > 0 ? [{ q: `How much tax does marginal relief save on ${name}?`, a: `${rs(t.slabTax * 1.04 - t.tax)}. The slabs would charge ${rs(t.slabTax)} on taxable income of ${rs(t.taxable)}. Marginal relief limits the tax to the ${rs(t.taxable - LINE)} by which that income is above ${short(LINE)}. With 4% cess, you pay ${rs(t.tax)} instead of ${rs(t.slabTax * 1.04)}.` }] : []),
    { q: `How much TDS is deducted each month on ${name}?`, a: t.tax ? `About ${rs(t.tax / 12)} per month in the new regime, which is the yearly tax of ${rs(t.tax)} spread over 12 months. In the old regime without deductions it is ${rs(o.tax / 12)}. The amount can change during the year after a raise or bonus, as your employer recalculates it.` : `None in the new regime, because no income tax is payable for the year. In the old regime without deductions, the yearly tax is ${rs(o.tax)}${o.tax ? `, or about ${rs(o.tax / 12)} per month` : ''}. Tell your employer which regime you have chosen at the start of the year.` },
    { q: `Is the old regime better on ${name}?`, a: t.tax === 0 ? `No. The new regime charges no tax at this salary, so the old regime cannot be cheaper. The old regime tax is ${rs(o.tax)} without deductions and ${o80.tax > 0 ? rs(o80.tax) : 'nil'} with ${short(CAP)} of deductions. It becomes useful only at higher salaries with large deductions.` : `Only if you have large deductions.${b !== undefined ? ` Apart from the standard deduction, your 80C, health insurance, HRA and home loan interest together must exceed ${rs(b)}.` : ''} With ${short(CAP)} of deductions, the old regime tax is ${rs(o80.tax)} against ${rs(t.tax)} in the new regime.` },
    { q: `Is a salary of ${name} taxable?`, a: t.tax ? `Yes. In the new regime, a salary of up to ${short(NIL)} is tax-free and ${name} is above that. After the ${rs(t.standard)} standard deduction, taxable income is ${rs(t.taxable)} and the tax including cess is ${rs(t.tax)}, which is ${pct((t.tax / S) * 100, 1)} of the salary.` : `No tax is payable on it in the new regime. After the ${rs(t.standard)} standard deduction, taxable income is ${rs(t.taxable)}, and there is no tax up to ${short(LINE)}. You may still need to file an income tax return.` },
    { q: `What if ${name} is my CTC and not my salary?`, a: `Your tax will be lower. CTC includes employer PF and usually gratuity, which are not part of taxable salary. With a typical salary structure, a CTC of ${name} gives a gross salary of ${rs(pay(S).gross)}. Use the <a href="/salary-calculator/">CTC to in-hand calculator</a> for the full breakup.` },
  ];
}
