// The old regime's deductions, section by section (engine/deductions.ts) and on the income tax page. Every limit is written out here by hand from the Act
// (sections 22, 123, 124 and 126), never read from the data file, and every total is worked a second way: rupee by rupee, not by a minimum.
import { describe, expect, it } from 'vitest';
import { SECTIONS, claimsOf, type Claims } from '../engine/deductions';
import { bySlug, defaults } from '../src/kit/registry';
import { rs } from '../src/kit/format';
import type { Values } from '../src/kit/types';

const none: Claims = { savings: 0, nps: 0, health: 0, parents: 0, homeInterest: 0, rest: 0, selfSenior: false, parentsSenior: false };
const allowed = (x: Partial<Claims>) => claimsOf({ ...none, ...x }).allowed;
/** The second working: a claim is let through a thousand rupees at a time until its limit is met. */
const poured = (entered: number, limit: number) => { let got = 0; while (got + 1000 <= entered && got + 1000 <= limit) got += 1000; return got; };

describe('each section is held to its limit in the Income-tax Act, 2025', () => {
  it.each([['savings', 150000, '80C / Sec 123'], ['nps', 50000, '80CCD(1B) / Sec 124(3)'], ['homeInterest', 200000, '24(b) / Sec 22']] as const)('%s stops at ₹%i (%s)', (section: 'savings' | 'nps' | 'homeInterest', limit: number, _name: string) => {
    for (const entered of [0, 1000, limit - 1000, limit, limit + 1000, limit * 4]) expect(allowed({ [section]: entered }), `${section} ${entered}`).toBe(poured(entered, limit));
    const c = claimsOf({ ...none, [section]: limit + 50000 }).claims.find((x) => x.section === section)!;
    expect(c).toEqual({ section, entered: limit + 50000, limit, allowed: limit }); // what was entered is kept beside what is allowed
  });
  it('health insurance: every pairing of ages, each group with its own limit', () => {
    for (const [selfSenior, parentsSenior, self, parents, most] of [[false, false, 25000, 25000, 50000], [false, true, 25000, 50000, 75000], [true, false, 50000, 25000, 75000], [true, true, 50000, 50000, 100000]] as const) {
      for (const [a, b] of [[10000, 20000], [25000, 25000], [40000, 60000], [90000, 0], [0, 90000], [90000, 90000]] as const) expect(allowed({ health: a, parents: b, selfSenior, parentsSenior }), `${selfSenior} ${parentsSenior} ${a} ${b}`).toBe(poured(a, self) + poured(b, parents));
      expect(allowed({ health: 1e6, parents: 1e6, selfSenior, parentsSenior })).toBe(most);
    }
  });
  it('exempt HRA and other deductions are never cut, and all six together are the sum of each', () => {
    expect(allowed({ rest: 7654321 })).toBe(7654321);
    expect(claimsOf({ ...none, rest: 5 }).claims.at(-1)!.limit).toBeUndefined();
    expect(allowed({ savings: 200000, nps: 60000, health: 30000, parents: 60000, homeInterest: 300000, rest: 120000, parentsSenior: true })).toBe(150000 + 50000 + 25000 + 50000 + 200000 + 120000);
    expect(SECTIONS.length).toBe(6);
  });
});

const tax = bySlug('income-tax-calculator')!, open = defaults(tax);
/** The boxes as the page moves them: a box is changed by hand, and what follows it is put in its place (src/kit/client.ts). */
const act = (v: Values, id: string, x: number, byHand = true): Values => { let out = { ...v, [id]: x }; const also = tax.follow!(out, id, byHand); for (const k in also) if (out[k] !== also[k]) out = act(out, k, also[k]!, false); return out; };
const old = (v: Values) => tax.compute(v).bars!.rows[1]!.shown;

describe('one total, or by section, on the income tax page', () => {
  it('opens on one total, with every section out of sight', () => {
    expect(open.by).toBe(0);
    const seen = tax.fields.filter((f) => !f.when || f.when(open)).map((f) => f.id);
    expect(seen).toEqual(['salary', 'deductions', 'other', 'age', 'by']);
  });
  it('the same deductions give the same tax either way', () => {
    for (const salary of [800000, 1500000, 2500000, 6000000]) for (const [c80, nps, home, rest] of [[150000, 50000, 200000, 0], [120000, 0, 90000, 240000], [0, 0, 0, 480000]] as const) {
      const base = { ...open, salary }, whole = c80 + nps + home + rest;
      const bySection = { ...base, by: 1, c80, nps, home, rest };
      expect(tax.compute(bySection).headline, `${salary} ${whole}`).toEqual(tax.compute({ ...base, deductions: whole }).headline);
      expect(old(bySection)).toBe(old({ ...base, deductions: whole }));
    }
  });
  it('opening the sections keeps what was entered and moves no tax; a claim over the limit stays in its box and is cut only in the sum', () => {
    for (const deductions of [0, 90000, 150000, 480000]) {
      const v = act({ ...open, deductions }, 'by', 1);
      expect([v.c80! + v.rest!, v.deductions, old(v)]).toEqual([deductions, deductions, old({ ...open, deductions })]);
    }
    const v = act(act(open, 'by', 1), 'c80', 200000), box = tax.fields.find((f) => f.id === 'c80')!;
    expect([v.c80, v.deductions]).toEqual([200000, 150000]);
    expect(box.says!(v)).toEqual({ text: 'Statutory limit: ₹1,50,000 applied.', applied: true });
    expect(box.says!({ ...v, c80: 150000 }).applied).toBe(false);
    expect(old(v)).toBe(old({ ...open, deductions: 150000 }));
  });
  it('a total typed by hand puts the sections away; a total that only follows them does not', () => {
    const v = act(act(open, 'by', 1), 'nps', 50000);
    expect([v.by, v.deductions]).toEqual([1, 200000]);
    expect(act(v, 'deductions', 300000)).toMatchObject({ by: 0, deductions: 300000 });
  });
  it('a taxpayer of 60 or more has the higher health limit without being asked, and the limit said is the limit used', () => {
    const v = act({ ...open, by: 1, health: 60000 }, 'age', 1);
    expect(v.deductions).toBe(50000);
    expect(tax.fields.find((f) => f.id === 'self60')!.when!(v)).toBe(false);
    for (const parents60 of [0, 1]) for (const self60 of [0, 1]) for (const [id, on] of [['health', self60], ['parents', parents60]] as const) {
      const at = { ...open, by: 1, [id]: 80000, self60, parents60 };
      expect(tax.fields.find((f) => f.id === id)!.says!(at).text).toBe(`Statutory limit: ${rs(on ? 50000 : 25000)} applied.`);
    }
  });
  it('the sum shows each section and what was cut from it, and still adds up', () => {
    const r = tax.compute({ ...open, by: 1, c80: 200000, nps: 50000, home: 250000, rest: 100000 }), lines = r.working.find((w) => w.title.startsWith('Old regime: taxable'))!.lines;
    expect(lines.filter((l) => /Sec|HRA/.test(l.label)).map((l) => [l.label, l.value, l.note])).toEqual([['80C / Sec 123', '₹1,50,000', '₹2,00,000 entered'], ['80CCD(1B) / Sec 124(3)', '₹50,000', undefined], ['24(b) / Sec 22', '₹2,00,000', '₹2,50,000 entered'], ['Exempt HRA and others', '₹1,00,000', undefined]]);
    expect(lines.at(-1)!.value).toBe(rs(1500000 - 50000 - 500000));
    // More claimed than earned: the income runs out first, so the sum has one line for what was used.
    expect(tax.compute({ ...open, salary: 300000, by: 1, c80: 150000, home: 200000 }).working.flatMap((w) => w.lines).some((l) => l.label === 'Deductions claimed')).toBe(true);
  });
});
