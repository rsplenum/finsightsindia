import { ends } from '../data/next-steps';
import { inflation, sipFactor, withdraw } from '../../engine/everyday';
import { ratePct as PPF_RATE } from '../../engine/data/small-savings/ppf.json';
import { an, pct, rs, short, span, yrs } from '../kit/format';
import type { Case, Words } from './types';
import { bars, curve, timeline } from './visuals';

const SIP_WHERE: [string, string][] = [['M', 'monthly SIP'], ['i', 'yearly return ÷ 12'], ['n', 'number of months']];
const SIP = 'Value = M × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)';
/** The balance at the end of each year, as the page's own table has it. */
const path = (x: Case): [number, number][] => [[0, 0], ...x.r.years!.rows.map((r, i): [number, number] => [i + 1, r.parts.reduce((a, b) => a + b, 0)])];
const at = (x: Case, y: number) => path(x)[y]![1];

export const INVEST: Record<string, Words> = {
  'irr-calculator': {
    formula: ['0 = Σ Cash flow ÷ (1 + IRR)<sup>t</sup>', 'XIRR: t = Days from the first payment ÷ 365'], where: [['Cash flow', 'money paid (−) or received (+)'], ['t', 'years from the first payment'], ['IRR', 'the one yearly rate that makes the sum zero']],
    proof: (c) => `${short(c.v.yearly!)} per year for ${c.v.payYears} years, grown at ${c.main} per year, is ${short(c.v.final!)} after ${c.v.years} years`,
    rule: (c) => { const row = (name: string, set: Record<string, number>) => { const x = c.at(set); return { name, value: parseFloat(x.main), shown: `${x.main} per year`, lit: set.years === c.v.years }; }; return bars('Same money back, different wait', [10, 15, 20, 30].map((years) => row(`Received after ${years} years`, { years })), `${c.fig('Total invested')} paid and ${c.fig('Total received')} received each time, a cash multiple of ${c.fig('Cash multiple')}. The wait alone changes the yearly return.`); },
    faqs: (c) => [
      { q: 'What is the difference between IRR and XIRR?', a: `IRR assumes payments fall at equal gaps, here once a year. XIRR uses the actual date of each payment, so it suits a SIP with missed or extra instalments. With exact yearly dates, the two give nearly the same answer. Use XIRR whenever you have a statement with dates.` },
      { q: 'What is a good IRR on an endowment policy?', a: `Compare it with a safe alternative. The example policy returns ${c.main} per year, while PPF pays ${pct(PPF_RATE)}, tax-free. A policy also gives life cover, so set its return against a term plan plus an investment on the <a href="/insurance-policy-return-calculator/">insurance policy return calculator</a>.` },
      { q: 'Why is my mutual fund XIRR different from its CAGR?', a: `Because CAGR covers one investment from start to end, while your instalments went in on different days. Money added last month has had little time to grow. XIRR weighs each amount by its own time. It is the correct figure for a SIP, and CAGR is correct for a lump sum.` },
      { q: 'Can IRR be negative?', a: `Yes, when you get back less than you paid. If this policy paid only ${short(800000)} at the end, the return would be ${c.at({ final: 800000 }).main} per year. If you receive nothing at all, there is no IRR, because no rate can turn a payment into zero.` },
      { q: 'Is a cash multiple of 2 a good return?', a: `It depends on the time taken. Doubling your money in 6 years is about ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 6 }).main} per year, but in 15 years it is only ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 15 }).main}. The multiple shows how much came back, and IRR shows how fast.` },
    ],
  },
  'sip-calculator': {
    formula: [SIP], where: SIP_WHERE,
    proof: (c) => `${rs(c.v.monthly!)} × ${sipFactor(c.v.rate!, c.v.years! * 12).toFixed(4)} = ${rs(ends(c.r))}, over ${c.v.years! * 12} months at ${+(c.v.rate! / 12).toFixed(4)}% per month`,
    rule: (c) => { const y = c.v.years!, third = Math.round(y / 3), a = at(c, third), b = at(c, 2 * third), e = at(c, y); return bars('Growth is concentrated in the last years', [{ name: `Years 1 to ${third}`, value: a, shown: short(a) }, { name: `Years ${third + 1} to ${2 * third}`, value: b - a, shown: short(b - a) }, { name: `Years ${2 * third + 1} to ${y}`, value: e - b, shown: short(e - b), lit: true }], `The last ${y - 2 * third} years add ${Math.round(((e - b) / e) * 100)}% of the final ${short(e)}, with the same ${rs(c.v.monthly!)} SIP.`); },
    faqs: (c) => [
      { q: 'How much will a ₹5,000 SIP grow to in 10 years?', a: `At ${pct(c.v.rate!)} per year, a ₹5,000 monthly SIP grows to ${c.at({ monthly: 5000, years: 10 }).main} in 10 years, on ₹6 lakh invested. At 10% it grows to ${c.at({ monthly: 5000, years: 10, rate: 10 }).main}. Returns are not guaranteed and vary from year to year.` },
      { q: 'How much SIP is needed for ₹1 crore in 20 years?', a: `You need ${c.of('sip-goal-calculator', { target: 10000000, years: 20, rate: c.v.rate! }).main} per month at ${pct(c.v.rate!)} per year, or ${c.of('sip-goal-calculator', { target: 10000000, years: 20, rate: 10 }).main} at 10%. To reach it in 10 years you need ${c.of('sip-goal-calculator', { target: 10000000, years: 10, rate: c.v.rate! }).main}. Use the <a href="/sip-goal-calculator/">SIP goal calculator</a> for any other target.` },
      { q: 'Is a 12% SIP return realistic?', a: `It is a common assumption for equity funds, not a guarantee. If the return is 10% instead, the final value here falls from ${c.main} to ${c.at({ rate: 10 }).main} over ${yrs(c.v.years!)}. Plan with a lower figure and treat anything above it as extra.` },
      { q: 'What happens if I miss a SIP instalment?', a: 'Your existing investment is not affected and the SIP usually continues from the next month. Your bank may charge a fee for the failed debit. The fund house may cancel the SIP after several missed instalments in a row, so pause it instead if you expect a shortage.' },
      { q: 'How much of the final SIP value is growth?', a: `On ${rs(c.v.monthly!)} per month for ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, growth is ${c.fig('Growth')} out of ${c.main}. After only 5 years it is ${c.at({ years: 5 }).fig('Growth')} out of ${c.at({ years: 5 }).main}. The share of growth rises sharply with time because of compounding.` },
    ],
  },
  'step-up-sip-calculator': {
    formula: ['SIP in year k = M × (1 + s)<sup>k − 1</sup>', 'Final value = future value of every year\'s instalments, added up'], where: [['M', 'monthly SIP in year 1'], ['s', 'yearly step-up'], ['k', 'year number']],
    proof: (c) => `Year ${c.v.years}: ${rs(c.v.monthly!)} × ${(1 + c.v.step! / 100).toFixed(2)}^${c.v.years! - 1} = ${rs(inflation(c.v.monthly!, c.v.step!, c.v.years! - 1).later)} per month. Final value: ${rs(ends(c.r))}`,
    rule: (c) => { const flat = c.at({ step: 0 }); return curve('Step-up SIP vs regular SIP', [{ label: `${pct(c.v.step!)} step-up`, points: path(c), lit: true }, { label: 'No step-up', points: path(flat) }], ['Today', `Year ${c.v.years}`], c.main, `${c.main} against ${flat.main}, both starting at ${rs(c.v.monthly!)} per month.`); },
    faqs: (c) => [
      { q: 'How much does a 10% step-up add to a SIP?', a: `On ${an(rs(c.v.monthly!))} SIP for ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, a 10% yearly step-up raises the final value from ${c.at({ step: 0 }).main} to ${c.at({ step: 10 }).main}. Your total investment also rises, from ${c.at({ step: 0 }).fig('Total invested')} to ${c.at({ step: 10 }).fig('Total invested')}.` },
      { q: 'Should I choose a 5% or 10% step-up?', a: `Match it to your expected salary growth. A 5% step-up on ${rs(c.v.monthly!)} grows to ${c.at({ step: 5 }).main} in ${yrs(c.v.years!)}, and 10% grows to ${c.at({ step: 10 }).main}. A lower step-up you can sustain every year is better than a higher one you have to stop.` },
      { q: 'Is a step-up SIP better than a larger regular SIP?', a: `If you can afford the larger SIP today, it earns more per rupee because the money is invested earlier. A step-up suits you if your income is still growing. Here you invest ${c.fig('Total invested')} in total, with most of it in the later years.` },
      { q: 'What starting SIP can reach ₹1 crore with a step-up?', a: `About ${c.of('sip-goal-calculator', { target: 10000000, years: 15, rate: 12, step: 10 }).main} per month, for ₹1 crore in 15 years at 12% with a 10% yearly step-up. Without a step-up you need ${c.of('sip-goal-calculator', { target: 10000000, years: 15, rate: 12 }).main} per month from the start. A step-up suits you if your salary rises every year.` },
      { q: 'Can I skip the step-up in a year?', a: 'Yes. A step-up instruction can usually be changed or cancelled with the fund house, and you can also increase your investment by starting a second SIP. This calculator applies the same step-up after every 12 instalments, so a skipped year gives a slightly lower final value.' },
    ],
  },
  'lumpsum-calculator': {
    formula: ['Value = P × (1 + r)<sup>t</sup>'], where: [['P', 'amount invested'], ['r', 'yearly return'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${rs(ends(c.r))}`,
    rule: (c) => { const x = [5, 10, 15, 20].map((y) => ({ y, m: c.at({ years: y }) })); return bars('Each 5 years adds more than the last', x.map(({ y, m }) => ({ name: yrs(y), value: ends(m.r), shown: m.main, lit: y === c.v.years })), `${short(c.v.amount!)} at ${pct(c.v.rate!)} per year, with no further investment or withdrawal.`, { value: c.v.amount!, shown: `Amount invested, ${short(c.v.amount!)}` }); },
    faqs: (c) => [
      { q: 'How much will ₹1 lakh grow to in 10 years?', a: `₹1 lakh grows to ${c.at({ amount: 100000, years: 10 }).main} in 10 years at ${pct(c.v.rate!)} per year, and to ${c.at({ amount: 100000, years: 10, rate: 8 }).main} at 8%. The gap between the two widens the longer you stay invested. Market returns are not guaranteed.` },
      { q: 'How long does a lump sum take to double?', a: `About ${c.of('doubling-time-calculator', { rate: c.v.rate! }).main} years at ${pct(c.v.rate!)} per year, and ${c.of('doubling-time-calculator', { rate: 8 }).main} years at 8%. For a quick estimate, divide 72 by the rate of return. The time to double does not depend on the amount invested.` },
      { q: 'Is a lump sum better than a SIP?', a: `At a steady return, yes, because the full amount is invested from day one. ₹12 lakh invested at once for 10 years at 12% ends ${c.of('sip-vs-lumpsum-calculator').main} ahead of the same amount through a SIP. A SIP can do better if the market falls soon after you start.` },
      { q: 'How does inflation affect a lump sum?', a: `It reduces what the final amount can buy. ${short(c.v.amount!)} at ${pct(c.v.rate!)} grows to ${c.main} in ${yrs(c.v.years!)}, but at 6% inflation that is worth ${c.of('purchasing-power-calculator', { amount: ends(c.r), years: c.v.years!, rate: 6 }).main} in today's money. Compare returns with inflation, not with zero.` },
      { q: 'Is tax deducted from the final value?', a: `No. ${c.main} is before tax and fund costs. Gains on equity funds held for more than a year are taxed at 12.5% above ₹1.25 lakh per year; most other funds are taxed differently. Use the <a href="/capital-gains-tax-calculator/">capital gains tax calculator</a> to estimate the tax.` },
    ],
  },
  'sip-goal-calculator': {
    formula: ['M = Target ÷ (((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i))'], where: SIP_WHERE,
    proof: (c) => `${rs(c.v.target!)} ÷ ${sipFactor(c.v.rate!, c.v.years! * 12).toFixed(4)} = ${c.main} per month, rounded up`,
    rule: (c) => bars(`SIP needed for ${short(c.v.target!)}`, [10, 15, 20, 25].map((y) => { const x = c.at({ years: y }).main; return { name: yrs(y), value: Number(x.replace(/\D/g, '')), shown: `${x} per month`, lit: y === c.v.years }; }), `At ${pct(c.v.rate!)} per year. Every 5 extra years cut the SIP needed by about half.`),
    faqs: (c) => [
      { q: 'How much SIP is needed for ₹50 lakh in 10 years?', a: `You need ${c.at({ target: 5000000, years: 10 }).main} per month at ${pct(c.v.rate!)} per year, or ${c.at({ target: 5000000, years: 10, rate: 10 }).main} at 10%. At ${pct(c.v.rate!)} you invest ${c.at({ target: 5000000, years: 10 }).fig('Total invested')} in total, and the remaining amount comes from returns, which are not guaranteed.` },
      { q: 'How much does a step-up reduce the starting SIP?', a: `Considerably. For ${short(c.v.target!)} in ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, a regular SIP needs ${c.main} per month. With a 10% yearly step-up you can start at ${c.at({ step: 10 }).main} per month and increase it as your income grows.` },
      { q: 'Should I adjust my goal for inflation?', a: `Yes. Use the expected future cost, not today's price. A goal that costs ₹20 lakh today will cost ${c.of('inflation-calculator', { amount: 2000000, rate: 6, years: 10 }).main} in 10 years at 6% inflation. Find yours with the <a href="/inflation-calculator/">inflation calculator</a> and enter it as the target amount.` },
      { q: 'Do my existing investments reduce the SIP needed?', a: `Yes, because they also grow. If you already have ₹10 lakh invested at the same return, the SIP for ${short(c.v.target!)} in ${yrs(c.v.years!)} falls from ${c.main} to ${c.at({ start: 1000000 }).main} per month. Enter the amount under More options.` },
      { q: 'What if my SIP earns less than expected?', a: `You will fall short unless you increase the SIP. ${short(c.v.target!)} needs ${c.main} per month at ${pct(c.v.rate!)}, but ${c.at({ rate: 9 }).main} per month at 9%. Review the goal once a year and raise the SIP early, when a small increase makes the most difference.` },
    ],
  },
  'sip-delay-calculator': {
    formula: ['Cost of delay = SIP value over n months − SIP value over (n − d) months'], where: [['n', 'months from today to the goal'], ['d', 'months of delay']],
    proof: (c) => `${c.fig('If you start today')} − ${c.fig('If you start 1 year')} = ${c.main}`,
    rule: (c) => bars('Cost of delay at your goal date', [1, 2, 3, 5].map((d) => { const x = c.at({ delay: d }); return { name: `${yrs(d)} late`, value: x.r.split!.reduce((a, p) => a + p.value, 0), shown: x.main, lit: d === c.v.delay }; }), `${rs(c.v.monthly!)} per month at ${pct(c.v.rate!)}, all ending on the same date.`),
    faqs: (c) => [
      { q: 'What does a 5-year delay in starting a SIP cost?', a: `${c.at({ delay: 5 }).main} on ${an(rs(c.v.monthly!))} SIP at ${pct(c.v.rate!)}, with the goal ${yrs(c.v.years!)} away. Only ${c.at({ delay: 5 }).fig('Instalments missed')} of that is missed instalments. The rest is the growth those early instalments would have earned.` },
      { q: 'How much more must I invest if I start late?', a: `After a 5-year delay you need ${c.at({ delay: 5 }).fig('SIP to catch up')} per month to match ${an(rs(c.v.monthly!))} SIP started today. After a 1-year delay you need ${c.at({ delay: 1 }).fig('SIP to catch up')}. The catch-up amount rises quickly because less time is left for compounding.` },
      { q: 'Is it better to start small now or invest more later?', a: `Start now, even with a small amount. At 12%, ₹5,000 per month for 20 years grows to ${c.of('sip-calculator', { monthly: 5000, years: 20 }).main} on ₹12 lakh invested. ₹10,000 per month for the last 10 of those years also invests ₹12 lakh, but grows to only ${c.of('sip-calculator', { monthly: 10000, years: 10 }).main}.` },
      { q: 'Should I wait for a market fall to start a SIP?', a: `Usually not. A market fall is hard to predict, while the cost of delay is clear: ${c.at({ delay: 1 }).main} for one year here, at a steady ${pct(c.v.rate!)}. A SIP invests every month, including in falling markets, so the starting date matters less.` },
    ],
  },
  'sip-vs-lumpsum-calculator': {
    formula: ['Lump sum = total × (1 + r)<sup>t</sup>', 'SIP = (total ÷ n) × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)'], where: [['r', 'yearly return'], ['i', 'yearly return ÷ 12'], ['t, n', 'years and months invested']],
    proof: (c) => `${c.fig('Lump sum value')} − ${c.fig('Monthly SIP value')} = ${c.main}`,
    rule: (c) => { return bars('Average time each rupee stays invested', [{ name: 'Lump sum', value: c.v.years!, shown: yrs(c.v.years!), lit: true }, { name: 'SIP', value: (c.v.years! * 12 + 1) / 24, shown: `about ${yrs(Math.round((c.v.years! * 12 + 1) / 24))}` }], 'At a steady return, the lump sum leads only because its money is invested for longer.'); },
    faqs: (c) => [
      { q: 'Should I invest ₹10 lakh as a lump sum or SIP?', a: `At a steady ${pct(c.v.rate!)} for ${yrs(c.v.years!)}, a ₹10 lakh lump sum grows to ${c.at({ total: 1000000 }).fig('Lump sum value')} and a SIP of the same total to ${c.at({ total: 1000000 }).fig('Monthly SIP value')}. If you are worried about a fall soon after investing, spread the amount over 6 to 12 months.` },
      { q: 'When does a SIP beat a lump sum?', a: 'A SIP does better when the market falls or stays flat first and rises later. Its instalments buy more units at lower prices, while the lump sum buys all its units at the initial price. This calculator assumes a steady return, so it always shows the lump sum ahead.' },
      { q: 'Can I spread a lump sum over 12 months?', a: 'Yes, through a systematic transfer plan (STP). You place the money in a low-risk fund and move a fixed amount to an equity fund every month. It lowers the risk of investing just before a fall, but the money waiting in the first fund usually earns less.' },
      { q: 'Does the lump sum\'s advantage grow with time?', a: `Yes. On ${short(c.v.total!)} at ${pct(c.v.rate!)}, the lump sum leads by ${c.at({ years: 5 }).main} over 5 years, ${c.at({ years: 10 }).main} over 10 years and ${c.at({ years: 20 }).main} over 20 years. A longer SIP also keeps more of your money waiting to be invested.` },
    ],
  },
  'swp-calculator': {
    formula: ['Closing balance = (Opening balance − Withdrawal) × (1 + i)'], where: [['opening balance', 'the corpus at the start of the month'], ['withdrawal', 'made on the first day of the month; increases once a year'], ['i', 'yearly return ÷ 12']],
    proof: (c) => `Month 1: (${rs(c.v.corpus!)} − ${rs(c.v.monthly!)}) × ${(1 + c.v.rate! / 1200).toFixed(6)} = ${rs((c.v.corpus! - c.v.monthly!) * (1 + c.v.rate! / 1200))}`,
    rule: (c) => bars('How long the corpus lasts by withdrawal rate', [4, 5, 6, 8].map((d) => { const m = Math.round((c.v.corpus! * d) / 1200), last = withdraw(c.v.corpus!, m, c.v.rate!, 50, c.v.rise!).lastsMonths; return { name: `${d}% (${rs(m)} per month)`, value: (last ?? 600) / 12, shown: last ? span(last) : 'Over 50 years', lit: m === c.v.monthly }; }), `${short(c.v.corpus!)} at ${pct(c.v.rate!)}, with withdrawals rising ${pct(c.v.rise!)} per year.`),
    faqs: (c) => [
      { q: 'How much monthly income can ₹1 crore give?', a: `At ${pct(c.v.rate!)} per year with withdrawals rising ${pct(c.v.rise!)} per year, ${rs(c.v.monthly!)} per month lasts ${c.at({ years: 50 }).main} and ₹40,000 per month lasts ${c.at({ monthly: 40000, years: 50 }).main}. Without the yearly increase it lasts longer, but inflation reduces what the income can buy.` },
      { q: 'What is a safe withdrawal rate for an SWP?', a: `There is no guaranteed safe rate. A 4% withdrawal rate is a common starting point: ${rs((c.v.corpus! * 4) / 1200)} per month on ${short(c.v.corpus!)}, rising with inflation. At 6% you get ${rs((c.v.corpus! * 6) / 1200)} per month, but the corpus runs out sooner. Poor returns in the early years shorten both.` },
      { q: 'Is an SWP better than FD interest for monthly income?', a: `An SWP is more tax-efficient, since only the gain in each withdrawal is taxed, and the income can rise every year. FD interest is fully taxable at your slab rate, but it is fixed and the deposit does not fall in value. An SWP carries market risk.` },
      { q: 'What if the market falls early in retirement?', a: 'The corpus runs out sooner, because you sell more units at low prices and they cannot recover later. This is called sequence of returns risk. Many retirees keep two to three years of expenses in deposits or debt funds and withdraw from there in a weak market.' },
    ],
  },
  'retirement-calculator': {
    formula: ['Expenses at retirement = Expenses today × (1 + p)<sup>y</sup>', 'Corpus = present value of all expenses in retirement', 'SIP = Corpus ÷ (((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i))'], where: [['p, y', 'inflation, and years to retirement'], ['i', 'return before retirement ÷ 12'], ['n', 'months to retirement']],
    proof: (c) => `${rs(c.v.spend!)} per month grows to ${c.fig('Monthly expenses then')}. Corpus needed: ${c.fig('Corpus needed')}. SIP: ${c.main} per month`,
    rule: (c) => { const total = c.v.yearsTo! + c.v.yearsIn!; return timeline('Build the corpus, then draw from it', total, [{ at: 0, when: 'Today', says: `Start ${c.main} per month` }, { at: c.v.yearsTo!, when: `Year ${c.v.yearsTo}`, says: `${c.fig('Corpus needed')} corpus. SIP ends, withdrawals start`, lit: true }, { at: total, when: `Year ${total}`, says: 'Last withdrawal' }], `Withdrawals start at ${c.fig('Monthly expenses then')} per month and rise ${pct(c.v.inflation!)} per year.`); },
    faqs: (c) => [
      { q: 'How much money do I need to retire in India?', a: `For expenses of ${rs(c.v.spend!)} per month in today's money, retiring in ${yrs(c.v.yearsTo!)} with ${yrs(c.v.yearsIn!)} in retirement, you need ${c.fig('Corpus needed')} at ${pct(c.v.inflation!)} inflation. If you retire in 10 years, you need ${c.at({ yearsTo: 10 }).fig('Corpus needed')}.` },
      { q: 'Is ₹1 crore enough to retire?', a: `Only for modest expenses in the near term. Withdrawing ₹50,000 per month, rising 6% per year, ₹1 crore lasts ${c.of('swp-calculator', { years: 50 }).main} at an 8% return. If retirement is 25 years away, the same ${rs(c.v.spend!)} lifestyle will cost ${c.fig('Monthly expenses then')} per month.` },
      { q: 'How much should I save for retirement at age 35?', a: `To retire at 60 with ${rs(c.v.spend!)} per month in today's money, you need a SIP of ${c.at({ yearsTo: 25 }).main} at ${pct(c.v.before!)}. Starting at 45 it rises to ${c.at({ yearsTo: 15 }).main}, while starting at 30 it is only ${c.at({ yearsTo: 30 }).main}.` },
      { q: 'How is the corpus used after retirement?', a: `You withdraw your monthly expenses and keep the balance invested. This calculator assumes the corpus earns ${pct(c.v.after!)} per year while withdrawals rise with inflation, and that it is fully used by the last year. Test other cases with the <a href="/swp-calculator/">SWP calculator</a>.` },
      { q: 'Should I count EPF, PPF and NPS?', a: `Yes, enter their total as existing savings. ₹20 lakh saved today reduces the SIP needed here from ${c.main} to ${c.at({ saved: 2000000 }).main} per month. EPF and PPF usually earn less than the ${pct(c.v.before!)} assumed here, so lower the return if they form most of your savings.` },
    ],
  },
  'rent-vs-buy-calculator': {
    formula: ['Buyer\'s net worth = Home value − Loan outstanding + Invested savings', 'Renter\'s net worth = Invested down payment + Invested savings'], where: [['Home value', 'price of the home at the end of the stay'], ['Loan outstanding', 'balance of the home loan on that day'], ['savings', 'the monthly difference between rent and ownership cost, invested by whoever pays less']],
    proof: (c) => `${c.fig('Renter')} − ${c.fig('Buyer')} = ${c.main}, after ${yrs(c.v.stay!)}`,
    rule: (c) => bars('Net worth by years of stay', [5, 10, 20].flatMap((y) => { const x = c.at({ stay: y }); const n = (s: string) => parseFloat(s.replace(/[₹,]/g, '')) * (/crore/.test(s) ? 100 : 1); const b = x.fig('Buyer'), r = x.fig('Renter'); return [{ name: `Buyer, ${yrs(y)}`, value: n(b), shown: b, lit: true }, { name: `Renter, ${yrs(y)}`, value: n(r), shown: r }]; }), `${an(short(c.v.price!), 'A')} home against ${rs(c.v.rent!)} per month, the home's value growing ${pct(c.v.growth!)} and investments earning ${pct(c.v.invest!)} per year.`),
    faqs: (c) => [
      { q: 'Is it better to rent or buy a home in India?', a: `It depends mainly on three things: the rent compared with the price, how fast the home's value grows and how long you stay. For ${an(short(c.v.price!))} home at ${rs(c.v.rent!)} rent, renting is ahead by ${c.main} after ${yrs(c.v.stay!)}. Buying breaks even only if the home's value grows by ${c.fig('Break-even growth').replace(' per year', '')} per year.` },
      { q: 'At what rent does buying make more sense?', a: `Buying looks better as the rent for a similar home rises. With rent at ₹50,000 instead of ${rs(c.v.rent!)} on this ${short(c.v.price!)} home, ${c.at({ rent: 50000 }).r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${c.at({ rent: 50000 }).main} after ${yrs(c.v.stay!)}.` },
      { q: 'Does staying longer favour buying?', a: `Often, because the EMI stays fixed while rent rises, and the loan eventually ends. It is not always enough. Here ${c.at({ stay: 5 }).r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${c.at({ stay: 5 }).main} after 5 years, and ${c.at({ stay: 20 }).r.headline.label.split(' ')[0] === c.at({ stay: 5 }).r.headline.label.split(' ')[0] ? 'still' : `${c.at({ stay: 20 }).r.headline.label.split(' ')[0]!.toLowerCase()} is`} ahead by ${c.at({ stay: 20 }).main} after 20 years.` },
      { q: 'Is paying rent a waste of money?', a: `Not necessarily. In the early years most of an EMI is interest, which also does not build ownership. A renter can keep the down payment, ${short((c.v.price! * c.v.down!) / 100)} here, invested. Compare the net worth in both cases rather than the monthly payment alone.` },
    ],
  },
  'insurance-policy-return-calculator': {
    formula: ['0 = Σ Cash flow in year k ÷ (1 + r)<sup>k</sup>'], where: [['r', 'policy return (IRR)'], ['cash flow', 'premiums as minus; income and maturity amount as plus']],
    proof: (c) => `${c.v.payYears} premiums of ${rs(c.v.premium!)}, compounded at ${c.main} per year, equal ${rs(c.v.maturity!)} in year ${c.v.term}`,
    rule: (c) => timeline('Money is locked in for the full term', c.v.term!, [{ at: 0, when: 'Year 1', says: 'First premium' }, { at: c.v.payYears!, when: `Year ${c.v.payYears}`, says: `${c.fig('Total premiums')} paid in total` }, { at: c.v.term!, when: `Year ${c.v.term}`, says: `${c.fig('Total benefits')} received, ${c.main} IRR`, lit: true }], `The first premium stays invested for ${yrs(c.v.term!)}, so a large maturity amount can still mean a low yearly return.`),
    faqs: (c) => [
      { q: 'What return does an endowment policy give?', a: `Calculate it from the policy's own cash flows. A premium of ${rs(c.v.premium!)} per year for ${yrs(c.v.payYears!)} with ${short(c.v.maturity!)} at the end of year ${c.v.term} gives ${c.main} per year. With a maturity amount of ₹20 lakh it is ${c.at({ maturity: 2000000 }).main}, and with ₹30 lakh it is ${c.at({ maturity: 3000000 }).main}.` },
      { q: 'Is a term plan plus mutual fund better than an endowment plan?', a: `It gives more if the investment earns more than the policy's IRR. Here, a term plan with the balance invested at ${pct(c.v.elsewhere!)} grows to ${c.fig('Term plan + investment')} against a maturity amount of ${short(c.v.maturity!)}. At 5% it grows to ${c.at({ elsewhere: 5 }).fig('Term plan + investment')}. It works only if you invest regularly.` },
      { q: 'Is life insurance maturity amount tax-free?', a: 'It can be, subject to conditions. For policies issued from 1 April 2023, Schedule II of the Income-tax Act, 2025 requires the yearly premium to be within 10% of the sum assured, and total premiums on such policies to be within ₹5 lakh per year. For ULIPs the limit is ₹2.5 lakh.' },
      { q: 'Should I surrender a low-return policy?', a: 'Compare only future cash flows. Check what the surrender value and remaining premiums could earn elsewhere against the maturity amount. Premiums already paid should not affect the decision. A policy close to maturity is often worth keeping. Buy adequate term cover before you surrender any policy.' },
    ],
  },
  'real-return-calculator': {
    formula: ['Real return = (1 + r × (1 − t)) ÷ (1 + p) − 1'], where: [['r', 'yearly return'], ['t', 'tax rate'], ['p', 'inflation']],
    proof: (c) => `(1 + ${pct(c.v.rate!)} × (1 − ${pct(c.v.tax!)})) ÷ (1 + ${pct(c.v.inflation!)}) − 1: ${c.r.headline.label.toLowerCase()}, ${c.main}`,
    rule: (c) => { const net = (c.v.rate! * (100 - c.v.tax!)) / 100; return bars('Return after tax vs inflation', [{ name: 'Stated return', value: c.v.rate!, shown: pct(c.v.rate!) }, { name: 'After tax', value: net, shown: c.fig('After tax'), lit: true }], 'If the return after tax is below inflation, your purchasing power falls.', { value: c.v.inflation!, shown: `Inflation, ${pct(c.v.inflation!)}` }); },
    faqs: (c) => [
      { q: 'Does a 7% FD beat inflation?', a: `Not in the 30% slab at 6% inflation. The FD earns ${c.at({ rate: 7, tax: 30, inflation: 6 }).fig('After tax')} after tax, so your purchasing power falls by ${c.at({ rate: 7, tax: 30, inflation: 6 }).main} per year. If you pay no tax, the same FD gives a real return of ${c.at({ rate: 7, tax: 0, inflation: 6 }).main} per year.` },
      { q: 'What return do I need to beat inflation?', a: `At ${pct(c.v.inflation!)} inflation and ${an(pct(c.v.tax!))} tax rate, you need more than ${c.fig('Break-even return')} per year before tax. In the 20% slab you need ${c.at({ tax: 20 }).fig('Break-even return')}. If you pay no tax, any return above ${pct(c.v.inflation!)} is a real gain.` },
      { q: 'What is the real value of ₹1 lakh after 10 years?', a: `At ${pct(c.v.rate!)} interest and ${pct(c.v.tax!)} tax, ₹1 lakh grows to ${c.fig('₹1 lakh in 10')} in 10 years. After ${pct(c.v.inflation!)} inflation, that is worth ${c.fig('Value in today')} in today's money. The balance is higher, but it buys less than it does now.` },
      { q: 'Which inflation rate should I use?', a: 'Use a rate that matches your own expenses. The official consumer price index reflects an average basket, while school fees and medical costs often rise faster. Test the official figure and one that is 2 percentage points higher to see how much your real return changes.' },
    ],
  },
};
