import type { Line, Spec } from '../kit/types';
import DATA from '../../engine/data/income-tax.json';
import { compare, nilUpTo, taxFor, type Age, type RegimeTax, type TaxIn } from '../../engine/income-tax';
import { pct, rs, short } from '../kit/format';
import { choice, rupees } from '../kit/parts';
import { REGIME as NAME, taxLines, taxed } from '../kit/tax-parts';
import { paperSum } from '../kit/parts';

const input = (v: Record<string, number>): TaxIn => ({ salary: v.salary!, other: v.other!, age: v.age as Age, deductions: v.deductions! });

/** One regime's sum as two paper blocks: income down to taxable income, then the tax on it. */
function blocks(t: RegimeTax, x: TaxIn): { title: string; lines: Line[] }[] {
  const Name = t.regime === 'new' ? 'New regime' : 'Old regime';
  return [
    { title: `${Name}: income that is taxed`, lines: taxed((() => {
      const sum = paperSum().start('Salary for the year', x.salary);
      if (x.other > 0) sum.plus('Other income', x.other);
      sum.less('Standard deduction', t.standard, 'from salary');
      if (t.regime === 'old') sum.less('Deductions you claim', t.deductions);
      return sum;
    })(), t.taxable, 'Taxable income').lines },
    { title: `${Name}: the tax on it`, lines: taxLines(t) },
  ];
}

// Figures the words below quote, each worked by the engine so the prose cannot drift from the calculator.
const plain = (salary: number, deductions = 0): TaxIn => ({ salary, other: 0, age: 0, deductions });
const deducted = (d: number) => (d > 0 ? `${short(d)} of deductions` : 'no deductions');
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
      { slide: [0, 20000000], hint: 'The gross salary on your payslips for April to March, before any deduction.' }),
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
      headline: { label: c.lower === 'same' ? 'Income tax for the year, either regime' : `Income tax for the year, ${NAME[low.regime]}`, brief: c.lower === 'same' ? 'Tax, either regime' : `Tax, ${NAME[low.regime]}`, value: rs(low.tax) },
      figures: [
        { label: `In the ${NAME[high.regime]}`, value: rs(high.tax) },
        { label: c.lower === 'same' ? 'Difference' : `The ${NAME[low.regime]} saves`, value: rs(c.saving), tone: c.saving > 0 ? 'good' : undefined },
        { label: 'Tax a month', value: rs(low.tax / 12) },
        { label: 'Effective tax rate', value: pct(gross > 0 ? (low.tax / gross) * 100 : 0) },
      ],
      compare: [c.new, c.old].map((t) => ({ label: NAME[t.regime].replace(/^./, (l) => l.toUpperCase()), value: t.tax, shown: rs(t.tax), on: c.lower !== 'same' && t === low })),
      split: gross > 0 ? [{ label: 'You keep', value: gross - low.tax, shown: short(gross - low.tax) }, { label: 'Income tax', value: low.tax, shown: short(low.tax) }] : undefined,
      insight,
      working: [...blocks(c.new, x), ...blocks(c.old, x)],
    };
  },
  title: () => `Income tax calculator FY 2026-27 (AY 2027-28): old vs new regime`,
  description: (r) => `${r.caseLine.split(',')[0]} in FY 2026-27: ${r.headline.value} tax in the new regime, ${r.figures[0]!.value} in the old with ₹1.5 lakh of deductions. Every slab worked, with the break-even.`,
  capsule: (r, v) => {
    const c = compare(input(v));
    const tips = c.breakEven === undefined ? 'No deductions can make the old regime the lower one, because the new regime already asks for nothing.'
      : c.breakEven === 0 ? 'The old regime is the lower one here even with no deductions.'
      : `The new regime is lower unless old-regime deductions reach ${rs(c.breakEven)}.`;
    return `For the tax year 2026-27, a salary of ${short(v.salary!)}${v.other ? ` with ${short(v.other)} of other income` : ''} pays ${rs(c.new.tax)} of income tax in the new regime and ${rs(c.old.tax)} in the old regime with ${deducted(v.deductions!)}. ${tips} In the new regime a salary up to ${short(NIL_NEW)} pays no tax at all.`;
  },
  quick: (v) => ({
    caption: `Income tax by salary, tax year 2026-27${v.other ? `, with ${short(v.other)} of other income` : ''}`,
    head: ['Salary a year', 'New regime tax (₹)', `Old regime tax, ${deducted(v.deductions!)} (₹)`, 'New regime, a month (₹)', 'Deductions that beat the new (₹)'],
    rows: [700000, 1000000, NIL_NEW, 1500000, 2000000, 2500000, 3000000, 5000000].map((salary) => {
      const c = compare(input({ ...v, salary }));
      return { cells: [short(salary), rs(c.new.tax).slice(1), rs(c.old.tax).slice(1), rs(c.new.tax / 12).slice(1), c.breakEven === undefined ? 'None can' : rs(c.breakEven).slice(1)], set: { salary } };
    }),
    note: 'Worked with the other income, deductions and age set above. Tap a salary to set it; the rest stays as you set it.',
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
    'Taxable income and the final tax are each rounded to the nearest ₹10. Where that moves a figure, the rounding is shown as a line of its own, so every sum adds up as printed.',
    'Tax a month is the year\'s tax divided by 12. An employer\'s deduction can differ from month to month.',
    'Age 60 and above changes the old regime\'s slabs only. The new regime has one set of slabs for every age.',
  ],
  sources: DATA.sources.slice(0, 6).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  rank: 1,
  related: ['salary-calculator', 'epf-calculator', 'ppf-calculator', 'home-loan-emi-calculator', 'sip-calculator', 'fd-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} tax in the new regime`,
};
export default spec;

/** One salary's own tax page: the same sum opened at that salary, with the words true of that salary alone. */
const TAX_CASES = [7, 8, 10, 12, 12.75, 13, 15, 18, 20, 25, 30, 40, 50, 75, 100].map((n) => n * 1e5);
const lakh = (salary: number) => short(salary).replace('₹', '');
const caseSlug = (salary: number) => `income-tax-on-${lakh(salary).replace('.', '-').replace(' ', '-')}-salary`;
function caseSpec(salary: number): Spec {
  const isOpening = (v: Record<string, number>) => v.salary === salary && !v.deductions && !v.other && !v.age;
  const x = plain(salary), c = compare(x), t = c.new, o = c.old, L = DATA.new.rebate.incomeUpTo;
  const top = [...t.slabs].reverse().find((l) => l.amount > 0)?.ratePct ?? 0;
  const more = taxFor('new', plain(salary + 100000)), extra = more.tax - t.tax;
  const with150 = taxFor('old', plain(salary, G.sec80C)), with225 = taxFor('old', plain(salary, G.sec80C + G.sec80CCD1B + G.sec80DSelf));
  const i = TAX_CASES.indexOf(salary), near = TAX_CASES.slice(Math.max(0, Math.min(i - 2, TAX_CASES.length - 5)), Math.max(5, i + 3));
  const newWords =
    t.tax === 0 && t.slabTax === 0 ? `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} is taxable. All of it falls in the part of income that is free of tax, so nothing is due.`
    : t.tax === 0 ? `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} is taxable. The slabs alone would bring ${rs(t.slabTax)}, but while taxable income is within ${short(L)} a rebate cancels the whole of it. No income tax is due.`
    : t.rebateRelief > 0 ? `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} is taxable: ${rs(t.taxable - L)} above the ${short(L)} under which no tax is due. Just above that line the tax is held to the income over it, ${rs(t.taxable - L)} plus cess, so ${rs(t.tax)} is due in place of the ${rs(t.slabTax * (1 + DATA.cessPct / 100))} the slabs alone would give.`
    : `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} is taxable. The slabs bring ${rs(t.slabTax)}${t.surcharge > 0 ? `, a ${t.surchargePct}% surcharge adds ${rs(t.surcharge - t.surchargeRelief)}` : ''} and the ${DATA.cessPct}% cess takes the tax to ${rs(t.tax)}. That is ${rs(t.tax / 12)} a month and ${pct((t.tax / salary) * 100)} of the salary${t.surcharge > 0 ? `. Its top part is taxed at ${top}%, before surcharge and cess.` : `, although its top part is taxed at ${top}%.`}`;
  const oldWords = o.tax === 0
    ? `After the ${rs(o.standard)} standard deduction, ${rs(o.taxable)} is taxable in the old regime, and its rebate cancels the tax. Both regimes come to nil.`
    : `The old regime's standard deduction is ${rs(o.standard)}, leaving ${rs(o.taxable)} taxable and ${rs(o.tax)} of tax before any other deduction. With ${short(G.sec80C)} under section 80C it is ${rs(with150.tax)}; with ${rs(G.sec80CCD1B)} of National Pension System and ${rs(G.sec80DSelf)} of health insurance on top, ${rs(with225.tax)}.`;
  const verdict = t.tax === 0 ? (o.tax === 0 ? '' : ' Deductions can lower the old regime\'s tax, but not below the new regime\'s nil.')
    : c.breakEven !== undefined ? ` The old regime becomes the lower one only when deductions beyond the standard deduction pass ${rs(c.breakEven)}.` : '';
  return {
    slug: caseSlug(salary), under: 'income-tax-calculator', group: 'tax', name: lakh(salary),
    h1: `Income tax on ${short(salary)} salary, FY 2026-27`,
    lede: `What a salary of ${short(salary)} a year pays in the new regime and in the old, for the tax year 2026-27.`,
    fields: spec.fields.map((f) => (f.id === 'salary' ? { ...f, value: salary } : f.id === 'deductions' ? { ...f, value: 0 } : f)),
    compute: spec.compute,
    title: () => `Income tax on ${short(salary)} salary: ${t.tax === 0 ? 'nil' : rs(t.tax)} in FY 2026-27 (new regime)`,
    description: () => `A salary of ${short(salary)} pays ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax`} in the new regime in FY 2026-27 (AY 2027-28), and ${rs(o.tax)} in the old before deductions. Every slab worked, with the deductions that would tip it.`,
    // The page's own words while its boxes hold its own case; once the reader changes a figure, the words follow the boxes.
    capsule: (r, v) => !isOpening(v) ? spec.capsule(r, v) : `In the tax year 2026-27 a salary of ${short(salary)} pays ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax, ${rs(t.tax / 12)} a month,`} in the new regime. In the old regime the same salary pays ${rs(o.tax)} before any deductions.${verdict}`,
    quick: () => ({
      caption: `Income tax near ${short(salary)} of salary`,
      head: ['Salary a year', 'New regime tax (₹)', 'Old regime tax, no deductions (₹)', 'New regime, a month (₹)'],
      rows: near.map((s) => { const k = compare(plain(s)); return { cells: [short(s), rs(k.new.tax).slice(1), rs(k.old.tax).slice(1), rs(k.new.tax / 12).slice(1)], href: s === salary ? undefined : `/${caseSlug(s)}/` }; }),
      note: 'Salary income only, age below 60, with no deductions in the old regime: each salary\'s own worked page.',
    }),
    sections: [
      { h: `${short(salary)} in the new regime`, body: [newWords] },
      { h: `${short(salary)} in the old regime`, body: [oldWords + verdict] },
      { h: `What the next ${short(100000)} of salary costs in tax`, body: [
        extra === 0 ? `A salary of ${short(salary + 100000)} still pays no income tax in the new regime.`
        : `A salary of ${short(salary + 100000)} pays ${rs(more.tax)} in the new regime: ${rs(extra)} more tax on ${rs(100000)} more salary, so ${rs(100000 - extra)} of the raise is kept.${t.tax === 0 ? ` The higher salary passes the ${short(L)} of taxable income under which no tax is due, so tax on the whole income falls due, not only on the raise.` : ''}`,
        'This page counts salary alone. For other income, a different age or your own deductions, change the figures above. The <a href="/income-tax-calculator/">income tax calculator</a> explains the slabs, the rebate and the relief; the <a href="/salary-calculator/">in-hand salary calculator</a> starts from the CTC.',
      ] },
    ],
    conventions: spec.conventions, sources: spec.sources,
    related: ['income-tax-calculator', 'salary-calculator', 'epf-calculator', 'ppf-calculator', 'sip-calculator', 'fd-calculator'],
    card: () => `${t.tax === 0 ? 'No tax' : rs(t.tax)} in the new regime`,
  };
}
export const variants: Spec[] = TAX_CASES.map(caseSpec);
