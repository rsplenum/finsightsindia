import type { Result, Spec } from '../kit/types';
import { prepayOrInvest } from '../../engine/loans';
import { pct, rs, short, span } from '../kit/format';
import { months, percent, rupees } from '../kit/parts';

const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
const D = { owed: 4000000, rate: 8.5, left: 180, lump: 500000, ret: 10, tax: 0 };
const bar = (r: Result) => r.headline.label.startsWith('Investing');
/** How much sooner the loan ends: a small lump sum only shrinks the last EMI, and "0 months" would say nothing. */
const by = (monthsSaved: number) => (monthsSaved > 0 ? span(monthsSaved) : 'less than a month');
const run = (v: Record<string, number>) => prepayOrInvest({ owed: v.owed!, ratePct: v.rate!, months: v.left!, lump: v.lump!, returnPct: v.ret!, taxPct: v.tax! });

const spec: Spec = {
  slug: 'prepay-or-invest-calculator',
  group: 'loans',
  name: 'Prepay or invest',
  h1: 'Prepay the loan or invest: calculator',
  lede: 'A lump sum paid into a loan against the same sum invested: the return investing has to beat, and what each leaves.',
  fields: [
    rupees('owed', 'Loan still owed', D.owed, 50000, 500000000, 100000, [2000000, 3000000, 4000000, 5000000, 7500000]),
    percent('rate', 'Loan interest rate a year', D.rate, 1, 36, 0.05, [8, 8.5, 9, 9.5, 11]),
    months('left', 'Months left on the loan', D.left, 12, 360, [60, 120, 180, 240]),
    rupees('lump', 'Lump sum you have', D.lump, 1000, 500000000, 50000, [100000, 200000, 500000, 1000000]),
    percent('ret', 'Return you expect from investing, a year', D.ret, 0, 30, 0.5, [7, 8, 10, 12], { more: true, hint: 'Your own estimate. No investment return is certain.' }),
    percent('tax', 'Tax on the investment\'s gains', D.tax, 0, 50, 0.5, [0, 10, 12.5, 20, 30], { more: true, hint: 'The rate that applies to you and to that investment. Taken once, at the end, on the growth alone.' }),
  ],
  compute(v) {
    const caseLine = `${short(v.lump!)} against ${short(v.owed!)} owed at ${pct(v.rate!)} for ${span(v.left!)}; investing at ${pct(v.ret!)}, ${pct(v.tax!)} tax on gains`;
    const p = run(v);
    if (!p) return none(caseLine, `A lump sum of ${short(v.lump!)} would clear this loan, or nearly. Try a lump sum well below the ${short(v.owed!)} owed.`);
    const n = p.effect.without.count, e = p.effect, lead = p.prepay.leaves - p.invest.leaves;
    const ahead = lead >= 0 ? { label: 'Prepaying is ahead by', value: short(lead) } : { label: 'Investing is ahead by', value: short(-lead) };
    return {
      caseLine,
      headline: p.evenPct !== undefined
        ? { label: 'Investing must earn more than', brief: 'Investing must beat', value: pct(p.evenPct), unit: 'a year' }
        : { label: 'Prepaying leaves more', brief: 'Prepaying is ahead', value: 'at any return', unit: 'up to 60% a year' },
      figures: [
        { label: 'Prepaying leaves', value: short(p.prepay.leaves) },
        { label: `Investing at ${pct(v.ret!)} leaves`, value: short(p.invest.leaves) },
        ahead,
        { label: 'Prepaying ends the loan sooner by', value: by(e.monthsSaved) },
      ],
      insight: (p.evenPct !== undefined
        ? `Prepaying is a sure ${pct(v.rate!)}: it stops interest at the loan's own rate, and no tax is due on interest saved. Investing comes out ahead only if it earns more than ${pct(p.evenPct)} a year${v.tax! > 0 ? ' before tax' : ''}, every year for ${span(n)}.`
        : `With ${pct(v.tax!)} of the gains taken as tax, no return up to 60% a year puts investing ahead of prepaying this loan.`)
        + ` Both figures are what is put by on the day the loan was due to end, with the same EMI paid every month until then.`,
      working: [
        { title: 'If the lump sum goes into the loan', lines: [
          { label: 'Interest it saves', value: rs(e.interestSaved) },
          { label: 'The loan ends sooner by', value: by(e.monthsSaved) },
          { label: 'EMIs no longer owed, set aside as they fall due', note: `the lump sum and the interest it saved`, value: rs(p.prepay.putIn) },
          { op: '+', label: `Growth on them at ${pct(v.ret!)} a year`, note: 'only from the month the loan ends', value: rs(p.prepay.gain) },
          { op: '−', label: `Tax on that growth at ${pct(v.tax!)}`, value: rs(p.prepay.tax) },
          { op: '=', label: 'Prepaying leaves', value: rs(p.prepay.leaves) },
        ] },
        { title: 'If the lump sum is invested', lines: [
          { label: 'Lump sum', value: rs(v.lump!) },
          { op: '+', label: `Growth at ${pct(v.ret!)} a year`, note: `${n - 1} months, a twelfth of the rate each month`, value: rs(p.invest.gain) },
          { op: '−', label: `Tax on that growth at ${pct(v.tax!)}`, value: rs(p.invest.tax) },
          { op: '=', label: `Investing at ${pct(v.ret!)} leaves`, value: rs(p.invest.leaves) },
        ] },
        { title: 'The return at which the two are level', lines: [
          ...(p.even ? [
            { label: `At ${pct(p.evenPct!)} a year, prepaying leaves`, note: 'the freed EMIs grow at that return too', value: rs(p.even.prepay.leaves) },
            { label: `At ${pct(p.evenPct!)} a year, investing leaves`, note: 'level, but for a rupee or two of rounding', value: rs(p.even.invest.leaves) },
          ] : []),
          { op: '=', label: 'Investing must earn more than', note: 'found by trial, between 0% and 60% a year', value: p.evenPct !== undefined ? pct(p.evenPct) : 'no return in that range' },
        ] },
      ],
      years: {
        head: ['Year', 'Owed, if prepaid (₹)', 'Owed, if invested (₹)', 'Put by, if prepaid (₹)', 'Put by, if invested (₹)'],
        partLabels: ['Put by, if invested'],
        rows: p.years.map((y, i) => ({ label: String(i + 1), cells: [rs(y.owedIfPrepaid).slice(1), rs(y.owedIfInvested).slice(1), rs(y.potIfPrepaid).slice(1), rs(y.potIfInvested).slice(1)], parts: [y.potIfInvested] })),
      },
    };
  },
  title: (r) => `Prepay Loan or Invest Calculator: ${bar(r) ? `investing must beat ${r.headline.value}` : 'prepaying leaves more'}`,
  description: (r) => `${r.caseLine.split(';')[0]}: ${bar(r) ? `investing has to earn more than ${r.headline.value} a year to beat prepaying` : 'after tax, no return up to 60% a year beats prepaying'}. See what each leaves, with tax.`,
  capsule: (r, v) => `Paying a lump sum into a loan saves interest at the loan's rate, for certain and free of tax. Investing it leaves more only if it earns more than that. For ${short(v.lump!)} against ${short(v.owed!)} owed at ${pct(v.rate!)} for ${span(v.left!)}, ${bar(r) ? `investing must earn more than ${r.headline.value} a year` : `no return up to 60% a year puts investing ahead once ${pct(v.tax!)} of the gains goes in tax`}. At ${pct(v.ret!)}, investing leaves ${r.figures[1]!.value} and prepaying ${r.figures[0]!.value}.`,
  quick(v) {
    return {
      caption: `The return investing must beat, by the tax on its gains`,
      head: ['Tax on gains (%)', 'Investing must earn more than (% a year)', 'Prepaying leaves (₹)', `Investing at ${pct(v.ret!)} leaves (₹)`],
      rows: [0, 10, 12.5, 15, 20, 30].flatMap((tax) => {
        const p = run({ ...v, tax });
        return p ? [{ cells: [String(tax), p.evenPct !== undefined ? p.evenPct.toFixed(2) : 'none', rs(p.prepay.leaves).slice(1), rs(p.invest.leaves).slice(1)], set: { tax } }] : [];
      }),
      note: `For ${short(v.lump!)} against ${short(v.owed!)} owed at ${pct(v.rate!)} with ${span(v.left!)} left. The tax rates are examples to try, not the rate on any one investment. Tap a rate to set the tax to it. The other figures stay as you set them.`,
    };
  },
  sections: [
    { h: 'Prepaying is a return you can be sure of', body: [
      'Money paid into a loan stops interest on that amount from that day. Nothing can take that saving away: it does not depend on markets, and no tax is charged on interest that was never paid. So a lump sum put into a loan at 8.5% earns, in effect, a certain 8.5% a year for as long as the loan would have run.',
      'Invested instead, the same money may earn more or less than that, and tax takes a share of whatever it earns. The fair test is to follow both choices to the same day, the day the loan was due to end, with the borrower paying the same EMI every month in both. With the loan prepaid, the EMIs stop early and those freed payments are saved. With the lump sum invested, the loan runs its full course. The answer above is the yearly return at which the two end level, often called the break-even return.',
    ] },
    { h: 'Tax on gains raises the bar', body: [
      'With no tax, the return to beat is simply the loan\'s rate. Tax on the investment\'s gains pushes it higher, because the invested lump sum has far more growth to be taxed than the freed EMIs do. The table above shows how the bar rises with the tax rate. The rate depends on the investment and on the investor, so it is yours to type; this page assumes none.',
      'Tax can also work the other way. A borrower who gets a deduction for the interest paid on the loan is, in effect, paying a lower rate than the lender charges. That is not worked here; typing the lower effective rate as the loan\'s rate gives a fair comparison.',
    ] },
    { h: 'What a single number cannot settle', body: [
      'A return typed into a box is steady; real returns are not. An investment that averages 10% may be down by a quarter in the year the money is needed, while the saving from prepaying is fixed. Money paid into a loan is also gone: it cannot be drawn back in an emergency, where an investment usually can be sold. Many borrowers keep an emergency fund aside before doing either.',
      'How much a lump sum saves, and whether to take the saving as a shorter loan or a smaller EMI, is worked by the <a href="/loan-prepayment-calculator/">prepayment calculator</a>. What a lump sum can grow to on its own is the <a href="/lumpsum-calculator/">lumpsum calculator</a>\'s job.',
    ] },
  ],
  conventions: [
    'The lump sum is paid into the loan with the next EMI, or invested on that same day. Both are followed to the month of the loan\'s original last EMI.',
    'Prepaying keeps the EMI and ends the loan sooner. Every EMI that then no longer has to be paid is set aside on its due date and grows at the return typed, so the same money leaves the borrower\'s pocket each month on both paths.',
    'Money invested grows by one twelfth of the yearly return each month. Tax is taken once, at the end, on the growth alone, at the rate typed; no tax is assumed unless you type one.',
    'The return to beat is found by trial between 0% and 60% a year: the return at which both paths leave the same after tax.',
    'EMIs are rounded up to the next rupee and each month\'s interest to the nearest rupee. Prepayment charges, tax deductions on loan interest, fund fees and a changing loan rate are not included.',
  ],
  related: ['loan-prepayment-calculator', 'lumpsum-calculator', 'sip-calculator', 'home-loan-emi-calculator'],
  card: (r) => `${r.caseLine.split(' for ')[0]}: ${bar(r) ? `investing must beat ${r.headline.value}` : 'prepaying leaves more'}`,
};
export default spec;
