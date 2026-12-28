// The lender pages: the registry holds whole and dated figures from each lender's own site, every sum on a page and in its table of lenders is worked a second time
// here, and no page is another with the name changed.
import { describe, expect, it } from 'vitest';
import { HELD_LENDERS, LENDERS, PAGED, peersOf, staleOn } from '../src/data/indian-lenders';
import { FILES, HELD_PAGES, LENDER_PAGES, disclaimer } from '../src/lenders/pages';
import { emiAt, rangeOf, peerRows, peersHtml } from '../src/kit/peers';
import { bySlug, defaults, fileOf, under } from '../src/kit/registry';
import { find } from '../src/kit/search';
import { searchIndex } from '../src/kit/search-index';
import { wordsOf } from '../src/words';
import { FEE_GST_PCT, incomeFor, lenderFee } from '../engine/lender-loans';
import { goldLoan, GOLD } from '../engine/gold-loan';
import type { Values } from '../src/kit/types';

/** A second EMI: the payment that brings the balance to nothing, found by halving, with no power taken. */
const emi = (loan: number, rate: number, months: number) => {
  const left = (pay: number) => { let b = loan; for (let i = 0; i < months; i++) b += (b * rate) / 1200 - pay; return b; };
  let lo = loan / months, hi = loan * (1 + rate / 100);
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (left(mid) > 0) lo = mid; else hi = mid; }
  return hi;
};
const num = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const near = (a: number, b: number, by: number, say: string) => expect(Math.abs(a - b), `${say}: ${a} against ${b}`).toBeLessThanOrEqual(by);
const page = (slug: string) => LENDER_PAGES.find((p) => p.slug === slug)!;
const open = (slug: string, set: Values = {}) => { const p = page(slug), v = { ...defaults(p), ...set }; return { p, v, r: p.compute(v), fig: (l: string) => p.compute(v).figures.find((f) => f.label.startsWith(l))!.value }; };
/** The loan on gold by a second working: every whole rupee's band tried from the top, no function of the engine's asked. */
const goldLimit = (v: Values, bands: [number, number][]) => { const value = v.grams! * (v.karat! / 24) * v.price!; let best = 0, floor = 0; for (const [top, share] of bands) { const most = Math.min(top, (value * share) / 100); if (most > floor || floor === 0) best = Math.max(best, most); floor = top; } return best; };
const RBI: [number, number][] = [[250000, 85], [500000, 80], [Infinity, 75]];

describe('the registry of lenders', () => {
  it('has 20 pages asked for: 17 open, 3 held with what is missing', () => {
    expect(PAGED).toHaveLength(17); expect(LENDER_PAGES).toHaveLength(17);
    expect(HELD_PAGES.map((h) => h.slug).sort()).toEqual(['gold-loan-calculator/canara-bank', 'gold-loan-calculator/pnb', 'home-loan-emi-calculator/pnb']);
    for (const h of HELD_LENDERS) { expect(h.hold).toMatch(/Needed: /); expect(h.minRate).toBeUndefined(); expect(h.defaultRate).toBeUndefined(); expect(bySlug(HELD_PAGES.find((x) => x.why === h.hold)!.slug)).toBeUndefined(); }
  });
  it('is whole, dated and read at the lender\'s own address', () => {
    expect(new Set(LENDERS.map((l) => `${l.product}/${l.slug}`)).size).toBe(LENDERS.length);
    for (const l of LENDERS) {
      expect(l.lastVerified, l.slug).toMatch(/^2026-12-\d\d$/); expect(l.sourceUrl).toMatch(/^https:\/\//); expect(['Public Sector Bank', 'Private Bank', 'NBFC', 'HFC']).toContain(l.lenderType);
      for (const k of ['processingFeeNote', 'feeShort', 'ltvOrEligibilityNote', 'prepaymentRule', 'rateNote', 'sourceLabel'] as const) expect(l[k].length, `${l.slug} ${k}`).toBeGreaterThan(2);
      if (l.hold) continue;
      expect(l.minRate!).toBeGreaterThan(5); expect(l.maxRate ?? 20).toBeGreaterThan(l.minRate!); expect(l.maxRate ?? 20).toBeLessThan(36); expect(l.maxTenure).toBeGreaterThanOrEqual(12);
      if (l.maxRate === undefined) expect(`${l.rateNote}`).toMatch(/no (current )?upper rate/i);
      if (l.emiRate) { expect(l.emiRate).toBeGreaterThan(l.minRate!); expect(l.emiRate).toBeLessThanOrEqual(l.maxRate!); expect(l.emiNote).toBeTruthy(); }
      if (!l.peerOnly) { expect(l.defaultRate!).toBeGreaterThanOrEqual(l.minRate!); expect(l.defaultRate!).toBeLessThanOrEqual(l.maxRate ?? 20); }
    }
  });
  it('sets each lender beside four or five others of the same product, never itself and never one that is held', () => {
    for (const l of PAGED) { const p = peersOf(l); expect(p.length, l.slug).toBeGreaterThanOrEqual(4); expect(p.length).toBeLessThanOrEqual(5); expect(p.every((x) => x && !x.hold && x.product === l.product && x.slug !== l.slug)).toBe(true); expect(new Set(p).size).toBe(p.length); }
  });
  it('works a fee inside its least and most', () => {
    const sbi = LENDERS.find((l) => l.product === 'gold-loan' && l.slug === 'sbi')!.fees;
    expect([60000, 200000, 200001, 2500000, 4000000, 10000000].map((n) => lenderFee(sbi, n))).toEqual([250, 500, 500, 3750, 6000, 7500]);
    const bob = LENDERS.find((l) => l.product === 'gold-loan' && l.slug === 'bank-of-baroda')!.fees;
    expect([300000, 400000, 2000000].map((n) => lenderFee(bob, n))).toEqual([0, 2000, 3500]);
    const pl = LENDERS.find((l) => l.product === 'personal-loan' && l.slug === 'sbi')!.fees;
    expect([50000, 500000, 2000000].map((n) => lenderFee(pl, n))).toEqual([1000, 7500, 15000]);
    expect(lenderFee([], 500000)).toBe(0); expect(incomeFor(43391, 50)).toBe(86782);
  });
});

describe('figures with a last day', () => {
  it('names each once its day has passed, and not on the day', () => {
    const on = (day: string) => staleOn(day).map((l) => `${l.product}/${l.slug}`);
    expect(on('2026-12-31')).toEqual([]); expect(on('2027-01-01')).toEqual(['home-loan/icici', 'education-loan/sbi']); expect(on('2027-04-01')).toEqual(['gold-loan/sbi', 'home-loan/icici', 'education-loan/sbi']);
    for (const l of LENDERS) if (l.validThrough) { expect(l.validThrough).toMatch(/^20\d\d-\d\d-\d\d$/); expect(l.validThrough > l.lastVerified, l.slug).toBe(true); expect(l.expires, l.slug).toBeTruthy(); } else expect(l.expires).toBeUndefined();
  });
  it('gives a last day to every lender whose words name one', () => {
    for (const l of LENDERS) {
      const said = /(?:until|to) (\d{1,2} [A-Z][a-z]+ 20\d\d)/.exec([l.rateNote, l.processingFeeNote, l.emiNote ?? ''].join(' '))?.[1];
      expect(l.validThrough, `${l.product}/${l.slug}`).toBe(said && new Date(`${said} UTC`).toISOString().slice(0, 10));
    }
  });
});

describe('what each lender page works', () => {
  it('opens at the rate the registry gives, with a box for it that reaches there', () => {
    for (const p of LENDER_PAGES) { const f = p.fields.find((x) => x.id === 'rate')!; expect(f.value, p.slug).toBe(p.lender.defaultRate); expect(p.fields.every((x) => (x.options ? x.options.some((o) => o.value === x.value) : x.value >= x.min && x.value <= x.max)), p.slug).toBe(true); expect(fileOf(p.slug)).toBe(FILES[p.lender.product]); expect(under(p.under).map((s) => s.slug)).toContain(p.slug); }
  });
  it('gives an EMI a second working reaches: home, personal and education', () => {
    for (const p of LENDER_PAGES) {
      const v = defaults(p), r = p.compute(v), said = num(r.headline.value);
      if (p.lender.product === 'home-loan' || p.lender.product === 'personal-loan') {
        near(said, emi(v.amount!, v.rate!, v.years! * 12), 1, p.slug);
        near(num(r.figures.find((f) => f.label === `Income needed at ${v.foir}% FOIR`)!.value), (said * 100) / v.foir!, 3, `${p.slug} income`);
      }
      // Simple interest on yearly parts, added once when EMIs start.
      if (p.lender.product === 'education-loan') { const n = v.course!, due = v.amount! + Array.from({ length: n }, (_, i) => (v.amount! / n) * (v.rate! / 1200) * (n * 12 + v.grace! - i * 12)).reduce((a, b) => a + b, 0); near(said, emi(due, v.rate!, v.repay! * 12), 2, p.slug); }
    }
  });
  it('gives a gold loan a second working reaches, at the lender\'s own limits', () => {
    const own: Record<string, [number, number][]> = { sbi: [[Infinity, 72]], hdfc: [[Infinity, 75]], 'bank-of-baroda': [[225000, 75], [500000, 70], [Infinity, 65]] };
    for (const p of LENDER_PAGES.filter((x) => x.lender.product === 'gold-loan')) for (const grams of [10, 20, 28, 50, 64, 100, 200]) {
      const v = { ...defaults(p), grams }, r = p.compute(v), most = Math.min(goldLimit(v, RBI), own[p.lender.slug] ? goldLimit(v, own[p.lender.slug]!) : Infinity);
      near(r.split![0]!.value, most, 2, `${p.slug} ${grams} g`);
    }
  });
  it('SBI: the way of repaying brings its own rate and margin, and the loan at maturity leaves room for the interest', () => {
    const p = page('gold-loan-calculator/sbi'), v = defaults(p);
    expect([0, 1, 2].map((repay) => p.follow!({ ...v, repay }, 'repay'))).toEqual([{ rate: 10.35, ltv: 72 }, { rate: 10.35, ltv: 74 }, { rate: 9.4, ltv: 65 }]);
    expect(p.follow!(v, 'grams')).toBeUndefined();
    const end = open(p.slug, { repay: 2, rate: 9.4, ltv: 65 }), value = 50 * (22 / 24) * GOLD.price.perGram, grown = Math.pow(1 + 9.4 / 1200, 12);
    near(end.r.split![0]!.value, (value * 0.65) / grown, value * 0.004, 'at maturity');
  });
  it('a fee the reader sets is used as it is; the lender\'s own follows its slab and cap', () => {
    const own = open('personal-loan-emi-calculator/hdfc', { amount: 1500000 }), mine = open('personal-loan-emi-calculator/hdfc', { amount: 1500000, fee: 2 });
    // With 18% on each by hand: 6,500 + 1,170; 30,000 + 5,400; 15,000 + 2,700.
    expect(num(own.fig('Amount credited'))).toBe(1500000 - 7670); expect(num(mine.fig('Amount credited'))).toBe(1500000 - 35400);
    expect(num(open('personal-loan-emi-calculator/sbi', { amount: 2000000 }).fig('Amount credited'))).toBe(2000000 - 17700);
  });
  it('personal loans: the fee with 18% GST comes off the loan, and the APR is the one a second working and the APR calculator give', () => {
    // The owner's case (28-12-2026): ICICI Bank, ₹5 lakh at 11.6% over 3 years, 2% fee: ₹11,800 with GST, ₹4,88,200 credited, 13.27%.
    const icici = open('personal-loan-emi-calculator/icici');
    expect(['Processing fee', 'Amount credited', 'APR with fee'].map((l) => icici.fig(l))).toEqual(['₹11,800', '₹4,88,200', '13.27%']);
    expect(icici.r.figures[0]!.label).toBe('Processing fee (incl. 18% GST)');
    const apr = bySlug('apr-calculator')!, box: Record<string, (v: Values) => Values> = { icici: (v) => ({ fee: v.fee! }), 'axis-bank': (v) => ({ fee: v.fee! }), hdfc: () => ({ feeRs: 6500 }), sbi: (v) => ({ feeRs: Math.min(15000, Math.max(1000, v.amount! * 0.015)) }) };
    for (const p of LENDER_PAGES.filter((x) => x.lender.product === 'personal-loan')) for (const amount of [50000, 500000, 1500000, 4000000]) for (const years of [1, 3, 7]) {
      const { v, r, fig } = open(p.slug, { amount, years }), own = box[p.lender.slug]!(v), there = apr.compute({ ...defaults(apr), amount, years, rate: v.rate!, fee: 0, ...own }), at = `${p.slug} ${amount} over ${years}`;
      const before = own.feeRs ?? (amount * own.fee!) / 100, fee = before + Math.round(before * 0.18);
      expect(num(fig('Processing fee')), at).toBe(fee); expect(num(fig('Amount credited')), at).toBe(amount - fee);
      expect(num(fig('APR with fee')).toFixed(2), at).toBe(num(there.headline.value).toFixed(2));
      expect(fig('Amount credited'), at).toBe(there.figures.find((f) => f.label === 'Net amount credited')!.value);
      // The rate at which the EMIs, before rounding, are worth what was credited: found by halving.
      const pay = emi(amount, v.rate!, years * 12); let lo = 0, hi = 200;
      for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; let worth = 0, now = 1; for (let k = 0; k < years * 12; k++) { now /= 1 + mid / 1200; worth += pay * now; } if (worth > amount - fee) lo = mid; else hi = mid; }
      near(num(fig('APR with fee')), lo, 0.0051, `${at} APR`);
      const sum = r.working.find((w) => w.title === 'Amount credited')!.lines; expect(sum.map((l) => l.label), at).toEqual(['Loan amount', 'Processing fee', 'GST on the fee', 'Amount credited']);
    }
  });
  it('gold loans: the fee has a line of its own, with GST where the lender adds it and none where the fee has it in it', () => {
    const own: Record<string, (loan: number) => number> = { sbi: (l) => Math.max(500, l * 0.0015), hdfc: (l) => (l < 250000 ? 0 : l * 0.01), icici: (l) => l * 0.02, muthoot: (l) => Math.min(1500, Math.max(150, l * 0.003)), iob: (l) => l * (l <= 300000 ? 0.003 : 0.005), 'bank-of-baroda': (l) => (l <= 300000 ? 0 : Math.min(3500, l * 0.005)), 'bajaj-finserv': (l) => Math.min(5000, Math.max(150, l * 0.0025)), manappuram: () => 30 };
    const inIt = ['bajaj-finserv', 'manappuram'];
    for (const p of LENDER_PAGES.filter((x) => x.lender.product === 'gold-loan')) for (const grams of [28, 50, 100]) {
      const { r } = open(p.slug, { grams }), loan = r.split![0]!.value, fee = Math.round(own[p.lender.slug]!(loan)), gst = inIt.includes(p.lender.slug) ? 0 : Math.round(fee * 0.18), rows = r.bars!.ledger!.rows, at = `${p.slug} ${grams} g`;
      expect(rows.map((x) => x.name), at).toEqual(['Loan', 'Interest', inIt.includes(p.lender.slug) ? 'Fee (incl. GST)' : 'Fee (incl. 18% GST)', 'Total paid']);
      expect(rows.map((x) => num(x.shown)), at).toEqual([loan, num(r.figures.find((f) => f.label === 'Total interest')!.value), fee + gst, loan + num(rows[1]!.shown) + fee + gst]);
    }
    // SBI as it opens: 0.15% of the loan is ₹621, and 18% of that ₹112.
    expect(num(open('gold-loan-calculator/sbi').r.bars!.ledger!.rows[2]!.shown)).toBe(733);
    // The APR calculator adds GST itself, so a fee published with tax goes there without it: 0.25 ÷ 1.18.
    expect(open('gold-loan-calculator/bajaj-finserv').r.feePct).toBe(0.21); expect(open('gold-loan-calculator/sbi').r.feePct).toBeUndefined(); expect(FEE_GST_PCT).toBe(18);
  });
  it('Bank of Baroda: more gold never gives a smaller loan', () => {
    let last = 0;
    for (let grams = 1; grams <= 200; grams++) { const g = goldLoan({ grams, karat: 22, pricePerGram: GOLD.price.perGram, ratePct: 9.65, months: 12, repay: 'emi', ownBands: page('gold-loan-calculator/bank-of-baroda').brief.bands })!; expect(g.loan).toBeGreaterThanOrEqual(last); last = g.loan; }
  });
});

describe('the table of lenders', () => {
  it('works every EMI at that lender\'s lowest rate for EMIs, on the loan in the boxes', () => {
    for (const p of LENDER_PAGES) for (const change of [{}, p.fields.some((f) => f.id === 'years') ? { years: 4 } : { grams: 80 }]) {
      const v = { ...defaults(p), ...change } as Values, r = p.compute(v);
      for (const l of peerRows(p)) {
        const said = p.peers!.cell(v, emiAt(l), l.maxTenure), months = p.lender.product === 'gold-loan' ? v.months! : p.lender.product === 'education-loan' ? v.repay! * 12 : v.years! * 12;
        if (months > l.maxTenure) { expect(said).toBe('Not offered'); continue; }
        if (p.lender.product === 'education-loan') { const n = v.course!, due = v.amount! + Array.from({ length: n }, (_, i) => (v.amount! / n) * (emiAt(l) / 1200) * (n * 12 + v.grace! - i * 12)).reduce((a, b) => a + b, 0); near(num(said), emi(due, emiAt(l), months), 2, `${p.slug} ${l.slug}`); }
        else near(num(said), emi(p.lender.product === 'gold-loan' ? r.split![0]!.value : v.amount!, emiAt(l), months), 1, `${p.slug} ${l.slug}`);
      }
    }
  });
  it('says "Not offered" past a lender\'s longest tenure', () => {
    const p = page('home-loan-emi-calculator/hdfc'), v = { ...defaults(p), years: 30 };
    expect(p.peers!.cell(v, 8.25, 300)).toBe('Not offered'); expect(p.peers!.cell(v, 8.4, 360)).toMatch(/^[\d,]+$/);
  });
  it('links every lender that has a page here to that page, and the rest to their own', () => {
    for (const p of LENDER_PAGES) { const html = peersHtml(p, defaults(p), bySlug); for (const l of peersOf(p.lender)) { const to = `${p.under}/${l.slug}`; expect(html, `${p.slug} to ${l.slug}`).toContain(bySlug(to) ? `href="/${to}/"` : `href="${l.sourceUrl}"`); } expect(html).not.toMatch(/undefined|NaN/); }
    expect(rangeOf({ minRate: 9.95 })).toBe('From 9.95%'); expect(rangeOf({ minRate: 8.6, maxRate: 14.05 })).toBe('8.60% to 14.05%');
  });
});

describe('no page is another with the name changed', () => {
  const read = LENDER_PAGES.map((p) => { const v = defaults(p), r = p.compute(v), bare = (s: string) => [p.lender.name, p.lender.shortName, p.h1.split(' ')[0]!].reduce((t, n) => t.replaceAll(n, '#'), s).replace(/<[^>]+>/g, ''); return { p, r, summary: bare(p.capsule(r, v)), asks: wordsOf(p).faqs.map((f) => [bare(f.q), bare(f.a)] as const) }; });
  it('each has five questions, and with its lender\'s name taken out no answer is given twice', () => {
    const seen = new Map<string, string>();
    for (const x of read) { expect(x.asks.length, x.p.slug).toBe(5); for (const [, a] of x.asks) { expect(seen.get(a), a).toBeUndefined(); seen.set(a, x.p.slug); } }
  });
  it('no two answers share more than half their runs of five words', () => {
    const runs = (s: string) => { const w = s.toLowerCase().split(/\s+/), out = new Set<string>(); for (let i = 0; i + 5 <= w.length; i++) out.add(w.slice(i, i + 5).join(' ')); return out; };
    const all = read.flatMap((x) => x.asks.map(([, a]) => ({ at: x.p.slug, a, r: runs(a) })));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (all[i]!.at !== all[j]!.at) { const same = [...all[i]!.r].filter((k) => all[j]!.r.has(k)).length; expect(same / Math.min(all[i]!.r.size, all[j]!.r.size), `${all[i]!.at}: ${all[i]!.a}\n${all[j]!.at}: ${all[j]!.a}`).toBeLessThan(0.5); }
  });
  it('each summary is its own with the name taken out, and each page says whose site it is not', () => {
    expect(new Set(read.map((x) => x.summary)).size).toBe(read.length);
    const said = Object.fromEntries(LENDER_PAGES.map((p) => [p.slug, disclaimer(p.lender)]));
    expect(said['home-loan-emi-calculator/hdfc']).toBe('Independent reference calculator by ArthaMetic — not affiliated with or endorsed by HDFC Bank. Confirm final rates and fees directly on HDFC Bank\'s official website.');
    expect(said['education-loan-emi-calculator/hdfc-credila']).toContain('directly on Credila Financial Services\' official website.');
  });
  it('says whose rate it is under the heading, and nothing that sounds like the lender speaking', () => {
    for (const p of LENDER_PAGES) {
      const v = defaults(p), r = p.compute(v), w = wordsOf(p);
      expect(p.lede, p.slug).toMatch(/published|indicative/);
      expect([p.h1, p.title(r), p.lede, p.description(r), p.capsule(r, v), ...p.conventions, ...w.faqs.flatMap((f) => [f.q, f.a])].join(' '), p.slug).not.toMatch(/official|authori[sz]ed|partner|apply (now|online)/i);
    }
  });
  it('states the share of income behind every "Income needed", and what GST does to every fee it counts', () => {
    for (const p of LENDER_PAGES) {
      const notes = p.conventions.join(' '), product = p.lender.product;
      if (product === 'home-loan' || product === 'personal-loan') expect(notes, p.slug).toContain(`at ${defaults(p).foir}% FOIR (indicative)`);
      if (product === 'personal-loan' || product === 'gold-loan') expect(notes, p.slug).toMatch(p.lender.feeGst === 'included' ? /with tax included, so no GST is added/ : /18%.*(on top of it|as an assumption)/);
    }
  });
});

describe('the search', () => {
  it('opens the lender\'s page for the words people type, and the calculator for the loan alone', () => {
    const first = (q: string) => find(searchIndex(), q)[0]?.s;
    for (const [q, s] of [['sbi gold loan rate', 'gold-loan-calculator/sbi'], ['hdfc home loan emi', 'home-loan-emi-calculator/hdfc'], ['icici personal loan', 'personal-loan-emi-calculator/icici'], ['muthoot gold loan', 'gold-loan-calculator/muthoot'], ['axis personal loan', 'personal-loan-emi-calculator/axis-bank'], ['credila', 'education-loan-emi-calculator/hdfc-credila'], ['sbi education loan', 'education-loan-emi-calculator/sbi'], ['bob gold loan', 'gold-loan-calculator/bank-of-baroda'], ['gold loan', 'gold-loan-calculator'], ['personal loan emi', 'personal-loan-emi-calculator']] as const) expect(first(q), q).toBe(s);
  });
});
