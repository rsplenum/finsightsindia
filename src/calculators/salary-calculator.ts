import type { Line, Result, Spec, Values } from '../kit/types';
import TAX from '../../engine/data/income-tax.json';
import RULES from '../../engine/data/salary.json';
import EPF from '../../engine/data/epf.json';
import GRATUITY from '../../engine/data/gratuity.json';
import { compare } from '../../engine/income-tax';
import { EMPLOYEE_PF_PCT, EMPLOYER_PF_PCT, GRATUITY_MIN_YEARS, GRATUITY_SHARE, PF_CEILING_MONTH, ctcFor, dip, inHand, usual, type PfMode, type SalaryIn } from '../../engine/salary';
import { pct, rs, short } from '../kit/format';
import { choice, paperSum, percent, rupees } from '../kit/parts';
import { REGIME, taxLines, taxed } from '../kit/tax-parts';

const A = RULES.assumptions, NEW = TAX.new, LINE = NEW.rebate.incomeUpTo;
const input = (v: Values): SalaryIn => ({ ctc: v.ctc!, basicPct: v.basic!, pf: v.pf as PfMode, gratuityInCtc: v.gratuity === 1, variable: v.variable!, profTaxMonth: v.ptax!,
  regime: v.regime ? 'old' : 'new', deductions: v.deductions!, age: 0 });
const lpa = (ctc: number) => `${+(ctc / 1e5).toFixed(2)} LPA`;
const slugOf = (ctc: number) => `${String(+(ctc / 1e5).toFixed(2)).replace('.', '-')}-lpa-in-hand-salary`;
/** The salaries that have a worked page of their own. */
const CASES = [3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 15, 18, 20, 24, 25, 30, 35, 40, 50, 60].map((n) => n * 1e5);
/** At the usual split, the stretch of CTC in which a raise does not raise in-hand pay. */
const D = dip()!;

const fields = (ctc: number): Spec['fields'] => [
  rupees('ctc', 'CTC for the year', ctc, 120000, 1000000000, 50000, [600000, 1000000, 1200000, 1500000, 2000000, 3000000],
    { slide: [200000, 20000000], hint: 'The yearly figure in the offer letter: all that the employer spends on you.' }),
  choice('regime', 'Tax regime', 0, [{ value: 0, label: 'New' }, { value: 1, label: 'Old' }], { more: true }),
  rupees('deductions', 'Deductions to claim in the old regime', 0, 0, 100000000, 10000, [0, 150000, 225000],
    { more: true, hint: '80C (your own PF counts), 80D, exempt HRA and the like, added up. Counted in the old regime only.' }),
  percent('basic', 'Basic pay as a share of CTC', A.basicPctOfCtc.value, 10, 100, 5, [40, 50], { more: true, hint: 'Provident fund and gratuity are worked on basic pay.' }),
  choice('pf', 'Provident fund', 0, [{ value: 0, label: `${EMPLOYEE_PF_PCT}% of basic` }, { value: 1, label: `On ${rs(PF_CEILING_MONTH)} a month` }, { value: 2, label: 'No PF' }], { more: true }),
  choice('gratuity', 'Gratuity', 1, [{ value: 1, label: 'Inside the CTC' }, { value: 0, label: 'Not in the CTC' }], { more: true }),
  rupees('variable', 'Variable pay inside the CTC, for the year', 0, 0, 1000000000, 10000, undefined, { more: true, hint: 'A bonus paid once or twice a year. It is kept out of the monthly figure.' }),
  rupees('ptax', 'Professional tax a month', A.profTaxMonth.value, 0, 2500, 50, [0, 200], { more: true, hint: 'Set by each state; some levy none.' }),
];

function compute(v: Values): Result {
  const x = input(v), s = inHand(x);
  const caseLine = `${short(x.ctc)} CTC, ${REGIME[x.regime]}, ${TAX.taxYear}`;
  if (!s) return { caseLine, headline: { label: 'In hand each month', value: '' }, figures: [], working: [], problem: 'These figures leave no monthly salary. Lower the variable pay or raise the CTC.' };
  const t = s.tax, saved = s.employeePf + s.employerPf + s.gratuity, taxes = t.tax + s.profTax, kept = s.inHandYear + s.variableInHand;
  // A label is short enough to stand on one line of a 360 px phone beside its amount; the rate and its base go in the note.
  const pfOn = x.pf === 1 ? `${rs(PF_CEILING_MONTH)} a month` : 'basic pay';
  // Every block is a paper sum that adds up as printed: amounts that are not whole rupees are cast line by line.
  const toSalary = paperSum().start('CTC for the year', x.ctc), aside: string[] = [];
  if (s.employerPf > 0) { toSalary.less("Employer's provident fund", s.employerPf, `${EMPLOYER_PF_PCT}% of ${pfOn}${x.pf === 1 ? '' : `, which is ${rs(s.basic / 12)} a month`}`); aside.push(`provident fund ${toSalary.lines.at(-1)!.value}`); }
  if (s.gratuity > 0) { toSalary.less('Gratuity set aside', s.gratuity, '15 days of basic pay for the year, a month taken as 26 days'); aside.push(`gratuity ${toSalary.lines.at(-1)!.value}`); }
  toSalary.total('Salary before tax for the year');
  if (s.variable > 0) toSalary.less('Variable pay, paid when it falls due', s.variable).total('Fixed salary before tax');
  const taxedOn = paperSum().start('Salary before tax for the year', s.gross).less('Standard deduction', t.standard);
  if (x.regime === 'old') taxedOn.less('Deductions you claim', t.deductions);
  // The year is worked first and then divided: twelve monthly figures each rounded alone would not add to the year.
  // It starts at the CTC, so that every rupee of it is in this one sum: the home page shows this block alone. What the
  // employer sets aside is one line here, and its note names the amounts printed in the first block, so the line is their sum.
  const reaches = paperSum().start('CTC for the year', x.ctc, aside.length || s.variable > 0 ? undefined : 'all of it salary before tax');
  if (aside.length) reaches.less('Set aside by employer', s.employerPf + s.gratuity, aside.join(', '));
  if (s.variable > 0) reaches.less('Variable pay', s.variable, 'paid when it falls due');
  if (aside.length || s.variable > 0) reaches.total(s.variable > 0 ? 'Fixed salary before tax' : 'Salary before tax');
  if (s.employeePf > 0) reaches.less('Your provident fund', s.employeePf, `${EMPLOYEE_PF_PCT}% of ${pfOn}, ${rs(s.employeePfMonth)} a month`);
  if (s.profTax > 0) reaches.less('Professional tax', s.profTax, `${rs(x.profTaxMonth)} a month`);
  reaches.less('Income tax', s.taxOnFixed, s.variable > 0 ? 'the tax the fixed pay alone brings' : undefined).total('In hand for the year');
  const inHandLines: Line[] = [...reaches.lines, { op: '÷', label: 'Months', value: '12' }, { op: '=', label: 'In hand each month', note: 'to the nearest rupee', value: rs(s.inHandMonth) }];
  const Name = x.regime === 'new' ? 'New regime' : 'Old regime';
  return {
    caseLine,
    headline: { label: 'In hand each month', value: rs(s.inHandMonth) },
    figures: [
      { label: 'Before tax, a month', value: rs(s.fixedGross / 12) },
      { label: 'Income tax, a month', value: rs(s.taxOnFixed / 12) },
      { label: 'Your PF, a month', value: rs(s.employeePfMonth) },
      { label: 'In hand for the year', value: rs(s.inHandYear) },
      ...(s.variable > 0 ? [{ label: 'Variable pay after tax', value: rs(s.variableInHand) }] : []),
    ],
    split: [
      { label: 'In hand', value: kept, shown: short(kept) },
      { label: s.gratuity > 0 ? 'Set aside for you: PF and gratuity' : 'Set aside for you: PF', value: saved, shown: short(saved) },
      { label: 'Taxes', value: taxes, shown: short(taxes) },
    ],
    insight: t.rebateRelief > 0
      ? `This salary is just above the ${short(TAX[x.regime].rebate.incomeUpTo)} of taxable income under which no tax is due. In that stretch each extra ₹100 of salary brings ₹104 of tax, so a small raise does not raise in-hand pay.`
      : `${pct((kept / x.ctc) * 100, 1)} of the CTC reaches the bank account. Another ${pct((saved / x.ctc) * 100, 1)} is set aside for you as provident fund${s.gratuity > 0 ? ' and gratuity' : ''}.`,
    working: [
      { title: 'From CTC to salary before tax', lines: toSalary.lines },
      { title: `${Name}: income that is taxed`, lines: taxed(taxedOn, t.taxable, 'Taxable income').lines },
      { title: `${Name}: the tax on it`, lines: taxLines(t) },
      { title: 'What reaches the bank each month', lines: inHandLines },
      ...(s.variable > 0 ? [{ title: 'Variable pay, when it is paid', lines: paperSum().start('Variable pay for the year', s.variable)
        .less('The extra income tax it brings', t.tax - s.taxOnFixed, `${rs(t.tax)} less ${rs(s.taxOnFixed)}`).total('Variable pay after tax').lines }] : []),
    ],
  };
}

const NOTE = `New regime, basic pay at ${A.basicPctOfCtc.value}% of the CTC, provident fund on the full basic, gratuity inside the CTC, professional tax ${rs(A.profTaxMonth.value)} a month.`;
const row = (ctc: number, link = true) => {
  const s = inHand(usual(ctc))!;
  return { cells: [lpa(ctc), rs(s.inHandMonth).slice(1), rs(s.gross / 12).slice(1), rs(s.tax.tax).slice(1), rs(s.employeePfMonth).slice(1)], href: link ? `/${slugOf(ctc)}/` : undefined };
};
const HEAD = ['CTC a year', 'In hand a month (₹)', 'Before tax a month (₹)', 'Income tax a year (₹)', 'Your PF a month (₹)'];

const conventions = [
  `Figures are for the tax year ${TAX.taxYear} (${TAX.period}), for an employee below 60 who is resident in India.`,
  `Basic pay is taken as ${A.basicPctOfCtc.value}% of the CTC unless you change it. ${A.basicPctOfCtc.why}`,
  `Provident fund is ${EMPLOYEE_PF_PCT}% of basic pay from the employee and ${EMPLOYER_PF_PCT}% from the employer, the employer's share counted inside the CTC. It can be switched to ${rs(PF_CEILING_MONTH)} a month of pay, or to none.`,
  'Gratuity set aside is 15 days of basic pay for the year, a month taken as 26 days, when it is counted inside the CTC.',
  `Professional tax is ${rs(A.profTaxMonth.value)} a month unless you change it. ${A.profTaxMonth.why} It is taken from pay but not from taxable income here; a person who claims it in the old regime can add the year's figure to the deductions box.`,
  'The salary left after basic pay is treated as allowances that are taxed in full.',
  'Income tax is the year\'s tax spread evenly over 12 months. With variable pay, the monthly figure bears the tax the fixed pay alone would bring, and the variable pay bears the rest.',
];
const sources = [
  ...TAX.sources.slice(0, 4).map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  { label: `Provident fund at ${EMPLOYEE_PF_PCT}% from each side: Ministry of Labour and Employment`, href: EPF.employeePct.url, date: EPF.readOn },
  { label: `Provident fund wage ceiling of ${rs(PF_CEILING_MONTH)} a month from 17 September 2026: Press Information Bureau`, href: EPF.wageCeilingMonth.url, date: EPF.readOn },
  { label: 'Gratuity at 15 days of pay for each year, a month taken as 26 days: Code on Social Security, 2020, section 53', href: GRATUITY.daysPerYear.url, date: GRATUITY.readOn },
];

// The worked case the main page's words quote.
const EX = inHand(usual(1200000))!, EX_CEIL = inHand({ ...usual(1200000), pf: 1 })!;
const WANTS = [50000, 75000, 100000, 150000, 200000].map((w) => [w, ctcFor(w)!] as const);

const spec: Spec = {
  slug: 'salary-calculator',
  group: 'tax',
  name: 'In-hand salary',
  h1: 'CTC to in-hand salary calculator, FY 2026-27',
  lede: 'What an offer letter\'s CTC pays each month, after provident fund, gratuity and tax.',
  fields: fields(1200000),
  compute,
  title: () => 'CTC to In-Hand Salary Calculator (FY 2026–27)',
  description: (r) => `CTC calculator: ${r.caseLine.split(',')[0]} pays ${r.headline.value} a month in hand in FY 2026-27, after employer PF, gratuity and income tax. New and old regime side by side.`,
  capsule: (r, v) => {
    const s = inHand(input(v))!;
    // Only the parts this pay really has are named, so the words stay true when PF, gratuity or professional tax is switched off.
    const never = [s.employerPf > 0 ? `the employer's provident fund share (${rs(s.employerPf)} a year)` : '', s.gratuity > 0 ? `gratuity (${rs(s.gratuity)})` : ''].filter(Boolean).join(' and ');
    const taken = [s.employeePfMonth > 0 ? `your own provident fund takes ${rs(s.employeePfMonth)}` : '', s.profTax > 0 ? `professional tax ${rs(s.profTax / 12)}` : '', `income tax ${rs(s.taxOnFixed / 12)}`].filter(Boolean);
    const list = taken.length > 1 ? `${taken.slice(0, -1).join(', ')} and ${taken.at(-1)}` : `${taken[0]} is taken`;
    return `A CTC of ${short(v.ctc!)} a year pays ${rs(s.inHandMonth)} a month in hand in the tax year 2026-27${v.regime ? ', in the old regime' : ''}. ${never ? `${never[0]!.toUpperCase()}${never.slice(1)} never reach${never.includes(' and ') ? '' : 'es'} a payslip. From the remaining` : 'From the'} ${rs(s.fixedGross / 12)} a month${s.variable > 0 ? ' of fixed pay' : ''}, ${list}.`;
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
      caption: 'Monthly take-home and income tax by CTC, tax year 2026-27',
      head: ['CTC a year', 'New regime, in hand a month (₹)', 'New regime, tax a year (₹)', 'Old regime, in hand a month (₹)', 'Old regime, tax a year (₹)'],
      // A variable part larger than every one of these packages leaves only the reader's own to compare.
      rows: usual.length ? usual : rows([v.ctc!]),
      bar: 0,
      note: `The old regime with ${deductions ? `${short(deductions)} of deductions` : 'no deductions'}. The split of pay, provident fund and gratuity are those under More options. A tap sets the CTC.`,
    };
  },
  sections: [
    { h: 'Why is in-hand pay less than the CTC divided by 12?', body: [
      'CTC, cost to company, is what the employer spends on an employee in a year. Two parts of it never appear in a monthly payslip: the employer\'s own share of provident fund, and the amount it sets aside for gratuity. What is left is the salary before tax.',
      'From that salary three more things come off each month: the employee\'s own share of provident fund, professional tax and income tax. The rest is credited to the bank account. That credit is the in-hand, or take-home, salary.',
      `At ${short(1200000)} of CTC, ${rs(EX.employerPf)} is the employer's provident fund share and ${rs(EX.gratuity)} is set aside for gratuity. That leaves ${rs(EX.gross)} of salary, ${rs(EX.gross / 12)} a month. Less ${rs(EX.employeePfMonth)} of own provident fund, ${rs(EX.profTax / 12)} of professional tax and ${rs(EX.taxOnFixed / 12)} of income tax, ${rs(EX.inHandMonth)} reaches the account. A twelfth of the CTC would have been ${rs(100000)}.`,
    ] },
    { h: 'Provident fund: the same amount from both sides', body: [
      `Each month the employee puts ${EMPLOYEE_PF_PCT}% of basic pay into the provident fund and the employer puts in the same again. Both are the employee's savings, and neither is in-hand pay. Because the employer's share is counted inside the CTC, a larger provident fund lowers the monthly credit from both sides.`,
      `The contribution is compulsory on pay up to ${rs(PF_CEILING_MONTH)} a month, a ceiling raised from ${rs(EPF.wageCeilingMonth.before)} on 17 September 2026. Some employers pay on the full basic pay and some on that ceiling only, which is ${rs(EX_CEIL.employeePfMonth)} from each side. At ${short(1200000)} of CTC that choice moves in-hand pay from ${rs(EX.inHandMonth)} to ${rs(EX_CEIL.inHandMonth)} a month, and the provident fund account receives ${rs((EX.employeePfMonth - EX_CEIL.employeePfMonth) * 2)} a month less. A payslip shows which is used; "More options" above switches between them. The <a href="/epf-calculator/">EPF calculator</a> shows what the account grows to.`,
    ] },
    { h: 'Gratuity: counted in the CTC, not paid each month', body: [
      `Gratuity is a sum paid when an employee leaves after at least ${GRATUITY_MIN_YEARS} years of service: 15 days of the last basic pay for each year worked, with a month taken as 26 days. Many employers count each year's share, ${pct(GRATUITY_SHARE * 100)} of basic pay, inside the CTC. It is not part of the monthly salary, and an employee who leaves before ${GRATUITY_MIN_YEARS} years does not receive it. The <a href="/gratuity-calculator/">gratuity calculator</a> works out the sum itself.`,
    ] },
    { h: `Why does a raise from ${short(D.from)} to ${short(D.to)} of CTC add nothing in hand?`, body: [
      `In the new regime no income tax is due while taxable income is within ${short(LINE)}. At the usual split of pay that line is reached at a CTC of about ${short(D.from)}, which pays ${rs(D.inHandAtFrom)} a month in hand.`,
      `Just above the line, the tax is held to the income earned over it, plus cess: ₹104 of tax for each extra ₹100 of salary. Own provident fund rises with the pay as well. So in-hand pay falls, to about ${rs(D.lowest)} a month at its lowest, and is back at ${rs(D.inHandAtFrom)} only at a CTC of about ${short(D.to)}. Part of the difference sits in the provident fund account, so it is not all lost. But a raise that lands inside this stretch is worth working out above before it is agreed.`,
    ] },
    { h: 'What CTC gives the in-hand salary you want?', body: [
      `Worked the other way, at the usual split and in the new regime: ${WANTS.map(([w, c]) => `${rs(w)} a month in hand takes a CTC of about ${short(c)}`).join('; ')}.`,
    ] },
    { h: 'What does this page leave out?', body: [
      'House rent allowance and other allowances that are partly free of tax matter in the old regime only: add the exempt part to the deductions box. Employees\' State Insurance, which applies to lower pay, is not deducted here. Nor are meal cards, an employer\'s contribution to the National Pension System, stock options or recoveries during a notice period.',
      'For the tax alone, slab by slab and old regime against new, see the <a href="/income-tax-calculator/">income tax calculator</a>.',
    ] },
  ],
  conventions,
  sources,
  rank: 2,
  related: ['income-tax-calculator', 'epf-calculator', 'gratuity-calculator', 'home-loan-eligibility-calculator', 'sip-calculator', 'emi-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}: ${r.headline.value} a month in hand`,
};
export default spec;

/** One salary's own page: the same sum, opened at that CTC, with the words that are true of that salary alone. */
function caseSpec(ctc: number): Spec {
  const n = lpa(ctc), s = inHand(usual(ctc))!, t = s.tax, up = ctc + 100000, next = inHand(usual(up))!;
  const gain = next.inHandMonth - s.inHandMonth, share = (x: number) => pct((x / ctc) * 100, 1);
  const cmp = compare({ salary: s.gross, other: 0, age: 0, deductions: 0 });
  const top = [...t.slabs].reverse().find((l) => l.amount > 0)?.ratePct ?? 0;
  const i = CASES.indexOf(ctc), near = CASES.slice(Math.max(0, Math.min(i - 2, CASES.length - 5)), Math.max(5, i + 3));
  const taxWords =
    t.taxable <= NEW.slabs[1]![0]! ? `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} of the salary is taxable. The first ${short(NEW.slabs[1]![0]!)} of income is free of tax in the new regime, so no income tax arises.`
    : t.tax === 0 ? `After the ${rs(t.standard)} standard deduction, ${rs(t.taxable)} is taxable. The slabs alone would bring ${rs(t.slabTax)} of tax, but while taxable income is within ${short(LINE)} a rebate cancels the whole of it. Income tax is nil.`
    : t.rebateRelief > 0 ? `Taxable income is ${rs(t.taxable)}, which is ${rs(t.taxable - LINE)} above the ${short(LINE)} under which no tax is due. Just above that line the tax is held to the income over it: ${rs(t.taxable - LINE)} plus cess, ${rs(t.tax)} for the year, in place of the ${rs(t.slabTax * (1 + TAX.cessPct / 100))} the slabs alone would give.`
    : `Taxable income is ${rs(t.taxable)} after the ${rs(t.standard)} standard deduction. The slabs bring ${rs(t.slabTax)}${t.surcharge > 0 ? `, a ${t.surchargePct}% surcharge adds ${rs(t.surcharge - t.surchargeRelief)}` : ''} and the ${TAX.cessPct}% cess takes the year's tax to ${rs(t.tax)}. That is ${rs(t.tax / 12)} a month, or ${share(t.tax)} of the CTC, although the top part of the income is taxed at ${top}%.`;
  const oldWords =
    cmp.old.tax === 0 ? 'The old regime also brings no income tax at this salary.'
    : cmp.new.tax === 0 ? `In the old regime the same salary brings ${rs(cmp.old.tax)} of tax before any deductions. Deductions can bring that down, but never below the new regime's nil.`
    : `In the old regime the same salary brings ${rs(cmp.old.tax)} before any deductions.${cmp.breakEven !== undefined ? ` The old regime becomes the lower one only when deductions beyond the standard deduction pass ${rs(cmp.breakEven)}.` : ''}`;
  const raiseWords = gain > 0
    ? `A raise to ${lpa(up)} adds ${rs(gain)} a month in hand, ${rs(next.inHandYear - s.inHandYear)} of the ${rs(100000)} over a year. Of the rest, ${rs(next.employeePf + next.employerPf - s.employeePf - s.employerPf)} goes into provident fund from both sides, ${rs(next.gratuity - s.gratuity)} is set aside for gratuity${next.tax.tax - t.tax > 0 ? ` and ${rs(next.tax.tax - t.tax)} is income tax` : '; no income tax arises on it'}.`
    : `A raise to ${lpa(up)} would ${gain < 0 ? `lower in-hand pay by ${rs(-gain)} a month` : 'leave in-hand pay as it is'}. The higher salary crosses the ${short(LINE)} of taxable income under which no tax is due, and ${rs(next.tax.tax - t.tax)} of income tax appears; ${rs(next.employeePf + next.employerPf - s.employeePf - s.employerPf)} more goes into provident fund from both sides.`;
  const inDip = ctc > D.from && ctc < D.to;
  const ceil = inHand({ ...usual(ctc), pf: 1 })!, vary = inHand({ ...usual(ctc), variable: ctc / 10 })!;
  const opens = fields(ctc);
  return {
    slug: slugOf(ctc), under: 'salary-calculator', group: 'tax', name: n,
    h1: `${n} in-hand salary a month, FY 2026-27`,
    lede: `What a CTC of ${short(ctc)} pays each month, after provident fund, gratuity and tax.`,
    fields: opens, compute,
    title: (r) => `${n} in-hand salary: ${r.headline.value} a month in FY 2026-27`,
    description: (r) => `A CTC of ${short(ctc)} (${n}) pays ${r.headline.value} a month in hand in FY 2026-27: ${t.tax === 0 ? 'no income tax' : `${rs(t.tax)} of income tax`} in the new regime and ${rs(s.employeePfMonth)} a month to your PF.`,
    // The page's own words while its boxes hold its own case; once the reader changes a figure, the words follow the boxes.
    capsule: (r, v) => !opens.every((f) => v[f.id] === f.value) ? spec.capsule(r, v) : `A CTC of ${short(ctc)} a year (${n}) pays ${rs(s.inHandMonth)} a month in hand in the tax year 2026-27, in the new regime. Of the ${rs(ctc / 12)} a month the employer spends, ${rs(s.employerPf / 12)} is its provident fund share and ${rs(s.gratuity / 12)} is set aside for gratuity. Your own provident fund takes ${rs(s.employeePfMonth)}, professional tax ${rs(s.profTax / 12)}, and ${t.tax === 0 ? 'income tax is nil' : `income tax ${rs(t.tax / 12)}`}.`,
    quick: () => ({ caption: `In-hand salary near ${n}`, head: HEAD, rows: near.map((c) => row(c, c !== ctc)), note: NOTE }),
    sections: [
      { h: `Where does ${short(ctc)} of CTC go in a year?`, body: [
        `${rs(s.inHandYear)} is paid into the bank account, ${share(s.inHandYear)} of the CTC. ${rs(s.employeePf + s.employerPf)} goes into provident fund, half from the employee's pay and half as the employer's share (${share(s.employeePf + s.employerPf)}). ${rs(s.gratuity)} is set aside for gratuity (${share(s.gratuity)}), ${rs(s.profTax)} is professional tax and ${t.tax === 0 ? 'no income tax is due' : `${rs(t.tax)} is income tax (${share(t.tax)})`}.`,
        ...(inDip ? [`At this CTC in-hand pay is below the ${rs(D.inHandAtFrom)} a month that a CTC of ${short(D.from)} pays: from there to about ${short(D.to)}, the extra salary goes to income tax and provident fund.`] : []),
      ] },
      { h: `How much is the income tax at ${n}?`, body: [taxWords, oldWords] },
      { h: `What does a raise to ${lpa(up)} add?`, body: [raiseWords] },
      { h: 'What if the pay is built differently?', body: [
        s.basic / 12 > PF_CEILING_MONTH
          ? `If the employer pays provident fund on ${rs(PF_CEILING_MONTH)} a month only, in-hand pay is ${rs(ceil.inHandMonth)} a month, ${rs(ceil.inHandMonth - s.inHandMonth)} more, and the provident fund account receives ${rs((s.employeePfMonth - ceil.employeePfMonth) * 2)} a month less.`
          : `Basic pay here is ${rs(s.basic / 12)} a month, within the ${rs(PF_CEILING_MONTH)} on which some employers cap provident fund, so that choice changes nothing at this salary.`,
        `If ${rs(ctc / 10)} of the CTC, a tenth, is variable pay, the monthly credit is ${rs(vary.inHandMonth)}, and the variable part brings ${rs(vary.variableInHand)} after tax when it is paid.`,
        'Basic pay, gratuity and professional tax differ from one employer to the next; "More options" above changes each. The <a href="/salary-calculator/">in-hand salary calculator</a> explains every part.',
      ] },
    ],
    conventions, sources,
    related: ['salary-calculator', 'income-tax-calculator', 'epf-calculator', 'home-loan-eligibility-calculator', 'sip-calculator', 'emi-calculator'],
    card: (r) => `${r.headline.value} a month in hand`,
  };
}
export const variants: Spec[] = CASES.map(caseSpec);
