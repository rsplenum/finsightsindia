import { emiLoan } from '../../engine/loans';
import { payDown, clears } from '../../engine/loan-cases';
import { LTV, FOIR, rbiCeiling } from '../../engine/home-loan';
import RBI from '../../engine/data/loans.json';
import SAVINGS_TAX from '../../engine/data/savings-tax.json';
import { pct, rs, short, span, yrs } from '../kit/format';
import type { Words } from './types';
import { bands, bars, stacks, timeline } from './visuals';

/** RBI's rule that an individual's floating-rate loan may be prepaid free of charge. */
const PREPAY = { label: 'RBI, Commercial Banks: Responsible Business Conduct Directions, 2025, paragraphs 352 and 353(1)', href: RBI.prepaymentCharges.url, date: RBI.prepaymentCharges.read };
const ACT = (d: string) => ({ label: 'Income-tax Act, 2025', href: SAVINGS_TAX.homeLoanInterest.url, date: d });
/** One EMI and another, parted into interest and loan: the engine's own rows. */
function emiParts(amount: number, ratePct: number, months: number, name = 'EMI') {
  const rows = emiLoan({ amount, ratePct, months })!.rows, mid = Math.floor(rows.length / 2);
  const over = rows.findIndex((r) => r.principal > r.interest);
  const row = (i: number) => ({ name: `${name} ${i + 1}`, parts: [{ value: rows[i]!.principal, shown: rs(rows[i]!.principal) }, { value: rows[i]!.interest, shown: rs(rows[i]!.interest) }] });
  return { rows: [row(0), row(mid), row(rows.length - 2)], over: over + 1, count: rows.length };
}
const EMI = ['EMI = P × r × (1 + r)<sup>n</sup> ÷ ((1 + r)<sup>n</sup> − 1)'];
const EMI_WHERE: [string, string][] = [['P', 'loan amount'], ['r', 'monthly rate (annual rate ÷ 12)'], ['n', 'number of months']];
const monthly = (rate: number) => `${+(rate / 12).toFixed(4)}%`;
const LOAN_KEY = ['Principal', 'Interest'];

export const LOANS: Record<string, Words> = {
  'emi-calculator': {
    formula: EMI, where: EMI_WHERE,
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const p = emiParts(c.v.amount!, c.v.rate!, c.v.years! * 12); return stacks('How each EMI splits over time', p.rows, LOAN_KEY, p.over > 1 ? `Principal overtakes interest only at EMI ${p.over} of ${p.count}.` : 'Principal takes the larger share from the first EMI.'); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹10 lakh loan for 5 years?', a: `At ${pct(c.v.rate!)} a year, a ₹10 lakh loan over 5 years has an EMI of ${c.at({ amount: 1000000, years: 5 }).main}, and the interest comes to ${c.at({ amount: 1000000, years: 5 }).fig('Total interest')}. If the bank charges 10% instead, the EMI is ${c.at({ amount: 1000000, years: 5, rate: 10 }).main}.` },
      { q: 'How much does the EMI rise if the rate goes up by 1%?', a: `On ${short(c.v.amount!)} over ${yrs(c.v.years!)}, a 1% rise from ${pct(c.v.rate!)} to ${pct(c.v.rate! + 1)} takes the EMI from ${c.main} to ${c.at({ rate: c.v.rate! + 1 }).main}. Total interest goes from ${c.fig('Total interest')} to ${c.at({ rate: c.v.rate! + 1 }).fig('Total interest')}. Longer tenures are more sensitive to rate changes.` },
      { q: 'Is it better to take a 15-year loan or a 20-year loan?', a: `A 15-year loan costs less overall but has a higher EMI. On ${short(c.v.amount!)} at ${pct(c.v.rate!)} the EMI is ${c.at({ years: 15 }).main} against ${c.at({ years: 20 }).main}, and the interest ${c.at({ years: 15 }).fig('Total interest')} against ${c.at({ years: 20 }).fig('Total interest')}. Choose the shorter tenure if the EMI is comfortable.` },
      { q: 'Why is my bank\'s EMI slightly different from this one?', a: 'Rounding is the usual reason. This calculator rounds the EMI up to the next rupee, while a lender may round to the nearest rupee or to ₹10. The interest also changes if the first EMI falls sooner or later than one month after disbursement.' },
      { q: 'What happens if I miss an EMI?', a: 'The interest for that month still accrues, so your outstanding balance is higher than the schedule shows, and the lender may add penal charges. A missed EMI is also reported to credit bureaus and can lower your credit score. Contact the lender before the due date if you expect a delay.' },
    ],
  },
  'home-loan-emi-calculator': {
    formula: EMI, where: EMI_WHERE,
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const t = [10, 15, 20, 30].map((y) => ({ y, i: emiLoan({ amount: c.v.amount!, ratePct: c.v.rate!, months: y * 12 })! })); return bars('Total interest by tenure', t.map(({ y, i }) => ({ name: yrs(y), value: i.interest, shown: `${short(i.interest)} interest`, lit: y === c.v.years })), `${short(c.v.amount!)} at ${pct(c.v.rate!)}. A tenure 3 times longer costs ${(t[3]!.i.interest / t[0]!.i.interest).toFixed(1)} times the interest.`, { value: c.v.amount!, shown: `Loan amount, ${short(c.v.amount!)}` }); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹30 lakh home loan for 20 years?', a: `At ${pct(c.v.rate!)} a year, a ₹30 lakh home loan over 20 years has an EMI of ${c.at({ amount: 3000000, years: 20 }).main} and total interest of ${c.at({ amount: 3000000, years: 20 }).fig('Total interest')}. At 9% the EMI is ${c.at({ amount: 3000000, years: 20, rate: 9 }).main}. The rate you are offered depends on your credit score, income and lender.` },
      { q: 'What salary is needed for a ₹50 lakh home loan?', a: (() => { const e = Number(c.at({ amount: 5000000 }).main.replace(/[^\d]/g, '')); return `About ${rs(Math.ceil((e * 100) / FOIR.value / 1000) * 1000)} a month in hand, if the lender allows ${FOIR.value}% of income for EMIs. The EMI on ₹50 lakh over ${yrs(c.v.years!)} at ${pct(c.v.rate!)} is ${rs(e)}. Use the <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a> to check your own salary and lender limit.`; })() },
      { q: 'How much home loan interest can be deducted from income tax?', a: `Up to ${rs(SAVINGS_TAX.homeLoanInterest.max)} a year on a self-occupied home, and only in the old tax regime. Section 22 of the Income-tax Act, 2025 sets the limit, and section 202 removes the deduction in the new regime. The home must be bought or built within five years of the loan.` },
      { q: 'Do banks charge a prepayment penalty on home loans?', a: 'Not on a floating-rate loan given to an individual for a purpose other than business: RBI\'s directions bar a commercial bank from charging for part or full prepayment. A fixed-rate loan, or a loan from a lender those directions do not cover, may carry a charge written in the agreement.' },
    ],
    law: [ACT('2026-12-27')],
  },
  'car-loan-emi-calculator': {
    formula: ['Loan = on-road price − down payment', ...EMI], where: EMI_WHERE,
    proof: (c) => `${rs(c.v.price!)} − ${rs(c.v.down!)} = ${rs(c.v.price! - c.v.down!)}; at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const loan = c.v.price! - c.v.down!; const left = [3, 5, 7].map((y) => ({ y, s: emiLoan({ amount: loan, ratePct: c.v.rate!, months: y * 12 })! })); return bars('Loan outstanding when the car is 3 years old', left.map(({ y, s }) => { const o = s.rows[35]?.closing ?? 0; return { name: `${y}-year loan`, value: o, shown: o ? short(o) : 'Nothing', lit: y === c.v.years }; }), 'If the car is sold or written off then, this amount goes to the lender first.'); },
    faqs: (c) => [
      { q: 'What is the EMI on an ₹8 lakh car loan for 5 years?', a: `At ${pct(c.v.rate!)} a year, an ₹8 lakh car loan over 5 years has an EMI of ${c.at({ price: 800000, down: 0 }).main} and costs ${c.at({ price: 800000, down: 0 }).fig('Total interest')} in interest. Over 7 years the EMI falls to ${c.at({ price: 800000, down: 0, years: 7 }).main} and the interest rises to ${c.at({ price: 800000, down: 0, years: 7 }).fig('Total interest')}.` },
      { q: 'How much does a bigger down payment save on a car loan?', a: `Paying ₹1 lakh more upfront on a ${short(c.v.price!)} car lowers the EMI from ${c.main} to ${c.at({ down: c.v.down! + 100000 }).main} and the interest from ${c.fig('Total interest')} to ${c.at({ down: c.v.down! + 100000 }).fig('Total interest')}. It also keeps the outstanding loan below the resale value of the car.` },
      { q: 'Is a car loan cheaper than a personal loan?', a: `Usually yes, because the car is security for the lender. ${short(c.v.price! - c.v.down!)} over ${yrs(c.v.years!)} at ${pct(c.v.rate!)} has an EMI of ${c.main}; as a personal loan at 13% it is ${c.of('personal-loan-emi-calculator', { amount: c.v.price! - c.v.down!, years: c.v.years! }).main}. Enter the rates you are quoted to compare.` },
      { q: 'Can I foreclose a car loan early?', a: 'Yes, though a charge may apply. RBI bars commercial banks from charging an individual for early closure of a floating-rate loan taken for a purpose other than business. Many car loans are fixed-rate, which that rule does not cover, so check the foreclosure charge in the agreement before signing.' },
    ],
    law: [PREPAY],
  },
  'personal-loan-emi-calculator': {
    formula: [...EMI, 'Amount credited = P × (1 − fee)'], where: [...EMI_WHERE, ['fee', 'processing fee, as a % of the loan']],
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month, with ${c.fig('Amount credited')} credited`,
    rule: (c) => { return bars(`A ${pct(c.v.fee!)} fee costs more on a short loan`, [1, 2, 3, 5].map((y) => { const shown = c.at({ years: y }).fig('APR with fee'); return { name: yrs(y), value: parseFloat(shown), shown: `${shown} a year`, lit: y === c.v.years }; }), `APR by tenure at the same ${pct(c.v.rate!)} rate. The fee is paid once, so a longer tenure spreads it out.`, { value: c.v.rate!, shown: `Interest rate, ${pct(c.v.rate!)}` }); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹2 lakh personal loan for 3 years?', a: `At ${pct(c.v.rate!)} a year, a ₹2 lakh personal loan over 3 years has an EMI of ${c.at({ amount: 200000 }).main} and costs ${c.at({ amount: 200000 }).fig('Total interest')} in interest. After a ${pct(c.v.fee!)} processing fee, ${c.at({ amount: 200000 }).fig('Amount credited')} is credited to your account.` },
      { q: 'What is the APR on a personal loan?', a: `The annual percentage rate is the yearly cost of the loan with fees included. ${short(c.v.amount!)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} with a ${pct(c.v.fee!)} fee has an APR of ${c.fig('APR with fee')}. RBI requires banks to show it in the Key Facts Statement before you sign.` },
      { q: 'Should I take a personal loan to pay off a credit card?', a: `It can cut your interest sharply. ₹1 lakh on a card at 3.5% a month, repaid at ₹5,000 a month, costs ${c.of('credit-card-interest-calculator').fig('Total interest')} in interest. The same ₹1 lakh as a personal loan at ${pct(c.v.rate!)} over 3 years costs ${c.at({ amount: 100000 }).fig('Total interest')}, provided you stop new spending on the card.` },
      { q: 'Does a longer personal loan cost much more?', a: `Yes. The EMI falls but the total interest rises. ${short(c.v.amount!)} at ${pct(c.v.rate!)} is ${c.main} a month over ${yrs(c.v.years!)} with ${c.fig('Total interest')} of interest. Over 5 years it is ${c.at({ years: 5 }).main} a month with ${c.at({ years: 5 }).fig('Total interest')}. Choose the shortest tenure you can afford.` },
    ],
  },
  'education-loan-emi-calculator': {
    formula: ['P = loan + moratorium interest', ...EMI], where: [['P', 'loan outstanding when EMIs start'], ['r', 'monthly rate (annual rate ÷ 12)'], ['n', 'number of EMIs']],
    proof: (c) => `${rs(c.v.amount!)} + ${c.fig('Interest in moratorium')} = ${c.fig('Loan when')}; over ${c.v.repay! * 12} months at ${monthly(c.v.rate!)} = ${c.main} a month`,
    rule: (c) => { const wait = c.v.course! * 12 + c.v.grace!; return timeline('Interest builds up before the first EMI', wait + c.v.repay! * 12, [{ at: 0, when: 'Day 1', says: 'Interest starts' }, { at: c.v.course! * 12, when: `Year ${c.v.course}`, says: 'Course ends' }, { at: wait, when: `Year ${wait / 12}`, says: `${c.fig('Loan when')} outstanding, EMIs start`, lit: true }, { at: wait + c.v.repay! * 12, when: `Year ${wait / 12 + c.v.repay!}`, says: 'Loan closed' }], `On ${short(c.v.amount!)}, ${c.fig('Interest in moratorium')} of interest builds up before the first EMI.`); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹10 lakh education loan?', a: `At ${pct(c.v.rate!)}, with a ${c.v.course}-year course and EMIs over ${yrs(c.v.repay!)}, a ₹10 lakh education loan has an EMI of ${c.at({ amount: 1000000 }).main}. By then the loan has grown to ${c.at({ amount: 1000000 }).fig('Loan when')}, because interest during the course and moratorium is added to it.` },
      { q: 'Does paying interest during the course lower the EMI?', a: `Yes. If you pay the interest monthly during the course, the loan stays at ${short(c.v.amount!)} and the EMI is ${c.at({ how: 2 }).main} instead of ${c.main}. Total interest falls from ${c.fig('Total interest')} to ${c.at({ how: 2 }).fig('Total interest')}. Even small part-payments in these years help.` },
      { q: 'Is education loan interest deductible from income tax?', a: `Yes, in the old tax regime, with no upper limit on the amount. Section 129 of the Income-tax Act, 2025 allows the interest paid in the first year of repayment and the ${SAVINGS_TAX.educationLoan.yearsAfterFirst} years after it. The loan must come from a bank or an approved institution. The new regime does not allow it.` },
      { q: 'What is the repayment period of an education loan?', a: `It is the tenure agreed with the lender, counted from the first EMI and not from the day of disbursement. Over ${yrs(c.v.repay!)} the EMI here is ${c.main}; over 10 years it drops to ${c.at({ repay: 10 }).main}, but total interest rises from ${c.fig('Total interest')} to ${c.at({ repay: 10 }).fig('Total interest')}.` },
    ],
    law: [ACT('2026-12-27')],
  },
  'credit-card-interest-calculator': {
    formula: ['Interest = balance × monthly rate', 'Next balance = balance + interest − payment'], where: [['balance', 'amount outstanding on the card'], ['monthly rate', 'the rate on your statement'], ['payment', 'the amount paid that month']],
    proof: (c) => `Month 1: ${rs(c.v.balance!)} × ${pct(c.v.rate!)} = ${rs((c.v.balance! * c.v.rate!) / 100)}; ${rs(c.v.balance!)} + ${rs((c.v.balance! * c.v.rate!) / 100)} − ${rs(c.v.pay!)} = ${rs(c.v.balance! + (c.v.balance! * c.v.rate!) / 100 - c.v.pay!)}`,
    rule: (c) => { const min = payDown({ balance: c.v.balance!, ratePct: c.v.rate! * 12, minPct: c.v.min!, floor: c.v.floor! }), rows = [{ name: 'Minimum due only', p: min }, ...[5000, 10000].map((p) => ({ name: `${rs(p)} a month`, p: payDown({ balance: c.v.balance!, ratePct: c.v.rate! * 12, payment: p }) }))]; return bars('Interest until the balance is zero', rows.map((x) => { if (!clears(x.p)) throw new Error('never clears'); return { name: x.name, value: x.p.interest, shown: `${short(x.p.interest)} in ${span(x.p.months)}`, lit: x.name !== 'Minimum due only' && x.name.startsWith(rs(c.v.pay!)) }; }), 'The minimum due is a % of the balance, so it falls as the balance falls.', { value: c.v.balance!, shown: `Card balance, ${short(c.v.balance!)}` }); },
    faqs: (c) => [
      { q: 'How much interest does ₹50,000 on a credit card cost?', a: `At ${pct(c.v.rate!)} a month, the first month's interest on ₹50,000 is ${rs((50000 * c.v.rate!) / 100)}. If you pay ₹5,000 a month and stop new spending, it clears in ${c.at({ balance: 50000 }).main} and costs ${c.at({ balance: 50000 }).fig('Total interest')} in interest, before GST and any late fee.` },
      { q: 'Is 3.5% a month the same as 42% a year?', a: `No, not on an unpaid balance. Interest is charged on earlier interest, so 3.5% a month compounds to ${c.at({ rate: 3.5 }).fig('Effective yearly rate')} a year, not 42%. The gap widens with the rate: 2% a month is 24% as a simple figure and ${c.at({ rate: 2 }).fig('Effective yearly rate')} compounded.` },
      { q: 'What happens if I pay only the minimum due?', a: `You avoid a late fee, but the balance barely falls. ${short(c.v.balance!)} at ${pct(c.v.rate!)} a month takes ${c.at({ mode: 0 }).main} to clear on a minimum of ${pct(c.v.min!)}, and costs ${c.at({ mode: 0 }).fig('Total interest')} in interest. New purchases also lose the interest-free period until you clear the balance.` },
      { q: 'How can I clear my credit card balance faster?', a: `Pay a fixed amount instead of the minimum due, and stop new spending on that card. Raising the payment on ${short(c.v.balance!)} from ${rs(c.v.pay!)} to ₹10,000 a month cuts the time from ${c.main} to ${c.at({ pay: 10000 }).main}, and the interest from ${c.fig('Total interest')} to ${c.at({ pay: 10000 }).fig('Total interest')}.` },
    ],
  },
  'flat-vs-reducing-rate-calculator': {
    formula: ['EMI = (P + P × f × t) ÷ n', 'Reducing rate = the r at which n EMIs repay P'], where: [['P', 'loan amount'], ['f', 'flat rate a year'], ['t', 'tenure in years'], ['n', 'number of months'], ['r', 'rate on the outstanding balance']],
    proof: (c) => `(${rs(c.v.amount!)} + ${c.fig('Flat-rate interest')}) ÷ ${c.v.years! * 12} = ${c.fig('Monthly EMI')} a month, equal to ${c.main} reducing`,
    rule: (c) => { return bars('Flat rate vs reducing rate', [5, 8, 10, 12].map((x) => { const shown = c.at({ flat: x }).main; return { name: `${pct(x)} flat`, value: parseFloat(shown), shown: `${shown} reducing`, lit: x === c.v.flat }; }), `Over ${yrs(c.v.years!)}. A flat rate charges interest on principal you have already repaid, so the true rate is close to double.`); },
    faqs: (c) => [
      { q: 'What is a 7% flat rate as a reducing rate?', a: `Over ${yrs(c.v.years!)}, 7% flat equals ${c.at({ flat: 7 }).main} a year on a reducing balance. Over 5 years it is ${c.at({ flat: 7, years: 5 }).main}. The conversion depends on the tenure, so always compare two loans over the same number of months.` },
      { q: 'Is there a quick way to convert a flat rate?', a: `Multiply it by about 1.8 for a rough answer. At ${pct(c.v.flat!)} flat over ${yrs(c.v.years!)} that gives ${pct(c.v.flat! * 1.8)}, against an exact ${c.main}. The shortcut fails at high rates and long tenures: 15% flat over 5 years is ${c.at({ flat: 15, years: 5 }).main}, not ${pct(15 * 1.8)}.` },
      { q: 'Is an 8% flat car loan cheaper than a 13% bank loan?', a: `No. Over 5 years, 8% flat works out to ${c.at({ flat: 8, years: 5 }).main} a year on a reducing balance, which is costlier than 13%. Compare the EMIs for the same amount and tenure: the lower EMI is the cheaper loan, whatever rate is advertised.` },
      { q: 'Do I save interest by closing a flat-rate loan early?', a: 'Usually less than on a reducing-balance loan. The interest is fixed on day one for the full tenure, so any rebate on foreclosure depends on the agreement. Ask the lender for a written foreclosure schedule before you sign.' },
    ],
  },
  'loan-amount-calculator': {
    formula: ['P = EMI × ((1 + r)<sup>n</sup> − 1) ÷ (r × (1 + r)<sup>n</sup>)'], where: [['P', 'maximum loan amount'], ['r', 'monthly rate (annual rate ÷ 12)'], ['n', 'number of months']],
    proof: (c) => `${rs(c.v.emi!)} a month at ${monthly(c.v.rate!)} for ${c.v.years! * 12} months = a loan of ${rs(c.r.split![0]!.value)}`,
    rule: (c) => bars(`Maximum loan on a ${rs(c.v.emi!)} EMI`, [10, 15, 20, 25, 30].map((y) => { const x = c.at({ years: y }); return { name: yrs(y), value: x.r.split![0]!.value, shown: `${x.main} loan`, lit: y === c.v.years }; }), `At ${pct(c.v.rate!)}. Each extra 5 years adds less to the loan than the 5 years before.`),
    faqs: (c) => [
      { q: 'How much loan can I get for an EMI of ₹20,000?', a: `At ${pct(c.v.rate!)} a year, ₹20,000 a month supports a loan of ${c.at({ emi: 20000 }).main} over 20 years, ${c.at({ emi: 20000, years: 15 }).main} over 15 and ${c.at({ emi: 20000, years: 30 }).main} over 30. What a lender sanctions also depends on your income, credit score and, for a home, its price.` },
      { q: 'How much EMI is safe on my salary?', a: `Many lenders cap total EMIs at about ${FOIR.value}% of in-hand income, and some at less. On ₹60,000 in hand, that is ${rs((60000 * FOIR.value) / 100)} for all your EMIs together. If you pay rent or school fees, or your income is irregular, stay well below the limit.` },
      { q: 'How much more can I borrow if the rate falls by 1%?', a: `If the rate falls from ${pct(c.v.rate!)} to ${pct(c.v.rate! - 1)}, the maximum loan on a ${rs(c.v.emi!)} EMI over ${yrs(c.v.years!)} rises from ${c.main} to ${c.at({ rate: c.v.rate! - 1 }).main}. The EMI stays the same, but less of it goes to interest and more to principal.` },
      { q: 'What is the EMI on a ₹40 lakh loan?', a: `${c.of('emi-calculator', { amount: 4000000, rate: c.v.rate!, years: c.v.years! }).main} a month at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}. If you already know the loan amount and need the EMI, use the <a href="/emi-calculator/">EMI calculator</a>, which also shows the outstanding balance at the end of every year.` },
    ],
  },
  'loan-balance-transfer-calculator': {
    formula: ['Net savings = (current EMI − new EMI) × months left − costs', 'Break-even month = costs ÷ (current EMI − new EMI)'], where: [['current EMI', 'on the outstanding loan at the current rate'], ['new EMI', 'on the same loan and tenure at the new rate'], ['costs', 'processing fee and other transfer costs']],
    proof: (c) => `${c.fig('Current EMI')} − ${c.fig('New EMI')} a month, for ${c.v.left} months, less ${rs(c.v.fees!)}: about ${c.main} net savings`,
    rule: (c) => { const gaps = [0.25, 0.5, 0.75, 1]; return bars('EMI saving by rate cut', gaps.map((g) => { const x = c.at({ next: c.v.old! - g }); const saves = !/Net loss/.test(x.r.headline.label); const now = Number(x.fig('Current EMI').replace(/\D/g, '')), then = Number(x.fig('New EMI').replace(/\D/g, '')); return { name: `${g}% lower`, value: Math.max(0, now - then), shown: `${rs(now - then)} a month${saves ? '' : ', net loss after costs'}`, lit: c.v.old! - g === c.v.next }; }), `On ${short(c.v.owed!)} with ${yrs(c.v.left! / 12)} left. Transfer costs of ${rs(c.v.fees!)} are paid upfront.`); },
    faqs: (c) => [
      { q: 'Is a balance transfer worth it for 0.5% less?', a: `Usually yes, on a large loan with many years left. Moving ${short(c.v.owed!)} with ${yrs(c.v.left! / 12)} left from ${pct(c.v.old!)} to ${pct(c.v.old! - 0.5)}, saves ${c.at({ next: c.v.old! - 0.5 }).main} after ${rs(c.v.fees!)} of costs. With only 5 years left, the same transfer saves ${c.at({ next: c.v.old! - 0.5, left: 60 }).main}.` },
      { q: 'What are the charges for a home loan balance transfer?', a: 'You pay a processing fee to the new lender, legal and valuation charges and, in some states, stamp duty on the new mortgage. The ₹25,000 shown here is only an example. Ask the new lender for a written list of all charges and enter the total.' },
      { q: 'Should I transfer my loan or ask my bank to reduce the rate?', a: `Ask your bank first. Many banks reduce the rate on an existing loan for a conversion fee, which costs less than a transfer. If both offer ${pct(c.v.next!)}, the lower fee wins: with ₹5,000 of costs instead of ${rs(c.v.fees!)}, the net saving here is ${c.at({ fees: 5000 }).main}.` },
      { q: 'When does a balance transfer stop making sense?', a: `When the interest saved over the remaining tenure is less than the transfer costs. Most of a loan's interest is paid in the early years. With 2 years left on ${short(c.v.owed!)}, going from ${pct(c.v.old!)} to ${pct(c.v.next!)} saves ${c.at({ left: 24 }).main} after costs, against ${c.main} with ${yrs(c.v.left! / 12)} left.` },
    ],
  },
  'loan-prepayment-calculator': {
    formula: ['New balance = outstanding balance − prepayment', 'Interest saved = interest without prepayment − interest with it'], where: [['outstanding balance', 'after the EMI you choose'], ['prepayment', 'paid along with that EMI'], ['interest', 'charged monthly on the reducing balance']],
    proof: (c) => `${short(c.v.lump!)} paid with EMI ${c.v.at} saves ${c.main}: ${c.fig('Saved per')} for each ₹1`,
    rule: (c) => bars('Prepay early: savings per ₹1', [1, 3, 5, 10, 15].map((y) => { const x = c.at({ at: y * 12 }); const n = x.fig('Saved per'); return { name: `End of year ${y}`, value: parseFloat(n.replace(/[^\d.]/g, '')), shown: `${n} saved`, lit: y * 12 === c.v.at }; }), `${short(c.v.lump!)} prepaid on a ${short(c.v.amount!)} loan at ${pct(c.v.rate!)}, with the same EMI.`),
    faqs: (c) => [
      { q: 'How much does prepaying ₹1 lakh save on a home loan?', a: `On ${short(c.v.amount!)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}, ₹1 lakh paid with EMI ${c.v.at} saves ${c.at({ lump: 100000 }).main} of interest and shortens the loan by ${c.at({ lump: 100000 }).fig('Tenure reduced')}, with the same EMI. Paid at the end of year 10, it saves only ${c.at({ lump: 100000, at: 120 }).main}.` },
      { q: 'Should I reduce the EMI or the tenure after a prepayment?', a: `Reduce the tenure if you can afford the current EMI. Here it saves ${c.main}, against ${c.at({ then: 0 }).main} with a lower EMI. A lower EMI helps only if your monthly budget is tight. Tell the lender which option you want when you prepay, because defaults differ.` },
      { q: 'Are there prepayment charges on a loan?', a: 'Not on a floating-rate loan from a commercial bank to an individual for a purpose other than business, under RBI\'s directions. Fixed-rate loans, and loans from lenders outside those directions, may carry a charge. Check the loan agreement and the Key Facts Statement.' },
      { q: 'Should I use my emergency fund to prepay a loan?', a: 'No. Money paid into a loan is not available if you lose your job or face a medical bill, and a new loan may cost more. Keep a few months of expenses and EMIs in savings first, and prepay only from the surplus.' },
    ],
    law: [PREPAY],
  },
  'prepay-or-invest-calculator': {
    formula: ['If you prepay = freed EMIs + returns on them', 'If you invest = lump sum + returns − tax on gains'], where: [['freed EMIs', 'EMIs no longer due after the loan closes early'], ['returns', 'at your expected rate, until the loan\'s original end date']],
    proof: (c) => `At ${pct(c.v.ret!)}: prepaying leaves ${c.fig('If you prepay')}, investing grows to ${c.fig('If you invest')}. Break-even at ${c.main} a year`,
    rule: (c) => bars('Break-even return by tax on gains', [0, 12.5, 20, 30].map((t) => { const x = c.at({ tax: t }).main; return { name: `${pct(t)} tax`, value: parseFloat(x), shown: `${x} a year`, lit: t === c.v.tax }; }), 'Interest saved is not taxed, but investment gains may be. Higher tax raises the return you need.', { value: c.v.rate!, shown: `Loan rate, ${pct(c.v.rate!)}` }),
    faqs: (c) => [
      { q: 'Should I prepay my home loan or put the money in a SIP?', a: `Compare your loan rate with the return you expect after tax. Against a loan at ${pct(c.v.rate!)}, investing has to earn more than ${c.main} a year with no tax, or ${c.at({ tax: 12.5 }).main} if gains are taxed at 12.5%. Prepayment savings are certain; market returns are not.` },
      { q: 'Is an FD better than prepaying a home loan?', a: `Rarely. FD interest is taxed at your slab rate, so the FD has to pay well above your loan rate. Against a ${pct(c.v.rate!)} loan with 30% tax on interest, it must earn ${c.at({ tax: 30 }).main} a year, and few FDs pay more than a home loan costs.` },
      { q: 'What if I invest and the return is only 8%?', a: `Then prepaying wins in this example. At 8% a year, ${short(c.v.lump!)} invested grows to ${c.at({ ret: 8 }).fig('If you invest')} at the end of the loan, and prepaying leaves ${c.at({ ret: 8 }).fig('If you prepay')}. At 12% it is ${c.at({ ret: 12 }).fig('If you invest')} against ${c.at({ ret: 12 }).fig('If you prepay')}.` },
      { q: 'Can I prepay and invest at the same time?', a: 'Yes, and splitting the money is a sensible middle path. The part you prepay saves interest at the loan rate for certain, while the part you invest stays available for emergencies. The break-even return is nearly the same for a smaller amount.' },
    ],
  },
  'home-loan-eligibility-calculator': {
    formula: ['Eligible loan = lowest of the three limits', 'Income limit = (income × FOIR − existing EMIs) × loan per ₹1 of EMI', 'RBI LTV limit = home price × 90%, 80% or 75%', 'Shortfall = (home price − down payment) − eligible loan'], where: [['FOIR', 'share of income allowed for all EMIs'], ['LTV', 'loan-to-value ratio, set by RBI'], ['loan per ₹1', 'loan repaid by each rupee of EMI at your rate and tenure']],
    proof: (c) => `${rs(c.v.salary!)} × ${pct(c.v.foir!)} = ${rs((c.v.salary! * c.v.foir!) / 100)} of EMI capacity, which supports ${c.main}. Required: ${c.fig('Loan required')}. Shortfall: ${c.fig('Eligibility shortfall')}`,
    rule: (c) => { const b = LTV.bands; return bands('RBI LTV limit by loan size', b.map((x, i) => ({ says: `${x.pct}%`, to: x.upTo ?? 15000000, name: x.upTo ? (i ? `to ${short(x.upTo)}` : `Loan up to ${short(x.upTo)}`) : `Above ${short(b[i - 1]!.upTo!)}` })), 'RBI caps the loan as a % of the home price. You pay the rest, plus stamp duty and registration, from your own funds.', { from: 'split:0', at: c.r.split![0]!.value, label: 'Your loan' }); },
    faqs: (c) => [
      { q: 'How much home loan can I get on a ₹1 lakh salary?', a: `About ${c.at({ salary: 100000, value: 9000000, down: 2250000 }).main} on ₹1 lakh a month in hand, at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} and ${pct(c.v.foir!)} FOIR. Any existing EMIs reduce this amount. The home price must also be high enough for RBI's LTV limit to allow the full loan.` },
      { q: 'Is home loan eligibility based on CTC or in-hand salary?', a: `Most lenders use the in-hand salary, because EMIs are paid from it. CTC includes the employer's PF contribution and gratuity, which are not monthly cash. A CTC of ₹12 lakh gives about ${c.of('salary-calculator', { ctc: 1200000 }).main} a month in hand. Check yours with the <a href="/salary-calculator/">CTC to in-hand calculator</a>.` },
      { q: 'What is FOIR in a home loan?', a: `FOIR, the fixed obligation to income ratio, is the share of your monthly income a lender allows for all EMIs together. No RBI rule fixes it. On ${rs(c.v.salary!)} a month, the income limit is ${c.at({ foir: 40 }).main} at 40% FOIR and ${c.at({ foir: 60 }).main} at 60%.` },
      { q: 'How much down payment is needed for a ₹50 lakh home?', a: `At least ${short(5000000 - rbiCeiling(5000000).amount)}. RBI allows a loan of up to ${rbiCeiling(5000000).pct}% of the price for loans above ₹30 lakh and up to ₹75 lakh, so ${short(rbiCeiling(5000000).amount)} at most here. Keep extra funds for stamp duty and registration, which are not counted in the home price for this limit.` },
      { q: 'Can rental income increase home loan eligibility?', a: `Yes, with many lenders. Expected rent of ₹20,000 a month from this property, counted at ${pct(c.v.rentPct!)}, raises the income limit here from ${c.main} to ${c.at({ rent: 20000 }).main}. Lenders usually ask for a rent assessment by their valuer and set their own share.` },
    ],
  },
};
