// Every calculator has a picture of its own, drawn by the one set of rules in src/kit/icons.ts.
import { describe, expect, it } from 'vitest';
import { DRAWINGS, familyTone, iconHtml, toneOf } from '../src/kit/icons';
import { SPECS, TOOLS } from '../src/kit/registry';

describe('the calculators\' pictures', () => {
  it('gives every calculator a drawing, and keeps none for a page that is not there', () => {
    expect(Object.keys(DRAWINGS).sort()).toEqual(TOOLS.map((s) => s.slug).sort());
  });
  it('never uses one drawing twice', () => {
    expect(new Set(Object.values(DRAWINGS)).size).toBe(Object.keys(DRAWINGS).length);
  });
  it('draws a worked page with the picture of the calculator it belongs to', () => {
    for (const s of SPECS.filter((s) => s.under)) expect(iconHtml(s), s.slug).toBe(iconHtml(SPECS.find((t) => t.slug === s.under)!));
  });
  it('takes no colour of its own: every ink is one the surface sets', () => {
    for (const [slug, d] of Object.entries(DRAWINGS)) expect(d, slug).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  it('gives each family a tone and each calculator one', () => {
    for (const s of SPECS) { expect(toneOf(s)).toBeTruthy(); expect(familyTone(s.group)).toBeTruthy(); }
  });
});
