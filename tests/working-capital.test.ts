/** The cash cycle, worked a second way: as the average balance of a business that buys and sells the same amount every day, counted day by day. */
import { describe, expect, it } from 'vitest';
import { bankView, cycleOf, freedBy, type CycleIn } from '../engine/working-capital';
import WORDS from '../engine/data/working-capital.words.json';

const BASE: CycleIn = { sales: 20000000, cogs: 14000000, stockDays: 45, debtorDays: 60, creditorDays: 30 };
/** Goods bought on day d are paid for on day d + creditors, sold on d + stock, and paid for by the customer on d + stock + debtors. What is on the books on a day long after the start. */
function lived(x: CycleIn) {
  const day = 2000; let stock = 0, owedToUs = 0, weOwe = 0;
  for (let d = 0; d <= day; d++) {
    const buy = x.cogs / 365, sell = x.sales / 365;
    if (d + x.stockDays > day) stock += buy;
    if (d + x.debtorDays > day) owedToUs += sell;
    if (d + x.creditorDays > day) weOwe += buy;
  }
  return { stock, owedToUs, weOwe };
}

describe('the cash cycle', () => {
  for (const x of [BASE, { ...BASE, stockDays: 20, debtorDays: 5, creditorDays: 40 }, { ...BASE, stockDays: 0, debtorDays: 45, creditorDays: 15 }, { sales: 100000000, cogs: 82000000, stockDays: 90, debtorDays: 75, creditorDays: 0 }]) {
    it(`${x.stockDays} + ${x.debtorDays} − ${x.creditorDays} days agrees with the books counted day by day`, () => {
      const c = cycleOf(x)!, y = lived(x);
      expect(c.stock).toBeCloseTo(y.stock, -0.5); expect(c.receivables).toBeCloseTo(y.owedToUs, -0.5); expect(c.payables).toBeCloseTo(y.weOwe, -0.5);
      expect(c.net).toBe(c.stock + c.receivables - c.payables); expect(c.days).toBe(x.stockDays + x.debtorDays - x.creditorDays);
    });
  }
  it('the opening case, by hand', () => {
    // 1,40,00,000 × 45 ÷ 365 = 17,26,027.40; 2,00,00,000 × 60 ÷ 365 = 32,87,671.23; 1,40,00,000 × 30 ÷ 365 = 11,50,684.93.
    const c = cycleOf(BASE)!;
    expect([c.stock, c.receivables, c.payables, c.net, c.days, c.operating]).toEqual([1726027, 3287671, 1150685, 3863013, 75, 105]);
    expect(c.ofSales).toBeCloseTo(19.315, 3);
  });
  it('a business its suppliers fund: the cycle and the cash needed are both below nothing', () => {
    const c = cycleOf({ ...BASE, stockDays: 20, debtorDays: 2, creditorDays: 45 })!;
    expect(c.days).toBe(-23); expect(c.net).toBeLessThan(0); expect(bankView({ ...BASE, stockDays: 20, debtorDays: 2, creditorDays: 45 }, 25)!.drawing).toBe(0);
  });
  it('no sales: stock and creditors still count, and there is no share of sales; nothing at all is no case', () => {
    const c = cycleOf({ ...BASE, sales: 0 })!;
    expect(c.receivables).toBe(0); expect(c.ofSales).toBeUndefined(); expect(c.net).toBe(575342);
    expect(cycleOf({ ...BASE, sales: 0, cogs: 0 })).toBeUndefined(); expect(cycleOf({ ...BASE, cogs: NaN })).toBeUndefined();
  });
  it('days taken off debtors free that many days of sales, and no more than there are', () => {
    expect(freedBy(BASE, 10)).toEqual({ days: 10, cash: 547945 }); expect(Math.round((20000000 / 365) * 10)).toBe(547945);
    expect(freedBy({ ...BASE, debtorDays: 6 }, 10).days).toBe(6); expect(freedBy({ ...BASE, debtorDays: 0 }, 10).cash).toBe(0);
    for (const cut of [1, 7, 33, 60]) expect(freedBy(BASE, cut).cash).toBe(cycleOf(BASE)!.net - cycleOf({ ...BASE, debtorDays: 60 - cut })!.net);
  });
});

describe('how a bank may size a limit', () => {
  it('RBI\'s own example of the turnover method', () => {
    const w = WORDS.worked, b = bankView({ ...BASE, sales: w.turnover }, 25)!;
    expect([b.need, b.bank, b.own, b.within]).toEqual([w.need, w.bank, w.own, true]);
  });
  it('the margin comes off the net figure, and the two parts add up to it', () => {
    const b = bankView(BASE, 25)!;
    expect(b.drawing).toBe(2897260); expect(b.margin + b.drawing).toBe(3863013); expect(bankView(BASE, 0)!.drawing).toBe(3863013); expect(bankView(BASE, 101)).toBeUndefined();
  });
  it('the norm is for limits up to ₹5 crore: ₹25 crore of sales is the last that fits', () => {
    expect(bankView({ ...BASE, sales: 250000000 }, 25)!.within).toBe(true); expect(bankView({ ...BASE, sales: 250000100 }, 25)!.within).toBe(false);
  });
});
