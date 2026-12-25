/**
 * Income tax on one capital gain of a resident individual, for the tax year 2026-27: listed shares and equity funds, land
 * or a building, gold, and debt funds. Every rate, limit and date is read from `data/capital-gains.json`, and the Cost
 * Inflation Index from `data/cost-inflation-index.json`, a file of its own so that no other page carries it.
 *
 * The order of the sum:
 *   sale value − cost of buying − cost of selling = gain (a loss where it is below nothing: no tax, and the loss is said);
 *   long or short term, by the months held against 12 (listed shares, equity funds, a listed gold fund) or 24 (the rest);
 *   gain − what is exempt (₹1,25,000 a tax year, long-term listed equity only) = taxable gain;
 *   taxable gain × its rate = tax before cess; + cess = tax on the gain;
 *   sale value − cost of selling − tax = cash kept.
 * Land or a building bought before 23 July 2024 and held long term is worked both ways, 12.5% on the plain gain and 20% on
 * the gain after the cost is lifted by the index, and the lower tax is taken (section 197(3)).
 *
 * Left out, and said so on the page: surcharge, the rebate, income below the amount not charged to tax, exemptions for
 * buying another asset, and anyone who is not a resident individual. Tax is kept unrounded inside the sum; figures leave to
 * the rupee. Pure, no DOM.
 */
import RULES from './data/capital-gains.json';
import CII from './data/cost-inflation-index.json';

export type Asset = 'equity' | 'property' | 'gold' | 'goldFund' | 'debtNew' | 'debtOld';
export interface GainIn {
  asset: Asset;
  sale: number; cost: number; expenses: number;
  /** Used only where the asset and its year of purchase do not settle the term by themselves: see `termBy`. */
  heldMonths: number;
  /** The rate on the top part of the seller's other income, for a gain taxed at slab rates. */
  slabPct: number;
  /** Listed equity, long term: how much of the year's ₹1,25,000 other sales have already used. */
  exemptionUsed: number;
  /** Land or building: the calendar year in which the financial year of purchase began (2015 for 2015-16). */
  boughtIn: number;
  /** Land or building bought in 2024-25: whether that was before 23 July 2024. */
  before23July2024: boolean;
}
export type Basis = 'loss' | 'equityShort' | 'equityLong' | 'slab' | 'long' | 'propertyChoice';
export interface IndexedOption {
  boughtIn: number; indexFrom: number; indexTo: number;
  indexedCost: number;
  /** Sale value less the cost of selling less the indexed cost; nothing where that is below nothing. */
  gain: number; tax: number;
}
export interface GainOut {
  sale: number; cost: number; expenses: number;
  /** Sale value less both costs: below nothing for a loss. */
  gain: number; loss: number;
  thresholdMonths: number; longTerm: boolean;
  basis: Basis;
  exempt: number; taxable: number;
  ratePct: number;
  /** Land or building bought before 23 July 2024, long term: the two ways before cess, each with its cess to the rupee, the one
   * taken, and how much more the other would have cost. */
  choice?: { plainTax: number; indexed: IndexedOption; plainTotal: number; indexedTotal: number; taken: 'plain' | 'indexed'; saved: number };
  baseTax: number; cess: number; tax: number;
  kept: number;
}

const rupee = (x: number) => Math.round(x + Math.sign(x) * 1e-9);
export const SALE_YEAR: number = RULES.saleYear;
export const CESS_PCT: number = RULES.cessPct;
export const FIRST_INDEX_YEAR = Math.min(...Object.keys(CII.index).map(Number));
/** The index for the financial year beginning in `year`; a year before the first takes the first (the year from 1 April 2001). */
export const indexFor = (year: number): number | undefined => (CII.index as Record<string, number>)[String(Math.max(FIRST_INDEX_YEAR, Math.round(year)))];
export const fy = (year: number) => `${year}-${String((year + 1) % 100).padStart(2, '0')}`;
/** Months held beyond which the gain is long term. */
export const thresholdFor = (asset: Asset) => (asset === 'equity' || asset === 'goldFund' ? RULES.holding.listedMonths : RULES.holding.otherMonths);
/** Whether land or a building counts as bought before 23 July 2024, from the year of purchase and, for 2024-25, the answer given. */
export const boughtBeforeCutoff = (boughtIn: number, before: boolean) => boughtIn < 2024 || (boughtIn === 2024 && before);

/**
 * What settles long or short term for a sale in the tax year. Often it is not the months held:
 *  - a debt fund bought on or after 1 April 2023 is short term however long it is held (section 76);
 *  - a debt fund bought before 1 April 2023 has been held more than 24 months by any day of this tax year;
 *  - land or a building bought in a financial year that ended two years or more before this tax year began has been held more
 *    than 24 months, and one bought in the year before this one, or in it, has not.
 * Otherwise the months held decide, against 12 or 24.
 */
export function termBy(asset: Asset, boughtIn: number): 'long' | 'short' | 'months' {
  if (asset === 'debtNew') return 'short';
  if (asset === 'debtOld') return 'long';
  if (asset === 'property') return boughtIn <= SALE_YEAR - 3 ? 'long' : boughtIn >= SALE_YEAR - 1 ? 'short' : 'months';
  return 'months';
}

export function capitalGain(x: GainIn): GainOut {
  const sale = Math.max(0, rupee(x.sale)), cost = Math.max(0, rupee(x.cost)), expenses = Math.max(0, rupee(x.expenses));
  const gain = sale - cost - expenses, positive = Math.max(0, gain);
  const thresholdMonths = thresholdFor(x.asset);
  const by = termBy(x.asset, x.boughtIn), longTerm = by === 'long' || (by === 'months' && x.heldMonths > thresholdMonths);
  let basis: Basis, ratePct: number, exempt = 0, choice: GainOut['choice'];
  if (x.asset === 'equity') {
    basis = longTerm ? 'equityLong' : 'equityShort';
    ratePct = longTerm ? RULES.listedEquity.longPct : RULES.listedEquity.shortPct;
    if (longTerm) exempt = Math.min(positive, Math.max(0, RULES.listedEquity.longExemptAYear - Math.max(0, rupee(x.exemptionUsed))));
  } else if (longTerm) { basis = 'long'; ratePct = RULES.other.longPct; }
  else { basis = 'slab'; ratePct = x.slabPct; }
  const taxable = positive - exempt;
  let baseTax = (taxable * ratePct) / 100;
  if (x.asset === 'property' && longTerm && gain > 0 && boughtBeforeCutoff(x.boughtIn, x.before23July2024)) {
    const indexFrom = indexFor(x.boughtIn), indexTo = indexFor(SALE_YEAR);
    if (indexFrom !== undefined && indexTo !== undefined) {
      const indexedCost = rupee((cost * indexTo) / indexFrom), indexedGain = Math.max(0, sale - expenses - indexedCost);
      const indexedTax = (indexedGain * RULES.landOrBuilding.indexedPct) / 100;
      const taken = indexedTax < baseTax ? 'indexed' : 'plain';
      const withCess = (t: number) => rupee(t + (t * CESS_PCT) / 100), plainTotal = withCess(baseTax), indexedTotal = withCess(indexedTax);
      choice = { plainTax: baseTax, indexed: { boughtIn: Math.max(FIRST_INDEX_YEAR, Math.round(x.boughtIn)), indexFrom, indexTo, indexedCost, gain: indexedGain, tax: indexedTax }, plainTotal, indexedTotal, taken, saved: Math.abs(plainTotal - indexedTotal) };
      basis = 'propertyChoice';
      if (taken === 'indexed') { baseTax = indexedTax; ratePct = RULES.landOrBuilding.indexedPct; }
    }
  }
  if (gain <= 0) basis = 'loss';
  const cess = (baseTax * CESS_PCT) / 100, tax = rupee(baseTax + cess);
  return { sale, cost, expenses, gain, loss: Math.max(0, -gain), thresholdMonths, longTerm, basis, exempt, taxable, ratePct, choice, baseTax, cess, tax, kept: sale - expenses - tax };
}
