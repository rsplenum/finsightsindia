/**
 * The planning sums, one module for every page that needs them: a retirement corpus and the SIP that reaches it, the cost of
 * starting a SIP late, one lump sum against the same money in instalments, a return after tax and rising prices, and renting
 * against buying a home. Pure TypeScript, no DOM, no dates, no law.
 *
 * Nothing here has a growth or loan formula of its own. Every figure is put together from the everyday sums (`grow`,
 * `goalSip`, `withdraw`, `inflation`, `cagr` in engine/everyday.ts) and the loan schedule (`emiLoan` in engine/loans.ts), so
 * a planning page and the plain SIP, lump sum, withdrawal and EMI pages can never disagree. Their conventions carry over:
 * instalments go in at the start of each month and earn a twelfth of the yearly return a month; a lump sum compounds once a
 * year; a withdrawal comes out at the start of each month.
 *
 * Every rate of return, growth or price rise is the reader's assumption. Each sum is worked a second way in tests/planning.test.ts.
 */
import { cagr, goalSip, grow, inflation, rupee, withdraw, type Growth } from './everyday';
import { emiLoan } from './loans';
import { leastWhole } from './util';

/* ───────── Retirement ───────── */

export interface RetireInput {
  /** Monthly spending at today's prices. */
  spendNow: number;
  yearsTo: number; yearsIn: number;
  inflationPct: number;
  /** Yearly return while building the money, and while living on it. */
  beforePct: number; afterPct: number;
  /** Already set aside for retirement. */
  saved?: number;
}
export interface RetireYear { year: number; phase: 'build' | 'spend'; paidIn: number; takenOut: number; growth: number; value: number }
export interface Retirement {
  /** Monthly spending in the first year of retirement, after prices have risen for `yearsTo` years. */
  spendThen: number;
  /** Monthly spending in the last year of retirement. */
  spendLast: number;
  /** The least whole-rupee amount, on the day of retiring, from which every month's spending can be drawn. */
  corpus: number;
  /** The monthly SIP from now that reaches it (0 when today's savings alone will). */
  monthly: number;
  fromSaved: number; alreadyThere: boolean;
  /** Savings today plus every instalment. */
  invested: number;
  /** What the plan holds on the day of retiring: the corpus, or a little over because the SIP is rounded up. */
  reached: number;
  spentInAll: number;
  /** What is left after the last month's spending. */
  left: number;
  /** The need taken apart: every month of retirement spending added up, and the part of it that the money's own earnings
   * pay for while it is drawn down. spent − earned + left = corpus, where `left` is the rupee or so that remains because the
   * corpus is a whole number of rupees. */
  need: { spent: number; earned: number; left: number };
  years: RetireYear[];
}

/** The least whole-rupee corpus from which `monthly`, rising `risePct` a year, can be drawn every month for `years` years. */
export function corpusFor(monthly: number, annualPct: number, years: number, risePct: number): number {
  if (monthly <= 0) return 0;
  const most = Math.ceil(monthly * 12 * years * Math.pow(1 + risePct / 100, years)) + 1; // enough even at no return
  return leastWhole(0, most, (c) => withdraw(c, monthly, annualPct, years, risePct).lastsMonths === undefined);
}

export function retirement(x: RetireInput): Retirement {
  const saved = x.saved ?? 0;
  const spendThen = inflation(x.spendNow, x.inflationPct, x.yearsTo).later;
  const corpus = corpusFor(spendThen, x.afterPct, x.yearsIn, x.inflationPct);
  const goal = goalSip({ target: corpus, years: x.yearsTo, annualPct: x.beforePct, start: saved });
  const build = grow({ start: saved, monthly: goal.monthly, annualPct: x.beforePct, years: x.yearsTo });
  const spend = withdraw(build.value, spendThen, x.afterPct, x.yearsIn, x.inflationPct);
  const exact = withdraw(corpus, spendThen, x.afterPct, x.yearsIn, x.inflationPct);
  const spent = exact.totalWithdrawn;
  const years: RetireYear[] = [
    ...build.years.map((r) => ({ year: r.year, phase: 'build' as const, paidIn: r.paidIn, takenOut: 0, growth: r.growth, value: r.value })),
    ...spend.rows.map((r) => ({ year: x.yearsTo + r.year, phase: 'spend' as const, paidIn: 0, takenOut: r.withdrawn, growth: r.growth, value: r.close })),
  ];
  return {
    spendThen, spendLast: spend.lastMonthly, corpus, monthly: goal.monthly, fromSaved: goal.fromStart, alreadyThere: goal.alreadyThere,
    invested: build.invested, reached: build.value, spentInAll: spend.totalWithdrawn, left: spend.left, need: { spent, earned: Math.max(0, rupee(spent + exact.left - corpus)), left: exact.left }, years,
  };
}

/* ───────── Starting a SIP late ───────── */

export interface Delay {
  now: Growth; later: Growth;
  /** What the late start ends with less: now.value − later.value. */
  cost: number;
  /** The instalments never paid. */
  skipped: number;
  /** The monthly SIP that, started late, still reaches what the on-time SIP reaches. */
  catchUp: number;
  rows: { year: number; now: number; later: number; gap: number }[];
}

/** The same monthly SIP to the same end date, started today or `delayYears` later. Undefined when the delay leaves no time. */
export function sipDelay(monthly: number, annualPct: number, years: number, delayYears: number): Delay | undefined {
  if (delayYears >= years || delayYears < 0) return undefined;
  const now = grow({ monthly, annualPct, years }), later = grow({ monthly, annualPct, years: years - delayYears });
  const rows = now.years.map((r) => {
    const l = r.year > delayYears ? later.years[r.year - delayYears - 1]!.value : 0;
    return { year: r.year, now: r.value, later: l, gap: r.value - l };
  });
  return {
    now, later, cost: now.value - later.value, skipped: rupee(monthly * 12 * delayYears),
    catchUp: delayYears === 0 ? monthly : goalSip({ target: now.value, years: years - delayYears, annualPct }).monthly, rows,
  };
}

/* ───────── One lump sum, or the same money in instalments ───────── */

export interface LumpOrSip {
  total: number;
  /** total ÷ months: may carry paise. */
  monthly: number;
  lump: Growth; sip: Growth;
  /** lump.value − sip.value: never below 0 at a steady return. */
  ahead: number;
  rows: { year: number; lump: number; sip: number; paidIn: number; gap: number }[];
}

/** The same total, all in on day one or spread evenly over every month of the period, at one steady return. */
export function lumpOrSip(total: number, annualPct: number, years: number): LumpOrSip {
  const monthly = total / (years * 12);
  const lump = grow({ start: total, annualPct, years }), sip = grow({ monthly, annualPct, years });
  const rows = lump.years.map((r, i) => ({ year: r.year, lump: r.value, sip: sip.years[i]!.value, paidIn: sip.years[i]!.totalPaidIn, gap: r.value - sip.years[i]!.value }));
  return { total, monthly, lump, sip, ahead: lump.value - sip.value, rows };
}

/* ───────── A return after tax and rising prices ───────── */

export interface RealInput { amount: number; annualPct: number; taxPct: number; inflationPct: number; years: number }
export interface Real {
  /** The return left after tax on each year's gain. */
  afterTaxPct: number;
  /** The return after tax and prices: (1 + after tax) ÷ (1 + inflation) − 1. Below 0 the money buys less each year. */
  realPct: number;
  /** The shortcut, after tax − inflation, which is always a little off. */
  roughPct: number;
  /** The return before tax at which the money just keeps up with prices; undefined when tax takes the whole gain. */
  keepUpPct: number | undefined;
  /** What the amount grows to with no tax, and with tax taken each year. */
  untaxed: number; value: number;
  taxPaid: number;
  /** What `value` buys at today's prices. */
  buys: number;
  rows: { year: number; value: number; buys: number; lost: number }[];
}

/** Tax is taken every year from that year's gain (as with deposit interest), and what is left stays invested. */
export function realReturn(x: RealInput): Real {
  const keep = 1 - x.taxPct / 100, afterTaxPct = x.annualPct * keep;
  const net = grow({ start: x.amount, annualPct: afterTaxPct, years: x.years });
  const untaxed = grow({ start: x.amount, annualPct: x.annualPct, years: x.years }).value;
  let taxPaid = 0, open = x.amount;
  const rows = net.years.map((r) => {
    taxPaid += (open * x.annualPct * x.taxPct) / 10000; open *= 1 + afterTaxPct / 100;
    const buys = inflation(r.value, x.inflationPct, r.year).buys;
    return { year: r.year, value: r.value, buys, lost: r.value - buys };
  });
  return {
    afterTaxPct, realPct: ((1 + afterTaxPct / 100) / (1 + x.inflationPct / 100) - 1) * 100, roughPct: afterTaxPct - x.inflationPct,
    keepUpPct: keep > 0 ? x.inflationPct / keep : undefined,
    untaxed, value: net.value, taxPaid: rupee(taxPaid), buys: rows[rows.length - 1]!.buys, rows,
  };
}

/* ───────── Renting against buying ───────── */

export interface RentBuyInput {
  price: number;
  /** Down payment, and one-time buying costs (stamp duty, registration, brokerage), each as a percent of the price. */
  downPct: number; costsPct: number;
  loanPct: number; loanYears: number;
  /** Rent a month today, and its rise each year. */
  rent: number; rentRisePct: number;
  /** Growth a year in the home's price, and the return a year on money invested instead. */
  homeGrowthPct: number; investPct: number;
  stayYears: number;
}
export interface RentBuyYear {
  year: number;
  /** Rent a month this year, and the loan's instalment a month this year (0 once the loan is repaid). */
  rent: number; emi: number;
  homeValue: number; owed: number;
  /** What each household has at the year's end: the buyer's home less the loan, plus anything invested; the renter's investments. */
  buyer: number; renter: number;
}
export interface RentBuy {
  down: number; costs: number; loan: number;
  /** The first instalment a month; 0 when there is no loan. */
  emi: number;
  rows: RentBuyYear[];
  homeValue: number; owed: number;
  /** The buyer's side investments at the end (months in which rent would have cost more than the instalment). */
  buyerInvested: number;
  buyer: number; renter: number;
  /** The renter's two parts: the down payment and costs, invested on day one and grown; and the monthly savings, grown. */
  renterStart: number; renterSaved: number;
  ahead: 'buy' | 'rent' | 'same';
  by: number;
  rentPaid: number; interestPaid: number;
  /** The yearly growth in the home's price at which the two end level; undefined when no growth can level them. */
  tieGrowthPct: number | undefined;
}

/**
 * Two households with the same money. Each starts with the down payment and buying costs in hand and each month spends the
 * larger of that month's rent and that month's loan instalment.
 *  - The buyer pays the down payment and the costs, then the instalments. In any month when rent would have cost more (rent
 *    has risen past the instalment, or the loan is repaid), the buyer invests the difference.
 *  - The renter invests the down payment and the costs on day one, pays the rent, and invests the difference in any month
 *    when the instalment would have cost more.
 * At the end the buyer has the home at its grown price, less the loan still owed, plus those investments; the renter has
 * the investments. Undefined when the figures cannot make a loan.
 */
export function rentVsBuy(x: RentBuyInput): RentBuy | undefined {
  const down = rupee((x.price * x.downPct) / 100), costs = rupee((x.price * x.costsPct) / 100), loan = rupee(x.price) - down;
  if (loan < 0 || x.stayYears < 1) return undefined;
  const s = loan > 0 ? emiLoan({ amount: loan, ratePct: x.loanPct, months: x.loanYears * 12 }) : undefined;
  if (loan > 0 && !s) return undefined;
  const N = x.stayYears;
  const home = grow({ start: x.price, annualPct: x.homeGrowthPct, years: N }).years;
  const start = grow({ start: down + costs, annualPct: x.investPct, years: N }).years;
  // What one year's monthly savings are worth at each later year-end: a SIP that runs K years less a SIP that runs K − 1
  // years is the first twelve instalments, grown K years. So `grow` does all the compounding.
  const chunk = (monthly: number, from: number): number[] => {
    const out = new Array<number>(N + 1).fill(0);
    if (monthly <= 0) return out;
    const g = grow({ monthly, annualPct: x.investPct, years: N - from + 1 }).years;
    for (let h = from; h <= N; h++) out[h] = g[h - from]!.value - (h > from ? g[h - from - 1]!.value : 0);
    return out;
  };
  const buyerSide = new Array<number>(N + 1).fill(0), renterSide = new Array<number>(N + 1).fill(0);
  const rents: number[] = [], emis: number[] = [];
  let rentPaid = 0, interestPaid = 0;
  for (let y = 1; y <= N; y++) {
    const rent = y === 1 ? rupee(x.rent) : inflation(x.rent, x.rentRisePct, y - 1).later;
    const ly = s?.years[y - 1];
    const emi = ly ? ly.paid / 12 : 0;
    rents.push(rent); emis.push(emi);
    rentPaid += rent * 12; interestPaid += ly?.interest ?? 0;
    const b = chunk(rent - emi, y), r = chunk(emi - rent, y);
    for (let h = y; h <= N; h++) { buyerSide[h]! += b[h]!; renterSide[h]! += r[h]!; }
  }
  const rows: RentBuyYear[] = [];
  for (let h = 1; h <= N; h++) {
    const owed = s?.years[h - 1]?.closing ?? 0, homeValue = home[h - 1]!.value;
    rows.push({ year: h, rent: rents[h - 1]!, emi: rupee(emis[h - 1]!), homeValue, owed, buyer: homeValue - owed + buyerSide[h]!, renter: start[h - 1]!.value + renterSide[h]! });
  }
  const last = rows[N - 1]!;
  const by = Math.abs(last.buyer - last.renter);
  // The home value at which the buyer would end level with the renter, turned back into a yearly growth rate.
  const levelValue = last.renter - buyerSide[N]! + last.owed;
  return {
    down, costs, loan, emi: s?.first ?? 0, rows, homeValue: last.homeValue, owed: last.owed, buyerInvested: buyerSide[N]!,
    buyer: last.buyer, renter: last.renter, renterStart: start[N - 1]!.value, renterSaved: renterSide[N]!, ahead: last.buyer > last.renter ? 'buy' : last.buyer < last.renter ? 'rent' : 'same', by,
    rentPaid: rupee(rentPaid), interestPaid: rupee(interestPaid),
    tieGrowthPct: levelValue > 0 ? cagr(x.price, levelValue, N) : undefined,
  };
}
