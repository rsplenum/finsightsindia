import type { Line, Result, Spec, Values } from '../kit/types';
import TAX from '../../engine/data/income-tax.json';
import RULES from '../../engine/data/salary.json';
import EPF from '../../engine/data/epf.json';
import GRATUITY from '../../engine/data/gratuity.json';
import { EMPLOYEE_PF_PCT, EMPLOYER_PF_PCT, PF_CEILING_MONTH, inHand, usual, type PfMode, type SalaryIn } from '../../engine/salary';
import { pct, rs, short } from '../kit/format';
import { choice, paperSum, percent, rupees } from '../kit/parts';
import { REGIME, taxLines, taxed } from '../kit/tax-parts';

const A = RULES.assumptions;
const input = (v: Values): SalaryIn => ({ ctc: v.ctc!, basicPct: v.basic!, pf: v.pf as PfMode, gratuityInCtc: v.gratuity === 1, variable: v.variable!, profTaxMonth: v.ptax!,
  regime: v.regime ? 'old' : 'new', deductions: v.deductions!, age: 0 });
const lpa = (ctc: number) => `${+(ctc / 1e5).toFixed(2)} LPA`;
const slugOf = (ctc: number) => `${String(+(ctc / 1e5).toFixed(2)).replace('.', '-')}-lpa-in-hand-salary`;
/** The salaries that have a worked page of their own. */
const CASES = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 18, 20, 24, 25, 30, 35, 40, 50, 60].map((n) => n * 1e5);
const fields = (ctc: number): Spec['fields'] => [
  rupees('ctc', 'Yearly CTC', ctc, 120000, 1000000000, 50000, [600000, 1200000, 2000000, 3000000],
    { slide: [200000, 20000000], hint: 'The total yearly cost to company in your offer letter.' }),
  choice('regime', 'Tax regime', 0, [{ value: 0, label: 'New' }, { value: 1, label: 'Old' }], { more: true }),
  rupees('deductions', 'Old regime deductions', 0, 0, 100000000, 10000, [0, 150000, 225000],
    { more: true, hint: 'Total of 80C (including your own PF), 80D, exempt HRA and so on. Old regime only.' }),
  percent('basic', 'Basic pay as % of CTC', A.basicPctOfCtc.value, 10, 100, 5, [40, 50], { more: true, hint: 'PF and gratuity are calculated on basic pay.' }),
  choice('pf', 'Provident fund', 0, [{ value: 0, label: `${EMPLOYEE_PF_PCT}% of basic` }, { value: 1, label: `On ${rs(PF_CEILING_MONTH)}/month` }, { value: 2, label: 'No PF' }], { more: true }),
  choice('gratuity', 'Gratuity', 1, [{ value: 1, label: 'Included in CTC' }, { value: 0, label: 'Not included' }], { more: true }),
  rupees('variable', 'Yearly variable pay in CTC', 0, 0, 1000000000, 10000, undefined, { more: true, hint: 'Bonus or incentive. Not counted in monthly in-hand pay.' }),
  rupees('ptax', 'Monthly professional tax', A.profTaxMonth.value, 0, 2500, 50, [0, 200], { more: true, hint: 'Varies by state. Some states do not levy it.' }),
];

function compute(v: Values): Result {
  const x = input(v), s = inHand(x);
  const caseLine = `${short(x.ctc)} CTC, ${REGIME[x.regime]}, ${TAX.taxYear}`;
  if (!s) return { caseLine, headline: { label: 'Monthly in-hand salary', value: '' }, figures: [], working: [], problem: 'No monthly salary is left after these deductions. Reduce the variable pay or increase the CTC.' };
  const t = s.tax, saved = s.employeePf + s.employerPf + s.gratuity, taxes = t.tax + s.profTax, kept = s.inHandYear + s.variableInHand;
  // A label is short enough to stand on one line of a 360 px phone beside its amount; the rate and its base go in the note.
  const pfOn = x.pf === 1 ? `${rs(PF_CEILING_MONTH)} a month` : 'basic pay';
  // Every block is a paper sum that adds up as printed: amounts that are not whole rupees are cast line by line.
  const toSalary = paperSum().start('Yearly CTC', x.ctc), aside: string[] = [];
  if (s.employerPf > 0) { toSalary.less("Employer PF contribution", s.employerPf, `${EMPLOYER_PF_PCT}% of ${pfOn}${x.pf === 1 ? '' : `, which is ${rs(s.basic / 12)} a month`}`); aside.push(`provident fund ${toSalary.lines.at(-1)!.value}`); }
  if (s.gratuity > 0) { toSalary.less('Gratuity', s.gratuity, '15 days of basic pay, at 26 days a month'); aside.push(`gratuity ${toSalary.lines.at(-1)!.value}`); }
  toSalary.total('Yearly gross salary');
  if (s.variable > 0) toSalary.less('Variable pay', s.variable).total('Fixed gross salary');
  const taxedOn = paperSum().start('Yearly gross salary', s.gross).less('Standard deduction', t.standard);
  if (x.regime === 'old') taxedOn.less('Deductions claimed', t.deductions);
  // The year is worked first and then divided: twelve monthly figures each rounded alone would not add to the year.
  // It starts at the CTC, so that every rupee of it is in this one sum: the home page shows this block alone. What the
  // employer sets aside is one line here, and its note names the amounts printed in the first block, so the line is their sum.
  const reaches = paperSum().start('Yearly CTC', x.ctc, aside.length || s.variable > 0 ? undefined : 'fully paid as gross salary');
  if (aside.length) reaches.less('Employer PF and gratuity', s.employerPf + s.gratuity, aside.join(', '));
  if (s.variable > 0) reaches.less('Variable pay', s.variable, 'paid separately');
  if (aside.length || s.variable > 0) reaches.total(s.variable > 0 ? 'Fixed gross salary' : 'Yearly gross salary');
  if (s.employeePf > 0) reaches.less('Your PF contribution', s.employeePf, `${EMPLOYEE_PF_PCT}% of ${pfOn}, ${rs(s.employeePfMonth)} a month`);
  if (s.profTax > 0) reaches.less('Professional tax', s.profTax, `${rs(x.profTaxMonth)} a month`);
  reaches.less('Income tax', s.taxOnFixed, s.variable > 0 ? 'on fixed pay' : undefined).total('Yearly in-hand salary');
  const inHandLines: Line[] = [...reaches.lines, { op: '÷', label: 'Months', value: '12' }, { op: '=', label: 'Monthly in-hand salary', note: 'to the nearest rupee', value: rs(s.inHandMonth) }];
  const Name = x.regime === 'new' ? 'New regime' : 'Old regime';
  return {
    caseLine,
    headline: { label: 'Monthly in-hand salary', brief: 'Monthly in-hand', value: rs(s.inHandMonth) },
    figures: [
      { label: 'Gross monthly salary', value: rs(s.fixedGross / 12) },
      { label: 'Monthly income tax', value: rs(s.taxOnFixed / 12) },
      { label: 'Your monthly PF', value: rs(s.employeePfMonth) },
      { label: 'Yearly in-hand salary', value: rs(s.inHandYear) },
      ...(s.variable > 0 ? [{ label: 'Variable pay after tax', value: rs(s.variableInHand) }] : []),
    ],
    split: [
      { label: 'In hand', value: kept, shown: short(kept) },
      { label: s.gratuity > 0 ? 'PF and gratuity' : 'PF', value: saved, shown: short(saved) },
      { label: 'Taxes', value: taxes, shown: short(taxes) },
    ],
    insight: t.rebateRelief > 0
      ? `Taxable income is just above the ${short(TAX[x.regime].rebate.incomeUpTo)} rebate limit, so a small raise adds more tax than take-home pay.`
      : `You take home ${pct((kept / x.ctc) * 100, 1)} of your CTC. Another ${pct((saved / x.ctc) * 100, 1)} goes to PF${s.gratuity > 0 ? ' and gratuity' : ''}.`,
    bars: { title: 'Where your CTC goes', rows: [{ name: 'In-hand salary', value: kept, shown: short(kept), lit: true }, ...(s.employeePf + s.employerPf > 0 ? [{ name: 'PF, both shares', value: s.employeePf + s.employerPf, shown: short(s.employeePf + s.employerPf) }] : []), ...(s.gratuity > 0 ? [{ name: 'Gratuity', value: s.gratuity, shown: rs(s.gratuity) }] : []), { name: 'Income tax', value: t.tax, shown: rs(t.tax) }, ...(s.profTax > 0 ? [{ name: 'Professional tax', value: s.profTax, shown: rs(s.profTax) }] : [])],
      ledger: { title: 'Share of your CTC', rows: [['In hand', kept], [s.gratuity > 0 ? 'PF and gratuity' : 'PF', saved], ['Taxes', taxes]].map(([name, x]) => ({ name: name as string, shown: pct(((x as number) / v.ctc!) * 100, 1) })) } },
    facts: { title: 'Assumed, change under More options', rows: [['Basic pay', `${v.basic}% of CTC`], ['Provident fund', x.pf === 2 ? 'None' : x.pf === 1 ? `${EMPLOYEE_PF_PCT}% of ${rs(PF_CEILING_MONTH)} a month` : `${EMPLOYEE_PF_PCT}% of basic from each side`], ['Gratuity', x.gratuityInCtc ? 'Included in CTC' : 'Not included in CTC'], ['Professional tax', x.profTaxMonth ? `${rs(x.profTaxMonth)} a month` : 'None'], ['Tax regime', Name]] },
    working: [
      { title: 'CTC to gross salary', lines: toSalary.lines },
      { title: `${Name}: taxable income`, lines: taxed(taxedOn, t.taxable, 'Taxable income').lines },
      { title: `${Name}: income tax`, lines: taxLines(t) },
      { title: 'CTC to monthly in-hand salary', lines: inHandLines },
      ...(s.variable > 0 ? [{ title: 'Variable pay after tax', lines: paperSum().start('Yearly variable pay', s.variable)
        .less('Additional income tax', t.tax - s.taxOnFixed, `${rs(t.tax)} less ${rs(s.taxOnFixed)}`).total('Variable pay after tax').lines }] : []),
    ],
  };
}

const NOTE = `New regime, basic pay at ${A.basicPctOfCtc.value}% of CTC, PF on full basic, gratuity included in CTC, professional tax of ${rs(A.profTaxMonth.value)} a month.`;
const row = (ctc: number, link = true) => {
  const s = inHand(usual(ctc))!;
  return { cells: [lpa(ctc), rs(s.inHandMonth).slice(1), rs(s.gross / 12).slice(1), rs(s.tax.tax).slice(1), rs(s.employeePfMonth).slice(1)], href: link ? `/${slugOf(ctc)}/` : undefined };
};
const HEAD = ['Yearly CTC', 'Monthly in-hand (₹)', 'Monthly gross (₹)', 'Yearly income tax (₹)', 'Your monthly PF (₹)'];

const conventions = [
  `For a resident employee below 60, tax year ${TAX.taxYear} (${TAX.period}).`,
  `Basic pay is ${A.basicPctOfCtc.value}% of CTC. The rest of gross salary is treated as fully taxable allowances.`,
  `You and your employer each contribute ${EMPLOYEE_PF_PCT}% of basic pay to PF. The employer's share is part of CTC.`,
  'Gratuity is 15 days of basic pay for the year, at 26 days a month, and is part of CTC.',
  `Professional tax is ${rs(A.profTaxMonth.value)} a month and is not deducted from taxable income here.`,
  'Yearly income tax is spread evenly over 12 months.',
];
const sources = [
  ...TAX.sources.slice(0, 4).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  { label: `Provident fund at ${EMPLOYEE_PF_PCT}% from each side: Ministry of Labour and Employment`, href: EPF.employeePct.url, date: EPF.readOn },
  { label: `Provident fund wage ceiling of ${rs(PF_CEILING_MONTH)} a month from 17 September 2026: Press Information Bureau`, href: EPF.wageCeilingMonth.url, date: EPF.readOn },
  { label: 'Gratuity at 15 days of pay for each year, a month taken as 26 days: Code on Social Security, 2020, section 53', href: GRATUITY.daysPerYear.url, date: GRATUITY.readOn },
];

const spec: Spec = {
  slug: 'salary-calculator',
  group: 'tax',
  name: 'In-hand salary',
  h1: 'CTC to in-hand salary calculator, FY 2026-27',
  lede: 'Your monthly take-home pay after PF, gratuity, professional tax and income tax.',
  fields: fields(1200000),
  compute,
  title: () => 'CTC to In-Hand Salary Calculator FY 2026-27',
  description: (r) => `${r.caseLine.split(',')[0]} gives ${r.headline.value} a month in hand in FY 2026-27, after PF, gratuity and income tax. Compare the new and old regimes.`,
  capsule: (_r, v) => {
    const s = inHand(input(v))!;
    // Only the parts this pay really has are named, so the words stay true when PF, gratuity or professional tax is switched off.
    const and = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a.at(-1)}` : a[0]!);
    const employer = [s.employerPf > 0 ? `employer PF of ${rs(s.employerPf)}` : '', s.gratuity > 0 ? `gratuity of ${rs(s.gratuity)}` : ''].filter(Boolean);
    const taken = [s.employeePfMonth > 0 ? `your PF contribution of ${rs(s.employeePfMonth)}` : '', s.profTax > 0 ? `professional tax of ${rs(s.profTax / 12)}` : '', `income tax of ${rs(s.taxOnFixed / 12)}`].filter(Boolean);
    return `A CTC of ${short(v.ctc!)} a year gives a monthly in-hand salary of ${rs(s.inHandMonth)} in the tax year 2026-27, under the ${REGIME[v.regime ? 'old' : 'new']}. ${employer.length ? `Your CTC includes ${and(employer)} a year, which ${employer.length > 1 ? 'are' : 'is'} not part of your monthly pay. ` : ''}From the ${s.variable > 0 ? 'fixed ' : ''}gross salary of ${rs(s.fixedGross / 12)} a month, ${and(taken)} ${taken.length > 1 ? 'are' : 'is'} deducted.`;
  },
  quick(v) {
    // Both regimes on the reader's own split of pay. The old one is worked on the deductions in the box; while that says none and the
    // page is in the new regime, on the most section 80C allows, and the note says so.
    const usual80C = 150000, deductions = v.regime ? v.deductions! : v.deductions! || usual80C;
    const rows = (all: number[]) => all.flatMap((ctc) => {
      const a = inHand({ ...input(v), ctc, regime: 'new', deductions: 0 }), b = inHand({ ...input(v), ctc, regime: 'old', deductions });
      return a && b ? [{ cells: [lpa(ctc), rs(a.inHandMonth).slice(1), rs(a.tax.tax).slice(1), rs(b.inHandMonth).slice(1), rs(b.tax.tax).slice(1)], set: { ctc } }] : [];
    });
    const usual = rows([6, 10, 12, 15, 20, 30].map((n) => n * 1e5));
    return {
      caption: 'Monthly in-hand salary by CTC, FY 2026-27',
      head: ['Yearly CTC', 'New regime, monthly in-hand (₹)', 'New regime, yearly tax (₹)', 'Old regime, monthly in-hand (₹)', 'Old regime, yearly tax (₹)'],
      // A variable part larger than every one of these packages leaves only the reader's own to compare.
      rows: usual.length ? usual : rows([v.ctc!]),
      bar: 0,
      note: `Old regime with ${deductions ? `${short(deductions)} of deductions` : 'no deductions'}. Tap a row to load it. Other inputs stay the same.`,
    };
  },
  conventions,
  sources,
  rank: 2,
  related: ['income-tax-calculator', 'epf-calculator', 'gratuity-calculator', 'home-loan-eligibility-calculator', 'sip-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month in hand`,
};
export default spec;

/** One salary's own page: the same sum, opened at that CTC, with the words that are true of that salary alone. */
function caseSpec(ctc: number): Spec {
  const n = lpa(ctc), s = inHand(usual(ctc))!, t = s.tax;
  const i = CASES.indexOf(ctc), near = CASES.slice(Math.max(0, Math.min(i - 2, CASES.length - 5)), Math.max(5, i + 3));
  const opens = fields(ctc);
  return {
    slug: slugOf(ctc), under: 'salary-calculator', group: 'tax', name: n,
    h1: `${n} in-hand salary a month, FY 2026-27`,
    lede: `Monthly take-home pay on a CTC of ${short(ctc)}, after PF, gratuity and tax.`,
    fields: opens, compute,
    title: (r) => `${n} in-hand salary: ${r.headline.value} a month in FY 2026-27`,
    description: (r) => `A CTC of ${short(ctc)} (${n}) gives ${r.headline.value} a month in hand in FY 2026-27: ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax`} in the new regime and ${rs(s.employeePfMonth)} a month to your PF.`,
    // The page's own words while its boxes hold its own case; once the reader changes a figure, the words follow the boxes.
    capsule: (r, v) => !opens.every((f) => v[f.id] === f.value) ? spec.capsule(r, v) : `A CTC of ${short(ctc)} a year (${n}) gives a monthly in-hand salary of ${rs(s.inHandMonth)} in the tax year 2026-27, under the new regime. Of the monthly CTC of ${rs(ctc / 12)}, ${rs(s.employerPf / 12)} is employer PF and ${rs(s.gratuity / 12)} is gratuity. Deductions are ${rs(s.employeePfMonth)} for your PF, ${rs(s.profTax / 12)} of professional tax and ${t.tax === 0 ? 'no income tax' : `${rs(t.tax / 12)} of income tax`}.`,
    quick: () => ({ caption: `In-hand salary near ${n}`, head: HEAD, rows: near.map((c) => row(c, c !== ctc)), note: NOTE }),
    conventions, sources,
    related: ['salary-calculator', 'income-tax-calculator', 'epf-calculator', 'home-loan-eligibility-calculator', 'sip-calculator', 'emi-calculator'],
    card: (r) => `${r.headline.value} a month in hand`,
  };
}
export const variants: Spec[] = CASES.map(caseSpec);
