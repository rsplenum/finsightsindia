/** House rent allowance in the old regime. Every figure is asked of engine/hra.ts and engine/income-tax.ts. */
import { HRA_CITIES, cityPct, hraExemption, rentThatFillsIt } from '../../engine/hra';
import DATA from '../../engine/data/hra.json';
import { breakEven, rules, taxFor } from '../../engine/income-tax';
import { pct, rs, short } from '../kit/format';
import { RULES, guide, list, open, source, to } from './kit';
import type { Guide } from './types';

const R = RULES.hra, OLD = RULES.tax.old, TENTH = `${DATA.rentAboveSalaryPct}%`;
const C = { salary: 600000, received: 300000 }, RENT = 20000;
const at = (monthly: number, namedCity: boolean) => hraExemption({ ...C, rent: monthly * 12, namedCity });
const x = at(RENT, true), full = rentThatFillsIt({ ...C, namedCity: true }) / 12;
if (x.limit !== 'rent') throw new Error('The worked case is no longer set by the rent');
const before = DATA.citiesBefore, added = DATA.citiesAdded;
if ([...before, ...added].sort().join() !== [...HRA_CITIES].sort().join()) throw new Error('The eight cities are not the four before and the four added');
const needed = (salary: number) => breakEven({ salary, other: 0, age: 0, deductions: 0 })!;
const gross = 1500000, others = OLD.savings.value + OLD.homeInterest.value + OLD.health.value;
const tax = (d: number) => taxFor('old', { salary: gross, other: 0, age: 0, deductions: d }).tax, newTax = taxFor('new', { salary: gross, other: 0, age: 0, deductions: 0 }).tax;
if (!(tax(others) > newTax && tax(others + x.exempt) < newTax)) throw new Error('HRA no longer decides the worked case');
const plain = (n: number) => (n ? rs(n).slice(1) : '0');

export const HRA_RULES: Guide = {
  slug: 'hra-exemption-rules-fy-2026-27',
  name: 'HRA exemption rules',
  h1: 'HRA exemption rules, FY 2026-27',
  title: 'HRA Exemption Rules FY 2026-27: 8 Cities and Rent to Parents',
  description: `How HRA exemption is calculated in FY 2026-27: the three limits, the ${HRA_CITIES.length} cities at ${cityPct(true)}%, rent paid to parents, landlord PAN and old-regime break-even.`,
  lede: `The three limits, the cities allowed ${cityPct(true)}%, and rent paid to parents.`,
  summary: `House rent allowance (HRA) is tax-free only in the old tax regime, and only up to the lowest of three amounts:

- The HRA you receive
- Your rent, less ${TENTH} of your salary
- ${cityPct(true)}% of your salary in eight named cities, or ${cityPct(false)}% elsewhere

Salary here means basic pay, plus dearness allowance if your job terms count it. Whatever HRA is left over is taxed as salary.

The list of cities grew on 1 April 2026. ${list(added)} now get the ${cityPct(true)}% limit too, so a tenant there whose rent and HRA are both high can claim more than before.`,
  sections: [
    { id: 'calculation', jump: 'Calculation', h2: 'The three limits, worked through', blocks: [
      `Salary here means basic pay, plus dearness allowance only if your terms of employment count it. Take yearly basic pay of ${short(C.salary)}, HRA of ${short(C.received)} and rent of ${rs(RENT)} per month in Pune.`,
      { table: { caption: 'Exempt HRA is the lowest of these', head: ['Limit', 'How it is worked', 'Amount (₹)'], rows: [
        ['HRA received', 'As in your payslips', plain(x.received)], [`Rent less ${TENTH} of salary`, `${rs(RENT * 12)} − ${rs(x.tenth)}`, plain(x.rentOver)], [`${x.cityPct}% of salary`, `${x.cityPct}% × ${rs(C.salary)}`, plain(x.cityLimit)]] } },
      `The lowest is ${rs(x.exempt)}, so that much is exempt and the other ${rs(x.taxable)} is taxed as salary. Rule 279 of the Income-tax Rules, 2026 sets these limits. If you changed home, job or rent during the year, work out each period separately and add the results.`,
    ] },
    { id: 'cities', jump: 'City list', h2: `Which cities get ${cityPct(true)}%`, blocks: [
      { table: { caption: 'Share of salary allowed, by city', head: ['City', 'Until 31 March 2026', 'From 1 April 2026'], rows: [[list(before), pct(cityPct(true)), pct(cityPct(true))], [list(added), pct(cityPct(false)), pct(cityPct(true))], ['Any other place', pct(cityPct(false)), pct(cityPct(false))]] } },
      `The list names cities, not urban regions. Gurugram, Noida, Thane and Navi Mumbai are not on it, so they fall under “any other place”. For your FY 2025-26 return, the earlier four-city list still applies.`,
      `Do you live in one city and work in another? The rule is not worded clearly. It speaks of an employee:`,
      { quote: R.employed },
      `but the table’s heading for that column is “${R.column.words}”. If your home and office fall in different groups, for example a home in Gurugram and an office in Delhi, ask your employer or a tax adviser which percentage to use. The ${cityPct(false)}% figure is the cautious choice.`,
    ] },
    { id: 'rent', jump: 'Rent and exemption', h2: 'How rent changes the exemption', blocks: [
      { table: { caption: `Yearly exemption on ${short(C.salary)} basic pay and ${short(C.received)} HRA`, head: ['Monthly rent', 'In the eight cities (₹)', 'Any other place (₹)'], rows: [10000, 15000, 20000, 25000, 30000].map((m) => [rs(m), plain(at(m, true).exempt), plain(at(m, false).exempt)]) } },
      `Up to ${rs(25000)} of rent, the city makes no difference, because rent less ${TENTH} of salary is the lowest amount. The higher percentage helps only when both rent and HRA are high. In the eight cities, the full HRA is exempt at a rent of ${rs(full)} per month. Check your own figures in the ${open('hra-calculator', { salary: C.salary, hra: C.received, rent: RENT * 12, city: 1 }, 'HRA calculator')}.`,
    ] },
    { id: 'parents', jump: 'Rent to parents', h2: 'Paying rent to your parents', blocks: [
      `You can claim HRA for rent paid to your parents if they own the home and you actually pay them. You cannot claim it for a home you own. Keep these in order:`,
      { list: [
        'A written rent agreement at a rent similar to others in the area.',
        'Payment by bank transfer each month, with receipts.',
        `The landlord’s name, address and PAN in Form ${DATA.declaration.form}, if the year’s rent is above ${rs(DATA.declaration.landlordPanWhereRentAbove)}. The form now also asks for your ${R.landlord.words.replace(', if any', '')}.`,
        'The rent in your parents’ own tax return. They can deduct 30% of it, after municipal taxes, before tax.',
        `TDS of ${DATA.tdsOnRent.ratePct}% if you pay more than ${rs(DATA.tdsOnRent.rentAMonthAbove)} per month in rent.`,
      ] },
      `The family saves tax when the parent’s tax rate is below yours. A parent with little other income may pay nothing on the rent.`,
    ] },
    { id: 'old-regime', jump: 'Old-regime test', h2: 'Is the old regime worth it for HRA?', blocks: [
      `HRA alone rarely makes the old regime cheaper. It has to work with your other deductions.`,
      { table: { caption: 'Old-regime deductions needed to beat the new regime', head: ['Gross salary', 'Total needed (₹)', `Still needed after ${short(x.exempt)} of HRA (₹)`], rows: [1350000, 1500000, 1800000, 2000000].map((s) => [short(s), plain(needed(s)), plain(needed(s) - x.exempt)]), note: `The total is in addition to the standard deduction of ${rs(rules('old').standardDeduction)}.` } },
      `On a gross salary of ${short(gross)}, ${short(OLD.savings.value)} of savings, ${short(OLD.homeInterest.value)} of home loan interest and ${rs(OLD.health.value)} of health insurance leave old-regime tax at ${rs(tax(others))}, above the new regime’s ${rs(newTax)}. Adding ${short(x.exempt)} of exempt HRA brings it to ${rs(tax(others + x.exempt))}, and the old regime becomes cheaper. Our ${guide('new-vs-old-tax-regime-fy-2026-27', 'guide to the two regimes')} explains the comparison, and the ${to('income-tax-calculator', 'income tax calculator')} works it out for your pay.`,
      `If your salary has no HRA, section 134 (earlier section 80GG) allows a smaller old-regime deduction for rent, of up to ${rs(DATA.noAllowance.capAMonth)} per month.`,
    ] },
  ],
  faqs: [
    { q: 'Which cities are metro cities for HRA in FY 2026-27?', a: `Eight cities get the ${cityPct(true)}% limit: ${list(HRA_CITIES)}. Every other place gets ${cityPct(false)}%. The list is in rule 279 of the Income-tax Rules, 2026, in force from 1 April 2026.` },
    { q: 'Is HRA exempt in the new tax regime?', a: 'No. Section 202 of the Income-tax Act, 2025 withdraws the HRA exemption for anyone taxed under the new regime, so the full allowance is taxable. To claim it, choose the old regime in your return, or tell your employer early in the year so that TDS is lower.' },
    { q: 'Do I need my landlord’s PAN to claim HRA?', a: `Yes, if you pay more than ${rs(DATA.declaration.landlordPanWhereRentAbove)} of rent in the year. Give your employer the landlord’s name, address and PAN in Form ${DATA.declaration.form}, along with any relationship to you. Below that amount, keep the rent receipts and the agreement as proof.` },
    { q: 'Can I pay rent to my spouse and claim HRA?', a: 'It is risky. The rule requires rent actually paid for a home you do not own, and a couple usually shares the home and its costs, so the claim is hard to support. Take advice before you rely on one. Rent paid to a parent who owns the home is easier to prove.' },
    { q: 'Can I claim HRA without rent receipts?', a: 'Your employer will normally want proof before reducing TDS. If you missed the deadline, you can still claim the exemption in your return under the old regime. Keep the rent agreement, bank transfers and receipts, because the tax department can ask for them later.' },
  ],
  related: ['hra-calculator', 'salary-calculator', 'income-tax-calculator'],
  sources: [source('rules'), source('act')],
  also: ['hra rules', 'house rent allowance', 'metro cities hra', 'rent to parents', 'landlord pan', 'form 124', 'rule 279', 'section 134', '80gg', '10(13a)'],
  published: '2026-12-28', checked: '2026-12-28', modified: '2026-12-30',
};
