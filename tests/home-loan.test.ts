/**
 * The home loan's three ceilings (engine/home-loan.ts), every figure worked again apart from the engine.
 *
 * The expected loans, EMIs and down payments are the owner's own worked figures, from his home loan calculator at
 * arthaganit.com (Finance_tools, tests/home-sliders.test.ts, read 22-12-2026), which the method here is ported from:
 *  - ₹10,00,000 at 10% a year over 20 years has an EMI of ₹9,650.22 (the textbook annuity, r = 10/1200, n = 240), so
 *    ₹9,651 to the rupee above, and interest of 9,650.2163 × 240 − 10,00,000 = ₹13,16,052 with the EMI unrounded.
 *  - A ₹40 lakh home lends 80%, ₹32 lakh (90% would pass the ₹30 lakh band's top).
 *  - A ₹50,000 salary at a FOIR of 60%, 8.45% over 30 years: ₹39,19,000.
 *  - The least home for ₹39,19,000: above ₹30 lakh, so 80%: 39,19,000 ÷ 0.8 = 48,98,750, to the thousand above 48,99,000,
 *    whose 80% is 39,19,200, floored to 39,19,000; 48,98,000 lends only 39,18,000.
 *  - ₹25 lakh (the 90% band): 25,00,000 ÷ 0.9 = 27,77,777.8, so 27,78,000; down payment 2,78,000.
 *  - ₹1 crore (above ₹75 lakh, 75%): 1,00,00,000 ÷ 0.75 = 1,33,33,333.3, so 1,33,34,000; down payment 33,34,000.
 * One difference, on purpose: the owner's tool works total interest with the EMI unrounded; this site's loan engine rounds
 * the EMI up to the rupee and lets the last EMI take what is left, so its interest is a little lower. The test says by how much.
 * Public figure (fincalculator.in/home-loan-eligibility, read 22-12-2026, its defaults): "Net monthly income (I): ₹1.00 L
 * FOIR (F): 50% Existing EMIs (X): ₹0 Max affordable EMI (E): ₹50,000 Monthly interest rate (r): 8.5/1200 Total months (n):
 * 240 ... Eligible loan amount: ₹57.62 L".
 * The cash as a ceiling (cashCeiling, loanInReach; Rahul, 25-12-2026): cash of C is the buyer's share of a home, so at a band's
 * share p it reaches a loan of C × p ÷ (100 − p). By hand:
 *  - ₹12 lakh at 80%: 12 × 80 ÷ 20 = ₹48 lakh, on a ₹60 lakh home (80% of 60 is 48). At 90% it would reach ₹108 lakh, but
 *    that share ends at loans of ₹30 lakh; at 75%, ₹36 lakh, which is not a loan above ₹75 lakh. So ₹48 lakh.
 *  - ₹24 lakh at 80%: ₹96 lakh, but the 80% share ends at loans of ₹75 lakh; at 75%, 24 × 3 = ₹72 lakh, not above ₹75 lakh.
 *    So ₹75 lakh, on a ₹99 lakh home (80% of 99 is 79.2, held at 75).
 *  - ₹3 lakh at 90%: ₹27 lakh, on a ₹30 lakh home. ₹5 lakh at 90%: ₹45 lakh, held at ₹30 lakh, on a ₹35 lakh home (the
 *    eligibility page's own example of the step between bands); at 80% only ₹20 lakh.
 *  - ₹25 lakh: ₹75 lakh, on a ₹1 crore home (at 75% exactly ₹75 lakh, which is the 80% band's top). ₹30 lakh at 75%: ₹90 lakh,
 *    on a ₹1.2 crore home.
 * No public worked figure is cited for it: none was read from a source.
 * RBI's limits (engine/data/home-loan.json): read on rbi.org.in on 22-12-2026, Commercial Banks - Credit Facilities
 * Directions 2025, paragraph 111: up to ₹30 lakh 90%, above ₹30 lakh and up to ₹75 lakh 80%, above ₹75 lakh 75%.
 */
import { describe, expect, it } from 'vitest';
import { FOIR, LTV, MAX_YEARS, OPENING_RATE, RENT, RETIRE_AGE, caseForSalary, cashCeiling, eligibility, leastHome, loanInReach, rbiCeiling, shortfallOf } from '../engine/home-loan';
import { emiLoan } from '../engine/loans';

const pmt = (p: number, pct: number, n: number) => { const i = pct / 1200; return (p * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1); };
/** Whether `pay` a month clears `loan`, run month by month with no rounding. */
const runClears = (loan: number, pay: number, pct: number, n: number) => { let b = loan; for (let k = 0; k < n; k++) b = b * (1 + pct / 1200) - pay; return b <= 1e-6 * Math.max(1, loan); };
const rich = { salary: 200000, years: 20, ratePct: 10, foirPct: 50, otherEmi: 0 };

describe('the data', () => {
  it('holds RBI\'s three bands as read, and the stated assumptions', () => {
    expect(LTV.bands).toEqual([{ upTo: 3000000, pct: 90 }, { upTo: 7500000, pct: 80 }, { pct: 75 }]);
    expect(LTV.url).toMatch(/^https:\/\/www\.rbi\.org\.in\//);
    expect([FOIR.value, FOIR.min, FOIR.max, RETIRE_AGE, MAX_YEARS, OPENING_RATE.value]).toEqual([50, 30, 80, 60, 30, 8.45]);
  });
});

describe('the least of three', () => {
  it('the owner\'s worked case: the down payment sets a ₹10 lakh loan', () => {
    const a = eligibility({ ...rich, value: 1250000, down: 250000 })!;
    expect([a.loan, a.sets, a.emi, a.months, a.downNeeded, a.short]).toEqual([1000000, 'down', 9651, 240, 250000, 0]);
    // The owner's ₹13,16,052 is the unrounded EMI × 240 less the loan. Ours is lower by what an EMI rounded up to ₹9,651
    // repays early: under ₹1 a month, grown at the rate to the end, so under ₹760 ((1 + 10/1200)^240 − 1) ÷ (10/1200).
    const unrounded = Math.round(pmt(1000000, 10, 240) * 240 - 1000000);
    expect(unrounded).toBe(1316052);
    expect(unrounded - a.interest).toBeGreaterThanOrEqual(0);
    expect(unrounded - a.interest).toBeLessThan((Math.pow(1 + 10 / 1200, 240) - 1) / (10 / 1200));
    expect(a.interest).toBe(emiLoan({ amount: 1000000, ratePct: 10, months: 240 })!.interest);
    expect(a.schedule!.rows.at(-1)!.closing).toBe(0);
  });
  it('the owner\'s worked case: RBI\'s ceiling sets it, and the rest is asked as down payment', () => {
    const a = eligibility({ ...rich, value: 4000000, down: 0 })!;
    expect([a.loan, a.sets, a.byRbi, a.rbiPct, a.downNeeded, a.short]).toEqual([3200000, 'rbi', 3200000, 80, 800000, 800000]);
  });
  it('the owner\'s worked case: a ₹50,000 salary sets it', () => {
    const a = eligibility({ salary: 50000, years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0, value: 10000000, down: 1000000 })!;
    expect([a.loan, a.sets, a.downNeeded, a.short, a.room]).toEqual([3919000, 'salary', 6081000, 5081000, 30000]);
    // The other two would have allowed more: 80% of ₹1 crore is ₹80 lakh, past the band's ₹75 lakh top; ₹1 crore less ₹10 lakh.
    expect([a.byRbi, a.rbiPct, a.byDown]).toEqual([7500000, 80, 9000000]);
    // Second working of the salary's loan: ₹30,000 a month clears ₹39,19,000 and not ₹39,20,000.
    expect([runClears(3919000, 30000, 8.45, 360), runClears(3920000, 30000, 8.45, 360)]).toEqual([true, false]);
    expect(a.emi).toBe(Math.ceil(pmt(3919000, 8.45, 360) - 1e-9));
    expect(a.emi).toBeLessThanOrEqual(30000);
  });
  it('the owner\'s worked case: no loan when the down payment covers the home', () => {
    const a = eligibility({ ...rich, value: 2000000, down: 2000000 })!;
    expect([a.loan, a.emi, a.interest, a.sets, a.schedule]).toEqual([0, 0, 0, 'none', undefined]);
  });
  it('no loan when the EMIs already paid take the whole share', () => {
    const a = eligibility({ ...rich, otherEmi: 100000, value: 5000000, down: 1000000 })!;
    expect([a.loan, a.sets, a.bySalary, a.room]).toEqual([0, 'none', 0, 0]);
  });
  it('public figure: ₹1 lakh a month at a FOIR of 50%, 8.5% over 20 years allows ₹57.62 lakh (fincalculator.in/home-loan-eligibility, 22-12-2026)', () => {
    const a = eligibility({ salary: 100000, foirPct: 50, otherEmi: 0, ratePct: 8.5, years: 20, value: 50000000, down: 0 })!;
    // Theirs is to the rupee (₹57,61,5xx); ours is the thousand below.
    expect([a.sets, a.bySalary]).toEqual(['salary', 5761000]);
  });
  it('every answer is the least of its three, over many cases, and moves the right way', () => {
    const bad: string[] = [];
    for (const salary of [30000, 75000, 150000, 400000]) for (const otherEmi of [0, 12000]) for (const value of [1800000, 3400000, 6000000, 9500000, 20000000]) for (const share of [0, 0.1, 0.25, 0.6]) for (const years of [10, 20, 30]) {
      const x = { salary, foirPct: 55, otherEmi, ratePct: 8.75, years, value, down: Math.round(value * share) }, a = eligibility(x)!;
      if (a.loan !== Math.min(a.bySalary, a.byRbi, a.byDown)) bad.push(`${JSON.stringify(x)}: not the least`);
      if (a.loan > 0 && a.emi > a.room) bad.push(`${JSON.stringify(x)}: EMI over the room`);
      if (a.loan > 0 && a.loan + a.downNeeded !== value) bad.push(`${JSON.stringify(x)}: loan and down payment are not the value`);
      if (a.short !== Math.max(0, a.downNeeded - x.down)) bad.push(`${JSON.stringify(x)}: short`);
      const more = eligibility({ ...x, salary: salary + 10000 })!, longer = eligibility({ ...x, years: years + 5 })!, dearer = eligibility({ ...x, ratePct: 9.75 })!, owing = eligibility({ ...x, otherEmi: otherEmi + 5000 })!;
      if (more.bySalary < a.bySalary || longer.bySalary < a.bySalary || dearer.bySalary > a.bySalary || owing.bySalary > a.bySalary) bad.push(`${JSON.stringify(x)}: the salary's loan moved the wrong way`);
      if (more.loan < a.loan || owing.loan > a.loan) bad.push(`${JSON.stringify(x)}: the loan moved the wrong way`);
    }
    expect(bad).toEqual([]);
  });
  it('shows its working: the share of the salary, what ₹1 of EMI repays, RBI\'s share before a band\'s top, the age at the end', () => {
    // By hand: ₹50,000 × 60% = ₹30,000. ₹35 lakh × 90% = ₹31.5 lakh, held at ₹30 lakh. 38 now and 25 years: 63 at the last EMI, past 60.
    const a = eligibility({ salary: 50000, years: 25, ratePct: 8.45, foirPct: 60, otherEmi: 4000, value: 3500000, down: 0, age: 38 })!;
    expect([a.share, a.room, a.rbiShare, a.rbiTop, a.byRbi, a.rbiPct, a.ageAtEnd, a.pastRetire]).toEqual([30000, 26000, 3150000, 3000000, 3000000, 90, 63, true]);
    expect(Math.floor((a.room * a.perRupee) / 1000) * 1000).toBe(a.bySalary);
    const young = eligibility({ salary: 50000, years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0, value: 4000000, down: 0, age: 30 })!;
    expect([young.ageAtEnd, young.pastRetire, young.rbiTop, young.rbiShare]).toEqual([60, false, undefined, 3200000]);
    expect(eligibility({ ...rich, value: 4000000, down: 0 })!.ageAtEnd).toBeUndefined();
  });
  it('gives nothing for figures that are not a case', () => {
    expect(eligibility({ ...rich, value: 0, down: 0 })).toBeUndefined();
    expect(eligibility({ ...rich, salary: 0, value: 100, down: 0 })).toBeUndefined();
    expect(eligibility({ ...rich, foirPct: 0, value: 5000000, down: 0 })).toBeUndefined();
    expect(eligibility({ ...rich, value: NaN, down: 0 })).toBeUndefined();
  });
});

describe('RBI\'s ceiling', () => {
  it('lends each band\'s share, and holds at a band\'s top until the next band\'s share passes it', () => {
    // By hand: ₹30 lakh × 90% = ₹27 lakh. ₹35 lakh × 90% = ₹31.5 lakh, over the ₹30 lakh band, so ₹30 lakh (80% is only
    // ₹28 lakh). ₹37.5 lakh × 80% = ₹30 lakh exactly: still ₹30 lakh. ₹40 lakh × 80% = ₹32 lakh. ₹95 lakh × 80% = ₹76 lakh,
    // over the ₹75 lakh band, so ₹75 lakh (75% is only ₹71.25 lakh). ₹1.2 crore × 75% = ₹90 lakh.
    expect([3000000, 3500000, 3750000, 4000000, 9500000, 12000000].map((v) => rbiCeiling(v).amount)).toEqual([2700000, 3000000, 3000000, 3200000, 7500000, 9000000]);
    expect([3000000, 3500000, 4000000, 9500000, 12000000].map((v) => rbiCeiling(v).pct)).toEqual([90, 90, 80, 80, 75]);
  });
  it('never lends less on a dearer home, and never more than the band\'s share of it', () => {
    let last = 0;
    for (let v = 100000; v <= 30000000; v += 37000) {
      const c = rbiCeiling(v);
      expect(c.amount).toBeGreaterThanOrEqual(last);
      expect(c.amount).toBeLessThanOrEqual((v * c.pct) / 100);
      // The band the loan itself falls in allows this share: the share is never above its band's.
      const band = LTV.bands.find((b) => c.amount <= (b.upTo ?? Infinity))!;
      expect(c.pct).toBeLessThanOrEqual(band.pct);
      last = c.amount;
    }
  });
  it('the owner\'s worked cases: the least home that lends the whole loan', () => {
    expect([leastHome(3919000), leastHome(2500000), leastHome(10000000)]).toEqual([4899000, 2778000, 13334000]);
    expect([rbiCeiling(4899000).amount, rbiCeiling(4898000).amount]).toEqual([3919000, 3918000]);
    expect(leastHome(0)).toBeUndefined();
  });
});

describe('the ready case for a salary', () => {
  const b = { years: 30, ratePct: 8.45, foirPct: 60, otherEmi: 0 };
  it('the owner\'s worked case: a ₹50,000 salary starts at its loan on the least home', () => {
    const c = caseForSalary(50000, b)!;
    expect(c.x).toEqual({ ...b, salary: 50000, value: 4899000, down: 980000 });
    expect([c.a.loan, c.a.sets, c.a.short]).toEqual([3919000, 'salary', 0]);
  });
  it('gives back its own loan at every salary of the table, and none where nothing can be lent', () => {
    for (const salary of [25000, 30000, 40000, 50000, 60000, 75000, 100000, 150000, 200000, 300000]) {
      const c = caseForSalary(salary, b)!;
      expect(c.a.loan).toBe(c.a.bySalary);
      expect(c.a.byRbi).toBe(c.a.loan);
      expect(c.x.value - c.x.down).toBe(c.a.loan);
    }
    expect(caseForSalary(20000, { ...b, otherEmi: 20000 })).toBeUndefined();
  });
});

describe('the cash as a ceiling', () => {
  /** RBI's rule read straight, apart from the engine: a loan is within the limit when it is no more than its own size's share of the home. */
  const lawful = (loan: number, home: number) => loan <= (home * (loan <= 3000000 ? 90 : loan <= 7500000 ? 80 : 75)) / 100;
  /** The largest loan, to the thousand, that is lawful on the home it and the cash buy: tried one by one, in whole thousands, from ten times the cash down. */
  const byTrial = (cash: number) => { for (let loan = Math.floor(cash / 100) * 1000; loan > 0; loan -= 1000) if (lawful(loan, loan + cash)) return loan; return 0; };
  it('the cases worked by hand', () => {
    const got = [1200000, 2400000, 300000, 500000, 2500000, 3000000, 0].map((c) => { const x = cashCeiling(c)!; return [x.amount, x.pct, x.home, x.top]; });
    expect(got).toEqual([[4800000, 80, 6000000, undefined], [7500000, 80, 9900000, 7500000], [2700000, 90, 3000000, undefined], [3000000, 90, 3500000, 3000000], [7500000, 80, 10000000, 7500000], [9000000, 75, 12000000, undefined], [0, 90, 0, undefined]]);
    // The reach before a band's top: ₹24 lakh at 80% would be ₹96 lakh; ₹5 lakh at 90%, ₹45 lakh.
    expect([cashCeiling(2400000)!.share, cashCeiling(500000)!.share, cashCeiling(1200000)!.share]).toEqual([9600000, 4500000, 4800000]);
    expect([cashCeiling(-1), cashCeiling(NaN)]).toEqual([undefined, undefined]);
  });
  it('is the largest loan RBI\'s rule allows on the home it and the cash buy, tried one by one; and more cash never lowers it', () => {
    const bad: string[] = [];
    let last = 0;
    for (const cash of [0, 1000, 150000, 333000, 334000, 500000, 749000, 750000, 751000, 1234567, 1874000, 1875000, 1876000, 2400000, 2499000, 2500000, 2501000, 3100000, 5000000]) {
      const c = cashCeiling(cash);
      if (!c) { bad.push(`${cash}: the two workings disagree`); continue; }
      if (c.amount !== byTrial(cash)) bad.push(`${cash}: ${c.amount}, by trial ${byTrial(cash)}`);
      if (c.amount > 0 && !lawful(c.amount, c.home)) bad.push(`${cash}: not lawful on its own home`);
      if (lawful(c.amount + 1000, c.amount + 1000 + cash)) bad.push(`${cash}: a larger loan is lawful`);
      if (c.home !== c.amount + cash) bad.push(`${cash}: the home is not the loan and the cash`);
      if (c.amount < last) bad.push(`${cash}: less than on less cash`);
      last = c.amount;
    }
    expect(bad).toEqual([]);
  });
  it('the home page\'s six cases: an ₹80 lakh home, three salaries, two amounts of cash', () => {
    // By hand. Salary: 60% of ₹50,000 is ₹30,000 a month, which carries ₹39,19,000 at 8.45% over 30 years (the owner's worked
    // figure, above); twice and three times the EMI are checked by running the loan month by month. RBI: 80% of ₹80 lakh is
    // ₹64 lakh (75% would be ₹60 lakh; 90% is for loans up to ₹30 lakh). Cash: ₹48 lakh and ₹75 lakh, as worked above.
    const base = { foirPct: 60, otherEmi: 0, ratePct: 8.45, years: 30, value: 8000000 };
    const got = [50000, 100000, 150000].flatMap((salary) => [1200000, 2400000].map((down) => { const a = loanInReach({ ...base, salary, down })!; return [a.bySalary, a.byRbi, a.byCash, a.loan, a.sets, a.home, a.short]; }));
    expect(got).toEqual([
      [3919000, 6400000, 4800000, 3919000, 'salary', 5119000, 2881000], [3919000, 6400000, 7500000, 3919000, 'salary', 6319000, 1681000],
      [7839000, 6400000, 4800000, 4800000, 'cash', 6000000, 2000000], [7839000, 6400000, 7500000, 6400000, 'rbi', 8000000, 0],
      [11758000, 6400000, 4800000, 4800000, 'cash', 6000000, 2000000], [11758000, 6400000, 7500000, 6400000, 'rbi', 8000000, 0],
    ]);
    expect([runClears(7839000, 60000, 8.45, 360), runClears(7840000, 60000, 8.45, 360), runClears(11758000, 90000, 8.45, 360), runClears(11759000, 90000, 8.45, 360)]).toEqual([true, false, true, false]);
  });
  it('is the least of its three over many cases, each limit rises with what it is named for, and the loan closes on the home in reach', () => {
    const bad: string[] = [];
    for (const salary of [30000, 75000, 150000, 400000]) for (const otherEmi of [0, 12000]) for (const value of [1800000, 3400000, 6000000, 9500000, 20000000]) for (const share of [0, 0.05, 0.1, 0.25, 0.6]) for (const years of [10, 30]) {
      const x = { salary, foirPct: 55, otherEmi, ratePct: 8.75, years, value, down: Math.round(value * share) }, a = loanInReach(x)!, e = eligibility(x)!;
      const say = (what: string) => bad.push(`${JSON.stringify(x)}: ${what}`);
      if (a.loan !== Math.min(a.bySalary, a.byRbi, a.byCash)) say('not the least');
      if (a.bySalary !== e.bySalary || a.byRbi !== e.byRbi) say('the salary\'s or RBI\'s limit is not the eligibility page\'s');
      if (a.byCash !== byTrial(x.down)) say('the cash limit is not the one found by trial');
      // The loan and the cash buy the home in reach, and RBI's rule allows that loan on it; nothing is left to find.
      if (a.loan > 0 && !lawful(a.loan, a.home)) say('the loan is not lawful on the home in reach');
      if (a.home !== Math.min(value, a.loan + x.down)) say('the home in reach');
      if (a.short !== Math.max(0, value - a.loan - x.down)) say('short');
      if (a.short > 0 && a.home + a.short !== value) say('the home in reach and the shortfall are not the home priced');
      const richer = loanInReach({ ...x, down: x.down + 100000 })!, paid = loanInReach({ ...x, salary: salary + 10000 })!, dearer = loanInReach({ ...x, value: value + 500000 })!;
      if (richer.byCash < a.byCash || richer.loan < a.loan) say('more cash lowered the cash limit or the loan');
      if (paid.bySalary < a.bySalary || paid.loan < a.loan) say('more salary lowered the salary limit or the loan');
      if (dearer.byRbi < a.byRbi || dearer.loan < a.loan) say('a dearer home lowered RBI\'s limit or the loan');
    }
    expect(bad).toEqual([]);
  });
  it('the eligibility page\'s cases: what the home priced needs in cash, the loan it leaves spare, and the EMI of the loan in reach', () => {
    // By hand, on the page's opening salary (₹50,000, which carries ₹39,19,000) and an ₹80 lakh home at ₹1 lakh a month:
    //  ₹60 lakh home, ₹12 lakh cash: RBI 80% is ₹48 lakh, the cash reaches ₹48 lakh, the salary holds it at ₹39.19 lakh. The home
    //    needs 60,00,000 − 39,19,000 = ₹20,81,000 of cash, ₹8,81,000 more than the ₹12 lakh; the loan and the cash buy ₹51,19,000.
    //  The same with ₹30 lakh cash: the loan in reach is still ₹39.19 lakh, and the home needs only ₹30 lakh of it.
    //  ₹80 lakh home, ₹1 lakh salary, ₹12 lakh cash: the cash holds the loan at ₹48 lakh (the old reading gave ₹64 lakh, RBI's
    //    limit). The home needs 80 − 64 = ₹16 lakh of cash, ₹4 lakh more; and with ₹16 lakh the cash reaches 4 × 16 = ₹64 lakh.
    const base = { foirPct: 60, otherEmi: 0, ratePct: 8.45, years: 30 };
    const a = loanInReach({ ...base, salary: 50000, value: 6000000, down: 1200000 })!;
    expect([a.loan, a.sets, a.byHome, a.cashNeeded, a.cashShort, a.home, a.spare]).toEqual([3919000, 'salary', 3919000, 2081000, 881000, 5119000, undefined]);
    const b = loanInReach({ ...base, salary: 50000, value: 6000000, down: 3000000 })!;
    expect([b.loan, b.sets, b.cashNeeded, b.cashShort, b.short, b.spare]).toEqual([3919000, 'salary', 2081000, 0, 0, { needed: 3000000 }]);
    const c = loanInReach({ ...base, salary: 100000, value: 8000000, down: 1200000 })!;
    expect([c.loan, c.sets, c.byHome, c.cashNeeded, c.cashShort, c.home]).toEqual([4800000, 'cash', 6400000, 1600000, 400000, 6000000]);
    expect(eligibility({ ...base, salary: 100000, value: 8000000, down: 1200000 })!.loan).toBe(6400000);
    const d = loanInReach({ ...base, salary: 100000, value: 8000000, down: 1600000 })!;
    expect([d.loan, d.byCash, d.cashShort, d.short, d.spare]).toEqual([6400000, 6400000, 0, 0, undefined]);
    // Cash that covers the whole price still leaves a loan in reach; no cash leaves none.
    expect(loanInReach({ ...base, salary: 50000, value: 2000000, down: 2000000 })!.spare).toEqual({ needed: 0 });
    const none = loanInReach({ ...base, salary: 50000, value: 6000000, down: 0 })!;
    expect([none.loan, none.sets, none.emi, none.schedule, none.cashNeeded]).toEqual([0, 'none', 0, undefined, 2081000]);
    // The EMI is the room the salary leaves (₹30,000) where the salary holds the loan, and it clears the loan month by month.
    expect(a.emi).toBeLessThanOrEqual(30000);
    expect([runClears(a.loan, a.emi, 8.45, 360), a.schedule!.years.length, a.months]).toEqual([true, 30, 360]);
    expect(runClears(c.loan, c.emi, 8.45, 360) && !runClears(c.loan, c.emi - 1, 8.45, 360)).toBe(true);
  });
  it('the cash the home priced needs is the least that buys it, found by trial; the loan left spare is the loan less the price less the cash', () => {
    const bad: string[] = [];
    for (const salary of [30000, 75000, 150000, 400000]) for (const otherEmi of [0, 12000]) for (const value of [1800000, 3400000, 6000000, 9500000, 20000000]) for (const share of [0, 0.05, 0.1, 0.25, 0.6, 1.2]) {
      const x = { salary, foirPct: 55, otherEmi, ratePct: 8.75, years: 20, value, down: Math.round(value * share) }, a = loanInReach(x)!;
      const say = (what: string) => bad.push(`${JSON.stringify(x)}: ${what}`);
      /** Whether cash of `down` and the loan then in reach buy the home priced. */
      const buys = (down: number) => { const r = loanInReach({ ...x, down })!; return r.loan + down >= value; };
      // The least cash that buys it, by halving between none and the whole price (more cash never lowers the loan, tested above).
      let lo = -1, hi = value; while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (buys(mid)) hi = mid; else lo = mid; }
      if (a.cashNeeded !== hi) say(`needs ${a.cashNeeded}, by trial ${hi}`);
      if (a.cashShort !== Math.max(0, hi - x.down)) say('the cash to find');
      if ((a.cashShort > 0) !== (a.short > 0)) say('cash to find and a home out of reach do not go together');
      const need = Math.max(0, value - x.down);
      if ((a.spare !== undefined) !== (a.loan > need) || (a.spare && a.spare.needed !== need)) say('the loan left spare');
      if (a.loan > 0 && (a.emi !== a.schedule!.first || a.interest !== a.schedule!.interest || !runClears(a.loan, a.emi, 8.75, 240))) say('the EMI is not the loan\'s');
    }
    expect(bad).toEqual([]);
  });
  it('gives nothing for figures that are not a case', () => {
    expect(loanInReach({ salary: 100000, foirPct: 60, otherEmi: 0, ratePct: 8.45, years: 30, value: 0, down: 0 })).toBeUndefined();
  });
});

/**
 * The gap on the home priced. The owner's worked case (his brief of 27-12-2026): ₹50,000 in hand, a ₹60 lakh home, ₹12 lakh of cash, 8.45%
 * over 30 years at a FOIR of 50%. Needed 60 − 12 = ₹48 lakh; in reach ₹32.66 lakh; short by ₹15.34 lakh. The EMI on ₹48 lakh is ₹36,738
 * against room for ₹25,000, so ₹11,738 a month more, which at 50% takes ₹23,476 of income. ₹32.66 lakh + ₹12 lakh = ₹44.66 lakh of home.
 * The EMI is worked again here by the annuity formula, and each way across the gap is tried by putting it back through the page's own case.
 */
describe('the shortfall and the ways across it', () => {
  const X = { salary: 50000, foirPct: 50, otherEmi: 0, ratePct: 8.45, years: 30, value: 6000000, down: 1200000, rent: 0, rentPct: 60 };
  const gap = (x: typeof X) => { const a = loanInReach(x)!; return { a, g: shortfallOf(x, a) }; };

  it('the owner\'s worked case, to the rupee', () => {
    const { a, g } = gap(X);
    expect([a.loan, a.sets]).toEqual([3266000, 'salary']);
    expect(g).toEqual({ loanNeeded: 4800000, shortfall: 1534000, target: 4800000, emiNeeded: 36738, emiGap: 11738, extraIncomeNeeded: 23476, rentNeeded: 39127, moreCash: 1534000, totalDown: 2734000, maxHomeWithCash: 4466000 });
    expect(Math.ceil(pmt(4800000, 8.45, 360))).toBe(36738);
    expect(a.loan + X.down + g!.shortfall).toBe(X.value);
  });

  it('rent from the property counts as income at the share typed, and at nothing by default', () => {
    // 60% of ₹20,000 is ₹12,000, so the case is that of a ₹62,000 salary: ₹31,000 a month of EMI.
    const with20 = loanInReach({ ...X, rent: 20000 })!;
    expect([with20.share, with20.bySalary]).toEqual([31000, loanInReach({ ...X, salary: 62000 })!.bySalary]);
    expect(runClears(with20.bySalary, 31000, 8.45, 360)).toBe(true);
    expect(runClears(with20.bySalary + 2000, 31000, 8.45, 360)).toBe(false);
    expect(loanInReach({ ...X, rent: 20000, rentPct: 0 })!.bySalary).toBe(3266000);
    expect([RENT.pct, RENT.min, RENT.max]).toEqual([60, 50, 75]);
    const { rent, rentPct, ...bare } = X;
    expect(loanInReach(bare)).toEqual(loanInReach(X));
  });

  it('each way across closes the gap, and a little less does not, over many cases', () => {
    let seen = 0, held = 0;
    for (const salary of [40000, 55000, 90000, 150000]) for (const value of [3000000, 5500000, 6000000, 9400000, 20000000]) for (const cash of [0.12, 0.2, 0.3, 0.5]) for (const foirPct of [40, 50, 65]) for (const otherEmi of [0, 7500]) {
      const x = { ...X, salary, value, down: Math.round((value * cash) / 1000) * 1000, foirPct, otherEmi }, { a, g } = gap(x);
      if (!g) { expect(x.value - x.down - a.loan).toBeLessThan(1000); continue; }
      seen++;
      const open = (y: typeof X) => { const s = gap(y); return s.g !== undefined; };
      // More cash; and the home the loan and the cash do buy.
      expect(open({ ...x, down: g.totalDown })).toBe(false);
      expect(g.totalDown - x.down).toBe(g.moreCash);
      expect(open({ ...x, down: g.totalDown - 2000 })).toBe(true);
      if (a.loan > 0) expect(open({ ...x, value: g.maxHomeWithCash })).toBe(false);
      // More income: enough to reach `target`, which is the whole loan unless RBI's limit on this home is lower.
      if (g.emiGap > 0) {
        expect(loanInReach({ ...x, salary: salary + g.extraIncomeNeeded })!.bySalary).toBeGreaterThanOrEqual(g.target);
        expect(loanInReach({ ...x, salary: salary + g.extraIncomeNeeded - 100 })!.bySalary).toBeLessThan(g.target);
        expect(loanInReach({ ...x, rent: g.rentNeeded! })!.bySalary).toBeGreaterThanOrEqual(g.target);
        if (g.target === g.loanNeeded) expect(open({ ...x, salary: salary + g.extraIncomeNeeded })).toBe(false);
      } else { held++; expect(a.sets).not.toBe('salary'); expect([g.extraIncomeNeeded, g.rentNeeded]).toEqual([0, undefined]); }
      if (g.target < g.loanNeeded) expect(g.target).toBe(a.byRbi);
    }
    expect(seen).toBeGreaterThan(100); expect(held).toBeGreaterThan(5);
  });

  it('says nothing where there is no gap', () => {
    expect(gap({ ...X, salary: 80000 }).g).toBeUndefined();
    expect(gap({ ...X, down: 6000000 }).g).toBeUndefined();
  });
});
