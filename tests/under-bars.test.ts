// What stands under the bars of a page with no yearly chart (`Result.bars`): the scale and the short ledger. A reader adds a ledger up, and
// sets the scale against the page's own answer, so both are held to that here, with no knowledge of how a page works its sum.
import { describe, expect, it } from 'vitest';
import { bySlug, defaults, TOOLS } from '../src/kit/registry';
import { barsHtml } from '../src/kit/render';
import type { Values } from '../src/kit/types';

const amount = (s: string) => Number(s.replace(/[₹,]/g, '').replace('−', '-'));

describe('under the bars', () => {
  it('the tax by slab adds up, as printed, to the lower of the two taxes', () => {
    const s = bySlug('income-tax-calculator')!;
    for (const salary of [0, 400000, 1200000, 1275000, 1290000, 1500000, 2400001, 5000000, 5100000, 10000000, 25000000, 60000000]) for (const deductions of [0, 150000, 800000]) {
      const r = s.compute({ ...defaults(s), salary, deductions }), l = r.bars!.ledger!, total = l.rows.filter((x) => x.total);
      const at = `${salary} with ${deductions}: ${l.rows.map((x) => `${x.name} ${x.shown}`).join('; ')}`;
      expect(total.length, at).toBe(1);
      expect(l.rows.filter((x) => !x.total).reduce((a, x) => a + amount(x.shown), 0), at).toBe(amount(total[0]!.shown));
      expect(amount(total[0]!.shown), at).toBe(Math.min(...r.bars!.rows.map((x) => amount(x.shown))));
    }
  });
  it('the tax page keeps its parts at every income: two bars, the scale and five lines, so nothing under the reader moves', () => {
    const s = bySlug('income-tax-calculator')!;
    for (const salary of [0, 400000, 1000000, 1275000, 1290000, 1500000, 3000000, 5100000, 20000000, 60000000]) for (const deductions of [0, 150000, 800000]) {
      const { bars, figures } = s.compute({ ...defaults(s), salary, deductions });
      expect([bars!.rows.length, bars!.scale!.to.shown.length > 0, bars!.ledger!.rows.length, figures.length], `${salary} with ${deductions}`).toEqual([2, true, 5, 4]);
    }
  });
  it('the scale of the tax page turns the answer where it says it does', () => {
    const s = bySlug('income-tax-calculator')!, v = defaults(s), need = s.compute(v).bars!.scale!.to.value!;
    const taxes = (deductions: number) => s.compute({ ...v, deductions }).bars!.rows.map((x) => x.value) as [number, number];
    const [lowNew, lowOld] = taxes(need), [justNew, justOld] = taxes(need - 100);
    expect(lowOld).toBeLessThan(lowNew);
    expect(justOld).toBeGreaterThanOrEqual(justNew);
  });
  it('the rent an HRA page asks for gives the whole of the exemption, and a little less does not', () => {
    const s = bySlug('hra-calculator')!, v = defaults(s), need = s.compute(v).bars!.scale!.to.value!, exempt = (rent: number) => amount(s.compute({ ...v, rent }).headline.value);
    expect(exempt(need)).toBe(exempt(need * 3));
    expect(exempt(need - 1000)).toBeLessThan(exempt(need));
  });
  it('a price in another row is the price the page gives when that figure is entered', () => {
    const same = (slug: string, v: Values, field: string, i: number, value: number, bar: string) => {
      const s = bySlug(slug)!, row = s.compute(v).bars!.ledger!.rows[i]!, there = s.compute({ ...v, [field]: value }).bars!.rows.find((x) => x.name.startsWith(bar))!;
      expect(row.shown, `${slug} ${row.name}`).toBe(there.shown);
    };
    same('gst-calculator', defaults(bySlug('gst-calculator')!), 'rate', 0, 5, 'Price with GST');
    same('discount-calculator', defaults(bySlug('discount-calculator')!), 'extra', 1, 10, 'Final price');
    same('profit-margin-calculator', defaults(bySlug('profit-margin-calculator')!), 'target', 3, 50, 'Price for');
  });
  it('every page of bars has something under them, and a pointer that stays on its line', () => {
    for (const s of TOOLS) {
      const r = s.compute(defaults(s));
      if (!r.bars) continue;
      const html = barsHtml(r);
      if (r.bars.rows.length < 5) expect(r.bars.scale ?? r.bars.ledger ?? r.bars.rows.length > 3, s.slug).toBeTruthy();
      for (const m of html.matchAll(/(?:width|left):([\d.]+)%/g)) expect(Number(m[1]), `${s.slug}: ${m[0]}`).toBeLessThanOrEqual(100);
    }
  });
});
