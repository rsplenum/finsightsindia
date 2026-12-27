import type { Result, Spec } from '../kit/types';
import { prepayOrInvest } from '../../engine/loan-cases';
import { pct, rs, short, span } from '../kit/format';
import { months, percent, rupees } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { owed: 4000000, rate: 8.5, left: 180, lump: 500000, ret: 10, tax: 0 };
const bar = (r: Result) => r.headline.label.startsWith('Break-even');
/** How much sooner the loan ends: a small lump sum only shrinks the last EMI, and "0 months" would say nothing. */
const by = (monthsSaved: number) => (monthsSaved > 0 ? span(monthsSaved) : 'less than a month');
const run = (v: Record<string, number>) => prepayOrInvest({ owed: v.owed!, ratePct: v.rate!, months: v.left!, lump: v.lump!, returnPct: v.ret!, taxPct: v.tax! });

const spec: Spec = {
  slug: 'prepay-or-invest-calculator',
  group: 'loans',
  name: 'Prepay or invest',
  h1: 'Prepay the loan or invest: calculator',
  lede: 'Prepay your loan or invest the same amount: the return your investment has to beat.',
  fields: [
    rupees('owed', 'Outstanding loan', D.owed, 50000, 500000000, 100000, [2000000, 4000000, 5000000, 7500000]),
    percent('rate', 'Loan rate a year', D.rate, 1, 36, 0.05, [8, 8.5, 9, 9.5], { half: true }),
    months('left', 'Remaining tenure', D.left, 12, 360, [60, 120, 180, 240], { half: true }),
    rupees('lump', 'Lump sum available', D.lump, 1000, 500000000, 50000, [100000, 200000, 500000, 1000000]),
    percent('ret', 'Expected investment return', D.ret, 0, 30, 0.5, [7, 8, 10, 12], { more: true, half: true, hint: 'Your own estimate a year. Returns are not guaranteed.' }),
    percent('tax', 'Tax on investment gains', D.tax, 0, 50, 0.5, [0, 12.5, 20, 30], { more: true, half: true, hint: 'Applied once, at the end, on the gains.' }),
  ],
  compute(v) {
    const caseLine = `${short(v.lump!)} on a ${short(v.owed!)} loan at ${pct(v.rate!)} for ${span(v.left!)}; investing at ${pct(v.ret!)}, ${pct(v.tax!)} tax`;
    const p = run(v);
    if (!p) return none(caseLine, `A lump sum of ${short(v.lump!)} would close this loan, or nearly. Try an amount well below the ${short(v.owed!)} outstanding.`);
    const n = p.effect.without.count, e = p.effect, lead = p.prepay.leaves - p.invest.leaves;
    const ahead = lead >= 0 ? { label: 'Prepaying wins by', value: short(lead) } : { label: 'Investing wins by', value: short(-lead) };
    return {
      caseLine,
      headline: p.evenPct !== undefined
        ? { label: 'Break-even investment return', brief: 'Break-even return', value: pct(p.evenPct), unit: 'a year' }
        : { label: 'Prepaying wins', brief: 'Prepaying wins', value: 'at any return', unit: 'up to 60% a year' },
      figures: [
        { label: 'If you prepay', value: short(p.prepay.leaves) },
        { label: 'If you invest', value: short(p.invest.leaves) },
        ahead,
        { label: 'Tenure reduced by', value: by(e.monthsSaved) },
      ],
      insight: p.evenPct !== undefined
        ? `Prepaying gives a certain ${pct(v.rate!)}, tax-free. Investing wins only above ${pct(p.evenPct)} ${v.tax! > 0 ? 'before tax' : 'a year'}.`
        : `With ${pct(v.tax!)} tax on gains, no return up to 60% a year beats prepaying this loan.`,
      working: [
        { title: 'If you prepay', lines: [
          { label: 'Interest saved', value: rs(e.interestSaved) },
          { label: 'Tenure reduced by', value: by(e.monthsSaved) },
          { label: 'EMIs freed and invested', note: `after the loan closes early`, value: rs(p.prepay.putIn) },
          { op: '+', label: `Returns at ${pct(v.ret!)} a year`, value: rs(p.prepay.gain) },
          { op: '−', label: `Tax on that growth at ${pct(v.tax!)}`, value: rs(p.prepay.tax) },
          { op: '=', label: 'Savings if you prepay', value: rs(p.prepay.leaves) },
        ] },
        { title: 'If you invest', lines: [
          { label: 'Lump sum', value: rs(v.lump!) },
          { op: '+', label: `Returns at ${pct(v.ret!)} a year`, note: `compounded monthly for ${n - 1} months`, value: rs(p.invest.gain) },
          { op: '−', label: `Tax on that growth at ${pct(v.tax!)}`, value: rs(p.invest.tax) },
          { op: '=', label: 'Savings if you invest', value: rs(p.invest.leaves) },
        ] },
        { title: 'Break-even return', lines: [
          ...(p.even ? [
            { label: `Prepaying, with returns at ${pct(p.evenPct!)}`, value: rs(p.even.prepay.leaves) },
            { label: `Investing at ${pct(p.evenPct!)}`, value: rs(p.even.invest.leaves) },
          ] : []),
          { op: '=', label: 'Break-even investment return', note: 'solved by iteration, up to 60% a year', value: p.evenPct !== undefined ? pct(p.evenPct) : 'no return in that range' },
        ] },
      ],
      years: {
        head: ['Year', 'Loan if prepaid (₹)', 'Loan if invested (₹)', `Savings if prepaid${v.tax! > 0 ? ', before tax' : ''} (₹)`, `Savings if invested${v.tax! > 0 ? ', before tax' : ''} (₹)`],
        partLabels: [v.tax! > 0 ? 'Investment value, before tax' : 'Investment value'],
        rows: p.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.owedIfPrepaid).slice(1), rs(y.owedIfInvested).slice(1), rs(y.potIfPrepaid).slice(1), rs(y.potIfInvested).slice(1)], parts: [y.potIfInvested] })),
      },
    };
  },
  title: (r) => `Prepay Loan or Invest Calculator: ${bar(r) ? `investing must beat ${r.headline.value}` : 'prepaying wins'}`,
  description: (r) => `${r.caseLine.split(';')[0]}: ${bar(r) ? `investing has to earn more than ${r.headline.value} a year to beat prepaying` : 'after tax, no return up to 60% a year beats prepaying'}. Compare both after tax.`,
  capsule: (r, v) => `Prepaying a loan gives a certain, tax-free saving at the loan's own rate. Investing wins only if it earns more than that after tax. With ${short(v.lump!)} in hand and ${short(v.owed!)} outstanding at ${pct(v.rate!)} for ${span(v.left!)}, ${bar(r) ? `the investment must earn more than ${r.headline.value} a year` : `no return up to 60% a year beats prepaying after ${pct(v.tax!)} tax on gains`}. At ${pct(v.ret!)}, investing grows to ${r.figures[1]!.value} and prepaying leaves ${r.figures[0]!.value}.`,
  quick(v) {
    return {
      caption: `Break-even return by tax on gains`,
      head: ['Tax on gains', 'Break-even return (% a year)', 'If you prepay (₹)', `If you invest at ${pct(v.ret!)} (₹)`],
      rows: [0, 10, 12.5, 15, 20, 30].flatMap((tax) => {
        const p = run({ ...v, tax });
        return p ? [{ cells: [pct(tax), p.evenPct !== undefined ? p.evenPct.toFixed(2) : 'none', rs(p.prepay.leaves).slice(1), rs(p.invest.leaves).slice(1)], set: { tax } }] : [];
      }),
      note: `For ${short(v.lump!)} on a ${short(v.owed!)} loan at ${pct(v.rate!)} with ${span(v.left!)} left. The tax rates are examples, not the rate on any particular investment. Tap one to load it. Other inputs stay the same.`,
    };
  },
  conventions: [
    'The lump sum is either paid into the loan or invested on the same day. Both are compared on the loan\'s original end date.',
    'After prepaying, the EMI stays the same. Once the loan closes early, the freed EMIs are invested at the same return.',
    'Returns compound monthly at one-twelfth of the annual rate. Tax on gains is applied once, at the end, and opens at 0%.',
    'Prepayment charges, tax deductions on loan interest and fund expenses are not included.',
  ],
  related: ['loan-prepayment-calculator', 'lumpsum-calculator', 'sip-calculator', 'home-loan-emi-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${bar(r) ? `investing must beat ${r.headline.value}` : 'prepaying leaves more'}`,
};
export default spec;
