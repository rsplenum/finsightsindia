import type { Line, Spec } from '../kit/types';
import DATA from '../../engine/data/income-tax.json';
import { compare, nilUpTo, taxFor, type Age, type RegimeTax, type TaxIn } from '../../engine/income-tax';
import { pct, rs, short } from '../kit/format';
import { choice, rupees } from '../kit/parts';

const NAME = { new: 'new regime', old: 'old regime' } as const;
const input = (v: Record<string, number>): TaxIn => ({ salary: v.salary!, other: v.other!, age: v.age as Age, deductions: v.deductions! });

/** One regime's sum as two paper blocks: income down to taxable income, then the tax on it. */
function blocks(t: RegimeTax, x: TaxIn): { title: string; lines: Line[] }[] {
  const d = DATA[t.regime], Name = t.regime === 'new' ? 'New regime' : 'Old regime';
  return [
    { title: `${Name}: income that is taxed`, lines: [
      { label: 'Salary for the year', value: rs(x.salary) },
      ...(x.other > 0 ? [{ op: '+' as const, label: 'Other income', value: rs(x.other) }] : []),
      { op: '−', label: 'Standard deduction', note: 'from salary', value: rs(t.standard) },
      ...(t.regime === 'old' ? [{ op: '−' as const, label: 'Deductions you claim', value: rs(t.deductions) }] : []),
      { op: '=', label: 'Taxable income', note: 'to the nearest ₹10', value: rs(t.taxable) },
    ] },
    { title: `${Name}: the tax on it`, lines: [
      ...t.slabs.filter((s) => s.amount > 0).map((s, i): Line => ({
        op: i ? '+' : undefined,
        label: s.ratePct ? `${s.ratePct}% on ${rs(s.amount)}` : `Nil on the first ${rs(s.amount)}`,
        note: s.ratePct ? `the part ${s.to && s.to <= t.taxable ? `from ${short(s.from)} to ${short(s.to)}` : `above ${short(s.from)}`}` : undefined,
        value: rs(s.tax),
      })),
      ...(t.slabs.some((s) => s.amount > 0) ? [] : [{ label: 'No taxable income', value: rs(0) }]),
      { op: '=', label: 'Tax on the slabs', value: rs(t.slabTax) },
      ...(t.rebate > 0 ? [{ op: '−' as const, label: 'Rebate', note: `taxable income is within ${short(d.rebate.incomeUpTo)}`, value: rs(t.rebate) }] : []),
      ...(t.rebateRelief > 0 ? [{ op: '−' as const, label: 'Relief just above the rebate limit', note: `tax is held to the income above ${short(d.rebate.incomeUpTo)}`, value: rs(t.rebateRelief) }] : []),
      ...(t.surcharge > 0 ? [{ op: '+' as const, label: `Surcharge at ${t.surchargePct}%`, value: rs(t.surcharge) }] : []),
      ...(t.surchargeRelief > 0 ? [{ op: '−' as const, label: 'Relief at the surcharge threshold', value: rs(t.surchargeRelief) }] : []),
      { op: '+', label: `Health and Education Cess at ${DATA.cessPct}%`, value: rs(t.cess) },
      { op: '=', label: 'Income tax for the year', note: 'to the nearest ₹10', value: rs(t.tax) },
    ] },
  ];
}

// Figures the words below quote, each worked by the engine so the prose cannot drift from the calculator.
const plain = (salary: number, deductions = 0): TaxIn => ({ salary, other: 0, age: 0, deductions });
const NIL_NEW = Math.floor(nilUpTo('new') / 1000) * 1000, NIL_OLD = Math.floor(nilUpTo('old') / 1000) * 1000;
const EX = taxFor('new', plain(1500000));
const EDGE = taxFor('new', plain(NIL_NEW + 10000));
const BE15 = compare(plain(1500000)).breakEven!, BE25 = compare(plain(2500000)).breakEven!;
const OLD_CLIFF = taxFor('old', plain(NIL_OLD + 10000));
const G = DATA.guideCeilings;

const spec: Spec = {
  slug: 'income-tax-calculator',
  group: 'tax',
  name: 'Income tax',
  h1: 'Income tax calculator, FY 2026-27',
  lede: 'Old regime against new for the tax year 2026-27 (assessment year 2027-28), worked slab by slab.',
  fields: [
    rupees('salary', 'Salary for the year, before tax', 1500000, 0, 1000000000, 50000, [800000, 1200000, 1500000, 2000000, 3000000],
      { hint: 'The gross salary on your payslips for April to March, before any deduction.' }),
    rupees('deductions', 'Deductions to claim in the old regime', 150000, 0, 100000000, 10000, [0, 150000, 200000, 400000],
      { hint: '80C, 80D, exempt HRA, home-loan interest and the like, added up. Leave out the standard deduction; it is already taken off.' }),
    rupees('other', 'Other income taxed at slab rates', 0, 0, 1000000000, 10000, undefined, { more: true, hint: 'Interest, pension, rent after its own deductions. Not capital gains.' }),
    choice('age', 'Age during the year', 0, [{ value: 0, label: 'Below 60' }, { value: 1, label: '60 to 79' }, { value: 2, label: '80 or more' }], { more: true, hint: 'Changes the old regime only.' }),
  ],
  compute(v) {
    const x = input(v), c = compare(x);
    const low = c.lower === 'old' ? c.old : c.new, high = c.lower === 'old' ? c.new : c.old;
    const caseLine = `${short(x.salary)} salary${x.other > 0 ? `, ${short(x.other)} other income` : ''}, ${x.deductions > 0 ? short(x.deductions) : 'no'} old-regime deductions, tax year ${DATA.taxYear}`;
    const gross = low.gross;
    const insight =
      c.new.tax === 0 && c.old.tax === 0 ? 'No income tax in either regime at this income.'
      : c.new.tax === 0 ? `No tax in the new regime: income after the standard deduction is within ${short(DATA.new.rebate.incomeUpTo)}, so the rebate cancels all of it. No amount of deductions can make the old regime lower than nil.`
      : c.lower === 'old' ? `With ${rs(x.deductions)} of deductions the old regime is lower by ${rs(c.saving)}. It stays lower while deductions are ${rs(c.breakEven ?? 0)} or more.`
      : c.breakEven !== undefined ? `The old regime becomes lower only when its deductions reach ${rs(c.breakEven)}. You have entered ${rs(x.deductions)}.`
      : 'The two regimes come to the same tax at these figures.';
    return {
      caseLine,
      headline: { label: c.lower === 'same' ? 'Income tax for the year, either regime' : `Income tax for the year, ${NAME[low.regime]}`, value: rs(low.tax) },
      figures: [
        { label: `In the ${NAME[high.regime]}`, value: rs(high.tax) },
        { label: c.lower === 'same' ? 'Difference' : `The ${NAME[low.regime]} saves`, value: rs(c.saving), tone: c.saving > 0 ? 'good' : undefined },
        { label: 'Tax a month', value: rs(low.tax / 12) },
        { label: 'Tax as a share of income', value: pct(gross > 0 ? (low.tax / gross) * 100 : 0) },
      ],
      split: gross > 0 ? [{ label: 'You keep', value: gross - low.tax, shown: short(gross - low.tax) }, { label: 'Income tax', value: low.tax, shown: short(low.tax) }] : undefined,
      insight,
      working: [...blocks(c.new, x), ...blocks(c.old, x)],
    };
  },
  title: () => `Income tax calculator FY 2026-27 (AY 2027-28): old vs new regime`,
  description: (r) => `${r.caseLine.split(',')[0]} in FY 2026-27: ${r.headline.value} tax in the new regime, ${r.figures[0]!.value} in the old with ₹1.5 lakh of deductions. Every slab worked, with the break-even.`,
  capsule: (r, v) => {
    const c = compare(input(v));
    return `For the tax year 2026-27, a salary of ${short(v.salary!)} pays ${rs(c.new.tax)} of income tax in the new regime and ${rs(c.old.tax)} in the old regime with ${short(v.deductions!)} of deductions. The new regime is lower unless old-regime deductions reach ${rs(c.breakEven ?? 0)}. In the new regime a salary up to ${short(NIL_NEW)} pays no tax at all.`;
  },
  quick: () => ({
    caption: 'Income tax on common salaries, tax year 2026-27',
    head: ['Salary a year (₹ lakh)', 'New regime tax (₹)', 'Old regime tax, no deductions (₹)', 'Tax a month, new regime (₹)', 'Old-regime deductions that beat the new (₹)'],
    rows: [700000, 1000000, NIL_NEW, 1500000, 2000000, 2500000, 3000000, 5000000].map((salary) => {
      const c = compare(plain(salary));
      return { cells: [String(+(salary / 1e5).toFixed(2)), rs(c.new.tax).slice(1), rs(c.old.tax).slice(1), rs(c.new.tax / 12).slice(1), c.breakEven === undefined ? 'None can' : rs(c.breakEven).slice(1)], set: { salary, deductions: 0, other: 0, age: 0 } };
    }),
    note: 'Salary income only, age below 60. Tap a salary to load it above and add your own deductions.',
  }),
  sections: [
    { h: 'FY 2026-27, AY 2027-28 and tax year 2026-27 are one year', body: [
      `Income earned from 1 April 2026 to 31 March 2027 is the first to be taxed under the Income-tax Act, 2025. The new Act drops the old pair of names. What was called financial year 2026-27, with its return filed in assessment year 2027-28, is now one name: the tax year 2026-27. All three mean the same twelve months, and the rates on this page are the rates for them.`,
    ] },
    { h: 'How the tax builds up, slab by slab', body: [
      `Tax is not one rate on the whole income. In the new regime the first ${short(DATA.new.slabs[1]![0]!)} is free, the next ${short(DATA.new.slabs[2]![0]! - DATA.new.slabs[1]![0]!)} is taxed at ${DATA.new.slabs[1]![1]}%, the next at ${DATA.new.slabs[2]![1]}%, and so on up to ${DATA.new.slabs.at(-1)![1]}% on the part above ${short(DATA.new.slabs.at(-1)![0]!)}. Only the part of the income that falls inside a slab pays that slab's rate.`,
      `A salary of ${short(EX.gross)} shows it. After the ${rs(EX.standard)} standard deduction, ${short(EX.taxable)} is taxed. The slabs add up to ${rs(EX.slabTax)}, and the ${DATA.cessPct}% cess takes it to ${rs(EX.tax)}. That is ${pct((EX.tax / EX.gross) * 100)} of the salary, although the last rupee earned was taxed at 15%. The rate on the last rupee is the marginal rate; the share of the whole income is the effective rate.`,
    ] },
    { h: `Why ${short(NIL_NEW)} pays nothing and ${short(EDGE.gross)} pays ${rs(EDGE.tax)}`, body: [
      `In the new regime, when income after the standard deduction is ${short(DATA.new.rebate.incomeUpTo)} or less, the whole slab tax, up to ${rs(DATA.new.rebate.max)}, is cancelled. For a salaried person that means no tax up to ${short(NIL_NEW)} of salary.`,
      `One step above that line the full slab tax does not fall due at once. The tax is held to the income earned above ${short(DATA.new.rebate.incomeUpTo)}. A salary of ${short(EDGE.gross)} is ${rs(EDGE.taxable - DATA.new.rebate.incomeUpTo)} over, so the tax is ${rs(EDGE.taxable - DATA.new.rebate.incomeUpTo)} plus cess, ${rs(EDGE.tax)}, and not the ${rs(EDGE.slabTax * (1 + DATA.cessPct / 100))} the slabs alone would give. The cancelling is the rebate; the limit above it is marginal relief.`,
      `The old regime has a rebate too, but smaller and with no relief above it: up to ${rs(DATA.old.rebate.max)} when taxable income is within ${short(DATA.old.rebate.incomeUpTo)}. So a salary of ${short(NIL_OLD)} pays nothing in the old regime, and ${short(OLD_CLIFF.gross)} pays ${rs(OLD_CLIFF.tax)}.`,
    ] },
    { h: 'When the old regime is lower', body: [
      `The old regime has higher rates but lets a person take deductions off the income first. The new regime has lower rates and almost no deductions. So the old regime wins only when the deductions are large enough to outweigh its rates.`,
      `At ${short(1500000)} of salary that takes ${rs(BE15)} of deductions beyond the standard deduction. At ${short(2500000)} and above it takes ${rs(BE25)}. The common deductions are small beside those figures: ${short(G.sec80C)} for provident fund, life insurance, tuition fees and home-loan principal together (section 80C), ${rs(G.sec80CCD1B)} more for the National Pension System (80CCD(1B)), and ${rs(G.sec80DSelf)} for health insurance (80D; ${rs(G.sec80DSenior)} for a senior citizen). Exempt house rent allowance and home-loan interest are what usually carry a person past the line. These are the section numbers of the 1961 Act, by which the deductions are still best known.`,
      `The table above gives the break-even for each salary. For take-home pay after provident fund and tax, see the <a href="/salary-calculator/">in-hand salary calculator</a>.`,
    ] },
    { h: 'What this page leaves out', body: [
      `Capital gains on shares, mutual funds and property are taxed at their own rates and are not in this sum. Nor are business income and losses brought forward. The page does not work out the exempt part of house rent allowance: add that part to the deductions box.`,
      `Above ${short(DATA.new.surcharge[0]![0]!)} of taxable income a surcharge is added to the tax: ${DATA.new.surcharge.map((s) => `${s[1]}%`).join(', then ')} as income passes ${DATA.new.surcharge.map((s) => short(s[0]!)).join(', ')}, and ${DATA.old.surcharge.at(-1)![1]}% above ${short(DATA.old.surcharge.at(-1)![0]!)} in the old regime only. At each of those lines the extra tax is held to the extra income. The working shows the surcharge and its relief when they apply.`,
    ] },
  ],
  conventions: [
    `Rates are for the tax year ${DATA.taxYear} (${DATA.period}), for an individual resident in India.`,
    `The standard deduction is ${rs(DATA.new.standardDeduction)} in the new regime and ${rs(DATA.old.standardDeduction)} in the old. It comes off salary only, and is never more than the salary.`,
    'The deductions box is taken as typed and counts in the old regime only. The page does not check each deduction against its own ceiling.',
    'Other income is added to salary and taxed at the same slab rates.',
    'Taxable income and the final tax are each rounded to the nearest ₹10. The lines in between are shown to the rupee, so the last line can differ from their sum by a few rupees.',
    'Tax a month is the year\'s tax divided by 12. An employer\'s deduction can differ from month to month.',
    'Age 60 and above changes the old regime\'s slabs only. The new regime has one set of slabs for every age.',
  ],
  sources: DATA.sources.slice(0, 6).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  related: ['salary-calculator', 'epf-calculator', 'ppf-calculator', 'home-loan-emi-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} in the new regime`,
};
export default spec;
