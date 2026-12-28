/**
 * Tax on a capital gain, worked a second way. The engine works in ordinary numbers; the second working here is in whole
 * numbers only (BigInt), in hundred-thousandths of a rupee, written apart from the engine: its own table of rates, its own
 * rule for the term, its own rounding. Each worked case is also done by hand in its comment from the words of the
 * Income-tax Act, 2025 (read 23-12-2026; engine/data/capital-gains.json).
 *
 * No public worked example at these rates with the index at 384 was found to test against. The Cost Inflation Index itself
 * was given by the owner and not read from its notification (engine/data/cost-inflation-index.json says so).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import RULES from '../engine/data/capital-gains.json';
import WORDS from '../engine/data/capital-gains.words.json';
import TAX from '../engine/data/income-tax.json';
import CII from '../engine/data/cost-inflation-index.json';
import { capitalGain, fy, indexFor, termBy, thresholdFor, type Asset, type GainIn } from '../engine/capital-gains';

const base: GainIn = { asset: 'equity', sale: 1000000, cost: 600000, expenses: 0, heldMonths: 24, slabPct: 30, exemptionUsed: 0, boughtIn: 2015, before23July2024: true };
const gain = (p: Partial<GainIn>) => capitalGain({ ...base, ...p });

/** The second working. Rates are in thousandths, so 12.5% is 125; tax is carried in hundred-thousandths of a rupee. */
function slow(x: GainIn): { gain: bigint; exempt: bigint; taxable: bigint; tax: bigint; kept: bigint; way?: 'plain' | 'indexed' } {
  const B = (n: number) => BigInt(Math.round(n));
  const sale = B(x.sale), cost = B(x.cost), exp = B(x.expenses), g = sale - cost - exp, pos = g > 0n ? g : 0n;
  let long: boolean;
  if (x.asset === 'debtNew') long = false;
  else if (x.asset === 'debtOld') long = true;
  else if (x.asset === 'property') long = x.boughtIn <= 2023 ? true : x.boughtIn >= 2025 ? false : x.heldMonths > 24;
  else long = x.heldMonths > (x.asset === 'gold' ? 24 : 12);
  let exempt = 0n, perMille: bigint;
  if (x.asset === 'equity') {
    perMille = long ? 125n : 200n;
    if (long) { const left = 125000n - B(x.exemptionUsed); exempt = left <= 0n ? 0n : left < pos ? left : pos; }
  } else perMille = long ? 125n : BigInt(x.slabPct * 10);
  const taxable = pos - exempt;
  let milli = taxable * perMille, way: 'plain' | 'indexed' | undefined;
  if (x.asset === 'property' && long && g > 0n && (x.boughtIn < 2024 || (x.boughtIn === 2024 && x.before23July2024))) {
    const from = BigInt((CII.index as Record<string, number>)[String(Math.max(2001, x.boughtIn))]!), to = BigInt(CII.index['2026']);
    const lifted = (cost * to * 2n + from) / (2n * from); // to the nearest rupee, a half going up
    const ig = sale - exp - lifted > 0n ? sale - exp - lifted : 0n, other = ig * 200n;
    way = other < milli ? 'indexed' : 'plain';
    if (other < milli) milli = other;
  }
  const tax = (milli * 104n + 50000n) / 100000n; // with the 4% cess, to the nearest rupee
  return { gain: g, exempt, taxable, tax, kept: sale - exp - tax, way };
}

describe('the rules as the data file holds them', () => {
  it('holds the rates and periods of the Act', () => {
    expect([RULES.holding.listedMonths, RULES.holding.otherMonths]).toEqual([12, 24]);
    expect([RULES.listedEquity.shortPct, RULES.listedEquity.longPct, RULES.listedEquity.longExemptAYear]).toEqual([20, 12.5, 125000]);
    expect([RULES.other.longPct, RULES.landOrBuilding.indexedPct, RULES.landOrBuilding.boughtBefore]).toEqual([12.5, 20, '2024-07-23']);
    expect(RULES.debtFund.alwaysShortIfBoughtFrom).toBe('2023-04-01');
    expect([thresholdFor('equity'), thresholdFor('goldFund'), thresholdFor('gold'), thresholdFor('property'), thresholdFor('debtOld')]).toEqual([12, 12, 24, 24, 24]);
    for (const s of RULES.sources) expect(s.sure, s.what).toBe('verified');
  });
  it('keeps the words read at each source in a file beside it, in the same order', () => {
    expect(WORDS.words.map((w) => w.what)).toEqual(RULES.sources.map((s) => s.what));
    for (const w of WORDS.words) expect(w.words.length, w.what).toBeGreaterThan(40);
  });
  it('repeats the cess and the slab rates exactly as the income tax file holds them', () => {
    expect(RULES.cessPct).toBe(TAX.cessPct);
    expect(RULES.slabRatesPct).toEqual([...new Set([...TAX.new.slabs, ...Object.values(TAX.old.slabs).flat()].map((s) => s[1]!).filter((r) => r > 0))].sort((a, b) => a - b));
  });
  it('holds an index for every year from 2001-02 to 2026-27, never falling, and says the table is the owner\'s', () => {
    const years = Object.keys(CII.index).map(Number);
    expect(years).toEqual(Array.from({ length: 26 }, (_, k) => 2001 + k));
    const v = Object.values(CII.index);
    expect([v[0], v.at(-1)]).toEqual([100, 384]);
    for (let k = 1; k < v.length; k++) expect(v[k]!).toBeGreaterThan(v[k - 1]!);
    expect([indexFor(2015), indexFor(1995), indexFor(2026), indexFor(2027)]).toEqual([254, 100, 384, undefined]);
    expect([fy(2015), fy(2099), fy(2009)]).toEqual(['2015-16', '2099-00', '2009-10']);
    expect(CII.sure).toBe('owner');
  });
  it('the index travels only with the capital gains sum: no other module or page reads its file', () => {
    const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? (n === 'node_modules' ? [] : files(p)) : /\.(ts|astro|mjs)$/.test(n) ? [p] : []; });
    const readers = [...files('engine'), ...files('src')].filter((p) => readFileSync(p, 'utf8').includes('cost-inflation-index'));
    expect(readers).toEqual(['engine/capital-gains.ts']);
    const users = files('src').filter((p) => /from '[^']*engine\/capital-gains'/.test(readFileSync(p, 'utf8')));
    // The words under the calculators are read when the pages are built and are sent to no reader (src/words).
    expect(users).toEqual(['src/calculators/capital-gains-tax-calculator.ts', 'src/words/tax.ts']);
    const sent = files('src/kit').filter((p) => /'\.\.\/words'/.test(readFileSync(p, 'utf8')) && !p.endsWith('sources.ts'));
    expect(sent, 'the words reach a script that is sent to a reader').toEqual([]);
  });
});

describe('listed shares and equity funds', () => {
  it('long term: ₹10 lakh sale, ₹6 lakh cost, held 24 months', () => {
    // Gain 10,00,000 − 6,00,000 = 4,00,000. Exempt 1,25,000. Taxable 2,75,000. 12.5% = 34,375. Cess 4% = 1,375. Tax 35,750.
    // Kept 10,00,000 − 35,750 = 9,64,250.
    const x = gain({});
    expect([x.gain, x.longTerm, x.basis, x.exempt, x.taxable, x.ratePct, x.baseTax, x.cess, x.tax, x.kept]).toEqual([400000, true, 'equityLong', 125000, 275000, 12.5, 34375, 1375, 35750, 964250]);
  });
  it('the ₹1,25,000 line: a gain of exactly that pays nothing, and ₹800 over it pays on ₹800', () => {
    expect(gain({ sale: 725000 }).tax).toBe(0);
    expect(gain({ sale: 725000 }).exempt).toBe(125000);
    // ₹800 over: 12.5% = 100, cess 4, tax 104.
    const over = gain({ sale: 725800 });
    expect([over.taxable, over.tax]).toEqual([800, 104]);
    // A gain below the line uses only as much exemption as there is gain.
    expect([gain({ sale: 650000 }).exempt, gain({ sale: 650000 }).taxable]).toEqual([50000, 0]);
  });
  it('exemption already used by other sales in the year', () => {
    // ₹1,00,000 used: 25,000 left. Taxable 3,75,000. 12.5% = 46,875. Cess 1,875. Tax 48,750.
    expect([gain({ exemptionUsed: 100000 }).exempt, gain({ exemptionUsed: 100000 }).tax]).toEqual([25000, 48750]);
    // All of it used, or more typed than there is: none left. 12.5% of 4,00,000 = 50,000, cess 2,000, tax 52,000.
    expect([gain({ exemptionUsed: 125000 }).exempt, gain({ exemptionUsed: 125000 }).tax]).toEqual([0, 52000]);
    expect(gain({ exemptionUsed: 900000 }).tax).toBe(52000);
  });
  it('short term: 12 months or less, 20% with no exemption', () => {
    // 20% of 4,00,000 = 80,000. Cess 3,200. Tax 83,200. "Not more than twelve months" is short: 12 is short, 13 is long.
    const x = gain({ heldMonths: 6 });
    expect([x.longTerm, x.basis, x.exempt, x.taxable, x.tax, x.kept]).toEqual([false, 'equityShort', 0, 400000, 83200, 916800]);
    expect([gain({ heldMonths: 12 }).longTerm, gain({ heldMonths: 13 }).longTerm]).toEqual([false, true]);
  });
});

describe('land or a building', () => {
  const home = (p: Partial<GainIn>) => gain({ asset: 'property', sale: 10000000, cost: 4000000, expenses: 100000, ...p });
  it('bought 2015-16: both ways worked, and 12.5% on the plain gain is the lower', () => {
    // Plain: 1,00,00,000 − 40,00,000 − 1,00,000 = 59,00,000; 12.5% = 7,37,500.
    // Indexed: 40,00,000 × 384 ÷ 254 = 60,47,244.09, so 60,47,244; gain 1,00,00,000 − 1,00,000 − 60,47,244 = 38,52,756; 20% = 7,70,551.20.
    // The lower is 7,37,500; cess 29,500; tax 7,67,000; kept 1,00,00,000 − 1,00,000 − 7,67,000 = 91,33,000.
    const x = home({});
    expect([x.gain, x.longTerm, x.basis, x.taxable, x.ratePct]).toEqual([5900000, true, 'propertyChoice', 5900000, 12.5]);
    expect(x.choice!.indexed).toEqual({ boughtIn: 2015, indexFrom: 254, indexTo: 384, indexedCost: 6047244, gain: 3852756, tax: 770551.2 });
    expect([x.choice!.plainTax, x.choice!.taken, x.tax, x.kept]).toEqual([737500, 'plain', 767000, 9133000]);
    // With cess: 7,37,500 + 29,500 = 7,67,000 against 7,70,551.20 + 30,822.048 = 8,01,373.248, so 8,01,373: the other way costs 34,373 more.
    expect([x.choice!.plainTotal, x.choice!.indexedTotal, x.choice!.saved]).toEqual([767000, 801373, 34373]);
  });
  it('bought 2010-11 at ₹50 lakh, sold at ₹1.2 crore: 20% with indexation is the lower', () => {
    // Plain: 70,00,000 at 12.5% = 8,75,000.
    // Indexed: 50,00,000 × 384 ÷ 167 = 1,14,97,005.99, so 1,14,97,006; gain 1,20,00,000 − 1,14,97,006 = 5,02,994; 20% = 1,00,598.80.
    // Tax 1,00,598.80 + cess 4,023.952 = 1,04,622.752, so 1,04,623; kept 1,20,00,000 − 1,04,623 = 1,18,95,377. Saved 8,75,000 − 1,00,598.80 = 7,74,401.20.
    const x = home({ sale: 12000000, cost: 5000000, expenses: 0, boughtIn: 2010 });
    expect([x.choice!.indexed.indexedCost, x.choice!.indexed.gain, x.choice!.taken, x.ratePct, x.tax, x.kept]).toEqual([11497006, 502994, 'indexed', 20, 104623, 11895377]);
    expect(x.choice!.indexed.tax).toBeCloseTo(100598.8, 6);
    // With cess: 8,75,000 + 35,000 = 9,10,000 against 1,04,623: indexation saves 8,05,377.
    expect([x.choice!.plainTotal, x.choice!.indexedTotal, x.choice!.saved]).toEqual([910000, 104623, 805377]);
  });
  it('the lifted cost above the sale value brings the tax to nothing, and makes no loss', () => {
    // 50,00,000 bought 2010-11 lifts to 1,14,97,006, more than a sale at 1,00,00,000: indexed gain nil, tax nil.
    // The true gain is still 50,00,000 (12.5% would be 6,25,000, and 6,50,000 with cess), so no loss is reported.
    const x = home({ sale: 10000000, cost: 5000000, expenses: 0, boughtIn: 2010 });
    expect([x.gain, x.loss, x.choice!.indexed.gain, x.choice!.indexed.tax, x.choice!.taken, x.choice!.saved, x.tax, x.kept]).toEqual([5000000, 0, 0, 0, 'indexed', 650000, 0, 10000000]);
  });
  it('23 July 2024 is the line: bought before it both ways are open, bought on or after it only 12.5%', () => {
    // Bought 2024-25 at 80,00,000, sold at 1,00,00,000 after more than 24 months. Plain 20,00,000 at 12.5% = 2,50,000.
    // Indexed: 80,00,000 × 384 ÷ 363 = 84,62,809.92, so 84,62,810; gain 15,37,190; 20% = 3,07,438. Plain is lower either way; tax 2,60,000.
    const before = home({ sale: 10000000, cost: 8000000, expenses: 0, boughtIn: 2024, before23July2024: true, heldMonths: 26 });
    const after = home({ sale: 10000000, cost: 8000000, expenses: 0, boughtIn: 2024, before23July2024: false, heldMonths: 26 });
    expect([before.basis, before.choice!.indexed.indexedCost, before.choice!.indexed.tax, before.tax]).toEqual(['propertyChoice', 8462810, 307438, 260000]);
    expect([after.basis, after.choice, after.tax]).toEqual(['long', undefined, 260000]);
    // Where indexation would have won, the date decides the tax: cost 80,00,000, sale 86,00,000.
    // Plain 6,00,000 at 12.5% = 75,000 (78,000 with cess). Indexed gain 86,00,000 − 84,62,810 = 1,37,190 at 20% = 27,438; with cess 28,535.52, so 28,536.
    expect(home({ sale: 8600000, cost: 8000000, expenses: 0, boughtIn: 2024, before23July2024: true, heldMonths: 26 }).tax).toBe(28536);
    expect(home({ sale: 8600000, cost: 8000000, expenses: 0, boughtIn: 2024, before23July2024: false, heldMonths: 26 }).tax).toBe(78000);
  });
  it('the term follows the year bought; only 2024-25 needs the months held', () => {
    expect([termBy('property', 2023), termBy('property', 2001), termBy('property', 2024), termBy('property', 2025), termBy('property', 2026)]).toEqual(['long', 'long', 'months', 'short', 'short']);
    // Short term at the slab rate: 59,00,000 at 30% = 17,70,000; cess 70,800; tax 18,40,800. No indexation for a short-term gain.
    const short = home({ boughtIn: 2025 });
    expect([short.longTerm, short.basis, short.choice, short.tax]).toEqual([false, 'slab', undefined, 1840800]);
    expect([home({ boughtIn: 2024, heldMonths: 24 }).longTerm, home({ boughtIn: 2024, heldMonths: 25 }).longTerm]).toEqual([false, true]);
    // The months held are not read where the year settles it.
    expect(home({ boughtIn: 2015, heldMonths: 1 }).tax).toBe(767000);
  });
  it('a property bought before April 2001 takes the index of 2001-02', () => {
    // Cost (its value on 1 April 2001) 10,00,000 × 384 ÷ 100 = 38,40,000.
    expect(home({ cost: 1000000, boughtIn: 1990 }).choice!.indexed).toMatchObject({ boughtIn: 2001, indexFrom: 100, indexedCost: 3840000 });
  });
});

describe('gold and debt funds', () => {
  const g = (p: Partial<GainIn>) => gain({ asset: 'gold', sale: 500000, cost: 300000, heldMonths: 30, ...p });
  it('gold held more than 24 months: 12.5%; a listed gold fund after 12 months', () => {
    // Gain 2,00,000. Long: 12.5% = 25,000, cess 1,000, tax 26,000. Short at a 30% slab: 60,000, cess 2,400, tax 62,400.
    expect([g({}).basis, g({}).tax, g({}).kept]).toEqual(['long', 26000, 474000]);
    expect([g({ heldMonths: 24 }).basis, g({ heldMonths: 24 }).tax]).toEqual(['slab', 62400]);
    expect([g({ asset: 'goldFund', heldMonths: 13 }).tax, g({ asset: 'goldFund', heldMonths: 12 }).tax]).toEqual([26000, 62400]);
    // At a 5% slab: 10,000, cess 400, tax 10,400.
    expect(g({ heldMonths: 10, slabPct: 5 }).tax).toBe(10400);
  });
  it('a debt fund bought from 1 April 2023 is short term however long it is held; one bought before is long term', () => {
    // Gain 1,00,000. New: 20% slab = 20,000, cess 800, tax 20,800, even at 60 months. Old: 12.5% = 12,500, cess 500, tax 13,000.
    const fresh = gain({ asset: 'debtNew', sale: 600000, cost: 500000, heldMonths: 60, slabPct: 20 });
    const old = gain({ asset: 'debtOld', sale: 600000, cost: 500000, heldMonths: 1, slabPct: 20 });
    expect([fresh.longTerm, fresh.basis, fresh.tax]).toEqual([false, 'slab', 20800]);
    expect([old.longTerm, old.basis, old.exempt, old.tax]).toEqual([true, 'long', 0, 13000]);
    expect([termBy('debtNew', 0), termBy('debtOld', 0), termBy('gold', 0), termBy('equity', 0)]).toEqual(['short', 'long', 'months', 'months']);
  });
});

describe('a loss', () => {
  it('pays no tax, says the loss, and keeps the sale value less the cost of selling', () => {
    // 5,00,000 − 6,00,000 − 5,000 = −1,05,000.
    for (const asset of ['equity', 'property', 'gold', 'goldFund', 'debtNew', 'debtOld'] as Asset[]) {
      const x = gain({ asset, sale: 500000, cost: 600000, expenses: 5000 });
      expect([asset, x.gain, x.loss, x.basis, x.exempt, x.taxable, x.tax, x.kept, x.choice]).toEqual([asset, -105000, 105000, 'loss', 0, 0, 0, 495000, undefined]);
    }
    // Neither a gain nor a loss.
    expect([gain({ sale: 600000 }).gain, gain({ sale: 600000 }).tax, gain({ sale: 600000 }).loss]).toEqual([0, 0, 0]);
  });
});

describe('against the second working, in whole numbers', () => {
  const next = (() => { let s = 23122026; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 0) / 4294967296; }; })();
  const assets: Asset[] = ['equity', 'property', 'gold', 'goldFund', 'debtNew', 'debtOld'];
  it('agrees to the rupee over 20,000 mixed cases, and every line reconciles', () => {
    const bad: string[] = [];
    let indexedWon = 0, plainWon = 0, losses = 0;
    for (let k = 0; k < 20000; k++) {
      const cost = Math.round(next() * (next() < 0.5 ? 2000000 : 90000000));
      const x: GainIn = {
        asset: assets[Math.floor(next() * 6)]!, cost, sale: Math.round(cost * (0.6 + next() * (next() < 0.5 ? 1 : 6))), expenses: next() < 0.5 ? 0 : Math.round(next() * 300000),
        heldMonths: Math.round(next() * 60), slabPct: [5, 10, 15, 20, 25, 30][Math.floor(next() * 6)]!, exemptionUsed: next() < 0.6 ? 0 : Math.round(next() * 200000),
        boughtIn: 1998 + Math.floor(next() * 29), before23July2024: next() < 0.5,
      };
      const a = capitalGain(x), b = slow(x), at = JSON.stringify(x);
      if (BigInt(a.gain) !== b.gain || BigInt(a.exempt) !== b.exempt || BigInt(a.taxable) !== b.taxable) bad.push(`${at}: gain ${a.gain}/${b.gain}, exempt ${a.exempt}/${b.exempt}`);
      if (BigInt(a.tax) !== b.tax || BigInt(a.kept) !== b.kept) bad.push(`${at}: tax ${a.tax} against ${b.tax}`);
      if (a.choice?.taken !== b.way) bad.push(`${at}: took ${a.choice?.taken}, the second working ${b.way}`);
      // The four lines the page prints.
      if (a.sale - a.cost - a.expenses !== a.gain) bad.push(`${at}: sale − cost − expenses is not the gain`);
      if (Math.max(0, a.gain) - a.exempt !== a.taxable) bad.push(`${at}: gain − exemption is not the taxable gain`);
      if (Math.round(a.baseTax + a.cess + 1e-9) !== a.tax || Math.abs(a.cess - a.baseTax * 0.04) > 1e-6) bad.push(`${at}: tax before cess + cess is not the tax`);
      if (a.sale - a.expenses - a.tax !== a.kept) bad.push(`${at}: sale − expenses − tax is not the cash kept`);
      if (a.tax < 0 || !Number.isInteger(a.tax) || (a.gain <= 0 && a.tax !== 0)) bad.push(`${at}: a tax below nothing, not whole, or on a loss`);
      if (a.choice && a.baseTax !== Math.min(a.choice.plainTax, a.choice.indexed.tax)) bad.push(`${at}: not the lower of the two ways`);
      if (a.choice && (a.tax !== Math.min(a.choice.plainTotal, a.choice.indexedTotal) || a.choice.saved !== Math.max(a.choice.plainTotal, a.choice.indexedTotal) - a.tax)) bad.push(`${at}: the two ways with cess do not give the tax and the saving`);
      if (a.choice?.taken === 'indexed') indexedWon++; else if (a.choice) plainWon++;
      if (a.loss > 0) losses++;
    }
    expect(bad.slice(0, 8)).toEqual([]);
    // The cases must reach each branch in number, or the agreement above says little.
    expect(Math.min(indexedWon, plainWon, losses)).toBeGreaterThan(300);
  });
  it('more sale value never lowers the tax, and never lowers the cash kept', () => {
    for (const asset of assets) for (const boughtIn of [2005, 2018, 2024]) {
      let before = capitalGain({ ...base, asset, boughtIn, sale: 0, cost: 2500000, heldMonths: 30 });
      for (let sale = 100000; sale <= 12000000; sale += 100000) {
        const now = capitalGain({ ...base, asset, boughtIn, sale, cost: 2500000, heldMonths: 30 });
        expect(now.tax, `${asset} ${boughtIn} ${sale}`).toBeGreaterThanOrEqual(before.tax);
        expect(now.kept, `${asset} ${boughtIn} ${sale}`).toBeGreaterThan(before.kept);
        before = now;
      }
    }
  });
  it('indexation wins exactly where the sale value is under cost × (0.2 × index ratio − 0.125) ÷ 0.075', () => {
    // 12.5% × (S − C) > 20% × (S − C × k) rearranges to S < C × (0.2k − 0.125) ÷ 0.075, with k the index ratio.
    // For 2010-11, k = 384 ÷ 167 and a cost of 50,00,000: S < 50,00,000 × 0.334880… ÷ 0.075 = 2,23,25,349.3.
    const edge = (5000000 * (0.2 * (384 / 167) - 0.125)) / 0.075;
    expect(Math.round(edge)).toBe(22325349);
    const at = (sale: number) => capitalGain({ ...base, asset: 'property', boughtIn: 2010, cost: 5000000, sale }).choice!.taken;
    expect([at(22325000), at(22326000)]).toEqual(['indexed', 'plain']);
  });
});
