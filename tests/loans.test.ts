/**
 * The loan sums added to engine/loans.ts for the loan pages, each checked two ways:
 *  1. against a second working written differently (a closed formula against the engine's month-by-month run, or a run
 *     written here against the engine's closed form);
 *  2. where one exists, against a public worked figure from outside this repo, with its source and the day it was read.
 * Public figures read with curl on 22-12-2026:
 *  - fincalculator.in/emi/10-lakh-car-loan-emi: "a ₹10 L loan at 9% costs ₹20,758 a month over 5 years, ₹31,800 over 3 or
 *    ₹16,089 over 7, with ₹2,45,507 interest over 5 years."
 *  - fincalculator.in/emi/personal-loan (its defaults): "Loan amount (P): ₹2,00,000 Monthly rate (R): 13% / 12 / 100 ...
 *    Number of EMIs (months) (n): 36 ... Monthly EMI: ₹6,739", "Total Interest Payable ₹42,595".
 *  - fincalculator.in/emi/edu-loan (its defaults): "Loan amount (P): ₹15,00,000 ... 10% / 12 / 100 ... (n): 84 ...
 *    Monthly EMI: ₹24,902".
 *  - fincalculator.in/home-loan-eligibility (its defaults): "Max affordable EMI (E): ₹50,000 Monthly interest rate (r):
 *    8.5/1200 Total months (n): 240 ... Eligible loan amount: ₹57.62 L".
 *  - fincalculator.in/home-loan-balance-transfer-calculator (its defaults): "Outstanding Balance (P): ₹50.00 L Existing
 *    Rate vs New Rate (r): 9.5% → 8.5% p.a. Gross Interest Saved (G): ₹5.35 L Total Transfer Fees (F): ₹25,000 Payback
 *    Period (M): 9 Months", "EXISTING LOAN Monthly EMI ₹52,211 ... NEW LOAN Monthly EMI ₹49,237".
 *  - RBI, Commercial Banks - Credit Cards and Debit Cards: Issuance and Conduct Directions, 2025, paragraph 23(2),
 *    Illustration (rbi.org.in, BS_ViewMasDirections.aspx?id=13155): "The outstanding amount of a credit card account at the
 *    end of month A is ₹10,000. Interest is calculated at a rate of 2% per month. ... it would require payment of interest
 *    of ₹200 (2% of 10,000)".
 *  - RBI, Commercial Banks - Responsible Business Conduct Directions, 2025, paragraph 348(3), "Illustration for
 *    computation of APR for Retail and MSME loans" (rbi.org.in, BS_ViewMasDirections.aspx?id=13140): "Sanctioned Loan amount
 *    20,000 ... Monthly 970 24 ... Rate of Interest 15% ... Total Interest Amount ... 3,274 ... Fee/ Charges payable 400 ...
 *    Net disbursed amount 19,600 ... Annual Percentage Rate ... Computed on net disbursed amount using IRR approach and
 *    reducing balance method 17.07%", and "rounding off the instalment amount of ₹969.73 to ₹970"; its schedule opens
 *    "1 20,000 720 250 970" and ends "24 958 958 12 970".
 * Those sites round an EMI to the nearest rupee and work interest unrounded; we round the EMI up and each month's interest
 * to the rupee, as a lender does, so an EMI of ours may be ₹1 higher and a total a few rupees apart. Each test says how far.
 */
import { describe, expect, it } from 'vitest';
import { emiLoan, loanFromEmi, loanPerRupee } from '../engine/loans';
import { afterChange, balanceTransfer, clears, feeLoan, flatLoan, payDown, prepayOrInvest, rateChange, studyLoan, yearlyOfMonthly } from '../engine/loan-cases';
import { rateFromPayment } from '../engine/loan-rate';
import { isSchedule, repaymentSchedule } from '../engine/schedule';

/** The textbook instalment, unrounded. */
const pmt = (p: number, pct: number, n: number) => { const i = pct / 1200; return i === 0 ? p / n : (p * i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1); };
/** Whether `pay` a month clears `loan`, the balance run month by month with no rounding. */
const runClears = (loan: number, pay: number, pct: number, n: number) => { let b = loan; for (let k = 0; k < n; k++) b = b * (1 + pct / 1200) - pay; return b <= 1e-6 * Math.max(1, loan); };

describe('the EMIs of a car loan and a personal loan', () => {
  it('public figure: a ₹10 lakh car loan at 9% (fincalculator.in/emi/10-lakh-car-loan-emi, 22-12-2026)', () => {
    // Their ₹20,758, ₹31,800 and ₹16,089 are the unrounded EMI to the nearest rupee; ours is the next rupee up.
    for (const [months, theirs] of [[60, 20758], [36, 31800], [84, 16089]] as const) {
      expect(Math.round(pmt(1000000, 9, months))).toBe(theirs);
      const ours = emiLoan({ amount: 1000000, ratePct: 9, months })!.first;
      expect(ours - theirs === 0 || ours - theirs === 1).toBe(true);
    }
    // Their interest of ₹2,45,507 is within ₹10 of the unrounded EMI × 60 less the loan. Ours is lower than that by what
    // an EMI rounded up repays early: under ₹1 a month, grown at the rate, so under ₹76 here ((1.0075^60 − 1) ÷ 0.0075).
    const plain = pmt(1000000, 9, 60) * 60 - 1000000, ours = emiLoan({ amount: 1000000, ratePct: 9, months: 60 })!.interest;
    expect(Math.abs(plain - 245507)).toBeLessThanOrEqual(10);
    expect(plain - ours).toBeGreaterThanOrEqual(-30);
    expect(plain - ours).toBeLessThanOrEqual((Math.pow(1.0075, 60) - 1) / 0.0075);
  });
  it('public figure: ₹2 lakh at 13% over 36 months is ₹6,739 a month (fincalculator.in/emi/personal-loan, 22-12-2026)', () => {
    const s = emiLoan({ amount: 200000, ratePct: 13, months: 36 })!;
    expect(Math.round(pmt(200000, 13, 36))).toBe(6739);
    expect(s.first).toBe(6739);
    // Their "Total Interest Payable ₹42,595" against ours with a lender's rounding: within ₹36, a rupee a month.
    expect(Math.abs(s.interest - 42595)).toBeLessThanOrEqual(36);
  });
});

describe('the loan an EMI can carry', () => {
  it('to the rupee: the loan fits the EMI and one rupee more does not', () => {
    const bad: string[] = [];
    for (const emi of [2500, 18000, 43392, 250000]) for (const pct of [0, 7.35, 8.5, 14, 36]) for (const months of [12, 60, 240, 360]) {
      const loan = loanFromEmi({ emi, ratePct: pct, months });
      const fits = emiLoan({ amount: loan, ratePct: pct, months })!.first <= emi, more = emiLoan({ amount: loan + 1, ratePct: pct, months })!.first > emi;
      if (!fits || !more) bad.push(`${emi}/${pct}/${months}: ${loan}`);
    }
    expect(bad).toEqual([]);
  });
  it('to the thousand: the same loan as the largest thousand a month-by-month run clears', () => {
    const bad: string[] = [];
    for (const emi of [9000, 30000, 61250.4, 180000]) for (const pct of [6.5, 8.45, 10, 15]) for (const months of [60, 120, 240, 360]) {
      let k = Math.ceil((emi * months) / 1000) + 1;
      while (k > 0 && !runClears(k * 1000, emi, pct, months)) k--;
      const got = loanFromEmi({ emi, ratePct: pct, months, roundTo: 1000 });
      if (got !== k * 1000) bad.push(`${emi}/${pct}/${months}: ${got} vs ${k * 1000}`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹50,000 a month at 8.5% over 240 months carries ₹57.62 lakh (fincalculator.in/home-loan-eligibility, 22-12-2026)', () => {
    expect((loanFromEmi({ emi: 50000, ratePct: 8.5, months: 240 }) / 100000).toFixed(2)).toBe('57.62');
  });
  it('moves the right way, and carries nothing on nothing', () => {
    const at = (emi: number, ratePct: number, months: number) => loanFromEmi({ emi, ratePct, months });
    expect(at(30000, 8.5, 240)).toBeGreaterThan(at(25000, 8.5, 240));
    expect(at(30000, 8.5, 300)).toBeGreaterThan(at(30000, 8.5, 240));
    expect(at(30000, 9.5, 240)).toBeLessThan(at(30000, 8.5, 240));
    expect(at(30000, 0, 240)).toBe(30000 * 240);
    expect([at(0, 8.5, 240), at(-5, 8.5, 240), at(30000, 8.5, 0), at(NaN, 8.5, 240)]).toEqual([0, 0, 0, 0]);
  });
});

describe('the rate a string of payments amounts to', () => {
  it('gives back the rate an EMI was worked at', () => {
    for (const [p, pct, n] of [[500000, 10.5, 36], [5000000, 8.5, 240], [80000, 42, 12], [1200000, 0.5, 84], [300000, 24, 60]] as const)
      expect(Math.abs(rateFromPayment({ amount: p, payment: pmt(p, pct, n), months: n })! - pct)).toBeLessThan(1e-7);
  });
  it('is nil when the payments only return the amount, and none when they return less', () => {
    expect(rateFromPayment({ amount: 120000, payment: 10000, months: 12 })).toBeCloseTo(0, 9);
    expect(rateFromPayment({ amount: 120000, payment: 9999, months: 12 })).toBeUndefined();
    expect(rateFromPayment({ amount: 0, payment: 100, months: 12 })).toBeUndefined();
  });
});

describe('a flat rate', () => {
  it('charges the rate on the whole amount for the whole time', () => {
    // By hand: ₹5,00,000 at 10% flat for 3 years: 5,00,000 × 10% × 3 = ₹1,50,000 of interest; ₹6,50,000 ÷ 36 = ₹18,055.56.
    const f = flatLoan({ amount: 500000, flatPct: 10, months: 36 })!;
    expect([f.wholePct, f.interest, f.paid, f.instalment]).toEqual([30, 150000, 650000, 18056]);
    expect(f.extra).toBe(150000 - emiLoan({ amount: 500000, ratePct: 10, months: 36 })!.interest);
    expect(f.exact).toBeCloseTo(18055.5556, 3);
  });
  it('the solved rate rebuilds the same loan: run month by month here, the instalments end it at nothing', () => {
    const bad: string[] = [];
    for (const amount of [50000, 500000, 2500000]) for (const flatPct of [0, 4, 7.5, 10, 18]) for (const months of [6, 12, 36, 60, 84]) {
      const f = flatLoan({ amount, flatPct, months })!;
      let b = amount, interest = 0;
      for (let k = 0; k < months; k++) { const i = (b * f.truePct) / 1200; interest += i; b += i - f.exact; }
      if (Math.abs(b) > 0.01 || Math.abs(interest - f.interest) > 0.01) bad.push(`${amount}/${flatPct}/${months}: left ${b}, interest ${interest} vs ${f.interest}`);
      if (Math.abs(f.asReducing.interest - f.interest) > 0.01 || Math.abs(f.asReducing.first - f.exact) > 0.01 || Math.abs(f.asReducing.rows.at(-1)!.closing) > 0.01) bad.push(`${amount}/${flatPct}/${months}: the schedule at the solved rate differs`);
    }
    expect(bad).toEqual([]);
  });
  it('is always dearer than the same figure on the falling balance, and never twice it', () => {
    for (const flatPct of [3, 8, 12, 20]) for (const months of [12, 36, 60, 120]) {
      const f = flatLoan({ amount: 300000, flatPct, months })!;
      expect(f.truePct).toBeGreaterThan(flatPct);
      expect(f.truePct).toBeLessThan(2 * flatPct);
      expect(f.interest).toBeGreaterThan(f.atQuoted.interest);
    }
    expect(flatLoan({ amount: 300000, flatPct: 0, months: 24 })!.truePct).toBeCloseTo(0, 9);
    expect(flatLoan({ amount: 0, flatPct: 10, months: 24 })).toBeUndefined();
  });
});

describe('a balance paid down', () => {
  it('public figure: ₹10,000 at 2% a month is charged ₹200 in the month (RBI, credit card Directions 2025, para 23(2), 22-12-2026)', () => {
    const p = payDown({ balance: 10000, ratePct: 2 * 12, payment: 1000 });
    expect(clears(p) && p.rows[0]!.interest).toBe(200);
    // A payment of the interest alone never lowers what is owed: RBI's point about the minimum due.
    expect(payDown({ balance: 10000, ratePct: 24, payment: 200 })).toEqual({ never: { k: 1, interest: 200, payment: 200 } });
  });
  it('a fixed payment takes the months the formula says: log(1 − B·i ÷ P) ÷ log(1 + i), counted up', () => {
    const bad: string[] = [];
    for (const balance of [20000, 100000, 750000]) for (const monthly of [1.5, 2.5, 3.5]) for (const share of [0.04, 0.06, 0.1, 0.5]) {
      const payment = Math.round(balance * share), i = monthly / 100;
      const p = payDown({ balance, ratePct: monthly * 12, payment });
      if (!clears(p)) { if (payment > Math.round(balance * i)) bad.push(`${balance}/${monthly}/${payment}: never`); continue; }
      const n = Math.ceil(-Math.log(1 - (balance * i) / payment) / Math.log(1 + i) - 1e-9);
      if (Math.abs(p.months - n) > 1) bad.push(`${balance}/${monthly}/${payment}: ${p.months} vs ${n}`);
      if (p.paid !== balance + p.interest || p.rows.at(-1)!.closing !== 0) bad.push(`${balance}/${monthly}/${payment}: does not close`);
      if (p.rows.some((r, k) => k < p.months - 1 && r.paid !== payment) || p.last > payment) bad.push(`${balance}/${monthly}/${payment}: a payment is off`);
    }
    expect(bad).toEqual([]);
  });
  it('a minimum due is its share of the month\'s dues, never below the floor, and the last payment is what is left', () => {
    const p = payDown({ balance: 100000, ratePct: 42, minPct: 5, floor: 200 });
    if (!clears(p)) throw new Error('never clears');
    // By hand, month 1: 3.5% of ₹1,00,000 = ₹3,500; 5% of ₹1,03,500 = ₹5,175; left ₹98,325.
    expect(p.rows[0]).toEqual({ k: 1, opening: 100000, interest: 3500, paid: 5175, closing: 98325 });
    for (const r of p.rows.slice(0, -1)) expect(r.paid).toBe(Math.max(Math.ceil(((r.opening + r.interest) * 5) / 100 - 1e-9), 200));
    expect(p.rows.at(-1)!.closing).toBe(0);
    expect(p.paid).toBe(100000 + p.interest);
    // The same balance at a fixed payment of the first minimum due is cleared far sooner and for less.
    const fixed = payDown({ balance: 100000, ratePct: 42, payment: 5175 });
    expect(clears(fixed) && fixed.months < p.months && fixed.interest < p.interest).toBe(true);
  });
  it('a share that does not beat the interest, with no floor above it, never clears', () => {
    expect(clears(payDown({ balance: 100000, ratePct: 42, minPct: 3, floor: 0 }))).toBe(false);
    expect(clears(payDown({ balance: 0, ratePct: 42, payment: 100 }))).toBe(true);
  });
});

describe('a rate that changes during the loan', () => {
  const loan = { amount: 5000000, ratePct: 8.5, months: 240 };
  it('changes nothing when the new rate is the old one', () => {
    const c = rateChange({ ...loan, after: 24, newPct: 8.5 })!;
    expect([c.emiAfter, c.monthsMore, c.keepEnd.interest]).toEqual([c.before.first, 0, c.before.interest]);
  });
  it('keeping the end: the new EMI is the instalment of what is owed, at the new rate, over the months left', () => {
    for (const [after, newPct] of [[24, 9], [60, 10.25], [120, 7], [239, 12]] as const) {
      const c = rateChange({ ...loan, after, newPct })!;
      expect(c.owed).toBe(emiLoan(loan)!.rows[after - 1]!.closing);
      expect(c.emiAfter).toBe(after === 239 ? c.keepEnd.last : Math.ceil(pmt(c.owed, newPct, 240 - after) - 1e-9));
      expect(c.keepEnd.rows.at(-1)!.closing).toBe(0);
      expect(c.keepEnd.count).toBe(240);
    }
  });
  it('keeping the EMI: the months left are the formula\'s, and a higher rate adds months', () => {
    const c = rateChange({ ...loan, after: 24, newPct: 9 })!;
    const i = 9 / 1200, n = Math.ceil(-Math.log(1 - (c.owed * i) / c.before.first) / Math.log(1 + i) - 1e-9);
    expect(Math.abs(c.keepEmi!.months - n)).toBeLessThanOrEqual(1);
    expect(c.monthsMore).toBe(24 + c.keepEmi!.months - 240);
    expect(c.monthsMore!).toBeGreaterThan(0);
    expect(rateChange({ ...loan, after: 24, newPct: 8 })!.monthsMore!).toBeLessThan(0);
    expect(rateChange({ ...loan, after: 24, newPct: 9.5 })!.monthsMore!).toBeGreaterThan(c.monthsMore!);
  });
  it('says when the old EMI no longer covers the interest', () => {
    // ₹50 lakh at 8.5% over 30 years: EMI ₹38,446. After a year about ₹49.6 lakh is owed; at 12% a month's interest is about ₹49,600.
    const c = rateChange({ amount: 5000000, ratePct: 8.5, months: 360, after: 12, newPct: 12 })!;
    expect(c.keepEmi).toBeUndefined();
    expect(c.emiAfter).toBeGreaterThan(c.before.first);
    expect(rateChange({ ...loan, after: 240, newPct: 9 })).toBeUndefined();
    expect(rateChange({ ...loan, after: 0, newPct: 9 })).toBeUndefined();
  });
});

describe('the loan as it runs after its rate has changed', () => {
  /** The second working: one month at a time from the first, with nothing taken from the engine. Interest to the nearest rupee, the EMI held while
   * it covers a month's interest at the new rate and worked again over the months left where it does not. */
  const byHand = (amount: number, pct: number, months: number, after: number, newPct: number) => {
    let owed = amount, emi = Math.ceil(pmt(amount, pct, months) - 1e-9), m = 0, interest = 0;
    const years: { principal: number; interest: number; closing: number }[] = [];
    while (owed > 0 && m < 1200) {
      if (m === after && emi <= Math.round((owed * newPct) / 1200)) emi = Math.ceil(pmt(owed, newPct, months - after) - 1e-9);
      const due = Math.round((owed * (m < after ? pct : newPct)) / 1200), paid = Math.min(emi, owed + due);
      if (m % 12 === 0) years.push({ principal: 0, interest: 0, closing: 0 });
      const y = years.at(-1)!;
      y.principal += paid - due; y.interest += due; owed -= paid - due; y.closing = owed; interest += due; m++;
    }
    return { years, months: m, interest };
  };
  it('is the same year by year, worked month by month from nothing: a rise, a fall, and an EMI too small for the new rate', () => {
    for (const [amount, pct, months, after, newPct] of [[4000000, 8.45, 240, 24, 8.95], [4000000, 8.45, 240, 60, 11.45], [5000000, 8.5, 240, 24, 8], [2500000, 9, 180, 120, 12], [5000000, 8.5, 360, 12, 12]] as const) {
      const c = rateChange({ amount, ratePct: pct, months, after, newPct })!, got = afterChange(c, after), hand = byHand(amount, pct, months, after, newPct);
      // Over a tenure kept to its end the last instalment settles the rupees of rounding, so the last year alone may be a few rupees apart.
      expect(got.months, `${newPct}%`).toBe(hand.months);
      expect(got.interest).toBe(hand.interest);
      expect(got.years.map((y) => [y.principal, y.interest, y.closing])).toEqual(hand.years.map((y) => [y.principal, y.interest, y.closing]));
      expect(got.paid).toBe(amount + hand.interest);
    }
  });
});

describe('a loan with a study period before its EMIs', () => {
  const base = { amount: 1500000, ratePct: 10, holidayMonths: 60, repayMonths: 84 };
  it('public figure: with no study period, ₹15 lakh at 10% over 84 months is ₹24,902 a month (fincalculator.in/emi/edu-loan, 22-12-2026)', () => {
    const s = studyLoan({ ...base, holidayMonths: 0, interest: 'simple' })!;
    expect(Math.round(pmt(1500000, 10, 84))).toBe(24902);
    expect([s.emi, s.base, s.added, s.holidayInterest]).toEqual([24902, 1500000, 0, 0]);
  });
  it('interest paid as it falls, or added every month: the same rows as the schedule engine\'s own holiday', () => {
    for (const [how, theirs] of [['paid', 'paid'], ['compound', 'added']] as const) {
      const s = studyLoan({ ...base, interest: how })!;
      const whole = repaymentSchedule({ amount: base.amount, ratePct: base.ratePct, tenureMonths: 144, holidayMonths: 60, holidayInterest: theirs, every: 1, kind: 'emi' });
      if (!isSchedule(whole)) throw new Error('no schedule');
      expect([s.base, s.emi, s.interest, s.paid]).toEqual([whole.base, whole.first, whole.interest, whole.paid]);
    }
  });
  it('simple interest: the money drawn × the rate × the time, added once', () => {
    // By hand: ₹15,00,000 × 10% ÷ 12 = ₹12,500 a month; × 60 months = ₹7,50,000; owed when the EMIs start ₹22,50,000.
    const s = studyLoan({ ...base, interest: 'simple' })!;
    expect([s.holidayInterest, s.added, s.base, s.holidayPaid]).toEqual([750000, 750000, 2250000, 0]);
    expect(s.emi).toBe(Math.ceil(pmt(2250000, 10, 84) - 1e-9));
    // Compounded monthly: ₹15,00,000 × (1 + 10% ÷ 12)^60, within the rupee rounding of 60 months.
    const c = studyLoan({ ...base, interest: 'compound' })!;
    expect(Math.abs(c.base - 1500000 * Math.pow(1 + 10 / 1200, 60))).toBeLessThan(60);
    // Paid as it falls: nothing is added, and the same ₹7,50,000 is paid during the course.
    const p = studyLoan({ ...base, interest: 'paid' })!;
    expect([p.base, p.holidayPaid, p.emi]).toEqual([1500000, 750000, Math.ceil(pmt(1500000, 10, 84) - 1e-9)]);
    expect(p.base < s.base && s.base < c.base).toBe(true);
    expect(p.paid < s.paid && s.paid < c.paid).toBe(true);
  });
  it('drawn a part each year: each part bears interest only from its own month', () => {
    // By hand: 4 parts of ₹3,75,000 at months 1, 13, 25 and 37 of a 60-month holiday bear interest for 60, 48, 36 and 24
    // months: 3,75,000 × 10% ÷ 12 = ₹3,125 a month each; 3,125 × (60 + 48 + 36 + 24) = ₹5,25,000.
    const s = studyLoan({ ...base, interest: 'simple', parts: 4 })!;
    expect([s.holidayInterest, s.base]).toEqual([525000, 2025000]);
    expect(s.holiday.filter((m) => m.drawn > 0).map((m) => [m.k, m.drawn])).toEqual([[1, 375000], [13, 375000], [25, 375000], [37, 375000]]);
    // Compounded: each part grown from its own month, summed, within the rounding.
    const c = studyLoan({ ...base, interest: 'compound', parts: 4 })!;
    const grown = [60, 48, 36, 24].reduce((a, m) => a + 375000 * Math.pow(1 + 10 / 1200, m), 0);
    expect(Math.abs(c.base - grown)).toBeLessThan(120);
    // Parts that do not divide: the last part takes the odd rupees, and all of the loan is drawn.
    const odd = studyLoan({ ...base, amount: 1000000, interest: 'paid', parts: 3 })!;
    expect(odd.holiday.reduce((a, m) => a + m.drawn, 0)).toBe(1000000);
    // More parts than the holiday has years cannot be drawn.
    expect(studyLoan({ ...base, holidayMonths: 24, interest: 'simple', parts: 3 })).toBeUndefined();
  });
  it('all that is paid is the amount and the interest, whatever the way', () => {
    for (const how of ['paid', 'simple', 'compound'] as const) for (const parts of [1, 2, 5]) {
      const s = studyLoan({ ...base, interest: how, parts })!;
      expect(s.paid).toBe(base.amount + s.interest);
      expect(s.repay.rows.at(-1)!.closing).toBe(0);
    }
  });
});

describe('a loan moved to a lower rate', () => {
  it('public figure: ₹50 lakh from 9.5% to 8.5% (fincalculator.in/home-loan-balance-transfer-calculator, 22-12-2026)', () => {
    // Their EMIs of ₹52,211 and ₹49,237 are those of 180 months, to the nearest rupee; ours are the next rupee up.
    expect([Math.round(pmt(5000000, 9.5, 180)), Math.round(pmt(5000000, 8.5, 180))]).toEqual([52211, 49237]);
    const t = balanceTransfer({ owed: 5000000, months: 180, oldPct: 9.5, newPct: 8.5, fees: 25000 })!;
    expect([t.old.first, t.next.first]).toEqual([52212, 49237]);
    // "Gross Interest Saved ₹5.35 L", "Payback Period 9 Months", "Net Interest Saved After Fees ₹5.10 L".
    expect((t.saved / 100000).toFixed(2)).toBe('5.35');
    expect((t.net / 100000).toFixed(2)).toBe('5.10');
    expect(t.paysBackIn).toBe(9);
  });
  it('the saving is the difference in all that is paid, and the fees come back in fees ÷ the EMI\'s fall, counted up', () => {
    for (const [owed, months, oldPct, newPct, fees] of [[3000000, 200, 9.25, 8.4, 18000], [7500000, 276, 9, 8.75, 40000], [1200000, 60, 11, 9, 9000]] as const) {
      const t = balanceTransfer({ owed, months, oldPct, newPct, fees })!;
      expect(t.saved).toBe(t.old.paid - t.next.paid);
      expect(t.net).toBe(t.saved - fees);
      expect(t.paysBackIn).toBe(Math.ceil(fees / t.emiLess));
    }
  });
  it('a rate no lower never earns the fees back', () => {
    const t = balanceTransfer({ owed: 3000000, months: 200, oldPct: 8.5, newPct: 8.5, fees: 18000 })!;
    expect([t.saved, t.net, t.paysBackIn]).toEqual([0, -18000, undefined]);
    expect(balanceTransfer({ owed: 3000000, months: 200, oldPct: 8.5, newPct: 9, fees: 0 })!.net).toBeLessThan(0);
    // Fees larger than all the saving are never earned back either.
    expect(balanceTransfer({ owed: 500000, months: 12, oldPct: 9, newPct: 8.9, fees: 20000 })!.paysBackIn).toBeUndefined();
  });
});

describe('a lump sum: into the loan, or invested', () => {
  const x = { owed: 4000000, ratePct: 8.5, months: 180, lump: 500000 };
  it('at a return equal to the loan\'s rate and no tax, the two leave the same', () => {
    // Prepaying is investing at the loan's own rate: the EMIs it frees, grown at that rate, are the lump sum grown at it.
    const p = prepayOrInvest({ ...x, returnPct: 8.5, taxPct: 0 })!;
    expect(Math.abs(p.prepay.leaves - p.invest.leaves)).toBeLessThan(p.invest.leaves * 1e-4);
    expect(Math.abs(p.evenPct! - 8.5)).toBeLessThan(0.01);
    // At the return found, the two pots are level to the rupee.
    for (const taxPct of [0, 12.5, 30]) { const q = prepayOrInvest({ ...x, returnPct: 11, taxPct })!; expect(Math.abs(q.even!.prepay.leaves - q.even!.invest.leaves)).toBeLessThanOrEqual(1); }
  });
  it('each pot, run month by month here, is the engine\'s', () => {
    const p = prepayOrInvest({ ...x, returnPct: 11, taxPct: 12.5 })!, n = p.effect.without.count;
    let a = 0, b = 0, putIn = 0;
    for (let k = 0; k < n; k++) {
      if (k > 0) { a *= 1 + 11 / 1200; b *= 1 + 11 / 1200; }
      const freed = p.effect.without.rows[k]!.paid - (p.effect.withIt.rows[k]?.paid ?? 0);
      a += freed; putIn += freed;
      if (k === 0) b += x.lump;
    }
    expect(Math.abs(p.prepay.value - a)).toBeLessThanOrEqual(1);
    expect(Math.abs(p.invest.value - b)).toBeLessThanOrEqual(1);
    expect(p.prepay.putIn).toBe(putIn);
    // What goes into the prepay pot is the lump sum and the interest it saved: the EMIs no longer owed.
    expect(p.prepay.putIn).toBe(x.lump + p.effect.interestSaved);
    expect(p.invest.tax).toBe(Math.round(((b - x.lump) * 12.5) / 100));
    expect(p.invest.leaves).toBe(Math.round(b - ((b - x.lump) * 12.5) / 100));
  });
  it('the level return is level before rounding, so no pot stands on the edge between two rupees', () => {
    // Run month by month here, with no power taken: at the return the engine found, the two pots after tax are the same
    // to a hundredth of a paisa, and neither is within a thousandth of a rupee of a half. Sought on rounded figures the
    // return would sit where one pot tips over a half, and Safari and Chrome, whose powers differ in the last place,
    // would print it a rupee apart (found by the page check in WebKit, 23-12-2026).
    const cases = [{ ...x, taxPct: 0 }, { ...x, taxPct: 12.5 }, { ...x, taxPct: 30 }, { owed: 2500000, ratePct: 9.25, months: 120, lump: 300000, taxPct: 20 }, { owed: 7500000, ratePct: 7.9, months: 240, lump: 1000000, taxPct: 0 }];
    const onEdge: string[] = [];
    for (const c of cases) {
      const p = prepayOrInvest({ ...c, returnPct: 11 })!, n = p.effect.without.count, g = 1 + p.evenPct! / 1200;
      let a = 0, b = 0, putIn = 0;
      for (let k = 0; k < n; k++) {
        if (k > 0) { a *= g; b *= g; }
        const freed = p.effect.without.rows[k]!.paid - (p.effect.withIt.rows[k]?.paid ?? 0);
        a += freed; putIn += freed;
        if (k === 0) b += c.lump;
      }
      const net = (put: number, value: number) => value - Math.max(0, ((value - put) * c.taxPct) / 100);
      const A = net(putIn, a), B = net(c.lump, b), half = (v: number) => Math.abs(v - Math.floor(v) - 0.5);
      if (Math.abs(A - B) > 1e-4 || half(A) < 1e-3 || half(B) < 1e-3 || p.even!.prepay.leaves !== Math.round(A) || p.even!.invest.leaves !== Math.round(B)) onEdge.push(`${JSON.stringify(c)}: ${A} and ${B}, printed ${p.even!.prepay.leaves} and ${p.even!.invest.leaves}`);
    }
    expect(onEdge).toEqual([]);
  });
  it('a higher return favours investing, a tax on gains favours prepaying', () => {
    const lead = (returnPct: number, taxPct: number) => { const p = prepayOrInvest({ ...x, returnPct, taxPct })!; return p.invest.leaves - p.prepay.leaves; };
    expect(lead(6, 0)).toBeLessThan(0);
    expect(lead(12, 0)).toBeGreaterThan(0);
    expect(lead(12, 0)).toBeGreaterThan(lead(10, 0));
    expect(lead(12, 20)).toBeLessThan(lead(12, 0));
    expect(prepayOrInvest({ ...x, returnPct: 10, taxPct: 20 })!.evenPct!).toBeGreaterThan(8.5);
    // With no return at all the invested lump sum is only itself, and prepaying is ahead by the interest saved.
    const flat = prepayOrInvest({ ...x, returnPct: 0, taxPct: 30 })!;
    expect(flat.prepay.leaves - flat.invest.leaves).toBe(flat.effect.interestSaved);
  });
  it('gives no answer for a lump sum that closes the loan', () => {
    expect(prepayOrInvest({ ...x, lump: 4000000, returnPct: 10, taxPct: 0 })).toBeUndefined();
    expect(prepayOrInvest({ ...x, lump: 0, returnPct: 10, taxPct: 0 })).toBeUndefined();
  });
});

describe('a fee taken out of the loan', () => {
  it('public figure: RBI\'s own illustration, ₹20,000 at 15% over 24 months with ₹400 of charges, is 17.07% a year (para 348(3), 22-12-2026)', () => {
    const f = feeLoan({ amount: 20000, ratePct: 15, months: 24, fee: 400 })!;
    // RBI works the rate on the instalment before rounding, ₹969.73 (on ₹970 it would be 17.10%); so does the engine.
    expect(pmt(20000, 15, 24).toFixed(2)).toBe('969.73');
    expect(f.exact).toBeCloseTo(pmt(20000, 15, 24), 6);
    expect([f.schedule.first, f.inHand]).toEqual([970, 19600]);
    expect(f.truePct.toFixed(2)).toBe('17.07');
    // RBI's schedule, first row: interest ₹250, principal ₹720. Its total interest of ₹3,274 is the unrounded instalment's;
    // ours, with the last instalment taking what is left, is within the ₹6 it notes for rounding to ₹970.
    expect([f.schedule.rows[0]!.interest, f.schedule.rows[0]!.principal]).toEqual([250, 720]);
    expect(Math.round(pmt(20000, 15, 24) * 24 - 20000)).toBe(3274);
    expect(Math.abs(f.schedule.interest - 3274)).toBeLessThanOrEqual(6);
  });
  it('the rate found repays the money in hand: run month by month here at the unrounded instalment, nothing is left', () => {
    for (const [amount, pct, months, feePct] of [[500000, 13, 36, 2], [200000, 16.5, 24, 3.5], [1000000, 11, 60, 1], [50000, 24, 12, 5]] as const) {
      const f = feeLoan({ amount, ratePct: pct, months, feePct })!;
      expect(f.fee).toBe(Math.round((amount * feePct) / 100));
      let b = f.inHand;
      for (let k = 0; k < months; k++) b = b * (1 + f.truePct / 1200) - pmt(amount, pct, months);
      expect(Math.abs(b)).toBeLessThan(0.01);
      expect(f.truePct).toBeGreaterThan(pct);
    }
  });
  it('with no fee the cost is the rate itself; a larger fee or a shorter loan costs more', () => {
    expect(Math.abs(feeLoan({ amount: 500000, ratePct: 13, months: 36, feePct: 0 })!.truePct - 13)).toBeLessThan(1e-7);
    const at = (feePct: number, months: number) => feeLoan({ amount: 500000, ratePct: 13, months, feePct })!.truePct;
    expect(at(3, 36)).toBeGreaterThan(at(2, 36));
    expect(at(2, 12)).toBeGreaterThan(at(2, 36));
    expect(feeLoan({ amount: 500000, ratePct: 13, months: 36, fee: 500000 })).toBeUndefined();
  });
});

describe('the small parts', () => {
  it('what ₹1 a month repays is the sum of its discounted payments', () => {
    for (const [pct, n] of [[8.5, 240], [0, 60], [13, 36]] as const) {
      let sum = 0;
      for (let k = 1; k <= n; k++) sum += Math.pow(1 + pct / 1200, -k);
      expect(loanPerRupee(pct, n)).toBeCloseTo(sum, 6);
    }
  });
  it('a monthly rate over a year: 3.5% a month is 51.11%, by twelve multiplications', () => {
    let x = 1;
    for (let k = 0; k < 12; k++) x *= 1.035;
    expect(yearlyOfMonthly(3.5)).toBeCloseTo((x - 1) * 100, 9);
    expect(yearlyOfMonthly(3.5).toFixed(2)).toBe(((x - 1) * 100).toFixed(2));
    expect(yearlyOfMonthly(0)).toBe(0);
  });
  it('the years of a pay-down, a study loan and the two pots add up to their months', () => {
    const p = payDown({ balance: 100000, ratePct: 42, payment: 5000 });
    if (!clears(p)) throw new Error('never clears');
    expect(p.years.length).toBe(Math.ceil(p.months / 12));
    expect([p.years.reduce((a, y) => a + y.interest, 0), p.years.reduce((a, y) => a + y.paid, 0), p.years.at(-1)!.closing]).toEqual([p.interest, p.paid, 0]);
    expect(p.years[0]!.closing).toBe(p.rows[11]!.closing);
    const s = studyLoan({ amount: 1500000, ratePct: 10, holidayMonths: 60, repayMonths: 84, interest: 'simple', parts: 4 })!;
    expect(s.years.length).toBe(12);
    expect([s.years.reduce((a, y) => a + y.drawn, 0), s.years.reduce((a, y) => a + y.interest, 0), s.years.reduce((a, y) => a + y.paid, 0), s.years.at(-1)!.closing]).toEqual([1500000, s.interest, s.paid, 0]);
    expect(s.years[4]!.closing).toBe(s.base);
    const q = prepayOrInvest({ owed: 4000000, ratePct: 8.5, months: 180, lump: 500000, returnPct: 10, taxPct: 0 })!;
    expect(q.years.length).toBe(15);
    expect([q.years.at(-1)!.potIfPrepaid, q.years.at(-1)!.potIfInvested, q.years.at(-1)!.owedIfInvested, q.years.at(-1)!.owedIfPrepaid]).toEqual([q.prepay.value, q.invest.value, 0, 0]);
    expect(q.years[0]!.owedIfInvested - q.years[0]!.owedIfPrepaid).toBeGreaterThan(500000);
  });
  it('a rate change says what each choice adds in interest', () => {
    const c = rateChange({ amount: 5000000, ratePct: 8.5, months: 240, after: 24, newPct: 9 })!;
    expect(c.moreIfEndKept).toBe(c.keepEnd.interest - c.before.interest);
    // Keeping the EMI: all that is paid, less the loan, is the interest; less the interest as first planned.
    expect(c.moreIfEmiKept).toBe(24 * c.before.first + c.keepEmi!.paid - 5000000 - c.before.interest);
    expect(c.moreIfEmiKept!).toBeGreaterThan(c.moreIfEndKept);
    const stuck = rateChange({ amount: 5000000, ratePct: 8.5, months: 360, after: 12, newPct: 12 })!;
    expect(stuck.monthInterest).toBe(Math.round((stuck.owed * 12) / 1200));
    expect(stuck.monthInterest!).toBeGreaterThanOrEqual(stuck.before.first);
  });
});
