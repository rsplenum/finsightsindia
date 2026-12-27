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
    ? [...(asset === 'property' ? [{ label: 'Bought in the financial year', value: fy(v.bought!) }] : []),
      { label: 'Held', value: `${v.held} months` }, { label: 'Long term when held more than', value: `${x.thresholdMonths} months` }, { label: 'So the gain is', value: is }]
    : asset === 'property'
      ? [{ label: 'Bought in the financial year', value: fy(v.bought!) }, { label: 'Sold in the financial year', value: SOLD_IN },
        { label: 'So the gain is', note: x.longTerm ? `held more than ${x.thresholdMonths} months` : `held ${x.thresholdMonths} months or less`, value: is }]
      : [{ label: 'Units bought', value: asset === 'debtNew' ? 'From 1 April 2023' : 'Before 1 April 2023' },
        { label: 'So the gain is', note: asset === 'debtNew' ? 'however long the units were held' : `held more than ${x.thresholdMonths} months by ${SOLD_IN}`, value: is }];
  return { title: 'Long term or short term', lines };
}

// The cases the words below quote, each worked by the engine.
const D = { asset: 1, gold: 0, debt: 1, sale: 1000000, cost: 600000, bought: 2015, cutoff: 1, held: 24, slab: 30, expenses: 0, used: 0 };
const EG = capitalGain(input(D)), EG_SHORT = capitalGain({ ...input(D), heldMonths: 12 });
const HOME: GainIn = { ...input(D), asset: 'property', sale: 10000000, cost: 4000000, boughtIn: 2015 };
const EG_PLAIN = capitalGain(HOME), EG_INDEXED = capitalGain({ ...HOME, sale: 12000000, cost: 5000000, boughtIn: 2010 });
const EG_NIL = capitalGain({ ...HOME, sale: 10000000, cost: 5000000, boughtIn: 2010 });

const spec: Spec = {
  slug: 'capital-gains-tax-calculator',
  group: 'tax',
  rank: 4,
  name: 'Capital gains tax',
  h1: 'Capital gains calculator, FY 2026-27',
  lede: 'Tax on selling shares, property, gold or debt funds: the term, the rate and the cash kept.',
  fields: [
    choice('asset', 'What was sold', D.asset, [{ value: 1, label: 'Equity' }, { value: 2, label: 'Property' }, { value: 3, label: 'Gold' }, { value: 4, label: 'Debt funds' }],
      { hint: 'Equity means listed shares and equity mutual funds, sold with securities transaction tax paid.' }),
    choice('gold', 'Which gold', D.gold, [{ value: 0, label: 'Physical or digital gold' }, { value: 1, label: 'Gold ETF, listed' }], { when: (v) => v.asset === 3 }),
    choice('debt', 'When the units were bought', D.debt, [{ value: 1, label: 'From 1 April 2023' }, { value: 0, label: 'Before 1 April 2023' }], { when: (v) => v.asset === 4 }),
    rupees('sale', 'Sale value', D.sale, 0, 10000000000, 50000, [500000, 1000000, 2500000, 10000000], { slide: [0, 50000000] }),
    rupees('cost', 'Cost of buying', D.cost, 0, 10000000000, 50000, [300000, 600000, 1500000, 4000000], { slide: [0, 50000000] }),
    number('bought', 'Financial year bought', D.bought, FIRST_INDEX_YEAR, SALE_YEAR, 1, '', [2005, 2010, 2015, 2020, 2024],
      { when: (v) => v.asset === 2, read: fy, slide: [FIRST_INDEX_YEAR, SALE_YEAR], hint: `The year in which that financial year began: 2015 for April 2015 to March 2016. Bought before April 2001: type 2001, and the cost may be the fair market value on 1 April 2001.` }),
    choice('cutoff', 'Bought before 23 July 2024?', D.cutoff, [{ value: 1, label: 'Before 23 July 2024' }, { value: 0, label: 'On or after 23 July 2024' }], { when: (v) => v.asset === 2 && v.bought === 2024 }),
    months('held', 'Months held', D.held, 1, 600, [6, 12, 13, 24, 25, 60], { when: byMonths, slide: [1, 72] }),
    choice('slab', 'Your income-tax slab rate', D.slab, SLABS.map((r) => ({ value: r, label: `${r}%` })),
      { when: (v) => assetOf(v) !== 'equity' && !long(v), hint: 'The rate on the top part of your other income. This gain is added to that income and taxed with it.' }),
    rupees('expenses', 'Cost of selling', D.expenses, 0, 1000000000, 5000, undefined, { more: true, hint: 'Brokerage, a broker\'s commission or legal fees paid for this sale alone. Securities transaction tax is not allowed as a cost.' }),
    rupees('used', `Of the ${short(FREE)} exemption, used by other sales this year`, D.used, 0, FREE, 5000, undefined,
      { more: true, when: (v) => assetOf(v) === 'equity' && long(v), hint: `The first ${rs(FREE)} of long-term gains on shares and equity funds in a tax year is not taxed. Type what other sales this year have already taken of it.` }),
  ],
  compute(v) {
    const x = capitalGain(input(v)), asset = assetOf(v), c = x.choice;
    const sell: Line[] = x.expenses > 0 ? [{ op: '−', label: 'Cost of selling', value: rs(x.expenses) }] : [];
    const cessName = `Health and Education Cess at ${CESS_PCT}%`;
    const bought = asset === 'property' ? `bought ${fy(v.bought!)}` : asset === 'debtNew' ? 'bought from 1 April 2023' : asset === 'debtOld' ? 'bought before 1 April 2023' : `held ${v.held} months`;
    const working: Working[] = [
      { title: 'The gain', lines: [{ label: 'Sale value', value: rs(x.sale) }, { op: '−', label: 'Cost of buying', value: rs(x.cost) }, ...sell,
        { op: '=', label: x.gain < 0 ? 'Capital gain, below nothing' : 'Capital gain', note: x.gain < 0 ? `a loss of ${rs(x.loss)}` : undefined, value: rs(x.gain) }] },
      termBlock(v, x),
    ];
    if (x.gain > 0 && x.basis === 'equityLong') working.push({ title: 'What is taxed', lines: [
      { label: 'Capital gain', value: rs(x.gain) },
      { op: '−', label: 'Exempt this tax year', note: v.used! > 0 ? `${rs(FREE)} a year, of which ${rs(Math.min(v.used!, FREE))} is already used` : `the first ${rs(FREE)} of such gains in a year`, value: rs(x.exempt) },
      { op: '=', label: 'Taxable gain', value: rs(x.taxable) },
    ] });
    if (x.gain > 0 && c) {
      const i = c.indexed, clear = x.sale - x.expenses - i.indexedCost;
      working.push(
        { title: `Way 1: ${LONG} of the gain as it is`, lines: paperSum().start(`${LONG} of ${rs(x.gain)}`, c.plainTax).plus(cessName, (c.plainTax * CESS_PCT) / 100).total('Tax this way').lines },
        { title: `Way 2: ${INDEXED} after the cost is raised for inflation`, lines: [
          { label: 'Cost of buying', value: rs(x.cost) },
          { op: '×', label: `Index for ${SOLD_IN} ÷ index for ${fy(i.boughtIn)}`, note: 'Cost Inflation Index', value: `${i.indexTo} ÷ ${i.indexFrom}` },
          { op: '=', label: 'Indexed cost', value: rs(i.indexedCost) },
          ...(clear >= 0
            ? [{ label: 'Sale value', value: rs(x.sale) }, ...sell, { op: '−' as const, label: 'Indexed cost', value: rs(i.indexedCost) }, { op: '=' as const, label: 'Gain after indexation', value: rs(i.gain) }]
            : [{ label: x.expenses > 0 ? 'Sale value less cost of selling' : 'Sale value', value: rs(x.sale - x.expenses) },
              { label: 'Gain after indexation', note: 'the indexed cost is more than the sale brought in; this makes no loss to carry forward', value: rs(0) }]),
          ...paperSum().start(`${INDEXED} of ${rs(i.gain)}`, i.tax).plus(cessName, (i.tax * CESS_PCT) / 100).total('Tax this way').lines,
        ] },
        { title: 'The lower of the two is the tax', lines: [
          { label: `Way 1: ${LONG}, no indexation`, note: c.taken === 'plain' ? 'the lower' : undefined, value: rs(c.plainTotal) },
          { label: `Way 2: ${INDEXED}, with indexation`, note: c.taken === 'indexed' ? 'the lower' : undefined, value: rs(c.indexedTotal) },
          { op: '=', label: 'Tax on this gain', value: rs(x.tax) },
          { label: 'Saved by having both ways open', value: rs(c.saved) },
        ] },
      );
    } else if (x.gain > 0) {
      working.push({ title: 'The tax', lines: paperSum()
        .start(`${x.ratePct}% of ${rs(x.taxable)}`, x.baseTax, x.basis === 'slab' ? 'your slab rate, on the whole gain' : x.basis === 'equityLong' ? 'on the taxable gain' : 'on the whole gain')
        .plus(cessName, x.cess).total('Tax on this gain').lines });
    }
    working.push({ title: 'What is left in hand', lines: [{ label: 'Sale value', value: rs(x.sale) }, ...sell, { op: '−', label: 'Tax on this gain', value: rs(x.tax) }, { op: '=', label: 'Cash kept after tax', value: rs(x.kept) }] });

    const term = `${x.longTerm ? 'more than' : 'not more than'} ${x.thresholdMonths} months`;
    const insight =
      x.basis === 'loss' ? (x.gain === 0 ? 'The sale brought in exactly what the asset cost, so there is no gain and no tax.'
        : `The sale made a ${x.longTerm ? 'long' : 'short'}-term loss of ${rs(x.loss)}, so there is no tax on it. ${x.longTerm ? 'A long-term loss can be set only against a long-term gain' : 'A short-term loss can be set against any capital gain'}, this year or in the next ${RULES.lossCarriedForYears} tax years.`)
      : x.basis === 'equityLong' ? (x.taxable === 0 ? `Held ${term}, so the gain is long term, and all of it falls within the ${rs(FREE)} a year that is not taxed.`
        : `Held ${term}, so the gain is long term. ${rs(x.exempt)} of it is exempt this year and the other ${rs(x.taxable)} is taxed at ${x.ratePct}%, with ${CESS_PCT}% cess on the tax.`)
      : x.basis === 'equityShort' ? `Held ${term}, so the gain is short term: ${x.ratePct}% on all of it, with ${CESS_PCT}% cess. Sold after more than ${x.thresholdMonths} months, the same gain would pay ${rs(capitalGain({ ...input(v), heldMonths: x.thresholdMonths + 1 }).tax)}.`
      : x.basis === 'propertyChoice' ? `Bought before 23 July 2024, so the tax is the lower of two ways: ${LONG} of the gain as it is (${rs(c!.plainTotal)}) or ${INDEXED} of the gain after the cost is raised for inflation (${rs(c!.indexedTotal)}). ${c!.taken === 'indexed' ? 'Indexation' : 'The plain way'} is lower here by ${rs(c!.saved)}.`
      : x.basis === 'slab' ? (asset === 'debtNew' ? `Units of a debt fund bought from 1 April 2023 are taxed as short term however long they are held: the gain is added to income and taxed at the slab rate, ${v.slab}% here, with ${CESS_PCT}% cess.`
        : `${byMonths(v) ? `Held ${term}` : `Bought in ${fy(v.bought!)}`}, so the gain is short term: it is added to income and taxed at the slab rate, ${v.slab}% here, with ${CESS_PCT}% cess.`)
      : `${asset === 'property' ? (v.bought === 2024 ? 'Bought on or after 23 July 2024 and held' : 'Held') : asset === 'debtOld' ? 'Bought before 1 April 2023 and held' : 'Held'} more than ${x.thresholdMonths} months, so the gain is long term: ${x.ratePct}% on all of it with no indexation, and ${CESS_PCT}% cess on the tax.`;
    return {
      caseLine: `${NAME[asset]} sold for ${short(x.sale)}, cost ${short(x.cost)}, ${bought}`,
      headline: { label: 'Tax on this gain', brief: 'Tax on the gain', value: rs(x.tax) },
      figures: [
        x.gain < 0 ? { label: 'Capital loss', value: rs(x.loss), tone: 'bad' as const } : { label: 'Capital gain', value: rs(x.gain) },
        { label: 'Taxed as', value: taxedAs(x, v.slab!) },
        ...(c ? [{ label: c.taken === 'indexed' ? 'Indexation saves' : 'The plain way saves', value: rs(c.saved), tone: 'good' as const }] : []),
      ],
      split: x.sale > 0 ? [{ label: 'Cash kept', value: x.kept, shown: rs(x.kept) }, { label: 'Tax', value: x.tax, shown: rs(x.tax) }, ...(x.expenses > 0 ? [{ label: 'Cost of selling', value: x.expenses, shown: rs(x.expenses) }] : [])] : undefined,
      insight,
      working,
    };
  },
  title: () => `Capital gains tax calculator FY 2026-27: LTCG and STCG on shares, property, gold and debt funds`,
  description: (r) => `${r.caseLine}: ${r.headline.value} of tax in FY 2026-27. Long and short term worked for shares, property, gold and debt funds, with ${LONG} against ${INDEXED} indexed for property bought before 23 July 2024.`,
  capsule: (r, v) => {
    const x = capitalGain(input(v));
    const how = x.basis === 'loss' ? 'There is no gain, so no tax is due on this sale'
      : x.basis === 'equityLong' ? `The gain is long term: the first ${rs(FREE)} of such gains in a year is exempt and the rest is taxed at ${x.ratePct}%`
      : x.basis === 'equityShort' ? `The gain is short term and taxed at ${x.ratePct}%`
      : x.basis === 'slab' ? `The gain is short term and taxed with other income at the slab rate, ${v.slab}% here`
      : x.basis === 'propertyChoice' ? `The gain is long term and, as the property was bought before 23 July 2024, the tax is the lower of ${LONG} without indexation and ${INDEXED} with it`
      : `The gain is long term and taxed at ${x.ratePct}% with no indexation`;
    return `A capital gain is the sale value less what the asset cost to buy and to sell: ${rs(x.gain)} here. ${how}. With the ${CESS_PCT}% cess the tax comes to ${r.headline.value} for the tax year ${RULES.taxYear}, which leaves ${rs(x.kept)} of the sale value in hand.`;
  },
  quick(v) {
    const x = input(v), cost = Math.round(x.cost);
    const sales = cost > 0 ? [0.9, 1.1, 1.25, 1.5, 2, 3, 5].map((m) => Math.round(cost * m)) : [100000, 500000, 1000000, 2500000, 5000000, 10000000];
    return {
      caption: `Tax by sale value, on ${x.asset === 'goldFund' ? 'a gold ETF' : NAME[x.asset].toLowerCase()} bought for ${short(cost)}`,
      head: ['Sold for', 'Gain (₹)', 'Tax (₹)', 'Cash kept (₹)'],
      rows: [...new Set(sales)].filter((s) => s <= 10000000000).map((sale) => {
        const y = capitalGain({ ...x, sale });
        return { cells: [rs(sale), rs(y.gain).replace('₹', ''), rs(y.tax).slice(1), rs(y.kept).replace('₹', '')], set: { sale } };
      }),
      note: 'Tap a sale value to set it. A minus sign in the gain is a loss. Everything else stays as you set it.',
    };
  },
  sections: [
    { h: 'What is a capital gain, and when is it taxed?', body: [
      'Selling an asset for more than it cost leaves a gain: the sale value, less what was paid to buy the asset, less what was spent on the sale itself. That gain is income of the year of sale and is taxed in that year, whether or not the money is spent.',
      `How it is taxed depends on two things: what the asset is, and how long it was held. An asset held past a set time gives a long-term gain, taxed at a flat ${LONG}. One sold sooner gives a short-term gain, taxed at ${EQ.shortPct}% for listed shares and equity funds, and at the seller's own slab rate for everything else. On top of the tax comes a ${CESS_PCT}% cess.`,
    ] },
    { h: 'Listed shares and equity funds', body: [
      `Shares listed on a stock exchange and units of equity mutual funds turn long term after ${RULES.holding.listedMonths} months. The first ${rs(FREE)} of long-term gains from them in a tax year is not taxed at all, and the rest is taxed at ${EQ.longPct}%. The ${rs(FREE)} is one allowance for the whole year across every such sale, which is why the page asks how much of it other sales have used.`,
      `On a sale at ${short(EG.sale)} of shares that cost ${short(EG.cost)}, the gain is ${rs(EG.gain)}. Held more than ${RULES.holding.listedMonths} months, ${rs(EG.exempt)} is exempt, ${rs(EG.taxable)} is taxed, and the tax with cess is ${rs(EG.tax)}. Sold at ${RULES.holding.listedMonths} months or sooner, the whole gain is taxed at ${EQ.shortPct}% and the tax is ${rs(EG_SHORT.tax)}.`,
      'These rates apply where securities transaction tax was paid on the sale, as it is on a stock exchange and on redeeming an equity fund. The rebate that brings tax to nil on small incomes is not set against tax on these long-term gains.',
    ] },
    { h: 'Property: two ways, where it was bought before 23 July 2024', body: [
      `Land or a building turns long term after ${RULES.holding.otherMonths} months, and the long-term gain is taxed at ${LONG} of the plain gain, with nothing added to the cost for inflation.`,
      `A resident individual or Hindu undivided family who bought the property before 23 July 2024 has a second way open, and pays whichever is less. The second way first raises the cost for inflation, by the Cost Inflation Index of the year of sale over the index of the year of purchase, and then taxes the smaller gain at ${INDEXED}. The page works both and takes the lower.`,
      `Neither way always wins. A property bought in ${fy(EG_PLAIN.choice!.indexed.boughtIn)} for ${short(EG_PLAIN.cost)} and sold for ${short(EG_PLAIN.sale)} pays ${rs(EG_PLAIN.choice!.plainTotal)} the plain way and ${rs(EG_PLAIN.choice!.indexedTotal)} with indexation, so the plain way is taken. One bought in ${fy(EG_INDEXED.choice!.indexed.boughtIn)} for ${short(EG_INDEXED.cost)} and sold for ${short(EG_INDEXED.sale)} pays ${rs(EG_INDEXED.choice!.plainTotal)} the plain way and ${rs(EG_INDEXED.choice!.indexedTotal)} with indexation. Where a price has risen fast, the lower rate wins; where it has barely kept up with inflation, indexation wins.`,
      `Sold for ${short(EG_NIL.sale)} instead, that second property has an indexed cost of ${rs(EG_NIL.choice!.indexed.indexedCost)}, more than the sale brings in. The tax is then ${rs(EG_NIL.tax)}. That is as far as it goes: the comparison can bring the tax to nothing, but it does not create a loss to carry forward.`,
    ] },
    { h: 'Gold and debt funds', body: [
      `Physical gold, jewellery and digital gold turn long term after ${RULES.holding.otherMonths} months. Units of a gold fund listed on a stock exchange turn long term after ${RULES.holding.listedMonths}. In both cases the long-term gain is taxed at ${LONG} with no indexation, and a short-term gain at the slab rate.`,
      `A Sovereign Gold Bond is treated apart. From 1 April 2026 its redemption is free of tax only for an individual who subscribed at the original issue and held the bond until it matured. On a bond bought later on a stock exchange, or sold before it matured, the gain is taxed. This page does not work the bond out.`,
      `Debt funds are the exception to the holding period. Units of a fund that keeps more than 65% in debt and money-market instruments, bought on or after 1 April 2023, always give a short-term gain taxed at the slab rate, however long they are held. Units bought before that date and sold in ${SOLD_IN} have been held more than ${RULES.holding.otherMonths} months, so the gain is long term at ${LONG}.`,
    ] },
    { h: 'What if the sale makes a loss?', body: [
      `A sale for less than the asset cost makes a capital loss, and no tax is due on it. The loss still has a use. A short-term loss can be set against any capital gain of the year; a long-term loss only against a long-term gain. What cannot be used in the year is carried forward and set against capital gains of the next ${RULES.lossCarriedForYears} tax years.`,
      'The page shows the loss and the cash kept. It does not set a loss against other gains, since it works one sale at a time.',
    ] },
    { h: 'What does this page leave out?', body: [
      `It works one sale by a resident individual in the tax year ${RULES.taxYear}. It leaves out surcharge, which is charged on higher incomes and is held to ${RULES.surchargeCapPct}% on tax on these gains. It takes the gain as the top part of income, so it does not use up any income left under the amount that is not taxed, or the rebate.`,
      'It does not reduce the gain for money put into another house or into specified bonds, which the Act allows under conditions of its own. It takes the cost as typed: money spent on improving a property can be added to the cost before typing it, but then the indexed figure treats it as spent in the year of purchase.',
      'To see the tax on other income, use the <a href="/income-tax-calculator/">income tax calculator</a>.',
    ] },
  ],
  conventions: [
    `For a sale in the tax year ${RULES.taxYear} (${RULES.period}) by a resident individual, under sections 196, 197 and 198 of the Income-tax Act, 2025.`,
    'Capital gain = sale value − cost of buying − cost of selling. Taxable gain = gain − exemption. Tax = taxable gain × rate, plus cess. Cash kept = sale value − cost of selling − tax.',
    `Long term means held more than ${RULES.holding.listedMonths} months for listed shares, equity fund units and a listed gold fund, and more than ${RULES.holding.otherMonths} months for property and other gold. For property the term follows the financial year of purchase; only a purchase in 2024-25 needs the months held.`,
    `Property bought before 23 July 2024 and held long term: tax is the lower of ${LONG} of the gain and ${INDEXED} of the gain with the cost multiplied by the Cost Inflation Index of ${SOLD_IN} (${TOP_INDEX}) over the index of the year of purchase. The indexed cost is taken to the rupee.`,
    `The Cost Inflation Index table, with ${TOP_INDEX} for ${SOLD_IN}, is as the site's owner gave it from the Central Board of Direct Taxes' notifications; this page could not read the notification itself.`,
    `A gain taxed at the slab rate is taxed wholly at the rate you choose. The ${CESS_PCT}% cess is added to every tax; surcharge and the rebate are left out. The tax is rounded to the rupee.`,
    'The cost of improving a property, exemptions for buying another asset, and the setting of a loss against other gains are not worked.',
  ],
  sources: RULES.sources.map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  related: ['income-tax-calculator', 'hra-calculator', 'salary-calculator', 'cagr-calculator', 'sip-calculator', 'home-loan-emi-calculator'],
  // The opening case, said short for the home page: the card is only ever drawn for it.
  card: (r) => `${short(EG.gain)} gain on shares, long term: ${r.headline.value} tax`,
};
export default spec;
