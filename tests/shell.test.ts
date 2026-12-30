/**
 * The parts of a page that are not a sum: the search across the calculators, the row of ready values under a box, the
 * slider, the chart's scale, a table's frame and the short form of a long table. None of them makes a figure, but each can
 * mislead: a search that offers a sum the site does not have, a slider whose place does not mean the figure in the box or
 * whose thumb sits in the middle whatever the figure, a scale below the tallest bar, a short table that hides the last year.
 */
import { describe, expect, it } from 'vitest';
import type { Field, Spec } from '../src/kit/types';
import { find } from '../src/kit/search';
import { searchIndex } from '../src/kit/search-index';
import { WORDS } from '../src/kit/search-words';
import { TOOLS, SPECS } from '../src/kit/registry';
import { SLIDE, chartHtml, chipCols, fieldHtml, fromPos, marked, milestone, quickHtml, readoutHtml, roundUp, slides, toPos, track, yearsHtml } from '../src/kit/render';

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
    ['fixed deposit', 'fd-calculator'], ['recurring deposit', 'rd-calculator'], ['balance transfer', 'home-loan-balance-transfer-calculator'], ['home loan refinance', 'home-loan-balance-transfer-calculator'], ['gold loan per gram', 'gold-loan-calculator'], ['rbi gold ltv', 'gold-loan-calculator'],
    ['personal loan eligibility', 'personal-loan-eligibility-calculator'], ['car loan eligibility', 'car-loan-eligibility-calculator'], ['lap', 'loan-against-property-calculator'], ['plot loan', 'loan-against-property-calculator'],
    ['xirr', 'irr-calculator'], ['kfs apr', 'apr-calculator'], ['net wealth', 'net-worth-calculator'], ['per day interest', 'daily-interest-calculator'], ['dscr formula', 'dscr-calculator'], ['compare loans', 'loan-offer-comparison-calculator'], ['loan offer comparison', 'loan-offer-comparison-calculator'], ['working capital', 'working-capital-calculator'], ['cash conversion cycle', 'working-capital-calculator'], ['debtor days', 'working-capital-calculator'], ['inventory days', 'working-capital-calculator'], ['cc limit', 'working-capital-calculator'], ['business loan', 'dscr-calculator'],
    ['how long money lasts', 'swp-calculator'], ['provident fund', 'epf-calculator'], ['sukanya', 'sukanya-samriddhi-calculator'],
    ['gratuty', 'gratuity-calculator'], ['sukanaya', 'sukanya-samriddhi-calculator'], ['12 lpa', '12-lpa-in-hand-salary'],
    ['hra', 'hra-calculator'], ['HRA', 'hra-calculator'], ['80GG', 'hra-calculator'], ['house rent allowance', 'hra-calculator'],
    ['ltcg', 'capital-gains-tax-calculator'], ['LTCG', 'capital-gains-tax-calculator'], ['STCG', 'capital-gains-tax-calculator'], ['112A', 'capital-gains-tax-calculator'],
    ['198', 'capital-gains-tax-calculator'], ['CII', 'capital-gains-tax-calculator'], ['indexation', 'capital-gains-tax-calculator'], ['property tax', 'capital-gains-tax-calculator'],
    ['shares tax', 'capital-gains-tax-calculator'], ['capital gains', 'capital-gains-tax-calculator'], ['purchasing power', 'purchasing-power-calculator'],
    ['endowment', 'insurance-policy-return-calculator'], ['insurance analyser', 'insurance-policy-return-calculator'],
  ])('"%s" finds %s first', (typed, slug) => { expect(first(typed)).toBe(slug); });
  it('puts a calculator before the worked cases under it', () => {
    const hits = slugs('salary');
    expect(hits.indexOf('salary-calculator')).toBeLessThan(hits.findIndex((s) => /lpa/.test(s)) >>> 0);
  });
  it('offers nothing for a sum the site does not have', () => {
    // Tax on crypto, on a gift and on a business are not worked on any page.
    for (const typed of ['crypto', 'gift tax', 'presumptive', 'xyzzy']) expect(slugs(typed)).toEqual([]);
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
  const withChips = sliding.filter(([, f]) => f.chips?.length);
  const place = (f: Field, v: number) => Math.round(toPos(f, v) * SLIDE);
  const answer = (slug: string, id: string, v: number) => { const s = SPECS.find((x) => x.slug === slug)!; return s.compute({ ...Object.fromEntries(s.fields.map((f) => [f.id, f.value])), [id]: v }); };

  it('has a track of its own, inside what the box takes, with the opening figure on it', () => {
    const out: string[] = [];
    for (const [slug, f] of sliding) {
      const { lo, hi, stops } = track(f);
      if (!(lo < hi) || lo < f.min || hi > f.max) out.push(`${slug} ${f.id}: a track of ${lo} to ${hi} in a box of ${f.min} to ${f.max}`);
      if (f.value < lo || f.value > hi) out.push(`${slug} ${f.id}: opens at ${f.value}, off its track of ${lo} to ${hi}`);
      if (stops[0] !== lo || stops.at(-1) !== hi || stops.some((x, i) => i > 0 && x <= stops[i - 1]!)) out.push(`${slug} ${f.id}: stops ${stops.join(', ')}`);
    }
    expect(out).toEqual([]);
  });
  it('does not open at the middle whatever the figure: a track is fixed by its box, not bent round the opening figure', () => {
    // The old track put every opening figure at the middle. Now the same box on two pages (a salary of ₹7 lakh, of ₹1 crore)
    // has one track, and the two pages open at different places on it.
    const at = (slug: string) => { const f = SPECS.find((s) => s.slug === slug)!.fields.find((x) => x.id === 'salary')!; return { t: track(f), p: toPos(f, f.value) }; };
    const low = at('income-tax-on-7-lakh-salary'), high = at('income-tax-on-1-crore-salary');
    expect(low.t).toEqual(high.t);
    expect(low.p).toBeLessThan(0.4);
    expect(high.p).toBeGreaterThan(0.8);
    const middle = sliding.filter(([, f]) => Math.abs(toPos(f, f.value) - 0.5) < 0.005).length;
    expect(middle).toBeLessThan(sliding.length / 4);
  });
  it('has every ready value on its track, least first, each further right than the one before', () => {
    const out: string[] = [];
    for (const [slug, f] of withChips) {
      const { lo, hi } = track(f), chips = f.chips!, at = chips.map((c) => place(f, c));
      if (chips.some((c, i) => i > 0 && c <= chips[i - 1]!)) out.push(`${slug} ${f.id}: ready values not in rising order: ${chips.join(', ')}`);
      if (chips.some((c) => c < lo || c > hi)) out.push(`${slug} ${f.id}: a ready value off the track of ${lo} to ${hi}: ${chips.join(', ')}`);
      if (at.some((p, i) => i > 0 && p <= at[i - 1]!)) out.push(`${slug} ${f.id}: the thumb does not move right with each ready value: ${at.join(', ')} of ${SLIDE}`);
      // The place a ready value stands at gives that ready value back, so the thumb and the pressed value agree.
      for (const c of chips) if (fromPos(f, place(f, c) / SLIDE) !== c) out.push(`${slug} ${f.id}: the place of ${c} reads ${fromPos(f, place(f, c) / SLIDE)}`);
    }
    expect(withChips.length).toBeGreaterThan(100);
    expect(out).toEqual([]);
  });
  it('lets a ready value stand at the very end of a track only where no figure beyond it has an answer', () => {
    // A ready value is inside its track. It may be the end itself only when that end is a wall: the least or the most the
    // box takes (0%, 30 years), or a limit past which the page has no answer to give (₹1.5 lakh a year into a PPF account).
    const out: string[] = [];
    for (const [slug, f] of withChips) {
      const { lo, hi } = track(f);
      for (const c of f.chips!) {
        if (c === lo && lo !== f.min) out.push(`${slug} ${f.id}: ${c} is the start of a track that could go lower`);
        if (c === hi && hi !== f.max && !answer(slug, f.id, hi + f.step).problem) out.push(`${slug} ${f.id}: ${c} is the end of a track that could go higher`);
      }
    }
    expect(out).toEqual([]);
  });
  it('stands, as the page is built, at the place that means the figure in the box', () => {
    for (const [slug, f] of sliding) expect(fromPos(f, place(f, f.value) / SLIDE), `${slug} ${f.id}`).toBe(f.value);
  });
  it('reaches both ends of its track, and never goes backwards on the way', () => {
    for (const [slug, f] of sliding) {
      const { lo, hi } = track(f);
      expect(fromPos(f, 0), `${slug} ${f.id} at the start`).toBe(lo);
      expect(fromPos(f, 1), `${slug} ${f.id} at the end`).toBe(hi);
      let last = lo;
      for (let p = 0; p <= SLIDE; p++) { const v = fromPos(f, p / SLIDE); if (v < last) expect.fail(`${slug} ${f.id}: ${v} at ${p} after ${last}`); last = v; }
    }
  });
  it('gives only figures on its track', () => {
    for (const [slug, f] of sliding) for (let p = 0; p <= SLIDE; p += 37) {
      const v = fromPos(f, p / SLIDE), { lo, hi } = track(f);
      expect(v >= lo && v <= hi && Number.isFinite(v), `${slug} ${f.id}: ${v}`).toBe(true);
    }
  });
  it('keeps the thumb at the end of the track for a figure typed beyond it, and the figure itself', () => {
    const swp = SPECS.find((s) => s.slug === 'swp-calculator')!, corpus = swp.fields.find((f) => f.id === 'corpus')!;
    const { lo, hi } = track(corpus);
    expect([lo, hi]).toEqual([2000000, 100000000]);
    expect(corpus.max).toBeGreaterThan(hi);
    expect(toPos(corpus, hi * 3)).toBe(1);
    expect(toPos(corpus, lo / 2)).toBe(0);
    // The page is drawn with the typed figure in the box and the thumb at the end.
    const html = fieldHtml(corpus, hi * 3);
    expect(html).toContain('value="30,00,00,000"');
    expect(html).toContain(`value="${SLIDE}"`);
    // ₹2 crore, the last ready value, is well short of the end and past the middle.
    expect(toPos(corpus, 20000000)).toBeCloseTo(3 / 5, 5);
  });
  it('climbs rupees by round stops of equal length, and runs rates and years straight', () => {
    const emi = SPECS.find((s) => s.slug === 'home-loan-emi-calculator')!;
    const amount = emi.fields.find((f) => f.id === 'amount')!, years = emi.fields.find((f) => f.id === 'years')!;
    expect(track(amount).stops).toEqual([1000000, 2000000, 5000000, 10000000, 20000000, 50000000]);
    expect(toPos(amount, 5000000)).toBeCloseTo(0.4, 5);
    expect(toPos(amount, 3500000)).toBeCloseTo(0.3, 5);
    expect(track(years)).toEqual({ lo: 1, hi: 30, stops: [1, 30] });
    expect(toPos(years, 15.5)).toBeCloseTo(0.5, 5);
  });
});

describe('a table in its frame', () => {
  const def = (s: Spec) => Object.fromEntries(s.fields.map((f: Field) => [f.id, f.value]));
  const tables = SPECS.flatMap((s) => { const v = def(s), q = s.quick?.(v); return [[s.slug + ' years', yearsHtml(s.compute(v)), s.compute(v).years?.head ?? []] as const, [s.slug + ' quick', q ? quickHtml(q, v) : '', q?.head ?? []] as const]; }).filter(([, html]) => html);
  // The table is read as its reader meets it, from the HTML alone, so this does not lean on the code that drew it.
  const text = (h: string) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
  const read = (html: string) => ({
    over: html.includes('<span>All amounts in ₹</span>'),
    heads: [...html.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map((m) => text(m[1]!)),
    rows: [...(/<tbody>(.*?)<\/tbody>/s.exec(html)?.[1] ?? '').matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map((tr) => [...tr[1]!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => text(c[1]!))),
  });
  // A figure that is plainly not rupees: a rate, a figure with a decimal point, a time or a multiple. And a heading that
  // names a unit other than the rupee.
  const notRupees = (c: string) => !c.includes('₹') && /%|\d\.\d|\b(years?|months?|days?|times)\b/.test(c);
  const otherUnit = (h: string) => /\((?!₹\))[^()]*\)$/.test(h);
  const bareAmount = (c: string) => /^−?\d{1,3}(,\d{2,3})+$/.test(c);
  it('says its rupees once: over a table that is all rupees, in the headings of a table that is not', () => {
    const out: string[] = [];
    let mixed = 0;
    for (const [name, html, head] of tables) {
      const t = read(html), col = (j: number) => t.rows.map((r) => r[j] ?? '');
      if (t.heads.length !== head.length) out.push(`${name}: ${t.heads.length} headings drawn for ${head.length}`);
      const signed = t.heads.filter((h) => /\(₹\)$/.test(h));
      if (signed.length) mixed++;
      if (t.over && signed.length) out.push(`${name}: rupees are said over the table and again in "${signed[0]}"`);
      if (/[^\s;](?:\s|&#160;)\(₹\)</.test(html)) out.push(`${name}: a heading's (₹) can part from the word before it`);
      t.heads.forEach((h, j) => {
        if (!j) return;
        if (t.over && (otherUnit(h) || col(j).some(notRupees))) out.push(`${name}: "All amounts in ₹" stands over "${h}", which is not in rupees (${col(j).find(notRupees) ?? h})`);
        if (!t.over && !/\([^()]*\)$/.test(h) && col(j).some(bareAmount)) out.push(`${name}: "${h}" holds amounts (${col(j).find(bareAmount)}) and nothing says what they are in`);
      });
      if ((html.match(/class="swipe"/g) ?? []).length !== 1 || (html.match(/data-tbl/g) ?? []).length !== 1) out.push(`${name}: not one frame and one line to say it goes on sideways`);
    }
    expect(tables.length).toBeGreaterThan(100);
    // The rule has both kinds to hold: SWP's table is one that mixes rupees with a share and a time.
    expect(mixed).toBeGreaterThanOrEqual(8);
    const swp = read(tables.find(([name]) => name === 'swp-calculator quick')![1]);
    expect(swp.over).toBe(false);
    expect(swp.heads.at(-1)).toMatch(/^Balance after \d+ years \(₹\)$/);
    // A figure stays with its unit when a cell wraps: "44 years" and "1 month", never "44 years 1" and "month".
    expect(tables.find(([name]) => name === 'swp-calculator quick')![1]).toContain('>44&nbsp;years 1&nbsp;month<');
    expect(tables.find(([name]) => name === 'sip-calculator quick')![1]).toContain('<button type="button">5&nbsp;years</button>');
    expect(out).toEqual([]);
  });
  it('names every ready case whole in its first column: the figure with its unit, as the box it sets would say it', () => {
    const out: string[] = [], seen = new Set<string>();
    let withTable = 0;
    for (const s of SPECS) {
      const v = def(s), q = s.quick?.(v);
      if (!q) continue;
      withTable++;
      const t = read(quickHtml(q, v)), kinds = new Map(s.fields.map((f) => [f.id, f.kind]));
      if (/\([^()]*\)$/.test(t.heads[0]!)) out.push(`${s.slug}: the first heading, "${t.heads[0]}", holds a unit its cells should say`);
      q.rows.forEach((row, i) => {
        const label = t.rows[i]![0]!;
        if (label !== row.cells[0]) out.push(`${s.slug}: "${row.cells[0]}" is drawn as "${label}"`);
        if (!/[^\d\s,.−-]/.test(label)) out.push(`${s.slug}: the ready case "${label}" is a bare figure`);
        for (const [id, x] of Object.entries(row.set ?? {})) {
          const kind = kinds.get(id)!, want = kind === 'rupees' ? /₹/ : kind === 'percent' ? /%/ : kind === 'years' ? /year/i : kind === 'months' ? /month|year/i : /./;
          seen.add(kind);
          // A row may be named for what it stands for ("Minimum due only", a markup of "10%" that sets a price); one named
          // by the very figure it puts in the box says that box's unit.
          if (label.replace(/[^\d.]/g, '') === String(x) && !want.test(label)) out.push(`${s.slug}: the ready case "${label}" sets ${id} (${kind}) without saying its unit`);
        }
      });
    }
    expect(withTable).toBeGreaterThanOrEqual(80);
    for (const kind of ['rupees', 'percent', 'years']) expect(seen.has(kind), kind).toBe(true);
    expect(out).toEqual([]);
  });
  it('marks a table of five columns or more, which draws in further on a phone', () => {
    for (const [name, html, head] of tables) expect(/<table class="[^"]*\bmany\b/.test(html), name).toBe(head.length > 4);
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
  it('reads a year out on one line for a phone: the year, and what each part of its bar stands for', () => {
    const wrong: string[] = [];
    let seen = 0;
    for (const s of SPECS) {
      const y = def(s).years;
      if (!y) continue;
      y.rows.forEach((row, i) => {
        const line = readoutHtml(y, i).match(/<p class="at">(.*?)<\/p>/)?.[1] ?? '', said = [...line.matchAll(/<\/i>([^<]*)<\/span>/g)].map((m) => m[1]!.replace(/\u00a0/g, ' '));
        // Read back from its letters, each amount is the part's own to the last place shown: half a hundredth of a crore or a lakh, or half a rupee.
        const near = (t: string, x: number) => { const of = /crore/.test(t) ? 1e7 : /lakh/.test(t) ? 1e5 : 1; return Math.abs((/^−/.test(t) ? -1 : 1) * Number(t.replace(/[^\d.]/g, '')) * of - x) <= (of === 1 ? 0.5 : of / 200) + 1; };
        if (!line.startsWith(`<strong>${y.head[0]} ${row.label}</strong>`) || said.length !== y.partLabels.length || !said.every((t, k) => near(t, row.parts[k]!))) wrong.push(`${s.slug} ${row.label}: ${line}`);
        seen++;
      });
    }
    expect(seen).toBeGreaterThan(300);
    expect(wrong).toEqual([]);
  });
  it('points out the year the money runs out on the withdrawal page, and reads that year out first', () => {
    const swp = SPECS.find((s) => s.slug === 'swp-calculator')!;
    const r = def(swp), y = r.years!;
    expect(marked(y)).toEqual({ row: y.rows.length - 1, note: `Corpus runs out in year ${y.rows.length}`, tone: 'bad' });
    expect(chartHtml(r)).toContain(`<b>Year ${y.rows.length}</b>`);
    // A plan that lasts has no such year; its balance may still rise and fall, and then the highest year is pointed out.
    const lasts = swp.compute({ corpus: 20000000, monthly: 50000, rate: 8, years: 25, rise: 6 });
    expect(lasts.years!.mark).toBeUndefined();
  });
});

describe('the menus in the header', () => {
  it('hold every calculator of their family once, each with a few words that fit one line', async () => {
    const { MENUS } = await import('../src/data/menus'); const { ORDER, inGroup } = await import('../src/kit/registry');
    for (const g of ORDER) {
      const items = MENUS[g].columns.flatMap((c) => c.items);
      expect(items.map(([slug]) => slug).sort(), g).toEqual(inGroup(g).map((s) => s.slug).sort());
      for (const [slug, says] of items) expect(says.length, slug).toBeLessThanOrEqual(38);
    }
  });
});
