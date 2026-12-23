import { describe, expect, it } from 'vitest';
import { GRATUITY_SHARE, ctcFor, dip, inHand, turningPoints, usual } from '../engine/salary';
import { taxFor } from '../engine/income-tax';
import salaryPage from '../src/calculators/salary-calculator';

describe('CTC to in-hand, worked by hand', () => {
  it('₹6 lakh', () => {
    // Basic 3,00,000 (25,000 a month). Employer PF 12% = 3,000 a month = 36,000. Gratuity 25,000 x 15/26 = 14,423.08 a year.
    // Salary before tax 6,00,000 - 36,000 - 14,423.08 = 5,49,576.92, or 45,798.08 a month.
    // Less own PF 3,000 and professional tax 200: 42,598.08. Tax nil (taxable 4,74,580, within the rebate). In hand 42,598.
    const s = inHand(usual(600000))!;
    expect(s.employerPf).toBe(36000); expect(s.gratuity).toBeCloseTo(14423.08, 2); expect(s.employeePfMonth).toBe(3000);
    expect(s.tax.tax).toBe(0); expect(s.inHandMonth).toBe(42598);
  });
  it('₹15 lakh', () => {
    // Basic 7,50,000. Employer PF 90,000. Gratuity 62,500 x 15/26 = 36,057.69. Salary before tax 13,73,942.31.
    // Taxable 12,98,942.31 -> 12,98,940. Tax 60,000 + 15% of 98,940 = 74,841; cess 2,993.64; 77,834.64 -> 77,830.
    // A month: 1,14,495.19 - 7,500 - 200 - 6,485.83 = 1,00,309.36.
    const s = inHand(usual(1500000))!;
    expect(s.tax.taxable).toBe(1298940); expect(s.tax.tax).toBe(77830); expect(s.inHandMonth).toBe(100309);
  });
});

describe('against published figures', () => {
  // fincalculator.in/salary-calculator/<n>-lpa-in-hand-salary, read 22-12-2026: basic at 50% of CTC, PF 12% of basic from
  // both sides, gratuity inside the CTC, professional tax ₹200 a month, new regime, FY 2026-27. In-hand a month and tax a year:
  // 3 LPA ₹21,199 (nil); 6 LPA ₹42,598 (nil); 10 LPA ₹71,129 (nil); 12 LPA ₹85,395 (nil); 15 LPA ₹1,00,308 (₹77,830);
  // 20 LPA ₹1,29,338 (₹1,57,440); 30 LPA ₹1,80,693 (₹3,97,130).
  // It takes gratuity as 4.81% of basic; the Act's 15/26 of a month is 4.8077%, so its in-hand figure is up to ₹2 lower.
  const SEEN: [number, number, number][] = [[300000, 21199, 0], [600000, 42598, 0], [1000000, 71129, 0], [1200000, 85395, 0], [1500000, 100308, 77830], [2000000, 129338, 157440], [3000000, 180693, 397130]];
  it('tax to the rupee, in-hand within ₹2', () => {
    for (const [ctc, monthly, tax] of SEEN) {
      const s = inHand(usual(ctc))!;
      expect(Math.abs(s.tax.tax - tax), `tax at ${ctc}`).toBeLessThanOrEqual(10);
      expect(Math.abs(s.inHandMonth - monthly), `in hand at ${ctc}`).toBeLessThanOrEqual(2);
      expect(s.inHandMonth).toBeGreaterThanOrEqual(monthly);
    }
  });
  it('the same site, old regime with ₹2.25 lakh of deductions: 12 LPA ₹78,735 a month, ₹79,920 tax', () => {
    // Its old-regime case claims 80C 1,50,000 + NPS 50,000 + 80D 25,000, and its figure also takes the year's professional
    // tax (2,400) off taxable income; here that is the reader's to add to the deductions box, so the case types 2,27,400.
    const s = inHand(usual(1200000, 'old', 227400))!;
    expect(s.tax.tax).toBe(79920);
    expect(Math.abs(s.inHandMonth - 78735)).toBeLessThanOrEqual(2);
  });
});

describe('every rupee of the CTC is accounted for', () => {
  it('in hand + own PF + professional tax + income tax + employer PF + gratuity + variable pay = CTC', () => {
    for (let ctc = 240000; ctc <= 20000000; ctc += 137000) {
      for (const pf of [0, 1, 2] as const) for (const variable of [0, Math.round(ctc * 0.1)]) for (const regime of ['new', 'old'] as const) {
        const s = inHand({ ...usual(ctc, regime, 150000), pf, variable })!;
        const sum = s.inHandYear + s.employeePf + s.profTax + s.taxOnFixed + s.employerPf + s.gratuity + s.variable;
        expect(Math.abs(sum - ctc)).toBeLessThanOrEqual(1);
        // The tax is the tax module's own figure on the salary before tax.
        expect(s.tax.tax).toBe(taxFor(regime, { salary: s.gross, other: 0, age: 0, deductions: regime === 'old' ? 150000 : 0 }).tax);
        expect(s.variableInHand).toBeLessThanOrEqual(variable);
      }
    }
  });
  it('gratuity is 15 days of a 26-day month for each year', () => { expect(GRATUITY_SHARE).toBeCloseTo(15 / 26 / 12, 12); expect(GRATUITY_SHARE * 100).toBeCloseTo(4.8077, 4); });
  it('PF on the wage ceiling is ₹3,000 a month from each side', () => {
    // The ceiling is ₹25,000 a month from 17 September 2026 (it was ₹15,000): 12% of 25,000 = 3,000; 36,000 a year.
    const s = inHand({ ...usual(1200000), pf: 1 })!;
    expect(s.employeePfMonth).toBe(3000); expect(s.employerPf).toBe(36000);
    expect(s.inHandMonth).toBeGreaterThan(inHand(usual(1200000))!.inHandMonth);
  });
});

describe('how it moves', () => {
  const at = (ctc: number, regime: 'new' | 'old' = 'new') => inHand(usual(ctc, regime))!.inHandMonth;
  it('in-hand pay rises with the CTC up to the line where the rebate ends', () => {
    const [line] = turningPoints();
    // By hand: taxable income is 12,00,000 when salary before tax is 12,75,000; that is 91.5962% of the CTC
    // (100% less 6% employer PF less 2.4038% gratuity, each on a basic of half the CTC), so the CTC is about 13,91,986.
    expect(Math.abs(line! - 1275000 / (1 - 0.06 - 15 / 26 / 12 / 2))).toBeLessThan(15);
    expect(inHand(usual(line!))!.tax.tax).toBe(0);
    let last = 0;
    for (let ctc = 200000; ctc <= line!; ctc += 5000) { const m = at(ctc); expect(m).toBeGreaterThanOrEqual(last); last = m; }
  });
  it('just past that line a raise lowers in-hand pay: the law takes ₹104 of tax for each extra ₹100 until the relief runs out', () => {
    const d = dip()!;
    expect(at(d.from + 50000)).toBeLessThan(at(d.from));
    // Tax on ₹50,000 more CTC: 91.5962% of it is salary, and the relief holds the tax to that excess plus 4% cess: 47,630.
    const more = inHand(usual(d.from + 50000))!.tax.tax;
    expect(Math.abs(more - 50000 * (1 - 0.06 - 15 / 26 / 12 / 2) * 1.04)).toBeLessThan(30);
    expect(at(d.to)).toBeGreaterThanOrEqual(d.inHandAtFrom);
    expect(at(d.to - 1000)).toBeLessThan(d.inHandAtFrom);
    expect(d.lowest).toBeLessThan(d.inHandAtFrom);
  });
  it('between turning points, once past the dip, it rises again', () => {
    const d = dip()!, [, next] = turningPoints();
    let last = at(d.to);
    for (let ctc = d.to; ctc <= next!; ctc += 10000) { const m = at(ctc); expect(m).toBeGreaterThanOrEqual(last - 1); last = m; }
  });
  it('the CTC found for a wanted in-hand figure gives it, and no lower CTC on a ₹500 grid does', () => {
    const d = dip()!;
    for (const regime of ['new', 'old'] as const) for (const want of [30000, 50000, 75000, d.inHandAtFrom - 300, d.inHandAtFrom, d.inHandAtFrom + 300, 100000, 150000, 200000, 350000]) {
      const ctc = ctcFor(want, usual(1, regime))!;
      expect(at(ctc, regime), `${regime} ${want}`).toBeGreaterThanOrEqual(want);
      for (let c = 500; c < ctc - 20; c += 500) if (at0(c, regime) >= want) throw new Error(`${regime}: ${c} already pays ${want}, yet ${ctc} was returned`);
    }
  });
  it('figures that leave no salary give no answer', () => {
    expect(inHand(usual(0))).toBeUndefined();
    expect(inHand({ ...usual(600000), variable: 600000 })).toBeUndefined();
  });
});
const at0 = (ctc: number, regime: 'new' | 'old') => inHand(usual(ctc, regime))?.inHandMonth ?? 0;

describe('the sum that ends in the in-hand figure starts at the CTC', () => {
  // The home page shows this block alone under a case that names the CTC, so every rupee of the CTC must be in it.
  // ₹20 lakh, by hand: basic 10,00,000. Employer PF 12% = 1,20,000. Gratuity 10,00,000 x 15/26/12 = 48,076.92 -> 48,077.
  // Set aside 1,68,077; salary before tax 20,00,000 - 1,68,077 = 18,31,923.
  const rupees = (s: string) => Number(s.replace(/[₹,]/g, ''));
  const blocks = (ctc: number, more: Record<string, number> = {}) => {
    const r = salaryPage.compute({ ...Object.fromEntries(salaryPage.fields.map((f) => [f.id, f.value])), ctc, ...more });
    return { first: r.working[0]!.lines, last: r.working.find((b) => b.lines.some((l) => l.op === '=' && l.label === r.headline.label))!.lines };
  };
  it('₹20 lakh: CTC 20,00,000 less 1,68,077 set aside is 18,31,923', () => {
    const { last } = blocks(2000000);
    expect(last.slice(0, 3).map((l) => [l.op, l.label, l.value])).toEqual([[undefined, 'CTC for the year', '₹20,00,000'], ['−', 'Set aside by employer', '₹1,68,077'], ['=', 'Salary before tax', '₹18,31,923']]);
    expect(last[1]!.note).toBe('provident fund ₹1,20,000, gratuity ₹48,077');
  });
  it('the one line set aside is the sum of the amounts printed in the first block, at any CTC and any way the pay is built', () => {
    const BUILT: Record<string, number>[] = [{}, { pf: 1 }, { pf: 2 }, { gratuity: 0 }, { pf: 2, gratuity: 0 }, { basic: 40 }, { variable: 100000 }];
    for (const more of BUILT) for (let ctc = 300000; ctc <= 6000000; ctc += 37313) {
      const { first, last } = blocks(ctc, more), aside = first.filter((l) => l.op === '−' && l.label !== 'Variable pay, paid when it falls due');
      expect(last[0]!.value, `${ctc} ${JSON.stringify(more)}`).toBe(first[0]!.value);
      const line = last.find((l) => l.label === 'Set aside by employer');
      expect(line ? rupees(line.value) : 0, `${ctc} ${JSON.stringify(more)}`).toBe(aside.reduce((sum, l) => sum + rupees(l.value), 0));
      if (line) expect(line.note).toBe(aside.map((l) => `${l.label === 'Gratuity set aside' ? 'gratuity' : 'provident fund'} ${l.value}`).join(', '));
    }
  });
});
