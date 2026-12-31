/**
 * Government schemes and retirement money, each checked two ways:
 *  1. against a second working written differently (a closed formula or a plain loop against the one deposit plan);
 *  2. against a public worked figure from outside this repo, with its source and the day it was read.
 *
 * Official figures (read 22-12-2026, by curl; India Post's table again on 01-01-2027):
 *  - India Post, https://www.indiapost.gov.in/banking-services/savings, table "Post Office Small Savings Schemes (w.e.f
 *    01.07.2026 to 30.09.2026)", carried into October to December 2026 by SB Order 12/2026, and into January to
 *    March 2027 by the Finance Ministry's Office Memorandum F. No. 1/4/2019-NS of 31-12-2026 ("shall remain unchanged"):
 *      "1 Year Time Deposit ... 6.9%(Annual Interest ₹708 for ₹10,000/-)", "2 Year ... 7.0%(Annual Interest ₹719 ...)",
 *      "3 Year ... 7.1%(Annual Interest ₹729 ...)", "5 Year ... 7.5%(Annual Interest ₹771 ...)",
 *      "Senior Citizen Savings Scheme ... 8.2%(Quarterly Interest ₹205 for ₹10,000/-)",
 *      "Monthly Income Account ... 7.4%(Monthly Interest ₹62 for ₹10,000/-)",
 *      "National Savings Certificate (VIII Issue) ... 7.7%(Maturity Value ₹14,490 for ₹10,000/-)",
 *      "Kisan Vikas Patra ... 7.5%(will mature in 115 months)".
 *  - National Savings Certificates (VIII Issue) Scheme, 2019, paragraph 5(2) (India Post's copy): "The maturity value of an
 *    account opened with one thousand rupees shall be One thousand four hundred sixty two rupees and fifty four paisa";
 *    the rate in that Scheme was 7.9 per cent.
 *  - Press Information Bureau, PRID 2314111, 23-09-2026: "the maximum contribution towards EPS shall be calculated at 8.33% of ₹25,000".
 *  - Code on Social Security, 2020, section 53, Explanation 3: "dividing the monthly rate of wages last drawn by him by
 *    twenty-six and multiplying the quotient by fifteen".
 * A commercial calculator, as a second check on convention only, never a source: fincalculator.in, its default cases read 22-12-2026.
 */
import { describe, expect, it } from 'vitest';
import { grow } from '../engine/everyday';
import type { Field, Spec, Values } from '../src/kit/types';
import { bySlug } from '../src/kit/registry';
import { depositPlan, monthlyDeposits, monthsToDouble, yearlyDeposits, type Plan } from '../engine/schemes';
import { SAVINGS } from '../engine/schemes/quarter';
import { PPF, ppf } from '../engine/schemes/ppf';
import { SSA, sukanya } from '../engine/schemes/sukanya';
import { NSC, nsc } from '../engine/schemes/nsc';
import { KVP, kisanVikasPatra } from '../engine/schemes/kvp';
import { SCSS, scss } from '../engine/schemes/scss';
import { MIS, monthlyIncome } from '../engine/schemes/monthly-income';
import { TD, timeDeposit, timeDepositRate } from '../engine/schemes/time-deposit';
import { EPF_DATA, epf, epfMonth } from '../engine/schemes/epf';
import { NPS_DATA, npsExit, npsGrowth } from '../engine/schemes/nps';
import { GRATUITY_DATA, gratuity } from '../engine/schemes/gratuity';

/** Each scheme's own data file, under the name it had as a row of the one file. */
const S = { ppf: PPF, ssa: SSA, nsc: NSC, kvp: KVP, scss: SCSS, mis: MIS, td: TD };
/** Every year row must carry on from the one before: last value + paid in + interest − paid out = this value. */
function rowsAddUp(p: Plan, slack = 2) {
  let prev = p.opening, paid = p.opening;
  for (const r of p.years) {
    expect(Math.abs(prev + r.paidIn + r.growth - r.paidOut - r.value)).toBeLessThanOrEqual(slack);
    paid += r.paidIn; prev = r.value;
    expect(Math.abs(r.totalPaidIn - paid)).toBeLessThanOrEqual(1);
  }
  expect(p.years.at(-1)!.value).toBe(p.maturity);
}

describe('the data file', () => {
  it('every rate and rule a page uses carries its source, the words quoted and the day read', () => {
    expect(SAVINGS.quarter.sources.every((s) => /^https:\/\/(www\.indiapost|dea)\.gov\.in\//.test(s.url) && s.quoted && s.readOn)).toBe(true);
    for (const key of ['ppf', 'ssa', 'nsc', 'kvp', 'scss', 'mis'] as const) {
      const s = S[key];
      expect(s.rateQuoted).toContain(String(s.ratePct));
      expect(s.rules.length).toBeGreaterThan(0);
      expect(s.rules.every((r) => r.quoted && r.where)).toBe(true);
      expect(s.rulesUrl.startsWith('https://www.indiapost.gov.in/')).toBe(true);
    }
    for (const t of S.td.terms) expect(t.rateQuoted).toContain(t.ratePct.toFixed(1));
    for (const v of [EPF_DATA.employeePct, EPF_DATA.employerPct, EPF_DATA.wageCeilingMonth, EPF_DATA.epsPctOfEmployer, EPF_DATA.interestPct,
      GRATUITY_DATA.daysPerYear, GRATUITY_DATA.daysInMonth, GRATUITY_DATA.ceiling, GRATUITY_DATA.minYears, NPS_DATA.sectors.other, NPS_DATA.sectors.government]) {
      expect(v.sure).toBe('read from the primary source');
      expect(v.quoted.length).toBeGreaterThan(20);
    }
  });
});

describe('the quarter the rates are for', () => {
  it('is January to March 2027, on the memorandum of 31 December 2026', () => {
    expect([SAVINGS.quarter.label, SAVINGS.quarter.from, SAVINGS.quarter.to, SAVINGS.readOn]).toEqual(['January to March 2027', '2027-01-01', '2027-03-31', '2027-01-01']);
    expect(SAVINGS.quarter.sources[0]!.url).toBe('https://dea.gov.in/files/budget_division_documents/Revision_of_interest_rates_for_Small_Savings_Schemes_for_Q4_2026-27.pdf');
    expect(SAVINGS.quarter.sources[0]!.quoted).toContain('shall remain unchanged');
  });
  it('holds the rates of the owner’s list of 01-01-2027, which are those of India Post’s table', () => {
    expect({ savings: SAVINGS.schemes.savings.ratePct, rd: SAVINGS.schemes.rd.ratePct, td: TD.terms.map((t) => [t.years, t.ratePct]), scss: SCSS.ratePct, mis: MIS.ratePct, nsc: NSC.ratePct, ppf: PPF.ratePct, kvp: [KVP.ratePct, KVP.termMonths], ssa: SSA.ratePct })
      .toEqual({ savings: 4, rd: 6.7, td: [[1, 6.9], [2, 7], [3, 7.1], [5, 7.5]], scss: 8.2, mis: 7.4, nsc: 7.7, ppf: 7.1, kvp: [7.5, 115], ssa: 8.2 });
  });
  it('every page that opens at a notified rate cites the memorandum and says the day it was read', () => {
    const pages = ['ppf', 'sukanya-samriddhi', 'nsc', 'kisan-vikas-patra', 'scss', 'post-office-fd', 'post-office-monthly-income-scheme', 'rd'].map((s) => bySlug(`${s}-calculator`)!);
    for (const s of pages) { expect(s.checked, s.slug).toBe(SAVINGS.readOn); expect(s.sources![0], s.slug).toMatchObject({ href: SAVINGS.quarter.sources[0]!.url, date: SAVINGS.readOn }); }
    expect(bySlug('rd-calculator')!.fields.find((f) => f.id === 'rate')!.value).toBe(6.7);
  });
});

describe('the deposit plan', () => {
  it('interest added once a year on one deposit is P × (1 + r)^n', () => {
    const bad: string[] = [];
    for (const p of [1000, 25000, 730000]) for (const pct of [0, 4, 7.7, 11.25]) for (const years of [1, 5, 12]) {
      const want = Math.round(p * Math.pow(1 + pct / 100, years));
      const got = depositPlan({ deposits: [p], months: years * 12, annualPct: pct, addedPerYear: 1, round: 'end' }).maturity;
      if (Math.abs(got - want) > 1) bad.push(`${p}/${pct}/${years}: ${got} vs ${want}`);
    }
    expect(bad).toEqual([]);
  });
  it('interest added every quarter or month is P × (1 + r/k)^(k × years)', () => {
    for (const k of [2, 4, 12] as const) {
      const got = depositPlan({ deposits: [200000], months: 36, annualPct: 6.8, addedPerYear: k, round: 'end' }).maturity;
      expect(Math.abs(got - Math.round(200000 * Math.pow(1 + 0.068 / k, k * 3)))).toBeLessThanOrEqual(1);
    }
  });
  it('a yearly deposit at the year start is the annuity-due formula; at the year end, the ordinary annuity', () => {
    const d = 60000, r = 0.071, n = 15;
    const due = d * ((Math.pow(1 + r, n) - 1) / r) * (1 + r), ordinary = d * ((Math.pow(1 + r, n) - 1) / r);
    expect(Math.abs(ppf(d, 7.1, n, 'aprilBy5').maturity - Math.round(due))).toBeLessThanOrEqual(1);
    expect(Math.abs(ppf(d, 7.1, n, 'marchEnd').maturity - Math.round(ordinary))).toBeLessThanOrEqual(1);
  });
  it('monthly deposits earn simple interest inside the year: a plain loop gives the same balance', () => {
    // Second working: carry the balance year by year. Twelve equal parts, in by the 5th, earn 12, 11, ... 1 months: 78 part-months.
    const d = 120000, r = 0.071;
    let bal = 0;
    for (let y = 0; y < 20; y++) bal = bal + d + bal * r + (d / 12) * (r / 12) * 78;
    expect(Math.abs(ppf(d, 7.1, 20, 'monthlyBy5').maturity - Math.round(bal))).toBeLessThanOrEqual(1);
  });
  it('a deposit that counts from the next month earns one month less', () => {
    const base = { deposits: monthlyDeposits(5000, 1), months: 12, annualPct: 9, addedPerYear: 1 as const, round: 'end' as const };
    const early = depositPlan({ ...base, counts: 'sameMonth' }), late = depositPlan({ ...base, counts: 'nextMonth' });
    expect(early.interest).toBe(Math.round(5000 * 0.0075 * 78));
    expect(late.interest).toBe(Math.round(5000 * 0.0075 * 66));
  });
  it('year rows add up, for every kind of plan', () => {
    rowsAddUp(ppf(150000, 7.1, 25, 'monthlyBy5'));
    rowsAddUp(sukanya(90000, 8.2, 'marchEnd'), 3);
    rowsAddUp(nsc(123400, 7.7));
    rowsAddUp(scss(1500000, 8.2));
    rowsAddUp(monthlyIncome(450000, 7.4));
    rowsAddUp(timeDeposit(250000, 7.5, 5));
    rowsAddUp(kisanVikasPatra(50000, 7.5, 115));
    rowsAddUp(epf({ wage: 42000, years: 28, risePct: 6, opening: 350000 }), 3);
    rowsAddUp(depositPlan({ deposits: yearlyDeposits(1000, 3, 5), months: 40, annualPct: 6, addedPerYear: 4, payout: 'yearly' }));
  });
  it('a higher rate never pays less, and a zero rate pays back exactly what went in', () => {
    for (const run of [(r: number) => ppf(100000, r, 15), (r: number) => sukanya(100000, r), (r: number) => nsc(100000, r), (r: number) => timeDeposit(100000, r, 3), (r: number) => epf({ wage: 30000, years: 10, annualPct: r })]) {
      expect(run(8).interest).toBeGreaterThan(run(7).interest);
      expect(run(0).interest).toBe(0);
      expect(run(0).maturity).toBe(run(0).deposited);
    }
  });
});

describe('PPF', () => {
  it('second check on convention: fincalculator.in/ppf-calculator, read 22-12-2026 ("15 Yr : ₹ 40,68,209", year 1 interest ₹10,650, year 2 ₹22,056)', () => {
    const p = ppf(150000, 7.1, 15);
    expect(p.maturity).toBe(4068209);
    expect(p.years[0]!.growth).toBe(10650);
    expect(p.years[1]!.growth).toBe(22056);
    expect(ppf(100000, 7.1, 15).maturity).toBe(2712139);
    expect(ppf(50000, 7.1, 15).maturity).toBe(1356070);
  });
  it('the same money earns most when it is in by 5 April, less in monthly parts, least in March', () => {
    const a = ppf(150000, 7.1, 15, 'aprilBy5').maturity, m = ppf(150000, 7.1, 15, 'monthlyBy5').maturity, z = ppf(150000, 7.1, 15, 'marchEnd').maturity;
    expect(a).toBeGreaterThan(m); expect(m).toBeGreaterThan(z);
    // The March habit is the April habit one year late: its balance is the April balance with one year's growth taken off.
    expect(Math.abs(z - Math.round(a / 1.071))).toBeLessThanOrEqual(1);
  });
  it('an extension of five years is the 20-year plan', () => {
    expect(ppf(150000, 7.1, 20).years[14]!.value).toBe(ppf(150000, 7.1, 15).maturity);
  });
});

describe('Sukanya Samriddhi', () => {
  it('is 15 deposits grown to the end of the 15th year, then 6 more years with nothing added', () => {
    const d = 150000, r = 0.082;
    const at15 = d * ((Math.pow(1 + r, 15) - 1) / r) * (1 + r);
    const p = sukanya(d, 8.2);
    // Interest is rounded to the rupee each year, as paragraph 5(2) says, so allow a rupee a year against the unrounded formula.
    expect(Math.abs(p.maturity - Math.round(at15 * Math.pow(1 + r, 6)))).toBeLessThanOrEqual(21);
    expect(p.deposited).toBe(15 * d);
    expect(p.years.length).toBe(S.ssa.termYears);
    expect(p.years.slice(15).every((y) => y.paidIn === 0 && y.growth > 0)).toBe(true);
  });
});

describe('NSC', () => {
  it('official figure: ₹10,000 becomes ₹14,490 at 7.7% (India Post, read 22-12-2026)', () => {
    expect(nsc(S.nsc.worked.deposit, S.nsc.ratePct).maturity).toBe(S.nsc.worked.maturity);
    expect(S.nsc.worked.maturity).toBe(14490);
  });
  it('official figure: ₹1,000 becomes ₹1,462.54 at 7.9% (NSC VIII Issue Scheme, 2019, paragraph 5(2))', () => {
    expect(nsc(100000, 7.9).maturity).toBe(146254);
  });
  it('second check on convention: fincalculator.in/nsc-calculator, read 22-12-2026 (₹1,00,000 → ₹1,44,903; interest by year 7,700 / 8,293 / 8,931 / 9,619 / 10,360)', () => {
    const p = nsc(100000, 7.7);
    expect(p.maturity).toBe(144903);
    // Their five yearly figures are each rounded alone, and here happen to add to the interest. Ours are a ledger: each year
    // is what the certificate's value, to the rupee, rose by, so the five always add to the interest and each is within a
    // rupee of theirs (a year's 9,619.18 can print as 9,620 when the value before it was rounded down).
    const theirs = [7700, 8293, 8931, 9619, 10360], ours = p.years.map((y) => y.growth);
    ours.forEach((g, k) => expect(Math.abs(g - theirs[k]!)).toBeLessThanOrEqual(1));
    expect(ours.reduce((a, b) => a + b, 0)).toBe(theirs.reduce((a, b) => a + b, 0));
    expect(100000 + ours.reduce((a, b) => a + b, 0)).toBe(p.maturity);
  });
});

describe('Kisan Vikas Patra', () => {
  it('doubles the deposit in the notified months (India Post: "7.5%(will mature in 115 months)")', () => {
    expect(S.kvp.termMonths).toBe(115);
    const p = kisanVikasPatra(50000, S.kvp.ratePct, S.kvp.termMonths);
    expect(p.maturity).toBe(100000);
    expect(p.interest).toBe(50000);
    expect(p.years.length).toBe(10);
    for (let k = 1; k < p.years.length; k++) expect(p.years[k]!.value).toBeGreaterThan(p.years[k - 1]!.value);
  });
  it('the rate and the notified months agree: 7.5% added yearly for 115 months is within a few rupees in ten thousand of double', () => {
    expect(Math.abs(Math.pow(1.075, 115 / 12) - 2)).toBeLessThan(0.001);
    expect(monthsToDouble(7.5)).toBe(115);
  });
  it('for another rate the worked months are within a month of what was notified (2019 Scheme: 7.6 per cent., "nine years and five months")', () => {
    expect(Math.abs(monthsToDouble(7.6) - 113)).toBeLessThanOrEqual(1);
    expect(monthsToDouble(6)).toBeGreaterThan(monthsToDouble(8));
  });
});

describe('payout schemes', () => {
  it('official figure: SCSS pays ₹205 a quarter on ₹10,000 at 8.2% (India Post)', () => {
    const p = scss(S.scss.worked.deposit, S.scss.ratePct);
    expect(p.eachPayout).toBe(205);
    expect(S.scss.worked.eachPayout).toBe(205);
    expect(p.maturity).toBe(10000);
    expect(p.paidOut).toBe(205 * 20);
  });
  it('SCSS is simple interest: deposit × rate ÷ 4 each quarter, whatever the amount', () => {
    for (const d of [1000, 475000, 3000000]) expect(scss(d, 8.2).eachPayout).toBe(Math.round((d * 82) / 4000)); // 475000 × 8.2% ÷ 4 is ₹9,737.50 exactly: fifty paise counts as a rupee
    expect(scss(3000000, 8.2, 8).paidOut).toBe(32 * 61500);
  });
  it('official figure: the Monthly Income Scheme pays ₹62 a month on ₹10,000 at 7.4% (India Post)', () => {
    const p = monthlyIncome(S.mis.worked.deposit, S.mis.ratePct);
    expect(p.eachPayout).toBe(62);
    expect(S.mis.worked.eachPayout).toBe(62);
    expect(p.maturity).toBe(10000);
    expect(monthlyIncome(900000, 7.4).eachPayout).toBe(Math.round((900000 * 74) / 12000));
    expect(monthlyIncome(900000, 7.4).paidOut).toBe(60 * 5550);
  });
  it('official figures: a time deposit of ₹10,000 pays ₹708, ₹719, ₹729 and ₹771 a year (India Post)', () => {
    expect(S.td.terms.map((t) => t.worked.eachPayout)).toEqual([708, 719, 729, 771]);
    for (const t of S.td.terms) {
      const p = timeDeposit(t.worked.deposit, t.ratePct, t.years);
      expect(p.eachPayout).toBe(t.worked.eachPayout);
      expect(p.paidOut).toBe(t.years * t.worked.eachPayout);
      expect(p.maturity).toBe(10000);
      expect(timeDepositRate(t.years)).toBe(t.ratePct);
    }
    expect(timeDepositRate(4)).toBeUndefined();
  });
  it('a time deposit pays deposit × ((1 + r/4)^4 − 1) each year and never compounds past the year', () => {
    for (const d of [1000, 86500, 2500000]) for (const pct of [5.5, 6.9, 7.5]) {
      const p = timeDeposit(d, pct, 5);
      expect(p.eachPayout).toBe(Math.round(d * (Math.pow(1 + pct / 400, 4) - 1)));
      expect(new Set(p.years.map((y) => y.paidOut)).size).toBe(1);
    }
  });
});

describe('EPF', () => {
  it('official rule: the pension share is 8.33% of wages up to ₹25,000, out of the employer\'s 12% (PIB, 23-09-2026)', () => {
    expect(EPF_DATA.wageCeilingMonth.value).toBe(25000);
    expect(epfMonth(50000)).toEqual({ wage: 50000, employee: 6000, employer: 6000 - 2083, pension: 2083 });
    expect(epfMonth(20000)).toEqual({ wage: 20000, employee: 2400, employer: 2400 - 1666, pension: 1666 });
    // Worked on wages up to the ceiling only: ₹3,000 from each side, as 12% of ₹25,000.
    expect(epfMonth(50000, 12, true)).toEqual({ wage: 25000, employee: 3000, employer: 3000 - 2083, pension: 2083 });
    expect(epfMonth(50000, 12, false, false)).toEqual({ wage: 50000, employee: 6000, employer: 6000, pension: 0 });
    expect(epfMonth(50000, 20).employee).toBe(10000);
  });
  it('second working: a plain loop, year by year, with each month\'s contribution earning from the next month', () => {
    // A year's interest: the opening balance for 12 months, and 12 contributions that earn 11, 10, ... 0 months (66 part-months).
    let bal = 200000, wage = 36000;
    for (let y = 0; y < 22; y++, wage *= 1.07) {
      const m = epfMonth(wage), c = m.employee + m.employer;
      bal = bal + 12 * c + bal * 0.0825 + c * (0.0825 / 12) * 66;
    }
    expect(Math.abs(epf({ wage: 36000, years: 22, risePct: 7, opening: 200000, annualPct: 8.25 }).maturity - Math.round(bal))).toBeLessThanOrEqual(1);
  });
  it('second check on convention: fincalculator.in/epf-calculator, read 22-12-2026 (basic ₹50,000, balance ₹1,00,000, 8.25%: "PF interest for one full year ₹12,750", "balance after the year: ₹2,31,760")', () => {
    const p = epf({ wage: 50000, years: 1, opening: 100000, annualPct: 8.25 });
    expect(p.years[0]!.growth).toBe(12750);
    // They keep the pension share at ₹2,082.50; this engine rounds it to ₹2,083, so the employer's EPF share is ₹6 a year lower.
    expect(p.employee).toBe(72000);
    expect(47010 - p.employer).toBe(6);
    expect(231760 - p.maturity).toBe(6);
  });
  it('the three parts of the balance add up, and the pension share is outside it', () => {
    const p = epf({ wage: 28000, years: 30, risePct: 5, opening: 50000 });
    expect(p.deposited).toBe(p.employee + p.employer);
    expect(Math.abs(p.maturity - (p.opening + p.deposited + p.interest))).toBeLessThanOrEqual(1);
    expect(p.pension).toBeGreaterThan(0);
    expect(epf({ wage: 28000, years: 30, risePct: 5, opening: 50000, pension: false }).maturity).toBeGreaterThan(p.maturity);
  });
});

describe('NPS', () => {
  it('grows exactly as the shared SIP sum does', () => {
    expect(npsGrowth(5000, 10, 30, 5)).toEqual(grow({ monthly: 5000, annualPct: 10, years: 30, stepUpPct: 5 }));
  });
  it('official rule: above ₹12 lakh at least 20% buys a pension (40% for a government employee); up to ₹8 lakh all may be taken (PFRDA exit regulations, as amended to 20-07-2026)', () => {
    const big = npsExit(5000000, 20, 6);
    expect(big).toMatchObject({ mustPct: 20, usedPct: 20, annuity: 1000000, lumpSum: 4000000, pensionMonth: 5000, wholeAllowed: false });
    expect(npsExit(5000000, 20, 6, 'government')).toMatchObject({ mustPct: 40, usedPct: 40, annuity: 2000000, lumpSum: 3000000, pensionMonth: 10000 });
    expect(npsExit(5000000, 75, 6).annuity).toBe(3750000);
    expect(npsExit(800000, 0, 6)).toMatchObject({ mustPct: 0, annuity: 0, lumpSum: 800000, pensionMonth: 0, wholeAllowed: true });
    expect(npsExit(800001, 0, 6).mustPct).toBe(20);
  });
  it('the two parts always make the whole', () => {
    for (const c of [1, 799999, 1234567, 98765432]) for (const pct of [0, 20, 33.3, 100]) {
      const e = npsExit(c, pct, 6.5);
      expect(e.annuity + e.lumpSum).toBe(c);
      expect(e.annuity).toBeGreaterThanOrEqual(0); expect(e.lumpSum).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('gratuity', () => {
  it('official formula: wages ÷ 26 × 15 for each year (Code on Social Security, 2020, section 53)', () => {
    const g = gratuity({ wage: 26000, years: 10 });
    expect(g.oneYear).toBe(15000);
    expect(g.payable).toBe(150000);
    expect(g.eligible).toBe(true);
  });
  it('second check on convention: fincalculator.in/gratuity-calculator, read 22-12-2026 (wages ₹50,000, 10 years: "₹2.88 L")', () => {
    const g = gratuity({ wage: 50000, years: 10 });
    expect(g.payable).toBe(Math.round((50000 / 26) * 15 * 10));
    expect(Math.round(g.payable / 1000)).toBe(288);
  });
  it('a part year over six months is a full year; six months or less is dropped', () => {
    expect(gratuity({ wage: 26000, years: 10, months: 6 }).countedYears).toBe(10);
    expect(gratuity({ wage: 26000, years: 10, months: 7 }).countedYears).toBe(11);
    expect(gratuity({ wage: 26000, years: 10, months: 11 }).payable).toBe(165000);
  });
  it('needs five years, or one year on fixed-term employment, where the sum is pro rata', () => {
    expect(gratuity({ wage: 26000, years: 4, months: 11 }).eligible).toBe(false);
    expect(gratuity({ wage: 26000, years: 5 }).eligible).toBe(true);
    const f = gratuity({ wage: 26000, years: 1, months: 6, fixedTerm: true });
    expect(f).toMatchObject({ eligible: true, countedYears: 1.5, payable: 22500, needYears: 1 });
    expect(gratuity({ wage: 26000, years: 0, months: 11, fixedTerm: true }).eligible).toBe(false);
  });
  it('stops at the notified ceiling (Ministry of Labour FAQ, as on 25-10-2026: "currently ₹ 20 lakhs")', () => {
    expect(GRATUITY_DATA.ceiling.value).toBe(2000000);
    const g = gratuity({ wage: 200000, years: 30 });
    expect(g.worked).toBe(Math.round((200000 * 15 * 30) / 26));
    expect(g).toMatchObject({ payable: 2000000, capped: true });
    expect(gratuity({ wage: 100000, years: 30 }).capped).toBe(false);
  });
  it('wages are at least half of whole pay: allowances above half are added back', () => {
    expect(gratuity({ wage: 20000, years: 10, totalPay: 60000 })).toMatchObject({ wages: 30000, raised: true });
    expect(gratuity({ wage: 40000, years: 10, totalPay: 60000 })).toMatchObject({ wages: 40000, raised: false });
    expect(gratuity({ wage: 40000, years: 10 }).wages).toBe(40000);
  });
});

describe('the ten pages: a clean answer for every figure a reader can set', () => {
  const pages = import.meta.glob<{ default: Spec }>('../src/calculators/{epf,ppf,nsc,sukanya-samriddhi,scss,post-office-monthly-income-scheme,kisan-vikas-patra,post-office-fd,nps,gratuity}-calculator.ts', { eager: true });
  const specs = Object.values(pages).map((m) => m.default);
  const faults = /NaN|undefined|Infinity|₹-|−₹|null/;
  /** Every value worth trying in one box: its ends, its default, its chips or options, and a point between. */
  const tries = (f: Field) => [...new Set([f.min, f.max, f.value, ...(f.chips ?? []), ...(f.options ?? []).map((o) => o.value), f.kind === 'choice' ? f.value : f.min + Math.round((f.max - f.min) / 3 / f.step) * f.step])];
  const ends = (f: Field) => (f.kind === 'choice' ? f.options!.map((o) => o.value) : [f.min, f.max]);
  const clean = (spec: Spec, v: Values) => {
    const r = spec.compute(v), text = JSON.stringify(r), at = `${spec.slug} ${JSON.stringify(v)}`;
    expect(faults.test(text), `${at}: ${text.match(faults)?.[0]}`).toBe(false);
    if (r.problem) { expect(r.problem.length, at).toBeGreaterThan(20); return r; }
    expect(r.headline.value, at).toMatch(/\d/);
    expect(r.figures.length, at).toBeGreaterThanOrEqual(2);
    expect(r.working.at(-1)!.lines.length, at).toBeGreaterThan(1);
    for (const p of r.split ?? []) expect(p.value, at).toBeGreaterThanOrEqual(0);
    for (const y of r.years?.rows ?? []) for (const p of y.parts) expect(p, at).toBeGreaterThanOrEqual(0);
    return r;
  };

  it('all ten are found', () => expect(specs.map((s) => s.slug)).toHaveLength(10));

  it('each box moved through its range alone, then every pair of boxes at their ends', () => {
    for (const spec of specs) {
      const base = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
      for (const f of spec.fields) for (const x of tries(f)) clean(spec, { ...base, [f.id]: x });
      for (const a of spec.fields) for (const b of spec.fields) if (a.id < b.id)
        for (const x of ends(a)) for (const y of ends(b)) clean(spec, { ...base, [a.id]: x, [b.id]: y });
      clean(spec, Object.fromEntries(spec.fields.map((f) => [f.id, ends(f)[0]!])));
      clean(spec, Object.fromEntries(spec.fields.map((f) => [f.id, ends(f).at(-1)!])));
    }
  });

  it('the default case answers, a working block ends in the headline, and the words fit', () => {
    const bare = (x: string) => x.replace(/[₹,]/g, '');
    for (const spec of specs) {
      const v = Object.fromEntries(spec.fields.map((f) => [f.id, f.value])), r = clean(spec, v);
      expect(r.problem, spec.slug).toBeUndefined();
      const last = r.working.map((b) => b.lines.at(-1)!.value);
      const head = r.headline.value;
      expect(/lakh|crore/.test(head) || last.some((e) => bare(e) === bare(head)), `${spec.slug}: ${head} against ${last}`).toBe(true);
      expect(spec.title(r).length, spec.slug).toBeLessThanOrEqual(61);
      expect(spec.description(r).length, spec.slug).toBeLessThan(155);
      for (const text of [spec.title(r), spec.description(r), r.insight ?? '', ...spec.conventions])
        expect(/—|!|first principles|\bshould\b/i.test(text), `${spec.slug}: ${text.slice(0, 80)}`).toBe(false);
      for (const row of spec.quick?.(v).rows ?? []) expect(clean(spec, { ...v, ...row.set }).problem, `${spec.slug} quick row`).toBeUndefined();
      for (const s of spec.sources ?? []) expect(s.href, spec.slug).toMatch(/^https:\/\/(www\.)?(indiapost\.gov\.in|dea\.gov\.in|labour\.gov\.in|pib\.gov\.in|pfrda\.org\.in)\//);
    }
  });
});
