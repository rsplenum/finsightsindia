/** "Continue with these figures": the three calculators each page leads to, and the reader's own figures each is opened with.
 *
 * The same file runs when a page is built and in the browser, so a card's address, its question and its answer all follow
 * the boxes. Nothing is worked here but what a page's sum leaves unsaid, and that by the engine (`shortfall`). A step names a page and the boxes it sets there; the figure on the card is that page's
 * own answer to them, from its own `compute`. Where a step has to take something as given (a home's price, a share of
 * pay), the case is said in full on the card, in the other page's own words, and every figure can be changed there. */
import type { Result, Spec, Values } from '../kit/types';
import { shortfall } from '../../engine/everyday';
import { taxFor } from '../../engine/income-tax';
import { journeyOf } from './journeys';
import { an, rs, short } from '../kit/format';

/** A card's figure: its name, the amount and its unit, and, where one figure is half the answer, a line under it. */
export interface Shown { label: string; value: string; unit?: string; note?: string }

export interface Step {
  to: string;
  /** What this step answers, with the reader's figure in it. */
  ask: string;
  set: Record<string, number | undefined>;
  /** The figure the card shows where it is not the page's headline. */
  show?: (r: Result, v: Values) => Shown;
}
/** A route's three pages never change with the figures, only their questions and boxes: a card on the page is tied to its page's file. */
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
  to: 'home-loan-eligibility-calculator', ask: `Salary needed for ${an(short(loan))} home loan`,
  set: { salary: within(up(emi * 2, 1000), 10000, 1e7), ...homeFor(loan), rate: Math.min(HOME_RATE.hi, Math.max(HOME_RATE.lo, rate)), years: Math.min(30, years) },
  show: (_, v) => ({ label: 'In-hand salary needed', value: rs(v.salary!), unit: 'per month' }),
});
const loanOn = (month: number, ask: string, more: Values = {}): Step => { const salary = within(month, 10000, 1e7); return { to: 'home-loan-eligibility-calculator', ask, set: { salary, ...homeOn(salary), ...more } }; };
/** The home loan beside another EMI, on a salary five times that EMI: the case is said on the card. */
const besideEmi = (emi: number): Step => loanOn(up(emi * 5, 5000), `Home loan alongside ${an(rs(emi))} EMI`, { other: within(emi, 0, 5e6) });
const prepay = (amount: number, rate: number, years: number): Step => {
  const at = Math.min(24, Math.max(1, years * 12 - 1)), lump = Math.max(1000, up(amount / 10, 1000));
  return { to: 'loan-prepayment-calculator', ask: `Prepay ${short(lump)} early: interest saved`, set: { amount, rate, years, lump, at } };
};
const asPersonal = (amount: number, ask: string, years = 3): Step => ({ to: 'personal-loan-emi-calculator', ask, set: { amount: within(amount, 10000, 1e7), years: Math.min(7, Math.max(1, years)) } });
const extras = (loan: number) => asPersonal(up(loan / 10, 10000), `Top up ${short(Math.min(1e7, Math.max(10000, up(loan / 10, 10000))))} via a personal loan`);
const homeEmi = (amount: number, rate: number, years: number, ask = `EMI on ${an(short(amount))} home loan`): Step => ({ to: 'home-loan-emi-calculator', ask, set: { amount, rate: Math.min(20, Math.max(5, rate)), years: Math.min(30, years) } });

const DRAW = 0.06; // the share of a corpus drawn in the first year: the SWP page's own opening case
/** The card asks what a corpus pays each month, so it leads with that. How long the money lasts is the same for any corpus drawn at one share of
 * itself, and alone it would look as if the card did not follow the boxes: it is said under the income. */
const income = (corpus: number, ask = `Monthly income from ${short(corpus)} via SWP`): Step => {
  const c = Math.max(100000, corpus);
  return { to: 'swp-calculator', ask, set: { corpus: c, monthly: Math.max(500, Math.round((c * DRAW) / 12 / 100) * 100) }, show: (r, v) => {
    const lasts = /^(\d+) years?(?: (\d+) months?)?$/.exec(r.headline.value), time = r.headline.label === 'Corpus lasts' && lasts ? `${lasts[1]} yrs${lasts[2] ? ` ${lasts[2]} mos` : ''}` : `all ${v.years} yrs`;
    return { label: 'Monthly SWP income', value: short(v.monthly!), unit: '/month', note: `Lasts ${time}${v.rise ? ` (rising ${v.rise}% p.a.)` : ''}` };
  } };
};
const enough = (corpus: number, years: number, rate?: number): Step => ({
  to: 'retirement-calculator', ask: `Is ${short(corpus)} enough to retire in ${years} year${years === 1 ? '' : 's'}?`,
  set: { yearsTo: Math.min(45, Math.max(1, years)), ...(rate === undefined ? {} : { before: Math.min(20, rate) }) },
  show: (r) => ({ label: r.figures[0]!.label, value: r.figures[0]!.value }),
});
/** The corpus a withdrawal asks for at retirement, not the SIP that builds it: the card's title is about the corpus. */
const corpusFor = (v: Values, ask: string): Step => ({ to: 'retirement-calculator', ask, set: { spend: within(v.monthly!, 5000, 1e7), after: Math.min(15, v.rate!), yearsIn: Math.min(45, v.years!) }, show: (r) => ({ label: r.figures[0]!.label, value: r.figures[0]!.value }) });
/** A span kept short enough for a card's title: "3 yr 8 mo". */
const brief = (months: number) => [months >= 12 && `${Math.floor(months / 12)} yr`, months % 12 && `${months % 12} mo`].filter(Boolean).join(' ');
const setAside = (sum: number, ask = `Start retirement savings with ${short(sum)}`): Step => ({ to: 'retirement-calculator', ask, set: { saved: sum } });
const halfPay = (month: number, ask = `Retire on half your pay (${rs(Math.max(5000, up(month / 2, 1000)))}/month)`): Step => ({ to: 'retirement-calculator', ask, set: { spend: Math.max(5000, up(month / 2, 1000)) } });
const buys = (amount: number, years: number, rate?: number): Step => ({ to: 'purchasing-power-calculator', ask: `Purchasing power of ${short(amount)} in ${years} year${years === 1 ? '' : 's'}`, set: { amount, years: Math.min(60, Math.max(1, years)), ...(rate ? { rate } : {}) } });
const pomis = (sum: number): Step => { const amount = Math.max(1000, Math.floor(Math.min(sum, 900000) / 1000) * 1000); return { to: 'post-office-monthly-income-scheme-calculator', ask: `${short(amount)} in Post Office MIS`, set: { amount } }; };
const scss = (sum: number): Step => { const amount = Math.max(1000, Math.floor(Math.min(sum, 3000000) / 1000) * 1000); return { to: 'scss-calculator', ask: `${short(amount)} in the Senior Citizens' Savings Scheme`, set: { amount } }; };
const kvp = (sum: number): Step => { const amount = Math.max(1000, Math.floor(sum / 100) * 100); return { to: 'kisan-vikas-patra-calculator', ask: `Double ${short(amount)} with Kisan Vikas Patra`, set: { amount } }; };
const nsc = (sum: number): Step => { const amount = Math.max(1000, Math.floor(sum / 100) * 100); return { to: 'nsc-calculator', ask: `${short(amount)} in NSC for 5 years`, set: { amount } }; };
const goal = (target: number, years: number, ask = `SIP needed to reach ${short(target)}`): Step => ({ to: 'sip-goal-calculator', ask, set: { target: within(target, 10000, 1e9), years: Math.min(40, Math.max(1, years)) } });
const sip = (monthly: number, years: number, ask = `Invest ${rs(monthly)}/month in a SIP`): Step => ({ to: 'sip-calculator', ask, set: { monthly: Math.max(100, Math.round(monthly)), years: Math.min(40, Math.max(1, years)) } });
const lump = (amount: number, rate: number, years: number): Step => ({ to: 'lumpsum-calculator', ask: `Invest ${short(amount)} as a lump sum instead`, set: { amount: Math.max(1000, Math.round(amount)), rate: Math.min(30, Math.max(1, rate)), years: Math.min(40, Math.max(1, Math.round(years))) } });
const inHand = (ctc: number, ask = `In-hand pay on ${an(short(ctc))} CTC`): Step => ({ to: 'salary-calculator', ask, set: { ctc: within(ctc, 120000, 1e9) } });
const fd = (amount: number, ask = `${short(amount)} in a fixed deposit`, rate?: number): Step => ({ to: 'fd-calculator', ask, set: { amount: Math.max(1000, amount), ...(rate ? { rate: Math.min(15, Math.max(1, rate)) } : {}) } });

const cut = (rate: number, by: number) => Math.max(1, +(rate - by).toFixed(2));
/** The same loan moved to a lender `by` points cheaper: the card leads with the net saving. */
const transfer = (owed: number, months: number, old: number, by = 0.75, ask = `Move this loan to ${an(cut(old, by))}% lender`): Step => ({ to: 'home-loan-balance-transfer-calculator', ask, set: { owed: Math.max(50000, owed), left: Math.min(360, Math.max(12, months)), old: Math.min(36, Math.max(1.05, old)), next: cut(Math.min(36, old), by) } });
const aprOn = (amount: number, rate: number, years: number, ask = `APR on ${short(amount)} with a 2% fee`): Step => ({ to: 'apr-calculator', ask, set: { amount: within(amount, 10000, 5e8), rate: Math.min(48, rate), years: Math.min(30, Math.max(1, years)) } });
/** The reader's loan as Offer A, beside a second quote a little dearer in rate and lighter in charges: a home loan keeps that page's opening charges, a smaller loan has a 2% fee against none. */
const compareOn = (amount: number, rate: number, years: number, home = false): Step => {
  const by = home ? 0.2 : 0.5, rateA = Math.min(47, rate), rateB = +(rateA + by).toFixed(2);
  return { to: 'loan-offer-comparison-calculator', ask: `Compare with ${an(rateB)}% quote that has lower fees`, set: { amount: within(amount, 50000, 5e8), years: Math.min(30, Math.max(1, years)), rateA, rateB, ...(home ? {} : { feeA: 2, otherA: 0, feeB: 0, otherB: 0 }) },
    show: (r) => (r.figures[1]?.label.startsWith('Saved') ? { label: `${r.headline.value} costs less by`, value: r.figures[1].value } : { label: r.headline.label, value: r.headline.value }) };
};
/** The cash a business with this much profit holds in its cycle, taking the profit as a tenth of sales and the goods as seven tenths: both are said in the case on the card. */
const cycleOn = (profit: number): Step => { const sales = within(up(Math.max(100000, profit) * 10, 100000), 100000, 1e10); return { to: 'working-capital-calculator', ask: `Working capital on ${short(sales)} of sales`, set: { sales, cogs: Math.round(sales * 0.7) } }; };
const plOn = (salary: number, other: number, ask = `Personal loan on ${rs(salary)} per month`): Step => ({ to: 'personal-loan-eligibility-calculator', ask, set: { salary: within(salary, 10000, 1e7), other: within(other, 0, 5e6) } });
const perDay = (amount: number, rate: number, ask = `Interest per day on ${short(amount)}`): Step => ({ to: 'daily-interest-calculator', ask, set: { amount: within(amount, 1000, 1e10), rate: Math.min(60, Math.max(0.25, rate)) } });
const emiOn = (amount: number, rate: number, years: number, ask = `EMI on ${an(short(amount))} loan`): Step => ({ to: 'emi-calculator', ask, set: { amount: Math.max(10000, amount), rate, years } });
/** What an eligibility page came to: the first part of its bar. */
const lent = (r: Result) => r.split?.[0]?.value || 100000;
const loanPage: Route = (v, r) => { const emi = of(r, 'EMI') || (exact(r.headline.value) ?? 0); return [salaryFor(v.amount!, emi, v.rate!, v.years!), prepay(v.amount!, v.rate!, v.years!), extras(v.amount!)]; };
const grown: Route = (v, r) => [enough(ends(r), v.years!, v.rate!), income(ends(r)), buys(ends(r), v.years!)];

export const ROUTES: Record<string, Route> = {
  // Loans
  'emi-calculator': loanPage,
  'home-loan-emi-calculator': (v, r) => [transfer(v.amount!, v.years! * 12, v.rate!, 0.5), prepay(v.amount!, v.rate!, v.years!), salaryFor(v.amount!, exact(r.headline.value) ?? 0, v.rate!, v.years!)],
  'car-loan-emi-calculator': (v, r) => { const loan = v.price! - v.down!; return [compareOn(loan, v.rate!, v.years!), besideEmi(ends(r)), prepay(Math.max(10000, loan), v.rate!, v.years!)]; },
  'personal-loan-emi-calculator': (v, r) => [compareOn(v.amount!, v.rate!, v.years!), besideEmi(ends(r)), prepay(v.amount!, Math.min(36, v.rate!), v.years!)],
  'education-loan-emi-calculator': (v, r) => [besideEmi(ends(r)), prepay(v.amount!, v.rate!, v.repay!), goal(v.amount!, 10, `Save ${short(v.amount!)} for education via SIP`)],
  'credit-card-interest-calculator': (v) => [asPersonal(v.balance!, `Clear ${short(v.balance!)} with a personal loan`), besideEmi(v.pay!), sip(v.pay!, 10, `Invest ${rs(v.pay!)}/month in a SIP after clearing dues`)],
  'flat-vs-reducing-rate-calculator': (v, r) => { const rate = +Math.min(36, Math.max(5, parseFloat(r.headline.value) || 0)).toFixed(2); return [{ ...asPersonal(v.amount!, `Same loan at ${rate}% reducing balance`, v.years!), set: { amount: within(v.amount!, 10000, 1e7), rate, years: Math.min(7, v.years!) } }, besideEmi(of(r, 'Monthly EMI')), prepay(v.amount!, rate, v.years!)]; },
  'home-loan-eligibility-calculator': (v, r) => { const loan = (r.split?.[0]?.value ?? 0) || 100000; return [homeEmi(Math.max(100000, loan), v.rate!, v.years!), prepay(loan, v.rate!, v.years!), { to: 'rent-vs-buy-calculator', ask: `Rent vs buy for ${an(short(v.value!))} home`, set: { price: v.value!, rent: within(up(v.value! * 0.0025, 500), 1000, 1e7) } }]; },
  'loan-amount-calculator': (v, r) => { const loan = (r.split?.[0]?.value ?? 0) || 100000; return [salaryFor(loan, v.emi!, v.rate!, v.years!), prepay(Math.max(10000, loan), v.rate!, v.years!), extras(loan)]; },
  'home-loan-balance-transfer-calculator': (v) => { const years = Math.min(30, Math.max(1, Math.round(v.left! / 12))); return [prepay(v.owed!, v.next!, years), homeEmi(Math.max(100000, v.owed!), v.next!, years), { to: 'prepay-or-invest-calculator', ask: 'Prepay this loan or invest the money?', set: { owed: v.owed!, rate: v.next!, left: Math.max(12, v.left!) } }]; },
  'gold-loan-calculator': (v, r) => { const loan = lent(r); return [perDay(loan, v.rate!), aprOn(loan, v.rate!, Math.max(1, Math.round(v.months! / 12)), `APR on ${short(loan)} with a 2% fee`), plOn(up(loan / 5, 5000), 0, `Or a personal loan on ${rs(within(up(loan / 5, 5000), 10000, 1e7))} per month`)]; },
  'personal-loan-eligibility-calculator': (v, r) => { const loan = lent(r); return [asPersonal(loan, `EMI on ${an(short(Math.min(1e7, loan)))} personal loan`, v.years!), aprOn(loan, v.rate!, v.years!), loanOn(v.salary! + v.co!, `Home loan on ${rs(v.salary! + v.co!)} per month`, { other: v.other! })]; },
  'car-loan-eligibility-calculator': (v, r) => { const loan = lent(r); return [{ to: 'car-loan-emi-calculator', ask: `EMI on ${an(short(v.price!))} car`, set: { price: v.price!, down: Math.min(v.cash!, v.price! - 10000), rate: v.rate!, years: v.years! } }, plOn(v.salary!, v.other!, `Personal loan on the same ${rs(v.salary!)} per month`), aprOn(loan, v.rate!, v.years!)]; },
  'loan-against-property-calculator': (v, r) => { const loan = lent(r); return [transfer(loan, v.years! * 12, v.rate!, 0.75), aprOn(loan, v.rate!, v.years!, `APR on ${short(loan)} with a 2% fee`), emiOn(loan, v.rate!, v.years!)]; },
  'loan-offer-comparison-calculator': (v) => { const years = v.years!, rate = v.rateA!; return [transfer(v.amount!, years * 12, rate, 0.5), prepay(v.amount!, Math.min(36, rate), years), aprOn(v.amount!, rate, years)]; },
  'working-capital-calculator': (v, r) => { const need = within(exact(r.headline.value) ?? 0, 100000, 5e8); return [aprOn(need, 11, 3, `APR on ${an(short(need))} loan with a 2% fee`), { to: 'dscr-calculator', ask: `DSCR with ${an(short(need))} business loan`, set: { loan: need } }, { to: 'profit-margin-calculator', ask: 'Gross margin on these sales', set: { cost: Math.max(1, v.cogs!), price: Math.max(1, v.sales!) } }]; },
  'apr-calculator': (v) => [compareOn(v.amount!, v.rate!, v.years!), { to: 'flat-vs-reducing-rate-calculator', ask: `If ${v.rate}% were a flat rate`, set: { amount: Math.min(1e8, v.amount!), flat: Math.min(30, Math.max(0.5, v.rate!)), years: Math.min(10, v.years!) } }, transfer(v.amount!, v.years! * 12, v.rate!, 1)],
  'dscr-calculator': (v) => { const loan = Math.max(100000, v.loan!); return [aprOn(loan, v.rate!, v.years!), emiOn(loan, v.rate!, v.years!), { to: 'loan-against-property-calculator', ask: `Property needed to secure ${short(loan)}`, set: { value: within(up(loan / 0.65, 100000), 500000, 1e9), years: v.years! }, show: (_, w) => ({ label: 'Home value at 65% LTV', value: short(w.value!) }) }]; },
  'loan-prepayment-calculator': (v) => [{ to: 'prepay-or-invest-calculator', ask: `Prepay ${short(v.lump!)} or invest it?`, set: { owed: Math.max(50000, v.amount!), rate: v.rate!, left: v.years! * 12, lump: v.lump! } }, { to: 'home-loan-balance-transfer-calculator', ask: 'Balance transfer to a lower rate', set: { owed: Math.max(50000, v.amount!), left: v.years! * 12, old: v.rate!, next: Math.max(1, +(v.rate! - 0.75).toFixed(2)) } }, setAside(v.lump!, `Start retirement savings with ${short(v.lump!)}`)],
  'prepay-or-invest-calculator': (v) => [prepay(v.owed!, v.rate!, Math.min(30, Math.max(1, Math.round(v.left! / 12)))), lump(v.lump!, v.ret!, v.left! / 12), setAside(v.lump!, `Start retirement savings with ${short(v.lump!)}`)],
  // Investing
  'sip-calculator': grown,
  'step-up-sip-calculator': grown,
  'lumpsum-calculator': grown,
  'sip-goal-calculator': (v) => [enough(v.target!, v.years!, v.rate!), income(v.target!), buys(v.target!, v.years!)],
  'sip-delay-calculator': (v) => [{ to: 'step-up-sip-calculator', ask: `Step up your ${rs(v.monthly!)} SIP every year`, set: { monthly: v.monthly!, rate: v.rate!, years: v.years! } }, { to: 'retirement-calculator', ask: `SIP needed to retire in ${v.years} year${v.years === 1 ? '' : 's'}`, set: { yearsTo: v.years!, before: Math.min(20, v.rate!) } }, goal(1e7, v.years!, `SIP for ₹1 crore in ${v.years} year${v.years === 1 ? '' : 's'}`)],
  'sip-vs-lumpsum-calculator': (v) => [{ to: 'retirement-calculator', ask: `Start retirement savings with ${short(v.total!)}`, set: { saved: v.total!, yearsTo: v.years! } }, income(v.total!, `Monthly income from ${short(v.total!)} via SWP`), buys(v.total!, v.years!)],
  'swp-calculator': (v) => {
    const gap = shortfall(v.corpus!, v.monthly!, v.rate!, v.years!, v.rise!), whole = gap ? Math.floor((gap.month - 1) / 12) : 0;
    // The SIP has the whole years before the money runs out to build what the rest of the plan needs.
    const bridge = gap && whole >= 1 && gap.needed >= 10000 && gap.needed <= 1e9 ? goal(gap.needed, whole, `Bridge the ${brief(v.years! * 12 - gap.month)} shortfall with a SIP`) : undefined;
    const larger = corpusFor(v, gap ? 'Build a larger retirement corpus' : `Corpus needed for ${rs(v.monthly!)}/month in retirement`);
    return [bridge ?? goal(v.corpus!, 15, `SIP to build ${short(v.corpus!)} in 15 years`), larger, buys(v.monthly!, v.years!)];
  },
  'retirement-calculator': (v, r) => { const need = v.spend!, m = Math.max(100, exact(r.headline.value) ?? 100); return [{ to: 'step-up-sip-calculator', ask: `Step up your ${rs(m)} SIP every year`, set: { monthly: m, years: Math.min(40, v.yearsTo!), rate: Math.min(30, Math.max(1, v.before!)) } }, { to: 'nps-calculator', ask: `Invest ${rs(Math.max(500, m))}/month in NPS`, set: { monthly: Math.max(500, m), age: Math.min(59, Math.max(18, 60 - v.yearsTo!)) } }, { to: 'swp-calculator', ask: `Withdraw ${rs(need)}/month with an SWP`, set: { monthly: need, corpus: within(need * 200, 100000, 5e9), years: v.yearsIn!, rate: v.after!, rise: v.inflation! } }]; },
  'rent-vs-buy-calculator': (v, r) => { const loan = Math.max(100000, Math.round(v.price! * (1 - v.down! / 100))); return [salaryFor(loan, of(r, 'EMI') || loan / 100, v.loanRate!, v.tenure!), homeEmi(loan, v.loanRate!, v.tenure!), prepay(loan, v.loanRate!, v.tenure!)]; },
  'insurance-policy-return-calculator': (v) => [{ ...sip(v.premium! / 12, v.payYears!, `Invest the premium in a SIP (${rs(v.premium! / 12)}/month)`) }, enough(Math.max(0, v.maturity!), Math.min(45, v.term!)), { to: 'ppf-calculator', ask: `${short(Math.min(150000, v.premium!))} per year in PPF instead`, set: { yearly: Math.min(150000, v.premium!) } }],
  'irr-calculator': (v, r) => { const dated = v.mode === 1, paid = dated ? v.a1! + v.a2! + v.a3! + v.a4! + v.a5! : v.start! + v.yearly! * Math.min(v.payYears!, v.years!), rate = parseFloat(r.headline.value) || 0, years = dated ? 10 : v.years!, back = dated ? v.ar! + v.aw! : v.final!; return [{ to: 'real-return-calculator', ask: 'This return after tax and inflation', set: { amount: within(paid, 1000, 1e9), rate: Math.min(30, Math.max(1, +rate.toFixed(2))), years: Math.min(40, years) } }, sip(up(paid / (years * 12), 100), years, `The same money in ${an(rs(Math.max(100, up(paid / (years * 12), 100))))} monthly SIP`), income(back)]; },
  'real-return-calculator': (v) => [{ to: 'retirement-calculator', ask: `SIP to retire at ${v.inflation}% inflation`, set: { inflation: Math.min(15, v.inflation!), before: Math.min(20, v.rate!) } }, buys(v.amount!, v.years!, v.inflation), fd(v.amount!, undefined, v.rate)],
  // Deposits and schemes
  'epf-calculator': (v, r) => [enough(ends(r), v.years!), income(ends(r)), buys(ends(r), v.years!)],
  'ppf-calculator': (v, r) => [enough(ends(r), v.years!), income(ends(r)), buys(ends(r), v.years!)],
  'nsc-calculator': (v, r) => [setAside(ends(r)), kvp(v.amount!), buys(ends(r), 5)],
  'kisan-vikas-patra-calculator': (v, r) => [setAside(ends(r)), nsc(v.amount!), pomis(v.amount!)],
  'fd-calculator': (v, r) => [setAside(ends(r)), income(ends(r)), kvp(v.amount!)],
  'rd-calculator': (v, r) => [setAside(ends(r)), sip(v.monthly!, Math.max(1, Math.round(v.months! / 12))), kvp(ends(r))],
  'post-office-fd-calculator': (v) => [setAside(v.amount!), pomis(v.amount!), nsc(v.amount!)],
  'post-office-monthly-income-scheme-calculator': (v, r) => [income(v.amount!), scss(v.amount!), sip(Math.max(100, exact(r.headline.value) ?? 100), 5, `Reinvest ${r.headline.value}/month in a SIP`)],
  'scss-calculator': (v) => [income(v.amount!), pomis(v.amount!), setAside(v.amount!)],
  'sukanya-samriddhi-calculator': (v, r) => [buys(ends(r), 21), { to: 'ppf-calculator', ask: `${short(v.yearly!)} per year in PPF`, set: { yearly: Math.min(150000, Math.max(500, v.yearly!)) } }, goal(ends(r), 21, `SIP needed to reach ${short(ends(r))}`)],
  'nps-calculator': (v, r) => [enough(ends(r), 60 - v.age!), income(ends(r)), buys(ends(r), 60 - v.age!)],
  'gratuity-calculator': (_, r) => { const g = Math.max(1000, ends(r)); return [setAside(g), pomis(g), income(g)]; },
  // Tax and salary
  'salary-calculator': (_, r) => { const m = exact(r.headline.value) ?? 0; return [loanOn(m, `Home loan on ${rs(m)}/month salary`), halfPay(m), sip(Math.max(100, up(m / 5, 100)), 15, `Invest 20% (${rs(up(m / 5, 100))}/month) in a SIP`)]; },
  'income-tax-calculator': (v, r) => { const m = Math.round(((v.salary! + v.other!) - (exact(r.headline.value) ?? 0)) / 12); return [inHand(v.salary!), loanOn(m, `Home loan on ${rs(m)}/month after tax`), halfPay(m)]; },
  'hra-calculator': (v) => { const m = Math.round(v.salary! / 12); return [inHand(v.salary! * 2, `In-hand pay on ${an(short(v.salary! * 2))} CTC`), loanOn(m, `Home loan on ${rs(m)}/month basic pay`), halfPay(m)]; },
  'capital-gains-tax-calculator': (v, r) => { const kept = Math.max(0, Math.round(v.sale! - v.expenses! - (exact(r.headline.value) ?? 0))); return [{ to: 'home-loan-eligibility-calculator', ask: `Use ${short(kept)} as a home down payment`, set: { down: kept, value: within(up(kept * 5, 100000), 500000, 5e8), salary: within(up(kept / 25, 1000), 10000, 1e7) } }, setAside(kept, `Start retirement savings with ${short(kept)}`), income(kept)]; },
  // Money basics
  'net-worth-calculator': (v) => { const liquid = v.cash! + v.equity! + v.gold!, saved = v.equity! + v.retirement! + v.cash!; return [{ to: 'retirement-calculator', ask: `Retire with ${short(saved)} already saved`, set: { saved } }, income(saved, `Monthly income from ${short(Math.max(100000, saved))}`), sip(up(Math.max(100000, liquid) / 100, 500), 15, `Add ${rs(up(Math.max(100000, liquid) / 100, 500))}/month through a SIP`)]; },
  'daily-interest-calculator': (v) => [aprOn(v.amount!, v.rate!, 1), emiOn(v.amount!, v.rate!, 1, `Repay ${short(Math.max(10000, v.amount!))} in 12 EMIs`), { to: 'credit-card-interest-calculator', ask: `The same ${short(within(v.amount!, 1000, 1e7))} on a credit card`, set: { balance: within(v.amount!, 1000, 1e7), pay: within(up(v.amount! / 10, 500), 100, 1e7) } }],
  'purchasing-power-calculator': (v) => [{ to: 'retirement-calculator', ask: `SIP to retire at ${v.rate}% inflation`, set: { inflation: Math.min(15, v.rate!), yearsTo: Math.min(45, v.years!) } }, goal(v.amount! * Math.pow(1 + v.rate! / 100, v.years!), v.years!, `SIP to protect the value of ${short(v.amount!)}`), { to: 'real-return-calculator', ask: 'Real return on a deposit after tax', set: { amount: Math.max(1000, v.amount!), inflation: Math.min(20, v.rate!), years: Math.min(40, v.years!) } }],
  'inflation-calculator': (v, r) => [goal(ends(r), v.years!), { to: 'retirement-calculator', ask: `SIP to retire at ${v.rate}% inflation`, set: { inflation: Math.min(15, v.rate!), yearsTo: Math.min(45, v.years!) } }, { to: 'real-return-calculator', ask: 'Real return on a deposit after tax', set: { amount: Math.max(1000, v.amount!), inflation: Math.min(20, v.rate!), years: Math.min(40, v.years!) } }],
  'compound-interest-calculator': (v, r) => [setAside(ends(r)), { to: 'lumpsum-calculator', ask: `Invest ${short(v.amount!)} as a lump sum instead`, set: { amount: Math.max(1000, v.amount!), years: Math.min(40, v.years!) } }, fd(v.amount!, undefined, v.rate)],
  'simple-interest-calculator': (v) => [{ to: 'flat-vs-reducing-rate-calculator', ask: `${v.rate}% flat rate vs reducing rate on a loan`, set: { amount: within(v.amount!, 10000, 1e8), flat: Math.min(30, Math.max(0.5, v.rate!)), years: Math.min(10, v.years!) } }, asPersonal(v.amount!, `${short(v.amount!)} as a personal loan`, v.years!), fd(v.amount!, undefined, v.rate)],
  'cagr-calculator': (v, r) => [{ to: 'lumpsum-calculator', ask: `Grow ${short(v.to!)} further at the same rate`, set: { amount: Math.max(1000, v.to!), rate: Math.min(30, Math.max(1, parseFloat(r.headline.value) || 1)), years: 10 } }, setAside(v.to!), buys(v.to!, 10)],
  'doubling-time-calculator': (v) => [{ to: 'lumpsum-calculator', ask: `${short(v.amount!)} at ${v.rate}% as a lump sum`, set: { amount: Math.max(1000, v.amount!), rate: Math.min(30, v.rate!) } }, kvp(v.amount!), { to: 'retirement-calculator', ask: `SIP to retire at ${Math.min(20, v.rate!)}% return`, set: { before: Math.min(20, v.rate!) } }],
  'effective-annual-rate-calculator': (v) => [{ to: 'credit-card-interest-calculator', ask: 'Credit card interest at the same rate', set: { rate: Math.min(5, Math.max(0.5, +(v.rate! / 12).toFixed(2))), balance: Math.max(1000, v.amount!), pay: Math.max(100, up(v.amount! / 20, 100)) } }, asPersonal(v.amount!, `${short(v.amount!)} as a personal loan`), fd(v.amount!)],
  'present-value-calculator': (v) => [goal(v.amount!, v.years!), enough(v.amount!, Math.min(45, v.years!)), buys(v.amount!, v.years!)],
  'percentage-calculator': (v) => [{ to: 'salary-hike-calculator', ask: 'Salary hike in % and rupees', set: v.ask === 3 && v.x! >= 1000 && v.y! >= 1000 ? { old: v.x!, next: v.y! } : { hike: Math.min(200, Math.max(0, v.x!)) } }, { to: 'gst-calculator', ask: 'Add this percentage as GST', set: v.ask === 1 && v.y! >= 1 ? { amount: v.y!, rate: Math.min(100, v.x!) } : { amount: Math.max(1, v.y!) } }, { to: 'cagr-calculator', ask: 'Yearly growth rate (CAGR) of this change', set: v.ask === 3 && v.x! >= 1 && v.y! >= 1 ? { from: v.x!, to: v.y! } : { from: Math.max(1, v.y!), to: Math.max(1, Math.round(v.y! * (1 + (v.ask === 1 ? v.x! : 0) / 100))) } }],
  'salary-hike-calculator': (v) => [inHand(v.next! * 12, `In-hand pay on ${an(short(v.next! * 12))} CTC`), loanOn(v.next!, `Home loan on ${rs(v.next!)}/month salary`), v.next! > v.old! ? sip(v.next! - v.old!, 15, `Invest the ${rs(v.next! - v.old!)} hike in a SIP`) : sip(v.next! / 10, 15, 'Invest 10% of your pay in a SIP')],
  'discount-calculator': (v, r) => { const paid = Math.max(1, ends(r)); return [{ to: 'gst-calculator', ask: `GST on ${rs(paid)}`, set: { amount: paid } }, { to: 'profit-margin-calculator', ask: 'Seller\'s profit margin after the discount', set: { price: paid, cost: Math.max(1, Math.round(v.price! * 0.7)) } }, { to: 'credit-card-interest-calculator', ask: `Credit card interest on ${rs(Math.max(1000, paid))}`, set: { balance: Math.max(1000, paid), pay: Math.max(100, up(Math.max(1000, paid) / 20, 100)) } }]; },
  'gst-calculator': (v) => [{ to: 'profit-margin-calculator', ask: `Profit margin at ${an(rs(v.amount!))} price`, set: { price: v.amount!, cost: Math.max(1, Math.round(v.amount! * 0.7)) } }, { to: 'discount-calculator', ask: `Discount on ${rs(v.amount!)}`, set: { price: v.amount! } }, { to: 'emi-calculator', ask: `${short(Math.max(10000, v.amount!))} purchase on EMI`, set: { amount: Math.max(10000, v.amount!), years: 1, rate: 13 } }],
  'profit-margin-calculator': (v) => [{ to: 'gst-calculator', ask: `GST on a price of ${rs(v.price!)}`, set: { amount: v.price! } }, { to: 'discount-calculator', ask: `Discount on ${rs(v.price!)}`, set: { price: v.price! } }, { to: 'emi-calculator', ask: 'EMI on a loan to buy stock', set: { amount: Math.max(10000, Math.round(v.cost! * 100)), years: 3, rate: 13 } }],
  'depreciation-calculator': (v) => [{ to: 'emi-calculator', ask: `EMI on ${an(short(Math.max(10000, v.cost!)))} asset loan`, set: { amount: within(v.cost!, 10000, 5e8), years: Math.min(30, v.life!) } }, { to: 'flat-vs-reducing-rate-calculator', ask: 'Dealer flat rate vs bank reducing rate', set: { amount: within(v.cost!, 10000, 1e8), years: Math.min(10, v.life!) } }, { to: 'present-value-calculator', ask: 'Present value of the scrap amount', set: { amount: Math.max(100, v.scrap!), years: Math.min(50, v.life!) } }],
};

/** The boxes of the page a step leads to, set as its own script will set them: held to what each box takes. */
export function valuesFor(spec: Pick<Spec, 'fields'>, set: Step['set']): Values {
  return Object.fromEntries(spec.fields.map((f) => { const x = set[f.id]; return [f.id, x === undefined ? f.value : f.kind === 'choice' ? (f.options!.some((o) => o.value === x) ? x : f.value) : Math.min(f.max, Math.max(f.min, +x.toFixed(2)))]; }));
}
export const hrefOf = (s: Step) => { const q = new URLSearchParams(Object.entries(s.set).flatMap(([k, x]) => (x !== undefined && Number.isFinite(x) ? [[k, String(+x.toFixed(2))]] : []))).toString(); return `/${s.to}/${q ? `?${q}` : ''}`; };
/** The card's figure and its case: the other page's own answer. Undefined where these figures make none there. */
export function answerOf(s: Step, spec: Pick<Spec, 'fields' | 'compute'>): (Shown & { of: string }) | undefined {
  const v = valuesFor(spec, s.set), r = spec.compute(v);
  if (r.problem) return undefined;
  return { ...(s.show?.(r, v) ?? { label: r.headline.label, value: r.headline.value, unit: r.headline.unit }), of: r.caseLine };
}
/** What a year's pay leads to on the way through salary and tax. Basic pay is half of it, HRA half of basic and rent two-fifths, each said on the card. */
const hraOn = (basic: number): Step => { const salary = within(up(basic, 1000), 0, 1e9), hra = up(salary / 2, 1000), rent = up(salary * 0.4, 1000);
  return { to: 'hra-calculator', ask: `Exempt HRA on ${short(salary)} basic pay`, set: { salary, hra, rent }, show: (r) => ({ label: r.headline.label, value: r.headline.value, note: `With ${short(hra)} HRA and ${short(rent)} rent per year` }) }; };
/** A sale taxed at the reader's own slab rate, which is the figure their pay settles. */
const debtSold = (slab: number): Step => ({ to: 'capital-gains-tax-calculator', ask: `Tax on debt funds sold, at ${an(slab)}% slab`, set: { asset: 4, slab } });
/** The highest slab the tax on the page reached, read from its own sum. */
const topSlab = (r: Result) => Math.max(5, ...(r.working.find((w) => w.title.endsWith('income tax'))?.lines ?? []).map((l) => +(/^(\d+)% on /.exec(l.label)?.[1] ?? 0)));

/** The other steps of a page's journey (src/data/journeys.ts), each opened on the reader's figures. A step no figure leads to is left out, and is linked bare. */
const TRAILS: Record<string, Route> = {
  'home-loan-eligibility-calculator': (v, r) => { const loan = lent(r); return [homeEmi(Math.max(100000, loan), v.rate!, v.years!), compareOn(loan, v.rate!, v.years!, true), prepay(loan, v.rate!, v.years!), transfer(loan, v.years! * 12, v.rate!, 0.5)]; },
  'home-loan-emi-calculator': (v, r) => [salaryFor(v.amount!, exact(r.headline.value) ?? 0, v.rate!, v.years!), compareOn(v.amount!, v.rate!, v.years!, true), prepay(v.amount!, v.rate!, v.years!), transfer(v.amount!, v.years! * 12, v.rate!, 0.5)],
  'loan-offer-comparison-calculator': (v, r) => [salaryFor(v.amount!, of(r, 'Monthly EMI') || v.amount! / 100, v.rateA!, v.years!), homeEmi(Math.max(100000, v.amount!), v.rateA!, v.years!), prepay(v.amount!, Math.min(36, v.rateA!), v.years!), transfer(v.amount!, v.years! * 12, v.rateA!, 0.5)],
  'loan-prepayment-calculator': (v, r) => [salaryFor(v.amount!, of(r, 'EMI') || v.amount! / 100, v.rate!, v.years!), homeEmi(Math.max(100000, v.amount!), v.rate!, v.years!), compareOn(v.amount!, v.rate!, v.years!, true), transfer(v.amount!, v.years! * 12, v.rate!, 0.5)],
  'home-loan-balance-transfer-calculator': (v, r) => { const years = Math.min(30, Math.max(1, Math.round(v.left! / 12))); return [salaryFor(v.owed!, of(r, 'New EMI') || v.owed! / 100, v.next!, years), homeEmi(Math.max(100000, v.owed!), v.next!, years), compareOn(v.owed!, v.next!, years, true), prepay(v.owed!, v.next!, years)]; },
  'salary-calculator': (v, r) => { const gross = exact(r.working[0]?.lines.at(-1)?.value ?? '') ?? v.ctc!; return [hraOn((v.ctc! * v.basic!) / 100), { to: 'income-tax-calculator', ask: `Old or new regime on ${short(gross)} gross salary`, set: { salary: gross, ...(v.regime ? { deductions: v.deductions! } : {}) } }, debtSold(topSlab(r))]; },
  'hra-calculator': (v, r) => { const pay = v.salary! * 2, rest = exact(r.headline.value) ?? 0; return [inHand(pay, `In-hand pay on ${an(short(pay))} CTC`), { to: 'income-tax-calculator', ask: `Tax on ${short(pay)} salary with this exempt HRA`, set: { salary: Math.min(1e9, pay), by: 1, rest: Math.min(9e7, rest) }, show: (x) => ({ label: 'Tax in the old regime', value: x.bars!.rows[1]!.shown }) }, debtSold(v.slab || Math.max(5, ...taxFor('old', { salary: pay, other: 0, age: 0, deductions: rest }).slabs.filter((l) => l.amount > 0).map((l) => l.ratePct)))]; },
  'income-tax-calculator': (v, r) => [inHand(v.salary!), hraOn(v.salary! / 2), debtSold(topSlab(r))],
  'sip-calculator': grown,
  'step-up-sip-calculator': grown,
  'retirement-calculator': (v, r) => { const m = Math.max(100, exact(r.headline.value) ?? 100); return [sip(m, v.yearsTo!), ...ROUTES['retirement-calculator']!(v, r).filter((s) => s.to === 'swp-calculator'), buys(v.spend!, v.yearsTo!, v.inflation)]; },
  'swp-calculator': (v, r) => ROUTES['swp-calculator']!(v, r),
  'purchasing-power-calculator': (v, r) => ROUTES['purchasing-power-calculator']!(v, r),
  'dscr-calculator': (v, r) => [cycleOn(v.profit!), ...ROUTES['dscr-calculator']!(v, r).filter((s) => s.to === 'apr-calculator')],
  'working-capital-calculator': (v, r) => [...ROUTES['working-capital-calculator']!(v, r).filter((s) => s.to !== 'profit-margin-calculator')].reverse(),
  'apr-calculator': (v) => [{ to: 'dscr-calculator', ask: `DSCR with ${an(short(v.amount!))} business loan`, set: { loan: v.amount!, rate: Math.min(30, v.rate!), years: Math.min(20, v.years!) } }, { to: 'working-capital-calculator', ask: 'Working capital for a business', set: { cut: 10 } }],
};
export const trailFor = (slug: string, v: Values, r: Result): Step[] => (r.problem ? [] : TRAILS[slug]?.(v, r) ?? []);
/** The three cards. A page on a journey leads first to the steps after it, in order; what room is left goes to its own route. Where that route already
 * says every later step in that order it stands as it is: a withdrawal plan that runs dry leads with the way to fill the gap. */
export function stepsFor(slug: string, v: Values, r: Result): Step[] {
  if (r.problem) return [];
  const on = journeyOf(slug), own = ROUTES[slug]?.(v, r) ?? [];
  const later = on ? trailFor(slug, v, r).filter((s) => (journeyOf(s.to)?.journey === on.journey ? journeyOf(s.to)!.at : -1) > on.at) : [];
  const three = own.slice(0, 3), said = three.filter((s) => later.some((l) => l.to === s.to)).map((s) => s.to).join();
  if (said === later.map((l) => l.to).join()) return three;
  return [...later, ...own.filter((s) => !later.some((l) => l.to === s.to))].slice(0, 3);
}
