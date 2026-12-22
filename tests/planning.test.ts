/**
 * The planning sums (engine/planning.ts), each checked two ways:
 *  1. against a second working written here, differently (a closed formula, or a month-by-month walk with its own loops);
 *  2. where one exists, against a public worked figure from outside this repo, with its source and the day it was read.
 * Public figures: fincalculator.in's own pages, read with curl on 22-12-2026 (their defaults that day). They are an outside
 * check on the convention, not a source of ours; where their model differs from ours, only the part that is the same is compared.
 */
import { describe, expect, it } from 'vitest';
import { corpusFor, lumpOrSip, realReturn, rentVsBuy, retirement, sipDelay, type RentBuyInput } from '../engine/planning';
import { goalSip, grow, sipFactor, withdraw } from '../engine/everyday';

describe('retirement', () => {
  it('the corpus is the worth, on the day of retiring, of every month\'s spending', () => {
    const bad: string[] = [];
    for (const [w, pct, years, rise] of [[100000, 8, 25, 6], [214594, 7, 30, 5], [50000, 0, 10, 0], [75000, 6, 20, 6], [30000, 10, 1, 4]] as const) {
      // Second working: each withdrawal discounted on its own. Month k (from 0) of year y takes w × (1 + rise)^(y − 1), and is
      // worth that ÷ (1 + pct/12)^(months before it).
      let pv = 0;
      for (let y = 1; y <= years; y++) for (let m = 0; m < 12; m++) pv += (w * Math.pow(1 + rise / 100, y - 1)) / Math.pow(1 + pct / 1200, (y - 1) * 12 + m);
      const c = corpusFor(w, pct, years, rise);
      if (c < pv || c - pv > 1.01) bad.push(`${w}/${pct}/${years}/${rise}: ${c} vs ${pv}`);
      if (withdraw(c, w, pct, years, rise).lastsMonths !== undefined) bad.push(`${w}/${pct}/${years}: the corpus runs out`);
      if (withdraw(c - 2, w, pct, years, rise).lastsMonths !== years * 12) bad.push(`${w}/${pct}/${years}: ₹2 less should fall short in the last month`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹50,000 a month today is ₹2.87 lakh a month after 30 years of 6% (fincalculator.in/retirement-calculator, 22-12-2026)', () => {
    // "Monthly expense at retirement (inflated) ₹2.87 L". Their corpus is a different model (a withdrawal rate, ours a set number of years).
    const r = retirement({ spendNow: 50000, yearsTo: 30, yearsIn: 25, inflationPct: 6, beforePct: 12, afterPct: 8 });
    expect(r.spendThen).toBe(Math.round(50000 * 1.06 ** 30));
    expect((r.spendThen / 100000).toFixed(2)).toBe('2.87');
    // Their SIP step is ours: "Gap = ₹8.62 Cr − ₹59.92 L ... SIP = ... = ₹22,709 a month" for ₹2 lakh saved, 12%, 30 years.
    const theirCorpus = (50000 * 12 * 1.06 ** 30) / 0.04;
    expect((theirCorpus / 1e7).toFixed(2)).toBe('8.62');
    expect(goalSip({ target: theirCorpus, years: 30, annualPct: 12, start: 200000 }).monthly).toBe(22709);
  });
  it('the SIP reaches the corpus, the table chains from building into spending, and nothing is lost', () => {
    const r = retirement({ spendNow: 50000, yearsTo: 25, yearsIn: 25, inflationPct: 6, beforePct: 12, afterPct: 8, saved: 500000 });
    expect(r.reached).toBeGreaterThanOrEqual(r.corpus);
    expect(grow({ start: 500000, monthly: r.monthly - 1, annualPct: 12, years: 25 }).value).toBeLessThan(r.corpus);
    expect(r.monthly).toBe(Math.ceil((r.corpus - 500000 * 1.12 ** 25) / sipFactor(12, 300))); // closed form of the SIP
    expect(r.years.length).toBe(50);
    let prev = 0;
    for (const y of r.years) { expect(Math.abs(prev + y.paidIn - y.takenOut + y.growth - y.value)).toBeLessThanOrEqual(2); prev = y.value; }
    expect(r.years[24]!.value).toBe(r.reached);
    expect(r.years.at(-1)!.value).toBe(r.left);
    expect(r.left).toBeGreaterThanOrEqual(0);
    expect(r.left).toBeLessThan(r.spendLast * 12); // the SIP is rounded up by under a rupee a month; what that leaves is small
    expect(r.spendLast).toBe(Math.round(r.spendThen * 1.06 ** 24));
    expect(r.invested).toBe(500000 + r.monthly * 300);
    // The need taken apart: all the spending, less what the money earns while it is drawn down.
    const w = withdraw(r.corpus, r.spendThen, 8, 25, 6);
    expect(r.need.spent).toBe(w.totalWithdrawn);
    expect(r.need.spent - r.need.earned + r.need.left).toBe(r.corpus);
    expect(r.need.left).toBe(w.left);
    expect(r.need.left).toBeLessThan(r.spendLast);
    // With no return in retirement, nothing is earned: the need is the spending itself and the rupee left over.
    const flat = retirement({ spendNow: 50000, yearsTo: 25, yearsIn: 25, inflationPct: 6, beforePct: 12, afterPct: 0 });
    expect(flat.need.earned).toBe(0);
    expect(flat.corpus).toBe(flat.need.spent + flat.need.left);
    expect(Math.abs(r.need.earned - w.rows.reduce((s, y) => s + y.growth, 0))).toBeLessThanOrEqual(w.rows.length);
  });
  it('moves the right way', () => {
    const base = { spendNow: 50000, yearsTo: 25, yearsIn: 25, inflationPct: 6, beforePct: 12, afterPct: 8 };
    const r = retirement(base);
    expect(retirement({ ...base, afterPct: 7 }).corpus).toBeGreaterThan(r.corpus);
    expect(retirement({ ...base, yearsIn: 30 }).corpus).toBeGreaterThan(r.corpus);
    expect(retirement({ ...base, inflationPct: 5 }).corpus).toBeLessThan(r.corpus);
    expect(retirement({ ...base, beforePct: 10 }).monthly).toBeGreaterThan(r.monthly);
    expect(retirement({ ...base, beforePct: 10 }).corpus).toBe(r.corpus);
    expect(retirement({ ...base, saved: 1000000 }).monthly).toBeLessThan(r.monthly);
    const rich = retirement({ ...base, saved: 500000000 });
    expect(rich).toMatchObject({ monthly: 0, alreadyThere: true });
    expect(rich.left).toBeGreaterThan(0);
  });
  it('when the money earns exactly what prices rise by each month, the corpus is close to the months × the first month\'s spending', () => {
    // Not exact: prices step once a year, the return is monthly. But at no return and no price rise it is exact.
    expect(corpusFor(40000, 0, 20, 0)).toBe(40000 * 240 + 1); // the least amount that leaves something after the last month
  });
});

describe('starting a SIP late', () => {
  it('public figures: ₹10,000 a month at 12% to a date 15 years away (fincalculator.in/delay-in-sip-calculator, 22-12-2026)', () => {
    // "If Started Today ₹50.46 L ... After 12 Mo Delay ₹43.64 L ... Total Wealth Lost Forever ₹6.82 L ... ₹11,562 / mo"
    // "2 Years Delay Maturity Value ₹37.59 L Compounding Loss ₹12.86 L Catch-Up SIP Needed ₹13,422/mo"
    // "5 Years Delay Maturity Value ₹23.23 L Compounding Loss ₹27.22 L Catch-Up SIP Needed ₹21,717/mo"
    const lakh = (n: number) => (n / 100000).toFixed(2);
    const one = sipDelay(10000, 12, 15, 1)!, two = sipDelay(10000, 12, 15, 2)!, five = sipDelay(10000, 12, 15, 5)!;
    expect([lakh(one.now.value), lakh(one.later.value), lakh(one.cost), one.catchUp]).toEqual(['50.46', '43.64', '6.82', 11562]);
    // Their catch-up SIP is rounded to the nearest rupee; ours is rounded up so that it reaches the amount, which can be ₹1 more.
    expect([lakh(two.later.value), lakh(two.cost), two.catchUp - 13422]).toEqual(['37.59', '12.86', 1]);
    expect([lakh(five.later.value), lakh(five.cost), five.catchUp - 21717]).toEqual(['23.23', '27.22', 1]);
    expect(one.skipped).toBe(120000);
  });
  it('the cost is exactly what the skipped instalments would have grown to', () => {
    const bad: string[] = [];
    for (const m of [2000, 10000, 55000]) for (const pct of [0, 8, 12]) for (const [years, d] of [[15, 1], [20, 5], [30, 10], [3, 2]] as const) {
      const x = sipDelay(m, pct, years, d)!;
      // Second working: the first d years of instalments as their own SIP, then left alone, growing a twelfth of the rate a month.
      const want = m * sipFactor(pct, d * 12) * Math.pow(1 + pct / 1200, (years - d) * 12);
      if (Math.abs(x.cost - want) > 2) bad.push(`${m}/${pct}/${years}/${d}: ${x.cost} vs ${want}`);
      if (grow({ monthly: x.catchUp, annualPct: pct, years: years - d }).value < x.now.value) bad.push(`${m}/${pct}/${years}/${d}: catch-up falls short`);
      if (grow({ monthly: x.catchUp - 1, annualPct: pct, years: years - d }).value >= x.now.value) bad.push(`${m}/${pct}/${years}/${d}: catch-up is too much`);
      if (x.rows.at(-1)!.gap !== x.cost || x.rows[d - 1]!.later !== 0 || x.rows[d]!.later <= 0) bad.push(`${m}/${pct}/${years}/${d}: rows`);
    }
    expect(bad).toEqual([]);
  });
  it('a longer wait costs more, no wait costs nothing, and a wait with no time left is refused', () => {
    expect(sipDelay(10000, 12, 15, 3)!.cost).toBeGreaterThan(sipDelay(10000, 12, 15, 2)!.cost);
    expect(sipDelay(10000, 12, 15, 0)).toMatchObject({ cost: 0, skipped: 0, catchUp: 10000 });
    expect(sipDelay(10000, 12, 5, 5)).toBeUndefined();
  });
});

describe('one lump sum or the same money in instalments', () => {
  it('each side is the closed formula of its own page', () => {
    const bad: string[] = [];
    for (const total of [120000, 1200000, 5000000]) for (const pct of [0, 8, 12]) for (const years of [1, 5, 10, 20]) {
      const x = lumpOrSip(total, pct, years);
      const lump = total * Math.pow(1 + pct / 100, years), sip = (total / (years * 12)) * sipFactor(pct, years * 12);
      if (Math.abs(x.lump.value - lump) > 1 || Math.abs(x.sip.value - sip) > 1) bad.push(`${total}/${pct}/${years}`);
      if (x.sip.invested !== total || x.lump.invested !== total) bad.push(`${total}/${pct}/${years}: not the same money`);
      if (x.ahead < 0 || (pct === 0) !== (x.ahead === 0)) bad.push(`${total}/${pct}/${years}: ahead ${x.ahead}`);
      if (x.rows.at(-1)!.gap !== x.ahead || x.rows.at(-1)!.paidIn !== total) bad.push(`${total}/${pct}/${years}: rows`);
    }
    expect(bad).toEqual([]);
  });
  it('public figures, through each side\'s own page (fincalculator.in/lumpsum-calculator and /sip, 22-12-2026)', () => {
    // ₹1 lakh at 12% for 10 years is ₹3,10,585; ₹3,000 a month at 12% for 10 years is ₹6,97,017.
    const x = lumpOrSip(360000, 12, 10);
    expect(x.monthly).toBe(3000);
    expect(x.sip.value).toBe(697017);
    expect(x.lump.value).toBe(Math.round(3.6 * 310584.8208)); // 3.6 × the ₹1 lakh figure before rounding
  });
});

describe('a return after tax and rising prices', () => {
  it('a year-by-year walk gives the same value and the same tax', () => {
    const bad: string[] = [];
    for (const pct of [0, 7, 12]) for (const tax of [0, 10, 31.2]) for (const infl of [0, 6]) for (const years of [1, 10, 25]) {
      const x = realReturn({ amount: 100000, annualPct: pct, taxPct: tax, inflationPct: infl, years });
      let v = 100000, paid = 0;
      for (let y = 0; y < years; y++) { const gain = (v * pct) / 100, t = (gain * tax) / 100; paid += t; v += gain - t; } // second working
      if (Math.abs(x.value - v) > 1 || Math.abs(x.taxPaid - paid) > 1) bad.push(`${pct}/${tax}/${infl}/${years}: ${x.value} vs ${v}; tax ${x.taxPaid} vs ${paid}`);
      if (Math.abs(x.buys - v / Math.pow(1 + infl / 100, years)) > 1) bad.push(`${pct}/${tax}/${infl}/${years}: buys`);
      // The real rate is the one steady rate that turns the amount into what it buys.
      if (Math.abs(100000 * Math.pow(1 + x.realPct / 100, years) - x.buys) > 2) bad.push(`${pct}/${tax}/${infl}/${years}: real rate`);
      if (tax === 0 && x.value !== x.untaxed) bad.push('no tax should match untaxed');
      if (x.rows.at(-1)!.value !== x.value || x.rows.some((r) => r.value - r.buys !== r.lost)) bad.push('rows');
    }
    expect(bad).toEqual([]);
  });
  it('7% taxed at 30% with prices rising 6%: 4.9% after tax, and behind prices', () => {
    const x = realReturn({ amount: 100000, annualPct: 7, taxPct: 30, inflationPct: 6, years: 10 });
    expect(x.afterTaxPct).toBeCloseTo(4.9, 10);
    expect(x.realPct).toBeCloseTo((1.049 / 1.06 - 1) * 100, 10);
    expect(x.roughPct).toBeCloseTo(-1.1, 10);
    expect(x.realPct).toBeGreaterThan(x.roughPct);
    expect(x.buys).toBeLessThan(100000);
    // At the keep-up return the money exactly holds its buying power.
    expect(x.keepUpPct).toBeCloseTo(6 / 0.7, 10);
    expect(realReturn({ amount: 100000, annualPct: x.keepUpPct!, taxPct: 30, inflationPct: 6, years: 10 }).realPct).toBeCloseTo(0, 9);
    expect(realReturn({ amount: 100000, annualPct: 7, taxPct: 100, inflationPct: 6, years: 3 }).keepUpPct).toBeUndefined();
  });
});

describe('renting against buying', () => {
  const base: RentBuyInput = { price: 10000000, downPct: 20, costsPct: 0, loanPct: 8.5, loanYears: 20, rent: 25000, rentRisePct: 5, homeGrowthPct: 5, investPct: 10, stayYears: 10 };

  /** Second working: both households walked month by month with loops written here. */
  function walk(x: RentBuyInput) {
    const down = Math.round((x.price * x.downPct) / 100), costs = Math.round((x.price * x.costsPct) / 100), loan = x.price - down;
    const i = x.loanPct / 1200, n = x.loanYears * 12;
    const emi = loan > 0 ? Math.ceil((loan * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1) - 1e-9) : 0;
    let owed = loan, buyerPot = 0, renterPot = 0, renterStart = down + costs, rent = x.rent;
    for (let y = 1; y <= x.stayYears; y++) {
      for (let m = 0; m < 12; m++) {
        let pay = 0;
        if (owed > 0) { const int = Math.round(owed * i); pay = Math.min(emi, owed + int); owed -= pay - int; }
        buyerPot = (buyerPot + Math.max(0, rent - pay)) * (1 + x.investPct / 1200);
        renterPot = (renterPot + Math.max(0, pay - rent)) * (1 + x.investPct / 1200);
      }
      renterStart *= 1 + x.investPct / 100;
      rent = Math.round(x.rent * Math.pow(1 + x.rentRisePct / 100, y));
    }
    const home = x.price * Math.pow(1 + x.homeGrowthPct / 100, x.stayYears);
    return { emi, owed, buyer: home - owed + buyerPot, renter: renterStart + renterPot };
  }

  it('agrees with a month-by-month walk while the loan runs', () => {
    const bad: string[] = [];
    const cases: Partial<RentBuyInput>[] = [{}, { stayYears: 20 }, { rent: 90000, rentRisePct: 8 }, { downPct: 50, costsPct: 7, stayYears: 5 }, { rent: 40000, rentRisePct: 10, stayYears: 15, loanYears: 15 }, { investPct: 0, homeGrowthPct: 0 }, { price: 3500000, rent: 12000, loanPct: 9.25, loanYears: 25, stayYears: 7 }];
    for (const c of cases) {
      const x = { ...base, ...c }, got = rentVsBuy(x)!, want = walk(x);
      if (got.emi !== want.emi || got.owed !== want.owed) bad.push(`${JSON.stringify(c)}: loan ${got.emi}/${got.owed} vs ${want.emi}/${want.owed}`);
      // The engine rounds each year's pieces to the rupee; the walk does not. A few hundred rupees in crores is rounding.
      if (Math.abs(got.buyer - want.buyer) > 300 || Math.abs(got.renter - want.renter) > 300) bad.push(`${JSON.stringify(c)}: ${got.buyer}/${got.renter} vs ${want.buyer}/${want.renter}`);
    }
    expect(bad).toEqual([]);
  });
  it('after the loan is repaid the buyer invests the whole rent (within the spread of the last, smaller instalment)', () => {
    const x = { ...base, loanYears: 5, stayYears: 12 }, got = rentVsBuy(x)!, want = walk(x);
    expect(got.owed).toBe(0);
    expect(got.rows[5]!.emi).toBe(0);
    expect(Math.abs(got.buyer - want.buyer) / want.buyer).toBeLessThan(0.001);
    expect(Math.abs(got.renter - want.renter) / want.renter).toBeLessThan(0.001);
    expect(got.buyerInvested).toBeGreaterThan(0);
  });
  it('public figures: a ₹1 crore home, 20% down, 8.5% for 20 years (fincalculator.in/rent-vs-buy-calculator, 22-12-2026)', () => {
    // "Monthly Home EMI ₹69,426 ... Yr 1 ... Home Value ₹1.06 Cr Loan Balance ₹78.41 L ... Yr 2 ... Loan Balance ₹76.67 L"
    // Only the loan and the home's price are compared: their model also has upkeep, selling costs and tax, which ours leaves out.
    const r = rentVsBuy({ ...base, homeGrowthPct: 6 })!;
    expect(r.emi).toBe(69426);
    expect((r.rows[0]!.owed / 100000).toFixed(2)).toBe('78.41');
    expect((r.rows[1]!.owed / 100000).toFixed(2)).toBe('76.67');
    expect((r.rows[0]!.homeValue / 10000000).toFixed(2)).toBe('1.06');
  });
  it('the level growth rate really does level the two', () => {
    for (const c of [{}, { rent: 60000 }, { stayYears: 20, investPct: 12 }]) {
      const x = { ...base, ...c }, r = rentVsBuy(x)!;
      const level = rentVsBuy({ ...x, homeGrowthPct: r.tieGrowthPct! })!;
      expect(Math.abs(level.buyer - level.renter)).toBeLessThanOrEqual(2);
    }
  });
  it('moves the right way, and adds up', () => {
    const r = rentVsBuy(base)!;
    expect(r.down + r.loan).toBe(base.price);
    expect(rentVsBuy({ ...base, homeGrowthPct: 8 })!.buyer).toBeGreaterThan(r.buyer);
    expect(rentVsBuy({ ...base, homeGrowthPct: 8 })!.renter).toBe(r.renter);
    expect(rentVsBuy({ ...base, investPct: 12 })!.renter).toBeGreaterThan(r.renter);
    expect(rentVsBuy({ ...base, costsPct: 7 })!.renter).toBeGreaterThan(r.renter);
    expect(rentVsBuy({ ...base, costsPct: 7 })!.buyer).toBe(r.buyer);
    expect(r.rows.at(-1)).toMatchObject({ buyer: r.buyer, renter: r.renter, owed: r.owed, homeValue: r.homeValue });
    expect(r.rentPaid).toBe(r.rows.reduce((s, y) => s + y.rent * 12, 0));
    expect(r.by).toBe(Math.abs(r.buyer - r.renter));
    expect(r.renterStart + r.renterSaved).toBe(r.renter);
    expect(r.renterStart).toBe(Math.round(2000000 * 1.1 ** 10));
    expect(r.homeValue - r.owed + r.buyerInvested).toBe(r.buyer);
    // No loan at all: the buyer pays in full and invests the whole rent each month.
    const cash = rentVsBuy({ ...base, downPct: 100 })!;
    expect(cash).toMatchObject({ loan: 0, emi: 0, owed: 0, interestPaid: 0 });
    expect(cash.buyerInvested).toBeGreaterThan(0);
  });
});
