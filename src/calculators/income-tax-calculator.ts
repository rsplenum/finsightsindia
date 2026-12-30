import type { Field, Line, Result, Spec, Values } from '../kit/types';
import DATA from '../../engine/data/income-tax.json';
import { compare, nilUpTo, type Age, type RegimeTax, type TaxIn } from '../../engine/income-tax';
import { LIMITS, claimsOf, type Section } from '../../engine/deductions';
import { sources as DEDUCTIONS_READ } from '../../engine/data/old-regime-deductions.json';
import { pct, rs, short } from '../kit/format';
import { choice, rupees } from '../kit/parts';
import { REGIME as NAME, taxLines, taxed } from '../kit/tax-parts';
import { paperSum } from '../kit/parts';

/** The boxes of the guided way, one for each section of the Act: its box, and its name on a line of the sum. */
const BOXES: [Section, string, string][] = [['savings', 'c80', '80C / Sec 123'], ['nps', 'nps', '80CCD(1B) / Sec 124(3)'], ['health', 'health', '80D / Sec 126, own family'], ['parents', 'parents', '80D / Sec 126, parents'], ['homeInterest', 'home', '24(b) / Sec 22'], ['rest', 'rest', 'Exempt HRA and others']];
const guided = (v: Values) => v.by === 1;
/** What the sections come to. A taxpayer of 60 or more has the higher health limit without being asked again. */
const claims = (v: Values) => claimsOf({ ...(Object.fromEntries(BOXES.map(([s, id]) => [s, v[id]!])) as Record<Section, number>), selfSenior: v.self60 === 1 || v.age! > 0, parentsSenior: v.parents60 === 1 });
/** The old regime's deductions, whichever way they are entered. */
const taken = (v: Values) => (guided(v) ? claims(v).allowed : v.deductions!);
const input = (v: Values): TaxIn => ({ salary: v.salary!, other: v.other!, age: v.age as Age, deductions: taken(v) });

/** A section's box. A figure over the limit stays in the box as typed; the line under it says what the tax was worked on. */
const section = (s: Section, label: string, hint: string): Field => rupees(BOXES.find((b) => b[0] === s)![1], label, 0, 0, 90000000, 10000, undefined, { more: true, when: guided, hint, says: (v) => {
  const c = claims(v).claims.find((x) => x.section === s)!, over = c.limit !== undefined && c.entered > c.limit;
  return c.limit === undefined ? { text: 'No limit is applied to this amount.' } : { text: `Statutory limit: ${rs(c.limit)}${over ? ' applied' : ''}.`, applied: over };
} });
const older = (id: string, label: string, when: (v: Values) => boolean): Field => choice(id, label, 0, [{ value: 0, label: 'No' }, { value: 1, label: 'Yes' }], { more: true, when });

/** One regime's sum as two paper blocks: income down to taxable income, then the tax on it. */
function blocks(t: RegimeTax, x: TaxIn, v: Values): { title: string; lines: Line[] }[] {
  const Name = t.regime === 'new' ? 'New regime' : 'Old regime';
  return [
    { title: `${Name}: taxable income`, lines: taxed((() => {
      const sum = paperSum().start('Yearly gross salary', x.salary);
      if (x.other > 0) sum.plus('Other income', x.other);
      sum.less('Standard deduction', t.standard, 'from salary');
      // By section, each has a line of its own with the limit that cut it, unless they come to more than the income there is.
      const by = guided(v) ? claims(v) : undefined;
      if (t.regime === 'old' && by && by.allowed > 0 && by.allowed === t.deductions) for (const c of by.claims) { if (c.allowed > 0) sum.less(BOXES.find((b) => b[0] === c.section)![2], c.allowed, c.entered > c.allowed ? `${rs(c.entered)} entered` : undefined); }
      else if (t.regime === 'old') sum.less('Deductions claimed', t.deductions);
      return sum;
    })(), t.taxable, 'Taxable income').lines },
    { title: `${Name}: income tax`, lines: taxLines(t) },
  ];
}

/** The sum of the tax said short, for the room under the two bars. It is the same five lines at every income, so nothing on the page moves as
 * the salary does: the highest slab reached, all the slabs under it, the rebate or the surcharge, the cess, and the tax. Every slab has a line
 * of its own in the step-by-step calculation. The law's rounding to ₹10 is in the cess line, so the five add up as printed. */
function slip(t: RegimeTax): NonNullable<NonNullable<Result['bars']>['ledger']> {
  const taxed = t.slabs.filter((s) => s.amount > 0 && s.ratePct > 0), top = taxed.at(-1), under = taxed.at(-2);
  const highest = Math.round(top?.tax ?? 0), lower = Math.round(taxed.reduce((a, s) => a + s.tax, 0)) - highest;
  const change = Math.round(t.surcharge - t.surchargeRelief - t.rebate - t.rebateRelief), cess = t.tax - lower - highest - change;
  return { title: t.regime === 'new' ? 'New regime tax by slab' : 'Old regime tax by slab', rows: [
    { name: under ? `Slabs up to ${under.ratePct}%` : 'Lower slabs', shown: rs(lower) },
    { name: top ? `Highest slab, ${top.ratePct}%` : 'Highest slab', shown: rs(highest) },
    { name: t.rebate > 0 ? 'Rebate' : t.rebateRelief > 0 ? 'Marginal relief' : t.surcharge > 0 ? `Surcharge${t.surchargeRelief > 0 ? ', after relief' : ''}` : 'Rebate or surcharge', shown: rs(change) },
    { name: `Cess at ${DATA.cessPct}%, rounded`, shown: rs(cess) },
    { name: 'Income tax', shown: rs(t.tax), total: true },
  ] };
}

const plain = (salary: number, deductions = 0): TaxIn => ({ salary, other: 0, age: 0, deductions });
const deducted = (d: number) => (d > 0 ? `${short(d)} of deductions` : 'no deductions');
const NIL_NEW = Math.floor(nilUpTo('new') / 1000) * 1000;

const spec: Spec = {
  slug: 'income-tax-calculator',
  group: 'tax',
  name: 'Income tax',
  h1: 'Income tax calculator, FY 2026-27',
  lede: 'Compare tax in the new and old regimes.',
  fields: [
    rupees('salary', 'Yearly gross salary', 1500000, 0, 1000000000, 50000, [700000, 1000000, 1500000, 3000000],
      { slide: [0, 20000000], hint: 'Gross salary for April to March, before any deduction.' }),
    rupees('deductions', 'Old regime deductions', 150000, 0, 100000000, 10000, [0, 150000, 200000, 400000],
      { hint: (v) => (guided(v) ? 'Total of the sections below, with each limit applied. Type here to use one total instead.' : 'One total for 80C, 80D, exempt HRA and so on, not capped by section. The standard deduction is added.'), opens: { label: 'Break down by section', set: { by: 1 } } }),
    rupees('other', 'Other income taxed at slab rates', 0, 0, 1000000000, 10000, undefined, { more: true, hint: 'Interest, pension or net rental income. Exclude capital gains.' }),
    choice('age', 'Age group', 0, [{ value: 0, label: 'Below 60' }, { value: 1, label: '60 to 79' }, { value: 2, label: '80 and above' }], { more: true, hint: 'Affects the old regime only.' }),
    choice('by', 'Enter deductions', 0, [{ value: 0, label: 'As one total' }, { value: 1, label: 'By section' }], { more: true, hint: 'By section, each limit in the Income-tax Act is applied for you.' }),
    section('savings', '80C / Sec 123', 'PPF, EPF, ELSS, life insurance and home loan principal.'),
    section('nps', 'NPS self, 80CCD(1B) / Sec 124(3)', 'Your own NPS deposits, not counted again under 80C.'),
    section('health', 'Health insurance, 80D / Sec 126', 'Premiums for you, your spouse and dependent children.'),
    older('self60', 'Self or spouse 60+', (v) => guided(v) && v.age === 0),
    section('parents', 'Parents\' health insurance, 80D / Sec 126', 'Premiums you pay for your parents. This limit is separate from yours.'),
    older('parents60', 'Either parent 60+', guided),
    section('homeInterest', 'Home loan interest, 24(b) / Sec 22', 'For a home you live in.'),
    section('rest', 'Exempt HRA and other deductions', 'Exempt HRA, education loan interest, donations and so on.'),
  ],
  // The sections and the one total are the same money, so the main box always shows what the tax is worked on. A total typed there puts the sections
  // away; opening the sections parts the total between 80C and the rest, so nothing entered is lost and the tax does not move until a figure does.
  follow(v, id, byHand): Values | undefined {
    if (!guided(v)) return undefined;
    if (id === 'deductions' && byHand) return { by: 0 };
    if (id === 'by' && byHand && BOXES.every((b) => !v[b[1]])) { const c80 = Math.min(v.deductions!, LIMITS.savings); return { rest: v.deductions! - c80, c80 }; }
    return id === 'salary' || id === 'other' ? undefined : { deductions: taken(v) };
  },
  compute(v) {
    const x = input(v), c = compare(x);
    const low = c.lower === 'old' ? c.old : c.new, high = c.lower === 'old' ? c.new : c.old;
    const caseLine = `${short(x.salary)} salary${x.other > 0 ? `, ${short(x.other)} other income` : ''}, ${x.deductions > 0 ? short(x.deductions) : 'no'} old-regime deductions`;
    const gross = low.gross;
    const insight =
      c.new.tax === 0 && c.old.tax === 0 ? 'No income tax is payable in either regime.'
      : c.new.tax === 0 ? `No tax in the new regime: the rebate covers taxable income up to ${short(DATA.new.rebate.incomeUpTo)}.`
      : c.lower === 'old' ? `The old regime saves ${rs(c.saving)} and stays cheaper from ${short(c.breakEven ?? 0)} of deductions.`
      : c.breakEven !== undefined ? `The old regime is cheaper only if deductions reach ${rs(c.breakEven)}. ${x.deductions > 0 ? `${guided(v) ? 'Yours are' : 'You entered'} ${rs(x.deductions)}` : 'You have entered none'}.`
      : 'Tax is the same in both regimes.';
    return {
      caseLine,
      headline: { label: c.lower === 'same' ? 'Income tax, either regime' : `Income tax, ${NAME[low.regime]}`, brief: c.lower === 'same' ? 'Tax, either regime' : `Tax, ${NAME[low.regime]}`, value: rs(low.tax) },
      figures: [
        { label: `Tax in the ${NAME[high.regime]}`, value: rs(high.tax) },
        { label: c.lower === 'same' ? 'Difference' : `Saved in ${NAME[low.regime]}`, value: rs(c.saving), tone: c.saving > 0 ? 'good' : undefined },
        { label: 'Monthly tax', value: rs(low.tax / 12) },
        { label: 'Effective tax rate', value: pct(gross > 0 ? (low.tax / gross) * 100 : 0) },
      ],
      split: gross > 0 ? [{ label: 'Income after tax', value: gross - low.tax, shown: short(gross - low.tax) }, { label: 'Income tax', value: low.tax, shown: short(low.tax) }] : undefined,
      bars: { title: 'Tax by regime', rows: [{ name: 'New regime', value: c.new.tax, shown: rs(c.new.tax), lit: c.lower !== 'old' }, { name: 'Old regime', value: c.old.tax, shown: rs(c.old.tax), lit: c.lower !== 'new' }],
        // Where the new regime charges nothing no deduction can beat it: the scale stays, and says so.
        scale: { title: 'When the old regime becomes cheaper', at: { name: guided(v) ? 'Deductions allowed' : 'Deductions entered', value: x.deductions, shown: rs(x.deductions) }, to: { name: 'Deductions needed', value: c.breakEven, shown: c.breakEven === undefined ? 'Never cheaper' : rs(c.breakEven) } },
        ledger: slip(low) },
      insight,
      working: [...blocks(c.new, x, v), ...blocks(c.old, x, v)],
    };
  },
  title: () => 'Income Tax Calculator FY 2026-27: Old vs New Regime',
  description: (r) => `${r.caseLine.split(',')[0]} in FY 2026-27: ${r.headline.value} tax in the new regime, ${r.figures[0]!.value} in the old with ₹1.5 lakh of deductions. Slabs, rebate and break-even.`,
  quick: (v) => ({
    caption: `Income tax by salary, FY 2026-27, with ${deducted(taken(v))} in the old regime${v.other ? `, with ${short(v.other)} of other income` : ''}`,
    head: ['Yearly salary', 'New regime tax (₹)', 'Old regime tax (₹)', 'New regime, monthly (₹)', 'Break-even deductions (₹)'],
    rows: [700000, 1000000, NIL_NEW, 1500000, 2000000, 2500000, 3000000, 5000000].map((salary) => {
      const c = compare(input({ ...v, salary }));
      return { cells: [short(salary), rs(c.new.tax).slice(1), rs(c.old.tax).slice(1), rs(c.new.tax / 12).slice(1), c.breakEven === undefined ? 'None' : rs(c.breakEven).slice(1)], set: { salary } };
    }),
    note: 'Break-even deductions: the old regime is cheaper above this amount. Tap a row to load it. Other inputs stay the same.',
  }),
  conventions: [
    `For a resident individual, tax year ${DATA.taxYear} (${DATA.period}).`,
    `Standard deduction from salary: ${rs(DATA.new.standardDeduction)} in the new regime and ${rs(DATA.old.standardDeduction)} in the old.`,
    'Deductions entered as one total are used as they are, with no limit by section. Entered by section, each is held to its limit in the Income-tax Act, 2025, except exempt HRA and other deductions.',
    'Taxable income and final tax are rounded to the nearest ₹10.',
    'Monthly tax is yearly tax ÷ 12. Your employer\'s deduction may vary from month to month.',
  ],
  sources: [...DATA.sources.slice(0, 6).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })), { label: `Limits on old-regime deductions: ${DEDUCTIONS_READ.act.label}`, href: DEDUCTIONS_READ.act.url, date: DEDUCTIONS_READ.act.read }],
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
  const c = compare(plain(salary)), t = c.new, o = c.old;
  const i = TAX_CASES.indexOf(salary), near = TAX_CASES.slice(Math.max(0, Math.min(i - 2, TAX_CASES.length - 5)), Math.max(5, i + 3));
  return {
    slug: caseSlug(salary), under: 'income-tax-calculator', group: 'tax', name: lakh(salary),
    h1: `Income tax on ${short(salary)} salary, FY 2026-27`,
    lede: 'Tax in the new and old regimes, FY 2026-27.',
    fields: spec.fields.map((f) => (f.id === 'salary' ? { ...f, value: salary } : f.id === 'deductions' ? { ...f, value: 0 } : f)),
    compute: spec.compute,
    title: () => `Income tax on ${short(salary)} salary: ${t.tax === 0 ? 'nil' : rs(t.tax)}, FY 2026-27`,
    description: () => `A salary of ${short(salary)} pays ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax`} in the new regime in FY 2026-27 (AY 2027-28), and ${rs(o.tax)} in the old regime before deductions.`,
    quick: () => ({
      caption: `Income tax on salaries near ${short(salary)}`,
      head: ['Yearly salary', 'New regime tax (₹)', 'Old regime tax (₹)', 'New regime, monthly (₹)'],
      rows: near.map((s) => { const k = compare(plain(s)); return { cells: [short(s), rs(k.new.tax).slice(1), rs(k.old.tax).slice(1), rs(k.new.tax / 12).slice(1)], href: s === salary ? undefined : `/${caseSlug(s)}/` }; }),
      note: 'Salary income only, age below 60, with only the standard deduction in the old regime.',
    }),
    conventions: spec.conventions, sources: spec.sources,
    related: ['income-tax-calculator', 'salary-calculator', 'epf-calculator', 'ppf-calculator', 'sip-calculator', 'fd-calculator'],
    card: () => `${t.tax === 0 ? 'No tax' : rs(t.tax)} in the new regime`,
  };
}
export const variants: Spec[] = TAX_CASES.map(caseSpec);
