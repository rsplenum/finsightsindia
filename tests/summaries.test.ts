// The answer box of every page: the paragraph under "Summary" on a calculator, a worked salary page and a guide. It must make whole sense lifted off
// the page by a search engine: no step skipped, no paragraph too long for a phone (the whole has no limit), no word pointing at another part of the page, and no figure of an example. The standard is
// .claude/skills/plain-finance-copy/SKILL.md.
import { describe, expect, it } from 'vitest';
import { GUIDES } from '../src/guides';
import { SPECS, TOOLS, defaults } from '../src/kit/registry';
import { plain } from '../src/kit/schema';
import { MOST_IN_ONE, flatOf, partsOf, piecesOf, summaryHtml } from '../src/kit/summary';
import { wordsOf } from '../src/words';
import { SUMMARIES } from '../src/words/summaries';

const said = SPECS.map((s) => ({ s, raw: wordsOf(s).summary, text: flatOf(wordsOf(s).summary) }));
const guides = GUIDES.map((g) => ({ name: g.slug, raw: g.summary, text: plain(flatOf(g.summary)) }));
const all = [...said.map(({ s, raw, text }) => ({ name: s.slug, raw, text })), ...guides];
const tools = said.filter(({ s }) => !s.under);
const figures = (t: string) => t.match(/₹[\d,.]*\d(?: (?:lakh|crore))?|\d[\d,.]*%|\d[\d,.]*\d|\d/g) ?? [];

describe('every answer box stands alone', () => {
  it('there is one for each page, and no two are the same', () => {
    expect(Object.keys(SUMMARIES).sort()).toEqual(TOOLS.map((s) => s.slug).sort());
    expect(new Set(all.map((x) => x.text)).size).toBe(SPECS.length + GUIDES.length);
  });
  // The whole has no limit: a hard one made us cut the middle step of an explanation (the owner, 29-12-2026).
  it('no paragraph or bullet is over 75 words, so none is a wall on a phone', () => {
    expect(all.flatMap(({ name, raw }) => piecesOf(raw).map((x) => [name, x.split(/\s+/).length] as const)).filter(([, n]) => n > MOST_IN_ONE)).toEqual([]);
  });
  it('its parts are drawn as paragraphs and bullets, with a bullet\'s name set in bold', () => {
    const s = 'One lead.\n\n- Income: a share.\n- A plain one\n\nThe end.';
    expect(partsOf(s)).toEqual([{ p: 'One lead.' }, { list: ['Income: a share.', 'A plain one'] }, { p: 'The end.' }]);
    expect(summaryHtml(s, (x) => x)).toBe('<p>One lead.</p><ul><li><b>Income:</b> a share.</li><li>A plain one</li></ul><p>The end.</p>');
    expect(flatOf(s)).toBe('One lead. Income: a share. A plain one The end.');
  });
  it('in one list, every bullet opens with a name in bold or none does', () => {
    expect(all.filter(({ raw }) => partsOf(raw).some((x) => { if (!('list' in x)) return false; const bold = summaryHtml(x.list.map((l) => `- ${l}`).join('\n'), (w) => w).split('<li><b>').length - 1; return bold > 0 && bold < x.list.length; })).map((x) => x.name)).toEqual([]);
  });
  it('points at nothing else on its page', () => {
    // "Above ₹75 lakh" and "below 10 years" are limits; "the loan below" and "shown above." are places on a page.
    const PLACE = /\b(?:shown|given|listed|calculators?|tables?|charts?|formula|page|example|figures?|box(?:es)?|case|farm|loan|answer) (?:above|below)\b|\b(?:above|below)[.,;:)]|\bthis (?:page|calculator|tool|table|example|case)\b|\bin this case\b|\bon the (?:left|right)\b|\bscroll\b|\bclick\b|\bsee the\b/i;
    expect(all.filter(({ text }) => PLACE.test(text.replace('75% above that.', '').replace('75% above that,', ''))).map(({ name, text }) => `${name}: ${text.match(PLACE)![0]}`)).toEqual([]);
  });
  it('has no hype, no throat-clearing and no mark it may not', () => {
    const HYPE = /\b(?:delv\w+|foster\w*|leverag\w+|utili[sz]\w+|facilitat\w+|empower\w*|streamlin\w+|robust|seamless\w*|unlock\w*|navigat\w+|comprehensive|game.changer|tapestry|realm|paramount|crucial|pivotal|first principles)\b|when it comes to|in today's (?!money)|—|!/i;
    expect(all.filter(({ text }) => /undefined|NaN|Infinity/.test(text)).map((x) => x.name)).toEqual([]);
    expect(all.filter(({ text }) => HYPE.test(text)).map(({ name, text }) => `${name}: ${text.match(HYPE)![0]}`)).toEqual([]);
  });
});

// No step skipped (the owner, 29-12-2026). A figure or a term in the first column is said only with its cause or its meaning, the second, in the same box.
const BRIDGE: [RegExp, RegExp][] = [
  [/₹12\.75 lakh/, /₹75,000 standard deduction(?:[^.]|\.\d)*₹12 lakh/], [/marginal relief/i, /law caps the tax.*marginal relief/],
  [/\bFOIR\b/, /income/], [/surcharge/, /added to the tax/], [/\bAPR\b/, /yearly (?:rate|cost)/], [/moratorium/, /repayment holiday/], [/\bXIRR\b/, /yearly return.*date|date.*yearly return/], [/\bIRR\b/, /yearly (?:return|rate)/], [/\bCAGR\b/, /compound annual growth rate/], [/\bcess\b/, /tax/], [/\bTDS\b/, /tax at source/], [/annuity/, /regular pension for life/],
  [/break-even/i, /(?!)/], [/specified premises/i, /(?!)/], [/\bLTV\b/, /share of what the home is worth, called loan-to-value/], [/\b87A\b/, /(?!)/], [/\bbears?\b/, /(?!)/],
];
describe('no step is skipped', () => {
  it('a limit or a banking term has its cause or its meaning in the same box', () => {
    expect(all.flatMap(({ name, text }) => BRIDGE.filter(([said, why]) => said.test(text) && !why.test(text)).map(([x]) => `${name}: ${x}`))).toEqual([]);
  });
  it('no figure is an orphan: none hangs on "that is" or "it comes to", and none is what the tax would have been', () => {
    const ORPHAN = /\b(?:that|this|it|which) (?:is|was|comes to|works out (?:to|at)|amounts to) (?:only |just |about |nearly |exactly )?(?:₹|\d)/i, NESTED = /slabs (?:would |will )?charge|without (?:this|the|that) (?:cap|relief|rebate)|is charged ₹|instead of ₹/i;
    expect(all.flatMap(({ name, text }) => [ORPHAN, NESTED].flatMap((x) => text.match(x)?.[0] ?? []).map((x) => `${name}: ${x}`))).toEqual([]);
    expect('That is only ₹7,350 at 14 LPA').toMatch(ORPHAN); expect('Without the cap, you would pay').toMatch(NESTED);
  });
  it('a list that is opened is closed: as many limits or amounts are told as were promised', () => {
    const N: Record<string, number> = { two: 2, three: 3, four: 4 }, promised = all.filter(({ text }) => /\b(?:two|three|four) (?:limits|amounts)\b/i.test(text));
    expect(promised.length).toBeGreaterThanOrEqual(6);
    for (const { name, raw, text } of promised) {
      const n = N[text.match(/\b(two|three|four) (?:limits|amounts)\b/i)![1]!.toLowerCase()]!;
      const bullets = partsOf(raw).flatMap((x) => ('list' in x ? x.list : [])).length;
      const ordinals = ['The first is', 'The second is', 'The third is'].filter((x) => text.includes(x)).length, listed = text.match(/amounts: ([^.]*)\./)?.[1]!.split(/, (?:and )?/).length ?? 0;
      expect(bullets || ordinals || listed, name).toBe(n);
    }
  });
});

// Every figure a calculator's answer box may print, typed here by hand from the rule it comes from (the second reading of the dated files). A page that
// is not named holds none at all. So an example's figure cannot come back unseen, and a rate that changes at its source is met here too.
const BANDS_HOME = ['90%', '₹30 lakh', '80%', '₹75 lakh', '75%'], BANDS_GOLD = ['85%', '₹2.5 lakh', '80%', '₹5 lakh', '75%'], QUARTER = '2027';
const LIMITS: Record<string, string[]> = {
  'home-loan-eligibility-calculator': ['40%', '60%', ...BANDS_HOME, '10%', '25%'], 'personal-loan-eligibility-calculator': ['40%', '60%'], 'car-loan-eligibility-calculator': ['85%'],
  'gold-loan-calculator': [...BANDS_GOLD, '22', '24'], 'dscr-calculator': ['1.00', '1.25'], 'loan-offer-comparison-calculator': ['18%'], 'working-capital-calculator': ['20%', '₹5 crore'], 'flat-vs-reducing-rate-calculator': ['1.7', '1.9'],
  'fd-calculator': ['₹50,000', '₹1 lakh'], 'ppf-calculator': ['15', '₹1.5 lakh', '7.1%', QUARTER, '5', '5', '5'], 'sukanya-samriddhi-calculator': ['10', '8.2%', QUARTER, '₹1.5 lakh', '15', '21', '6'],
  'nsc-calculator': ['5', '7.7%', QUARTER, '80'], 'kisan-vikas-patra-calculator': ['115', '9', '7', '7.5%', QUARTER, '80'], 'scss-calculator': ['8.2%', QUARTER, '60', '₹30 lakh', '5'],
  'post-office-fd-calculator': ['1', '2', '3', '5', '6.9%', '7.5%', QUARTER, '5', '80'], 'post-office-monthly-income-scheme-calculator': ['7.4%', QUARTER, '5', '₹9 lakh', '₹15 lakh'],
  'epf-calculator': ['12%', '8.33%', '₹25,000', '8.25%'], 'nps-calculator': ['60', '₹12 lakh', '80%', '20%', '40%'], 'gratuity-calculator': ['15', '26', '15', '5', '6', '₹20 lakh'],
  'income-tax-calculator': ['2026', '27', '₹12.75 lakh', '₹75,000', '₹12 lakh', '4%', '80'], 'salary-calculator': ['2026', '27', '₹12.75 lakh', '₹75,000', '₹12 lakh'], 'hra-calculator': ['10%', '50%', '40%'],
  'capital-gains-tax-calculator': ['12', '12.5%', '₹1.25 lakh', '20%', '24', '12.5%'], 'gst-calculator': ['5%', '18%', '40%', '18%', '1.18', '₹100', '₹118', '18%'],
  'percentage-calculator': ['100', '100', '100', '100'], 'profit-margin-calculator': ['20%', '80%', '0.80', '20%'], 'doubling-time-calculator': ['72', '6%', '12', '72', '6', '72', '6%', '10%'], 'simple-interest-calculator': ['100', '2%', '24%'], 'daily-interest-calculator': ['365'],
};
const LIMITS_OF_GUIDES: Record<string, string[]> = {
  'new-vs-old-tax-regime-fy-2026-27': ['2026', '27', '80', '₹12.75 lakh', '₹75,000', '₹12.75 lakh', '₹12 lakh', '₹12.75 lakh'], 'rbi-gold-loan-rules-2026': [...BANDS_GOLD, '1', '50', '₹5,000'], 'rbi-home-loan-ltv-foir-rules': [...BANDS_HOME, '50%'],
  'hra-exemption-rules-fy-2026-27': ['10%', '50%', '40%', '1', '2026', '50%'], 'post-office-small-savings-rates-2026': [QUARTER, '4', '2026', '27', '31', '2026', '8.2%', '7.4%', '7.7%', '7.5%', '7.1%'], 'flat-rate-vs-reducing-balance-apr': [], 'how-to-compare-loan-offers-true-apr': ['18%'], 'working-capital-cash-conversion-cycle-india': [],
  'how-to-calculate-life-insurance-policy-return-irr': [], 'how-to-save-tax-on-salary-fy-2026-27': ['₹12.75 lakh', '₹75,000', '₹12 lakh', '14%'],
};
describe('no figure of an example is in an answer box', () => {
  for (const { s, text } of tools) it(s.slug, () => expect(figures(text)).toEqual(LIMITS[s.slug] ?? []));
  for (const { name, text } of guides) it(name, () => expect(figures(text)).toEqual(LIMITS_OF_GUIDES[name]));
  it('a flat rate over two to five years has a reducing rate 1.7 to 1.9 times as high, at 6% to 12%', () => {
    for (const months of [24, 36, 48, 60]) for (const flat of [6, 8, 10, 12]) {
      const emi = (1 + (flat * months) / 1200) / months;
      let lo = 1e-6, hi = 0.1;
      for (let i = 0; i < 100; i++) { const r = (lo + hi) / 2; if (r / (1 - (1 + r) ** -months) > emi) hi = r; else lo = r; }
      const times = Math.round((lo * 1200 / flat) * 10) / 10;
      expect(times >= 1.7 && times <= 1.9, `${flat}% over ${months}: ${times}`).toBe(true);
    }
  });
});

// A worked salary page: the salary is the question, so its answer must be there, and the rule named must be the one that salary really meets.
// Worked here a second time from slabs typed by hand (section 202 of the Income-tax Act, 2025, tax year 2026-27).
const SLABS = [[2400000, 0.3], [2000000, 0.25], [1600000, 0.2], [1200000, 0.15], [800000, 0.1], [400000, 0.05]] as const;
const slabTax = (x: number) => { let left = x, t = 0; for (const [from, rate] of SLABS) if (left > from) { t += (left - from) * rate; left = from; } return t; };
const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = (n: number) => `₹${+(n / 1e5).toFixed(2)} lakh`;
function worked(gross: number) {
  const x = Math.round((gross - 75000) / 10) * 10, slab = slabTax(x), top = SLABS.find(([from]) => x > from)?.[1] ?? 0;
  const rule = x <= 400000 ? 'nil slab' : x <= 1200000 ? 'rebate' : slab > x - 1200000 ? 'relief' : x > 5000000 ? 'surcharge' : 'slabs';
  const before = { 'nil slab': 0, rebate: 0, relief: x - 1200000, slabs: slab, surcharge: slab * 1.1 }[rule];
  return { x, slab, top, rule, tax: Math.round((before * 1.04) / 10) * 10 };
}
const SAYS = { 'nil slab': /tax starts above|taxes only income above/, rebate: /rebate/, relief: /law caps the tax at that extra|law does not let you lose more than that extra/, slabs: /slab|taxed at (?:2[05]|30)%|no surcharge/i, surcharge: /10% surcharge/ };

describe('a worked salary page names the rule its own salary meets', () => {
  for (const { s, text } of said.filter((x) => x.s.under)) it(s.slug, () => {
    const v = defaults(s), ctc = v.ctc, basic = (ctc ?? 0) / 2, pf = Math.round((basic / 12) * 0.12) * 12;
    const w = worked(ctc === undefined ? v.salary! : ctc - pf - (basic / 12 / 26) * 15);
    // The answer is in the first sentence, however that page words it; the regime and the year it holds for are said with it.
    const first = text.match(/^.*?[^\d]\.(?= )/)![0];
    expect(first).toContain('2026-27'); expect(first).toMatch(/new (?:tax )?regime/);
    if (ctc === undefined) expect(first).toMatch(w.tax ? new RegExp(`${inr(w.tax)}(?!\\d)`) : /zero/);
    else { expect(first).toContain(`${inr((ctc - 2 * pf - (basic / 12 / 26) * 15 - 2400 - w.tax) / 12)} per month`); expect(first).toMatch(/basic pay (?:at|is) half of CTC/); }
    // A monthly tax stands with its yearly one, cess and all, so that the reader who divides by 12 meets it.
    if (w.tax && text.includes(`${inr(w.tax / 12)} per month`)) expect(text).toContain(inr(w.tax));
    expect(text).toMatch(SAYS[w.rule as keyof typeof SAYS]);
    if (w.rule !== 'relief') expect(text).not.toMatch(/marginal relief|law caps the tax/);
    // Where the page gives its own taxable income, it says what came off the salary to reach it; and what the CTC lost on the way to the bank is always said.
    // From a CTC that is three things, not one: with the deduction alone, CTC less ₹75,000 is not the figure printed.
    if ([lakh(w.x), inr(w.x)].some((x) => new RegExp(`(?<![\\d.])${x}(?!\\d)`).test(text)))
      expect(text).toMatch(ctc === undefined ? /₹75,000 standard deduction/ : /employer PF(?: of ₹[\d,]+)?, gratuity(?: of ₹[\d,]+)? and the ₹75,000 standard deduction/i);
    if (ctc !== undefined) for (const x of [/\bPF\b/, /gratuity/, /professional tax/, /income tax/i]) expect(text).toMatch(x);
    if (w.rule !== 'surcharge') expect(text).not.toMatch(/including a 10% surcharge|surcharge is added/);
    // Where the page names the taxable income, it is this one.
    const named = [...text.matchAll(/[Tt]axable income (?:of|is|at|to exactly) (₹[\d,.]*\d(?: lakh)?)/g)].map((m) => m[1]);
    const old = lakh(Math.round((w.x + 25000) / 10) * 10);
    // The old regime's is ₹25,000 more, as its standard deduction is smaller; a page that names it says so.
    if (new RegExp(`(?<![\\d.])${old}(?!\\d)`).test(text)) expect(text).toMatch(/₹50,000 standard deduction/);
    for (const n of named) expect([lakh(w.x), inr(w.x), old, inr(w.x - 1200000)], `${text}`).toContain(n);
  });
  it('at 14 and 15 LPA every figure of the cap in the Summary is the one worked by hand, and stands beside what it is', () => {
    const gross = (ctc: number) => { const basic = ctc / 2; return ctc - Math.round((basic / 12) * 0.12) * 12 - (basic / 12 / 26) * 15; }, a = worked(gross(1400000)), b = worked(gross(1500000));
    const box = (slug: string) => said.find((x) => x.s.slug === slug)!.text, over = inr(a.x - 1200000);
    for (const x of [`Income tax is only ${inr(a.tax / 12)} per month`, `your taxable income is ${inr(a.x)}`, `just ${over} above it`, `your base tax for the year is ${over}, which becomes ${inr(a.tax)} with 4% cess, or ${inr(a.tax / 12)} per month`]) expect(box('14-lpa-in-hand-salary')).toContain(x);
    for (const x of [`your taxable income is ${inr(b.x)}`, `the ${inr(b.x - 1200000)} above the ₹12 lakh tax-free limit is higher than the normal slab tax (${inr(b.slab)})`, `annual tax to ${inr(b.tax)} with 4% cess, or ${inr(b.tax / 12)} per month`, `14 LPA (${inr(a.tax / 12)} per month), where taxable income is just ${over} above ₹12 lakh, so a cap limits base tax to ${over} (${inr(a.tax)} with cess)`]) expect(box('15-lpa-in-hand-salary')).toContain(x);
    expect(b.x - 1200000).toBeGreaterThan(b.slab); // "higher than the normal slab tax"
  });
  it('and the cap just above ₹12 lakh is worked in rupees in a question of the page too, with the slab tax it replaces', () => {
    const gross = (ctc: number) => { const basic = ctc / 2; return ctc - Math.round((basic / 12) * 0.12) * 12 - (basic / 12 / 26) * 15; }, a = worked(gross(1400000)), b = worked(gross(1500000));
    const told = (slug: string, q: RegExp) => { const f = wordsOf(SPECS.find((s) => s.slug === slug)!).faqs.find((x) => q.test(x.q)); expect(f, slug).toBeDefined(); return f!.a; };
    for (const n of [a.x, a.x - 1200000, a.slab, a.tax, a.tax / 12]) expect(told('14-lpa-in-hand-salary', /so low at 14 LPA/)).toContain(inr(n));
    for (const n of [a.x - 1200000, a.tax, b.x - 1200000, b.slab, b.tax]) expect(told('15-lpa-in-hand-salary', /higher at 15 LPA than at 14 LPA/)).toContain(inr(n));
    expect(b.slab).toBeLessThan(b.x - 1200000);
    const c = worked(1300000);
    for (const n of [c.x, c.x - 1200000, c.slab, c.tax, c.slab * 1.04, c.slab * 1.04 - c.tax]) expect(told('income-tax-on-13-lakh-salary', /marginal relief save/)).toContain(inr(n));
  });
  it('and no two give the same reason: with the figures out, fewer than half their runs of four words are shared', () => {
    const runs = (t: string) => { const w = t.replace(/^[^.]*(?:\.\d+[^.]*)*\. /, '').replace(/₹[\d,.]+(?: lakh| crore)?|\d[\d,.]*%?/g, '#').split(/\s+/); return new Set(w.slice(3).map((_, i) => w.slice(i, i + 4).join(' '))); };
    const pages = said.filter((x) => x.s.under).map(({ s, text }) => [s.slug, runs(text)] as const), alike: string[] = [];
    pages.forEach(([a, x], i) => pages.slice(i + 1).forEach(([b, y]) => { const both = [...x].filter((r) => y.has(r)).length; if (both / Math.min(x.size, y.size) >= 0.5) alike.push(`${a} and ${b}`); }));
    expect(alike).toEqual([]);
  });
});
