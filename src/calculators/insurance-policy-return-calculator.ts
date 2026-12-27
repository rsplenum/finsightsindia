import type { Line, Spec, Values } from '../kit/types';
import { otherRouteEnds, policyReturn, type PolicyIn } from '../../engine/policy';
import { pct, rs, short, yrs } from '../kit/format';
import { paperSum, percent, rupees, years } from '../kit/parts';
import { noAnswer } from '../kit/scheme';

const input = (v: Values): PolicyIn => ({ premium: v.premium!, payYears: v.payYears!, term: v.term!, maturity: v.maturity!, income: v.income!, incomeFrom: v.incomeFrom!,
  termPremium: v.termPremium!, elsewherePct: v.elsewhere! });
/** An amount for a table cell whose heading holds the sign, with a true minus below nothing. */
const bare = (n: number) => rs(n).replace('₹', '');
const gap = (n: number) => (n > 0 ? '+' : '') + bare(n);

/** The policy in one line: what it takes, then what it pays. */
function said(x: PolicyIn): string {
  const pays = [x.income > 0 ? `${short(x.income)} a year from year ${x.incomeFrom}` : '', x.maturity > 0 ? `${short(x.maturity)} in year ${x.term}` : ''].filter(Boolean).join(' and ');
  return `${short(x.premium)} a year for ${yrs(x.payYears)}, ${pays}`;
}

// The opening case, worked by the engine for the words below.
const D: PolicyIn = { premium: 100000, payYears: 10, term: 20, maturity: 2400000, income: 0, incomeFrom: 11, termPremium: 2500, elsewherePct: 7 };

const spec: Spec = {
  slug: 'insurance-policy-return-calculator',
  group: 'invest',
  rank: 7,
  name: 'Insurance policy return',
  h1: 'Life insurance policy return calculator',
  lede: 'IRR of an endowment, money-back or income plan vs a term plan plus investment.',
  fields: [
    rupees('premium', 'Yearly premium', D.premium, 1000, 100000000, 5000, [50000, 100000, 200000]),
    years('payYears', 'Premium payment years', D.payYears, 1, 40, [5, 10, 12, 20], { half: true }),
    years('term', 'Policy term', D.term, 1, 60, [15, 20, 25, 30], { half: true }),
    rupees('maturity', 'Maturity amount', D.maturity, 0, 10000000000, 50000, [2000000, 2400000, 3000000], { half: true }),
    percent('elsewhere', 'Alternative return, post-tax', D.elsewherePct, 0, 30, 0.5, [6, 7, 8, 10], { half: true }),
    rupees('termPremium', 'Term plan premium a year', D.termPremium, 0, 10000000, 500, undefined,
      { more: true, hint: 'For the same cover and term. ₹2,500 is an example; enter your own quote.' }),
    rupees('income', 'Yearly income from the policy', 0, 0, 100000000, 5000, undefined, { more: true, hint: 'For plans that pay yearly income. Leave at 0 if the policy pays only at maturity.' }),
    years('incomeFrom', 'Income starts at the end of year', D.incomeFrom, 1, 60, undefined, { more: true }),
  ],
  compute(v) {
    const x = input(v), n = x.term;
    const caseLine = said(x);
    if (x.term < x.payYears) return noAnswer(caseLine, `The policy term (${yrs(x.term)}) is shorter than the premium payment period (${yrs(x.payYears)}). Change one of them.`);
    if (x.termPremium >= x.premium) return noAnswer(caseLine, 'The term plan premium is as high as the policy premium, so nothing is left to invest. Check both figures.');
    const r = policyReturn(x), o = r.other;
    if (r.received <= 0) return noAnswer(caseLine, 'The policy pays nothing back on these figures. Enter the maturity amount or the yearly income.');
    if (r.yieldPct === undefined) return noAnswer(caseLine, 'The policy pays back too little against its premiums to calculate a yearly return.');
    const y = pct(r.yieldPct), ahead = o.ahead >= 0, withIncome = r.incomeTotal > 0, lump = Math.round(x.maturity);
    const pays: Line[] = [];
    const sum = paperSum();
    if (lump > 0) sum.start(`Maturity amount, end of year ${n}`, lump);
    if (withIncome) (lump > 0 ? sum.plus : sum.start)(`Income, ${rs(x.income)} a year for ${yrs(r.incomeYears)}`, r.incomeTotal, `paid at the end of years ${x.incomeFrom} to ${n}`);
    sum.total('Total policy benefits').less(`Premiums, ${rs(x.premium)} a year for ${yrs(x.payYears)}`, r.paid).total(r.gain >= 0 ? 'Gain over premiums paid' : 'Loss against premiums paid');
    pays.push(...sum.lines);
    const proof = paperSum().start(`Premiums compounded at ${y} to year ${n}`, r.grown.premiums, 'calculated at the unrounded rate');
    if (withIncome) proof.less('Income received, compounded at the same rate', r.grown.income);
    proof.settle(lump, 'Rounding, to the rupee', 'Rounding, to the rupee').total(lump > 0 ? 'Maturity amount' : 'Balance at the end');
    const ends: Line[] = ahead
      ? [{ label: `Investment at the end of year ${n}`, note: `at ${pct(x.elsewherePct)} a year, with the term plan${withIncome ? ' and the same income' : ''} paid`, value: rs(o.ends) }, { op: '−', label: 'Policy maturity amount', value: rs(lump) }, { op: '=', label: 'Investment ahead by', value: rs(o.ahead) }]
      : [{ label: 'Policy maturity amount', value: rs(lump) }, { op: '−', label: `Investment at the end of year ${n}`, note: `at ${pct(x.elsewherePct)} a year, with the term plan${withIncome ? ' and the same income' : ''} paid`, value: rs(o.ends) }, { op: '=', label: 'Policy ahead by', value: rs(-o.ahead) }];
    const match = o.matchPct === undefined ? undefined : pct(o.matchPct);
    return {
      caseLine,
      headline: { label: 'Policy return a year (IRR)', brief: 'Policy return', value: y },
      figures: [
        { label: 'Total premiums', value: short(r.paid) },
        { label: 'Total benefits', value: short(r.received) },
        { label: 'Term plan + investment', value: short(o.ends) },
        { label: ahead ? 'Investment ahead by' : 'Policy ahead by', value: short(Math.abs(o.ahead)), tone: ahead ? 'good' : undefined },
      ],
      split: r.gain > 0 ? [{ label: 'Premiums paid', value: r.paid, shown: short(r.paid) }, { label: 'Gain', value: r.gain, shown: short(r.gain) }] : undefined,
      insight: o.shortIn !== undefined ? `At ${pct(x.elsewherePct)}, the investment cannot pay the same income as the policy and runs out in year ${o.shortIn}.${match ? ` It needs ${match} a year after tax to match.` : ''}`
        : ahead ? `A term plan with the balance invested at ${pct(x.elsewherePct)} after tax gives ${short(o.ahead)} more than the policy.${match ? ` The two are equal at ${match} a year.` : ''}`
        : `The policy gives ${short(-o.ahead)} more than a term plan with the balance invested at ${pct(x.elsewherePct)} after tax.${match ? ` The investment needs ${match} a year to match it.` : ''}`,
      working: [
        { title: 'Policy cash flows', lines: pays },
        // At a return in the thousands of percent the grown sums run past what a paper sum can hold; the proof is left out there.
        ...(r.grown.premiums < 1e13 ? [{ title: 'Check of the return (IRR)', lines: proof.lines }] : []),
        { title: 'Term plan plus investment', lines: paperSum().start('Policy premium a year', x.premium).less('Term plan premium a year', x.termPremium)
          .total(`Invested each year, for ${yrs(x.payYears)}`, x.term > x.payYears ? 'later term premiums are paid from the investment' : undefined).lines },
        { title: 'Comparison at maturity', lines: ends },
      ],
      years: {
        head: ['Year', 'Net invested (₹)', 'Growth (₹)', 'Balance (₹)'],
        partLabels: ['Investment balance'],
        ledger: { balance: 2, plus: [0, 1], open: '0' },
        rows: o.rows.map((row) => ({ label: String(row.year), cells: [bare(row.paidIn - row.takenOut), bare(row.growth), bare(row.balance)], parts: [Math.max(0, row.balance)] })),
        mark: o.shortIn !== undefined ? { row: o.shortIn - 1, note: `Investment runs out in year ${o.shortIn}`, tone: 'bad' } : undefined,
      },
    };
  },
  title: (r) => `Life Insurance Policy Return Calculator: ${r.headline.value} a year (IRR)`,
  description: (r) => `${r.caseLine.replace(', ', ' and ')}: an IRR of ${r.headline.value} a year. A term plan plus investment gives ${r.figures[2]!.value}.`,
  capsule: (r, v) => {
    const x = input(v), o = policyReturn(x).other;
    return `A policy with a premium of ${said(x).replace(', ', ' that pays ')} gives an IRR of ${r.headline.value} a year. If you buy a term plan for ${rs(x.termPremium)} a year instead and invest the balance at ${pct(x.elsewherePct)} after tax, you would have ${short(o.ends)} at the end: ${short(Math.abs(o.ahead))} ${o.ahead >= 0 ? 'more' : 'less'} than the maturity amount.`;
  },
  quick(v) {
    const x = input(v), lump = Math.round(x.maturity);
    return {
      caption: 'Term plan plus investment, by rate of return',
      head: ['Return after tax', 'Final value (₹)', 'Difference from policy (₹)'],
      rows: [4, 5, 6, 7, 8, 10, 12].map((e) => { const ends = otherRouteEnds(x, e); return { cells: [pct(e), bare(ends), gap(ends - lump)], set: { elsewhere: e } }; }),
      note: 'Tap a return to load it. Plus means the investment is ahead of the policy, minus means it is behind.',
    };
  },
  conventions: [
    'Premiums are paid at the start of each policy year. Income is paid at the end of the year, and the maturity amount at the end of the last year.',
    'The policy return is the internal rate of return (IRR) on these cash flows.',
    'The term plan is paid for the full policy term: from the premium first, then from the investment. The investment pays the same yearly income as the policy.',
    'The alternative return is taken as after tax. No tax is deducted from policy payouts.',
    'The ₹2,500 term premium is an example, not an insurer\'s quote. Bonuses, charges and surrender value are not assumed.',
  ],
  sources: [
    { label: 'Income-tax Act, 2025, Schedule II, serial 2: tax exemption on life insurance policy payouts (tax is not calculated on this page)', href: 'https://sansad.in/getFile/BillsTexts/LSBillTexts/PassedBothHouses/Income828202553007PM.pdf?source=legislation', date: '2026-12-23' },
  ],
  related: ['real-return-calculator', 'sip-calculator', 'fd-calculator', 'ppf-calculator', 'cagr-calculator', 'purchasing-power-calculator'],
  card: (r) => `${r.caseLine}: returns ${r.headline.value} a year`,
};
export default spec;
