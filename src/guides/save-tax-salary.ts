/** What still cuts the tax on a salary when the new regime is the default: the employer's NPS, the relief just above the rebate limit, and the ceiling on what an employer
 * puts away. Slabs, the rebate itself and how to choose a regime are the other guide's (tax-regimes.ts); this one links to it. Every figure is asked of
 * engine/employer-nps.ts, engine/income-tax.ts and engine/salary.ts. */
import EPF from '../../engine/data/epf.json';
import NPS from '../../engine/data/nps.json';
import { NPS_CEILING, employerNps, nilWithNps, npsPct } from '../../engine/employer-nps';
import { breakEven, nilUpTo, rules, slabsOf, taxFor, CESS_PCT } from '../../engine/income-tax';
import { inHand, usual } from '../../engine/salary';
import { an, pct, rs, short } from '../kit/format';
import { RULES, guide, open, source, to } from './kit';
import type { Guide } from './types';

const N = rules('new'), O = rules('old'), OLD = RULES.tax.old, NEW_PCT = npsPct('new'), OLD_PCT = npsPct('old'), EXIT = NPS.sectors.other;
const free = N.rebate.incomeUpTo + N.standardDeduction, limit = short(N.rebate.incomeUpTo);
if (Math.abs(nilUpTo('new') - free) > 10 || NEW_PCT !== npsPct('new', 'government')) throw new Error('The new regime no longer allows one share of pay to every employer');
const plain = (n: number) => rs(n).slice(1), hundred = (n: number) => plain(Math.round(n / 100) * 100);
const tax = (salary: number) => taxFor('new', { salary, other: 0, age: 0, deductions: 0 }).tax, needed = (salary: number) => breakEven({ salary, other: 0, age: 0, deductions: 0 });
const LOW = 40, HIGH = 50, at = (salary: number, basicPct = HIGH, otherFunds = 0) => employerNps({ salary, basicPct, regime: 'new', otherFunds });
const LEVELS = [1200000, 1500000, 2000000, 3000000, 5000000, 10000000], NEAR = [1300000, 1350000, 1400000, 1500000];
const c30 = at(3000000), c12 = tax(1200000), c135 = at(1350000), crore = at(10000000);
if (c12 !== 0 || needed(1200000) !== undefined || c135.after !== 0) throw new Error('The cases near the rebate limit no longer say what the words say');
/** The highest salary the contribution takes to no tax, to the ₹10,000 below. */
const nil = (basicPct: number) => short(Math.floor(nilWithNps(basicPct) / 10000) * 10000);
const top = slabsOf('new', 0).at(-1)![1]!, pf = EPF.employerPct.value, both = pf + NEW_PCT, ceilingBasic = Math.floor((NPS_CEILING / both) * 100 / 1000) * 1000, pfLeast = (EPF.wageCeilingMonth.value * 12 * pf) / 100;
const PAID = [3000000, 5000000, 6000000, 10000000].map((s) => { const own = (s * HIGH * pf) / 1e4; return { s, own, x: at(s, HIGH, own) }; }), last = PAID.at(-1)!;
if (PAID[1]!.x.excess || !last.x.excess) throw new Error('The ceiling no longer falls between ₹50 lakh and ₹1 crore');
/** Old regime, private employer: the same contribution is allowed at the smaller share. */
const old30 = needed(3000000)!, claims = OLD.savings.value + OLD.homeInterest.value + OLD.health.value + OLD.npsMore.value;
if (!(claims < old30)) throw new Error('The usual old-regime claims now beat the new regime at ₹30 lakh');
const ten = inHand(usual(1000000))!;
const FY = 'FY 2026-27';

export const SAVE_TAX: Guide = {
  slug: 'how-to-save-tax-on-salary-fy-2026-27',
  name: 'How to save tax on salary',
  h1: 'How to save tax on salary in FY 2026-27, from ₹12 lakh to ₹1 crore',
  title: 'How to Save Tax on Salary in FY 2026-27: ₹12L to ₹1 Cr',
  description: `In the new regime, employer NPS of ${NEW_PCT}% of basic pay saves ${rs(c30.saved)} on a ₹30 lakh salary in ${FY}. Tax and savings worked from ₹12 lakh to ₹1 crore.`,
  lede: 'Employer NPS, marginal relief, the ₹7.5 lakh limit and old-regime deductions, worked at six salaries.',
  summary: `A salary of up to ${short(free)} pays no income tax in the new regime, if you have no other income. The ${rs(N.standardDeduction)} standard deduction brings it down to ${limit} of taxable income, and a rebate cancels the tax at that level.

On a higher salary, the main way to reduce new-regime tax is to have your employer pay a part of the salary into your NPS account.

- Employer NPS: Up to ${NEW_PCT}% of basic pay and dearness allowance is deducted from your taxable salary. This applies to private and government employees.
- Usual deductions: PPF, ELSS, life insurance, health insurance, HRA and interest on your own home’s loan do not reduce new-regime tax.
- Old regime: It costs less only if you have large deductions to claim.

NPS money is meant for retirement and cannot be freely withdrawn. Choose it because you want a pension fund, and count the tax saved as an added benefit.`,
  sections: [
    { id: 'what-counts', jump: 'Deductions', h2: 'Which deductions work in the new regime', blocks: [
      `Many tax-saving articles list 80C, 80D and HRA. Those are old-regime deductions. The new regime applies unless you opt out, and it has lower rates in exchange for giving up most deductions. An ELSS fund or an insurance policy bought in March does not reduce new-regime tax.`,
      { table: { caption: `Salary deductions in each regime, ${FY}`, head: ['Item', 'New regime', 'Old regime'], rows: [
        ['Standard deduction', rs(N.standardDeduction), rs(O.standardDeduction)],
        ['Employer’s NPS contribution', `${NEW_PCT}% of basic and DA`, `${OLD_PCT}%, or ${npsPct('old', 'government')}% for government staff`],
        ['Your own NPS deposit', 'Not allowed', `Up to ${rs(OLD.npsMore.value)}`],
        ['PPF, ELSS, life insurance (80C)', 'Not allowed', `Up to ${short(OLD.savings.value)}`],
        ['Health insurance premium (80D)', 'Not allowed', `Up to ${rs(OLD.health.value)}; ${rs(OLD.health.senior)} for a senior citizen`],
        ['House rent allowance', 'Fully taxable', 'Exempt within limits'],
        ['Home loan interest, own home', 'Not allowed', `Up to ${short(OLD.homeInterest.value)}`],
        ['Home loan interest, let-out home', 'Against its rent only', 'Allowed'],
      ] } },
      `The slabs, the rebate and the way to choose a regime are in our guide to the ${guide('new-vs-old-tax-regime-fy-2026-27', 'new and old tax regimes')}.`,
    ] },
    { id: 'employer-nps', jump: 'Employer NPS', h2: `How employer NPS reduces tax`, blocks: [
      `Section 124 of the Income-tax Act, 2025 (earlier section 80CCD(2)) lets you deduct what your employer pays into your NPS account. For a private employee the limit is ${OLD_PCT}% of salary, which here means basic pay plus dearness allowance. For anyone taxed in the new regime, under section 202(1), the Act raises it:`,
      { quote: RULES.tax.employerNps },
      `Only the employer’s contribution qualifies. If you transfer the same money yourself, the new regime gives no deduction. Take a salary of ₹30 lakh with basic pay of ${short(c30.basic)}:`,
      { steps: [
        `<b>The employer pays ${short(c30.nps)} into NPS.</b> This is ${NEW_PCT}% of ${short(c30.basic)}. It comes out of your ₹30 lakh, so it costs the employer nothing extra.`,
        `<b>Your taxable salary falls by ${short(c30.nps)}.</b> At ₹30 lakh, that part of your income is taxed at ${top}%, plus ${CESS_PCT}% cess.`,
        `<b>You save ${rs(c30.saved)} in tax.</b> The year’s tax falls from ${rs(c30.before)} to ${rs(c30.after)}.`,
        `<b>Your in-hand pay falls by ${rs(c30.lessInHand)} for the year.</b> This is the ${rs(c30.nps)} paid into NPS less the ${rs(c30.saved)} of tax saved.`,
      ] },
      `The money stays in your NPS account. A private employee can exit after ${NPS.exit.afterYears} years or at age ${NPS.exit.orAtAge}. If the fund is then above ${short(EXIT.middleBandUpTo)}, at least ${EXIT.minAnnuityPct}% of it must buy a pension, and that pension is taxed as income.`,
    ] },
    { id: 'by-salary', jump: '₹12L to ₹1 Cr', h2: 'Tax and savings from ₹12 lakh to ₹1 crore', blocks: [
      `Each saving is for a full year of employer NPS at ${NEW_PCT}%, with basic pay at ${LOW}% and at ${HIGH}% of salary. The last column is what the old regime would need in deductions to match the new regime without NPS.`,
      { table: { caption: `New-regime tax and what reduces it, ${FY}`, head: ['Salary', 'New-regime tax (₹)', `NPS saving, basic ${LOW}% (₹)`, `NPS saving, basic ${HIGH}% (₹)`, 'Old-regime deductions needed (₹)'],
        rows: LEVELS.map((s) => { const n = needed(s); return [short(s), tax(s) ? plain(tax(s)) : '0', at(s, LOW).saved ? plain(at(s, LOW).saved) : '0', at(s).saved ? plain(at(s).saved) : '0', n === undefined ? 'No amount' : hundred(n)]; }),
        note: `Salary is the yearly amount before the standard deduction, without the employer’s provident fund share or gratuity, so it is lower than CTC. Below age 60, with no other income. Tax includes ${CESS_PCT}% cess and any surcharge. The savings assume that the employer’s contributions stay within ${short(NPS_CEILING)} per year. Deductions needed are to the nearest ₹100, on top of the ${rs(O.standardDeduction)} standard deduction.` } },
      `At ₹12 lakh, new-regime tax is already zero, so no old-regime deduction can improve on it. From ₹30 lakh, the old regime needs about ${short(Math.round(old30 / 1000) * 1000)}. The usual claims of ${short(OLD.savings.value)} under 80C, ${short(OLD.homeInterest.value)} of home loan interest, ${rs(OLD.health.value)} of health insurance and ${rs(OLD.npsMore.value)} of your own NPS add up to ${short(claims)}. You would still need a large ${to('hra-calculator', 'HRA exemption')}.`,
      `Check your own salary in the ${open('income-tax-calculator', { salary: 3000000 }, 'income tax calculator')}. For monthly pay after tax and provident fund, see ${to('12-lpa-in-hand-salary', '12 LPA')}, ${to('20-lpa-in-hand-salary', '20 LPA')} and ${to('30-lpa-in-hand-salary', '30 LPA')}. The surcharge on higher salaries is worked out in ${to('income-tax-on-1-crore-salary', 'income tax on ₹1 crore')}.`,
    ] },
    { id: 'just-above', jump: `Just above ${short(free)}`, h2: `Salaries just above ${short(free)}`, blocks: [
      `Employer NPS saves the most, for its size, on a salary just above ${short(free)}. The ${rs(N.standardDeduction)} standard deduction brings ${short(free)} down to ${limit} of taxable income, and a rebate cancels the tax up to that point. Marginal relief then limits the tax to the income above ${limit}, plus cess. So if NPS brings your taxable income back to ${limit}, you pay no tax at all.`,
      { table: { caption: `Employer NPS at ${NEW_PCT}%, basic pay at ${HIGH}% of salary`, head: ['Salary', 'Tax without NPS (₹)', 'NPS contribution (₹)', 'Tax with NPS (₹)', 'Fall in yearly in-hand pay (₹)'],
        rows: NEAR.map((s) => { const x = at(s); return [short(s), plain(x.before), plain(x.nps), x.after ? plain(x.after) : '0', plain(x.lessInHand)]; }) } },
      `At ${short(1350000)}, ${rs(c135.nps)} goes into NPS and your yearly in-hand pay falls by only ${rs(c135.lessInHand)}, because ${rs(c135.saved)} would have been paid as tax. A full ${NEW_PCT}% contribution brings the tax to zero up to a salary of about ${nil(HIGH)} if basic pay is ${HIGH}% of it, and about ${nil(LOW)} if it is ${LOW}%.`,
    ] },
    { id: 'ceiling', jump: '₹7.5 lakh limit', h2: 'The ₹7.5 lakh limit on employer contributions', blocks: [
      `Your employer’s contributions to provident fund, NPS and superannuation are not taxed up to ${short(NPS_CEILING)} per year in total. The part above this is added to your salary under section 17(1)(h), and so is the yearly growth on that part.`,
      { table: { caption: `Employer contributions with basic pay at ${HIGH}% of salary`, head: ['Salary', `Provident fund, ${pf}% (₹)`, `NPS, ${NEW_PCT}% (₹)`, 'Total (₹)', `Taxed, above ${short(NPS_CEILING)} (₹)`],
        rows: PAID.map(({ s, own, x }) => [short(s), plain(own), plain(x.nps), plain(own + x.nps), x.excess ? plain(x.excess) : '0']), note: 'Provident fund is taken on full basic pay and is over and above the salary shown.' } },
      `Provident fund at ${pf}% and NPS at ${NEW_PCT}% together take ${both}% of basic pay, so they cross the limit once basic pay is above about ${short(ceilingBasic)} per year. At ₹1 crore, ${short(last.x.excess)} of the contributions is taxed, and NPS saves ${rs(last.x.saved)} instead of ${rs(crore.saved)}.`,
      `If your employer pays provident fund only on the ${rs(EPF.wageCeilingMonth.value)} per month wage ceiling, its share is ${rs(pfLeast)} per year and leaves far more room for NPS.`,
    ] },
    { id: 'steps', jump: 'Steps', h2: `Steps to reduce tax before 31 March 2027`, blocks: [
      { steps: [
        'Find your yearly basic pay and dearness allowance on your salary slip.',
        `Ask your employer whether it offers corporate NPS, and from which month it can start. The deduction is for the amount it pays into your account by 31 March 2027.`,
        `Add its provident fund, NPS and superannuation contributions, and keep the total within ${short(NPS_CEILING)}.`,
        `Compare your old-regime deductions with the table for your salary. If they are lower, stay in the new regime.`,
        `Work out your new monthly pay in the ${to('salary-calculator', 'in-hand salary calculator')} before you agree to the change.`,
      ] },
      `Group health insurance paid by your employer for you and your family is not added to your taxable salary in either regime. If you have let out a home, the interest on its loan can be deducted from its rent, but a loss from it cannot reduce the tax on your salary in the new regime.`,
    ] },
  ],
  faqs: [
    { q: 'How can I save tax on a ₹12 lakh salary?', a: `You do not need to. In the new regime, the ${rs(N.standardDeduction)} standard deduction brings a ₹12 lakh salary to a taxable income of ${short(1200000 - N.standardDeduction)}, and the rebate cancels all the tax up to ${limit}. Tax-saving investments would not lower it further, so invest for your goals and not for the deduction.` },
    { q: 'How can I save tax on a ₹30 lakh salary?', a: `Ask your employer to pay ${NEW_PCT}% of your basic pay into NPS. With basic pay at half of your salary, that is ${short(c30.nps)} per year and it saves ${rs(c30.saved)} in the new regime. The old regime costs less only if your other deductions come to more than about ${short(Math.round(old30 / 1000) * 1000)}.` },
    { q: 'How much income tax is payable on a ₹1 crore salary?', a: `The tax is ${rs(crore.before)} in the new regime, including the ${pct(N.surcharge[0]![1]!)} surcharge and ${CESS_PCT}% cess. If basic pay is half of the salary and the employer’s contributions stay within ${short(NPS_CEILING)}, ${NEW_PCT}% employer NPS reduces it by ${rs(crore.saved)}, to ${rs(crore.after)}.` },
    { q: 'What is the in-hand salary for a ₹10 lakh package?', a: `About ${rs(ten.inHandMonth)} per month, with no income tax in the new regime. This assumes basic pay at half of the package, and ${pct(pf)} of basic paid into provident fund by you and by your employer. The package also includes gratuity, which is paid when you leave. The ${to('10-lpa-in-hand-salary', '10 LPA page')} shows each deduction.` },
    { q: `Can a private employee claim ${NEW_PCT}% employer NPS?`, a: `Yes, in the new regime. Section 124(2) raises the private employee’s limit from ${OLD_PCT}% to ${NEW_PCT}% of basic pay and dearness allowance when tax is worked out under section 202(1). In the old regime, a private employee can deduct only ${OLD_PCT}%, while a central or state government employee can deduct ${npsPct('old', 'government')}%.` },
    { q: `Does my own ${rs(OLD.npsMore.value)} NPS deposit save tax in the new regime?`, a: `No. The deduction for ${an(rs(OLD.npsMore.value))} deposit of your own, now section 124(3) and earlier section 80CCD(1B), is allowed only in the old regime. In the new regime, only the employer’s contribution is deducted, so ask your employer to make the payment as part of your salary structure.` },
  ],
  related: ['income-tax-calculator', 'salary-calculator', 'hra-calculator', 'nps-calculator'],
  sources: [source('act', '2027-01-01'), source('finance')],
  also: ['save tax', 'save tax 30 lakh', 'save tax on 12 lakh salary', 'tax saving new regime', 'employer nps', '80ccd(2)', 'section 124', 'corporate nps', 'income tax on 1 crore', 'reduce tax on salary'],
  published: '2027-01-01', checked: '2027-01-01',
};
