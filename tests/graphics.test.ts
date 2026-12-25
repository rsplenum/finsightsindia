/** The graphics of the home page and the family pages are drawn from each calculator's worked answer (src/kit/graphics.ts).
 * These tests hold them to that: every calculator can be drawn, a bar's parts are in the proportion of the figures beside
 * them, the amounts set side by side agree with the answer they stand under, and nothing on a card is typed by hand. */
import { describe, expect, it } from 'vitest';
import { TOOLS, bySlug, worked } from '../src/kit/registry';
import { figure, glyph, kindOf, parted, shares, tied } from '../src/kit/graphics';
import { HOME, featured } from '../src/kit/showcase';
import { ORDER, inGroup } from '../src/kit/registry';

const rects = (svg: string) => [...svg.matchAll(/<rect class="bar-(\d)" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => ({ k: +m[1]!, x: +m[2]!, w: +m[3]! }));

describe('every calculator can be drawn from its own opening case', () => {
  for (const s of TOOLS) it(s.slug, () => {
    const r = worked(s);
    expect(kindOf(r), 'its result has parts, years or amounts side by side').toBeDefined();
    expect(glyph(r)).toMatch(/^<svg class="glyph" data-kind="\w+" viewBox="0 0 44 14" width="44" height="14" aria-hidden="true"/);
    expect(figure(r)).toContain('<svg');
    // Drawn from the result alone: the same result gives the same marks, to the last character.
    expect(figure(worked(s))).toBe(figure(r));
    for (const bad of ['NaN', 'undefined', 'Infinity']) { expect(glyph(r)).not.toContain(bad); expect(figure(r, { big: true, values: true })).not.toContain(bad); }
    expect(parted(s.slug, s.card(r)).every((half) => half.length > 0)).toBe(true);
  });
});

describe('a bar of parts', () => {
  it('shares its width in the proportion of the figures, with the gaps taken off first', () => {
    const at = shares([50, 30, 20], 1000, 10, 12);
    expect(at.map((p) => p.w)).toEqual([490, 294, 196]);
    expect(at.map((p) => p.x)).toEqual([0, 500, 804]);
  });
  it('keeps a part too small to see at a sliver, taken from the others in proportion, and still fills the bar', () => {
    const at = shares([1024754, 172846, 2400], 1000, 7, 12), w = at.map((p) => p.w);
    expect(w[2]).toBe(12);
    expect(w[0]! + w[1]! + w[2]! + 14).toBeCloseTo(1000, 6);
    expect(w[0]! / w[1]!).toBeCloseTo(1024754 / 172846, 6);
  });
  it('gives nothing to a part of nothing, and no gap for it', () => {
    expect(shares([100, 0, 100], 1000, 10, 12).map((p) => p.w)).toEqual([495, 0, 495]);
  });
  it('on a card, stands in the proportion of the result it is drawn from', () => {
    for (const slug of ['emi-calculator', 'sip-calculator', 'ppf-calculator', 'gst-calculator']) {
      const r = worked(bySlug(slug)!), drawn = rects(figure(r, { kind: 'split', values: true })), total = r.split!.reduce((s, p) => s + p.value, 0);
      expect(drawn.length).toBe(r.split!.length);
      const room = drawn.reduce((s, d) => s + d.w, 0);
      r.split!.forEach((p, i) => expect(drawn[i]!.w / room, `${slug}: ${p.label}`).toBeCloseTo(p.value / total, 3));
      // The key says each part's own figure, as the page's answer card does.
      for (const p of r.split!) expect(figure(r, { kind: 'split', values: true })).toContain(`<b>${p.shown}</b>`);
    }
  });
});

describe('amounts set side by side', () => {
  const withCompare = TOOLS.filter((s) => worked(s).compare);
  it('are stated by the calculators that have nothing else to draw, and by those whose answer is a comparison', () => {
    expect(withCompare.map((s) => s.slug).sort()).toEqual(['effective-annual-rate-calculator', 'gratuity-calculator', 'home-loan-eligibility-calculator', 'hra-calculator',
      'income-tax-calculator', 'percentage-calculator', 'rent-vs-buy-calculator', 'salary-hike-calculator']);
  });
  for (const s of withCompare) it(`${s.slug}: no negative amount, at most one picked out, each drawn to the one scale`, () => {
    const c = worked(s).compare!, top = Math.max(...c.map((x) => x.value));
    expect(c.every((x) => x.value >= 0)).toBe(true);
    expect(c.filter((x) => x.on).length).toBeLessThanOrEqual(1);
    const widths = [...figure(worked(s), { kind: 'compare' }).matchAll(/<rect class="bar-\d" width="([\d.]+)"/g)].map((m) => +m[1]!);
    c.forEach((x, i) => expect(widths[i]!).toBeCloseTo(Math.max(6, (x.value / top) * 1000), 0));
  });
  it('the home loan is the least of its three limits, and that one is picked out', () => {
    const r = worked(bySlug('home-loan-eligibility-calculator')!), c = r.compare!, on = c.find((x) => x.on)!;
    expect(on.value).toBe(Math.min(...c.map((x) => x.value)));
    expect(on.shown).toBe(r.headline.value);
  });
  it('the exempt HRA is the least of its three limits, and that one is picked out', () => {
    const r = worked(bySlug('hra-calculator')!), c = r.compare!, on = c.find((x) => x.on)!;
    expect(c.length).toBe(3);
    expect(on.value).toBe(Math.min(...c.map((x) => x.value)));
    expect(on.shown).toBe(r.headline.value);
  });
  it('the lower regime is picked out, and its tax is the answer', () => {
    const r = worked(bySlug('income-tax-calculator')!), on = r.compare!.find((x) => x.on)!;
    expect(on.value).toBe(Math.min(...r.compare!.map((x) => x.value)));
    expect(on.shown).toBe(r.headline.value);
  });
});

describe('the coloured cards', () => {
  it('the home page has six, each a calculator on the site, each on a surface of its own', () => {
    expect(HOME.length).toBe(6);
    expect(new Set(HOME.map((h) => h.tone)).size).toBe(6);
    for (const h of HOME) expect(bySlug(h.slug), h.slug).toBeDefined();
  });
  it('each is drawn in the form it names', () => {
    for (const h of HOME) expect(figure(worked(bySlug(h.slug)!), { kind: h.kind, big: true, values: true }), h.slug).toContain(`fig-${h.kind} big`);
  });
  it("each family's page opens with its first two calculators, on two different surfaces and in two different forms", () => {
    for (const g of ORDER) {
      const top = featured(g);
      expect(top.map((t) => t.slug)).toEqual(inGroup(g).slice(0, 2).map((s) => s.slug));
      expect(top[0]!.tone).not.toBe(top[1]!.tone);
      const forms = top.map((t) => /fig-(\w+) big/.exec(figure(worked(bySlug(t.slug)!), { kind: t.kind, big: true }))![1]);
      expect(forms[0], g).not.toBe(forms[1]);
    }
  });
  it('the SWP card points out the year the money runs out, as its page does', () => {
    const r = worked(bySlug('swp-calculator')!), fig = figure(r, { kind: 'trend', big: true });
    expect(fig).toContain(r.years!.mark!.note);
    expect(fig).toContain('g-dot bad');
  });
});

describe('words on a card', () => {
  it('keep a figure with its unit', () => {
    expect(tied('₹50,000 a month in hand, a ₹60 lakh home, ₹12 lakh of cash')).toBe('₹50,000 a month in hand, a ₹60\u00a0lakh home, ₹12\u00a0lakh of cash');
    expect(tied('2 years 11 months to clear')).toBe('2\u00a0years 11\u00a0months to clear');
  });
});
