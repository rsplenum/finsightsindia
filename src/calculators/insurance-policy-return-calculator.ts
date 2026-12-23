import type { Line, Spec, Values } from '../kit/types';
import { otherRouteEnds, policyReturn, type PolicyIn } from '../../engine/policy';
import { pct, rs, short, times, yrs } from '../kit/format';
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
const EG = policyReturn(D);

const spec: Spec = {
  slug: 'insurance-policy-return-calculator',
  group: 'invest',
  rank: 7,
  name: 'Insurance policy return',
  h1: 'Life insurance policy return calculator',
  lede: 'What an endowment, money-back or income plan really returns a year, against a term plan with the rest invested.',
  fields: [
    rupees('premium', 'Premium a year', D.premium, 1000, 100000000, 5000, [50000, 100000, 200000, 500000]),
    years('payYears', 'Years you pay it', D.payYears, 1, 40, [5, 7, 10, 12, 20]),
    years('term', 'Year the policy ends and pays', D.term, 1, 60, [10, 15, 20, 25, 30]),
    rupees('maturity', 'Lump sum it pays at the end', D.maturity, 0, 10000000000, 50000, [1500000, 2000000, 2400000, 3000000]),
    percent('elsewhere', 'Return you could earn instead, after tax', D.elsewherePct, 0, 30, 0.5, [5, 6, 7, 8, 10, 12]),
    rupees('termPremium', 'Term plan for the same cover, a year', D.termPremium, 0, 10000000, 500, undefined,
      { more: true, hint: 'From a quote for the same cover and the same years. ₹2,500 is an example until you type yours.' }),
    rupees('income', 'Income the policy pays each year', 0, 0, 100000000, 5000, undefined, { more: true, hint: 'For a plan that pays a yearly income. Leave it at 0 for a plan that pays only at the end.' }),
    years('incomeFrom', 'The income starts at the end of year', D.incomeFrom, 1, 60, undefined, { more: true }),
  ],
  compute(v) {
    const x = input(v), n = x.term;
    const caseLine = said(x);
    if (x.term < x.payYears) return noAnswer(caseLine, `A policy cannot end before its last premium. This one ends after ${yrs(x.term)} but is paid for ${yrs(x.payYears)}: change one of the two.`);
    if (x.termPremium >= x.premium) return noAnswer(caseLine, 'The term plan costs as much as the policy\'s own premium, so nothing is left to invest. Check the two figures.');
    const r = policyReturn(x), o = r.other;
    if (r.received <= 0) return noAnswer(caseLine, 'The policy pays nothing back at these figures. Enter the lump sum it pays at the end, or the income it pays each year.');
    if (r.yieldPct === undefined) return noAnswer(caseLine, 'What the policy pays back is too little against its premiums to give a yearly return.');
    const y = pct(r.yieldPct), ahead = o.ahead >= 0, withIncome = r.incomeTotal > 0, lump = Math.round(x.maturity);
    const pays: Line[] = [];
    const sum = paperSum();
    if (lump > 0) sum.start(`Lump sum at the end of year ${n}`, lump);
    if (withIncome) (lump > 0 ? sum.plus : sum.start)(`Income, ${rs(x.income)} a year for ${yrs(r.incomeYears)}`, r.incomeTotal, `paid at the end of years ${x.incomeFrom} to ${n}`);
    sum.total('All that the policy pays').less(`Premiums, ${rs(x.premium)} a year for ${yrs(x.payYears)}`, r.paid).total(r.gain >= 0 ? 'More than was paid in' : 'Less than was paid in, shown below nothing');
    pays.push(...sum.lines);
    const proof = paperSum().start(`Premiums, each grown at ${y} a year to the end of year ${n}`, r.grown.premiums, 'the rate is worked to more places than are shown');
    if (withIncome) proof.less('The income paid on the way, grown the same', r.grown.income);
    proof.settle(lump, 'Rounding, to the rupee', 'Rounding, to the rupee').total(lump > 0 ? 'The lump sum the policy pays' : 'Nothing is left over at the end');
    const ends: Line[] = ahead
      ? [{ label: `The investment at the end of year ${n}`, note: `at ${pct(x.elsewherePct)} a year, with the term plan${withIncome ? ' and the same income' : ''} paid`, value: rs(o.ends) }, { op: '−', label: 'The policy\'s lump sum', value: rs(lump) }, { op: '=', label: 'The investment ends ahead by', value: rs(o.ahead) }]
      : [{ label: 'The policy\'s lump sum', value: rs(lump) }, { op: '−', label: `The investment at the end of year ${n}`, note: `at ${pct(x.elsewherePct)} a year, with the term plan${withIncome ? ' and the same income' : ''} paid`, value: rs(o.ends) }, { op: '=', label: 'The policy ends ahead by', value: rs(-o.ahead) }];
    const match = o.matchPct === undefined ? undefined : pct(o.matchPct);
    return {
      caseLine,
      headline: { label: 'The policy\'s return a year', brief: 'Policy returns', value: y },
      figures: [
        { label: 'You pay in all', value: short(r.paid) },
        { label: 'It pays back in all', value: short(r.received) },
        { label: 'Investing instead ends at', value: short(o.ends) },
        { label: ahead ? 'Investing ends ahead by' : 'The policy ends ahead by', value: short(Math.abs(o.ahead)), tone: ahead ? 'good' : undefined },
      ],
      split: r.gain > 0 ? [{ label: 'Premiums paid', value: r.paid, shown: short(r.paid) }, { label: 'Paid back over them', value: r.gain, shown: short(r.gain) }] : undefined,
      insight: o.shortIn !== undefined ? `An investment at ${pct(x.elsewherePct)} cannot pay the same income as the policy: it runs out in year ${o.shortIn}.${match ? ` It would need ${match} a year after tax to match the policy.` : ''}`
        : ahead ? `With the same cover bought as a term plan and the rest invested at ${pct(x.elsewherePct)} after tax, the money ends ${short(o.ahead)} ahead of the policy.${match ? ` The policy comes out level only if the investment earns ${match} or less.` : ''}`
        : `The policy ends ${short(-o.ahead)} ahead of a term plan with the rest invested at ${pct(x.elsewherePct)} after tax.${match ? ` The investment would need ${match} a year to match it.` : ''}`,
      working: [
        { title: 'What the policy takes and what it pays', lines: pays },
        // At a return in the thousands of percent the grown sums run past what a paper sum can hold; the proof is left out there.
        ...(r.grown.premiums < 1e13 ? [{ title: 'The yearly return that makes the two equal', lines: proof.lines }] : []),
        { title: 'A term plan and an investment instead', lines: paperSum().start('The policy\'s premium, a year', x.premium).less('A term plan for the same cover, a year', x.termPremium)
          .total(`Invested each year, for ${yrs(x.payYears)}`, x.term > x.payYears ? 'after that the term plan is paid from the investment' : undefined).lines },
        { title: 'Where each route ends', lines: ends },
      ],
      years: {
        head: ['Year', 'Put in, less paid out (₹)', 'Growth (₹)', 'Balance (₹)'],
        partLabels: ['Balance of the investment'],
        ledger: { balance: 2, plus: [0, 1], open: '0' },
        rows: o.rows.map((row) => ({ label: String(row.year), cells: [bare(row.paidIn - row.takenOut), bare(row.growth), bare(row.balance)], parts: [Math.max(0, row.balance)] })),
        mark: o.shortIn !== undefined ? { row: o.shortIn - 1, note: `The investment runs out in year ${o.shortIn}`, tone: 'bad' } : undefined,
      },
    };
  },
  title: () => 'Life insurance policy return calculator: the real yearly return (IRR) of an endowment or income plan',
  description: (r) => `A policy taking ${r.caseLine.replace(', ', ' and paying ')} returns ${r.headline.value} a year. The same premiums as a term plan with the rest invested end at ${r.figures[2]!.value}. Any policy, year by year.`,
  capsule: (r, v) => {
    const x = input(v), o = policyReturn(x).other;
    return `A policy that takes ${said(x).replace(', ', ' and pays ')} returns ${r.headline.value} a year on its premiums. The same premiums, with ${rs(x.termPremium)} a year buying a term plan for the same cover and the rest invested at ${pct(x.elsewherePct)} after tax, would end at ${short(o.ends)}: ${short(Math.abs(o.ahead))} ${o.ahead >= 0 ? 'more' : 'less'} than the policy's lump sum.`;
  },
  quick(v) {
    const x = input(v), lump = Math.round(x.maturity);
    return {
      caption: 'A term plan and an investment, at other returns',
      head: ['Return after tax', 'The investment ends at (₹)', 'Against the policy\'s lump sum (₹)'],
      rows: [4, 5, 6, 7, 8, 10, 12].map((e) => { const ends = otherRouteEnds(x, e); return { cells: [pct(e), bare(ends), gap(ends - lump)], set: { elsewhere: e } }; }),
      note: 'Tap a return to set it. A plus sign means the investment ends ahead of the policy, a minus sign behind it. The policy and the term plan stay as you set them.',
    };
  },
  sections: [
    { h: 'One premium, two jobs', body: [
      'A policy that pays money back does two things with each premium. A small part pays for life cover: the sum the family gets if the holder dies. The rest is saved by the insurer and handed back years later, as a lump sum, a yearly income or both. Because the two are sold as one, the return on the saved part is not printed anywhere on the policy.',
      'This page works it out. It finds the one yearly rate at which every premium, grown from the day it is paid, comes to exactly what the policy pays. That rate is the policy\'s internal rate of return, and it can be set beside a deposit or a fund like any other yearly return.',
    ] },
    { h: 'Why the total looks better than the return', body: [
      `A policy that takes ${short(EG.paid)} and pays ${short(EG.received)} has paid back ${times(EG.received / EG.paid)} the money, which sounds generous. But the first premium waited ${yrs(D.term)} for that payment and the last one ${yrs(D.term - D.payYears + 1)}. Spread over those years, ${times(EG.received / EG.paid)} the money is ${pct(EG.yieldPct!)} a year.`,
      'Long waits make large totals out of modest returns. The yearly rate is the figure that can be compared; the total is not.',
    ] },
    { h: 'The comparison that is fair to both', body: [
      `The other way to do the policy's two jobs is to buy them apart: a term plan for the cover, which costs little because it pays only on death, and an investment for the saving. This page gives that route the same cover to the same last year, the same money out of the holder's pocket in the same years, and the same income drawn in the same years. Once the premiums stop, the term plan is paid from the investment. Only the sum at the end can then differ.`,
      `In the opening case ${rs(D.termPremium)} of each ${short(D.premium)} buys the term plan and ${rs(EG.other.investYearly)} is invested. At ${pct(D.elsewherePct)} after tax that ends at ${short(EG.other.ends)} against the policy's ${short(D.maturity)}. The two routes end level when the investment earns ${pct(EG.other.matchPct!)}: a little above the policy's own ${pct(EG.yieldPct!)}, because the policy also gave cover that the other route had to pay for.`,
    ] },
    { h: 'What the page cannot see', body: [
      'A guaranteed plan pays its stated sum whatever happens; an investment\'s return is an assumption, and yours to set. Where a policy\'s payment depends on bonuses or on a market, use the figure in its own benefit illustration and treat the answer as that illustration\'s return, not a promise.',
      'Tax is left out on both sides. What a policy pays may be free of tax or taxed, depending on when it was issued, how its premium stands against its cover and how large the yearly premium is. So the return to compare with is asked after tax. A policy already running is a different question: giving it up early has a cost of its own, which this page does not work out.',
    ] },
  ],
  conventions: [
    'A premium is paid at the start of each policy year. An income is paid at the end of each year, from the year you give to the policy\'s last year. The lump sum is paid at the end of the last year.',
    'The policy\'s return is the yearly rate at which the premiums, each grown from its own date, come to exactly what the policy pays (the internal rate of return), found to more places than are shown.',
    'The other route pays for the term plan every year to the policy\'s last year: out of the premium while premiums are paid, and out of the investment afterwards. It draws the same income in the same years.',
    'The investment grows once a year at the return you give, taken as after tax. No tax is taken off what the policy pays.',
    'The term plan\'s premium is your own quote for the same cover; ₹2,500 a year is an example, not a rate from any insurer. No charge, bonus or surrender value is assumed.',
  ],
  sources: [
    { label: 'Income-tax Act, 2025, Schedule II, serial 2: when a sum paid under a life insurance policy is not taxed (not worked on this page)', href: 'https://sansad.in/getFile/BillsTexts/LSBillTexts/PassedBothHouses/Income828202553007PM.pdf?source=legislation', date: '2026-12-23' },
  ],
  related: ['real-return-calculator', 'sip-calculator', 'fd-calculator', 'ppf-calculator', 'cagr-calculator', 'purchasing-power-calculator'],
  card: (r) => `${r.caseLine}: returns ${r.headline.value} a year`,
};
export default spec;
