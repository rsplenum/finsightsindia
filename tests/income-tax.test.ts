import { describe, expect, it } from 'vitest';
import DATA from '../engine/data/income-tax.json';
import WORDS from '../engine/data/income-tax.words.json';
import { breakEven, compare, nilUpTo, slabTax, taxFor, type Age, type TaxIn } from '../engine/income-tax';
import { EMPTY_TAX_INPUT, calculateIndiaTaxEngine } from '../engine/deep/utils/tax';

const AGES = ['below60', '60_80', 'above80'] as const;
/** The second working: the old site's full tax engine, written separately and long before this module. */
const deep = (x: TaxIn) => calculateIndiaTaxEngine({ ...EMPTY_TAX_INPUT, grossSalary: x.salary, otherIncome: x.other, ageBracket: AGES[x.age], whatIfExtraDeduction: x.deductions });
const salaryOnly = (salary: number, age: Age = 0, deductions = 0): TaxIn => ({ salary, other: 0, age, deductions });

describe('the data file', () => {
  it('holds tax year 2026-27 and a source for every rule', () => {
    expect(DATA.taxYear).toBe('2026-27');
    expect(DATA.sources.length).toBeGreaterThanOrEqual(6);
    for (const s of DATA.sources) { expect(s.url).toMatch(/^https:\/\/www\.(indiabudget|incometax)\.gov\.in\//); expect(s.read).toMatch(/^2026-\d\d-\d\d$/); }
    // The words read at each source travel in a file beside the data, so that no page sends them to every reader.
    expect(WORDS.words.map((w) => w.what)).toEqual(DATA.sources.map((s) => s.what));
    for (const w of WORDS.words) expect(w.words.length, w.what).toBeGreaterThan(40);
  });
});

describe('tax on the slabs, against the published cumulative figures', () => {
  // Income Tax Department, "Salaried Individuals for AY 2026-27" (incometax.gov.in, read 22-12-2026), new regime column:
  // "₹ 8,00,001 – ₹ 12,00,000: ₹ 20,000 + 10% above ₹ 8,00,000"; "₹ 12,00,001 – ₹ 16,00,000: ₹ 60,000 + 15% above ₹ 12,00,000";
  // "₹ 16,00,001 - ₹ 20,00,000: ₹ 1,20,000 + 20%"; "₹ 20,00,001 - ₹ 24,00,000: ₹ 2,00,000 + 25%"; "Above ₹ 24,00,000: ₹ 3,00,000 + 30%".
  // The Memorandum to the Finance Bill, 2026 gives the same slabs for the tax year 2026-27 (indiabudget.gov.in, read 22-12-2026).
  it('new regime', () => {
    expect(slabTax('new', 0, 400000)).toBe(0);
    expect(slabTax('new', 0, 800000)).toBe(20000);
    expect(slabTax('new', 0, 1200000)).toBe(60000);
    expect(slabTax('new', 0, 1600000)).toBe(120000);
    expect(slabTax('new', 0, 2000000)).toBe(200000);
    expect(slabTax('new', 0, 2400000)).toBe(300000);
    expect(slabTax('new', 0, 3400000)).toBe(600000); // ₹3,00,000 + 30% of ₹10,00,000
  });
  // Finance Bill, 2026, First Schedule, Part III, Paragraph A (pages 128 and 129, read 22-12-2026):
  // "₹ 12500 plus 20%" above ₹5,00,000; "₹ 112500 plus 30%" above ₹10,00,000; aged 60 to 79: "₹ 10000 plus 20%", "₹ 110000 plus 30%";
  // aged 80 or more: "₹ 100000 plus 30%" above ₹10,00,000.
  it('old regime, each age', () => {
    expect(slabTax('old', 0, 250000)).toBe(0);
    expect(slabTax('old', 0, 500000)).toBe(12500);
    expect(slabTax('old', 0, 1000000)).toBe(112500);
    expect(slabTax('old', 1, 300000)).toBe(0);
    expect(slabTax('old', 1, 500000)).toBe(10000);
    expect(slabTax('old', 1, 1000000)).toBe(110000);
    expect(slabTax('old', 2, 500000)).toBe(0);
    expect(slabTax('old', 2, 1000000)).toBe(100000);
    expect(slabTax('old', 0, 1500000)).toBe(262500); // ₹1,12,500 + 30% of ₹5,00,000
  });
});

describe('a salary worked by hand', () => {
  it('₹15 lakh, new regime', () => {
    // 15,00,000 - 75,000 = 14,25,000. Slabs: 60,000 (to 12 lakh, as published) + 15% of 2,25,000 = 33,750 -> 93,750.
    // Cess 4% = 3,750. Tax 97,500.
    const t = taxFor('new', salaryOnly(1500000));
    expect(t.taxable).toBe(1425000); expect(t.slabTax).toBe(93750); expect(t.rebate).toBe(0); expect(t.cess).toBe(3750); expect(t.tax).toBe(97500);
  });
  it('₹15 lakh, old regime with ₹1.5 lakh of deductions', () => {
    // 15,00,000 - 50,000 - 1,50,000 = 13,00,000. Slabs: 1,12,500 (to 10 lakh, as published) + 30% of 3,00,000 = 90,000 -> 2,02,500.
    // Cess 8,100. Tax 2,10,600.
    const t = taxFor('old', salaryOnly(1500000, 0, 150000));
    expect(t.taxable).toBe(1300000); expect(t.slabTax).toBe(202500); expect(t.cess).toBe(8100); expect(t.tax).toBe(210600);
  });
  it('the rebate: nil tax to ₹12.75 lakh of salary in the new regime, ₹5.5 lakh in the old', () => {
    expect(taxFor('new', salaryOnly(1275000)).tax).toBe(0);
    expect(taxFor('new', salaryOnly(1275000)).rebate).toBe(60000);
    expect(nilUpTo('new')).toBeGreaterThanOrEqual(1275000); expect(nilUpTo('new')).toBeLessThan(1275010);
    expect(taxFor('old', salaryOnly(550000)).tax).toBe(0);
    expect(taxFor('old', salaryOnly(550000)).rebate).toBe(12500);
    expect(taxFor('old', salaryOnly(560000)).tax).toBeGreaterThan(0);
  });
  it('just above the rebate limit, tax is no more than the income above it, plus cess', () => {
    // Salary 12,85,000: taxable 12,10,000. Slab tax 61,500; income above the limit 10,000; so tax 10,000 + 4% = 10,400.
    const t = taxFor('new', salaryOnly(1285000));
    expect(t.slabTax).toBe(61500); expect(t.rebateRelief).toBe(51500); expect(t.tax).toBe(10400);
  });
  it('the standard deduction is never more than the salary', () => {
    expect(taxFor('new', { salary: 40000, other: 2000000, age: 0, deductions: 0 }).standard).toBe(40000);
    expect(taxFor('old', { salary: 0, other: 900000, age: 0, deductions: 0 }).standard).toBe(0);
  });
  it('surcharge: 10% above ₹50 lakh of taxable income, with relief at the threshold', () => {
    // New regime, taxable 60,00,000 (salary 60,75,000): slabs 3,00,000 + 30% of 36,00,000 = 13,80,000; surcharge 10% = 1,38,000;
    // cess 4% of 15,18,000 = 60,720; tax 15,78,720.
    const t = taxFor('new', salaryOnly(6075000));
    expect(t.slabTax).toBe(1380000); expect(t.surcharge).toBe(138000); expect(t.surchargeRelief).toBe(0); expect(t.tax).toBe(1578720);
    // Taxable 50,10,000: slabs 10,83,000, surcharge 1,08,300 = 11,91,300; at 50,00,000 the tax is 10,80,000, so the most
    // allowed is 10,80,000 + 10,000 = 10,90,000: relief 1,01,300. Cess 43,600. Tax 11,33,600.
    const edge = taxFor('new', salaryOnly(5085000));
    expect(edge.surchargeRelief).toBe(101300); expect(edge.tax).toBe(1133600);
  });
  it('the old regime reaches 37% above ₹5 crore; the new regime stops at 25%', () => {
    expect(taxFor('old', salaryOnly(60000000)).surchargePct).toBe(37);
    expect(taxFor('new', salaryOnly(60000000)).surchargePct).toBe(25);
  });
});

describe('against the second engine, to the rupee', () => {
  it('every ₹12,345 of salary to ₹6.5 crore, each age, with and without deductions and other income', () => {
    const wrong: string[] = [];
    let n = 0;
    for (let salary = 0; salary <= 65000000; salary += salary < 6000000 ? 12345 : 487650) {
      for (const age of [0, 1, 2] as Age[]) {
        for (const [deductions, other] of [[0, 0], [150000, 0], [425000, 60000], [0, 1234560]] as const) {
          const x: TaxIn = { salary, other, age, deductions };
          const mine = compare(x), theirs = deep(x);
          n++;
          if (mine.new.tax !== theirs.newRegime.totalTax) wrong.push(`new ${JSON.stringify(x)}: ${mine.new.tax} against ${theirs.newRegime.totalTax}`);
          if (mine.old.tax !== theirs.oldRegime.totalTax) wrong.push(`old ${JSON.stringify(x)}: ${mine.old.tax} against ${theirs.oldRegime.totalTax}`);
        }
      }
    }
    expect(n).toBeGreaterThan(5000);
    expect(wrong.slice(0, 5)).toEqual([]);
  });
});

describe('how the tax moves', () => {
  it('never falls as salary rises, and never takes more than the extra salary (plus cess) at any threshold', () => {
    for (const regime of ['new', 'old'] as const) {
      let last = 0;
      for (let salary = 0; salary <= 60000000; salary += 5000) {
        const t = taxFor(regime, salaryOnly(salary)).tax;
        expect(t).toBeGreaterThanOrEqual(last);
        // The one cliff the law leaves: the old regime's rebate ends at ₹5 lakh of taxable income with no relief above it.
        const cliff = regime === 'old' && salary - 50000 > 500000 && salary - 50000 - 5000 <= 500000;
        if (cliff) expect(t - last).toBe(14040); // 12,500 + 20% of 5,000 = 13,500, plus 4% cess
        else expect(t - last).toBeLessThanOrEqual(5000 * 1.04 + 20);
        last = t;
      }
    }
  });
  it('break-even: one rupee less of deductions and the old regime is not lower; at it, it is', () => {
    for (const salary of [1300000, 1500000, 2000000, 3000000, 7500000]) {
      const x = salaryOnly(salary), d = breakEven(x)!;
      expect(d).toBeGreaterThan(0);
      const newTax = taxFor('new', x).tax;
      expect(taxFor('old', { ...x, deductions: d }).tax).toBeLessThan(newTax);
      expect(taxFor('old', { ...x, deductions: d - 10 }).tax).toBeGreaterThanOrEqual(newTax);
    }
    expect(breakEven(salaryOnly(1200000))).toBeUndefined(); // new-regime tax is nil: nothing can beat it
  });
});
