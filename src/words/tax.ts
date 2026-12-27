import CG from '../../engine/data/capital-gains.json';
import TAXDATA from '../../engine/data/income-tax.json';
import SAVINGS from '../../engine/data/savings-tax.json';
import { SALE_YEAR, fy, indexFor } from '../../engine/capital-gains';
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
const tax = (n: number) => (n ? rs(n) : 'no tax');
const pay = (ctc: number, regime: 'new' | 'old' = 'new', d = 0) => inHand(usual(ctc, regime, d))!;
const lpa = (ctc: number) => `${+(ctc / 1e5).toFixed(2)} LPA`;
const ADDED = HRA_CITIES.filter((c) => !['Mumbai', 'Kolkata', 'Delhi', 'Chennai'].includes(c));
const list = (a: string[]) => `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

export const TAX: Record<string, Words> = {
  'salary-calculator': {
    formula: ['Salary before tax = CTC − employer\'s PF − gratuity', 'In hand = (salary before tax − own PF − professional tax − income tax) ÷ 12'],
    where: [['CTC', 'all the employer spends in the year'], ['PF', '12% of basic pay from each side'], ['gratuity', '15 ÷ 26 of a month\'s basic pay for each year']],
    proof: (c) => { const s = pay(c.v.ctc!); return `(${rs(s.gross)} − ${rs(s.employeePf)} − ${rs(s.profTax)} − ${rs(s.taxOnFixed)}) ÷ 12 = ${rs(s.inHandMonth)} a month`; },
    rule: () => { const d = dip()!, pts: [number, number][] = []; for (let x = 1200000; x <= 1700000; x += 5000) pts.push([x, pay(x).inHandMonth]); const lo = 80000; return curve('Where a raise stops raising take-home pay', [{ label: 'In hand a month, new regime', points: pts.map(([a, b]) => [a, b - lo]), lit: true }], [lpa(1200000), lpa(1700000)], rs(pay(1700000).inHandMonth), `Tax begins at a CTC of about ${short(d.from)}. From there to ${short(d.to)}, in-hand pay stays under ${rs(d.inHandAtFrom)}. The scale starts at ${rs(lo)}.`); },
    faqs: () => { const d = dip()!; const c12 = pay(1200000); return [
      { q: 'What is the in-hand salary for 10 LPA?', a: `${rs(pay(1000000).inHandMonth)} a month in the new regime for FY 2026-27, with basic pay at half the CTC, provident fund on the full basic, gratuity inside the CTC and ₹200 of professional tax. No income tax is due at this salary. <a href="/10-lpa-in-hand-salary/">The 10 LPA page</a> has every line.` },
      { q: 'Is the employer\'s PF part of CTC?', a: `Yes, at most companies. The employer's 12% of basic is counted in the CTC and paid into the provident fund, not into the bank account. At 12 LPA that is ${rs(c12.employerPf)} a year, and the employee's own ${rs(c12.employeePf)} comes out of the monthly pay as well.` },
      { q: 'Which tax regime gives more in hand at 15 LPA?', a: `The new regime, unless old-regime deductions are large. At 15 LPA it pays ${rs(pay(1500000).inHandMonth)} a month; the old regime with ${short(CAP)} of deductions pays ${rs(pay(1500000, 'old', CAP).inHandMonth)}. The old one wins only once deductions beyond the standard one pass about ${short(breakEven(plain(pay(1500000).gross))!)}.` },
      { q: 'How much CTC gives ₹1 lakh a month in hand?', a: `About ${short(ctcFor(100000)!)} a year in the new regime, at the usual split of pay. For ₹50,000 a month it is about ${short(ctcFor(50000)!)}, and for ₹1.5 lakh about ${short(ctcFor(150000)!)}. An offer with a large bonus needs a higher CTC, since a bonus is not in the monthly credit.` },
      { q: 'Can lower basic pay raise the take-home salary?', a: `Yes, by moving less into provident fund and gratuity, so it is a choice between money now and money later. At 12 LPA, if the employer pays provident fund on ${rs(PF_CEILING_MONTH)} a month instead of the full basic, in-hand pay goes from ${rs(c12.inHandMonth)} to ${rs(inHand({ ...usual(1200000), pf: 1 })!.inHandMonth)} a month.` },
      { q: `Why does in-hand pay stay flat near ${short(d.from)}?`, a: `Because income tax starts there. Under ${short(LINE)} of taxable income none is due in the new regime; just above it, each extra ₹100 of salary brings ₹104 of tax with cess. In-hand pay passes ${rs(d.inHandAtFrom)} a month again only at a CTC of about ${short(d.to)}.` },
    ]; },
  },
  'income-tax-calculator': {
    formula: ['Taxable income = salary − standard deduction − deductions (old regime)', 'Tax = (Σ part of income in each slab × its rate − rebate) + 4% cess'],
    where: [['standard deduction', `${rs(N.standardDeduction)} in the new regime, ${rs(TAXDATA.old.standardDeduction)} in the old`], ['rebate', `the whole slab tax, while taxable income is within ${short(LINE)} in the new regime`]],
    proof: (c) => { const t = newTax(c.v.salary!); return `${t.slabs.filter((l) => l.tax > 0).map((l) => `${rs(l.amount)} × ${l.ratePct}%`).join(' + ')} = ${rs(t.slabTax)}; with 4% cess, ${rs(t.tax)}`; },
    rule: () => { const pts: [number, number][] = [], full: [number, number][] = []; for (let s = 1200000; s <= 1450000; s += 5000) { const t = newTax(s); pts.push([s, t.tax]); full.push([s, t.slabTax * 1.04]); } return curve(`The step at ${short(NIL)}, and what softens it`, [{ label: 'Tax due', points: pts, lit: true }, { label: 'Slab tax alone', points: full }], ['₹12 lakh salary', '₹14.5 lakh'], rs(newTax(1450000).tax), `At ${short(NIL)} of salary the rebate cancels the tax. Just above it, marginal relief holds the tax to the income over ${short(LINE)}, until the slab tax is the smaller of the two.`); },
    faqs: () => [
      { q: 'How much salary is tax-free in FY 2026-27?', a: `Up to ${short(NIL)} in the new regime: the ${rs(N.standardDeduction)} standard deduction brings it to ${short(LINE)}, and up to that figure a rebate cancels the tax. In the old regime a person below 60 pays nothing up to ${short(Math.floor(nilUpTo('old') / 1000) * 1000)}, and more with deductions.` },
      { q: 'What is the tax on ₹20 lakh in the new regime?', a: `${rs(newTax(2000000).tax)} for the year, cess included, or ${rs(newTax(2000000).tax / 12)} a month. The old regime takes ${rs(oldTax(2000000, CAP).tax)} with ${short(CAP)} of deductions. On ₹30 lakh the new regime takes ${rs(newTax(3000000).tax)}. Each is for salary income and an age below 60.` },
      { q: 'What is marginal relief under section 87A?', a: `It stops a small raise from costing more than it brings. Just above ${short(LINE)} of taxable income the tax cannot be more than the income over that line, plus cess. So a salary ₹10,000 past ${short(NIL)} owes ${rs(newTax(NIL + 10000).tax)}, not the ${rs(newTax(NIL + 10000).slabTax * 1.04)} the slabs alone would give.` },
      { q: 'Does section 80C work in the new regime?', a: `No. The deduction for provident fund, life insurance and similar payments, up to ${short(CAP)} a year and now in section 123 of the Income-tax Act, 2025, belongs to the old regime. Someone earning ₹15 lakh gains from choosing the old regime only when all deductions together pass ${rs(breakEven(plain(1500000))!)}.` },
      { q: 'Can I change between the regimes every year?', a: `A person with salary and no business income can choose afresh each year when filing the return; the new regime applies if nothing is chosen. Someone with business or professional income has far fewer chances to switch. Telling the employer of a choice only sets how much tax is deducted each month.` },
    ],
    law: [{ label: 'Income-tax Act, 2025', href: SAVINGS.deduction.url, date: SAVINGS.read }],
  },
  'hra-calculator': {
    formula: ['Exempt HRA = the lowest of:', '(a) HRA received', '(b) rent − 10% × salary', '(c) 50% × salary in the eight cities, 40% elsewhere'],
    where: [['salary', 'basic pay for the year, with dearness allowance where the terms of employment provide for it'], ['rent', 'paid in the year, for the home lived in']],
    proof: (c) => `lowest of ${rs(c.v.hra!)}, ${rs(c.v.rent!)} − ${rs(c.v.salary! / 10)} = ${rs(c.v.rent! - c.v.salary! / 10)}, and ${cityPct(true)}% × ${rs(c.v.salary!)} = ${rs((c.v.salary! * cityPct(true)) / 100)}: ${c.main}`,
    rule: () => bars('Eight cities at 50% from 1 April 2026', [
      { name: 'Mumbai, Kolkata, Delhi, Chennai', value: cityPct(true), shown: `${cityPct(true)}% of salary, as before` },
      { name: list(ADDED), value: cityPct(true), shown: `${cityPct(true)}%, up from ${cityPct(false)}%`, lit: true },
      { name: 'Every other place', value: cityPct(false), shown: `${cityPct(false)}% of salary` },
    ], 'This is the third of the three limits. It changes the answer only where the rent and the allowance are both high.'),
    faqs: (c) => [
      { q: 'Is Bengaluru a metro city for HRA now?', a: `Yes, from the tax year 2026-27. The Income-tax Rules, 2026, in force from 1 April 2026, put ${list(ADDED)} beside Mumbai, Delhi, Kolkata and Chennai at 50% of salary. For the return of FY 2025-26 these four cities still count at 40%.` },
      { q: 'How much rent makes the whole HRA exempt?', a: `On ${short(c.v.salary!)} of salary and ${short(c.v.hra!)} of allowance in one of the eight cities, ${rs(rentThatFillsIt({ salary: c.v.salary!, received: c.v.hra!, namedCity: true }) / 12)} of rent a month: the allowance plus one-tenth of salary. Rent above that adds nothing, because the allowance received is then the lowest of the three limits.` },
      { q: 'Can I claim HRA if I live with my parents?', a: `Yes, if rent is really paid to them for a home they own, and the payment can be shown. The rent is then their income, to be declared by them. The claim form asks for any relationship with the landlord. Rent paid on paper only does not count, and neither does a home the employee owns.` },
      { q: 'Can HRA and home loan interest be claimed together?', a: `Yes, in the old regime, when the facts fit: rent is paid for the home lived in, and the loan is on another one, such as a house in a different city. Each claim has conditions of its own. In the new regime the HRA exemption is not available at all.` },
      { q: 'What if the rent is less than 10% of salary?', a: `Then nothing is exempt. The second limit is the rent less one-tenth of salary, and it falls to zero. On ${short(c.v.salary!)} of salary that happens at a rent of ${rs(c.v.salary! / 120)} a month or less, however large the allowance is. The whole of the allowance is then taxed as salary.` },
    ],
    law: [{ label: 'Income-tax Act, 2025', href: SAVINGS.deduction.url, date: SAVINGS.read }],
  },
  'capital-gains-tax-calculator': {
    formula: ['Gain = sale value − cost of buying − cost of selling', 'Tax = (gain − exempt part) × rate + 4% cess'],
    where: [['exempt part', `${rs(CG.listedEquity.longExemptAYear)} a year, for long-term gains on listed shares and equity funds`], ['rate', `${pct(CG.listedEquity.longPct)} long term; ${pct(CG.listedEquity.shortPct)} short term on listed equity; the slab rate on other short-term gains`]],
    proof: (c) => { const g = c.v.sale! - c.v.cost!, e = CG.listedEquity.longExemptAYear; return `(${rs(g)} − ${rs(e)}) × ${pct(CG.listedEquity.longPct)} = ${rs(((g - e) * CG.listedEquity.longPct) / 100)}; with 4% cess, ${c.main}`; },
    rule: (c) => { const e = CG.listedEquity.longExemptAYear; return bars(`The first ${rs(e)} of long-term equity gain is free`, [100000, 200000, 400000, 600000].map((g) => { const x = c.at({ sale: c.v.cost! + g }); return { name: `${short(g)} gain`, value: g, shown: x.main === '₹0' ? 'No tax' : `${x.main} tax`, lit: g === c.v.sale! - c.v.cost! }; }), `Only the part past the line is taxed, at ${pct(CG.listedEquity.longPct)} plus cess. The line is one for the whole year, across all such sales.`, { value: e, shown: `Exempt up to ${rs(e)} a year` }); },
    faqs: (c) => { const prop = (bought: number, cost: number, sale: number) => c.at({ asset: 2, bought, cost, sale }); return [
      { q: 'How much long-term gain on shares is tax-free?', a: `${rs(CG.listedEquity.longExemptAYear)} in a tax year, counted across every sale of listed shares and equity funds held more than 12 months. A gain of ₹2 lakh leaves ₹75,000 taxable and ${c.at({ sale: c.v.cost! + 200000 }).main} of tax. An unused part of the limit is not carried into the next year.` },
      { q: 'What is the tax if shares are sold within a year?', a: `${pct(CG.listedEquity.shortPct)} of the whole gain plus 4% cess, with no exempt part. On this page's sale, a gain of ${rs(c.v.sale! - c.v.cost!)}, that is ${c.at({ held: 8 }).main} against ${c.main} after more than 12 months. The day count matters most just before the twelfth month ends.` },
      { q: 'Is indexation still allowed on property?', a: `Only for a resident individual or Hindu undivided family who bought before 23 July 2024, and only if it lowers the tax. A home bought in ${fy(2010)} for ₹50 lakh and sold for ₹1.2 crore pays ${prop(2010, 5000000, 12000000).main}, worked with the index of ${indexFor(SALE_YEAR)} over ${indexFor(2010)}. A later purchase pays a flat ${pct(CG.other.longPct)}.` },
      { q: 'How are debt fund gains taxed now?', a: `At the investor's slab rate, however long the units are held, if they were bought on or after 1 April 2023. A ₹4 lakh gain in the 30% slab bears ${c.at({ asset: 4, debt: 1, slab: 30 }).main}. Units bought earlier and held more than 24 months are taxed at ${pct(CG.other.longPct)} instead.` },
      { q: 'Can a loss on one share cut the tax on another?', a: `Yes. A short-term loss can be set against any capital gain of the year, and a long-term loss against long-term gains only. What is left over is carried forward for ${CG.lossCarriedForYears} years, if the return is filed on time. This page works one sale, so enter the gain left after losses.` },
    ]; },
  },
};

/** A worked page answers for one salary, so its questions are about that salary and no other. */
export function variantFaqs(c: Ctx): QA[] {
  if (c.spec.under === 'salary-calculator') {
    const ctc = c.v.ctc!, n = lpa(ctc), s = pay(ctc), o = pay(ctc, 'old'), o80 = pay(ctc, 'old', CAP), t = s.tax;
    const emi = Math.floor((s.inHandMonth * 0.5) / 100) * 100;
    return [
      { q: `Is ${n} the same as ${rs(ctc / 12)} a month?`, a: `No. ${rs(ctc / 12)} is a twelfth of the CTC, and ${rs(s.inHandMonth)} is what reaches the bank account in the new regime. The gap of ${rs(ctc / 12 - s.inHandMonth)} a month is provident fund from both sides, gratuity, professional tax and any income tax.` },
      { q: `Which regime is better at ${n}?`, a: t.tax === 0 && o.tax.tax === 0 ? `Neither: no income tax is due in either regime at this salary, so in-hand pay is ${rs(s.inHandMonth)} a month in both. The new regime applies if nothing is chosen. The choice begins to matter only when pay rises enough for tax to be due.` : `The new regime, for most people. It pays ${rs(s.inHandMonth)} a month against ${rs(o.inHandMonth)} in the old regime with no deductions, and ${rs(o80.inHandMonth)} with ${short(CAP)} of them.${t.tax === 0 ? ' The new regime takes no income tax at this salary, so deductions cannot beat it.' : ' Only large deductions, such as rent and home loan interest together, change that.'}` },
      { q: `How much PF builds up in a year at ${n}?`, a: `${rs(s.employeePf + s.employerPf)}, half from the salary and half from the employer, when provident fund is paid on the full basic pay of ${rs(s.basic / 12)} a month. A part of the employer's half goes to the pension scheme. The <a href="/epf-calculator/">EPF calculator</a> shows what it grows to by retirement.` },
      { q: `How much home loan can ${n} support?`, a: `${c.of('home-loan-eligibility-calculator', { salary: s.inHandMonth, value: 200000000, down: 100000000 }).main}, if EMIs may take half of the ${rs(s.inHandMonth)} in hand, which is about ${rs(emi)} a month, and no other EMI is running. A lender sets its own share. The <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a> takes the price and down payment too.` },
    ];
  }
  const S = c.v.salary!, t = newTax(S), o = oldTax(S), o80 = oldTax(S, CAP), b = t.tax ? breakEven(plain(S)) : undefined, name = short(S);
  return [
    { q: `How much tax is deducted each month on ${name}?`, a: t.tax ? `About ${rs(t.tax / 12)} a month in the new regime: the year's ${rs(t.tax)} spread over twelve salaries. In the old regime with no deductions it is ${rs(o.tax / 12)}. An employer works it on the year's expected pay, so the amount can change after a raise or a bonus.` : `None in the new regime: no income tax is due for the year, so the employer has nothing to deduct. In the old regime with no deductions the year's tax is ${tax(o.tax)}${o.tax ? `, about ${rs(o.tax / 12)} a month` : ''}. Tell the employer which regime is chosen at the start of the year.` },
    { q: `Is the old regime better on ${name}?`, a: t.tax === 0 ? `No. The new regime takes nothing at this salary, and the old one cannot take less than that. It would take ${tax(o.tax)} with no deductions and ${tax(o80.tax)} with ${short(CAP)} of them. The old regime begins to compete only at higher salaries and with large deductions.` : `Only with large deductions.${b !== undefined ? ` Beyond the standard deduction they would have to pass ${rs(b)}, from savings, health insurance, exempt rent and home loan interest together.` : ''} With ${short(CAP)} of deductions the old regime takes ${rs(o80.tax)} against ${rs(t.tax)} in the new one.` },
    { q: `Is ${name} a taxable salary?`, a: t.tax ? `Yes. In the new regime tax is nil only up to ${short(NIL)} of salary, and ${name} is past that. After the ${rs(t.standard)} standard deduction ${rs(t.taxable)} is taxable, and the tax with cess is ${rs(t.tax)}, which is ${pct((t.tax / S) * 100, 1)} of the salary.` : `The salary is taxable income, but no tax is due on it in the new regime. After the ${rs(t.standard)} standard deduction ${rs(t.taxable)} is left, and up to ${short(LINE)} the rebate cancels the whole tax. A return may still have to be filed.` },
    { q: `What if ${name} is the CTC and not the salary?`, a: `Then the tax is worked on less. A CTC includes the employer's provident fund share and often gratuity, which are not salary for the month. For a CTC of ${name} at the usual split the taxed salary is ${rs(pay(S).gross)}. The <a href="/salary-calculator/">CTC to in-hand calculator</a> starts from that figure.` },
  ];
}
