/**
 * House rent allowance, worked a second way. The engine works a year as one period; the second working here is the rule
 * applied month by month, twelve times, on a twelfth of each figure, in paise so that nothing is rounded on the way.
 * For a year in which nothing changes the two must give the same exempt part. Each worked case is also done by hand in
 * its comment, from the words of rule 279 of the Income-tax Rules, 2026 (read 23-12-2026; engine/data/hra.json).
 * No public worked example with these rates was found to test against: the rule's own words are the referee.
 */
import { describe, expect, it } from 'vitest';
import DATA from '../engine/data/hra.json';
import WORDS from '../engine/data/hra.words.json';
import TAX from '../engine/data/income-tax.json';
import { HRA_CITIES, cityPct, hraExemption, rentThatFillsIt } from '../engine/hra';

/** The rule, a month at a time, in twelfths of a paisa-exact year. */
function monthByMonth(salary: number, received: number, rent: number, named: boolean): number {
  let exempt = 0;
  for (let m = 0; m < 12; m++) {
    const s = salary / 12, a = received / 12, r = rent / 12;
    exempt += Math.min(a, Math.max(0, r - s / 10), (s * (named ? 50 : 40)) / 100);
  }
  return exempt;
}

describe('the rule as the Rules write it', () => {
  it('reads its figures from the data file: one-tenth of salary, 50% in eight named cities, 40% elsewhere', () => {
    expect([DATA.rentAboveSalaryPct, DATA.namedCitiesPct, DATA.otherPlacesPct]).toEqual([10, 50, 40]);
    expect(HRA_CITIES).toEqual(['Mumbai', 'Kolkata', 'Delhi', 'Chennai', 'Hyderabad', 'Pune', 'Ahmedabad', 'Bengaluru']);
    expect([...DATA.citiesBefore, ...DATA.citiesAdded].sort()).toEqual([...HRA_CITIES].sort());
    expect([cityPct(true), cityPct(false)]).toEqual([50, 40]);
    for (const s of DATA.sources) expect(s.url.startsWith('https://'), s.what).toBe(true);
  });
  it('keeps the words read at each source in a file beside it, in the same order', () => {
    expect(WORDS.words.map((w) => w.what)).toEqual(DATA.sources.map((s) => s.what));
    for (const w of WORDS.words) expect(w.words.length, w.what).toBeGreaterThan(40);
  });
  it('repeats the cess and the slab rates of the old regime exactly as the income tax file holds them', () => {
    expect(DATA.cessPct).toBe(TAX.cessPct);
    expect(DATA.oldRegimeSlabRatesPct).toEqual([...new Set(Object.values(TAX.old.slabs).flat().map((s) => s[1]!).filter((r) => r > 0))].sort((a, b) => a - b));
  });
});

describe('worked cases', () => {
  it('rent sets it: ₹10 lakh salary, ₹4 lakh allowance, ₹3.6 lakh rent, a named city', () => {
    // 1. received 4,00,000. 2. rent 3,60,000 less one-tenth of 10,00,000 (1,00,000) = 2,60,000. 3. 50% of 10,00,000 = 5,00,000.
    // The least is 2,60,000; taxed 4,00,000 − 2,60,000 = 1,40,000.
    const x = hraExemption({ salary: 1000000, received: 400000, rent: 360000, namedCity: true });
    expect([x.tenth, x.rentOver, x.cityLimit, x.exempt, x.taxable, x.limit]).toEqual([100000, 260000, 500000, 260000, 140000, 'rent']);
    expect(x.lowest).toEqual(['rent']);
  });
  it('the city sets it: the same salary with ₹5 lakh allowance and ₹6 lakh rent, outside the named cities', () => {
    // 1. 5,00,000. 2. 6,00,000 − 1,00,000 = 5,00,000. 3. 40% of 10,00,000 = 4,00,000. The least is 4,00,000; taxed 1,00,000.
    const x = hraExemption({ salary: 1000000, received: 500000, rent: 600000, namedCity: false });
    expect([x.exempt, x.taxable, x.limit]).toEqual([400000, 100000, 'city']);
    // In a named city limit 3 is 5,00,000, so all three stand level and the whole allowance is exempt.
    const m = hraExemption({ salary: 1000000, received: 500000, rent: 600000, namedCity: true });
    expect([m.exempt, m.taxable, m.limit]).toEqual([500000, 0, 'received']);
    expect(m.lowest).toEqual(['received', 'rent', 'city']);
  });
  it('the allowance sets it: a small allowance against a high rent', () => {
    // 1. 1,20,000. 2. 4,80,000 − 60,000 = 4,20,000. 3. 40% of 6,00,000 = 2,40,000. The least is 1,20,000; nothing is taxed.
    const x = hraExemption({ salary: 600000, received: 120000, rent: 480000, namedCity: false });
    expect([x.exempt, x.taxable, x.limit]).toEqual([120000, 0, 'received']);
  });
  it('nothing is exempt where the rent is not above one-tenth of salary, or no rent is paid', () => {
    // One-tenth of 12,00,000 is 1,20,000: rent of exactly 1,20,000 is not above it; a rupee more exempts a rupee.
    expect(hraExemption({ salary: 1200000, received: 300000, rent: 120000, namedCity: true }).exempt).toBe(0);
    expect(hraExemption({ salary: 1200000, received: 300000, rent: 120001, namedCity: true }).exempt).toBe(1);
    const none = hraExemption({ salary: 1200000, received: 300000, rent: 0, namedCity: true });
    expect([none.exempt, none.taxable, none.limit]).toEqual([0, 300000, 'rent']);
    expect(hraExemption({ salary: 1200000, received: 0, rent: 400000, namedCity: true }).exempt).toBe(0);
  });
  it('the four cities added on 1 April 2026 move limit 3 from 40% to 50% of salary', () => {
    // 15,00,000 salary: 40% is 6,00,000 and 50% is 7,50,000. With 7,50,000 allowance and 9,60,000 rent (limit 2: 8,10,000)
    // the exempt part rises from 6,00,000 to 7,50,000.
    const before = hraExemption({ salary: 1500000, received: 750000, rent: 960000, namedCity: false });
    const after = hraExemption({ salary: 1500000, received: 750000, rent: 960000, namedCity: true });
    expect([before.exempt, after.exempt, after.exempt - before.exempt]).toEqual([600000, 750000, 150000]);
  });
});

describe('the year as one period against the rule month by month', () => {
  const next = (() => { let s = 20261223; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; })();
  it('agree for 4,000 mixed cases, and the two parts always add to the allowance', () => {
    const bad: string[] = [];
    for (let k = 0; k < 4000; k++) {
      // Whole rupees a month, so a twelfth of the year is exact.
      const salary = Math.round(next() * 300000) * 12, received = Math.round(next() * 150000) * 12, rent = Math.round(next() * 200000) * 12, named = next() < 0.5;
      const x = hraExemption({ salary, received, rent, namedCity: named }), slow = monthByMonth(salary, received, rent, named);
      // The engine takes one-tenth and the city's share of the year's salary to the rupee, so it can stand half a rupee from the exact sum.
      if (Math.abs(x.exempt - slow) > 0.5 + 1e-6) bad.push(`${salary}/${received}/${rent}/${named}: ${x.exempt} against ${slow}`);
      if (x.exempt + x.taxable !== received) bad.push(`${salary}/${received}/${rent}: ${x.exempt} + ${x.taxable} is not ${received}`);
      if (x.exempt < 0 || x.taxable < 0 || !Number.isInteger(x.exempt)) bad.push(`${salary}/${received}/${rent}: a part below nothing or not a whole rupee`);
      if (x.exempt !== Math.min(x.received, x.rentOver, x.cityLimit)) bad.push(`${salary}/${received}/${rent}: not the least of the three`);
    }
    expect(bad).toEqual([]);
  });
  it('never falls as rent, allowance or salary share rises, and never rises as salary rises with rent the limit', () => {
    const at = (p: Partial<{ salary: number; received: number; rent: number; namedCity: boolean }>) => hraExemption({ salary: 1000000, received: 400000, rent: 360000, namedCity: true, ...p }).exempt;
    for (let r = 0; r < 900000; r += 30000) expect(at({ rent: r + 30000 })).toBeGreaterThanOrEqual(at({ rent: r }));
    for (let a = 0; a < 900000; a += 30000) expect(at({ received: a + 30000 })).toBeGreaterThanOrEqual(at({ received: a }));
    expect(at({ namedCity: true })).toBeGreaterThanOrEqual(at({ namedCity: false }));
    // More salary lifts one-tenth of it, so with the rent as the limit the exempt part falls rupee for ten rupees.
    expect(at({ salary: 1100000 })).toBe(at({}) - 10000);
  });
  it('the rent that fills the exemption: more rent than it lifts nothing, less loses some', () => {
    const base = { salary: 1000000, received: 400000, namedCity: true };
    const full = rentThatFillsIt(base); // the lower of 4,00,000 and 5,00,000, plus one-tenth of salary: 5,00,000
    expect(full).toBe(500000);
    expect(hraExemption({ ...base, rent: full }).taxable).toBe(0);
    expect(hraExemption({ ...base, rent: full + 100000 }).exempt).toBe(400000);
    expect(hraExemption({ ...base, rent: full - 1 }).taxable).toBe(1);
  });
});
