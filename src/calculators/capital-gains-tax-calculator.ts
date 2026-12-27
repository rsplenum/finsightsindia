import type { Line, Result, Spec, Values } from '../kit/types';
import RULES from '../../engine/data/capital-gains.json';
import { CESS_PCT, FIRST_INDEX_YEAR, SALE_YEAR, capitalGain, fy, indexFor, termBy, type Asset, type GainIn, type GainOut } from '../../engine/capital-gains';
import { rs, short } from '../kit/format';
import { choice, months, number, paperSum, rupees } from '../kit/parts';

type Working = Result['working'][number];
const EQ = RULES.listedEquity, LONG = `${RULES.other.longPct}%`, INDEXED = `${RULES.landOrBuilding.indexedPct}%`, FREE = EQ.longExemptAYear;
const SOLD_IN = fy(SALE_YEAR), TOP_INDEX = indexFor(SALE_YEAR)!;
/** Every slab rate above nil in either regime, for a gain taxed with the seller's other income. */
const SLABS: number[] = RULES.slabRatesPct;

const assetOf = (v: Values): Asset => (v.asset === 2 ? 'property' : v.asset === 3 ? (v.gold === 1 ? 'goldFund' : 'gold') : v.asset === 4 ? (v.debt === 1 ? 'debtNew' : 'debtOld') : 'equity');
const input = (v: Values): GainIn => ({ asset: assetOf(v), sale: v.sale!, cost: v.cost!, expenses: v.expenses!, heldMonths: v.held!, slabPct: v.slab!, exemptionUsed: v.used!, boughtIn: v.bought!, before23July2024: v.cutoff === 1 });
const NAME: Record<Asset, string> = { equity: 'Equity', property: 'Property', gold: 'Gold', goldFund: 'Gold ETF', debtNew: 'Debt fund', debtOld: 'Debt fund' };
const byMonths = (v: Values) => termBy(assetOf(v), v.bought!) === 'months';
const long = (v: Values) => capitalGain(input(v)).longTerm;

/** How the gain is taxed, in a few words, for the answer card. */
const taxedAs = (x: GainOut, slab: number) =>
  x.basis === 'loss' ? `${x.longTerm ? 'Long' : 'Short'}-term loss`
  : x.basis === 'slab' ? `Short term, ${slab}% slab`
  : x.basis === 'propertyChoice' ? (x.choice!.taken === 'indexed' ? `${INDEXED}, indexed` : `Long term, ${LONG}`)
  : `${x.longTerm ? 'Long' : 'Short'} term, ${x.ratePct}%`;

/** The block that says why the gain is long or short term. */
function termBlock(v: Values, x: GainOut): Working {
  const asset = assetOf(v), by = termBy(asset, v.bought!), is = x.longTerm ? 'Long term' : 'Short term';
  const lines: Line[] = by === 'months'
    ? [...(asset === 'property' ? [{ label: 'Year of purchase', value: fy(v.bought!) }] : []),
      { label: 'Holding period', value: `${v.held} months` }, { label: 'Long term if held more than', value: `${x.thresholdMonths} months` }, { label: 'Type of gain', value: is }]
    : asset === 'property'
      ? [{ label: 'Year of purchase', value: fy(v.bought!) }, { label: 'Year of sale', value: SOLD_IN },
        { label: 'Type of gain', note: x.longTerm ? `held more than ${x.thresholdMonths} months` : `held ${x.thresholdMonths} months or less`, value: is }]
      : [{ label: 'Units bought', value: asset === 'debtNew' ? 'From 1 April 2023' : 'Before 1 April 2023' },
        { label: 'Type of gain', note: asset === 'debtNew' ? 'for any holding period' : `held more than ${x.thresholdMonths} months by ${SOLD_IN}`, value: is }];
  return { title: 'Holding period', lines };
}

/** The case the page opens at. */
const D = { asset: 1, gold: 0, debt: 1, sale: 1000000, cost: 600000, bought: 2015, cutoff: 1, held: 24, slab: 30, expenses: 0, used: 0 };
const EG = capitalGain(input(D));

const spec: Spec = {
  slug: 'capital-gains-tax-calculator',
  group: 'tax',
  rank: 4,
  name: 'Capital gains tax',
  h1: 'Capital gains calculator, FY 2026-27',
  lede: 'LTCG and STCG on shares, property and gold.',
  fields: [
    choice('asset', 'Asset sold', D.asset, [{ value: 1, label: 'Equity' }, { value: 2, label: 'Property' }, { value: 3, label: 'Gold' }, { value: 4, label: 'Debt funds' }],
      { hint: 'Equity: listed shares and equity funds, with STT paid.' }),
    choice('gold', 'Type of gold', D.gold, [{ value: 0, label: 'Physical or digital gold' }, { value: 1, label: 'Gold ETF, listed' }], { when: (v) => v.asset === 3 }),
    choice('debt', 'Units bought', D.debt, [{ value: 1, label: 'From 1 April 2023' }, { value: 0, label: 'Before 1 April 2023' }], { when: (v) => v.asset === 4 }),
    rupees('sale', 'Sale value', D.sale, 0, 10000000000, 50000, [500000, 1000000, 2500000], { half: true, slide: [0, 50000000] }),
    rupees('cost', 'Purchase cost', D.cost, 0, 10000000000, 50000, [300000, 600000, 1500000], { half: true, slide: [0, 50000000] }),
    number('bought', 'Financial year of purchase', D.bought, FIRST_INDEX_YEAR, SALE_YEAR, 1, '', [2005, 2010, 2015, 2020],
      { when: (v) => v.asset === 2, read: fy, slide: [FIRST_INDEX_YEAR, SALE_YEAR], hint: `2015 means April 2015 to March 2016. If bought before April 2001, enter 2001; the cost can be the fair market value on 1 April 2001.` }),
    choice('cutoff', 'Date of purchase', D.cutoff, [{ value: 1, label: 'Before 23 July 2024' }, { value: 0, label: 'On or after 23 July 2024' }], { when: (v) => v.asset === 2 && v.bought === 2024 }),
    months('held', 'Holding period', D.held, 1, 600, [6, 12, 24, 60], { when: byMonths, slide: [1, 72] }),
    choice('slab', 'Your income-tax slab rate', D.slab, SLABS.map((r) => ({ value: r, label: `${r}%` })),
      { when: (v) => assetOf(v) !== 'equity' && !long(v), hint: 'Your highest slab rate. This gain is added to your other income.' }),
    rupees('expenses', 'Selling expenses', D.expenses, 0, 1000000000, 5000, undefined, { more: true, hint: 'Brokerage, commission or legal fees for this sale. STT is not deductible.' }),
    rupees('used', `${short(FREE)} exemption already used`, D.used, 0, FREE, 5000, undefined,
      { more: true, when: (v) => assetOf(v) === 'equity' && long(v), hint: `Long-term equity gains of up to ${rs(FREE)} a year are exempt. Enter the amount used by your other sales this year.` }),
  ],
  compute(v) {
    const x = capitalGain(input(v)), asset = assetOf(v), c = x.choice;
    const sell: Line[] = x.expenses > 0 ? [{ op: '−', label: 'Selling expenses', value: rs(x.expenses) }] : [];
    const cessName = `Health and Education Cess at ${CESS_PCT}%`;
    const bought = asset === 'property' ? `bought ${fy(v.bought!)}` : asset === 'debtNew' ? 'bought from 1 April 2023' : asset === 'debtOld' ? 'bought before 1 April 2023' : `held ${v.held} months`;
    const working: Working[] = [
      { title: 'Capital gain', lines: [{ label: 'Sale value', value: rs(x.sale) }, { op: '−', label: 'Purchase cost', value: rs(x.cost) }, ...sell,
        { op: '=', label: x.gain < 0 ? 'Capital loss' : 'Capital gain', value: rs(x.gain) }] },
      termBlock(v, x),
    ];
    if (x.gain > 0 && x.basis === 'equityLong') working.push({ title: 'Taxable gain', lines: [
      { label: 'Capital gain', value: rs(x.gain) },
      { op: '−', label: 'Yearly exemption', note: v.used! > 0 ? `${rs(FREE)}, less ${rs(Math.min(v.used!, FREE))} already used` : `up to ${rs(FREE)} a year`, value: rs(x.exempt) },
      { op: '=', label: 'Taxable gain', value: rs(x.taxable) },
    ] });
    if (x.gain > 0 && c) {
      const i = c.indexed, clear = x.sale - x.expenses - i.indexedCost;
      working.push(
        { title: `Option 1: ${LONG} without indexation`, lines: paperSum().start(`${LONG} of ${rs(x.gain)}`, c.plainTax).plus(cessName, (c.plainTax * CESS_PCT) / 100).total('Tax under option 1').lines },
        { title: `Option 2: ${INDEXED} with indexation`, lines: [
          { label: 'Purchase cost', value: rs(x.cost) },
          { op: '×', label: 'Cost Inflation Index', note: `${SOLD_IN} ÷ ${fy(i.boughtIn)}`, value: `${i.indexTo} ÷ ${i.indexFrom}` },
          { op: '=', label: 'Indexed cost', value: rs(i.indexedCost) },
          ...(clear >= 0
            ? [{ label: 'Sale value', value: rs(x.sale) }, ...sell, { op: '−' as const, label: 'Indexed cost', value: rs(i.indexedCost) }, { op: '=' as const, label: 'Gain after indexation', value: rs(i.gain) }]
            : [{ label: x.expenses > 0 ? 'Sale value less expenses' : 'Sale value', value: rs(x.sale - x.expenses) },
              { label: 'Gain after indexation', note: 'indexed cost exceeds sale value; no loss to carry forward', value: rs(0) }]),
          ...paperSum().start(`${INDEXED} of ${rs(i.gain)}`, i.tax).plus(cessName, (i.tax * CESS_PCT) / 100).total('Tax under option 2').lines,
        ] },
        { title: 'Lower of the two options', lines: [
          { label: `${LONG} without indexation`, note: c.taken === 'plain' ? 'lower' : undefined, value: rs(c.plainTotal) },
          { label: `${INDEXED} with indexation`, note: c.taken === 'indexed' ? 'lower' : undefined, value: rs(c.indexedTotal) },
          { op: '=', label: 'Capital gains tax', value: rs(x.tax) },
          { label: 'Difference', value: rs(c.saved) },
        ] },
      );
    } else if (x.gain > 0) {
      working.push({ title: 'Capital gains tax', lines: paperSum()
        .start(`${x.ratePct}% of ${rs(x.taxable)}`, x.baseTax, x.basis === 'slab' ? 'your slab rate, on the full gain' : x.basis === 'equityLong' ? 'on the taxable gain' : 'on the full gain')
        .plus(cessName, x.cess).total('Capital gains tax').lines });
    }
    working.push({ title: 'Amount after tax', lines: [{ label: 'Sale value', value: rs(x.sale) }, ...sell, { op: '−', label: 'Capital gains tax', value: rs(x.tax) }, { op: '=', label: 'Amount after tax', value: rs(x.kept) }] });

    const term = `${x.longTerm ? 'more than' : 'not more than'} ${x.thresholdMonths} months`;
    const insight =
      x.basis === 'loss' ? (x.gain === 0 ? 'Sale value equals cost, so there is no gain and no tax.'
        : `No tax is payable. ${x.longTerm ? 'A long-term loss can be set off only against long-term gains' : 'A short-term loss can be set off against any capital gain'}, this year or in the next ${RULES.lossCarriedForYears} years.`)
      : x.basis === 'equityLong' ? (x.taxable === 0 ? `This is a long-term gain within the ${rs(FREE)} yearly exemption, so no tax is payable.`
        : `Held ${term}, so this is a long-term gain. ${rs(x.exempt)} is exempt and the balance is taxed at ${x.ratePct}% plus ${CESS_PCT}% cess.`)
      : x.basis === 'equityShort' ? `Short-term gain, taxed at ${x.ratePct}% plus cess. If held for more than ${x.thresholdMonths} months, the tax would be ${rs(capitalGain({ ...input(v), heldMonths: x.thresholdMonths + 1 }).tax)}.`
      : x.basis === 'propertyChoice' ? `Bought before 23 July 2024, so you pay the lower of ${LONG} without indexation (${rs(c!.plainTotal)}) and ${INDEXED} with indexation (${rs(c!.indexedTotal)}).`
      : x.basis === 'slab' ? (asset === 'debtNew' ? `Debt fund units bought from 1 April 2023 are always taxed at your slab rate, ${v.slab}% here, plus ${CESS_PCT}% cess.`
        : `${byMonths(v) ? `Held ${term}` : `Bought in ${fy(v.bought!)}`}, so this is a short-term gain taxed at your slab rate, ${v.slab}% here, plus ${CESS_PCT}% cess.`)
      : `${asset === 'property' ? (v.bought === 2024 ? 'Bought on or after 23 July 2024 and held' : 'Held') : asset === 'debtOld' ? 'Bought before 1 April 2023 and held' : 'Held'} more than ${x.thresholdMonths} months, so this is a long-term gain taxed at ${x.ratePct}% without indexation, plus ${CESS_PCT}% cess.`;
    return {
      caseLine: `${NAME[asset]} sold for ${short(x.sale)}, cost ${short(x.cost)}, ${bought}`,
      headline: { label: 'Capital gains tax', value: rs(x.tax) },
      figures: [
        x.gain < 0 ? { label: 'Capital loss', value: rs(x.loss), tone: 'bad' as const } : { label: 'Capital gain', value: rs(x.gain) },
        { label: 'Taxed as', value: taxedAs(x, v.slab!) },
        ...(c ? [{ label: c.taken === 'indexed' ? 'Saved with indexation' : 'Saved without indexation', value: rs(c.saved), tone: 'good' as const }] : []),
      ],
      split: x.sale > 0 ? [{ label: 'Amount after tax', value: x.kept, shown: rs(x.kept) }, { label: 'Tax', value: x.tax, shown: rs(x.tax) }, ...(x.expenses > 0 ? [{ label: 'Selling expenses', value: x.expenses, shown: rs(x.expenses) }] : [])] : undefined,
      bars: { title: 'Gain and tax', rows: [{ name: 'Purchase cost', value: x.cost, shown: rs(x.cost) }, ...(x.gain > 0 ? [{ name: 'Capital gain', value: x.gain, shown: rs(x.gain) }] : []), ...(x.basis === 'equityLong' ? [{ name: 'Taxable gain', value: x.taxable, shown: rs(x.taxable) }] : []), { name: 'Capital gains tax', value: x.tax, shown: rs(x.tax), lit: true }, { name: 'Amount after tax', value: Math.max(0, x.kept), shown: rs(x.kept) }] },
      insight,
      working,
    };
  },
  title: () => 'Capital Gains Tax Calculator FY 2026-27: LTCG and STCG',
  description: (r) => `${r.caseLine}: ${r.headline.value} of tax in FY 2026-27. LTCG and STCG rates for shares, property, gold and debt funds.`,
  capsule: (r, v) => {
    const x = capitalGain(input(v));
    const how = x.basis === 'loss' ? 'There is no gain, so no tax is due on this sale'
      : x.basis === 'equityLong' ? `This is a long-term gain: up to ${rs(FREE)} a year is exempt and the rest is taxed at ${x.ratePct}%`
      : x.basis === 'equityShort' ? `This is a short-term gain taxed at ${x.ratePct}%`
      : x.basis === 'slab' ? `This gain is taxed with your other income at the slab rate, ${v.slab}% here`
      : x.basis === 'propertyChoice' ? `Because the property was bought before 23 July 2024, tax is the lower of ${LONG} without indexation and ${INDEXED} with indexation`
      : `This is a long-term gain taxed at ${x.ratePct}% without indexation`;
    return `Capital gain is the sale value less the purchase cost and selling expenses: ${rs(x.gain)} here. ${how}. Including ${CESS_PCT}% cess, the tax is ${r.headline.value} for the tax year ${RULES.taxYear}, leaving ${rs(x.kept)} after tax. Rates depend on the asset, the holding period and the date of purchase.`;
  },
  quick(v) {
    const x = input(v), cost = Math.round(x.cost);
    const sales = cost > 0 ? [0.9, 1.1, 1.25, 1.5, 2, 3, 5].map((m) => Math.round(cost * m)) : [100000, 500000, 1000000, 2500000, 5000000, 10000000];
    return {
      caption: `Capital gains tax by sale value, ${x.asset === 'goldFund' ? 'gold ETF' : NAME[x.asset].toLowerCase()} bought for ${short(cost)}`,
      head: ['Sale value', 'Gain (₹)', 'Tax (₹)', 'After tax (₹)'],
      rows: [...new Set(sales)].filter((s) => s <= 10000000000).map((sale) => {
        const y = capitalGain({ ...x, sale });
        return { cells: [rs(sale), rs(y.gain).replace('₹', ''), rs(y.tax).slice(1), rs(y.kept).replace('₹', '')], set: { sale } };
      }),
      note: 'A minus sign means a loss. Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    `For a sale in the tax year ${RULES.taxYear} (${RULES.period}) by a resident individual.`,
    `Long term means more than ${RULES.holding.listedMonths} months for listed shares, equity funds and gold ETFs, and more than ${RULES.holding.otherMonths} months for property and other gold.`,
    `The Cost Inflation Index of ${TOP_INDEX} for ${SOLD_IN} is still to be confirmed against the CBDT notification.`,
    `${CESS_PCT}% cess is included. Surcharge and the section 87A rebate are not.`,
    'Home improvement costs, reinvestment exemptions and set-off of losses are not included.',
  ],
  sources: RULES.sources.map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  related: ['income-tax-calculator', 'hra-calculator', 'salary-calculator', 'cagr-calculator', 'sip-calculator', 'home-loan-emi-calculator'],
  // The opening case, said short for the home page: the card is only ever drawn for it.
  card: (r) => `${short(EG.gain)} gain on shares, long term: ${r.headline.value} tax`,
};
export default spec;
