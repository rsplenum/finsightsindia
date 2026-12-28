import type { Result, Spec, Values } from '../kit/types';
import { netWorth, type NetWorth } from '../../engine/net-worth';
import { pct, rs, short } from '../kit/format';
import { paperSum, rupees } from '../kit/parts';
import { none, plain } from '../kit/lending';

const NAMES = { cash: 'Cash and FDs', equity: 'Shares and mutual funds', retirement: 'EPF, PPF and NPS', gold: 'Gold', property: 'Real estate' } as const;
const KEYS = Object.keys(NAMES) as (keyof typeof NAMES)[];
/** What the reader adds under "More options" (a car, a business, money lent) counts as an asset that cannot be sold in a day. */
const at = (v: Values): NetWorth => netWorth({ cash: v.cash!, equity: v.equity!, retirement: v.retirement!, gold: v.gold!, property: v.property! + v.other!, homeLoan: v.homeLoan!, otherDebt: v.debt! });
const PEOPLE: [string, Values][] = [
  ['Early career', { cash: 300000, equity: 250000, retirement: 200000, gold: 100000, property: 0, homeLoan: 0, debt: 350000 }],
  ['Mid-career homeowner', { cash: 500000, equity: 1200000, retirement: 1500000, gold: 400000, property: 8000000, homeLoan: 4500000, debt: 300000 }],
  ['Debt-free accumulator', { cash: 1500000, equity: 5000000, retirement: 3000000, gold: 800000, property: 9000000, homeLoan: 0, debt: 0 }],
  ['Pre-retirement', { cash: 4000000, equity: 6000000, retirement: 9000000, gold: 1500000, property: 15000000, homeLoan: 800000, debt: 0 }],
];
const D = PEOPLE[1]![1], one = { slim: 'list' as const };
const box = (id: string, label: string, step: number) => rupees(id, label, D[id]!, 0, 10000000000, step, undefined, one);

const spec: Spec = {
  slug: 'net-worth-calculator',
  group: 'basics',
  rank: 3,
  name: 'Net worth',
  h1: 'Net worth calculator',
  lede: 'Everything you own, less everything you owe.',
  fields: [
    box('cash', NAMES.cash, 50000), box('equity', NAMES.equity, 50000), box('retirement', NAMES.retirement, 50000), box('gold', NAMES.gold, 50000), box('property', NAMES.property, 100000),
    box('homeLoan', 'Home loan outstanding', 100000), box('debt', 'Other loans and card dues', 10000),
    rupees('other', 'Other assets', 0, 0, 10000000000, 50000, undefined, { more: true, hint: 'A car, a business share, or money lent, at what you could sell or recover it for today.' }),
  ],
  compute(v): Result {
    const n = at(v), caseLine = `${short(n.assets)} of assets and ${short(n.debts)} of loans`;
    if (n.assets <= 0 && n.debts <= 0) return none(caseLine, 'Enter at least one asset or loan.');
    const rows = [...KEYS.map((k) => ({ name: NAMES[k] as string, value: v[k]! })), ...(v.other! > 0 ? [{ name: 'Other assets', value: v.other! }] : [])], most = Math.max(...rows.map((r) => r.value));
    const own = paperSum(), owe = paperSum(); let first = true;
    for (const r of rows) { if (first) own.start(r.name, r.value); else own.plus(r.name, r.value); first = false; }
    own.total('Total assets');
    owe.start('Home loan outstanding', v.homeLoan!).plus('Other loans and card dues', v.debt!).total('Total liabilities');
    return {
      caseLine,
      headline: { label: 'Total net worth', value: short(n.net) },
      figures: [{ label: 'Liquid net worth', value: short(n.liquid), ...(n.liquid < 0 ? { tone: 'bad' as const } : {}) }, { label: 'Total assets', value: short(n.assets) }, { label: 'Total liabilities', value: short(n.debts) }, { label: 'Debt-to-asset ratio', value: n.debtPct === undefined ? 'No assets' : pct(n.debtPct, 1) }],
      split: n.net > 0 ? [{ label: 'Net worth', value: n.net, shown: short(n.net) }, { label: 'Owed to lenders', value: n.debts, shown: short(n.debts) }] : undefined,
      insight: n.net < 0 ? `You owe ${short(-n.net)} more than you own.` : n.liquid < 0 ? `Loans and card dues exceed your liquid assets by ${short(-n.liquid)}.` : `${pct(n.liquidPct!, 0)} of your assets can be turned into cash quickly.`,
      working: [
        { title: 'Total assets', lines: own.lines },
        { title: 'Total liabilities', lines: owe.lines },
        { title: 'Total net worth', lines: [
          { label: 'Total assets', value: rs(n.assets) }, { op: '−', label: 'Total liabilities', value: rs(n.debts) }, { op: '=', label: 'Total net worth', value: rs(n.net) },
        ] },
        { title: 'Liquid net worth', lines: [
          { label: 'Cash and FDs', value: rs(v.cash!) }, { op: '+', label: 'Shares and mutual funds', value: rs(v.equity!) }, { op: '+', label: 'Gold', value: rs(v.gold!) },
          { op: '−', label: 'Other loans and card dues', value: rs(v.debt!) }, { op: '=', label: 'Liquid net worth', value: rs(n.liquid) },
        ] },
      ],
      bars: {
        title: 'What your assets are made of',
        rows: rows.map((r) => ({ name: r.name, value: r.value, shown: `${short(r.value)}, ${n.assets > 0 ? pct((r.value / n.assets) * 100, 0) : '0%'}`, lit: r.value > 0 && r.value === most })),
        scale: { title: 'Loans against assets', at: { name: 'Total liabilities', value: n.debts, shown: short(n.debts) }, to: { name: 'Total assets', value: n.assets, shown: short(n.assets) } },
      },
    };
  },
  title: () => 'Net Worth Calculator India: Assets, Loans & Liquid Wealth',
  description: (r) => `${r.caseLine} is a net worth of ${r.headline.value}. Add up savings, EPF, gold and property, less loans.`,
  capsule: (r, v) => { const n = at(v); return `Net worth is what you own less what you owe. With ${short(n.assets)} of assets and ${short(n.debts)} of loans, your net worth is ${r.headline.value}. Your liquid net worth, which leaves out real estate, the home loan and locked retirement accounts, is ${r.figures[0]!.value}. ${n.debtPct === undefined ? 'You have no assets to set against your loans.' : `Lenders' claims are ${pct(n.debtPct, 1)} of your assets, the debt-to-asset ratio.`}`; },
  quick(v) {
    return {
      caption: 'Net worth of four example households',
      head: ['Household', 'Total assets (₹)', 'Liabilities (₹)', 'Net worth (₹)', 'Liquid share (%)', 'Debt ratio (%)'],
      rows: PEOPLE.map(([name, set]) => { const n = at({ ...v, ...set }); return { cells: [name, plain(n.assets), plain(n.debts), plain(n.net), n.liquidPct!.toFixed(1), n.debtPct!.toFixed(1)], set }; }),
      bar: 2,
      note: `Illustrative figures, not averages.${v.other! > 0 ? ` Your other assets of ${short(v.other!)} are added to each.` : ''} Liquid share is cash, funds, shares and gold as a part of all assets. Tap a household to load it.`,
    };
  },
  conventions: [
    'Every asset is taken at the value you enter. Use what it would sell for today, not what you paid.',
    'Liquid assets are cash, FDs, shares, mutual funds and gold. Real estate, EPF, PPF, NPS and other assets are left out.',
    'The home loan is set against the home, so it is not taken off liquid net worth. Other loans and card dues are.',
    'Tax on selling, brokerage and early-withdrawal penalties are not deducted.',
  ],
  checked: '2026-12-28',
  related: ['retirement-calculator', 'sip-calculator', 'loan-prepayment-calculator', 'inflation-calculator'],
  card: (r) => `${r.caseLine}: net worth ${r.headline.value}`,
};
export default spec;
