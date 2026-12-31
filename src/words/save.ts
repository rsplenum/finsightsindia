import { ends } from '../data/next-steps';
import { compoundInterest } from '../../engine/everyday';
import { EPF_DATA, epfMonth } from '../../engine/schemes/epf';
import { KVP } from '../../engine/schemes/kvp';
import { MIS } from '../../engine/schemes/monthly-income';
import { NSC } from '../../engine/schemes/nsc';
import { NPS_DATA } from '../../engine/schemes/nps';
import { PPF } from '../../engine/schemes/ppf';
import { QUARTER } from '../../engine/schemes/quarter';
import { SCSS } from '../../engine/schemes/scss';
import { SSA } from '../../engine/schemes/sukanya';
import { TD } from '../../engine/schemes/time-deposit';
import { GRATUITY_DATA } from '../../engine/schemes/gratuity';
import { sipFactor } from '../../engine/everyday';
import TAX from '../../engine/data/savings-tax.json';
import { an, pct, rs, short, yrs } from '../kit/format';
import type { Words } from './types';
import { bars, stacks, timeline } from './visuals';

const ACT = { label: 'Income-tax Act, 2025', href: TAX.deduction.url, date: TAX.read };
const NSC_TAX = { label: 'Income Tax Department: section 80C and NSC interest', href: TAX.nscInterest.url, date: TAX.read };
const NO_TDS = { label: 'Income Tax Department: interest on which no TDS is deducted', href: TAX.noTds.url, date: TAX.read };
const TDS_LAW = { label: 'Income-tax Act, 2025, section 393: TDS on interest', href: TAX.scssTds.url, date: TAX.read };
const DEPT = { label: 'Income Tax Department, Salaried Individuals for AY 2026-27', href: TAX.nscListed.url, date: TAX.read };
const CAP = short(TAX.deduction.max);
const n = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const kvpMark = KVP.termMonths;

export const SAVE: Record<string, Words> = {
  'nsc-calculator': {
    formula: ['Maturity = P × (1 + r)<sup>5</sup>'], where: [['P', 'amount invested'], ['r', 'interest rate at purchase'], ['5', 'years, compounded annually']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(3)}^5 = ${rs(ends(c.r))}`,
    rule: (c) => { const rows = c.r.years!.rows, all = rows.map((r) => r.parts[0]! + r.parts[1]!); const add = all.map((x, i) => x - (i ? all[i - 1]! : c.v.amount!)); return bars('Annual accrued interest', add.map((x, i) => ({ name: `Year ${i + 1}`, value: x, shown: rs(x), lit: i === 4 })), `The rate stays ${pct(c.v.rate!)}, but interest rises each year because of compounding. It is paid at maturity.`); },
    faqs: (c) => [
      { q: 'How much will ₹1 lakh in NSC become after 5 years?', a: `₹1 lakh becomes ${c.at({ amount: 100000 }).main} at ${pct(c.v.rate!)}, the rate for ${QUARTER}. That includes ${c.at({ amount: 100000 }).fig('Interest earned')} of interest. The interest compounds yearly and is paid at maturity. ₹50,000 becomes ${c.at({ amount: 50000 }).main} and ₹5 lakh becomes ${c.at({ amount: 500000 }).main}.` },
      { q: 'Does NSC give a tax deduction in the new regime?', a: `No. An NSC investment qualifies for the section 80C deduction (section 123 of the Income-tax Act, 2025) of up to ${CAP} per year only in the old regime. If you have chosen the new regime, compare NSC with other options on its ${pct(c.v.rate!)} rate alone.` },
      { q: 'Is NSC better than a 5-year post office FD?', a: `NSC suits you if you do not need income before maturity. ₹1 lakh in NSC pays ${c.at({ amount: 100000 }).main} at the end. The 5-year post office deposit at ${pct(TD.terms[3]!.ratePct)} pays ${c.of('post-office-fd-calculator', { amount: 100000 }).main} every year and returns your ₹1 lakh at maturity.` },
      { q: 'Is NSC interest taxable?', a: `Yes, at your slab rate, each year as it accrues, although you receive it at maturity. In the old regime, interest for years 1 to ${TAX.nscInterest.creditedYears} also counts towards the ${CAP} section 80C deduction, because it is treated as reinvested. The final year's interest does not. The Income Tax Department lists NSC among deposits with no TDS.` },
      { q: 'Does the NSC interest rate change after purchase?', a: `No. The rate at purchase applies until maturity. The Government reviews small savings rates every quarter, but a change affects only new certificates. The rate for ${QUARTER} is ${pct(NSC.ratePct)}. If you bought yours earlier, enter the rate that applied on that date.` },
    ],
    law: [DEPT, NSC_TAX, NO_TDS, ACT],
  },
  'kisan-vikas-patra-calculator': {
    formula: ['Maturity = P × 2', 'Months to double = 12 × ln 2 ÷ ln (1 + r)'], where: [['P', 'amount invested'], ['r', 'notified interest rate'], ['ln', 'natural logarithm']],
    proof: (c) => `12 × 0.693147 ÷ ${Math.log(1 + c.v.rate! / 100).toFixed(6)} = ${((12 * Math.LN2) / Math.log(1 + c.v.rate! / 100)).toFixed(2)}, so ${c.fig('Doubles in')}; ${rs(c.v.amount!)} × 2 = ${c.main}`,
    rule: (c) => { const y = c.r.years!.rows, w = (i: number) => y[i]!.parts.reduce((a, b) => a + b, 0); return timeline(`KVP doubles in ${kvpMark} months`, kvpMark, [{ at: 0, when: 'Purchase', says: rs(c.v.amount!) }, { at: 30, when: 'Month 30', says: 'Early closure allowed' }, { at: 60, when: 'Month 60', says: `Value ${rs(w(4))}` }, { at: kvpMark, when: `Month ${kvpMark}`, says: c.main, lit: true }], `At ${pct(KVP.ratePct)}, the rate for ${QUARTER}. The doubling period is fixed at purchase.`); },
    faqs: (c) => [
      { q: 'In how many months does KVP double?', a: `KVP doubles in ${kvpMark} months, or ${c.r.headline.label.replace('Maturity value after ', '')}, if bought in ${QUARTER} at ${pct(KVP.ratePct)}. ₹1 lakh becomes ₹2 lakh and ₹5 lakh becomes ₹10 lakh. An older certificate keeps the doubling period that applied when it was bought.` },
      { q: 'Is there a limit on KVP investment?', a: `There is no upper limit. The minimum is ${rs(KVP.min)}, in multiples of ${rs(KVP.multipleOf)}, and you can hold any number of certificates. ₹25 lakh becomes ₹50 lakh in the same ${kvpMark} months as ₹1,000 becomes ₹2,000.` },
      { q: 'Can I withdraw KVP before maturity?', a: `Yes, after 2 years and 6 months, at the value set by the scheme for each half-year. Before that, closure is allowed only on the holder's death, by a court order or on forfeiture of a pledge. The early closure value is lower than the yearly value shown here.` },
      { q: 'Is KVP interest taxable?', a: `Yes. KVP interest is taxable at your slab rate as income from other sources, and the investment gets no section 80C deduction. The Income Tax Department lists KVP among deposits with no TDS, so report the interest yourself and pay any tax due when you file your return.` },
      { q: 'Is KVP better than NSC?', a: `NSC pays a higher rate, has a shorter term and qualifies for section 80C in the old regime. ₹1 lakh in NSC becomes ${c.of('nsc-calculator', { amount: 100000 }).main} in 5 years at ${pct(NSC.ratePct)}. KVP pays ${pct(KVP.ratePct)} and doubles ₹1 lakh to ₹2 lakh in ${kvpMark} months.` },
    ],
    law: [ACT, NO_TDS],
  },
  'post-office-monthly-income-scheme-calculator': {
    formula: ['Monthly interest = P × r ÷ 12'], where: [['P', 'deposit, up to the limit'], ['r', 'yearly interest rate at opening']],
    proof: (c) => `${rs(c.v.amount!)} × ${pct(c.v.rate!)} ÷ 12 = ${c.main} per month, for ${MIS.termMonths} months`,
    rule: (c) => bars('POMIS deposit limits', [{ name: 'Single account', value: MIS.maxSingle, shown: `${short(MIS.maxSingle)}, ${c.at({ amount: MIS.maxSingle, joint: 1 }).main} per month`, lit: true }, { name: 'Joint account', value: MIS.maxJoint, shown: `${short(MIS.maxJoint)}, ${c.at({ amount: MIS.maxJoint, joint: 2 }).main} per month` }], `At ${pct(MIS.ratePct)}, the rate for ${QUARTER}. Your share of a joint account counts towards your ${short(MIS.maxSingle)} limit.`),
    faqs: (c) => [
      { q: 'How much does POMIS pay on ₹9 lakh?', a: `₹9 lakh pays ${c.at({ amount: 900000 }).main} per month for five years at ${pct(MIS.ratePct)}, the rate for ${QUARTER}, and the ₹9 lakh is returned at maturity. ₹5 lakh pays ${c.at({ amount: 500000 }).main} per month, and the joint limit of ${short(MIS.maxJoint)} pays ${c.at({ amount: MIS.maxJoint, joint: 2 }).main}.` },
      { q: 'What is the maximum deposit in POMIS?', a: `${short(MIS.maxSingle)} in a single account and ${short(MIS.maxJoint)} in a joint account of two or three adults. The minimum is ${rs(MIS.min)}, in multiples of ${rs(MIS.multipleOf)}. The single limit covers all your POMIS accounts together, including an equal share of each joint account.` },
      { q: 'Is POMIS interest taxable?', a: `Yes, at your slab rate in the year you receive it. The deposit does not qualify for a section 80C deduction, because the scheme is not listed in Schedule XV of the Income-tax Act, 2025. In the 30% slab, a rate of ${pct(MIS.ratePct)} is about ${pct(MIS.ratePct * 0.7)} after tax, before cess.` },
      { q: 'Does unclaimed POMIS interest earn interest?', a: `No. Monthly interest that you do not withdraw earns nothing further. You can have each month's ${c.main} credited to a savings account and move it to a recurring deposit or SIP so that it continues to grow.` },
      { q: 'Is POMIS better than SCSS for a senior citizen?', a: `SCSS usually pays more: ${pct(SCSS.ratePct)} against ${pct(MIS.ratePct)}, with a higher limit of ${short(SCSS.max)}. It pays quarterly and generally needs an age of 60 or above. POMIS pays monthly and has no senior citizen condition. You can hold both.` },
    ],
    law: [ACT],
  },
  'epf-calculator': {
    formula: ['Monthly EPF deposit = 12% of wages + (12% of wages − EPS share)', 'Yearly interest = Σ monthly balances × r ÷ 12'], where: [['wages', 'basic pay + dearness allowance'], ['EPS share', `${EPF_DATA.epsPctOfEmployer.value}% of wages up to ${rs(EPF_DATA.wageCeilingMonth.value)}`], ['r', 'EPF interest rate for the year']],
    proof: (c) => { const m = epfMonth(c.v.wage!); return `${rs(m.employee)} + (${rs(m.employer + m.pension)} − ${rs(m.pension)}) = ${rs(m.employee + m.employer)} per month in year 1`; },
    rule: (c) => { const wages = [40000, 100000, 200000, 300000]; return bars('Your yearly PF contribution vs the tax limit', wages.map((w) => { const own = epfMonth(w).employee * 12; return { name: `${rs(w)} basic`, value: own, shown: short(own), lit: own > TAX.pfInterest.ownAbove }; }), `Interest on your own contributions above ${short(TAX.pfInterest.ownAbove)} per year is taxable. The employer's share is not counted.`, { value: TAX.pfInterest.ownAbove, shown: `${short(TAX.pfInterest.ownAbove)} per year` }); },
    faqs: (c) => [
      { q: 'Is EPF interest taxable?', a: `Only partly. Interest on your own contributions above ${short(TAX.pfInterest.ownAbove)} per year is taxable each year under Schedule II of the Income-tax Act, 2025. At a 12% contribution, this applies above a basic pay of about ${rs(Math.ceil(TAX.pfInterest.ownAbove / 0.12 / 12))} per month. If your employer does not contribute, the limit is ${short(TAX.pfInterest.ownAboveNoEmployer)}.` },
      { q: 'What is the EPF interest rate for 2026-27?', a: `It had not been announced when this page was last checked. The latest rate is ${pct(EPF_DATA.interestPct.value)} for ${EPF_DATA.interestPct.year}, recommended by the EPFO board on 2 March 2026. This calculator uses it for all years. At 8% the balance here would be ${c.at({ rate: 8 }).main}.` },
      { q: 'Does EPF give a tax deduction in the new regime?', a: `No. Your own contribution counts towards the ${CAP} yearly deduction under section 123, formerly section 80C, only in the old regime. In the new regime you still contribute and earn the same interest, but the contribution does not reduce your taxable income.` },
      { q: 'How much EPF will I have after 25 years?', a: `On a basic pay of ${rs(c.v.wage!)} rising ${pct(c.v.rise!)} per year, about ${c.at({ years: 25 }).main} at ${pct(c.v.rate!)} interest. With no salary increase it is ${c.at({ years: 25, rise: 0 }).main}. If you already have a PF balance, enter it above to include its growth.` },
      { q: 'How much does VPF add to my EPF balance?', a: `Raising your contribution from 12% to 20% of basic pay increases the balance after ${yrs(c.v.years!)} from ${c.main} to ${c.at({ own: 20 }).main}. Your employer's contribution stays the same. Interest on your own contributions above ${short(TAX.pfInterest.ownAbove)} per year is taxable.` },
    ],
    law: [ACT],
  },
  'ppf-calculator': {
    formula: ['Yearly interest = Σ (lowest balance from the 5th to month-end) × r ÷ 12', 'Maturity value, deposits by 5 April = D × ((1 + r)<sup>t</sup> − 1) ÷ r × (1 + r)'], where: [['D', 'yearly deposit'], ['r', 'notified interest rate'], ['t', 'years']],
    proof: (c) => `First year: ${rs(c.v.yearly!)} × ${pct(c.v.rate!)} = ${c.fig('First year')}. After ${c.v.years} years: ${rs(ends(c.r))}`,
    rule: (c) => { const a = c.at({ when: 1 }), m = c.at({ when: 2 }), l = c.at({ when: 3 }); return bars('Maturity value by deposit date', [{ name: 'By 5 April', value: ends(a.r), shown: rs(ends(a.r)), lit: true }, { name: 'By the 5th, monthly', value: ends(m.r), shown: rs(ends(m.r)) }, { name: 'In March', value: ends(l.r), shown: rs(ends(l.r)) }], `${short(c.v.yearly!)} per year for ${c.v.years} years at ${pct(c.v.rate!)}. A deposit after the 5th earns no interest for that month.`); },
    faqs: (c) => [
      { q: 'How much will ₹1.5 lakh per year in PPF become after 15 years?', a: `It grows to ${c.at({ yearly: 150000 }).main} at ${pct(c.v.rate!)} if you deposit by 5 April each year. That is ${c.at({ yearly: 150000 }).fig('Total deposits')} of deposits and ${c.at({ yearly: 150000 }).fig('Interest')} of interest. ₹60,000 per year grows to ${c.at({ yearly: 60000 }).main}.` },
      { q: 'Is PPF useful in the new tax regime?', a: `It can be, as a safe long-term deposit at ${pct(c.v.rate!)}, but you get no deduction for the amount deposited. The deduction of up to ${CAP} per year under section 123, formerly section 80C, is available only in the old regime.` },
      { q: 'Can I deposit more than ₹1.5 lakh per year in PPF?', a: `No. You can deposit from ${rs(PPF.minYear)} to ${short(PPF.maxYear)} in a financial year. The limit includes deposits in an account you hold for a minor child. Any unused limit does not carry forward to the next year.` },
      { q: 'What happens if I miss a yearly PPF deposit?', a: `The account becomes discontinued until you regularise it by paying the minimum ${rs(PPF.minYear)} for each missed year and a small default fee. The existing balance continues to earn interest. Deposits you make later do not earn interest for the missed years.` },
      { q: 'How much does a 5-year PPF extension add?', a: `If you continue depositing ${short(c.v.yearly!)} per year, the balance grows from ${c.at({ years: 15 }).main} at 15 years to ${c.at({ years: 20 }).main} at 20 and ${c.at({ years: 25 }).main} at 25. You can extend in blocks of ${PPF.extendBlockYears} years, by applying within one year of maturity.` },
    ],
    law: [ACT],
  },
  'sukanya-samriddhi-calculator': {
    formula: ['Years 1 to 15: Closing balance = (Opening balance + D) × (1 + r)', 'Years 16 to 21: Closing balance = Opening balance × (1 + r)'], where: [['D', 'yearly deposit, by 5 April'], ['r', 'notified interest rate']],
    proof: (c) => `First year: ${rs(c.v.yearly!)} × ${(1 + c.v.rate! / 100).toFixed(3)} = ${rs(c.v.yearly! * (1 + c.v.rate! / 100))}. After ${SSA.termYears} years: ${rs(ends(c.r))}`,
    rule: (c) => { const at = (y: number) => c.r.years!.rows[y - 1]!.parts.reduce((a, b) => a + b, 0); return timeline('Deposit for 15 years, mature at 21', SSA.termYears, [{ at: 0, when: 'Year 1', says: 'Account opened before age 10' }, { at: SSA.depositYears, when: `Year ${SSA.depositYears}`, says: `Deposits end at ${short(at(SSA.depositYears))}` }, { at: SSA.termYears, when: `Year ${SSA.termYears}`, says: `${short(at(SSA.termYears))} paid to her`, lit: true }], `The last ${SSA.termYears - SSA.depositYears} years add ${short(at(SSA.termYears) - at(SSA.depositYears))} of interest with no new deposits.`); },
    faqs: (c) => [
      { q: 'How much will ₹1.5 lakh per year in Sukanya Samriddhi become?', a: `It grows to ${c.at({ yearly: 150000 }).main} after ${SSA.termYears} years at ${pct(c.v.rate!)}, on ${c.at({ yearly: 150000 }).fig('Total deposits')} deposited over ${SSA.depositYears} years. ₹1,000 per month, or ₹12,000 per year, grows to ${c.at({ yearly: 12000 }).main}. The rate is reviewed every quarter.` },
      { q: 'What is the age limit for a Sukanya Samriddhi account?', a: `A parent or guardian can open the account until the girl turns ${SSA.maxAgeAtOpening}. It matures ${SSA.termYears} years after opening, not when she turns ${SSA.termYears}. If opened at age 5 it matures when she is ${5 + SSA.termYears}, and if opened at birth, when she is ${SSA.termYears}.` },
      { q: 'Is the Sukanya Samriddhi maturity amount taxable?', a: `No. Schedule II of the Income-tax Act, 2025 exempts payments from a Sukanya Samriddhi account without any condition, in both tax regimes. The deduction for your yearly deposit is separate. It is available only in the old regime, within the ${CAP} limit.` },
      { q: 'Is Sukanya Samriddhi better than PPF?', a: `It pays a higher rate: ${pct(SSA.ratePct)} against ${pct(PPF.ratePct)} for ${QUARTER}. PPF is more flexible, since it is open to anyone and matures in ${PPF.termYears} years. ₹1 lakh per year in PPF for 15 years grows to ${c.of('ppf-calculator', { yearly: 100000 }).main}.` },
      { q: 'Can I change the Sukanya deposit every year?', a: `Yes. You can deposit any amount from ${rs(SSA.minYear)} to ${short(SSA.maxYear)} in a financial year, in one or more instalments. This calculator assumes the same amount every year. Larger deposits in the early years earn the most because they compound for longer.` },
    ],
    law: [ACT],
  },
  'scss-calculator': {
    formula: ['Quarterly interest = P × r ÷ 4'], where: [['P', `deposit, up to ${short(SCSS.max)}`], ['r', 'yearly interest rate at opening'], ['4', 'payments per year']],
    proof: (c) => `${rs(c.v.amount!)} × ${pct(c.v.rate!)} ÷ 4 = ${c.main} per quarter, for ${SCSS.termMonths / 3} quarters`,
    rule: (c) => bars('Quarterly interest by deposit', [500000, 1500000, SCSS.max].map((a) => ({ name: short(a), value: n(c.at({ amount: a }).main), shown: c.at({ amount: a }).main, lit: a === c.v.amount })), `At ${pct(SCSS.ratePct)}, the rate for ${QUARTER}. The limit is ${short(SCSS.max)} per person.`, { value: n(c.at({ amount: SCSS.max }).main), shown: `Limit, ${short(SCSS.max)}` }),
    faqs: (c) => [
      { q: 'How much does SCSS pay on ₹30 lakh?', a: `₹30 lakh pays ${c.at({ amount: 3000000 }).main} every quarter at ${pct(c.v.rate!)}. That is ${c.at({ amount: 3000000 }).fig('Yearly interest')} per year, or about ${rs(n(c.at({ amount: 3000000 }).main) / 3)} per month. The ₹30 lakh, which is the maximum per person, is returned after five years.` },
      { q: 'Can a husband and wife each invest ₹30 lakh in SCSS?', a: `Yes, if each meets the age condition and opens a separate account, for a total of ${short(SCSS.max * 2)}. In a joint account, the full deposit counts towards the first holder's limit. Two full accounts pay ${rs(n(c.at({ amount: SCSS.max }).main) * 2)} per quarter.` },
      { q: 'Is SCSS interest taxable?', a: `Yes, at your slab rate. TDS under section 393, formerly section 194A, applies when your interest exceeds ${rs(TAX.tds.aboveSenior)} in a year, or ${rs(TAX.tds.above)} if you are below 60. TDS is an advance payment of tax, so claim credit for it when you file your return.` },
      { q: 'Does SCSS qualify for section 80C?', a: `Yes, but only in the old regime. Schedule XV of the Income-tax Act, 2025 lists SCSS deposits among the investments that count towards the ${CAP} yearly deduction, formerly under section 80C. The new regime does not allow this deduction.` },
      { q: 'Does the SCSS interest rate change after opening?', a: `No. The rate at opening applies for the full five years. For accounts opened in ${QUARTER} it is ${pct(SCSS.ratePct)}. If you extend the account by ${SCSS.extendBlockYears} years, the rate in force on the date of maturity applies to the extension.` },
    ],
    law: [ACT, TDS_LAW],
  },
  'post-office-fd-calculator': {
    formula: ['Yearly interest = P × ((1 + r ÷ 4)<sup>4</sup> − 1)'], where: [['P', 'deposit'], ['r', 'notified rate for the tenure'], ['4', 'quarters in a year']],
    proof: (c) => `${rs(c.v.amount!)} × ((1 + ${pct(TD.terms[3]!.ratePct)} ÷ 4)^4 − 1) = ${c.main} per year`,
    rule: (c) => bars('Interest rate by tenure', TD.terms.map((t) => ({ name: yrs(t.years), value: t.ratePct, shown: `${pct(t.ratePct)}, ${c.at({ years: t.years }).main} per year`, lit: t.years === c.v.years })), `On ${short(c.v.amount!)}, at the rates for ${QUARTER}. The rate at opening applies for the full tenure.`),
    faqs: (c) => [
      { q: 'How much interest does ₹5 lakh earn in a post office FD?', a: `The 5-year deposit pays ${c.at({ amount: 500000 }).main} per year at ${pct(TD.terms[3]!.ratePct)}. The 1-year deposit pays ${c.at({ amount: 500000, years: 1 }).main} at ${pct(TD.terms[0]!.ratePct)}. Interest is paid once a year and the ₹5 lakh is returned at maturity.` },
      { q: 'Does a post office FD qualify for section 80C?', a: `Only the 5-year deposit, and only in the old regime. Schedule XV of the Income-tax Act, 2025 lists the 5-year post office time deposit among the investments that count towards the ${CAP} yearly deduction. The 1, 2 and 3-year deposits do not qualify. Interest is taxable at your slab rate for every tenure.` },
      { q: 'Is a post office FD better than a bank FD?', a: `Compare the rate and how interest is paid. At ${pct(TD.terms[3]!.ratePct)} compounded quarterly, ₹1 lakh earns ${c.at({ amount: 100000 }).main} per year here, an effective ${pct((n(c.at({ amount: 100000 }).main) / 100000) * 100)}. A cumulative bank FD reinvests interest until maturity, while the post office pays it out every year.` },
      { q: 'Can I close a post office FD early?', a: `Not in the first six months. If you close it between six months and one year, you earn the post office savings account rate. After one year, you earn less than the rate at opening. Check whether a loan against the deposit costs less than closing it.` },
    ],
    law: [ACT],
  },
  'fd-calculator': {
    formula: ['Maturity = P × (1 + r ÷ m)<sup>m × t</sup>'], where: [['P', 'deposit'], ['r', 'yearly interest rate'], ['m', 'compounding periods per year; 4 for most banks'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} × (1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${(c.v.per! * c.v.months!) / 12} = ${rs(ends(c.r))}`,
    rule: (c) => bars('Interest by compounding frequency', [[1, 'Yearly'], [2, 'Half-yearly'], [4, 'Quarterly'], [12, 'Monthly']].map(([p, name]) => { const x = c.at({ per: p as number }); return { name: name as string, value: n(x.fig('Interest earned')), shown: x.fig('Interest earned'), lit: p === c.v.per }; }), `Interest on ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.months! / 12)}. The interest rate matters far more than the frequency.`),
    faqs: (c) => [
      { q: 'How much interest does ₹10 lakh earn in an FD?', a: `At ${pct(c.v.rate!)} compounded quarterly, ₹10 lakh earns ${c.at({ amount: 1000000, months: 12 }).fig('Interest earned')} in one year and grows to ${c.at({ amount: 1000000, months: 60 }).main} in five years. At 6.5%, one year's interest is ${c.at({ amount: 1000000, months: 12, rate: 6.5 }).fig('Interest earned')}. Enter your bank's rate to compare.` },
      { q: 'When does a bank deduct TDS on FD interest?', a: `When your interest from that bank exceeds ${rs(TAX.tds.above)} in a year, or ${rs(TAX.tds.aboveSenior)} for a senior citizen, under section 393 of the Income-tax Act, 2025. TDS is an advance tax payment, not the final tax. FD interest is taxable at your slab rate even if no TDS is deducted.` },
      { q: 'Is a 5-year tax-saving FD worth it?', a: `It can be in the old regime, where the deposit counts towards the ${CAP} yearly deduction under section 123, formerly section 80C. The money is locked in for five years. In the new regime there is no deduction, so a regular FD at the same rate gives the same benefit with more flexibility.` },
      { q: 'Should I choose a monthly payout or cumulative FD?', a: `Choose cumulative if you do not need regular income. ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.months! / 12)} earns ${c.fig('Interest earned')}, including ${c.fig('Interest on interest')} of interest on interest. With a monthly payout you do not earn that part.` },
      { q: 'What happens if I break an FD early?', a: `The bank pays the rate that applied for the period the money actually stayed, usually less a penalty of 0.5% to 1%. This calculator assumes the FD runs to maturity. Splitting a large amount into several FDs lets you break only one in an emergency.` },
    ],
    law: [ACT],
  },
  'rd-calculator': {
    formula: ['Maturity = Σ M × (1 + r ÷ 4)<sup>q</sup>'], where: [['M', 'monthly deposit'], ['r', 'yearly interest rate'], ['q', 'quarters from each deposit to maturity']],
    proof: (c) => `First deposit: ${rs(c.v.monthly!)} × (1 + ${pct(c.v.rate!)} ÷ 4)^${c.v.months! / 3} = ${rs(compoundInterest(c.v.monthly!, c.v.rate!, c.v.months! / 12, 4).total)}. Total for ${c.v.months} instalments: ${rs(ends(c.r))}`,
    rule: (c) => { const g = (m: number) => compoundInterest(c.v.monthly!, c.v.rate!, m / 12, 4).interest; const N = c.v.months!; return bars('Interest earned by each instalment', [[N, 'First instalment'], [Math.round(N / 2), 'Middle instalment'], [1, 'Last instalment']].map(([m, name], i) => ({ name: name as string, value: g(m as number), shown: rs(g(m as number)), lit: i === 0 })), `On ${rs(c.v.monthly!)} at ${pct(c.v.rate!)}. Only the first instalment earns interest for all ${N} months.`); },
    faqs: (c) => [
      { q: 'How much will a ₹2,000 monthly RD give after 5 years?', a: `It gives ${c.at({ monthly: 2000 }).main} at ${pct(c.v.rate!)}, on ${c.at({ monthly: 2000 }).fig('Total deposits')} of deposits. A ₹10,000 monthly RD gives ${c.at({ monthly: 10000 }).main} over the same period. If you deposit ₹2,000 per month for only one year, you get ${c.at({ monthly: 2000, months: 12 }).main}.` },
      { q: 'Is an RD better than a SIP?', a: `An RD gives a fixed, known return, while a SIP in an equity fund can earn more or lose value. ${rs(c.v.monthly!)} per month for ${yrs(c.v.months! / 12)} gives ${c.main} in this RD, and ${c.of('sip-calculator', { monthly: c.v.monthly!, years: c.v.months! / 12 }).main} in a fund earning 12%. Choose an RD for short-term goals.` },
      { q: 'What happens if I miss an RD instalment?', a: `The bank or post office charges a small default fee for each missed month and may close the account after several misses. The maturity value also falls by the missed instalment and its interest. This calculator assumes every instalment is paid on time.` },
      { q: 'Is RD interest taxable?', a: `Yes, at your slab rate in the year it is earned. A bank deducts TDS when your total interest from it exceeds ${rs(TAX.tds.above)} per year, or ${rs(TAX.tds.aboveSenior)} for a senior citizen. In the 30% slab, ${an(pct(c.v.rate!))} rate gives about ${pct(c.v.rate! * 0.7)} after tax, before cess.` },
    ],
    law: [ACT],
  },
  'nps-calculator': {
    formula: ['Corpus at 60 = M × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)', 'Monthly pension = Annuity purchase × annuity rate ÷ 12'], where: [['M', 'monthly contribution'], ['i', 'yearly return ÷ 12'], ['n', 'months until age 60']],
    proof: (c) => `${rs(c.v.monthly!)} × ${sipFactor(c.v.rate!, (60 - c.v.age!) * 12).toFixed(4)} = ${rs(ends(c.r))}; ${c.v.share}% of it buys a pension of ${c.fig('Monthly pension')} per month`,
    rule: (c) => { const o = NPS_DATA.sectors.other, g = NPS_DATA.sectors.government; return stacks('NPS withdrawal rules at 60', [{ name: 'Non-government', parts: [{ value: 100 - o.minAnnuityPct, shown: `up to ${100 - o.minAnnuityPct}%` }, { value: o.minAnnuityPct, shown: `at least ${o.minAnnuityPct}%` }] }, { name: 'Government employee', parts: [{ value: 100 - g.minAnnuityPct, shown: `up to ${100 - g.minAnnuityPct}%` }, { value: g.minAnnuityPct, shown: `at least ${g.minAnnuityPct}%` }] }], ['Lump sum', 'Annuity'], `For a corpus above ${short(o.middleBandUpTo)}. A corpus of up to ${short(o.wholeLumpSumUpTo)} can be withdrawn in full.`); },
    faqs: (c) => [
      { q: 'How much pension will ₹5,000 per month in NPS give?', a: `About ${c.at({ monthly: 5000 }).fig('Monthly pension')} per month from age 60, if you start at ${c.v.age}, earn ${pct(c.v.rate!)} per year and use ${c.v.share}% of the corpus to buy an annuity at ${pct(c.v.annuity!)}. You also get a lump sum of ${c.at({ monthly: 5000 }).fig('Lump sum')}. Both rates are assumptions.` },
      { q: 'Is the NPS lump sum tax-free at 60?', a: `Up to ${TAX.nps.freeUpToPct}% of the corpus is exempt under Schedule II of the Income-tax Act, 2025. The exit rules allow non-government subscribers to withdraw up to ${100 - NPS_DATA.sectors.other.minAnnuityPct}%, but the exemption does not cover the part above ${TAX.nps.freeUpToPct}%. Tax is not deducted in this calculator.` },
      { q: 'Can I withdraw the full NPS amount?', a: `Yes, if the corpus at exit is ${short(NPS_DATA.sectors.other.wholeLumpSumUpTo)} or less. Above ${short(NPS_DATA.sectors.other.middleBandUpTo)}, at least ${NPS_DATA.sectors.other.minAnnuityPct}% must buy an annuity, or ${NPS_DATA.sectors.government.minAnnuityPct}% for government employees. On early exit, ${NPS_DATA.earlyExit.minAnnuityPct}% must buy an annuity if the corpus is above ${short(NPS_DATA.earlyExit.wholeLumpSumUpTo)}.` },
      { q: 'How much difference does starting NPS at 25 make?', a: `${rs(c.v.monthly!)} per month at ${pct(c.v.rate!)} grows to ${c.at({ age: 25 }).main} by 60 if you start at 25, and to ${c.at({ age: 35 }).main} if you start at 35. The extra ten years add only ${short(c.v.monthly! * 120)} of contributions. The rest of the difference is growth.` },
    ],
    law: [ACT],
  },
  'gratuity-calculator': {
    formula: [`Gratuity = W × ${GRATUITY_DATA.daysPerYear.value} ÷ ${GRATUITY_DATA.daysInMonth.value} × years`], where: [['W', 'last drawn monthly basic + DA'], [String(GRATUITY_DATA.daysPerYear.value), 'days of wages per year of service'], [String(GRATUITY_DATA.daysInMonth.value), 'working days in a month']],
    proof: (c) => `${rs(c.v.wage!)} × ${GRATUITY_DATA.daysPerYear.value} ÷ ${GRATUITY_DATA.daysInMonth.value} × ${c.v.years} = ${c.main}`,
    rule: (c) => bars('When the maximum limit applies', [50000, 100000, 150000, 200000].map((w) => { const y = 25, g = Math.round((w * GRATUITY_DATA.daysPerYear.value * y) / GRATUITY_DATA.daysInMonth.value), x = c.at({ wage: w, years: y }); return { name: `${rs(w)} basic`, value: g, shown: g > GRATUITY_DATA.ceiling.value ? `${short(g)}, paid ${x.main}` : x.main, lit: g > GRATUITY_DATA.ceiling.value }; }), 'For 25 years of service. Employers are not required to pay more than the statutory maximum.', { value: GRATUITY_DATA.ceiling.value, shown: `Maximum, ${short(GRATUITY_DATA.ceiling.value)}` }),
    faqs: (c) => [
      { q: 'How much gratuity is payable after 5 years?', a: `On a last drawn basic pay of ${rs(c.v.wage!)} per month, gratuity after 5 years is ${c.at({ years: 5 }).main}. On ₹30,000 it is ${c.at({ years: 5, wage: 30000 }).main}. Only basic pay and dearness allowance count, not other allowances such as HRA.` },
      { q: 'Is gratuity payable after 4 years and 8 months?', a: `Generally not for a regular employee. The Code on Social Security requires five years of continuous service, except on death or disablement. It has its own rules for counting continuous service, so confirm with your employer how your last year is counted. A fixed-term employee needs only one year.` },
      { q: 'Is gratuity part of CTC?', a: `Many employers include it, at about ${pct((GRATUITY_DATA.daysPerYear.value / GRATUITY_DATA.daysInMonth.value / 12) * 100)} of basic pay per year. It is not paid with your monthly salary; you receive it when you leave, if you are eligible. The <a href="/salary-calculator/">CTC to in-hand calculator</a> excludes it from monthly pay.` },
      { q: 'What is the maximum gratuity amount?', a: `The statutory maximum is ${short(GRATUITY_DATA.ceiling.value)}. On a basic pay of ₹1 lakh, you reach it after about ${Math.ceil(GRATUITY_DATA.ceiling.value / ((100000 * 15) / 26))} years of service. An employer's own scheme may pay more. The tax exemption on gratuity follows separate rules, which this calculator does not cover.` },
    ],
  },
};

