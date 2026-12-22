/**
 * The repayment schedule (REPAY1) against fictional cases worked outside this code: each figure below was worked by hand
 * and again by a separate period-by-period computation in Python from the plan alone (model-worked until Rahul confirms,
 * rule 15). Then every kind is held to its closed form (engine/schedule-check.ts) over many random plans, and to
 * engine/loan.ts for the kinds the DSCR and the project report already use: one engine's figures, not two.
 */
import { describe, expect, it } from 'vitest';
import { months, type LoanTerms } from '../engine/loan';
import { againstEmi, compared, isSchedule, repaymentSchedule, tierAim, tierLargest, type Kind, type Plan, type Schedule } from '../engine/schedule';
import { checkLargest, checkSchedule } from '../engine/schedule-check';

const r2 = (x: number) => Math.round(x * 100) / 100;
const run = (p: Plan): Schedule => {
  const s = repaymentSchedule(p);
  if (!isSchedule(s)) throw new Error(`needs ${s.needs.join(', ')}`);
  expect(checkSchedule(p, s)).toEqual([]);
  return s;
};
const L10: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 12, holidayMonths: 0, every: 1, kind: 'emi', exact: true };

describe('every kind against its worked case (exact, to the paisa)', () => {
  it('EMI: ₹10,00,000 at 12% for 12 months is ₹88,848.79 a month, ₹66,185.46 interest', () => {
    // 10,00,000 × 0.01 ÷ (1 − 1.01^−12) = 88,848.79; 12 × 88,848.79 − 10,00,000 = 66,185.46.
    const s = run(L10);
    expect(r2(s.first)).toBe(88848.79);
    expect(r2(s.interest)).toBe(66185.46);
  });
  it('equal principal: ₹12,00,000 at 12%, 12 months, ₹78,000 interest', () => {
    // 1% of 12, 11, …, 1 lakh = 1% × 78 lakh.
    const s = run({ ...L10, amount: 1200000, kind: 'equal-principal' });
    expect(r2(s.interest)).toBe(78000);
    expect(r2(s.first)).toBe(112000);
    expect(r2(s.last)).toBe(101000);
  });
  it('bullet: ₹5,00,000 at 10%, 24 months, quarterly: ₹12,500 a quarter, the loan at the end', () => {
    const s = run({ ...L10, amount: 500000, ratePct: 10, tenureMonths: 24, every: 3, kind: 'bullet' });
    expect(r2(s.interest)).toBe(100000);
    expect(r2(s.first)).toBe(12500);
    expect(r2(s.last)).toBe(512500);
  });
  it('balloon: ₹4,00,000 at the end leaves ₹57,309.27 a month, ₹87,711.28 interest', () => {
    const s = run({ ...L10, kind: 'balloon', balloon: 400000 });
    expect(r2(s.first)).toBe(57309.27);
    expect(r2(s.last)).toBe(r2(57309.27 + 400000));
    expect(r2(s.interest)).toBe(87711.28);
  });
  it('step: rising 10% a year over 36 months: ₹30,332.63, ₹33,365.89, ₹36,702.48', () => {
    const s = run({ ...L10, tenureMonths: 36, kind: 'step', stepPct: 10 });
    expect(s.stretches.map((x) => [x.from, x.to, r2(x.amount)])).toEqual([[1, 12, 30332.63], [13, 24, 33365.89], [25, 36, 36702.48]]);
    expect(r2(s.interest)).toBe(204811.94);
  });
  it('tiered: 12 of ₹25,000, 12 of ₹30,000, then 12 of ₹47,266.27', () => {
    const s = run({ ...L10, tenureMonths: 36, kind: 'tiered', tiers: [{ count: 12, instalment: 25000 }, { count: 12, instalment: 30000 }, { count: 12 }] });
    expect(r2(s.rows.find((x) => x.instalment === 25)!.paid)).toBe(47266.27);
    expect(r2(s.interest)).toBe(227195.22);
  });
});

/**
 * Tiers set by the surplus (UX-19.2). The case, model-worked: ₹20,00,000 at 9% a year, 120 monthly instalments, no holiday;
 * tiers of 36, 36 and 48 instalments, the most each can give to the EMI (its surplus) ₹18,000, ₹25,000 and ₹32,000.
 * Worked apart from the engine by a separate TypeScript script, from the plan alone: each block of level instalments an
 * annuity, a(m) = (1 − 1.0075^−m) ÷ 0.0075, discounted to the start by 1.0075^−(instalments before it); then a plain month
 * by month balance with each month's interest to the nearest rupee and the last instalment taking what is left.
 * - First tier set at ₹15,000: k = (20,00,000 − 15,000 × PV₁) ÷ (25,000 × PV₂ + 32,000 × PV₃) = 1.13071; tier 2
 *   28,267.76 and tier 3 36,182.74 exact; rounded up, 28,268 and ⌈28,268 × 32,000 ÷ 25,000⌉ = 36,184; interest 12,94,392,
 *   the last instalment 36,096; exact interest 12,94,410.97. Above the surplus by 3,268 and 4,184.
 *   At the whole surplus (15,000, 25,000, 32,000) the balance left: 20,00,000 × 1.0075¹²⁰ − Σ payment × 1.0075^(120 − j)
 *   = 4,33,085.74 exact, 4,33,083 month by month rounded. The largest loan they repay: 15,000 × PV₁ + 25,000 × PV₂ +
 *   32,000 × PV₃ = 18,23,328.17 (18,23,328 to the rupee).
 * - The same at ₹15,00,000: k = 0.76079; 19,020 and 24,346, interest 8,93,262, the last 24,280: within the surplus.
 * - Last tier set at ₹30,000: k = 1.11078; 19,995 and ⌈19,995 × 25,000 ÷ 18,000⌉ = 27,771; interest 11,59,428, the last
 *   29,852; above by 1,995 and 2,771; at the whole surplus 3,16,855 left (3,16,865.11 exact), the largest 18,70,738.90.
 * - Every tier but the last set, 15,000 and 25,000: the last 39,529.21 exact, 39,530 rounded, interest 13,37,392, the
 *   last 39,482, above 32,000 by 7,530; the payments at the surplus are case one's, so the same 4,33,083 and 18,23,328.
 * - Tier 1 at ₹50,000 alone repays 15,72,340.26: a ₹15,00,000 loan leaves the others nothing to share.
 */
describe('tiers set by the surplus (UX-19.2)', () => {
  const T: Plan = { amount: 2000000, ratePct: 9, tenureMonths: 120, holidayMonths: 0, every: 1, kind: 'tiered', exact: false };
  const tiers = (a?: number, b?: number, c?: number) => [{ count: 36, instalment: a, surplus: 18000 }, { count: 36, instalment: b, surplus: 25000 }, { count: 48, instalment: c, surplus: 32000 }];
  const emis = (s: Schedule) => s.tiers!.map((t) => t.instalment);
  const overs = (s: Schedule) => s.tiers!.map((t) => t.over);
  it('the first set: the others the same share of their surplus, above it, and what the surplus repays', () => {
    const s = run({ ...T, tierSet: 'first', tiers: tiers(15000) });
    expect(emis(s)).toEqual([15000, 28268, 36184]);
    expect(s.tiers!.map((t) => t.set)).toEqual([true, false, false]);
    expect(s.interest).toBe(1294392);
    expect(s.last).toBe(36096);
    expect(overs(s)).toEqual([undefined, 3268, 4184]);
    expect(s.shortfall).toEqual({ left: 433083, largest: 1823328 });
  });
  it('exact, to the paisa', () => {
    const s = run({ ...T, exact: true, tierSet: 'first', tiers: tiers(15000) });
    expect(emis(s).map(r2)).toEqual([15000, 28267.76, 36182.74]);
    expect(r2(s.interest)).toBe(1294410.97);
    expect(r2(s.shortfall!.left)).toBe(433085.74);
    expect(s.shortfall!.largest).toBeCloseTo(1823328.17, 1);
  });
  it('within the surplus: no shortfall, each worked tier the same share', () => {
    const s = run({ ...T, amount: 1500000, tierSet: 'first', tiers: tiers(15000) });
    expect(emis(s)).toEqual([15000, 19020, 24346]);
    expect(s.interest).toBe(893262);
    expect(s.last).toBe(24280);
    expect(overs(s)).toEqual([undefined, undefined, undefined]);
    expect(s.shortfall).toBeUndefined();
  });
  it('the last set', () => {
    const s = run({ ...T, tierSet: 'last', tiers: tiers(undefined, undefined, 30000) });
    expect(emis(s)).toEqual([19995, 27771, 30000]);
    expect(s.interest).toBe(1159428);
    expect(s.last).toBe(29852);
    expect(overs(s)).toEqual([1995, 2771, undefined]);
    expect(s.shortfall!.left).toBe(316855);
    expect(s.shortfall!.largest).toBe(1870738);
  });
  it('every tier but the last set: the surplus only checks', () => {
    const s = run({ ...T, tierSet: 'every', tiers: tiers(15000, 25000) });
    expect(emis(s)).toEqual([15000, 25000, 39530]);
    expect(s.interest).toBe(1337392);
    expect(s.last).toBe(39482);
    expect(overs(s)).toEqual([undefined, undefined, 7530]);
    expect(s.shortfall).toEqual({ left: 433083, largest: 1823328 });
  });
  it('asks what it needs, never takes a surplus as nil', () => {
    expect(repaymentSchedule({ ...T, tierSet: 'none' as never, tiers: tiers(15000) })).toEqual({ needs: ['tierSet'] });
    expect(repaymentSchedule({ ...T, tierSet: 'first', tiers: [{ count: 36, instalment: 15000 }, { count: 36 }, { count: 48, surplus: 32000 }] })).toEqual({ needs: ['tierSurplus'] });
    expect(repaymentSchedule({ ...T, tierSet: 'last', tiers: tiers(15000) })).toEqual({ needs: ['tierAmount'] });
    expect(repaymentSchedule({ ...T, tierSet: 'every', tiers: [{ count: 36, instalment: 15000, surplus: 0 }, { count: 36, instalment: 25000 }, { count: 48 }] })).toEqual({ needs: ['tierSurplus'] });
    expect(repaymentSchedule({ ...T, amount: 1500000, tierSet: 'first', tiers: tiers(50000) })).toEqual({ needs: ['tierOver'] });
  });
});

/**
 * Tiers your way (UX-20.13, Rahul, 06-12-2026): any tier held, the largest loan the tiers repay, and two presets. Worked
 * apart from the engine by a separate TypeScript script from the plan alone, with the annuities of the case above
 * (PV₁ = a(36), PV₂ = a(36) × 1.0075^−36, PV₃ = a(48) × 1.0075^−72 at 0.75% a month):
 * - The largest loan at every tier's whole surplus: 18,000 × PV₁ + 25,000 × PV₂ + 32,000 × PV₃ = 19,17,668.59, so
 *   ₹19,17,668 to the rupee; with the first tier set at 15,000, the case above's 18,23,328.17, so ₹18,23,328.
 * - A small case, two tiers of 12 monthly instalments at 12% a year, surpluses 10,000 and 20,000: 10,000 × a(12) +
 *   20,000 × a(12) × 1.01^−12 = 3,12,316.97 (and the same summed month by month), so ₹3,12,316.
 *   For ₹2,50,000 the lowest first EMI: (2,50,000 − 20,000 × a(12) × 1.01^−12) ÷ a(12) = 4,463.20, up to ₹4,464; the
 *   least interest: (2,50,000 − 10,000 × a(12)) ÷ (a(12) × 1.01^−12) = 13,761.0, up to ₹13,762.
 * - At ₹15,00,000 on the three tiers: the lowest first EMI (15,00,000 − 25,000 × PV₂ − 32,000 × PV₃) ÷ PV₁ = 4,718.25,
 *   up to ₹4,719; the least interest, tier 3 (15,00,000 − 18,000 × PV₁ − 25,000 × PV₂) ÷ PV₃ = 14,200.24, up to ₹14,201.
 */
describe('tiers your way (UX-20.13)', () => {
  const T: Plan = { ratePct: 9, tenureMonths: 120, holidayMonths: 0, every: 1, kind: 'tiered', exact: false,
    tiers: [{ count: 36, surplus: 18000 }, { count: 36, surplus: 25000 }, { count: 48, surplus: 32000 }] };
  const S: Plan = { ratePct: 12, tenureMonths: 24, holidayMonths: 0, every: 1, kind: 'tiered', exact: false, tiers: [{ count: 12, surplus: 10000 }, { count: 12, surplus: 20000 }] };
  const emis = (p: Plan) => run(p).tiers!.map((t) => t.instalment);
  const largest = (p: Plan) => {
    const r = tierLargest(p);
    if (!('amount' in r)) throw new Error(`needs ${r.needs}`);
    expect(checkLargest(r.plan, r.amount, r.pay)).toEqual([]);
    const s = run(r.plan);
    expect(s.tiers!.every((t) => t.over === undefined)).toBe(true);
    return r.amount;
  };
  it('the largest loan the tiers repay, the loan left empty', () => {
    expect(largest(T)).toBe(1917668);
    expect(largest({ ...T, tierSet: 'first', tiers: T.tiers!.map((t, i) => (i === 0 ? { ...t, instalment: 15000 } : t)) })).toBe(1823328);
    expect(largest(S)).toBe(312316);
    expect(largest({ ...S, exact: true })).toBeCloseTo(312316.97, 1);
  });
  it('the lowest first EMI and the least interest', () => {
    const at = (p: Plan, aim: 'firstLow' | 'leastInterest') => { const q = tierAim(p, aim); if ('needs' in q) throw new Error(`needs ${q.needs}`); return emis(q); };
    expect(at({ ...S, amount: 250000 }, 'firstLow')).toEqual([4464, 20000]);
    expect(at({ ...S, amount: 250000 }, 'leastInterest')).toEqual([10000, 13762]);
    expect(at({ ...T, amount: 1500000 }, 'firstLow')).toEqual([4719, 25000, 32000]);
    expect(at({ ...T, amount: 1500000 }, 'leastInterest')).toEqual([18000, 25000, 14201]);
    // A loan so small the first tier's whole surplus repays it before the third: the third is never held at its surplus alone.
    const small = tierAim({ ...T, amount: 300000 }, 'leastInterest') as Plan;
    expect(run(small).tiers!.every((t) => t.instalment > 0)).toBe(true);
    expect(run(tierAim({ ...T, amount: 1500000 }, 'leastInterest') as Plan).interest).toBeLessThan(run(tierAim({ ...T, amount: 1500000 }, 'firstLow') as Plan).interest);
  });
  it('any tier held, the rest worked out; one at least left to work', () => {
    const own = (a?: number, b?: number, c?: number): Plan => ({ ...T, amount: 2000000, tierSet: 'own', tiers: T.tiers!.map((t, i) => ({ ...t, ...([a, b, c][i] !== undefined ? { instalment: [a, b, c][i] } : {}) })) });
    expect(emis(own(15000))).toEqual(emis({ ...own(15000), tierSet: 'first' }));
    expect(emis(own(15000, 25000))).toEqual(emis({ ...own(15000, 25000), tierSet: 'every' }));
    expect(emis(own(undefined, 25000))[1]).toBe(25000);
    expect(repaymentSchedule(own(15000, 25000, 32000))).toEqual({ needs: ['tierFree'] });
    expect(repaymentSchedule({ ...own(15000), tiers: [{ count: 36, instalment: 15000 }, { count: 36 }, { count: 48, surplus: 32000 }] })).toEqual({ needs: ['tierSurplus'] });
    // One tier alone worked out needs no surplus: it takes what is left.
    expect(isSchedule(repaymentSchedule({ ...own(15000, 25000), tiers: [{ count: 36, instalment: 15000 }, { count: 36, instalment: 25000 }, { count: 48 }] }))).toBe(true);
  });
});

describe('every kind against its worked case, continued', () => {
  it('staggered: 20%, 30%, 50% a year, quarterly at 12%: ₹2,31,000 interest', () => {
    // 3% of (10 + 9.5 + 9 + 8.5) + (8 + 7.25 + 6.5 + 5.75) + (5 + 3.75 + 2.5 + 1.25) lakh = 3% of 77 lakh.
    const s = run({ ...L10, tenureMonths: 36, every: 3, kind: 'staggered', shares: [20, 30, 50] });
    expect(r2(s.interest)).toBe(231000);
    expect(r2(s.first)).toBe(80000);
  });
  it('negotiated: the agreed principal in runs, the last run what is left', () => {
    // 6 × ₹1,00,000 then 6 × ₹66,666.67 of principal, monthly at 12%: interest 1% of the opening balances.
    const s = run({ ...L10, kind: 'negotiated', runs: [{ count: 6, principal: 100000 }, { count: 6 }] });
    // Opening balances in lakh: 10, 9, 8, 7, 6, 5, then 4, 3⅓, 2⅔, 2, 1⅓, ⅔ = 45 + 14 = 59; 1% of 59 lakh.
    expect(r2(s.interest)).toBe(59000);
    expect(r2(s.rows[6].principal)).toBe(66666.67);
  });
  it('a moratorium with its interest added: 6 months on ₹10,00,000 makes ₹10,61,520.15, then ₹94,314.78 a month', () => {
    const s = run({ ...L10, tenureMonths: 18, holidayMonths: 6, holidayInterest: 'added' });
    expect(r2(s.base)).toBe(1061520.15);
    expect(r2(s.first)).toBe(94314.78);
    expect(r2(s.added)).toBe(61520.15);
  });
  it('a moratorium with its interest paid: ₹10,000 a month for 6 months, then the EMI', () => {
    const s = run({ ...L10, tenureMonths: 18, holidayMonths: 6, holidayInterest: 'paid' });
    expect(s.rows.slice(0, 6).map((x) => r2(x.paid))).toEqual(Array(6).fill(10000));
    expect(r2(s.first)).toBe(88848.79);
  });
  it('a part-prepayment of ₹2,00,000 with the 6th instalment, the end kept: ₹54,339.12 a month after', () => {
    const s = run({ ...L10, prepay: [{ at: 6, amount: 200000, then: 'smaller' }] });
    expect(r2(s.rows[5].closing)).toBe(314921.06);
    expect(r2(s.rows[6].paid)).toBe(54339.12);
    // 6 × 88,848.7887 + 6 × 54,339.1153 + 2,00,000 − 10,00,000 (unrounded EMIs).
    expect(r2(s.interest)).toBe(59127.42);
  });
  it('the same prepayment, the instalment kept: the loan ends sooner', () => {
    const s = run({ ...L10, prepay: [{ at: 6, amount: 200000, then: 'sooner' }] });
    expect(s.count).toBe(10);
    expect(r2(s.rows[6].paid)).toBe(88848.79);
  });
  it('the rate rising to 15% from the 7th instalment: ₹89,613.67 a month after, to the same end', () => {
    const s = run({ ...L10, rates: [{ at: 7, ratePct: 15 }] });
    expect(r2(s.rows[6].paid)).toBe(89613.67);
    expect(s.count).toBe(12);
    expect(r2(s.interest)).toBe(70774.78);
  });
});

describe('public worked examples (rule 15): Microsoft Excel help pages for PMT, IPMT and PPMT, their own examples', () => {
  // support.microsoft.com, "PMT function", "IPMT function", "PPMT function": the figures each page works.
  const plain = (amount: number, ratePct: number, tenureMonths: number, every: 1 | 12 = 1): Plan => ({ amount, ratePct, tenureMonths, holidayMonths: 0, every, kind: 'emi', exact: true });
  it('PMT(8%/12, 10, 10000) = 1,037.03', () => expect(r2(run(plain(10000, 8, 10)).first)).toBe(1037.03));
  it('IPMT(10%/12, 1, 36, 8000) = 66.67, the first month’s interest', () => expect(r2(run(plain(8000, 10, 36)).rows[0].interest)).toBe(66.67));
  it('IPMT(10%, 3, 3, 8000) = 292.45, the last year’s interest of a yearly loan', () => expect(r2(run(plain(8000, 10, 36, 12)).years[2].interest)).toBe(292.45));
  it('PPMT(10%/12, 1, 24, 2000) = 75.62, the first month’s principal', () => expect(r2(run(plain(2000, 10, 24)).rows[0].principal)).toBe(75.62));
  it('PPMT(8%, 10, 10, 200000) = 27,598.05, the last year’s principal', () => expect(r2(run(plain(200000, 8, 120, 12)).years[9].principal)).toBe(27598.05));
});

describe('found in the review (27-11-2026), each worked again in a separate Python model', () => {
  const L36: Plan = { amount: 1000000, ratePct: 12, tenureMonths: 36, holidayMonths: 0, every: 1, kind: 'emi' };
  it('a rate change after a prepayment that kept the instalment works the instalment to the nearer end, not back to the tenure’s', () => {
    // EMI ⌈10,00,000 × 0.01 ÷ (1 − 1.01^−36)⌉ = ⌈33,214.31⌉ = 33,215. ₹3,00,000 prepaid with the 3rd: at 33,215 the loan ends
    // with the 25th. From the 10th at 14%, the balance then is worked over the 16 left: 31,963 (Python, period by period).
    const s = run({ ...L36, prepay: [{ at: 3, amount: 300000, then: 'sooner' }], rates: [{ at: 10, ratePct: 14 }] });
    expect(s.count).toBe(25);
    expect(s.stretches[0]).toMatchObject({ from: 1, to: 9, amount: 33215 });
    expect(s.stretches[1]).toMatchObject({ from: 10, to: 24, amount: 31963 });
  });
  it('a staggered year settles its own rounding: 100% in the first year ends the loan with its 12th instalment', () => {
    // 10,00,000 ÷ 12 = 83,333.33 a month; before, each rounded to 83,333 left ₹4 owing for two more years.
    const s = run({ ...L36, kind: 'staggered', shares: [100, 0, 0] });
    expect(s.count).toBe(12);
    expect(s.years.length).toBe(1);
    expect(s.rows.slice(0, 12).reduce((a, x) => a + x.principal, 0)).toBe(1000000);
  });
  it('a balloon loan, prepaid to finish sooner, then repriced: no instalment pays back less than nothing', () => {
    const s = run({ ...L36, kind: 'balloon', balloon: 300000, prepay: [{ at: 5, amount: 200000, then: 'sooner' }], rates: [{ at: 12, ratePct: 9 }] });
    expect(s.rows.filter((x) => x.principal < 0)).toEqual([]);
  });
  it('the prepayment’s saving, and the kind against an EMI, are the engine’s differences', () => {
    // Exact: 66,185.46 of interest without the prepayment, 59,127.42 with it (both worked above): it saves 7,058.04.
    const p: Plan = { ...L10, prepay: [{ at: 6, amount: 200000, then: 'smaller' }] };
    expect(r2(compared(p, run(p)).prepaySaves as number)).toBe(7058.04);
    expect(compared(p, run(p)).emi).toBeUndefined();
    // Equal principal on ₹12 L at 12% for 12 months: ₹78,000 of interest; as an EMI 12 × 1,06,618.546 − 12,00,000 = 79,422.56: 1,422.56 more.
    const q: Plan = { ...L10, amount: 1200000, kind: 'equal-principal' };
    expect(r2(compared(q, run(q)).emi!.more)).toBe(-1422.56);
  });
});

describe('as a lender rounds it', () => {
  it('the EMI up to ₹88,849, interest to the rupee, the last instalment takes what is left', () => {
    const s = run({ ...L10, exact: false });
    expect(s.stretches[0]).toMatchObject({ from: 1, to: 11, amount: 88849 });
    expect(s.rows.every((x) => Number.isInteger(x.interest) && Number.isInteger(x.closing))).toBe(true);
    expect(s.rows[11].closing).toBe(0);
    expect(Math.abs(s.interest - 66185.46)).toBeLessThan(10);
  });
});

describe('the facts it waits for, never defaulted (rule 14)', () => {
  it('asks each missing fact', () => {
    expect(repaymentSchedule({})).toEqual({ needs: ['amount', 'rate', 'tenure', 'holiday', 'every', 'kind'] });
    expect(repaymentSchedule({ ...L10, holidayMonths: 3 })).toEqual({ needs: ['holidayInterest'] });
    expect(repaymentSchedule({ ...L10, tenureMonths: 13, every: 3 })).toEqual({ needs: ['fit'] });
    expect(repaymentSchedule({ ...L10, kind: 'staggered', tenureMonths: 36, shares: [20, 30, 40] })).toEqual({ needs: ['sharesSum'] });
    expect(repaymentSchedule({ ...L10, kind: 'tiered', tiers: [{ count: 6, instalment: 1 }, { count: 5 }] })).toEqual({ needs: ['tierCount'] });
    expect(repaymentSchedule({ ...L10, kind: 'negotiated', runs: [{ count: 6, principal: 900000 }, { count: 6 }], amount: 1000000 })).toEqual({ needs: ['runsOver'] });
  });
});

describe('the kind against an EMI', () => {
  it('equal principal pays less interest than the EMI on the same loan', () => {
    const p: Plan = { ...L10, amount: 1200000, kind: 'equal-principal' };
    expect(run(p).interest).toBeLessThan(againstEmi(p)!.interest);
  });
});

describe('one engine: engine/loan.ts gives the same months for the kinds it knows', () => {
  const cases: [LoanTerms, Plan][] = [];
  for (const [style, kind] of [['emi', 'emi'], ['equal-principal', 'equal-principal']] as const)
    for (const hi of ['paid', 'added'] as const)
      cases.push([{ amount: 1500000, ratePct: 10.5, disbursed: '2026-07', moratoriumMonths: 6, instalments: 60, frequency: 'monthly', style, holidayInterest: hi },
        { amount: 1500000, ratePct: 10.5, start: '2026-07', holidayMonths: 6, tenureMonths: 66, every: 1, kind, holidayInterest: hi, exact: true }]);
  cases.push([{ amount: 1200000, ratePct: 12, disbursed: '2026-04', moratoriumMonths: 6, instalments: 12, frequency: 'quarterly', style: 'equal-principal' },
    { amount: 1200000, ratePct: 12, start: '2026-04', holidayMonths: 6, holidayInterest: 'paid', tenureMonths: 42, every: 3, kind: 'equal-principal', interestMonthly: true, exact: true }]);
  it.each(cases.map((c, i) => [i, ...c] as const))('case %i', (_i, t, p) => {
    const a = months(t), b = run(p).rows;
    expect(b.length).toBe(a.length);
    a.forEach((m, i) => {
      expect(b[i].month).toBe(m.month);
      expect(b[i].year).toBe(m.fy);
      for (const k of ['opening', 'interest', 'principal', 'paid', 'closing'] as const) expect(b[i][k]).toBeCloseTo(m[k], 4);
    });
  });
});

describe('every kind holds to its second computation over random plans', () => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
  it('400 plans, exact and rounded', () => {
    for (let t = 0; t < 400; t++) {
      const every = pick([1, 3, 6, 12] as const), n = 2 + Math.floor(rnd() * 30), H = pick([0, 0, 3, 6, 12]);
      const kind = pick<Kind>(['emi', 'equal-principal', 'step', 'tiered', 'staggered', 'balloon', 'bullet', 'negotiated']);
      const amount = Math.round(100000 + rnd() * 9900000), ratePct = pick([0, 7.5, 9.25, 12, 18]);
      const p: Plan = { amount, ratePct, every, tenureMonths: H + n * every, holidayMonths: H, kind, exact: rnd() < 0.5,
        ...(H ? { holidayInterest: pick(['paid', 'added'] as const) } : {}), interestMonthly: rnd() < 0.3 };
      if (kind === 'step') p.stepPct = pick([-5, 5, 10, 15]);
      if (kind === 'balloon') p.balloon = Math.round(amount * pick([0.1, 0.3, 0.5]));
      if (kind === 'tiered') { const a = Math.max(1, Math.floor(n / 3)); p.tiers = [{ count: a, instalment: Math.round(amount / n / 2) }, { count: n - a }]; }
      if (kind === 'staggered') { const y = Math.ceil((n * every) / 12); p.shares = Array.from({ length: y }, (_, i) => (i === y - 1 ? 100 - (100 / y) * (y - 1) : 100 / y)); }
      if (kind === 'negotiated') { const a = Math.max(1, Math.floor(n / 2)); p.runs = n > 1 ? [{ count: a, principal: Math.round(amount / n / 2) }, { count: n - a }] : [{ count: 1 }]; }
      const s = repaymentSchedule(p);
      if (!isSchedule(s)) throw new Error(`${JSON.stringify(p)} needs ${s.needs}`);
      expect([JSON.stringify(p), checkSchedule(p, s)]).toEqual([JSON.stringify(p), []]);
    }
  });
  it('300 tiered plans set by the surplus, their shortfall and the largest loan too', () => {
    let seen = 0, biggest = 0;
    for (let t = 0; t < 300; t++) {
      const every = pick([1, 1, 3, 6] as const), T = 2 + Math.floor(rnd() * 3), H = pick([0, 0, 3, 6]);
      const counts = Array.from({ length: T }, () => 1 + Math.floor(rnd() * 24)), n = counts.reduce((a, x) => a + x, 0);
      const amount = Math.round(100000 + rnd() * 9900000), ratePct = pick([0, 7.5, 9.25, 12, 18]), set = pick(['every', 'first', 'last', 'own'] as const), held = counts.map(() => rnd() < 0.4);
      if (set === 'own' && held.every(Boolean)) held[T - 1] = false;
      const emi = (amount * (ratePct ? (ratePct * every) / 1200 / (1 - Math.pow(1 + (ratePct * every) / 1200, -n)) : 1 / n));
      const p: Plan = { amount, ratePct, every, tenureMonths: H + n * every, holidayMonths: H, kind: 'tiered', exact: rnd() < 0.5, tierSet: set,
        ...(H ? { holidayInterest: pick(['paid', 'added'] as const) } : {}),
        tiers: counts.map((count, i) => ({ count, surplus: Math.round(emi * (0.6 + rnd() * 0.9)),
          ...((set === 'every' ? i < T - 1 : set === 'first' ? i === 0 : set === 'last' ? i === T - 1 : held[i]) ? { instalment: Math.round(emi * (0.3 + rnd() * 0.6)) } : {}) })) };
      const s = repaymentSchedule(p);
      // The largest loan these tiers repay, the loan left empty, holds to its present value whatever the plan.
      const big = tierLargest({ ...p, amount: undefined });
      if ('amount' in big) { biggest++; expect([JSON.stringify(p), checkLargest(big.plan, big.amount, big.pay)]).toEqual([JSON.stringify(p), []]); }
      if (!isSchedule(s)) { expect(s.needs).toEqual(['tierOver']); continue; }
      if (s.shortfall) seen++;
      expect([JSON.stringify(p), checkSchedule(p, s)]).toEqual([JSON.stringify(p), []]);
    }
    expect(seen).toBeGreaterThan(20);
    expect(biggest).toBeGreaterThan(200);
  });
});
