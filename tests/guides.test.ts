// The guides (src/guides): what they print is worked here a second time, by other means than the engine's, and read against what the
// tables say; their quotations are those of engine/data/guide-rules.json; and their words keep to the rules of the site.
import { describe, expect, it } from 'vitest';
import RULES from '../engine/data/guide-rules.json';
import GOLD from '../engine/data/gold-loan.json';
import { GUIDES, guidesFor } from '../src/guides';
import { blockHtml, tableHtml } from '../src/guides/kit';
import type { Guide, GuideTable } from '../src/guides';
import { SPECS, TOOLS, bySlug, defaults } from '../src/kit/registry';
import { guidePage, guidesHub, plain } from '../src/kit/schema';
import { MOST_IN_ONE, piecesOf } from '../src/kit/summary';
import { find } from '../src/kit/search';
import { guideIndex, searchIndex } from '../src/kit/search-index';
import { WORDS } from '../src/kit/search-words';
import { SITE } from '../src/kit/site';
import { PRIMARY } from '../src/kit/sources';
import { wordsOf } from '../src/words';

const guide = (slug: string) => GUIDES.find((g) => g.slug.includes(slug))!;
const tables = (g: Guide) => g.sections.flatMap((s) => s.blocks).flatMap((b) => (typeof b !== 'string' && 'table' in b ? [b.table] : []));
const table = (g: Guide, name: string): GuideTable => { const t = tables(g).filter((t) => t.caption.includes(name)); if (t.length !== 1) throw new Error(`${t.length} tables named ${name}`); return t[0]!; };
const parted = (html: string) => plain(html.replace(/<\/(p|li|td|th|caption|h2)>/g, ' '));
const body = (g: Guide) => [g.summary, ...g.sections.flatMap((s) => [s.h2, ...s.blocks.map((b) => parted(blockHtml(b)))]), ...g.faqs.flatMap((f) => [f.q, plain(f.a)])].join(' ');
const count = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
/** A printed figure as a number: "₹13.45 lakh", "4,59,983", "12.90%", "₹1.5 crore", "Nil". */
const num = (s: string) => (/^(Nil|0)$/.test(s) ? 0 : Number(s.replace(/[₹,%]/g, '').replace(/ (lakh|crore).*/, '')) * (/crore/.test(s) ? 1e7 : /lakh/.test(s) ? 1e5 : 1));
/** The same to the last place printed: "₹57.82 lakh" is right for anything that rounds to it. */
const near = (shown: string, worked: number, unit = /crore/.test(shown) ? 1e5 : /lakh/.test(shown) ? 1e3 : /%/.test(shown) ? 0.01 : 1) => expect(Math.abs(num(shown) - worked), `${shown} is not ${worked}`).toBeLessThanOrEqual(unit * 0.501);

describe('what every guide keeps to', () => {
  it.each(GUIDES.map((g) => [g.slug, g] as const))('%s', (_, g) => {
    expect(g.title.length).toBeLessThanOrEqual(65);
    expect(g.description.length).toBeGreaterThanOrEqual(90); expect(g.description.length).toBeLessThanOrEqual(160);
    // No limit on the whole of a guide or its summary: only on one paragraph, bullet or step, which a phone must show without a wall of words.
    const pieces = [...piecesOf(g.summary), ...g.sections.flatMap((s) => s.blocks).flatMap((b) => [...blockHtml(b).matchAll(/<(p|li)>([\s\S]*?)<\/\1>/g)].map((m) => plain(m[2]!))), ...g.faqs.map((f) => plain(f.a))];
    expect(pieces.filter((p) => count(p) > MOST_IN_ONE)).toEqual([]);
    expect(tables(g).length).toBeGreaterThanOrEqual(2);
    expect(g.faqs.length).toBeGreaterThanOrEqual(4);
    for (const f of g.faqs) { const n = plain(f.a).split(' ').length; expect(n >= 30 && n <= MOST_IN_ONE, `${f.q}: ${n} words`).toBe(true); }
    expect(new Set(g.sections.map((s) => s.id)).size).toBe(g.sections.length);
    for (const slug of g.related) { expect(bySlug(slug), slug).toBeDefined(); expect(guidesFor(slug)).toContain(g); }
    // Every document it cites is one of those listed on "How we check".
    for (const s of g.sources) expect(PRIMARY.flatMap((p) => p.docs).map((d) => d.href), s.label).toContain(s.href);
    const said = body(g);
    expect(said).not.toMatch(/what it rests on|owns the question|in the boxes|\bcan carry\b|\bcarries a\b|another tenth|line by line|how this is worked|the least of the three|first principles|in short\b|\bdelve|\bcrucial|\bseamless|\bnavigat|\bempower|\bunlock|\brobust|\bleverage|\bcomprehensive|\bmoreover|\bfurthermore|it.s important to note|when it comes to|in conclusion/i);
    expect(said).not.toMatch(/undefined|\bNaN\b|Infinity/);
    expect(said).not.toContain(SITE.maker.name);
    expect(said).not.toContain('—');
  });
  it('no title, description, summary or question is said twice, on a guide or on a calculator', () => {
    const asked = SPECS.filter((s) => !s.under).flatMap((s) => wordsOf(s).faqs.map((f) => f.q));
    for (const list of [GUIDES.map((g) => g.title), GUIDES.map((g) => g.description), GUIDES.map((g) => g.summary), [...asked, ...GUIDES.flatMap((g) => g.faqs.map((f) => f.q))], [...GUIDES.map((g) => g.title), ...TOOLS.map((s) => s.title(s.compute(defaults(s))))]])
      expect(list.filter((x, i) => list.indexOf(x) !== i)).toEqual([]);
  });
  it('a quotation is the source’s own words, from the data file', () => {
    const kept: string[] = []; (function walk(x: unknown) { if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k === 'words') kept.push(v as string); else walk(v); })(RULES);
    const quoted = GUIDES.flatMap((g) => g.sections.flatMap((s) => s.blocks)).flatMap((b) => (typeof b !== 'string' && 'quote' in b ? [b.quote] : []));
    expect(quoted.length).toBeGreaterThanOrEqual(6);
    for (const q of quoted) { expect(kept).toContain(q.words); expect(Object.keys(RULES.documents)).toContain(q.doc); expect(q.where).toMatch(/paragraph|section|rule/); }
  });
  it('a table of figures stands to the right, one of words to the left, and says its rupees once', () => {
    const t = tableHtml({ caption: 'x', head: ['Salary', 'Tax (₹)', 'Share', 'Rule'], rows: [['₹1 lakh', '1,00,000', '5%', 'a rule'], ['₹2 lakh', '0', '6%', 'b']] });
    expect(t).toContain('<th scope="col" class="num">Tax&nbsp;(₹)</th>'); expect(t).toContain('<td>a rule</td>'); expect(t).toContain('<th scope="row">₹1 lakh</th>');
    expect(() => tableHtml({ caption: 'x', head: ['a', 'b'], rows: [['1']] })).toThrow();
  });
});

describe('what search engines and the search box are told', () => {
  it('an Article by the site, its questions and its sources as the page shows them', () => {
    for (const g of GUIDES) {
      const nodes = guidePage(g) as Record<string, any>[];
      expect(nodes.map((n) => n['@type'])).toEqual(['Article', 'BreadcrumbList', 'FAQPage']);
      expect(nodes[0]!.author['@type']).toBe('Organization'); expect(nodes[0]!.citation).toHaveLength(g.sources.length);
      expect(nodes[2]!.mainEntity.map((q: any) => q.name)).toEqual(g.faqs.map((f) => f.q));
      expect(JSON.stringify(nodes)).not.toContain(SITE.maker.name);
    }
    expect(JSON.stringify(guidesHub('a', 'b', GUIDES))).toContain('"numberOfItems":6');
  });
  it('a guide is found by its subject, and never stands before the calculator someone asked for', () => {
    const calcs = searchIndex(), all = [...calcs, ...guideIndex()], moved = [...TOOLS.flatMap((s) => [s.name, ...(WORDS[s.slug]?.also ?? [])])].filter((q) => find(all, q)[0]!.s !== find(calcs, q)[0]!.s);
    expect(moved).toEqual([]);
    for (const [q, part] of [['gold loan rules', 'rbi-gold'], ['marginal relief', 'tax-regime'], ['rent to parents', 'hra'], ['small savings interest rate', 'small-savings'], ['key fact statement', 'flat-rate'], ['home loan ltv', 'home-loan-ltv']]) expect(find(all, q!).slice(0, 3).map((e) => e.s).join(), q).toContain(part);
  });
});

// ── The figures, worked again ──
/** Income tax by hand: the slabs of section 202 and of the Finance Act for the old regime, typed out here and not read from the data. */
function tax(regime: 'new' | 'old', salary: number, deductions = 0): number {
  const taxable = Math.max(0, Math.round((salary - (regime === 'new' ? 75000 : 50000 + deductions)) / 10) * 10);
  const steps = regime === 'new' ? [4e5, 8e5, 12e5, 16e5, 20e5, 24e5].map((from) => [from, 5] as const) : [[2.5e5, 5], [5e5, 15], [10e5, 10]] as const; // each step adds so many points above it
  let t = steps.reduce((s, [from, add]) => s + (Math.max(0, taxable - from) * add) / 100, 0);
  if (regime === 'new') t = taxable <= 12e5 ? 0 : Math.min(t, taxable - 12e5); else if (taxable <= 5e5) t = 0;
  return Math.round((t * 1.04) / 10) * 10;
}
describe('new vs old tax regime', () => {
  const g = guide('tax-regime');
  it('the tax above the rebate limit', () => { for (const r of table(g, 'just above the rebate').rows) expect(num(r[3]!)).toBe(tax('new', num(r[0]!))); });
  it('the deductions at which the regimes meet: a little less and the new regime is cheaper, that much and it is not', () => {
    for (const r of table(g, 'Break-even').rows) {
      const s = num(r[0]!), d = num(r[3]!);
      expect(num(r[1]!)).toBe(tax('new', s)); expect(num(r[2]!)).toBe(tax('old', s));
      expect(tax('old', s, d)).toBeLessThanOrEqual(tax('new', s) + 10); expect(tax('old', s, d - 200)).toBeGreaterThan(tax('new', s));
    }
  });
  it('the four steps to the break-even, each figure by hand', () => {
    // ₹24.75 lakh less ₹75,000 is ₹24 lakh: 20,000 + 40,000 + 60,000 + 80,000 + 1,00,000. Less ₹50,000 it is ₹24.25 lakh: 12,500 + 1,00,000 + 30% of 14.25 lakh.
    const said = body(g), fresh = 20000 + 40000 + 60000 + 80000 + 100000, old = 12500 + 100000 + 0.3 * 1425000, two = (n: number) => `₹${(n / 1e5).toFixed(2)} lakh`;
    expect([two(fresh), two(old), two(old - fresh), (old - fresh) / 30000]).toEqual(['₹3.00 lakh', '₹5.40 lakh', '₹2.40 lakh', 8]);
    for (const x of ['The old regime starts ₹2.40 lakh behind. Take a salary of ₹24.75 lakh.', 'the tax is ₹3.00 lakh. In the old regime, with no extra deductions (after its ₹50,000 standard deduction), the tax is ₹5.40 lakh, which is ₹2.40 lakh more', 'Every ₹1 lakh of deductions saves ₹30,000.', 'you need deductions of ₹8 lakh (8 × ₹30,000 = ₹2.40 lakh)', 'The gap stays at ₹2.40 lakh until the surcharge begins, above ₹50 lakh of taxable income']) expect(said).toContain(x);
    for (const s of [24.75e5, 30e5, 40e5, 50e5]) expect(tax('old', s) - tax('new', s)).toBe(249600); // ₹2.40 lakh and 4% cess
    // The question on marginal relief: ₹13 lakh less ₹75,000, taxed on the slabs and then held to the part above ₹12 lakh.
    const relief = g.faqs.find((f) => /marginal relief/.test(f.q))!.a;
    for (const x of ['₹12.25 lakh', `₹${(60000 + 0.15 * 25000).toLocaleString('en-IN')}`, '₹25,000', '₹26,000']) expect(relief).toContain(x);
  });
  it('the surcharge: fewer deductions just above ₹50 lakh, ₹1 crore and ₹2 crore of taxable income, far more above ₹5 crore', () => {
    // By hand: 30% slabs from the top down, then the surcharge, held at each line to the tax there and the income above it (Finance Bill, 2026, First Schedule, Paragraph F).
    const LINES = { new: [[5e6, 10], [1e7, 15], [2e7, 25]], old: [[5e6, 10], [1e7, 15], [2e7, 25], [5e7, 37]] } as const, base = (r: 'new' | 'old', x: number) => (r === 'new' ? 300000 + (x - 24e5) * 0.3 : 112500 + (x - 10e5) * 0.3);
    const full = (r: 'new' | 'old', x: number): number => {
      const i = LINES[r].filter(([at]) => x > at).length - 1; if (i < 0) return base(r, x);
      const [at, p] = LINES[r][i]!, before = i ? LINES[r][i - 1]![1] : 0;
      return Math.min(base(r, x) * (1 + p / 100), base(r, at) * (1 + before / 100) + x - at);
    };
    const need = (s: number) => { let d = 0; while (full('old', s - 50000 - d) > full('new', s - 75000)) d += 500; return d; }, said = body(g);
    for (const line of [5e6, 1e7, 2e7]) { near('₹8 lakh', need(line)); expect(need(line + 275000)).toBeLessThan(700000); near('₹8 lakh', need(line * 1.25)); }
    expect(need(5e7)).toBeLessThan(801000); expect(need(5.2e7)).toBeGreaterThan(1500000);
    expect(said).toContain('Just above ₹50 lakh, ₹1 crore and ₹2 crore of taxable income, you need less.'); expect(said).toContain('jumps to 37%, against 25% in the new');
    const [, low, , high] = [...said.match(/At a (₹54 lakh) salary, about (₹[\d.]+ lakh) is enough/)!.slice(1), ...said.match(/At a (₹6 crore) salary, it takes about (₹\d+ lakh)/)!.slice(1)];
    near(low!, need(54e5), 1e4); near(high!, need(6e7), 1e5);
  });
  it('the worked ₹15 lakh case and the flat stretch of CTC', () => {
    const said = body(g);
    for (const n of [tax('old', 15e5, 425000), tax('old', 15e5, 605000), tax('new', 15e5)]) expect(said).toContain(`₹${n.toLocaleString('en-IN')}`);
    // In-hand pay by hand: basic at half of CTC, 12% to the fund from each side, gratuity 15/26 of a month a year, ₹200 a month of professional tax.
    const hand = (ctc: number) => { const basic = ctc / 2, pf = basic * 0.12, grat = (basic / 12) * (15 / 26), gross = ctc - pf - grat; return (gross - pf - 2400 - tax('new', gross)) / 12; };
    const rows = table(g, 'In-hand pay').rows;
    for (const r of rows) expect(Math.abs(num(r[2]!) - hand(num(r[0]!))), r[0]).toBeLessThan(3);
    expect(hand(1440000)).toBeLessThan(hand(num(rows[0]![0]!)));
  });
});

describe('gold loans', () => {
  const g = guide('gold'), value = 50 * GOLD.price.perGram * (22 / 24);
  it('the three ways to repay, with the end amount inside the limit', () => {
    const [emi, interest, bullet] = table(g, '50 g of 22K').rows as [string[], string[], string[]], r = 0.095 / 12, cap = value * 0.8;
    expect(cap).toBeGreaterThan(250000); expect(cap).toBeLessThanOrEqual(500000);
    near(emi[1]!, cap, 3); near(interest[1]!, cap, 3); near(bullet[1]!, cap / 1.095, 3);
    near(emi[2]!, (num(emi[1]!) * r) / (1 - Math.pow(1 + r, -12)), 3); near(interest[2]!, num(interest[1]!) * r, 3);
    expect(num(bullet[3]!)).toBeLessThanOrEqual(Math.ceil(cap));
  });
  it('gold worth ₹6.5 lakh stops at ₹5 lakh: 75% of it is less, 80% of it is out of the band', () => {
    expect(650000 * 0.75).toBeLessThan(500000); expect(650000 * 0.8).toBeGreaterThan(500000); expect(body(g)).toContain('The most you can borrow is therefore ₹5 lakh');
  });
});

describe('home loans', () => {
  const g = guide('home-loan'), i = 0.0845 / 12, n = 240, perRupee = i / (1 - Math.pow(1 + i, -n));
  const ceiling = (v: number) => Math.max(...[[0.9, 30e5], [0.8, 75e5], [0.75, Infinity]].map(([p, top]) => Math.min(v * p!, top!)));
  it('the largest loan on a home, and the down payment, add up to its value as printed', () => {
    for (const r of table(g, 'by home value').rows) { const v = num(r[0]!); expect(num(r[1]!)).toBe(ceiling(v)); expect(num(r[1]!) + num(r[3]!)).toBe(v); near(r[2]!, (100 * ceiling(v)) / v, 0.1); }
  });
  it('the loan each income supports', () => {
    for (const r of table(g, 'by in-hand pay').rows) { const m = num(r[0]!); near(r[2]!, m / 2 / perRupee, 2100); near(r[3]!, (m / 2 - 10000) / perRupee, 2100); }
  });
  it('a transfer, month by month: when the smaller instalments have paid the costs, and what is left', () => {
    const emiAt = (pct: number) => (4e6 * (pct / 1200)) / (1 - Math.pow(1 + pct / 1200, -180));
    for (const r of table(g, 'of costs').rows) { const less = emiAt(9) - emiAt(num(r[0]!)); near(r[1]!, less, 2); expect(Math.abs(Number(r[2]!.replace('Month ', '')) - Math.ceil(25000 / less))).toBeLessThanOrEqual(1); near(r[3]!, less * 180 - 25000, 2000); }
  });
});

describe('house rent allowance', () => {
  const g = guide('hra'), worked = (rent: number, share: number) => Math.max(0, Math.min(3e5, rent * 12 - 6e4, 6e5 * share));
  it('at each rent, in the eight cities and elsewhere', () => { for (const r of table(g, 'Yearly exemption').rows) { expect(num(r[1]!)).toBe(worked(num(r[0]!), 0.5)); expect(num(r[2]!)).toBe(worked(num(r[0]!), 0.4)); } });
  it('what is still needed beside it, and the case it decides', () => {
    for (const r of table(g, 'needed to beat').rows) { const s = num(r[0]!), d = num(r[1]!); expect(d - num(r[2]!)).toBe(180000); expect(tax('old', s, d)).toBeLessThanOrEqual(tax('new', s) + 10); }
    expect(tax('old', 15e5, 375000)).toBeGreaterThan(tax('new', 15e5)); expect(tax('old', 15e5, 555000)).toBeLessThan(tax('new', 15e5));
    for (const d of [375000, 555000]) expect(body(g)).toContain(`₹${tax('old', 15e5, d).toLocaleString('en-IN')}`);
  });
  it('names the eight cities of rule 279 and no other place as one of them', () => {
    const [q] = g.faqs; for (const c of ['Mumbai', 'Kolkata', 'Delhi', 'Chennai', 'Hyderabad', 'Pune', 'Ahmedabad', 'Bengaluru']) expect(q!.a).toContain(c);
    expect(q!.a).not.toMatch(/Gurugram|Noida|Thane/);
  });
});

describe('post office schemes', () => {
  const g = guide('post-office'), rows = table(g, 'One deposit').rows, row = (n: string) => rows.find((r) => r[0]!.includes(n))!;
  it('one lakh in each, year by year', () => {
    let v = 1e5; for (let y = 0; y < 5; y++) v += Math.round(v * 0.077); near(row('NSC')[2]!, v, 2);
    expect(num(row('KVP')[2]!)).toBe(2e5);
    expect(num(row('SCSS')[3]!)).toBe(Math.round(1e5 * 0.082 / 4) * 20); expect(num(row('POMIS')[3]!)).toBe(Math.round(1e5 * 0.074 / 12) * 60);
    near(row('time deposit')[3]!, Math.round(1e5 * (Math.pow(1 + 0.075 / 4, 4) - 1)) * 5, 6);
  });
  it('the full yearly deposit in PPF and in Sukanya Samriddhi', () => {
    let p = 0; for (let y = 0; y < 15; y++) p = (p + 150000) * 1.071;
    let s = 0; for (let y = 0; y < 21; y++) s = (s + (y < 15 ? 150000 : 0)) * 1.082;
    const said = body(g); expect(said).toContain(`₹${(Math.round(p / 1000) / 100).toFixed(2)} lakh in 15 years`); expect(said).toContain(`₹${(Math.round(s / 1000) / 100).toFixed(2)} lakh: you deposit`);
  });
});

describe('flat rates and the APR', () => {
  const g = guide('flat-rate'), L = 5e5;
  /** The rate at which `pay` a month for n months is worth `got`, by halving. */
  const rate = (got: number, pay: number, n: number) => { let lo = 0, hi = 1; for (let k = 0; k < 200; k++) { const i = (lo + hi) / 2, pv = (pay * (1 - Math.pow(1 + i, -n))) / i; if (pv > got) lo = i; else hi = i; } return lo * 1200; };
  const emi = (pct: number, n: number) => (L * (pct / 1200)) / (1 - Math.pow(1 + pct / 1200, -n)), flat = (n: number) => (L * (1 + (0.1 * n) / 12)) / n, months = (r: string[]): number => parseInt(r[0]!) * 12;
  it('10% flat as a reducing rate, and about 1.8 times it from one to three years', () => {
    for (const r of table(g, 'flat equals').rows) { const n = months(r), got = rate(L, flat(n), n); near(r[1]!, got); near(r[2]!, (L * 0.1 * n) / 12 - (emi(10, n) * n - L), 40); if (n <= 36) expect(Math.abs(got / 10 - 1.8)).toBeLessThan(0.05); }
  });
  it('the APR of each term, and of the two offers', () => {
    for (const r of table(g, 'APR with').rows) { const n = months(r); near(r[1]!, rate(L - 11800, emi(10.5, n), n)); near(r[2]!, rate(L - 11800, flat(n), n)); }
    for (const r of table(g, 'Two offers').rows) { const n = months(r); near(r[1]!, rate(L * (1 - 0.03 * 1.18), emi(10.5, n), n)); near(r[2]!, rate(L * (1 - 0.01 * 1.18), emi(12, n), n)); }
  });
  it('RBI’s own illustration: ₹20,000 at 15% for 24 months with ₹400 of charges is 17.07%', () => {
    const pay = (20000 * 0.0125) / (1 - Math.pow(1.0125, -24)); expect(rate(19600, pay, 24)).toBeCloseTo(RULES.kfs.illustration.aprPct, 2); expect(Math.round(pay)).toBe(RULES.kfs.illustration.emi);
  });
});
