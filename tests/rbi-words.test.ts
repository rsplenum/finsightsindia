/** Every quotation from a Direction kept in docs/rbi stands there word for word, so a page can never quote RBI as saying what it does not. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import RULES from '../engine/data/guide-rules.json';
import GOLD from '../engine/data/gold-loan.words.json';
import LENDING from '../engine/data/lending.words.json';
import LOANS from '../engine/data/loans.words.json';

/** Letters and figures alone: a PDF breaks lines, numbers its pages and changes its dashes and quotation marks. */
const bare = (s: string) => s.replace(/\n\s*\d{1,3}\s*(?=\n|\f)/g, '\n').toLowerCase().replace(/[^a-z0-9₹%]/g, '');
const paper = (name: string) => bare(readFileSync(new URL(`../docs/rbi/${name}.txt`, import.meta.url), 'utf8'));
const KEPT: Record<string, string> = {
  conduct: paper('2025-11-28-banks-responsible-business-conduct'), credit: paper('2025-11-28-banks-credit-facilities'),
  nbfc: paper('2025-11-28-nbfc-responsible-business-conduct'), selling: paper('2026-06-15-banks-selling-and-bundling'),
};
/** A quotation with "..." is several; the number of a paragraph before each is ours to set. */
const parts = (words: string) => words.split('...').map((p) => p.replace(/^\s*(?:\(?\d+[A-Z]?\)?\.?\s+)+/, '')).filter((p) => p.trim().length > 25);
type Quoted = { doc?: string; words?: string };
const quoted = (o: unknown): Quoted[] => (o && typeof o === 'object' ? [...('words' in o ? [o as Quoted] : []), ...Object.values(o).flatMap(quoted)] : []);

describe('the words of RBI', () => {
  it('on the guides are in the paper each one names', () => {
    const { documents: _, ...rules } = RULES, ours = quoted(rules).filter((q) => q.doc! in KEPT);
    expect(ours.length).toBeGreaterThan(18);
    expect(ours.filter((q) => !parts(q.words!).every((p) => KEPT[q.doc!]!.includes(bare(p)))).map((q) => q.words)).toEqual([]);
  });
  it('behind the loan calculators are in the papers kept', () => {
    const all = Object.values(KEPT), named = [...LOANS.words.filter((w) => w.at !== 'cards'), ...LENDING.words, ...GOLD.words.filter((w) => w.at !== 'sources.ltv')]; // the card rules are in a paper not kept; the LTV limits are a table
    const lost = named.flatMap((w) => parts(w.words).filter((p) => !all.some((t) => t.includes(bare(p)))).map((p) => `${w.at}: ${p}`));
    expect(named.length).toBeGreaterThan(10); expect(lost).toEqual([]);
  });
});
