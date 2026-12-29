// The words under each calculator (src/words) and what a results page shows of it: titles, descriptions, the questions.
// The summaries have a file of their own, summaries.test.ts.
import { describe, expect, it } from 'vitest';
import { SPECS, TOOLS, defaults } from '../src/kit/registry';
import { plain } from '../src/kit/schema';
import { MOST_IN_ONE } from '../src/kit/summary';
import { wordsOf } from '../src/words';

const count = (s: string) => plain(s).split(' ').length;
const pages = SPECS.map((s) => { const r = s.compute(defaults(s)); return { s, w: wordsOf(s), title: s.title(r), description: s.description(r) }; });
const twice = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);

describe('what a results page shows', () => {
  it('no two pages share a title or a description', () => {
    expect(twice(pages.map((p) => p.title))).toEqual([]);
    expect(twice(pages.map((p) => p.description))).toEqual([]);
  });
  it('titles are 65 letters or fewer and descriptions fit the line', () => {
    const out: string[] = [];
    for (const { s, title, description } of pages) {
      if (title.length > 65) out.push(`${s.slug}: title of ${title.length}`);
      if (description.length > 160 || description.length < 90) out.push(`${s.slug}: description of ${description.length}`);
    }
    expect(out).toEqual([]);
  });
});

describe('the questions', () => {
  it('are four or more on every page, each answered in one paragraph of 30 to 75 words that stands alone', () => {
    const out: string[] = [];
    for (const { s, w } of pages) {
      if (w.faqs.length < 4) out.push(`${s.slug} has ${w.faqs.length}`);
      for (const f of w.faqs) {
        const n = count(f.a);
        if (n < 30 || n > MOST_IN_ONE) out.push(`${s.slug}: ${n} words to "${f.q}"`);
        if (!f.q.endsWith('?')) out.push(`${s.slug}: "${f.q}" asks nothing`);
        if (/undefined|NaN|Infinity|—|!/.test(f.q + f.a)) out.push(`${s.slug}: "${f.q}" holds a mark it may not`);
      }
      out.push(...twice(w.faqs.map((f) => f.q)).map((q) => `${s.slug}: "${q}" twice`));
    }
    expect(out).toEqual([]);
  });
  it('are a page\'s own: no question stands on two calculators', () => {
    expect(twice(pages.filter((p) => !p.s.under).flatMap((p) => p.w.faqs.map((f) => f.q)))).toEqual([]);
    expect(pages.filter((p) => !p.s.under)).toHaveLength(TOOLS.length);
  });
  it('lead only to pages that are built', () => {
    const known = new Set(SPECS.map((s) => `/${s.slug}/`));
    for (const { s, w } of pages) for (const f of w.faqs) for (const m of f.a.matchAll(/href="([^"]*)"/g)) expect(known.has(m[1]!) || (s.slug === 'dscr-calculator' && m[1] === 'https://arthaganit.com/dscr/average-or-lowest/'), `${s.slug} links to ${m[1]}`).toBe(true);
  });
});

describe('the formula and the rule', () => {
  it('a drawing says "Example case" where it is worked from the opening figures, and not where a law sets it or it moves with the reader', () => {
    const marked = (slug: string) => pages.find((p) => p.s.slug === slug)!.w.example;
    for (const slug of ['emi-calculator', 'home-loan-emi-calculator', 'sip-calculator', 'swp-calculator', 'fd-calculator']) expect(marked(slug), slug).toBe(true);
    for (const slug of ['home-loan-eligibility-calculator', 'hra-calculator', 'income-tax-calculator', 'nps-calculator']) expect(marked(slug), slug).toBe(false);
  });
  it('every page has a formula, its names, the opening case put into it, and a drawing with words', () => {
    for (const { s, w } of pages) {
      expect(w.formula.length, s.slug).toBeGreaterThan(0);
      expect(w.where.length, s.slug).toBeGreaterThan(0);
      expect(w.proof, s.slug).toMatch(/\d/);
      expect(w.rule.title.length, s.slug).toBeGreaterThan(8);
      expect(w.rule.note.length, s.slug).toBeGreaterThan(20);
      expect(/undefined|NaN|Infinity/.test(w.proof + w.rule.html + w.rule.note), s.slug).toBe(false);
      for (const x of w.sources) { expect(x.href, s.slug).toMatch(/^https:\/\//); expect(x.date, s.slug).toMatch(/^\d{4}-\d\d-\d\d$/); }
    }
  });
});
