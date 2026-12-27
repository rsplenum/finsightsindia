import { emiLoan, payDown, clears } from '../../engine/loans';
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
const EMI_WHERE: [string, string][] = [['P', 'the loan'], ['r', 'the yearly rate ÷ 12'], ['n', 'the number of months']];
const monthly = (rate: number) => `${+(rate / 12).toFixed(4)}%`;
const LOAN_KEY = ['Repays the loan', 'Interest'];

export const LOANS: Record<string, Words> = {
  'emi-calculator': {
    formula: EMI, where: EMI_WHERE,
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const p = emiParts(c.v.amount!, c.v.rate!, c.v.years! * 12); return stacks('The same EMI, spent differently', p.rows, LOAN_KEY, p.over > 1 ? `The loan's share passes the interest only at EMI ${p.over} of ${p.count}.` : 'The loan takes the larger share from the first EMI.'); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹10 lakh loan for 5 years?', a: `At ${pct(c.v.rate!)} a year, a ₹10 lakh loan over 5 years has an EMI of ${c.at({ amount: 1000000, years: 5 }).main}, and the interest comes to ${c.at({ amount: 1000000, years: 5 }).fig('Total interest')}. At 10% the EMI is ${c.at({ amount: 1000000, years: 5, rate: 10 }).main}: each rate gives its own figure.` },
      { q: 'How much does the EMI rise if the rate goes up by 1%?', a: `On ${short(c.v.amount!)} over ${yrs(c.v.years!)}, one point more, from ${pct(c.v.rate!)} to ${pct(c.v.rate! + 1)}, lifts the EMI from ${c.main} to ${c.at({ rate: c.v.rate! + 1 }).main}. Total interest goes from ${c.fig('Total interest')} to ${c.at({ rate: c.v.rate! + 1 }).fig('Total interest')}. A longer loan feels a change of rate more.` },
      { q: 'Is it better to take a 15-year loan or a 20-year loan?', a: `The 15-year loan costs less in all and more each month. On ${short(c.v.amount!)} at ${pct(c.v.rate!)} the EMI is ${c.at({ years: 15 }).main} against ${c.at({ years: 20 }).main}, and the interest ${c.at({ years: 15 }).fig('Total interest')} against ${c.at({ years: 20 }).fig('Total interest')}. Take the shorter one if the monthly amount is comfortable.` },
      { q: 'Why is the bank\'s EMI a rupee or two different from this one?', a: 'Lenders round differently. This page rounds the EMI up to the next rupee and lets the last EMI absorb what is left; a lender may round to the nearest rupee or to ₹10. A first instalment due sooner or later than a month after payout also changes the interest.' },
      { q: 'Does a missed EMI change the loan?', a: 'Yes. The interest for that month is still charged and stays on the loan, so more is owed than the schedule shows, and the lender may add a penal charge. The missed payment is also reported to credit bureaus. This page assumes every EMI is paid on time.' },
    ],
  },
  'home-loan-emi-calculator': {
    formula: EMI, where: EMI_WHERE,
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const t = [10, 15, 20, 30].map((y) => ({ y, i: emiLoan({ amount: c.v.amount!, ratePct: c.v.rate!, months: y * 12 })! })); return bars('What the tenure costs', t.map(({ y, i }) => ({ name: yrs(y), value: i.interest, shown: `${short(i.interest)} interest`, lit: y === c.v.years })), `The same ${short(c.v.amount!)} loan at ${pct(c.v.rate!)}. Three times the years, ${(t[3]!.i.interest / t[0]!.i.interest).toFixed(1)} times the interest.`, { value: c.v.amount!, shown: `The loan itself, ${short(c.v.amount!)}` }); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹30 lakh home loan for 20 years?', a: `At ${pct(c.v.rate!)} a year, a ₹30 lakh home loan over 20 years has an EMI of ${c.at({ amount: 3000000, years: 20 }).main} and ${c.at({ amount: 3000000, years: 20 }).fig('Total interest')} of interest. At 9% the EMI is ${c.at({ amount: 3000000, years: 20, rate: 9 }).main}. The rate a lender offers depends on the borrower.` },
      { q: 'What salary is needed for a ₹50 lakh home loan?', a: (() => { const e = Number(c.at({ amount: 5000000 }).main.replace(/[^\d]/g, '')); return `About ${rs(Math.ceil((e * 100) / FOIR.value / 1000) * 1000)} a month in hand, if EMIs may take ${FOIR.value}% of it: the EMI on ₹50 lakh over ${yrs(c.v.years!)} at ${pct(c.v.rate!)} is ${rs(e)}. Lenders set their own share. The <a href="/home-loan-eligibility-calculator/">home loan eligibility calculator</a> works any salary.`; })() },
      { q: 'How much home loan interest can be deducted from income tax?', a: `Up to ${rs(SAVINGS_TAX.homeLoanInterest.max)} a year on a home the owner lives in, and only in the old regime: section 22 of the Income-tax Act, 2025 sets the limit and section 202 takes the deduction away in the new regime. The home must be bought or built within five years of the loan.` },
      { q: 'Can a bank charge for prepaying a home loan?', a: 'Not on a floating-rate loan given to an individual for a purpose other than business: RBI\'s directions bar a commercial bank from charging for part or full prepayment. A fixed-rate loan, or a loan from a lender those directions do not cover, may carry a charge written in the agreement.' },
    ],
    law: [ACT('2026-12-27')],
  },
  'car-loan-emi-calculator': {
    formula: ['Loan = on-road price − down payment', ...EMI], where: EMI_WHERE,
    proof: (c) => `${rs(c.v.price!)} − ${rs(c.v.down!)} = ${rs(c.v.price! - c.v.down!)}; at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month`,
    rule: (c) => { const loan = c.v.price! - c.v.down!; const left = [3, 5, 7].map((y) => ({ y, s: emiLoan({ amount: loan, ratePct: c.v.rate!, months: y * 12 })! })); return bars('Still owed when the car is 3 years old', left.map(({ y, s }) => { const o = s.rows[35]?.closing ?? 0; return { name: `${y}-year loan`, value: o, shown: o ? short(o) : 'Nothing', lit: y === c.v.years }; }), 'If the car is sold or written off then, the lender is paid this much first.'); },
    faqs: (c) => [
      { q: 'What is the EMI on an ₹8 lakh car loan for 5 years?', a: `At ${pct(c.v.rate!)} a year, an ₹8 lakh car loan over 5 years has an EMI of ${c.at({ price: 800000, down: 0 }).main} and costs ${c.at({ price: 800000, down: 0 }).fig('Total interest')} in interest. Over 7 years the EMI falls to ${c.at({ price: 800000, down: 0, years: 7 }).main} and the interest rises to ${c.at({ price: 800000, down: 0, years: 7 }).fig('Total interest')}.` },
      { q: 'How much does a bigger down payment save on a car loan?', a: `Putting ₹1 lakh more down on this ${short(c.v.price!)} car lowers the EMI from ${c.main} to ${c.at({ down: c.v.down! + 100000 }).main} and the interest from ${c.fig('Total interest')} to ${c.at({ down: c.v.down! + 100000 }).fig('Total interest')}. It also means less is owed than the car would sell for, sooner.` },
      { q: 'Is a car loan cheaper than a personal loan?', a: `Usually, because the car is security for the lender. ${short(c.v.price! - c.v.down!)} over ${yrs(c.v.years!)} at ${pct(c.v.rate!)} has an EMI of ${c.main}; as a personal loan at 13% it is ${c.of('personal-loan-emi-calculator', { amount: c.v.price! - c.v.down!, years: c.v.years! }).main}. Type both quoted rates to compare your own.` },
      { q: 'Can a car loan be closed early?', a: 'Yes, though a charge may apply. RBI bars commercial banks from charging an individual for early closure of a floating-rate loan taken for a purpose other than business. Many car loans carry a fixed rate, which that rule does not cover, so read the closure charge in the agreement before signing.' },
    ],
    law: [PREPAY],
  },
  'personal-loan-emi-calculator': {
    formula: [...EMI, 'Reaches you = P × (1 − fee)'], where: [...EMI_WHERE, ['fee', 'the processing fee, as a share of the loan']],
    proof: (c) => `${rs(c.v.amount!)} at ${monthly(c.v.rate!)} a month over ${c.v.years! * 12} months = ${c.main} a month, on ${c.fig('Reaches your account')} received`,
    rule: (c) => { return bars(`A ${pct(c.v.fee!)} fee weighs more on a short loan`, [1, 2, 3, 5].map((y) => { const shown = c.at({ years: y }).fig('Yearly cost'); return { name: yrs(y), value: parseFloat(shown), shown: `${shown} a year`, lit: y === c.v.years }; }), `The stated rate is ${pct(c.v.rate!)} in every row. The fee is paid once and spread over the months of the loan.`, { value: c.v.rate!, shown: `The rate quoted, ${pct(c.v.rate!)}` }); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹2 lakh personal loan for 3 years?', a: `At ${pct(c.v.rate!)} a year, a ₹2 lakh personal loan over 3 years has an EMI of ${c.at({ amount: 200000 }).main} and costs ${c.at({ amount: 200000 }).fig('Total interest')} in interest. With a ${pct(c.v.fee!)} fee taken out first, ${c.at({ amount: 200000 }).fig('Reaches your account')} reaches the borrower's account.` },
      { q: 'What does a personal loan really cost once the fee is counted?', a: `More than its stated rate. ${short(c.v.amount!)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} with a ${pct(c.v.fee!)} fee costs ${c.fig('Yearly cost')} a year. RBI calls this figure the annual percentage rate and requires a bank to show it in the Key Facts Statement before the borrower signs.` },
      { q: 'Should a personal loan be used to clear a credit card?', a: `It can cut the cost sharply. ₹1 lakh on a card at 3.5% a month, paid off at ₹5,000 a month, costs ${c.of('credit-card-interest-calculator').fig('Total interest')} in interest. The same ₹1 lakh as a personal loan at ${pct(c.v.rate!)} over 3 years costs ${c.at({ amount: 100000 }).fig('Total interest')}, provided nothing new is spent on the card.` },
      { q: 'Does a longer personal loan cost much more?', a: `The EMI falls and the interest grows. ${short(c.v.amount!)} at ${pct(c.v.rate!)} is ${c.main} a month over ${yrs(c.v.years!)} with ${c.fig('Total interest')} of interest; over 5 years it is ${c.at({ years: 5 }).main} a month with ${c.at({ years: 5 }).fig('Total interest')}. Choose the shortest tenure the budget can carry.` },
    ],
  },
  'education-loan-emi-calculator': {
    formula: ['Owed = loan + interest of the study years', ...EMI], where: [['P', 'what is owed when the EMIs start'], ['r', 'the yearly rate ÷ 12'], ['n', 'the months of EMIs']],
    proof: (c) => `${rs(c.v.amount!)} + ${c.fig('Interest added')} = ${c.fig('Owed when')}; over ${c.v.repay! * 12} months at ${monthly(c.v.rate!)} = ${c.main} a month`,
    rule: (c) => { const wait = c.v.course! * 12 + c.v.grace!; return timeline('Interest runs before the first EMI', wait + c.v.repay! * 12, [{ at: 0, when: 'Day one', says: 'Interest starts' }, { at: c.v.course! * 12, when: `Year ${c.v.course}`, says: 'The course ends' }, { at: wait, when: `Year ${wait / 12}`, says: `${c.fig('Owed when')} owed, EMIs start`, lit: true }, { at: wait + c.v.repay! * 12, when: `Year ${wait / 12 + c.v.repay!}`, says: 'Nothing owed' }], `On ${short(c.v.amount!)}, ${c.fig('Interest added')} builds up while no EMI is asked for.`); },
    faqs: (c) => [
      { q: 'What is the EMI on a ₹10 lakh education loan?', a: `At ${pct(c.v.rate!)}, with a ${c.v.course}-year course and EMIs over ${yrs(c.v.repay!)}, a ₹10 lakh education loan has an EMI of ${c.at({ amount: 1000000 }).main}. By the first EMI ${c.at({ amount: 1000000 }).fig('Owed when')} is owed, because the study years' interest has been added to the loan.` },
      { q: 'Does paying interest during the course lower the EMI?', a: `Yes. If the interest is paid each month during the course, the loan stays at ${short(c.v.amount!)} and the EMI is ${c.at({ how: 2 }).main} instead of ${c.main}. Total interest falls from ${c.fig('Total interest')} to ${c.at({ how: 2 }).fig('Total interest')}. Even part-payments in these years help.` },
      { q: 'Is education loan interest deductible from income tax?', a: `Yes, in the old regime and with no upper limit on the amount: section 129 of the Income-tax Act, 2025 allows the interest paid in the first year of repayment and the ${SAVINGS_TAX.educationLoan.yearsAfterFirst} years after it. The loan must come from a bank or an approved institution. The new regime does not allow it.` },
      { q: 'How long does an education loan take to repay?', a: `As long as the tenure agreed, counted from the first EMI and not from the day of borrowing. Over ${yrs(c.v.repay!)} the EMI here is ${c.main}; over 10 years it is ${c.at({ repay: 10 }).main}, with interest of ${c.at({ repay: 10 }).fig('Total interest')} instead of ${c.fig('Total interest')}.` },
    ],
    law: [ACT('2026-12-27')],
  },
  'credit-card-interest-calculator': {
    formula: ['Interest = balance × monthly rate', 'Next balance = balance + interest − payment'], where: [['balance', 'what is still owed on the card'], ['monthly rate', 'the rate on the statement'], ['payment', 'what is paid that month']],
    proof: (c) => `Month 1: ${rs(c.v.balance!)} × ${pct(c.v.rate!)} = ${rs((c.v.balance! * c.v.rate!) / 100)}; ${rs(c.v.balance!)} + ${rs((c.v.balance! * c.v.rate!) / 100)} − ${rs(c.v.pay!)} = ${rs(c.v.balance! + (c.v.balance! * c.v.rate!) / 100 - c.v.pay!)}`,
    rule: (c) => { const min = payDown({ balance: c.v.balance!, ratePct: c.v.rate! * 12, minPct: c.v.min!, floor: c.v.floor! }), rows = [{ name: 'Minimum due only', p: min }, ...[5000, 10000].map((p) => ({ name: `${rs(p)} a month`, p: payDown({ balance: c.v.balance!, ratePct: c.v.rate! * 12, payment: p }) }))]; return bars('Interest paid before the card is clear', rows.map((x) => { if (!clears(x.p)) throw new Error('never clears'); return { name: x.name, value: x.p.interest, shown: `${short(x.p.interest)} in ${span(x.p.months)}`, lit: x.name !== 'Minimum due only' && x.name.startsWith(rs(c.v.pay!)) }; }), 'The minimum is a share of the balance, so it shrinks as the balance does.', { value: c.v.balance!, shown: `The balance itself, ${short(c.v.balance!)}` }); },
    faqs: (c) => [
      { q: 'How much interest does ₹50,000 on a credit card cost?', a: `At ${pct(c.v.rate!)} a month, the first month's interest on ₹50,000 is ${rs((50000 * c.v.rate!) / 100)}. Paid off at ₹5,000 a month with nothing new spent, it clears in ${c.at({ balance: 50000 }).main} and costs ${c.at({ balance: 50000 }).fig('Total interest')} in interest, before GST and any late fee.` },
      { q: 'Is 3.5% a month the same as 42% a year?', a: `Only if each month's interest is paid as it falls. Left unpaid, the interest earns interest of its own, and 3.5% a month becomes ${c.at({ rate: 3.5 }).fig('Effective yearly rate')} over a year. The gap widens with the rate: 2% a month is 24% on paper and ${c.at({ rate: 2 }).fig('Effective yearly rate')} in fact.` },
      { q: 'What happens if only the minimum due is paid?', a: `The card stays in order but the debt barely moves. ${short(c.v.balance!)} at ${pct(c.v.rate!)} a month takes ${c.at({ mode: 0 }).main} to clear on a minimum of ${pct(c.v.min!)}, and costs ${c.at({ mode: 0 }).fig('Total interest')} in interest. New purchases also lose their interest-free days until the balance is cleared.` },
      { q: 'How can a card balance be cleared faster?', a: `Pay a fixed amount, not the minimum, and spend nothing new on that card. Raising the payment on ${short(c.v.balance!)} from ${rs(c.v.pay!)} to ₹10,000 a month brings the time down from ${c.main} to ${c.at({ pay: 10000 }).main}, and the interest from ${c.fig('Total interest')} to ${c.at({ pay: 10000 }).fig('Total interest')}.` },
    ],
  },
  'flat-vs-reducing-rate-calculator': {
    formula: ['Instalment = (P + P × f × t) ÷ n', 'Rate = the r at which n instalments repay P'], where: [['P', 'the loan'], ['f', 'the flat rate a year'], ['t', 'the years'], ['n', 'the number of months'], ['r', 'the rate on what is still owed']],
    proof: (c) => `(${rs(c.v.amount!)} + ${c.fig('Flat-rate interest')}) ÷ ${c.v.years! * 12} = ${c.fig('Instalment')} a month, which is ${c.main} on what is owed`,
    rule: (c) => { return bars('One quote, two scales', [5, 8, 10, 12].map((x) => { const shown = c.at({ flat: x }).main; return { name: `${pct(x)} flat`, value: parseFloat(shown), shown: `${shown} on what is owed`, lit: x === c.v.flat }; }), `Over ${yrs(c.v.years!)}. A flat rate charges for money already paid back, so its real size is close to double.`); },
    faqs: (c) => [
      { q: 'What is a 7% flat rate as a reducing rate?', a: `Over ${yrs(c.v.years!)}, 7% flat is the same as ${c.at({ flat: 7 }).main} a year on a reducing balance; over 5 years it is ${c.at({ flat: 7, years: 5 }).main}. The answer depends on the tenure, so the two figures always have to be worked for the same number of months.` },
      { q: 'Is there a quick way to convert a flat rate?', a: `Multiply it by about 1.8 for a rough answer. At ${pct(c.v.flat!)} flat over ${yrs(c.v.years!)} that gives ${pct(c.v.flat! * 1.8)}, against an exact ${c.main}. It drifts at high rates and long tenures: 15% flat over 5 years is ${c.at({ flat: 15, years: 5 }).main}, not ${pct(15 * 1.8)}.` },
      { q: 'Is an 8% flat car loan cheaper than a 13% bank loan?', a: `No. Over 5 years, 8% flat works out to ${c.at({ flat: 8, years: 5 }).main} a year on what is still owed, which is dearer than 13%. Compare the instalments for the same amount and months: the lower instalment is the cheaper loan, whatever each lender calls its rate.` },
      { q: 'Can a flat-rate loan be closed early to save interest?', a: 'Less than on a reducing-balance loan, as a rule. The interest was fixed on day one for the full tenure, so what is refunded on closing early depends on the agreement. Ask the lender for the amount to close at the end of a given month before signing, in writing.' },
    ],
  },
  'loan-amount-calculator': {
    formula: ['P = EMI × ((1 + r)<sup>n</sup> − 1) ÷ (r × (1 + r)<sup>n</sup>)'], where: [['P', 'the loan the EMI can repay'], ['r', 'the yearly rate ÷ 12'], ['n', 'the number of months']],
    proof: (c) => `${rs(c.v.emi!)} a month at ${monthly(c.v.rate!)} for ${c.v.years! * 12} months repays ${rs(c.r.split![0]!.value)}`,
    rule: (c) => bars(`What ${rs(c.v.emi!)} a month repays`, [10, 15, 20, 25, 30].map((y) => { const x = c.at({ years: y }); return { name: yrs(y), value: x.r.split![0]!.value, shown: `${x.main} loan`, lit: y === c.v.years }; }), `At ${pct(c.v.rate!)}. Each five years added buys less than the five before, while the EMI is paid for longer.`),
    faqs: (c) => [
      { q: 'How much loan can I get for an EMI of ₹20,000?', a: `At ${pct(c.v.rate!)} a year, ₹20,000 a month repays ${c.at({ emi: 20000 }).main} over 20 years, ${c.at({ emi: 20000, years: 15 }).main} over 15 and ${c.at({ emi: 20000, years: 30 }).main} over 30. That is what the EMI can carry; what a lender will give also depends on income and, for a home, its price.` },
      { q: 'How much EMI is safe on my salary?', a: `Many lenders let all EMIs together take about ${FOIR.value}% of the salary that reaches the bank, and some less. A borrower with rent, school fees or an uncertain income may want to stop well short of that. On ₹60,000 in hand, ${FOIR.value}% is ${rs((60000 * FOIR.value) / 100)} for every EMI added together.` },
      { q: 'How much does a lower rate add to the loan?', a: `One point less, from ${pct(c.v.rate!)} to ${pct(c.v.rate! - 1)}, raises the loan that ${rs(c.v.emi!)} a month repays over ${yrs(c.v.years!)} from ${c.main} to ${c.at({ rate: c.v.rate! - 1 }).main}. The EMI is the same; less of it goes to interest, so more of it can repay a loan.` },
      { q: 'What EMI goes with a loan of ₹40 lakh?', a: `${c.of('emi-calculator', { amount: 4000000, rate: c.v.rate!, years: c.v.years! }).main} a month at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}. That is this sum the other way round, from the loan to the EMI, and the <a href="/emi-calculator/">EMI calculator</a> works it for any amount, with the balance at the end of every year.` },
    ],
  },
  'loan-balance-transfer-calculator': {
    formula: ['Saved = (EMI now − new EMI) × months left − costs', 'Costs back in = costs ÷ (EMI now − new EMI)'], where: [['EMI now', 'on what is owed, at the present rate'], ['new EMI', 'on the same amount and months, at the new rate'], ['costs', 'fees and charges of the move']],
    proof: (c) => `${c.fig('EMI now')} − ${c.fig('EMI at the new rate')} a month, for ${c.v.left} months, less ${rs(c.v.fees!)}: about ${c.main} saved`,
    rule: (c) => { const gaps = [0.25, 0.5, 0.75, 1]; return bars('How far the rate has to fall', gaps.map((g) => { const x = c.at({ next: c.v.old! - g }); const saves = !/more than/.test(x.r.headline.label); const now = Number(x.fig('EMI now').replace(/\D/g, '')), then = Number(x.fig('EMI at').replace(/\D/g, '')); return { name: `${g} point${g === 1 ? '' : 's'} lower`, value: Math.max(0, now - then), shown: `${rs(now - then)} a month less${saves ? '' : ', but costs more in all'}`, lit: c.v.old! - g === c.v.next }; }), `On ${short(c.v.owed!)} with ${yrs(c.v.left! / 12)} left. The move costs ${rs(c.v.fees!)} before the first saving arrives.`); },
    faqs: (c) => [
      { q: 'Is a balance transfer worth it for 0.5% less?', a: `On a large loan with many years left, usually. ${short(c.v.owed!)} owed for ${yrs(c.v.left! / 12)}, moved from ${pct(c.v.old!)} to ${pct(c.v.old! - 0.5)}, saves ${c.at({ next: c.v.old! - 0.5 }).main} after ${rs(c.v.fees!)} of costs. With only 5 years left the same move saves ${c.at({ next: c.v.old! - 0.5, left: 60 }).main}.` },
      { q: 'What does moving a home loan cost?', a: 'A processing fee to the new lender, legal and valuation charges, and in some states stamp duty on the new mortgage papers. The page opens with ₹25,000 for all of them, which is an example. Ask the new lender for the full list in writing and type its total.' },
      { q: 'Should I transfer the loan or ask my bank to cut the rate?', a: `Ask first. A bank may lower the rate on the running loan for a conversion fee, which costs less than a move. If ${pct(c.v.next!)} is on offer from both, the smaller fee wins: at ₹5,000 of costs instead of ${rs(c.v.fees!)} the saving here is ${c.at({ fees: 5000 }).main}.` },
      { q: 'When is it too late to move a loan?', a: `When the interest still to come is less than the costs. Most of a loan's interest is charged in its early years. With 2 years left on ${short(c.v.owed!)}, going from ${pct(c.v.old!)} to ${pct(c.v.next!)} saves ${c.at({ left: 24 }).main} after costs, against ${c.main} with ${yrs(c.v.left! / 12)} left.` },
    ],
  },
  'loan-prepayment-calculator': {
    formula: ['Balance after = balance − lump sum', 'Saved = interest without it − interest with it'], where: [['balance', 'owed after the EMI you name'], ['lump sum', 'paid along with that EMI'], ['interest', 'every month left, on the balance that month']],
    proof: (c) => `${short(c.v.lump!)} paid with EMI ${c.v.at} saves ${c.main}: ${c.fig('Saved per')} for each ₹1`,
    rule: (c) => bars('The same lump sum, paid later', [1, 3, 5, 10, 15].map((y) => { const x = c.at({ at: y * 12 }); const n = x.fig('Saved per'); return { name: `End of year ${y}`, value: parseFloat(n.replace(/[^\d.]/g, '')), shown: `${n} saved per ₹1`, lit: y * 12 === c.v.at }; }), `${short(c.v.lump!)} into a ${short(c.v.amount!)} loan at ${pct(c.v.rate!)}, with the EMI kept as it was.`),
    faqs: (c) => [
      { q: 'How much does prepaying ₹1 lakh save on a home loan?', a: `On ${short(c.v.amount!)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}, ₹1 lakh paid with EMI ${c.v.at} saves ${c.at({ lump: 100000 }).main} of interest and ends the loan ${c.at({ lump: 100000 }).fig('Loan ends sooner')} sooner, if the EMI is kept as it was. Paid at the end of year 10 it saves ${c.at({ lump: 100000, at: 120 }).main}.` },
      { q: 'How much more does a shorter loan save than a smaller EMI?', a: `Here, ${c.main} against ${c.at({ then: 0 }).main}. Keeping the EMI and finishing sooner saves more because the money keeps working on the balance; a smaller EMI hands part of the gain back each month. Tell the lender which one you want when paying: the default may be the other.` },
      { q: 'Is there a charge for prepaying a loan?', a: 'Not for an individual\'s floating-rate loan from a commercial bank taken for a purpose other than business: RBI\'s directions rule it out. Fixed-rate loans, and loans from lenders outside those directions, may carry a charge. The agreement and the Key Facts Statement show it.' },
      { q: 'Should the emergency fund be used to prepay?', a: 'No. Money paid into a loan cannot be taken back when a job is lost or a hospital bill comes, and borrowing again may cost more. Keep some months of expenses and EMIs aside first, and prepay from what is left. The saving shown here is the same for any lump sum spared later that year.' },
    ],
    law: [PREPAY],
  },
  'prepay-or-invest-calculator': {
    formula: ['Prepaying leaves = freed EMIs, grown', 'Investing leaves = lump sum, grown − tax on the gain'], where: [['freed EMIs', 'the instalments no longer due once the loan ends early'], ['grown', 'at the return typed, to the loan\'s original last month']],
    proof: (c) => `At ${pct(c.v.ret!)}: prepaying leaves ${c.fig('Prepaying leaves')}, investing leaves ${c.fig('Investing leaves')}. Level at ${c.main} a year`,
    rule: (c) => bars('The return to beat, by the tax on gains', [0, 12.5, 20, 30].map((t) => { const x = c.at({ tax: t }).main; return { name: `${pct(t)} tax`, value: parseFloat(x), shown: `${x} a year`, lit: t === c.v.tax }; }), 'Interest saved is not taxed. Gains may be, and then investing starts behind.', { value: c.v.rate!, shown: `The loan's rate, ${pct(c.v.rate!)}` }),
    faqs: (c) => [
      { q: 'Should I prepay my home loan or put the money in a SIP?', a: `Compare the loan's rate with what the investment may earn after tax. Against a loan at ${pct(c.v.rate!)}, investing has to earn more than ${c.main} a year with no tax, or ${c.at({ tax: 12.5 }).main} if gains are taxed at 12.5%. Prepaying is certain; a market return is not.` },
      { q: 'Is an FD better than prepaying a home loan?', a: `Rarely. FD interest is taxed at the investor's slab rate, so a deposit has to pay more than the loan costs. Against ${pct(c.v.rate!)}, and with 30% tax on the gain, it would have to earn ${c.at({ tax: 30 }).main} a year. Few deposits pay that much more than a loan costs.` },
      { q: 'What if I invest and the return is only 8%?', a: `Then prepaying wins on the opening case. At 8% a year investing ${short(c.v.lump!)} leaves ${c.at({ ret: 8 }).fig('Investing leaves')} at the end of the loan, and prepaying leaves ${c.at({ ret: 8 }).fig('Prepaying leaves')}. At 12% it is ${c.at({ ret: 12 }).fig('Investing leaves')} against ${c.at({ ret: 12 }).fig('Prepaying leaves')}.` },
      { q: 'Can I do both, prepay and invest?', a: 'Yes, and splitting the money is a sound middle course. The part prepaid earns the loan\'s rate for certain and the part invested stays within reach. The answer for each part is the same as for the whole, since the return to beat does not depend on the size of the lump sum by much.' },
    ],
  },
  'home-loan-eligibility-calculator': {
    formula: ['Loan = the least of three', 'Salary: (salary × share − other EMIs) × loan per ₹1 of EMI', 'RBI: price × 90%, 80% or 75%', 'Cash: the loan your cash is the down payment for'], where: [['share', 'the part of in-hand pay all EMIs may take'], ['loan per ₹1', 'what each rupee of EMI repays at the rate and tenure']],
    proof: (c) => `${rs(c.v.salary!)} × ${pct(c.v.foir!)} = ${rs((c.v.salary! * c.v.foir!) / 100)} a month for EMIs, which repays ${c.main}`,
    rule: (c) => { const b = LTV.bands; return bands('How much of the price a bank may lend', b.map((x, i) => ({ says: `${x.pct}%`, to: x.upTo ?? 15000000, name: x.upTo ? (i ? `to ${short(x.upTo)}` : `Loan up to ${short(x.upTo)}`) : `Above ${short(b[i - 1]!.upTo!)}` })), 'RBI sets the share by the size of the loan. The part above the fill, and all stamp duty, is the buyer\'s own money.', { from: 'split:0', at: c.r.split![0]!.value, label: 'This loan' }); },
    faqs: (c) => [
      { q: 'How much home loan can I get on a ₹1 lakh salary?', a: `About ${c.at({ salary: 100000, value: 9000000, down: 2250000 }).main} on ₹1 lakh a month in hand, at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} with EMIs limited to ${pct(c.v.foir!)} of pay, if the home is costly enough and the down payment is ready. EMIs already being paid come out of that share first.` },
      { q: 'Is home loan eligibility worked on CTC or on in-hand salary?', a: `On what reaches the bank, in most lenders' practice, since EMIs are paid from that. A CTC includes the employer's PF and gratuity, which are not monthly cash. A CTC of ₹12 lakh is ${c.of('salary-calculator', { ctc: 1200000 }).main} a month in hand; the <a href="/salary-calculator/">CTC to in-hand calculator</a> gives yours.` },
      { q: 'What share of salary can go to a home loan EMI?', a: `No rule fixes it; this page takes ${pct(c.v.foir!)} of in-hand pay for all EMIs together and lets you change it. At 40% the loan on ${rs(c.v.salary!)} is ${c.at({ foir: 40 }).main}, and at 60% it is ${c.at({ foir: 60 }).main}. Lenders call it the fixed obligation to income ratio, or FOIR.` },
      { q: 'How much down payment is needed for a ₹50 lakh home?', a: `At least ${short(5000000 - rbiCeiling(5000000).amount)}. RBI lets a bank lend up to ${rbiCeiling(5000000).pct}% of the price for a loan above ₹30 lakh and up to ₹75 lakh, so ${short(rbiCeiling(5000000).amount)} at most. Stamp duty and registration come on top, from the buyer's own money, because the share is worked on the price alone.` },
      { q: 'Does a co-applicant raise the loan?', a: `Yes, where the lender adds the second income. Two in-hand salaries of ${rs(c.v.salary!)} count as ${rs(c.v.salary! * 2)}, and the salary limit doubles with them. RBI's limit on the price and the down payment do not change. Type the two salaries added together, and both people's EMIs under More options.` },
    ],
  },
};
