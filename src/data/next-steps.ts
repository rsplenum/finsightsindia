/** "Continue with these figures": the three calculators each page leads to, and the reader's own figures each is opened with.
 *
 * The same file runs when a page is built and in the browser, so a card's address, its question and its answer all follow
 * the boxes. Nothing is worked here. A step names a page and the boxes it sets there; the figure on the card is that page's
 * own answer to them, from its own `compute`. Where a step has to take something as given (a home's price, a share of
 * pay), the case is said in full on the card, in the other page's own words, and every figure can be changed there. */
import type { Result, Spec, Values } from '../kit/types';
import { rs, short } from '../kit/format';

export interface Step {
  to: string;
  /** What this step answers, with the reader's figure in it. */
  ask: string;
  set: Record<string, number | undefined>;
  /** The figure the card shows where it is not the page's headline. */
  show?: (r: Result, v: Values) => { label: string; value: string; unit?: string };
}
type Route = (v: Values, r: Result) => Step[];

/** Exact rupees from a figure as printed ("₹43,392"). One shortened to lakh or crore is not exact and gives nothing. */
export const exact = (shown: string) => (/^₹[\d,]+$/.test(shown) ? Number(shown.slice(1).replace(/,/g, '')) : undefined);
/** What a page's sum ends at, to the rupee: its headline where that is printed in full, else the last year of its chart. */
export const ends = (r: Result) => exact(r.headline.value) ?? Math.round((r.years?.rows.at(-1)?.parts ?? [0]).reduce((a, b) => a + b, 0));
const of = (r: Result, label: string) => exact(r.figures.find((f) => f.label.startsWith(label))?.value ?? '') ?? 0;
const up = (x: number, to: number) => Math.ceil(x / to - 1e-9) * to;
const within = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(x)));
const HOME_RATE = { lo: 5, hi: 20 };

/** A home with a quarter paid down: the least share RBI leaves to the buyer at any size of loan, so its limit never sets the case. */
const homeFor = (loan: number) => { const value = Math.max(500000, up(loan / 0.75, 100000)); return { value, down: Math.max(0, value - Math.floor(loan)) }; };
/** A home of ninety months' pay: large enough for the pay to set the loan at the page's own rate and share. */
const homeOn = (month: number) => { const value = Math.max(500000, up(month * 90, 100000)); return { value, down: up(value / 4, 1000) }; };

const salaryFor = (loan: number, emi: number, rate: number, years: number): Step => ({
  to: 'home-loan-eligibility-calculator', ask: `The salary that carries a ${short(loan)} home loan`,
  set: { salary: within(up(emi * 2, 1000), 10000, 1e7), ...homeFor(loan), rate: Math.min(HOME_RATE.hi, Math.max(HOME_RATE.lo, rate)), years: Math.min(30, years) },
  show: (_, v) => ({ label: 'In-hand salary needed, about', value: rs(v.salary!), unit: 'a month' }),
});
const loanOn = (month: number, ask: string, more: Values = {}): Step => { const salary = within(month, 10000, 1e7); return { to: 'home-loan-eligibility-calculator', ask, set: { salary, ...homeOn(salary), ...more } }; };
/** The home loan beside another EMI, on a salary five times that EMI: the case is said on the card. */
const besideEmi = (emi: number): Step => loanOn(up(emi * 5, 5000), `The home loan that fits beside this ${rs(emi)} EMI`, { other: within(emi, 0, 5e6) });
const prepay = (amount: number, rate: number, years: number): Step => {
  const at = Math.min(24, Math.max(1, years * 12 - 1)), lump = Math.max(1000, up(amount / 10, 1000));
  return { to: 'loan-prepayment-calculator', ask: `What paying ${short(lump)} early into this loan saves`, set: { amount, rate, years, lump, at } };
};
const asPersonal = (amount: number, ask: string, years = 3): Step => ({ to: 'personal-loan-emi-calculator', ask, set: { amount: within(amount, 10000, 1e7), years: Math.min(7, Math.max(1, years)) } });
const extras = (loan: number) => asPersonal(up(loan / 10, 10000), `Another tenth of the loan, ${short(Math.min(1e7, Math.max(10000, up(loan / 10, 10000))))}, as a personal loan`);
const homeEmi = (amount: number, rate: number, years: number, ask = `The EMI on a ${short(amount)} home loan`): Step => ({ to: 'home-loan-emi-calculator', ask, set: { amount, rate: Math.min(20, Math.max(5, rate)), years: Math.min(30, years) } });

const DRAW = 0.06; // the share of a corpus drawn in the first year: the SWP page's own opening case
const income = (corpus: number, ask = `A monthly income from ${short(corpus)}`): Step => { const c = Math.max(100000, corpus); return { to: 'swp-calculator', ask, set: { corpus: c, monthly: Math.max(500, Math.round((c * DRAW) / 12 / 100) * 100) } }; };
const enough = (corpus: number, years: number, rate?: number): Step => ({
  to: 'retirement-calculator', ask: `Set ${short(corpus)} beside what retirement needs in ${years} year${years === 1 ? '' : 's'}`,
  set: { yearsTo: Math.min(45, Math.max(1, years)), ...(rate === undefined ? {} : { before: Math.min(20, rate) }) },
  show: (r) => ({ label: r.figures[0]!.label, value: r.figures[0]!.value }),
});
const setAside = (sum: number, ask = `${short(sum)} put aside now, and what retirement still needs`): Step => ({ to: 'retirement-calculator', ask, set: { saved: sum } });
const halfPay = (month: number, ask = `Retiring on half of ${rs(month)} a month`): Step => ({ to: 'retirement-calculator', ask, set: { spend: Math.max(5000, up(month / 2, 1000)) } });
const buys = (amount: number, years: number, rate?: number): Step => ({ to: 'purchasing-power-calculator', ask: `What ${short(amount)} will buy in ${years} year${years === 1 ? '' : 's'}`, set: { amount, years: Math.min(60, Math.max(1, years)), ...(rate ? { rate } : {}) } });
const pomis = (sum: number): Step => { const amount = Math.max(1000, Math.floor(Math.min(sum, 900000) / 1000) * 1000); return { to: 'post-office-monthly-income-scheme-calculator', ask: `${short(amount)} in the post office Monthly Income Scheme`, set: { amount } }; };
const scss = (sum: number): Step => { const amount = Math.max(1000, Math.floor(Math.min(sum, 3000000) / 1000) * 1000); return { to: 'scss-calculator', ask: `${short(amount)} in the Senior Citizens' Savings Scheme`, set: { amount } }; };
const kvp = (sum: number): Step => { const amount = Math.max(1000, Math.floor(sum / 100) * 100); return { to: 'kisan-vikas-patra-calculator', ask: `${short(amount)} left to double in Kisan Vikas Patra`, set: { amount } }; };
const nsc = (sum: number): Step => { const amount = Math.max(1000, Math.floor(sum / 100) * 100); return { to: 'nsc-calculator', ask: `${short(amount)} in a National Savings Certificate`, set: { amount } }; };
const goal = (target: number, years: number, ask = `The SIP that reaches ${short(target)}`): Step => ({ to: 'sip-goal-calculator', ask, set: { target: within(target, 10000, 1e9), years: Math.min(40, Math.max(1, years)) } });
const sip = (monthly: number, years: number, ask = `${rs(monthly)} a month as a SIP`): Step => ({ to: 'sip-calculator', ask, set: { monthly: Math.max(100, Math.round(monthly)), years: Math.min(40, Math.max(1, years)) } });
const lump = (amount: number, rate: number, years: number): Step => ({ to: 'lumpsum-calculator', ask: `${short(amount)} left invested instead`, set: { amount: Math.max(1000, Math.round(amount)), rate: Math.min(30, Math.max(1, rate)), years: Math.min(40, Math.max(1, Math.round(years))) } });
const inHand = (ctc: number, ask = `What a CTC of ${short(ctc)} pays each month`): Step => ({ to: 'salary-calculator', ask, set: { ctc: within(ctc, 120000, 1e9) } });
const fd = (amount: number, ask = `${short(amount)} in a fixed deposit`, rate?: number): Step => ({ to: 'fd-calculator', ask, set: { amount: Math.max(1000, amount), ...(rate ? { rate: Math.min(15, Math.max(1, rate)) } : {}) } });

const loanPage: Route = (v, r) => { const emi = of(r, 'EMI') || (exact(r.headline.value) ?? 0); return [salaryFor(v.amount!, emi, v.rate!, v.years!), prepay(v.amount!, v.rate!, v.years!), extras(v.amount!)]; };
const grown: Route = (v, r) => [enough(ends(r), v.years!, v.rate!), income(ends(r)), buys(ends(r), v.years!)];

export const ROUTES: Record<string, Route> = {
  // Loans
  'emi-calculator': loanPage,
  'home-loan-emi-calculator': loanPage,
  'car-loan-emi-calculator': (v, r) => { const loan = v.price! - v.down!; return [besideEmi(ends(r)), prepay(Math.max(10000, loan), v.rate!, v.years!), asPersonal(loan, `The same ${short(loan)} as a personal loan`, v.years!)]; },
  'personal-loan-emi-calculator': (v, r) => [besideEmi(ends(r)), prepay(v.amount!, Math.min(36, v.rate!), v.years!), { to: 'loan-balance-transfer-calculator', ask: 'Moving this loan to a lower rate', set: { owed: Math.max(50000, v.amount!), left: v.years! * 12, old: Math.min(36, v.rate!), next: Math.min(35, Math.max(1, v.rate! - 2)) } }],
  'education-loan-emi-calculator': (v, r) => [besideEmi(ends(r)), prepay(v.amount!, v.rate!, v.repay!), goal(v.amount!, 10, `Saving ${short(v.amount!)} by SIP for the next student`)],
  'credit-card-interest-calculator': (v) => [asPersonal(v.balance!, `Clearing ${short(v.balance!)} with a personal loan`), besideEmi(v.pay!), sip(v.pay!, 10, `${rs(v.pay!)} a month as a SIP, once the card is clear`)],
  'flat-vs-reducing-rate-calculator': (v, r) => { const rate = +Math.min(36, Math.max(5, parseFloat(r.headline.value) || 0)).toFixed(2); return [{ ...asPersonal(v.amount!, `This loan with its fee, at ${rate}% a year`, v.years!), set: { amount: within(v.amount!, 10000, 1e7), rate, years: Math.min(7, v.years!) } }, besideEmi(of(r, 'Instalment')), prepay(v.amount!, rate, v.years!)]; },
  'home-loan-eligibility-calculator': (v, r) => { const loan = (r.split?.[0]?.value ?? 0) || 100000; return [homeEmi(Math.max(100000, loan), v.rate!, v.years!), prepay(loan, v.rate!, v.years!), { to: 'rent-vs-buy-calculator', ask: `Renting instead of buying at ${short(v.value!)}`, set: { price: v.value!, rent: within(up(v.value! * 0.0025, 500), 1000, 1e7) } }]; },
  'loan-amount-calculator': (v, r) => { const loan = (r.split?.[0]?.value ?? 0) || 100000; return [salaryFor(loan, v.emi!, v.rate!, v.years!), prepay(Math.max(10000, loan), v.rate!, v.years!), extras(loan)]; },
  'loan-balance-transfer-calculator': (v, r) => [prepay(v.owed!, v.next!, Math.min(30, Math.max(1, Math.round(v.left! / 12)))), salaryFor(v.owed!, of(r, 'EMI at'), v.next!, Math.max(1, Math.round(v.left! / 12))), { to: 'prepay-or-invest-calculator', ask: 'A lump sum into this loan, or invested', set: { owed: v.owed!, rate: v.next!, left: Math.max(12, v.left!) } }],
  'loan-prepayment-calculator': (v) => [{ to: 'prepay-or-invest-calculator', ask: `${short(v.lump!)} into the loan, or invested`, set: { owed: Math.max(50000, v.amount!), rate: v.rate!, left: v.years! * 12, lump: v.lump! } }, { to: 'loan-balance-transfer-calculator', ask: 'Moving this loan to a lower rate', set: { owed: Math.max(50000, v.amount!), left: v.years! * 12, old: v.rate!, next: Math.max(1, +(v.rate! - 0.75).toFixed(2)) } }, setAside(v.lump!, `${short(v.lump!)} kept for retirement instead`)],
  'prepay-or-invest-calculator': (v) => [prepay(v.owed!, v.rate!, Math.min(30, Math.max(1, Math.round(v.left! / 12)))), lump(v.lump!, v.ret!, v.left! / 12), setAside(v.lump!, `${short(v.lump!)} kept for retirement`)],
  // Investing
  'sip-calculator': grown,
  'step-up-sip-calculator': grown,
  'lumpsum-calculator': grown,
  'sip-goal-calculator': (v) => [enough(v.target!, v.years!, v.rate!), income(v.target!), buys(v.target!, v.years!)],
  'sip-delay-calculator': (v) => [{ to: 'step-up-sip-calculator', ask: `${rs(v.monthly!)} a month, raised every year`, set: { monthly: v.monthly!, rate: v.rate!, years: v.years! } }, { to: 'retirement-calculator', ask: `What retiring in ${v.years} years asks for each month`, set: { yearsTo: v.years!, before: Math.min(20, v.rate!) } }, goal(1e7, v.years!, `The SIP that reaches ₹1 crore in ${v.years} years`)],
  'sip-vs-lumpsum-calculator': (v) => [{ to: 'retirement-calculator', ask: `${short(v.total!)} set aside today for retirement`, set: { saved: v.total!, yearsTo: v.years! } }, income(v.total!, `A monthly income from ${short(v.total!)} now`), buys(v.total!, v.years!)],
  'swp-calculator': (v) => [{ to: 'retirement-calculator', ask: `Saving up for ${rs(v.monthly!)} a month`, set: { spend: within(v.monthly!, 5000, 1e7), after: Math.min(15, v.rate!), yearsIn: Math.min(45, v.years!) } }, buys(v.monthly!, v.years!), goal(v.corpus!, 15, `The SIP that builds ${short(v.corpus!)} in 15 years`)],
  'retirement-calculator': (v, r) => { const s = ends(r), need = v.spend!; const m = Math.max(100, exact(r.headline.value) ?? 100); return [{ to: 'step-up-sip-calculator', ask: `${rs(m)} a month, raised every year`, set: { monthly: m, years: Math.min(40, v.yearsTo!), rate: Math.min(30, Math.max(1, v.before!)) } }, { to: 'nps-calculator', ask: `${rs(Math.max(500, s))} a month in the National Pension System`, set: { monthly: Math.max(500, m), age: Math.min(59, Math.max(18, 60 - v.yearsTo!)) } }, { to: 'swp-calculator', ask: `Drawing ${rs(need)} a month from a corpus`, set: { monthly: need, corpus: within(need * 200, 100000, 5e9), years: v.yearsIn!, rate: v.after!, rise: v.inflation! } }]; },
  'rent-vs-buy-calculator': (v, r) => { const loan = Math.max(100000, Math.round(v.price! * (1 - v.down! / 100))); return [salaryFor(loan, of(r, 'EMI') || loan / 100, v.loanRate!, v.tenure!), homeEmi(loan, v.loanRate!, v.tenure!), prepay(loan, v.loanRate!, v.tenure!)]; },
  'insurance-policy-return-calculator': (v) => [{ ...sip(v.premium! / 12, v.payYears!, `The premium as a SIP of ${rs(v.premium! / 12)} a month`) }, enough(Math.max(0, v.maturity!), Math.min(45, v.term!)), { to: 'ppf-calculator', ask: `${short(Math.min(150000, v.premium!))} a year in PPF instead`, set: { yearly: Math.min(150000, v.premium!) } }],
  'real-return-calculator': (v) => [{ to: 'retirement-calculator', ask: `Retirement with prices up ${v.inflation}% a year`, set: { inflation: Math.min(15, v.inflation!), before: Math.min(20, v.rate!) } }, buys(v.amount!, v.years!, v.inflation), fd(v.amount!, undefined, v.rate)],
  // Deposits and schemes
  'epf-calculator': (v, r) => [enough(ends(r), v.years!), income(ends(r)), buys(ends(r), v.years!)],
  'ppf-calculator': (v, r) => [enough(ends(r), v.years!), income(ends(r)), buys(ends(r), v.years!)],
  'nsc-calculator': (v, r) => [setAside(ends(r)), kvp(v.amount!), buys(ends(r), 5)],
  'kisan-vikas-patra-calculator': (v, r) => [setAside(ends(r)), nsc(v.amount!), pomis(v.amount!)],
  'fd-calculator': (v, r) => [setAside(ends(r)), income(ends(r)), kvp(v.amount!)],
  'rd-calculator': (v, r) => [setAside(ends(r)), sip(v.monthly!, Math.max(1, Math.round(v.months! / 12))), kvp(ends(r))],
  'post-office-fd-calculator': (v) => [setAside(v.amount!), pomis(v.amount!), nsc(v.amount!)],
  'post-office-monthly-income-scheme-calculator': (v, r) => [income(v.amount!), scss(v.amount!), sip(Math.max(100, exact(r.headline.value) ?? 100), 5, `The ${r.headline.value} a month put into a SIP`)],
  'scss-calculator': (v) => [income(v.amount!), pomis(v.amount!), setAside(v.amount!)],
  'sukanya-samriddhi-calculator': (v, r) => [buys(ends(r), 21), { to: 'ppf-calculator', ask: `${short(v.yearly!)} a year in PPF`, set: { yearly: Math.min(150000, Math.max(500, v.yearly!)) } }, goal(ends(r), 21, `A SIP that reaches the same ${short(ends(r))}`)],
  'nps-calculator': (v, r) => [enough(ends(r), 60 - v.age!), income(ends(r)), buys(ends(r), 60 - v.age!)],
  'gratuity-calculator': (_, r) => { const g = Math.max(1000, ends(r)); return [setAside(g), pomis(g), income(g)]; },
  // Tax and salary
  'salary-calculator': (_, r) => { const m = exact(r.headline.value) ?? 0; return [loanOn(m, `The home loan ${rs(m)} a month carries`), halfPay(m), sip(Math.max(100, up(m / 5, 100)), 15, `A fifth of it, ${rs(up(m / 5, 100))}, as a SIP`)]; },
  'income-tax-calculator': (v, r) => { const m = Math.round(((v.salary! + v.other!) - (exact(r.headline.value) ?? 0)) / 12); return [inHand(v.salary!), loanOn(m, `The home loan ${rs(m)} a month after tax carries`), halfPay(m)]; },
  'hra-calculator': (v) => { const m = Math.round(v.salary! / 12); return [inHand(v.salary! * 2, `Take-home where ${short(v.salary!)} is half the CTC`), loanOn(m, `The home loan ${rs(m)} of basic pay carries`), halfPay(m)]; },
  'capital-gains-tax-calculator': (v, r) => { const kept = Math.max(0, Math.round(v.sale! - v.expenses! - (exact(r.headline.value) ?? 0))); return [{ to: 'home-loan-eligibility-calculator', ask: `${short(kept)} from the sale as a down payment`, set: { down: kept, value: within(up(kept * 5, 100000), 500000, 5e8), salary: within(up(kept / 25, 1000), 10000, 1e7) } }, setAside(kept, `${short(kept)} from the sale kept for retirement`), income(kept)]; },
  // Money basics
  'purchasing-power-calculator': (v) => [{ to: 'retirement-calculator', ask: `Retirement with prices up ${v.rate}% a year`, set: { inflation: Math.min(15, v.rate!), yearsTo: Math.min(45, v.years!) } }, goal(v.amount! * Math.pow(1 + v.rate! / 100, v.years!), v.years!, `The SIP that keeps ${short(v.amount!)} whole`), { to: 'real-return-calculator', ask: 'What a deposit really earns after tax and prices', set: { amount: Math.max(1000, v.amount!), inflation: Math.min(20, v.rate!), years: Math.min(40, v.years!) } }],
  'inflation-calculator': (v, r) => [goal(ends(r), v.years!), { to: 'retirement-calculator', ask: `Retirement with prices up ${v.rate}% a year`, set: { inflation: Math.min(15, v.rate!), yearsTo: Math.min(45, v.years!) } }, { to: 'real-return-calculator', ask: 'What a deposit really earns after tax and prices', set: { amount: Math.max(1000, v.amount!), inflation: Math.min(20, v.rate!), years: Math.min(40, v.years!) } }],
  'compound-interest-calculator': (v, r) => [setAside(ends(r)), { to: 'lumpsum-calculator', ask: `${short(v.amount!)} in the market for as long`, set: { amount: Math.max(1000, v.amount!), years: Math.min(40, v.years!) } }, fd(v.amount!, undefined, v.rate)],
  'simple-interest-calculator': (v) => [{ to: 'flat-vs-reducing-rate-calculator', ask: `${v.rate}% flat on a loan, as a bank would quote it`, set: { amount: within(v.amount!, 10000, 1e8), flat: Math.min(30, Math.max(0.5, v.rate!)), years: Math.min(10, v.years!) } }, asPersonal(v.amount!, `${short(v.amount!)} as a personal loan`, v.years!), fd(v.amount!, undefined, v.rate)],
  'cagr-calculator': (v, r) => [{ to: 'lumpsum-calculator', ask: `${short(v.to!)} growing on at the same rate`, set: { amount: Math.max(1000, v.to!), rate: Math.min(30, Math.max(1, parseFloat(r.headline.value) || 1)), years: 10 } }, setAside(v.to!), buys(v.to!, 10)],
  'doubling-time-calculator': (v) => [{ to: 'lumpsum-calculator', ask: `${short(v.amount!)} at ${v.rate}%, year by year`, set: { amount: Math.max(1000, v.amount!), rate: Math.min(30, v.rate!) } }, kvp(v.amount!), { to: 'retirement-calculator', ask: `Retirement on a return of ${Math.min(20, v.rate!)}% a year`, set: { before: Math.min(20, v.rate!) } }],
  'effective-annual-rate-calculator': (v) => [{ to: 'credit-card-interest-calculator', ask: 'A card balance at the same monthly rate', set: { rate: Math.min(5, Math.max(0.5, +(v.rate! / 12).toFixed(2))), balance: Math.max(1000, v.amount!), pay: Math.max(100, up(v.amount! / 20, 100)) } }, asPersonal(v.amount!, `${short(v.amount!)} as a personal loan`), fd(v.amount!)],
  'present-value-calculator': (v) => [goal(v.amount!, v.years!), enough(v.amount!, Math.min(45, v.years!)), buys(v.amount!, v.years!)],
  'percentage-calculator': (v) => [{ to: 'salary-hike-calculator', ask: 'A pay rise as a percent, and what it adds', set: v.ask === 3 && v.x! >= 1000 && v.y! >= 1000 ? { old: v.x!, next: v.y! } : { hike: Math.min(200, Math.max(0, v.x!)) } }, { to: 'gst-calculator', ask: 'The same percent as a tax on a price', set: v.ask === 1 && v.y! >= 1 ? { amount: v.y!, rate: Math.min(100, v.x!) } : { amount: Math.max(1, v.y!) } }, { to: 'cagr-calculator', ask: 'The change spread over years', set: v.ask === 3 && v.x! >= 1 && v.y! >= 1 ? { from: v.x!, to: v.y! } : { from: Math.max(1, v.y!), to: Math.max(1, Math.round(v.y! * (1 + (v.ask === 1 ? v.x! : 0) / 100))) } }],
  'salary-hike-calculator': (v) => [inHand(v.next! * 12, `What ${rs(v.next!)} a month leaves after tax and PF`), loanOn(v.next!, `The home loan ${rs(v.next!)} a month carries`), v.next! > v.old! ? sip(v.next! - v.old!, 15, `The ${rs(v.next! - v.old!)} raise as a SIP`) : sip(v.next! / 10, 15, 'A tenth of the pay as a SIP')],
  'discount-calculator': (v, r) => { const paid = Math.max(1, ends(r)); return [{ to: 'gst-calculator', ask: `GST on ${rs(paid)}`, set: { amount: paid } }, { to: 'profit-margin-calculator', ask: 'What the discount leaves the seller', set: { price: paid, cost: Math.max(1, Math.round(v.price! * 0.7)) } }, { to: 'credit-card-interest-calculator', ask: `${rs(Math.max(1000, paid))} left unpaid on a card`, set: { balance: Math.max(1000, paid), pay: Math.max(100, up(Math.max(1000, paid) / 20, 100)) } }]; },
  'gst-calculator': (v) => [{ to: 'profit-margin-calculator', ask: `The margin on a price of ${rs(v.amount!)}`, set: { price: v.amount!, cost: Math.max(1, Math.round(v.amount! * 0.7)) } }, { to: 'discount-calculator', ask: `A discount on ${rs(v.amount!)}`, set: { price: v.amount! } }, { to: 'emi-calculator', ask: `${short(Math.max(10000, v.amount!))} paid by EMI`, set: { amount: Math.max(10000, v.amount!), years: 1, rate: 13 } }],
  'profit-margin-calculator': (v) => [{ to: 'gst-calculator', ask: `GST on a price of ${rs(v.price!)}`, set: { amount: v.price! } }, { to: 'discount-calculator', ask: `A discount on ${rs(v.price!)}`, set: { price: v.price! } }, { to: 'emi-calculator', ask: 'A loan to buy the stock', set: { amount: Math.max(10000, Math.round(v.cost! * 100)), years: 3, rate: 13 } }],
  'depreciation-calculator': (v) => [{ to: 'emi-calculator', ask: `A ${short(Math.max(10000, v.cost!))} loan for the asset`, set: { amount: within(v.cost!, 10000, 5e8), years: Math.min(30, v.life!) } }, { to: 'flat-vs-reducing-rate-calculator', ask: 'A dealer\'s flat rate on it, in a bank\'s terms', set: { amount: within(v.cost!, 10000, 1e8), years: Math.min(10, v.life!) } }, { to: 'present-value-calculator', ask: 'Its scrap value, in today\'s money', set: { amount: Math.max(100, v.scrap!), years: Math.min(50, v.life!) } }],
};

/** The boxes of the page a step leads to, set as its own script will set them: held to what each box takes. */
export function valuesFor(spec: Pick<Spec, 'fields'>, set: Step['set']): Values {
  return Object.fromEntries(spec.fields.map((f) => { const x = set[f.id]; return [f.id, x === undefined ? f.value : f.kind === 'choice' ? (f.options!.some((o) => o.value === x) ? x : f.value) : Math.min(f.max, Math.max(f.min, +x.toFixed(2)))]; }));
}
export const hrefOf = (s: Step) => { const q = new URLSearchParams(Object.entries(s.set).flatMap(([k, x]) => (x !== undefined && Number.isFinite(x) ? [[k, String(+x.toFixed(2))]] : []))).toString(); return `/${s.to}/${q ? `?${q}` : ''}`; };
/** The card's figure and its case: the other page's own answer. Undefined where these figures make none there. */
export function answerOf(s: Step, spec: Pick<Spec, 'fields' | 'compute'>): { label: string; value: string; unit?: string; of: string } | undefined {
  const v = valuesFor(spec, s.set), r = spec.compute(v);
  if (r.problem) return undefined;
  return { ...(s.show?.(r, v) ?? { label: r.headline.label, value: r.headline.value, unit: r.headline.unit }), of: r.caseLine };
}
export const stepsFor = (slug: string, v: Values, r: Result): Step[] => (r.problem ? [] : ROUTES[slug]?.(v, r) ?? []);
