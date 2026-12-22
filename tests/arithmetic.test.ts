/**
 * The plain-arithmetic sums (engine/arithmetic.ts), each checked two ways:
 *  1. against a second working written differently (whole-paise integers, a loop, or the sum run backwards);
 *  2. where one exists, against a public worked figure from outside this repo, with its source and the day it was read.
 * Public figures: fincalculator.in's own pages, read with curl on 22-12-2026 (their defaults that day). They are an outside
 * check on the convention, not a source of ours. Where a sum has no public page of its own it is tied to a public figure
 * through its neighbour (the ₹1,41,478 FD and the ₹3,10,585 lump sum already checked in tests/everyday.test.ts).
 */
import { describe, expect, it } from 'vitest';
import {
  afterChange, depreciation, payAfterHike, payChange, discount, effectiveRate, gstAdd, gstRemove, gstWrongBase, margin, marginForMarkup, markupForMargin, multiply,
  percentChange, percentOf, priceForMargin, priceForMarkup, quotedFor, realChange, ruleYears, trueRate, whatPercent, worthToday, yearsToMultiply,
} from '../engine/arithmetic';
import { fixedDeposit, grow } from '../engine/everyday';
import rates from '../engine/data/gst.json';

describe('percentages', () => {
  it('X% of Y is Y taken in hundredths, X of them; and the same as Y% of X', () => {
    const bad: string[] = [];
    for (const x of [0, 5, 12.5, 18, 20, 150]) for (const y of [0, 80, 1500, 99999]) {
      let sum = 0; for (let k = 0; k < x * 2; k++) sum += y / 200; // second working: add half-percents one at a time
      if (Math.abs(percentOf(x, y) - sum) > 1e-6) bad.push(`${x}% of ${y}`);
      if (Math.abs(percentOf(x, y) - percentOf(y, x)) > 1e-9) bad.push(`swap ${x}/${y}`);
    }
    expect(bad).toEqual([]);
    expect(percentOf(20, 1500)).toBe(300);
  });
  it('"is what percent of" undoes "percent of"; a share of nothing is not worked', () => {
    expect(whatPercent(percentOf(37.5, 640), 640)).toBeCloseTo(37.5, 10);
    expect(whatPercent(45, 60)).toBe(75);
    expect(whatPercent(5, 0)).toBeUndefined();
  });
  it('a change, and the different change that undoes it', () => {
    const up = percentChange(40000, 50000)!, down = percentChange(50000, 40000)!;
    expect(up.pct).toBe(25); expect(down.pct).toBe(-20);
    expect(up.backPct).toBeCloseTo(down.pct, 10); expect(down.backPct).toBeCloseTo(up.pct, 10);
    for (const [a, b] of [[100, 150], [800, 200], [1, 99999], [73, 73]] as const) {
      const c = percentChange(a, b)!;
      expect(afterChange(a, c.pct)).toBeCloseTo(b, 6);       // forwards
      expect(afterChange(b, c.backPct!)).toBeCloseTo(a, 6);  // and back
      expect(c.times).toBeCloseTo(b / a, 12);
    }
    expect(percentChange(0, 10)).toBeUndefined();
    expect(percentChange(10, 0)!.backPct).toBeUndefined();
  });
  it('a rise with prices taken out is a ratio, not a subtraction', () => {
    expect(realChange(20, 6)).toBeCloseTo((120 / 106 - 1) * 100, 10);
    expect(realChange(6, 6)).toBeCloseTo(0, 10);
    expect(realChange(20, 6)).toBeLessThan(14);
    expect(realChange(3, 6)).toBeLessThan(0);
  });
});

describe('a change in pay', () => {
  it('the hike, in rupees and as a percent, and after rising prices', () => {
    const p = payChange(50000, 60000, 5)!;
    expect(p).toMatchObject({ pct: 20, byMonth: 10000, byYear: 120000 });
    expect(p.realPct).toBeCloseTo((60000 / 50000 / 1.05 - 1) * 100, 10); // second working: new pay at old prices against old pay
    expect(p.backPct).toBeCloseTo(-100 / 6, 10);
    expect(payChange(60000, 50000)!.pct).toBeCloseTo(-100 / 6, 10);
    expect(payChange(0, 50000)).toBeUndefined();
  });
  it('a percent hike gives a pay that, read back, is that hike', () => {
    for (const old of [18000, 50000, 123456]) for (const h of [0, 5, 8.5, 12, 30, 100]) {
      const a = payAfterHike(old, h);
      expect(Math.abs(a.pay - old * (1 + h / 100))).toBeLessThanOrEqual(0.5);
      expect(a.byYear).toBe(12 * (a.pay - old));
      expect(Math.abs(payChange(old, a.pay)!.pct - h)).toBeLessThan(0.01); // only the rounding of the pay to a rupee
    }
    expect(payAfterHike(50000, 10)).toEqual({ pay: 55000, byMonth: 5000, byYear: 60000 });
  });
});

describe('discounts', () => {
  it('two discounts multiply; they never add', () => {
    const bad: string[] = [];
    for (const marked of [199, 2499, 5000, 149999.5]) for (const a of [0, 10, 20, 50]) for (const b of [0, 5, 10, 25]) {
      const d = discount(marked, a, b);
      const want = marked * (1 - a / 100) * (1 - b / 100); // second working: one multiplication, no steps
      if (Math.abs(d.price - want) > 0.011) bad.push(`${marked}/${a}/${b}: ${d.price} vs ${want}`);
      if (Math.abs(d.first + d.second - d.saved) > 1e-6 || Math.abs(d.marked - d.saved - d.price) > 1e-6) bad.push(`${marked}/${a}/${b}: lines do not add`);
      if (a > 0 && b > 0 && !(d.totalPct < d.addedPct)) bad.push(`${a}+${b} should be less than the two added`);
      if (Math.abs(discount(marked, b, a).price - d.price) > 0.011) bad.push(`${marked}: order changed the price`);
      if (Math.abs(discount(marked, d.totalPct).price - d.price) > 0.011) bad.push(`${marked}: the single equal discount`);
    }
    expect(bad).toEqual([]);
  });
  it('20% and then 10% is 28%', () => {
    const d = discount(5000, 20, 10);
    expect(d).toMatchObject({ first: 1000, afterFirst: 4000, second: 400, price: 3600, saved: 1400, addedPct: 30 });
    expect(d.totalPct).toBeCloseTo(28, 10);
  });
});

describe('margin and markup', () => {
  it('one profit, two bases, and each turns into the other', () => {
    const bad: string[] = [];
    for (const cost of [60, 800, 6000000]) for (const price of [50, 1000, 10000000]) {
      const m = margin(cost, price)!;
      const near = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)); // extreme margins lose digits
      if (Math.abs(m.profit - (price - cost)) > 1e-9) bad.push('profit');
      if (m.markupPct > -100 && !near(marginForMarkup(m.markupPct), m.marginPct)) bad.push(`${cost}/${price}: markup to margin`);
      if (m.marginPct < 100 && !near(markupForMargin(m.marginPct)!, m.markupPct)) bad.push(`${cost}/${price}: margin to markup`);
      if (!near(priceForMargin(cost, m.marginPct)!, price)) bad.push(`${cost}/${price}: price for the margin`);
      if (!near(priceForMarkup(cost, m.markupPct), price)) bad.push(`${cost}/${price}: price for the markup`);
    }
    expect(bad).toEqual([]);
    expect(margin(800, 1000)).toMatchObject({ profit: 200, marginPct: 20, markupPct: 25 });
    expect(margin(0, 100)).toBeUndefined();
    expect(priceForMargin(100, 100)).toBeUndefined();
  });
  it('public figure: sales of ₹1 crore on a direct cost of ₹60 lakh is a 40% gross margin (fincalculator.in/profit-margin-calculator, 22-12-2026)', () => {
    // "Gross profit ₹40.00 L ... ₹40,00,000 / ₹1,00,00,000 × 100 = 40%"
    const m = margin(6000000, 10000000)!;
    expect(m.profit).toBe(4000000);
    expect(m.marginPct).toBe(40);
  });
  it('margin is always the smaller of the two on a profit', () => {
    for (const k of [5, 25, 100, 400]) expect(marginForMarkup(k)).toBeLessThan(k);
    expect(marginForMarkup(100)).toBe(50);
  });
});

describe('GST', () => {
  it('the rates offered are the ones read from the Council\'s release, each with its source', () => {
    expect(rates.rates.map((r) => r.pct)).toEqual([5, 18, 40]);
    expect(rates.sources.every((s) => /^https:\/\/(www\.pib\.gov\.in|gstcouncil\.gov\.in)\//.test(s.url) && s.quote.length > 40 && s.read === '2026-12-22')).toBe(true);
    expect(rates.sources[0]!.quote).toContain('Standard Rate of 18% and a Merit Rate of 5%; a special de-merit rate of 40%');
  });
  it('adding: whole-paise working agrees, and the lines add up', () => {
    const bad: string[] = [];
    for (const base of [1, 99.99, 100.01, 10000, 123456.78, 7500000]) for (const rate of [0, 0.25, 3, 5, 18, 40]) {
      const g = gstAdd(base, rate);
      // Second working in whole paise: half the tax is base-paise × rate ÷ 200, to the nearest paisa.
      const basePaise = Math.round(base * 100), halfPaise = Math.round((basePaise * rate) / 200);
      if (Math.round(g.half * 100) !== halfPaise) bad.push(`${base}@${rate}: half ${g.half} vs ${halfPaise}`);
      if (Math.round(g.tax * 100) !== 2 * halfPaise || Math.round(g.total * 100) !== basePaise + 2 * halfPaise) bad.push(`${base}@${rate}: lines`);
    }
    expect(bad).toEqual([]);
  });
  it('taking out: the tax inside is rate parts in (100 + rate), and adding it back returns the price', () => {
    const bad: string[] = [];
    for (const total of [1, 118, 11800, 999.99, 52500, 7500000]) for (const rate of [0, 5, 18, 40]) {
      const g = gstRemove(total, rate);
      const halfPaise = Math.round((Math.round(total * 100) * rate) / 2 / (100 + rate));
      if (Math.round(g.half * 100) !== halfPaise) bad.push(`${total}@${rate}: half`);
      if (Math.abs(g.base + g.tax - total) > 1e-6 || Math.abs(g.half * 2 - g.tax) > 1e-6) bad.push(`${total}@${rate}: lines`);
      // Not every tax-inclusive total can be made from a whole-paise price, so the trip back may land a paisa or two off.
      if (Math.abs(gstAdd(g.base, rate).total - total) > 0.021) bad.push(`${total}@${rate}: back again gives ${gstAdd(g.base, rate).total}`);
      if (rate > 0 && !(gstWrongBase(total, rate) < g.base)) bad.push(`${total}@${rate}: subtracting the rate should understate the price`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure: ₹10,000 at 18% is ₹11,800, with CGST ₹900 and SGST ₹900 (fincalculator.in/gst-calculator, 22-12-2026)', () => {
    // "Base amount ₹10,000 Total GST (18%) ₹1,800 CGST (9.0%) ₹900 SGST (9.0%) ₹900 Final amount ₹11,800"
    expect(gstAdd(10000, 18)).toEqual({ ratePct: 18, base: 10000, tax: 1800, half: 900, total: 11800 });
    // "₹11,800 at 18% gives ₹11,800 × 100/118 = ₹10,000 base and ₹1,800 tax. Subtracting 18% instead would give ₹9,676"
    expect(gstRemove(11800, 18)).toEqual({ ratePct: 18, base: 10000, tax: 1800, half: 900, total: 11800 });
    expect(gstWrongBase(11800, 18)).toBe(9676);
  });
});

describe('the true yearly rate', () => {
  it('is what a year of steps, taken one at a time, comes to', () => {
    const bad: string[] = [];
    for (const q of [0, 6, 7, 12, 18, 36, 42]) for (const per of [1, 2, 4, 12, 365]) {
      let v = 1; for (let k = 0; k < per; k++) v *= 1 + q / 100 / per; // second working: step by step
      const e = effectiveRate(q, per);
      if (Math.abs(e - (v - 1) * 100) > 1e-9) bad.push(`${q}/${per}`);
      if (Math.abs(quotedFor(e, per) - q) > 1e-9) bad.push(`${q}/${per}: back`);
      if (per === 1 && Math.abs(e - q) > 1e-12) bad.push(`${q}: once a year should be the quoted rate`);
    }
    expect(bad).toEqual([]);
  });
  it('rises with how often interest is added', () => {
    expect(effectiveRate(12, 2)).toBeLessThan(effectiveRate(12, 4));
    expect(effectiveRate(12, 4)).toBeLessThan(effectiveRate(12, 12));
    expect(effectiveRate(12, 12)).toBeCloseTo(12.6825, 4);
    expect(effectiveRate(36, 12)).toBeCloseTo((1.03 ** 12 - 1) * 100, 10); // 3% a month
  });
  it('public figure, through the FD: 7% added quarterly turns ₹1 lakh into ₹1,41,478 in 5 years (fincalculator.in/fd-calculator, 22-12-2026)', () => {
    const e = effectiveRate(7, 4);
    expect(e).toBeCloseTo(fixedDeposit(100000, 7, 60).effectivePct, 10);
    expect(Math.round(100000 * Math.pow(1 + e / 100, 5))).toBe(141478);
  });
  it('a year of interest on an amount, both ways', () => {
    const t = trueRate(12, 12, 100000);
    expect(t.plainInterest).toBe(12000);
    expect(t.interest).toBe(fixedDeposit(100000, 12, 12, 12).interest); // the deposit engine, compounding monthly for a year
    expect(t.extraInterest).toBe(t.interest - 12000);
    expect(t.stepPct).toBe(1);
    expect(t.after).toBe(fixedDeposit(100000, 12, 12, 12).maturity);
  });
});

describe('time to multiply', () => {
  it('growing for exactly that long gives exactly that multiple', () => {
    for (const r of [1, 6, 8, 12, 25, 50]) for (const t of [2, 3, 4, 10]) expect(Math.pow(1 + r / 100, yearsToMultiply(r, t))).toBeCloseTo(t, 9);
  });
  it('the rule of 72 is close at everyday rates and drifts at high ones', () => {
    for (const r of [6, 7, 8, 9, 10]) expect(Math.abs(ruleYears(r, 2)! - yearsToMultiply(r, 2)) / yearsToMultiply(r, 2)).toBeLessThan(0.015);
    expect(ruleYears(8, 2)).toBe(9);
    expect(Math.abs(ruleYears(30, 2)! - yearsToMultiply(30, 2)) / yearsToMultiply(30, 2)).toBeGreaterThan(0.05);
    expect(ruleYears(8, 10)).toBeUndefined();
    const m = multiply(100000, 8, 2);
    expect(m.ruleOff).toBeCloseTo(9 - m.exact, 12);
    expect(m.target).toBe(200000);
  });
  it('the year rows stop at the first year-end at or past the target', () => {
    const bad: string[] = [];
    for (const r of [4, 8, 12, 15]) for (const t of [2, 3, 4]) {
      const m = multiply(100000, r, t);
      const last = m.rows.at(-1)!, before = m.rows.at(-2);
      if (last.value < 100000 * t) bad.push(`${r}/${t}: last row short`);
      if (before && before.value >= 100000 * t) bad.push(`${r}/${t}: a row too many`);
      if (m.rows.length !== m.wholeYears || m.wholeYears < m.exact) bad.push(`${r}/${t}: whole years`);
      if (m.rows.some((row, i) => row.open + row.growth !== row.value || (i > 0 && row.open !== m.rows[i - 1]!.value))) bad.push(`${r}/${t}: rows do not chain`);
      // second working of the year values: the lump-sum engine
      if (last.value !== grow({ start: 100000, annualPct: r, years: m.wholeYears }).value) bad.push(`${r}/${t}: differs from the lump-sum engine`);
    }
    expect(bad).toEqual([]);
  });
  it('public figure, through the lump sum: ₹1 lakh at 12% is ₹3,10,585 after 10 years (fincalculator.in/lumpsum-calculator, 22-12-2026)', () => {
    expect(yearsToMultiply(12, 3.10585)).toBeCloseTo(10, 4);
  });
});

describe('depreciation', () => {
  it('straight line falls by the same amount each year and lands on the scrap value', () => {
    const bad: string[] = [];
    for (const [cost, scrap, life] of [[1000000, 50000, 5], [1000000, 0, 3], [85000, 5000, 7], [2500000, 1, 15]] as const) {
      const d = depreciation(cost, scrap, life, 25)!;
      d.rows.forEach((r) => { if (Math.abs(r.lineValue - (cost - (r.year * (cost - scrap)) / life)) > life) bad.push(`${cost}/${life} y${r.year}`); });
      if (d.lineEnd !== scrap) bad.push(`${cost}/${life}: ends at ${d.lineEnd}`);
      if (d.rows.reduce((s, r) => s + r.lineCharge, 0) !== cost - scrap) bad.push(`${cost}/${life}: charges`);
    }
    expect(bad).toEqual([]);
  });
  it('written-down value is cost × (1 − rate)^years, and its charges add up to what is gone', () => {
    const bad: string[] = [];
    for (const rate of [0, 10, 25, 40, 100]) for (const life of [1, 5, 15]) {
      const d = depreciation(1000000, 50000, life, rate)!;
      if (Math.abs(d.wdvEnd - 1000000 * Math.pow(1 - rate / 100, life)) > life) bad.push(`${rate}/${life}: ${d.wdvEnd}`);
      if (d.rows.reduce((s, r) => s + r.wdvCharge, 0) !== 1000000 - d.wdvEnd) bad.push(`${rate}/${life}: charges`);
      if (d.rows.some((r, i) => i > 0 && r.wdvCharge > d.rows[i - 1]!.wdvCharge)) bad.push(`${rate}/${life}: a charge rose`);
    }
    expect(bad).toEqual([]);
  });
  it('the matching rate brings the written-down value to the scrap value at the end of the life', () => {
    for (const [cost, scrap, life] of [[1000000, 50000, 5], [600000, 60000, 10], [85000, 5000, 7]] as const) {
      const rate = depreciation(cost, scrap, life, 10)!.matchRatePct!;
      expect(Math.abs(depreciation(cost, scrap, life, rate)!.wdvEnd - scrap)).toBeLessThanOrEqual(life);
    }
    expect(depreciation(1000000, 0, 5, 25)!.matchRatePct).toBeUndefined();
  });
  it('says when the written-down charge drops below the straight-line one, and refuses a scrap value at or above cost', () => {
    const d = depreciation(1000000, 50000, 5, 40)!;
    expect(d.lineYearly).toBe(190000); expect(d.wdvFirst).toBe(400000);
    expect(d.rows.map((r) => r.wdvCharge)).toEqual([400000, 240000, 144000, 86400, 51840]);
    expect(d.crossover).toBe(3);
    expect(depreciation(1000000, 50000, 5, 5)!.crossover).toBe(1);
    expect(depreciation(100000, 100000, 5, 25)).toBeUndefined();
  });
});

describe('worth today', () => {
  it('one amount later: growing the answer forwards returns the amount', () => {
    const bad: string[] = [];
    for (const amount of [100000, 1000000, 25000000]) for (const r of [0, 6, 8, 12]) for (const y of [1, 10, 30]) {
      const w = worthToday(amount, r, y, true);
      let v = w.today; for (let k = 0; k < y; k++) v *= 1 + r / 100; // second working: run it forwards
      if (Math.abs(v - amount) > Math.pow(1 + r / 100, y)) bad.push(`${amount}/${r}/${y}: ${v}`);
      if (Math.abs(w.factor * w.today - amount) > w.factor) bad.push(`${amount}/${r}/${y}: factor`);
      if (w.due !== amount || w.less !== amount - w.today || w.rows.at(-1)!.soFar !== w.today) bad.push(`${amount}/${r}/${y}: lines`);
    }
    expect(bad).toEqual([]);
  });
  it('the same amount every year: the closed formula A × (1 − (1 + r)^−n) ÷ r', () => {
    const bad: string[] = [];
    for (const a of [100000, 240000]) for (const r of [4, 8, 12]) for (const n of [1, 15, 30]) {
      const want = (a * (1 - Math.pow(1 + r / 100, -n))) / (r / 100);
      const w = worthToday(a, r, n, false);
      if (Math.abs(w.today - want) > 1) bad.push(`${a}/${r}/${n}: ${w.today} vs ${want}`);
      if (w.rows.reduce((s, row) => s + row.today, 0) !== w.today || w.due !== a * n) bad.push(`${a}/${r}/${n}: rows`);
      if (w.rows.some((row, i) => i > 0 && row.today > w.rows[i - 1]!.today + 1)) bad.push(`${a}/${r}/${n}: a later payment worth more`);
    }
    expect(bad).toEqual([]);
    expect(worthToday(100000, 0, 15, false).today).toBe(1500000);
  });
  it('public figure, through the lump sum: ₹3,10,585 due in 10 years is worth ₹1 lakh today at 12% (fincalculator.in/lumpsum-calculator, 22-12-2026)', () => {
    expect(worthToday(310585, 12, 10, true).today).toBe(100000);
  });
});
