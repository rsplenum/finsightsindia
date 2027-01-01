// The guides (src/guides): what they print is worked here a second time, by other means than the engine's, and read against what the
// tables say; their quotations are those of engine/data/guide-rules.json; and their words keep to the rules of the site.
import { describe, expect, it } from 'vitest';
import RULES from '../engine/data/guide-rules.json';
import GOLD from '../engine/data/gold-loan.json';
import { GUIDES, guidesFor } from '../src/guides';
import { blockHtml, tableHtml } from '../src/guides/kit';
import type { Guide, GuideTable } from '../src/guides';
import { SPECS, TOOLS, bySlug, defaults, worked } from '../src/kit/registry';
import { calculatorPage, guidePage, guidesHub, maker, plain, updated } from '../src/kit/schema';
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
    for (const q of quoted) { expect(kept).toContain(q.words); expect(Object.keys(RULES.documents)).toContain(q.doc); expect(q.where).toMatch(/paragraph|section|rule|question/); }
  });
  it('a table of figures stands to the right, one of words to the left, and says its rupees once', () => {
    const t = tableHtml({ caption: 'x', head: ['Salary', 'Tax (₹)', 'Share', 'Rule'], rows: [['₹1 lakh', '1,00,000', '5%', 'a rule'], ['₹2 lakh', '0', '6%', 'b']] });
    expect(t).toContain('<th scope="col" class="num">Tax&nbsp;(₹)</th>'); expect(t).toContain('<td>a rule</td>'); expect(t).toContain('<th scope="row">₹1 lakh</th>');
    expect(() => tableHtml({ caption: 'x', head: ['a', 'b'], rows: [['1']] })).toThrow();
  });
});

describe('what search engines and the search box are told', () => {
  it('an Article by the site with its reviewer, its questions and its sources as the page shows them', () => {
    for (const g of GUIDES) {
      const nodes = guidePage(g) as Record<string, any>[];
      expect(nodes.map((n) => n['@type'])).toEqual(['Article', 'BreadcrumbList', 'FAQPage']);
      expect(nodes[0]!.author['@type']).toBe('Organization'); expect(nodes[0]!.citation).toHaveLength(g.sources.length);
      expect(nodes[2]!.mainEntity.map((q: any) => q.name)).toEqual(g.faqs.map((f) => f.q));
      // The reviewer is named once, by name and by the place on About that says who they are; the credential stays there.
      expect(nodes[0]!.mainEntityOfPage).toMatchObject({ lastReviewed: g.checked, reviewedBy: { '@type': 'Person', '@id': `${SITE.url}/about/#${SITE.maker.id}`, name: SITE.maker.name } });
      expect(JSON.stringify(nodes).split(SITE.maker.name)).toHaveLength(2); expect(JSON.stringify(nodes)).not.toContain(SITE.maker.credential);
      expect(g.published <= g.checked && g.checked <= nodes[0]!.dateModified, g.slug).toBe(true);
    }
    expect(JSON.stringify(guidesHub('a', 'b', GUIDES))).toContain('"numberOfItems":10');
  });
  it('the reviewer of all ten guides is the Person on About, each is dated as its page prints, and no calculator names them', () => {
    const { '@type': type, '@id': id, name, url } = maker();
    expect({ type, id, name, url }).toEqual({ type: 'Person', id: 'https://arthametic.com/about/#rahul-sharma', name: SITE.maker.name, url: 'https://arthametic.com/about/' });
    expect(GUIDES).toHaveLength(10);
    for (const g of GUIDES) {
      const a = guidePage(g)[0] as Record<string, any>;
      // schema.org has `reviewedBy` on a WebPage alone, so it stands on the article's page. The page prints `updated(g)` too; scripts/audit-aio.mjs compares the two as built.
      expect(a.reviewedBy, g.slug).toBeUndefined(); expect(a.mainEntityOfPage.reviewedBy, g.slug).toEqual({ '@type': type, '@id': id, name, url });
      expect(a.dateModified, g.slug).toBe(updated(g)); expect(a.dateModified).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(a.mainEntityOfPage['@id']).toBe(a.url); expect([a.headline, a.description, a.datePublished]).toEqual([g.h1, g.description, g.published]);
    }
    for (const s of SPECS) expect(JSON.stringify([calculatorPage(s, s.description(worked(s)), wordsOf(s).faqs, s.under ? bySlug(s.under) : undefined), wordsOf(s)]), s.slug).not.toMatch(/Rahul|reviewedBy|about\/#/);
  });
  it('a guide is found by its subject, and never stands before the calculator someone asked for', () => {
    const calcs = searchIndex(), all = [...calcs, ...guideIndex()], moved = [...TOOLS.flatMap((s) => [s.name, ...(WORDS[s.slug]?.also ?? [])])].filter((q) => find(all, q)[0]!.s !== find(calcs, q)[0]!.s);
    expect(moved).toEqual([]);
    for (const [q, part] of [['gold loan rules', 'rbi-gold'], ['marginal relief', 'tax-regime'], ['rent to parents', 'hra'], ['small savings interest rate', 'small-savings'], ['key fact statement', 'flat-rate'], ['loan protection insurance', 'compare-loan-offers'], ['mpbf', 'working-capital'], ['home loan ltv', 'home-loan-ltv'], ['save tax 30 lakh', 'save-tax'], ['employer nps', 'save-tax'], ['life insurance return', 'insurance-policy-return'], ['trop return', 'insurance-policy-return']]) expect(find(all, q!).slice(0, 3).map((e) => e.s).join(), q).toContain(part);
  });
});

// ── The figures, worked again ──
describe('how to compare loan offers', () => {
  const g = guide('compare-loan-offers'), L = 4000000, n = 240, emiOf = (p: number, r: number) => { const i = r / 1200; return (p * i) / (1 - (1 + i) ** -n); };
  /** Interest paid by month k, as a plain running balance on the EMI raised to the next rupee, as a bank collects it. */
  const interest = (p: number, r: number, k: number) => { let b = p, s = 0; for (let m = 0; m < k; m++) { const x = (b * r) / 1200; s += x; b -= Math.ceil(emiOf(p, r)) - x; } return s; };
  const left = (p: number, r: number, k: number) => { let b = p; for (let m = 0; m < k; m++) b -= emiOf(p, r) - (b * r) / 1200; return b; };
  /** The yearly rate by halving: k EMIs and what then clears the loan, against the money received. */
  const apr = (net: number, r: number, k: number) => { let lo = 0, hi = 0.05; for (let j = 0; j < 200; j++) { const i = (lo + hi) / 2; let worth = Math.max(0, left(L, r, k)) / (1 + i) ** k; for (let m = 1; m <= k; m++) worth += emiOf(L, r) / (1 + i) ** m; if (worth > net) lo = i; else hi = i; } return lo * 1200; };
  it('the two offers: charges, EMI, interest, cost and APR', () => {
    const rows = Object.fromEntries(table(g, 'Two offers on').rows.map((r) => [r[0]!, r.slice(1)]));
    expect(rows['Total charges']).toEqual(['₹48,600', '₹5,000']); // 20,000 + 18% of it + 25,000, and 5,000
    [[8.45, 48600], [8.65, 5000]].forEach(([r, fees], i) => {
      expect(num(rows.EMI![i]!)).toBe(Math.ceil(emiOf(L, r!)));
      expect(Math.abs(num(rows['Total interest']![i]!) - interest(L, r!, n))).toBeLessThan(130); // each EMI is rounded to the rupee, over 240 of them
      expect(num(rows['Total cost of credit']![i]!)).toBe(num(rows['Total interest']![i]!) + fees!);
      near(rows['True APR']![i]!, apr(L - fees!, r!, n));
    });
  });
  it('a premium in the APR, and one added to the loan', () => {
    for (const r of table(g, 'single insurance premium').rows) { const p = r[0] === 'No policy' ? 0 : num(r[0]!); expect(num(r[2]!)).toBe(23600 + p); near(r[1]!, apr(L - 23600 - p, 8.45, n)); }
    const rise = Math.ceil(emiOf(L + 100000, 8.45)) - Math.ceil(emiOf(L, 8.45)), more = (emiOf(100000, 8.45) * n) - 100000, said = body(g);
    expect(said).toContain(`the EMI rises by ₹${rise} per month`);
    const printed = num(said.match(/that is (₹[\d,]+) of interest on top/)![1]!); expect(Math.abs(printed - more)).toBeLessThan(200);
    expect(num(said.match(/policy costs (₹[\d,]+) in all/)![1]!)).toBe(100000 + printed);
  });
  it('RBI’s illustration, and one fee on a short loan and on a long one', () => {
    const pays = (net: number, emi: number, k: number) => { let lo = 0, hi = 0.05; for (let j = 0; j < 200; j++) { const i = (lo + hi) / 2; let worth = 0; for (let m = 1; m <= k; m++) worth += emi / (1 + i) ** m; if (worth > net) lo = i; else hi = i; } return lo * 1200; }, over = (p: number, r: number, k: number) => (p * r) / 1200 / (1 - (1 + r / 1200) ** -k), said = body(g);
    expect(pays(19600, over(20000, 15, 24), 24).toFixed(2)).toBe('17.07'); expect(said).toContain('The borrower receives ₹19,600 and pays ₹970 per month, so the APR is 17.07%');
    const rows = table(g, 'processing fee on three loans').rows;
    [[500000, 11, 36], [1000000, 9, 60], [4000000, 8.45, 240]].forEach(([p, r, k], i) => { const worked = pays(p! * (1 - 0.02 * 1.18), over(p!, r!, k!), k!); expect(num(rows[i]![1]!)).toBe(p! * 0.0236); near(rows[i]![3]!, worked); expect(Math.abs(num(rows[i]![4]!) - (worked - r!))).toBeLessThan(0.0051); });
  });
  it('the cost by the year the loan is closed, the cheaper offer, and where the two meet', () => {
    for (const r of table(g, 'year the loan is closed').rows) {
      const k = parseInt(r[0]!) * 12, a = 48600 + interest(L, 8.45, k), b = 5000 + interest(L, 8.65, k);
      expect(Math.abs(num(r[1]!) - a)).toBeLessThan(130); expect(Math.abs(num(r[2]!) - b)).toBeLessThan(130); expect(r[3]).toBe(a < b ? 'Offer A' : 'Offer B');
      near(r[4]!, apr(L - 48600, 8.45, k));
    }
    let k = 1; while (48600 + interest(L, 8.45, k) >= 5000 + interest(L, 8.65, k)) k++;
    expect(k).toBe(66); expect(body(g)).toMatch(/becomes cheaper after 5 (?:yr|years) 6 (?:mo|months)\b/);
  });
});
describe('working capital and the cash cycle', () => {
  const g = guide('working-capital'), S = 2e7, C = 1.4e7, need = (s: number, c: number) => (45 * c + 60 * s - 30 * c) / 365;
  it('the balances behind the days, and the working capital they come to', () => {
    for (const r of table(g, 'day count is worked out').rows) { const [bal, day] = r[3]!.split(' ÷ ').map(num); expect(Math.round(bal! / day!)).toBe(Number(r[4])); }
    expect(Math.abs(need(S, C) - 3863013)).toBeLessThan(2); expect(body(g)).toContain('₹38,63,013'); // 15 days of 1.4 crore and 60 of 2 crore
  });
  it('growth against profit, and the growth that takes all of it', () => {
    for (const r of table(g, 'against the year').rows) { const p = parseInt(r[0]!) / 100, more = need(S, C) * p, profit = S * (1 + p) * 0.05; near(r[1]!, more, 4); near(r[2]!, profit); expect(num(r[3]!.replace('−', '-')), r[0]).toBe(num(r[2]!) - num(r[1]!)); }
    const p = 1e6 / (need(S, C) - 1e6); expect(need(S, C) * p).toBeCloseTo(1e6 * (1 + p), 0); expect(body(g)).toContain(`At about ${Math.round(p * 100)}% growth`);
  });
  it('the four ways a bank or an owner measures it', () => {
    const [cycle, norm, power, mpbf] = table(g, 'under four methods').rows.map((r) => num(r[2]!));
    expect(norm).toBe(4000000); near(String(cycle), need(S, C), 4); near(String(power), need(S, C) * 0.75, 4); near(String(mpbf), ((45 * C + 60 * S) / 365) * 0.75 - (30 * C) / 365, 4);
  });
  it('what ten days are worth, the shorter cycle and the price of a discount', () => {
    const t = table(g, '10-day change').rows.map((r) => num(r[1]!)); near(String(t[0]), S * 10 / 365, 4); near(String(t[1]), C * 10 / 365, 4); expect(t[2]).toBe(t[1]);
    const now = (40 * C + 50 * S - 35 * C) / 365, said = body(g); expect(said).toContain('from 75 days to 55'); near(said.match(/working capital from ₹[\d,]+ to (₹[\d,]+)\./)![1]!, now, 4);
    expect(said).toContain(`Over a year that comes to about ${Math.round((1 / 99) * (365 / 30) * 100)}%`);
  });
});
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

describe('saving tax on a salary', () => {
  const g = guide('save-tax'), said = body(g);
  /** The same hand-made slabs with the surcharge of 10% above ₹50 lakh of taxable income; ₹1 crore of salary is ₹99.25 lakh, below the next line. */
  const full = (regime: 'new' | 'old', salary: number, off = 0) => { const taxable = salary - off - (regime === 'new' ? 75000 : 50000); if (taxable <= 5e6) return regime === 'old' ? tax('old', salary, off) : tax('new', salary - off);
    const base = (x: number) => (regime === 'new' ? 300000 + (x - 24e5) * 0.3 : 112500 + (x - 10e5) * 0.3); return Math.round((Math.min(base(taxable) * 1.1, base(5e6) + taxable - 5e6) * 1.04) / 10) * 10; };
  it('new-regime tax, what the employer’s 14% saves at a basic of 40% and 50%, and the old-regime deductions that match it', () => {
    const rows = table(g, 'what reduces it').rows; expect(rows.map((r) => num(r[0]!))).toEqual([12e5, 15e5, 20e5, 30e5, 50e5, 1e7]);
    for (const [name, now, low, high, need] of rows as [string, string, string, string, string][]) {
      const s = num(name); expect(num(now)).toBe(full('new', s)); expect(num(low)).toBe(full('new', s) - full('new', s - 0.14 * 0.4 * s)); expect(num(high)).toBe(full('new', s) - full('new', s - 0.14 * 0.5 * s));
      if (s === 12e5) { expect(need).toBe('No amount'); expect(tax('new', s)).toBe(0); continue; }
      expect(full('old', s, num(need))).toBeLessThanOrEqual(full('new', s) + 20); expect(full('old', s, num(need) - 200)).toBeGreaterThan(full('new', s));
    }
    // The least that anyone would check on paper: ₹2.1 lakh at 30% and 4% cess; ₹7 lakh at 30%, 10% and 4%.
    expect(num(rows[3]![3]!)).toBe(210000 * 0.3 * 1.04); expect(num(rows[5]![3]!)).toBe(Math.round((700000 * 0.3 * 1.1 * 1.04) / 10) * 10);
  });
  it('the ₹30 lakh case and the ₹1 crore question, to the rupee', () => { for (const x of ['falls from ₹4,75,800 to ₹4,10,280', 'You save ₹65,520 in tax', 'falls by ₹1,44,480 for the year']) expect(said).toContain(x); expect(g.faqs.find((f) => /1 crore/.test(f.q))!.a).toContain(`₹${full('new', 1e7).toLocaleString('en-IN')}`); });
  it('just above ₹12.75 lakh: the tax with and without, the fall in pay, and where the tax stops being nil', () => {
    for (const r of table(g, 'Employer NPS at').rows) { const s = num(r[0]!), nps = 0.07 * s; expect(num(r[1]!)).toBe(tax('new', s)); expect(num(r[2]!)).toBe(Math.round(nps)); expect(num(r[3]!)).toBe(tax('new', s - nps)); expect(num(r[4]!)).toBe(Math.round(nps) - tax('new', s) + tax('new', s - nps)); }
    // ₹12.75 lakh ÷ (1 − 7%) is ₹13,70,968; ÷ (1 − 5.6%) it is ₹13,50,636.
    expect(said).toContain('up to a salary of about ₹13.7 lakh if basic pay is 50% of it, and about ₹13.5 lakh if it is 40%'); expect(tax('new', 13.7e5 * 0.93)).toBe(0); expect(tax('new', 13.72e5 * 0.93)).toBeGreaterThan(0); expect(tax('new', 13.5e5 * 0.944)).toBe(0); expect(tax('new', 13.52e5 * 0.944)).toBeGreaterThan(0);
  });
  it('the ₹7.5 lakh ceiling, and what is left of the saving above it', () => {
    for (const r of table(g, 'Employer contributions').rows) { const basic = num(r[0]!) / 2; expect(num(r[1]!)).toBe(basic * 0.12); expect(num(r[2]!)).toBe(Math.round(basic * 0.14)); expect(num(r[3]!)).toBe(Math.round(basic * 0.26)); expect(num(r[4]!)).toBe(Math.max(0, Math.round(basic * 0.26) - 750000)); }
    expect(said).toContain(`NPS saves ₹${(full('new', 1e7) - full('new', 1e7 - 700000 + 550000)).toLocaleString('en-IN')} instead of`); expect(Math.floor(750000 / 0.26 / 1000)).toBe(2884); expect(said).toContain('₹28.84 lakh per year'); expect(said).toContain('its share is ₹36,000 per year');
  });
});
/** A yearly return by halving: a premium at the start of each of `pays` years, and what comes back at the end of the years named. */
const back = (premium: number, pays: number, comes: Record<number, number>) => { let lo = -0.5, hi = 0.5; for (let j = 0; j < 200; j++) { const i = (lo + hi) / 2; let v = 0; for (let k = 0; k < pays; k++) v -= premium / (1 + i) ** k; for (const [y, c] of Object.entries(comes)) v += c / (1 + i) ** Number(y); if (v > 0) lo = i; else hi = i; } return lo * 100; };
const pot = (yearly: number, pct: number, years: number) => { let b = 0; for (let k = 0; k < years; k++) b = (b + yearly) * (1 + pct / 100); return b; };
describe('the return on a life insurance policy', () => {
  const g = guide('life-insurance'), said = body(g), DEPOSIT = (((1 + 0.075 / 4) ** 4 - 1) * 100) * (1 - 0.312);
  // Income-tax Act, 2025, section 92(2): clause (l), the letter after k, is a life insurance payout (rule 59 of the 2026 Rules is headed by it); clause (i) is
  // interest on compensation. The two look alike in some letters, and some copies of the Act on other sites print one for the other. Section 67(5), with rule 49, is the ULIP.
  it('cites clause (l) of section 92(2) for the taxable gain, never clause (i), and section 67(5) for a ULIP', () => {
    const wrong = /92\s*\(2\)\s*\((?:i|I|1)\)/, tax = JSON.stringify(g.sections.find((s) => s.id === 'tax'));
    expect(RULES.life.taxed.where).toBe('section 92(2)(l)'); expect(RULES.life.taxedUnitLinked.where).toBe('section 67(5)');
    expect(tax.match(/section 92\(2\)\(l\)/g)).toHaveLength(2); // the sentence, and the line under the quotation
    expect(plain(body(g))).toContain('The gain on a taxable ULIP is taxed as a capital gain under section 67(5).');
    for (const x of GUIDES) expect(JSON.stringify(x), x.slug).not.toMatch(wrong);
    for (const s of SPECS) expect(JSON.stringify([s.compute(defaults(s)), s.conventions, s.sources, wordsOf(s)]), s.slug).not.toMatch(wrong);
    expect(JSON.stringify(RULES)).not.toMatch(wrong);
  });
  it('the same doubling, by how it is paid; once is the twentieth root of two', () => {
    for (const r of table(g, 'received at the end of year 20').rows) { const n = /One/.test(r[0]!) ? 1 : parseInt(r[0]!); expect(num(r[1]!)).toBe(1e6 / n); near(r[2]!, back(1e6 / n, n, { 20: 2e6 })); }
    near('3.53%', (2 ** (1 / 20) - 1) * 100); expect(said).toContain('has grown by 3.53% per year');
  });
  it('the endowment policy against PPF and a taxed deposit', () => {
    const [policy, ppf, fd] = table(g, '₹50,000 per year for 20 years').rows; near(policy![1]!, back(50000, 20, { 20: 1840000 })); expect(num(policy![2]!)).toBe(1000000 + 42 * 1000 * 20);
    expect(Math.abs(num(ppf![2]!) - pot(47000, 7.1, 20))).toBeLessThan(2); near(fd![1]!, DEPOSIT); expect(Math.abs(num(fd![2]!) - pot(47000, DEPOSIT, 20))).toBeLessThan(2);
    near(said.match(/investment earns above ([\d.]+%) per year after tax/)![1]!, back(47000, 20, { 20: 1840000 }));
  });
  it('the money-back policy, and the same money all at the end', () => {
    const rows = table(g, 'money-back policy').rows, sum = (j: number) => rows.slice(0, -1).reduce((s, r) => s + num(r[j]!), 0); expect(sum(1)).toBe(num(rows.at(-1)![1]!)); expect(sum(2)).toBe(num(rows.at(-1)![2]!)); expect(sum(2)).toBe(200000 * 3 + 400000 + 38 * 1000 * 20);
    near(said.match(/The IRR is ([\d.]+%) per year\. If the same/)![1]!, back(65000, 20, { 5: 200000, 10: 200000, 15: 200000, 20: 1160000 })); near(said.match(/only at the end, the IRR would be ([\d.]+%)/)![1]!, back(65000, 20, { 20: 1760000 }));
  });
  it('return of premium: the extra ₹13,000 per year', () => {
    const [plan, fd, ppf] = table(g, 'The extra').rows; expect(num(plan![2]!)).toBe(25000 * 30); near(plan![1]!, back(13000, 30, { 30: 750000 }));
    expect(Math.abs(num(fd![2]!) - pot(13000, DEPOSIT, 30))).toBeLessThan(2); expect(Math.abs(num(ppf![2]!) - pot(13000, 7.1, 30))).toBeLessThan(2);
  });
  it('the limits of Schedule II as the Act prints them, the deduction at source, and the return after tax', () => {
    // Read by hand in the Act: 20% to March 2012, 10% after it; ₹2.5 lakh a year for a ULIP from February 2021, ₹5 lakh for any other policy from April 2023; 2% above ₹1 lakh.
    expect(table(g, 'Premium limits').rows.map((r) => r.slice(1))).toEqual([['Up to 20%', 'No limit'], ['Up to 10%', 'No limit'], ['Up to 10%', 'Up to ₹5 lakh'], ['Up to 10%', 'Up to ₹2.5 lakh']]);
    expect(said).toContain('above ₹1 lakh, the insurer deducts TDS at 2% of the gain'); expect(said).toContain('The insurer deducts ₹10,000.'); expect(said).toContain('₹1,56,000');
    near(said.match(/from 3\.53% to ([\d.]+%) per year/)![1]!, ((844000 / 500000) ** (1 / 20) - 1) * 100);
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
