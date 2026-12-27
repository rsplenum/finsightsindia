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
import { pct, rs, short, yrs } from '../kit/format';
import type { Words } from './types';
import { bars, stacks, timeline } from './visuals';

const ACT = { label: 'Income-tax Act, 2025', href: TAX.deduction.url, date: TAX.read };
const DEPT = { label: 'Income Tax Department, Salaried Individuals for AY 2026-27', href: TAX.nscListed.url, date: TAX.read };
const CAP = short(TAX.deduction.max);
const n = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const kvpMark = KVP.termMonths;

export const SAVE: Record<string, Words> = {
  'nsc-calculator': {
    formula: ['Maturity = P × (1 + r)<sup>5</sup>'], where: [['P', 'the amount deposited'], ['r', 'the rate on the day of buying'], ['5', 'years; interest is added once a year']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(3)}^5 = ${rs(ends(c.r))}`,
    rule: (c) => { const rows = c.r.years!.rows, all = rows.map((r) => r.parts[0]! + r.parts[1]!); const add = all.map((x, i) => x - (i ? all[i - 1]! : c.v.amount!)); return bars('Interest that joins the certificate each year', add.map((x, i) => ({ name: `Year ${i + 1}`, value: x, shown: rs(x), lit: i === 4 })), `The rate stays ${pct(c.v.rate!)}. The interest grows because each year's is worked on a larger sum, and all of it is paid at the end.`); },
    faqs: (c) => [
      { q: 'What will ₹1 lakh in NSC become after 5 years?', a: `${c.at({ amount: 100000 }).main} at ${pct(c.v.rate!)}, the rate for ${QUARTER}: ${c.at({ amount: 100000 }).fig('Interest earned')} is interest. ₹50,000 becomes ${c.at({ amount: 50000 }).main} and ₹5 lakh becomes ${c.at({ amount: 500000 }).main}. The rate on the day of buying holds for all five years.` },
      { q: 'Does NSC save tax in the new regime?', a: `No. The Income Tax Department lists the National Savings Certificate among deductions under section 80C, now section 123, which allows up to ${CAP} a year in the old regime only. The new regime gives no deduction for it, so there only the certificate's own ${pct(c.v.rate!)} counts.` },
      { q: 'Is NSC better than a 5-year post office FD?', a: `NSC pays more if the money is not needed on the way. ₹1 lakh in NSC returns ${c.at({ amount: 100000 }).main} in one payment; the 5-year post office deposit at ${pct(TD.terms[3]!.ratePct)} pays ${c.of('post-office-fd-calculator', { amount: 100000 }).main} each year and then returns the ₹1 lakh. The first grows, the second gives income.` },
      { q: 'Is there a maximum amount for NSC?', a: `No. A certificate starts at ${rs(NSC.min)} and can be any larger amount in multiples of ${rs(NSC.multipleOf)}, and one person may hold any number of them. The ${CAP} figure often quoted is a tax limit: it caps the deduction in the old regime, not what may be deposited.` },
      { q: 'Will my NSC rate change if the government revises rates?', a: `No. A certificate keeps the rate of the day it was bought until it matures. The government reviews small-savings rates every quarter, so only new certificates take a new rate. ${pct(NSC.ratePct)} is the rate for ${QUARTER}; type another in the box to test a certificate bought at a different time.` },
    ],
    law: [DEPT, ACT],
  },
  'kisan-vikas-patra-calculator': {
    formula: ['Maturity = P × 2', 'Months to double = 12 × ln 2 ÷ ln (1 + r)'], where: [['P', 'the amount deposited'], ['r', 'the notified rate'], ['ln', 'the natural logarithm']],
    proof: (c) => `12 × 0.693147 ÷ ${Math.log(1 + c.v.rate! / 100).toFixed(6)} = ${((12 * Math.LN2) / Math.log(1 + c.v.rate! / 100)).toFixed(2)}, so ${c.fig('Doubles in')}; ${rs(c.v.amount!)} × 2 = ${c.main}`,
    rule: (c) => { const y = c.r.years!.rows, w = (i: number) => y[i]!.parts.reduce((a, b) => a + b, 0); return timeline(`${kvpMark} months to double`, kvpMark, [{ at: 0, when: 'Day one', says: rs(c.v.amount!) }, { at: 30, when: 'Month 30', says: 'Can first be cashed early' }, { at: 60, when: 'Month 60', says: `Stands at ${rs(w(4))}` }, { at: kvpMark, when: `Month ${kvpMark}`, says: c.main, lit: true }], `At ${pct(KVP.ratePct)}, the rate for ${QUARTER}. The month of doubling is fixed on the day of buying.`); },
    faqs: (c) => [
      { q: 'In how many months does KVP double money now?', a: `In ${kvpMark} months, which is ${c.r.headline.label.replace('You get after ', '')}, for a certificate bought in ${QUARTER} at ${pct(KVP.ratePct)}. ₹1 lakh becomes ₹2 lakh and ₹5 lakh becomes ₹10 lakh. A certificate already held keeps the months it was sold with.` },
      { q: 'Does KVP save tax under section 80C?', a: `KVP is not named in Schedule XV of the Income-tax Act, 2025, which lists what counts for the deduction once called 80C, nor in the Income Tax Department's own list of 80C savings. An investor who wants that deduction in the old regime can look at NSC or PPF, up to ${CAP} a year.` },
      { q: 'Can KVP be cashed before it doubles?', a: `Yes, once 2 years and 6 months have passed, at a value the scheme lays down for each half-year. Before that it can be closed only on the holder's death, by a court's order or when a pledge is called in. The amount on early closure is less than the year-by-year value shown here.` },
      { q: 'Is there a maximum limit for KVP?', a: `No. The least is ${rs(KVP.min)} and any larger amount in multiples of ${rs(KVP.multipleOf)} is accepted, in one certificate or several. ₹25 lakh becomes ₹50 lakh in the same ${kvpMark} months as ₹1,000 becomes ₹2,000. There is no yearly cap either.` },
      { q: 'Is KVP better than NSC?', a: `They suit different waits. NSC pays ${pct(NSC.ratePct)} for 5 years and turns ₹1 lakh into ${c.of('nsc-calculator', { amount: 100000 }).main}; KVP pays ${pct(KVP.ratePct)} for ${kvpMark} months and turns it into ₹2 lakh. NSC pays a little more a year and also counts for the old regime's deduction.` },
    ],
    law: [ACT, DEPT],
  },
  'post-office-monthly-income-scheme-calculator': {
    formula: ['Monthly payment = P × r ÷ 12'], where: [['P', 'the amount deposited, up to the limit'], ['r', 'the yearly rate on the day of opening']],
    proof: (c) => `${rs(c.v.amount!)} × ${pct(c.v.rate!)} ÷ 12 = ${c.main} a month, for ${MIS.termMonths} months`,
    rule: (c) => bars('The most one account may hold', [{ name: 'One person', value: MIS.maxSingle, shown: `${short(MIS.maxSingle)}, ${c.at({ amount: MIS.maxSingle, joint: 1 }).main} a month`, lit: true }, { name: 'Two or three jointly', value: MIS.maxJoint, shown: `${short(MIS.maxJoint)}, ${c.at({ amount: MIS.maxJoint, joint: 2 }).main} a month` }], `At ${pct(MIS.ratePct)}, the rate for ${QUARTER}. A person's share of every joint account counts towards their own ${short(MIS.maxSingle)}.`),
    faqs: (c) => [
      { q: 'How much does POMIS pay on ₹9 lakh?', a: `${c.at({ amount: 900000 }).main} a month at ${pct(MIS.ratePct)}, the rate for ${QUARTER}, for five years, and then the ₹9 lakh comes back. ₹5 lakh pays ${c.at({ amount: 500000 }).main} a month, and the joint limit of ${short(MIS.maxJoint)} pays ${c.at({ amount: MIS.maxJoint, joint: 2 }).main}.` },
      { q: 'What is the maximum deposit in the post office MIS?', a: `${short(MIS.maxSingle)} for one person and ${short(MIS.maxJoint)} in a joint account of two or three adults. The least is ${rs(MIS.min)}, in multiples of ${rs(MIS.multipleOf)}. The limit covers all of a person's monthly income accounts together, counting an equal share of each joint one.` },
      { q: 'Does POMIS qualify for the 80C deduction?', a: `The Monthly Income Scheme is not named in Schedule XV of the Income-tax Act, 2025, which lists what counts for the deduction once called 80C. For a deduction in the old regime the post office has other deposits, among them the five-year time deposit, which the Schedule does name.` },
      { q: 'What happens if the monthly interest is not withdrawn?', a: `It waits in the account and earns nothing. The scheme says interest left unclaimed bears no further interest. Having each month's ${c.main} moved to a savings account or a recurring deposit puts it to work: that is how some savers turn this scheme into a growing one.` },
      { q: 'Is POMIS better than SCSS for a retired person?', a: `SCSS pays more to those who can open it: ${pct(SCSS.ratePct)} against ${pct(MIS.ratePct)}, and up to ${short(SCSS.max)}. It needs an age of 60 in most cases and pays every quarter. POMIS has no such age rule and pays every month. One person may hold both.` },
    ],
    law: [ACT],
  },
  'epf-calculator': {
    formula: ['Into EPF = 12% of pay + (12% of pay − pension share)', 'Year\'s interest = Σ monthly balances × r ÷ 12'], where: [['pay', 'basic pay and dearness allowance'], ['pension share', `${EPF_DATA.epsPctOfEmployer.value}% of pay up to ${rs(EPF_DATA.wageCeilingMonth.value)}`], ['r', 'the rate declared for the year']],
    proof: (c) => { const m = epfMonth(c.v.wage!); return `${rs(m.employee)} + (${rs(m.employer + m.pension)} − ${rs(m.pension)}) = ${rs(m.employee + m.employer)} a month to start with`; },
    rule: (c) => { const wages = [40000, 100000, 200000, 300000]; return bars('Your own yearly PF against the tax line', wages.map((w) => { const own = epfMonth(w).employee * 12; return { name: `${rs(w)} basic`, value: own, shown: short(own), lit: own > TAX.pfInterest.ownAbove }; }), `Interest on what an employee puts in above ${short(TAX.pfInterest.ownAbove)} a year is taxed every year. The employer's share does not count.`, { value: TAX.pfInterest.ownAbove, shown: `${short(TAX.pfInterest.ownAbove)} a year` }); },
    faqs: (c) => [
      { q: 'Is EPF interest taxable?', a: `Only on part of it. Interest on an employee's own contributions above ${short(TAX.pfInterest.ownAbove)} a year is taxed each year, under Schedule II of the Income-tax Act, 2025. At 12%, that starts at a basic pay of about ${rs(Math.ceil(TAX.pfInterest.ownAbove / 0.12 / 12))} a month. Where the employer puts in nothing the line is ${short(TAX.pfInterest.ownAboveNoEmployer)}.` },
      { q: 'What is the EPF interest rate for 2026-27?', a: `None had been announced when this page was checked: the rate for a year is settled near its end. The latest is ${pct(EPF_DATA.interestPct.value)} for ${EPF_DATA.interestPct.year}, recommended by EPFO's Central Board of Trustees on 2 March 2026. This page uses it for every year; try 8% to see a cautious case: ${c.at({ rate: 8 }).main}.` },
      { q: 'Does EPF save tax in the new regime?', a: `No. The employee's own 12% counts towards the ${CAP} a year of section 123, the old section 80C, and only in the old regime. The money still goes in and still earns ${pct(EPF_DATA.interestPct.value)} in both; what changes is whether the contribution lowers that year's tax.` },
      { q: 'How much EPF will I have after 25 years?', a: `${c.at({ years: 25 }).main} on a basic pay of ${rs(c.v.wage!)} that rises ${pct(c.v.rise!)} a year, at ${pct(c.v.rate!)}. With pay that never rises it is ${c.at({ years: 25, rise: 0 }).main}. Money already in the account adds to it: put the present balance under More options.` },
      { q: 'What does a higher voluntary contribution (VPF) add?', a: `Raising the employee's own share from 12% to 20% of basic takes the balance after ${yrs(c.v.years!)} from ${c.main} to ${c.at({ own: 20 }).main}. The employer's share does not rise with it. Watch the ${short(TAX.pfInterest.ownAbove)} yearly line, above which the interest on the extra is taxed.` },
    ],
    law: [ACT],
  },
  'ppf-calculator': {
    formula: ['Year\'s interest = Σ (lowest balance, 5th to month-end) × r ÷ 12', 'By 5 April: balance = D × ((1 + r)<sup>t</sup> − 1) ÷ r × (1 + r)'], where: [['D', 'the yearly deposit'], ['r', 'the notified rate'], ['t', 'the years']],
    proof: (c) => `First year: ${rs(c.v.yearly!)} × ${pct(c.v.rate!)} = ${c.fig('First year')}. After ${c.v.years} years: ${rs(ends(c.r))}`,
    rule: (c) => { const a = c.at({ when: 1 }), m = c.at({ when: 2 }), l = c.at({ when: 3 }); return bars('The same deposit, on three dates', [{ name: 'By 5 April', value: ends(a.r), shown: rs(ends(a.r)), lit: true }, { name: 'By the 5th, monthly', value: ends(m.r), shown: rs(ends(m.r)) }, { name: 'In March', value: ends(l.r), shown: rs(ends(l.r)) }], `${short(c.v.yearly!)} a year for ${c.v.years} years at ${pct(c.v.rate!)}. A deposit after the 5th earns nothing for that month.`); },
    faqs: (c) => [
      { q: 'How much will PPF give after 15 years at ₹1.5 lakh a year?', a: `${c.at({ yearly: 150000 }).main} at ${pct(c.v.rate!)}, if each deposit goes in by 5 April: ${c.at({ yearly: 150000 }).fig('You put in')} of deposits and ${c.at({ yearly: 150000 }).fig('Interest')} of interest. At ₹60,000 a year, which is ₹5,000 a month, it is ${c.at({ yearly: 60000 }).main}.` },
      { q: 'Is PPF still useful in the new tax regime?', a: `As a deposit, yes; as a way to lower this year's tax, no. The deduction of up to ${CAP} a year under section 123, the old 80C, belongs to the old regime. In the new one only the ${pct(c.v.rate!)} the account pays is left, to be set against other deposits.` },
      { q: 'Can I put more than ₹1.5 lakh a year in PPF?', a: `No. The scheme takes from ${rs(PPF.minYear)} to ${short(PPF.maxYear)} in a financial year, counting any account a parent holds for a minor child together with their own. The limit is for each year on its own: room left unused last year does not carry over. A larger yearly saving needs a second place.` },
      { q: 'What if I miss a year\'s PPF deposit?', a: `The account stops being active until the missed year is made good, with the least deposit of ${rs(PPF.minYear)} for that year and a small default fee. What is already in the account goes on earning interest. Deposits made later do not earn for the years that were missed.` },
      { q: 'What does extending PPF by 5 years add?', a: `With deposits going on, a good deal: ${short(c.v.yearly!)} a year reaches ${c.at({ years: 15 }).main} in 15 years, ${c.at({ years: 20 }).main} in 20 and ${c.at({ years: 25 }).main} in 25. Extension is in blocks of ${PPF.extendBlockYears} years, and the form has to be given within a year of maturity.` },
    ],
    law: [ACT],
  },
  'sukanya-samriddhi-calculator': {
    formula: ['Years 1 to 15: balance = (balance + D) × (1 + r)', 'Years 16 to 21: balance = balance × (1 + r)'], where: [['D', 'the yearly deposit, by 5 April'], ['r', 'the notified rate']],
    proof: (c) => `First year: ${rs(c.v.yearly!)} × ${(1 + c.v.rate! / 100).toFixed(3)} = ${rs(c.v.yearly! * (1 + c.v.rate! / 100))}. After ${SSA.termYears} years: ${rs(ends(c.r))}`,
    rule: (c) => { const at = (y: number) => c.r.years!.rows[y - 1]!.parts.reduce((a, b) => a + b, 0); return timeline('Six years of growth after the last deposit', SSA.termYears, [{ at: 0, when: 'Year 1', says: 'Account opened before she is 10' }, { at: SSA.depositYears, when: `Year ${SSA.depositYears}`, says: `Deposits end at ${short(at(SSA.depositYears))}` }, { at: SSA.termYears, when: `Year ${SSA.termYears}`, says: `${short(at(SSA.termYears))} paid to her`, lit: true }], `The last ${SSA.termYears - SSA.depositYears} years add ${short(at(SSA.termYears) - at(SSA.depositYears))} with no new deposit.`); },
    faqs: (c) => [
      { q: 'How much does ₹1.5 lakh a year in Sukanya Samriddhi become?', a: `${c.at({ yearly: 150000 }).main} after ${SSA.termYears} years at ${pct(c.v.rate!)}, from ${c.at({ yearly: 150000 }).fig('Put in')} of deposits over ${SSA.depositYears} years. ₹1,000 a month, which is ₹12,000 a year, becomes ${c.at({ yearly: 12000 }).main}. The rate can change every quarter.` },
      { q: 'Until what age can a Sukanya account be opened?', a: `Until the girl turns ${SSA.maxAgeAtOpening}. A parent or guardian opens it in her name. The account runs ${SSA.termYears} years from the day of opening, not until she is ${SSA.termYears}: opened at age 5 it matures when she is ${5 + SSA.termYears}, and opened at birth when she is ${SSA.termYears}.` },
      { q: 'Is the Sukanya maturity amount taxable?', a: `No. Schedule II of the Income-tax Act, 2025 leaves any payment from a Sukanya Samriddhi account out of total income and attaches no condition to it. This holds in both regimes. The deduction for the yearly deposit is a separate matter and belongs to the old regime alone.` },
      { q: 'Is Sukanya Samriddhi better than PPF for a daughter?', a: `It pays more: ${pct(SSA.ratePct)} against ${pct(PPF.ratePct)} for ${QUARTER}. PPF is easier to use, since it can be opened at any age, matures in ${PPF.termYears} years and is not tied to a child's age. ₹1 lakh a year in PPF for 15 years comes to ${c.of('ppf-calculator', { yearly: 100000 }).main}.` },
      { q: 'Can the yearly deposit change from year to year?', a: `Yes, within the limits: from ${rs(SSA.minYear)} to ${short(SSA.maxYear)} in a financial year, in one payment or many. The page takes the same amount each year. A larger deposit in the early years does the most, since it stays in for up to ${SSA.termYears} years.` },
    ],
    law: [ACT],
  },
  'scss-calculator': {
    formula: ['Quarterly payment = P × r ÷ 4'], where: [['P', `the amount deposited, up to ${short(SCSS.max)}`], ['r', 'the yearly rate on the day of opening']],
    proof: (c) => `${rs(c.v.amount!)} × ${pct(c.v.rate!)} ÷ 4 = ${c.main} a quarter, for ${SCSS.termMonths / 3} quarters`,
    rule: (c) => bars('What each deposit pays a quarter', [500000, 1500000, SCSS.max].map((a) => ({ name: short(a), value: n(c.at({ amount: a }).main), shown: c.at({ amount: a }).main, lit: a === c.v.amount })), `At ${pct(SCSS.ratePct)}, the rate for ${QUARTER}. ${short(SCSS.max)} is the most one person may hold.`, { value: n(c.at({ amount: SCSS.max }).main), shown: `The limit, ${short(SCSS.max)}` }),
    faqs: (c) => [
      { q: 'How much does SCSS pay on ₹30 lakh?', a: `${c.at({ amount: 3000000 }).main} every quarter at ${pct(c.v.rate!)}, which is ${c.at({ amount: 3000000 }).fig('In a year')} a year or about ${rs(n(c.at({ amount: 3000000 }).main) / 3)} a month. The deposit of ₹30 lakh comes back after five years. That is the most one person may hold in the scheme.` },
      { q: 'Can a husband and wife each hold ₹30 lakh in SCSS?', a: `Yes, if each qualifies by age and opens an account of their own, ${short(SCSS.max * 2)} between them. In a joint account with a spouse the whole deposit counts as the first holder's. The two accounts together would pay ${rs(n(c.at({ amount: SCSS.max }).main) * 2)} a quarter.` },
      { q: 'Does an SCSS deposit save tax?', a: `In the old regime, yes: Schedule XV of the Income-tax Act, 2025 names a deposit in the Senior Citizens' Savings Scheme among the payments that count towards the ${CAP} yearly deduction. The new regime gives no such deduction. The interest paid each quarter is income in both.` },
      { q: 'Does the SCSS rate change after the account is opened?', a: `No. The rate on the day of opening is paid for the full five years, even if the rate for new accounts moves. ${pct(SCSS.ratePct)} is the rate for ${QUARTER}. An account that is extended for a further ${SCSS.extendBlockYears} years takes the rate in force on the day it matured.` },
    ],
    law: [ACT],
  },
  'post-office-fd-calculator': {
    formula: ['Yearly payment = P × ((1 + r ÷ 4)<sup>4</sup> − 1)'], where: [['P', 'the amount deposited'], ['r', 'the notified rate for the term'], ['4', 'quarters: interest is compounded within the year, then paid out']],
    proof: (c) => `${rs(c.v.amount!)} × ((1 + ${pct(TD.terms[3]!.ratePct)} ÷ 4)^4 − 1) = ${c.main} a year`,
    rule: (c) => bars('Four terms, four rates', TD.terms.map((t) => ({ name: yrs(t.years), value: t.ratePct, shown: `${pct(t.ratePct)}, ${c.at({ years: t.years }).main} a year`, lit: t.years === c.v.years })), `On ${short(c.v.amount!)}, at the rates for ${QUARTER}. The rate on the day of opening holds to the end.`),
    faqs: (c) => [
      { q: 'How much interest does ₹5 lakh earn in a post office FD?', a: `${c.at({ amount: 500000 }).main} a year in the 5-year deposit at ${pct(TD.terms[3]!.ratePct)}, and ${c.at({ amount: 500000, years: 1 }).main} in the 1-year one at ${pct(TD.terms[0]!.ratePct)}. The interest is paid out each year and the ₹5 lakh comes back at the end of the term.` },
      { q: 'Does a post office FD save tax?', a: `Only the 5-year one, and only in the old regime. Schedule XV of the Income-tax Act, 2025 names a five-year post office time deposit among the payments that count towards the ${CAP} yearly deduction. The 1, 2 and 3-year deposits are not named, and the new regime allows none of them.` },
      { q: 'Is a post office FD better than a bank FD?', a: `Compare the true yearly rate and how the interest reaches you. At ${pct(TD.terms[3]!.ratePct)} compounded each quarter, ₹1 lakh earns ${c.at({ amount: 100000 }).main} in a year, which is ${pct((n(c.at({ amount: 100000 }).main) / 100000) * 100)}. A bank FD can keep the interest in until maturity, which this scheme does not.` },
      { q: 'Can a post office time deposit be closed early?', a: 'Not in the first six months. After that it can be, at a lower rate: a deposit closed within the first year earns the post office savings account rate, and one closed later earns less than the rate it was opened at. Pledging it for a loan may cost less than breaking it.' },
    ],
    law: [ACT],
  },
  'fd-calculator': {
    formula: ['Maturity = P × (1 + r ÷ m)<sup>m × t</sup>'], where: [['P', 'the deposit'], ['r', 'the yearly rate'], ['m', 'how many times a year interest is added; 4 for most banks'], ['t', 'the years']],
    proof: (c) => `${rs(c.v.amount!)} × (1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${(c.v.per! * c.v.months!) / 12} = ${rs(ends(c.r))}`,
    rule: (c) => bars('How often interest is added', [[1, 'Once a year'], [2, 'Every six months'], [4, 'Every quarter'], [12, 'Every month']].map(([p, name]) => { const x = c.at({ per: p as number }); return { name: name as string, value: n(x.fig('Interest earned')), shown: x.fig('Interest earned'), lit: p === c.v.per }; }), `Interest on ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.months! / 12)}. The differences are real and small; the rate matters far more.`),
    faqs: (c) => [
      { q: 'How much interest does ₹10 lakh earn in an FD?', a: `At ${pct(c.v.rate!)} with interest added every quarter, ₹10 lakh earns ${c.at({ amount: 1000000, months: 12 }).fig('Interest earned')} in one year, and grows to ${c.at({ amount: 1000000, months: 60 }).main} in five. At 6.5% the one-year figure is ${c.at({ amount: 1000000, months: 12, rate: 6.5 }).fig('Interest earned')}. Type your own bank's rate to compare.` },
      { q: 'When does a bank deduct TDS on FD interest?', a: `When the year's interest from that bank passes ${rs(TAX.tds.above)}, or ${rs(TAX.tds.aboveSenior)} for a senior citizen, under section 393 of the Income-tax Act, 2025. TDS is only tax paid ahead. The interest is income whether or not any was deducted, and is taxed at the depositor's slab rate.` },
      { q: 'Is a 5-year tax-saving FD worth it?', a: `In the old regime it can be: a five-year bank term deposit counts towards the ${CAP} yearly deduction under section 123, the old 80C. The money is locked in for all five years. In the new regime there is no deduction, so an ordinary FD at the same rate does as well.` },
      { q: 'Is it better to take interest monthly or at maturity?', a: `At maturity, if the money is not needed on the way. Left in, the interest on ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.months! / 12)} comes to ${c.fig('Interest earned')}, of which ${c.fig('Interest on interest')} is interest on interest. Paid out as it falls, that last part is never earned.` },
      { q: 'What happens if an FD is broken early?', a: 'The bank pays interest at the rate for the time the money actually stayed, usually less a penalty of about half to one percentage point. The figures here assume the deposit runs to its last day. Splitting a large sum into several deposits means only one has to be broken in an emergency.' },
    ],
    law: [ACT],
  },
  'rd-calculator': {
    formula: ['Maturity = Σ M × (1 + r ÷ 4)<sup>q</sup>'], where: [['M', 'the monthly deposit'], ['r', 'the yearly rate'], ['q', 'quarters from each deposit to maturity']],
    proof: (c) => `First deposit: ${rs(c.v.monthly!)} × (1 + ${pct(c.v.rate!)} ÷ 4)^${c.v.months! / 3} = ${rs(compoundInterest(c.v.monthly!, c.v.rate!, c.v.months! / 12, 4).total)}. All ${c.v.months} together: ${rs(ends(c.r))}`,
    rule: (c) => { const g = (m: number) => compoundInterest(c.v.monthly!, c.v.rate!, m / 12, 4).interest; const N = c.v.months!; return bars('Interest each deposit earns', [[N, 'First month'], [Math.round(N / 2), 'Middle month'], [1, 'Last month']].map(([m, name], i) => ({ name: name as string, value: g(m as number), shown: rs(g(m as number)), lit: i === 0 })), `On ${rs(c.v.monthly!)} at ${pct(c.v.rate!)}. Only the first deposit stays the full ${N} months, so an RD earns about half of what the rate suggests.`); },
    faqs: (c) => [
      { q: 'What will ₹2,000 a month in an RD give after 5 years?', a: `${c.at({ monthly: 2000 }).main} at ${pct(c.v.rate!)}, on ${c.at({ monthly: 2000 }).fig('You deposit')} of deposits. ₹10,000 a month gives ${c.at({ monthly: 10000 }).main}. Over one year ₹2,000 a month gives ${c.at({ monthly: 2000, months: 12 }).main}, since the money has had little time to earn.` },
      { q: 'Is an RD better than a SIP?', a: `An RD gives a known sum; a SIP in a market fund may give more or less. ${rs(c.v.monthly!)} a month for ${yrs(c.v.months! / 12)} becomes ${c.main} in this RD. In a fund earning 12% it would be ${c.of('sip-calculator', { monthly: c.v.monthly!, years: c.v.months! / 12 }).main}, but a fund can also fall in the year the money is needed.` },
      { q: 'What happens if an RD instalment is missed?', a: 'The bank or post office charges a small default fee for each missed month, and several misses in a row can close the account. The maturity amount also falls by that deposit and its interest. The figure here assumes every deposit is made on the first of its month.' },
      { q: 'Is RD interest taxed?', a: `Yes, at the depositor's slab rate, in the year it is earned. A bank deducts tax ahead once its interest to one person passes ${rs(TAX.tds.above)} in the year, or ${rs(TAX.tds.aboveSenior)} for a senior citizen. In the 30% slab, ${pct(c.v.rate!)} is worth ${pct(c.v.rate! * 0.7)} after tax, before cess.` },
    ],
    law: [ACT],
  },
  'nps-calculator': {
    formula: ['Value at 60 = M × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)', 'Pension a month = pension share × annuity rate ÷ 12'], where: [['M', 'the monthly contribution'], ['i', 'the yearly return ÷ 12'], ['n', 'the months until 60']],
    proof: (c) => `${rs(c.v.monthly!)} × ${sipFactor(c.v.rate!, (60 - c.v.age!) * 12).toFixed(4)} = ${rs(ends(c.r))}; ${c.v.share}% of it buys ${c.fig('Pension a month')} a month`,
    rule: (c) => { const o = NPS_DATA.sectors.other, g = NPS_DATA.sectors.government; return stacks('How the money may leave at 60', [{ name: 'Anyone else', parts: [{ value: 100 - o.minAnnuityPct, shown: `up to ${100 - o.minAnnuityPct}%` }, { value: o.minAnnuityPct, shown: `at least ${o.minAnnuityPct}%` }] }, { name: 'Government employee', parts: [{ value: 100 - g.minAnnuityPct, shown: `up to ${100 - g.minAnnuityPct}%` }, { value: g.minAnnuityPct, shown: `at least ${g.minAnnuityPct}%` }] }], ['Paid at once', 'Buys a pension'], `For balances above ${short(o.middleBandUpTo)}. Up to ${short(o.wholeLumpSumUpTo)} all of it may be taken. On this case ${c.fig('Paid to you at once')} is paid at once.`); },
    faqs: (c) => [
      { q: 'How much pension will ₹5,000 a month in NPS give?', a: `${c.at({ monthly: 5000 }).fig('Pension a month')} a month from age 60, starting at ${c.v.age} and earning ${pct(c.v.rate!)} a year, if ${c.v.share}% of the money buys an annuity at ${pct(c.v.annuity!)}. The other ${100 - c.v.share!}%, ${c.at({ monthly: 5000 }).fig('Paid to you')}, is paid at once. Neither rate is set by any rule.` },
      { q: 'Is the NPS lump sum tax-free at 60?', a: `Up to ${TAX.nps.freeUpToPct}% of the total is left out of income by Schedule II of the Income-tax Act, 2025. The exit rules now let a subscriber outside government take up to ${100 - NPS_DATA.sectors.other.minAnnuityPct}% at once, so the part between the two is not covered by that line. This page takes off no tax.` },
      { q: 'Can the whole NPS amount be withdrawn?', a: `Yes, when it is ${short(NPS_DATA.sectors.other.wholeLumpSumUpTo)} or less at exit. Above ${short(NPS_DATA.sectors.other.middleBandUpTo)} at least ${NPS_DATA.sectors.other.minAnnuityPct}% must buy a pension, or ${NPS_DATA.sectors.government.minAnnuityPct}% for a government employee. Leaving before the normal exit is stricter: ${NPS_DATA.earlyExit.minAnnuityPct}% must buy a pension once the balance passes ${short(NPS_DATA.earlyExit.wholeLumpSumUpTo)}.` },
      { q: 'How much more does starting NPS at 25 give than at 35?', a: `${rs(c.v.monthly!)} a month at ${pct(c.v.rate!)} reaches ${c.at({ age: 25 }).main} by 60 when it starts at 25, and ${c.at({ age: 35 }).main} when it starts at 35. Ten more years of deposits is ₹6 lakh at most; the rest of the gap is growth.` },
    ],
    law: [ACT],
  },
  'gratuity-calculator': {
    formula: [`Gratuity = W × ${GRATUITY_DATA.daysPerYear.value} ÷ ${GRATUITY_DATA.daysInMonth.value} × years`], where: [['W', 'the last month\'s basic pay and dearness allowance'], [String(GRATUITY_DATA.daysPerYear.value), 'days of pay for each year of service'], [String(GRATUITY_DATA.daysInMonth.value), 'working days counted in a month']],
    proof: (c) => `${rs(c.v.wage!)} × ${GRATUITY_DATA.daysPerYear.value} ÷ ${GRATUITY_DATA.daysInMonth.value} × ${c.v.years} = ${c.main}`,
    rule: (c) => bars('When the ceiling cuts in', [50000, 100000, 150000, 200000].map((w) => { const y = 25, g = Math.round((w * GRATUITY_DATA.daysPerYear.value * y) / GRATUITY_DATA.daysInMonth.value), x = c.at({ wage: w, years: y }); return { name: `${rs(w)} basic`, value: g, shown: g > GRATUITY_DATA.ceiling.value ? `${short(g)}, paid ${x.main}` : x.main, lit: g > GRATUITY_DATA.ceiling.value }; }), 'After 25 years of service. The law asks an employer for no more than the ceiling; an employer may choose to pay more.', { value: GRATUITY_DATA.ceiling.value, shown: `The ceiling, ${short(GRATUITY_DATA.ceiling.value)}` }),
    faqs: (c) => [
      { q: 'How much gratuity is due after 5 years?', a: `On a last basic pay of ${rs(c.v.wage!)} a month, ${c.at({ years: 5 }).main} after 5 years: 15 days' pay for each year, with a month counted as 26 days. On ₹30,000 it is ${c.at({ years: 5, wage: 30000 }).main}. Allowances other than dearness allowance are left out of the pay used.` },
      { q: 'Is gratuity paid after 4 years and 8 months?', a: `Not to a regular employee as a rule: the Code asks for five years of continuous service, except on death or disablement. It has its own way of counting a year as continuous, so ask the employer how the last year was counted. A fixed-term employee needs only one year.` },
      { q: 'Is gratuity part of CTC?', a: `Many employers count it: about ${pct((GRATUITY_DATA.daysPerYear.value / GRATUITY_DATA.daysInMonth.value / 12) * 100)} of basic pay each year is shown in the CTC but not paid with the salary. It is paid only on leaving, if the service is long enough. The <a href="/salary-calculator/">CTC to in-hand calculator</a> takes it out of the monthly figure.` },
      { q: 'What is the maximum gratuity?', a: `${short(GRATUITY_DATA.ceiling.value)} is the most the law requires an employer to pay. On a basic pay of ₹1 lakh it is reached after about ${Math.ceil(GRATUITY_DATA.ceiling.value / ((100000 * 15) / 26))} years of service. An employer's own scheme may pay more. How much of a payment is free of tax is a separate rule, not worked on this page.` },
    ],
  },
};

