/**
 * The parts of a page that are not a sum: the search across the calculators, the row of ready values under a box, the
 * slider, the chart's scale and the short form of a long table. None of them makes a figure, but each can mislead: a search
 * that offers a sum the site does not have, a slider whose place does not mean the figure in the box, a scale below the
 * tallest bar, a short table that hides the last year.
 */
import { describe, expect, it } from 'vitest';
import type { Field, Spec } from '../src/kit/types';
import { find } from '../src/kit/search';
import { searchIndex } from '../src/kit/search-index';
import { WORDS } from '../src/kit/search-words';
import { TOOLS, SPECS } from '../src/kit/registry';
import { SLIDE, chartHtml, chipCols, fromPos, marked, milestone, roundUp, slides, toPos, yearsHtml } from '../src/kit/render';

const index = searchIndex();
const first = (typed: string) => find(index, typed)[0]?.s;
const slugs = (typed: string) => find(index, typed).map((e) => e.s);

describe('the search', () => {
  it('has words for every calculator and for nothing else', () => {
    expect(Object.keys(WORDS).sort()).toEqual(TOOLS.map((s) => s.slug).sort());
  });
  it('lists every page once, calculators and worked cases', () => {
    expect(index.map((e) => e.s).sort()).toEqual(SPECS.map((s) => s.slug).sort());
  });
  it.each([
    ['swp', 'swp-calculator'], ['SIP', 'sip-calculator'], ['emi', 'emi-calculator'], ['ppf', 'ppf-calculator'], ['epf', 'epf-calculator'],
    ['pf', 'epf-calculator'], ['ssy', 'sukanya-samriddhi-calculator'], ['pomis', 'post-office-monthly-income-scheme-calculator'],
    ['kvp', 'kisan-vikas-patra-calculator'], ['cagr', 'cagr-calculator'], ['nps', 'nps-calculator'], ['scss', 'scss-calculator'],
    ['gst', 'gst-calculator'], ['fd', 'fd-calculator'], ['rd', 'rd-calculator'], ['nsc', 'nsc-calculator'], ['ctc', 'salary-calculator'],
    ['take home', 'salary-calculator'], ['in hand salary', 'salary-calculator'], ['income tax', 'income-tax-calculator'],
    ['old vs new regime', 'income-tax-calculator'], ['home loan', 'home-loan-emi-calculator'], ['housing loan eligibility', 'home-loan-eligibility-calculator'],
    ['sip calculator', 'sip-calculator'], ['step up', 'step-up-sip-calculator'], ['rule of 72', 'doubling-time-calculator'],
    ['fixed deposit', 'fd-calculator'], ['recurring deposit', 'rd-calculator'], ['balance transfer', 'loan-balance-transfer-calculator'],
    ['how long money lasts', 'swp-calculator'], ['provident fund', 'epf-calculator'], ['sukanya', 'sukanya-samriddhi-calculator'],
    ['gratuty', 'gratuity-calculator'], ['sukanaya', 'sukanya-samriddhi-calculator'], ['12 lpa', '12-lpa-in-hand-salary'],
  ])('"%s" finds %s first', (typed, slug) => { expect(first(typed)).toBe(slug); });
  it('puts a calculator before the worked cases under it', () => {
    const hits = slugs('salary');
    expect(hits.indexOf('salary-calculator')).toBeLessThan(hits.findIndex((s) => /lpa/.test(s)) >>> 0);
  });
  it('offers nothing for a sum the site does not have', () => {
    // The exempt part of house rent allowance and tax on capital gains are not worked on any page yet.
    for (const typed of ['hra', 'ltcg', 'capital gains', 'crypto', 'xyzzy']) expect(slugs(typed)).toEqual([]);
  });
  it('gives nothing for nothing typed, and every calculator for the word "calculator" alone', () => {
    expect(find(index, '   ')).toEqual([]);
    expect(slugs('calculator').sort()).toEqual(TOOLS.map((s) => s.slug).sort());
  });
});

const fields = SPECS.flatMap((s: Spec) => s.fields.map((f) => [s.slug, f] as const));

describe('the ready values under a box', () => {
  it('never leave one value alone on a last row', () => {
    for (const [slug, f] of fields) {
      const n = (f.chips ?? f.options ?? []).length;
      if (n < 2) continue;
      const labels = f.options ? f.options.map((o) => o.label) : f.chips!.map(String);
      const cols = chipCols(labels);
      expect(cols === 1 || n % cols !== 1, `${slug} ${f.id}: ${n} values in rows of ${cols}`).toBe(true);
    }
  });
  it('take one row when they are short and two when they are long', () => {
    expect(chipCols(['₹25 lakh', '₹50 lakh', '₹1 crore', '₹2 crore'])).toBe(4);
    expect(chipCols(['10', '15', '20', '25', '30'])).toBe(5);
    expect(chipCols(['₹2.5 crore', '₹5 crore', '₹7.5 crore', '₹10 crore'])).toBe(2);
    expect(chipCols(['₹25,000', '₹50,000', '₹75,000', '₹1 lakh', '₹2 lakh'])).toBe(3);
    expect(chipCols(['Keep the EMI, finish sooner', 'Keep the end date, pay a smaller EMI'])).toBe(1);
  });
});

describe('the slider under a box', () => {
  const sliding = fields.filter(([, f]) => slides(f));
  it('stands, as the page is built, at the place that means the figure in the box', () => {
    for (const [slug, f] of sliding) expect(fromPos(f, Math.round(toPos(f, f.value) * SLIDE) / SLIDE), `${slug} ${f.id}`).toBe(f.value);
  });
  it('reaches the least and the most the box allows, and never goes backwards on the way', () => {
    for (const [slug, f] of sliding) {
      expect(fromPos(f, 0), `${slug} ${f.id} at the start`).toBe(f.min);
      expect(fromPos(f, 1), `${slug} ${f.id} at the end`).toBe(f.max);
      let last = f.min;
      for (let p = 0; p <= SLIDE; p += 5) { const v = fromPos(f, p / SLIDE); expect(v, `${slug} ${f.id} at ${p}`).toBeGreaterThanOrEqual(last); last = v; }
    }
  });
  it('gives only figures the box would take', () => {
    for (const [slug, f] of sliding) for (let p = 0; p <= SLIDE; p += 37) {
      const v = fromPos(f, p / SLIDE);
      expect(v >= f.min && v <= f.max && Number.isFinite(v), `${slug} ${f.id}: ${v}`).toBe(true);
    }
  });
});

describe('the chart and the long table', () => {
  it('sets the scale at a round figure at or above the tallest bar', () => {
    for (const x of [1, 7, 99, 1234, 43392, 1_02_03_349, 9_99_99_999, 1.2e7, 5e9]) {
      const top = roundUp(x);
      expect(top).toBeGreaterThanOrEqual(x);
      expect(top).toBeLessThanOrEqual(x * 1.3 + 1);
    }
  });
  const def = (s: Spec) => s.compute(Object.fromEntries(s.fields.map((f: Field) => [f.id, f.value])));
  it('opens a long table at its milestones, with the first and last years and the year the chart points out', () => {
    for (const s of SPECS) {
      const y = def(s).years;
      if (!y) continue;
      const n = y.rows.length, mark = marked(y)?.row;
      expect(milestone(0, n, mark) && milestone(n - 1, n, mark), s.slug).toBe(true);
      if (mark !== undefined) expect(milestone(mark, n, mark), s.slug).toBe(true);
      const html = yearsHtml(def(s));
      // Every year is in the page's HTML whether shown or not, so the table reads whole without script and to a search engine.
      expect((html.match(/<tr/g) ?? []).length, s.slug).toBe(n + 1 + (y.foot ? 1 : 0));
      expect(html.includes('data-rows'), s.slug).toBe(n > 10);
    }
  });
  it('keeps no more than a dozen or so rows of a 50-year table in view', () => {
    const shown = Array.from({ length: 50 }, (_, i) => milestone(i, 50)).filter(Boolean).length;
    expect(shown).toBe(14);
  });
  it('points out the year the money runs out on the withdrawal page, and reads that year out first', () => {
    const swp = SPECS.find((s) => s.slug === 'swp-calculator')!;
    const r = def(swp), y = r.years!;
    expect(marked(y)).toEqual({ row: y.rows.length - 1, note: `The money runs out in year ${y.rows.length}`, tone: 'bad' });
    expect(chartHtml(r)).toContain(`<b>Year ${y.rows.length}</b>`);
    // A plan that lasts has no such year; its balance may still rise and fall, and then the highest year is pointed out.
    const lasts = swp.compute({ corpus: 20000000, monthly: 50000, rate: 8, years: 25, rise: 6 });
    expect(lasts.years!.mark).toBeUndefined();
  });
});
