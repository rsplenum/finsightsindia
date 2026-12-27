import { ends } from '../data/next-steps';
import { inflation, sipFactor, withdraw } from '../../engine/everyday';
import { pct, rs, short, span, yrs } from '../kit/format';
import type { Case, Words } from './types';
import { bars, curve, timeline } from './visuals';

const SIP_WHERE: [string, string][] = [['M', 'the amount invested each month'], ['i', 'the yearly return ÷ 12'], ['n', 'the number of months']];
const SIP = 'Value = M × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)';
/** The balance at the end of each year, as the page's own table has it. */
const path = (x: Case): [number, number][] => [[0, 0], ...x.r.years!.rows.map((r, i): [number, number] => [i + 1, r.parts.reduce((a, b) => a + b, 0)])];
const at = (x: Case, y: number) => path(x)[y]![1];

export const INVEST: Record<string, Words> = {
  'sip-calculator': {
    formula: [SIP], where: SIP_WHERE,
    proof: (c) => `${rs(c.v.monthly!)} × ${sipFactor(c.v.rate!, c.v.years! * 12).toFixed(4)} = ${rs(ends(c.r))}, over ${c.v.years! * 12} months at ${+(c.v.rate! / 12).toFixed(4)}% a month`,
    rule: (c) => { const y = c.v.years!, third = Math.round(y / 3), a = at(c, third), b = at(c, 2 * third), e = at(c, y); return bars('Where the final value comes from', [{ name: `Years 1 to ${third}`, value: a, shown: short(a) }, { name: `Years ${third + 1} to ${2 * third}`, value: b - a, shown: short(b - a) }, { name: `Years ${2 * third + 1} to ${y}`, value: e - b, shown: short(e - b), lit: true }], `The last ${y - 2 * third} years add ${Math.round(((e - b) / e) * 100)}% of the final ${short(e)}, on the same ${rs(c.v.monthly!)} a month.`); },
    faqs: (c) => [
      { q: 'How much will a ₹5,000 SIP become in 10 years?', a: `At ${pct(c.v.rate!)} a year, ₹5,000 a month becomes ${c.at({ monthly: 5000, years: 10 }).main} in 10 years, of which ₹6 lakh is money put in. At 10% it is ${c.at({ monthly: 5000, years: 10, rate: 10 }).main}. The return is an assumption: a fund does not pay the same every year.` },
      { q: 'What SIP makes ₹1 crore in 20 years?', a: `${c.of('sip-goal-calculator', { target: 10000000, years: 20, rate: c.v.rate! }).main} a month at ${pct(c.v.rate!)} a year, or ${c.of('sip-goal-calculator', { target: 10000000, years: 20, rate: 10 }).main} at 10%. In 10 years the same goal takes ${c.of('sip-goal-calculator', { target: 10000000, years: 10, rate: c.v.rate! }).main} a month. More years do more than a higher return. The <a href="/sip-goal-calculator/">SIP goal calculator</a> works any target.` },
      { q: 'Is 12% a safe return to assume for a SIP?', a: `No return on a market fund is safe to assume. 12% is only this page's opening figure. Two points less, over the same ${yrs(c.v.years!)}, brings the value from ${c.main} to ${c.at({ rate: 10 }).main}, so plan on the lower figure and treat anything above it as extra.` },
      { q: 'What happens if a SIP instalment is missed?', a: 'Nothing is taken away from what is already invested, and the fund house usually lets the SIP go on. The bank may charge for the failed debit, and the final value is lower by that instalment and its growth. Several misses in a row can end the SIP.' },
      { q: 'How much of a SIP\'s final value is growth?', a: `On ${rs(c.v.monthly!)} a month for ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, ${c.fig('Growth')} of ${c.main} is growth and ${c.fig('You put in')} is money put in. After 5 years only ${c.at({ years: 5 }).fig('Growth')} of ${c.at({ years: 5 }).main} is growth: time does the work.` },
    ],
  },
  'step-up-sip-calculator': {
    formula: ['Year k: M × (1 + s)<sup>k − 1</sup> a month', 'Value = each year\'s instalments, grown to the end, added up'], where: [['M', 'the first year\'s monthly amount'], ['s', 'the yearly rise'], ['k', 'the year, from 1']],
    proof: (c) => `Year ${c.v.years}: ${rs(c.v.monthly!)} × ${(1 + c.v.step! / 100).toFixed(2)}^${c.v.years! - 1} = ${rs(inflation(c.v.monthly!, c.v.step!, c.v.years! - 1).later)} a month. All ${c.v.years} years together: ${rs(ends(c.r))}`,
    rule: (c) => { const flat = c.at({ step: 0 }); return curve('A rise each year against none', [{ label: `Rising ${pct(c.v.step!)} a year`, points: path(c), lit: true }, { label: 'No rise', points: path(flat) }], ['Today', `Year ${c.v.years}`], c.main, `${c.main} against ${flat.main}, both starting at ${rs(c.v.monthly!)} a month.`); },
    faqs: (c) => [
      { q: 'How much does a 10% yearly step-up add to a SIP?', a: `On ${rs(c.v.monthly!)} a month for ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, a 10% yearly rise takes the final value from ${c.at({ step: 0 }).main} to ${c.at({ step: 10 }).main}. The money put in rises as well, from ${c.at({ step: 0 }).fig('You put in')} to ${c.at({ step: 10 }).fig('You put in')}.` },
      { q: 'Is a 5% or a 10% step-up better?', a: `The one that income can carry. At 5% a year ${rs(c.v.monthly!)} becomes ${c.at({ step: 5 }).main} in ${yrs(c.v.years!)}, and at 10% it becomes ${c.at({ step: 10 }).main}. But a 10% rise needs pay that grows about as fast; a step-up that has to be stopped loses its later years.` },
      { q: 'Is a step-up SIP better than starting with a larger SIP?', a: `A larger flat SIP from the first day earns more per rupee, since its money goes in sooner. A step-up suits an investor who cannot spare the larger amount yet. Here ${c.fig('You put in')} goes in with the rise, and most of it goes in during the later years.` },
      { q: 'What should the first instalment be to reach ₹1 crore?', a: `About ${c.of('sip-goal-calculator', { target: 10000000, years: 15, rate: 12, step: 10 }).main} a month to start with, for ₹1 crore in 15 years at 12% with a 10% rise every year. Without a rise it takes ${c.of('sip-goal-calculator', { target: 10000000, years: 15, rate: 12 }).main} a month from the first day to the last.` },
      { q: 'Does the rise have to happen every year?', a: 'No. Most fund houses let the investor set a yearly rise when the SIP starts, and a rise can also be made by adding a second SIP whenever pay goes up. This page assumes the same percentage after every 12 instalments; a year without a rise lowers the final value a little.' },
    ],
  },
  'lumpsum-calculator': {
    formula: ['Value = P × (1 + r)<sup>t</sup>'], where: [['P', 'the amount invested'], ['r', 'the return a year'], ['t', 'the years']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${rs(ends(c.r))}`,
    rule: (c) => { const x = [5, 10, 15, 20].map((y) => ({ y, m: c.at({ years: y }) })); return bars('Each five years adds more than the last five', x.map(({ y, m }) => ({ name: yrs(y), value: ends(m.r), shown: m.main, lit: y === c.v.years })), `${short(c.v.amount!)} at ${pct(c.v.rate!)} a year, with nothing added and nothing taken out.`, { value: c.v.amount!, shown: `The amount put in, ${short(c.v.amount!)}` }); },
    faqs: (c) => [
      { q: 'What will ₹1 lakh become in 10 years?', a: `${c.at({ amount: 100000, years: 10 }).main} at ${pct(c.v.rate!)} a year, and ${c.at({ amount: 100000, years: 10, rate: 8 }).main} at 8%. The gap comes from growth on growth: a few points of return matter more the longer the money stays. Neither rate is promised by any market fund.` },
      { q: 'How long does a lump sum take to double?', a: `${c.of('doubling-time-calculator', { rate: c.v.rate! }).main} years at ${pct(c.v.rate!)} a year, and ${c.of('doubling-time-calculator', { rate: 8 }).main} at 8%. Dividing 72 by the rate gives nearly the same answer in the head. The amount makes no difference: ₹10,000 and ₹10 lakh double in the same time.` },
      { q: 'Is a lump sum better than a SIP?', a: `At a steady return, yes, because all the money works from the first day. ₹12 lakh at once at 12% for 10 years ends ${c.of('sip-vs-lumpsum-calculator').main} ahead of the same ₹12 lakh as a SIP. In a falling market the SIP can win, since later instalments buy cheaper units.` },
      { q: 'What does inflation do to a lump sum?', a: `It takes back part of the growth. ${short(c.v.amount!)} at ${pct(c.v.rate!)} becomes ${c.main} in ${yrs(c.v.years!)}, but if prices rise 6% a year that buys only what ${c.of('purchasing-power-calculator', { amount: ends(c.r), years: c.v.years!, rate: 6 }).main} buys today. Judge a plan by the second figure.` },
      { q: 'Is tax taken off the figure shown?', a: `No. ${c.main} is before tax and fund costs. Gains on equity funds held over a year are taxed at 12.5% above ₹1.25 lakh in a year, and most other funds differ. The <a href="/capital-gains-tax-calculator/">capital gains tax calculator</a> works the tax on a sale.` },
    ],
  },
  'sip-goal-calculator': {
    formula: ['M = target ÷ (((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i))'], where: SIP_WHERE,
    proof: (c) => `${rs(c.v.target!)} ÷ ${sipFactor(c.v.rate!, c.v.years! * 12).toFixed(4)} = ${c.main} a month, rounded up`,
    rule: (c) => bars(`The SIP for ${short(c.v.target!)}, by years left`, [10, 15, 20, 25].map((y) => { const x = c.at({ years: y }).main; return { name: yrs(y), value: Number(x.replace(/\D/g, '')), shown: `${x} a month`, lit: y === c.v.years }; }), `At ${pct(c.v.rate!)} a year. Five more years cut the monthly amount by about half.`),
    faqs: (c) => [
      { q: 'What SIP is needed for ₹50 lakh in 10 years?', a: `${c.at({ target: 5000000, years: 10 }).main} a month at ${pct(c.v.rate!)} a year, or ${c.at({ target: 5000000, years: 10, rate: 10 }).main} at 10%. Of the ₹50 lakh, ${c.at({ target: 5000000, years: 10 }).fig('You put in')} is money put in and growth makes the rest, if the return holds.` },
      { q: 'How much does a step-up lower the first SIP?', a: `By about half over a long goal. ${short(c.v.target!)} in ${yrs(c.v.years!)} at ${pct(c.v.rate!)} takes ${c.main} a month when the amount never changes, and ${c.at({ step: 10 }).main} a month to begin with if it rises 10% every year.` },
      { q: 'Should the goal be in today\'s prices?', a: `No: use what it will cost when it is paid for. A goal of ₹20 lakh today becomes ${c.of('inflation-calculator', { amount: 2000000, rate: 6, years: 10 }).main} in 10 years if prices rise 6% a year. The <a href="/inflation-calculator/">inflation calculator</a> gives that figure, which then goes in as the target.` },
      { q: 'What if I already have some money saved?', a: `It lowers the SIP, because it grows as well. With ₹10 lakh already invested at the same return, the SIP for ${short(c.v.target!)} in ${yrs(c.v.years!)} drops from ${c.main} to ${c.at({ start: 1000000 }).main} a month. Enter it under More options.` },
      { q: 'What if the return turns out lower than planned?', a: `The goal is missed unless the SIP is raised. Planned at ${pct(c.v.rate!)}, ${c.main} a month reaches ${short(c.v.target!)}; if the return is 9% the same goal needs ${c.at({ rate: 9 }).main} a month. Check the plan each year and raise the SIP early, when it costs least.` },
    ],
  },
  'sip-delay-calculator': {
    formula: ['Cost = value of n months − value of n − d months'], where: [['n', 'the months from today to the goal'], ['d', 'the months of waiting'], ['value', 'of the same monthly SIP, on the same last day']],
    proof: (c) => `${c.fig('Starting today')} − ${c.fig('Starting 1 year')} = ${c.main}`,
    rule: (c) => bars('What each wait costs at the end', [1, 2, 3, 5].map((d) => { const x = c.at({ delay: d }); return { name: `${yrs(d)} late`, value: x.r.split!.reduce((a, p) => a + p.value, 0), shown: x.main, lit: d === c.v.delay }; }), `${rs(c.v.monthly!)} a month at ${pct(c.v.rate!)}, all ending on the same day.`),
    faqs: (c) => [
      { q: 'How much does waiting 5 years to start a SIP cost?', a: `${c.at({ delay: 5 }).main} on ${rs(c.v.monthly!)} a month at ${pct(c.v.rate!)}, with the goal ${yrs(c.v.years!)} away. Only ${c.at({ delay: 5 }).fig('Instalments skipped')} of that is instalments not paid; the rest is the growth those first instalments would have earned.` },
      { q: 'How much more must a late starter invest?', a: `Starting 5 years late, ${c.at({ delay: 5 }).fig('SIP to catch up')} a month is needed to end where ${rs(c.v.monthly!)} a month from today would. After 1 year's wait it is ${c.fig('SIP to catch up')}. The sum rises faster with every year, since there is less time for growth to help.` },
      { q: 'Is it better to start small now or wait for more income?', a: `Start small. Half the amount from today can be worth more than the full amount later: ₹5,000 a month for 20 years at 12% becomes ${c.of('sip-calculator', { monthly: 5000, years: 20 }).main}, and ₹10,000 a month for the last 10 of them ${c.of('sip-calculator', { monthly: 10000, years: 10 }).main}, though more is put in.` },
      { q: 'Should I wait for the market to fall before starting?', a: `Waiting has a cost that can be worked out, and a fall cannot be timed. A year's wait costs ${c.main} here at a steady ${pct(c.v.rate!)}. A SIP buys in every month, falls included, so it does not need a good starting day to work.` },
    ],
  },
  'sip-vs-lumpsum-calculator': {
    formula: ['Lump sum = total × (1 + r)<sup>t</sup>', 'SIP = (total ÷ n) × ((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i)'], where: [['r', 'the return a year'], ['i', 'the yearly return ÷ 12'], ['n', 'the number of months']],
    proof: (c) => `${c.fig('All in on day one')} − ${c.fig('As ₹')} = ${c.main} ahead`,
    rule: (c) => { return bars('How long the average rupee is invested', [{ name: 'Lump sum', value: c.v.years!, shown: yrs(c.v.years!), lit: true }, { name: 'SIP', value: (c.v.years! * 12 + 1) / 24, shown: `about ${yrs(Math.round((c.v.years! * 12 + 1) / 24))}` }], 'At a steady return the lump sum wins by time alone: its money is in from the first day.'); },
    faqs: (c) => [
      { q: 'Is it better to invest ₹10 lakh at once or as a SIP?', a: `At a steady ${pct(c.v.rate!)} for ${yrs(c.v.years!)}, all at once becomes ${c.at({ total: 1000000 }).fig('All in')} and equal monthly parts ${c.at({ total: 1000000 }).fig('As ₹')}. Real returns are not steady, so an investor who fears a fall soon after may prefer to spread the money over a year.` },
      { q: 'When does a SIP beat a lump sum?', a: 'When the market falls or stays flat first and rises later. The instalments then buy more units at the lower prices, while the lump sum bought all of its units at the higher one. A steady rise never gives that chance, which is why this page always shows the lump sum ahead.' },
      { q: 'What about spreading a lump sum over 12 months?', a: `It gives up a little for a smoother start. Money waits half a year on average instead of ${yrs(Math.round(c.v.years! / 2))}, so most of the lump sum's lead is kept. Fund houses call it a systematic transfer plan: the money waits in a low-risk fund and moves across every month.` },
      { q: 'Does the gap grow with time?', a: `Yes. On ${short(c.v.total!)} at ${pct(c.v.rate!)}, the lump sum is ${c.at({ years: 5 }).main} ahead over 5 years, ${c.at({ years: 10 }).main} over 10 and ${c.at({ years: 20 }).main} over 20. The longer the SIP is spread, the longer its later instalments sit uninvested.` },
    ],
  },
  'swp-calculator': {
    formula: ['Each month: (balance − withdrawal) × (1 + i)'], where: [['balance', 'what is left at the start of the month'], ['withdrawal', 'taken on the first day; rises once a year'], ['i', 'the yearly return ÷ 12']],
    proof: (c) => `Month 1: (${rs(c.v.corpus!)} − ${rs(c.v.monthly!)}) × ${(1 + c.v.rate! / 1200).toFixed(6)} = ${rs((c.v.corpus! - c.v.monthly!) * (1 + c.v.rate! / 1200))}`,
    rule: (c) => bars('How long the money lasts, by the first year\'s draw', [4, 5, 6, 8].map((d) => { const m = Math.round((c.v.corpus! * d) / 1200), last = withdraw(c.v.corpus!, m, c.v.rate!, 50, c.v.rise!).lastsMonths; return { name: `${d}% (${rs(m)} a month)`, value: (last ?? 600) / 12, shown: last ? span(last) : 'Over 50 years', lit: m === c.v.monthly }; }), `${short(c.v.corpus!)} at ${pct(c.v.rate!)}, with the withdrawal rising ${pct(c.v.rise!)} a year to keep up with prices.`),
    faqs: (c) => [
      { q: 'How much monthly income can ₹1 crore give?', a: `It depends on how long it must last. At ${pct(c.v.rate!)} a year with withdrawals rising ${pct(c.v.rise!)}, ${rs(c.v.monthly!)} a month lasts ${c.at({ years: 50 }).main} and ₹40,000 a month lasts ${c.at({ monthly: 40000, years: 50 }).main}. With no yearly rise ${rs(c.v.monthly!)} a month lasts far longer, but buys less each year.` },
      { q: 'What is a safe rate to withdraw from savings?', a: `One that lasts longer than the retirement in a poor market as well as a steady one. At a 4% first-year draw ${short(c.v.corpus!)} pays ${rs((c.v.corpus! * 4) / 1200)} a month, rising with prices; at 6% it pays ${rs((c.v.corpus! * 6) / 1200)} and runs out sooner. No rate is certain.` },
      { q: 'Is an SWP better than a fixed deposit for monthly income?', a: `An SWP can rise with prices and may last longer; an FD's interest is fixed and its deposit does not fall. FD interest is taxed in full at the slab rate each year, while in an SWP only the gain inside each withdrawal is taxed. The value of a fund can fall.` },
      { q: 'What happens if the market falls early in retirement?', a: 'The money runs out sooner than this page shows. Units sold at low prices to pay the first years\' income are gone when prices recover. Keeping two or three years of spending in a deposit, and drawing on that in a bad year, is a common way to reduce the damage.' },
    ],
  },
  'retirement-calculator': {
    formula: ['Spending then = now × (1 + p)<sup>y</sup>', 'Corpus = the sum that pays every month of retirement', 'SIP = corpus ÷ (((1 + i)<sup>n</sup> − 1) ÷ i × (1 + i))'], where: [['p, y', 'the yearly rise in prices, and the years until retiring'], ['corpus', 'needed on the day of retiring'], ['i', 'the return before retiring ÷ 12'], ['n', 'the months until then']],
    proof: (c) => `${rs(c.v.spend!)} a month becomes ${c.fig('Spending a month then')}; that needs ${c.fig('Needed at retirement')}; ${c.main} a month reaches it`,
    rule: (c) => { const total = c.v.yearsTo! + c.v.yearsIn!; return timeline('One corpus between two halves of life', total, [{ at: 0, when: 'Today', says: `Start ${c.main} a month` }, { at: c.v.yearsTo!, when: `Year ${c.v.yearsTo}`, says: `${c.fig('Needed at retirement')} saved. The SIP stops, withdrawals start`, lit: true }, { at: total, when: `Year ${total}`, says: 'The last withdrawal' }], `First a SIP builds the corpus, then the corpus pays ${c.fig('Spending a month then')} a month, rising ${pct(c.v.inflation!)} a year.`); },
    faqs: (c) => [
      { q: 'How much money is needed to retire in India?', a: `For ${rs(c.v.spend!)} a month in today's prices, retiring in ${yrs(c.v.yearsTo!)} and living ${yrs(c.v.yearsIn!)} more, ${c.fig('Needed at retirement')} on the day of retiring, if prices rise ${pct(c.v.inflation!)} a year. Someone retiring in 10 years needs ${c.at({ yearsTo: 10 }).fig('Needed at retirement')}.` },
      { q: 'Is ₹1 crore enough to retire on?', a: `For a modest budget today, perhaps; for one 25 years away, rarely. ₹1 crore drawn at ₹50,000 a month, rising 6% a year, lasts ${c.of('swp-calculator', { years: 50 }).main} at 8%. In 25 years ₹50,000 of today's spending will cost ${c.fig('Spending a month then')} a month at the page's rise in prices.` },
      { q: 'How much should I save each month from the age of 35?', a: `To retire at 60 on ${rs(c.v.spend!)} a month of today's money, ${c.at({ yearsTo: 25 }).main} a month at ${pct(c.v.before!)}. Starting at 45 it is ${c.at({ yearsTo: 15 }).main}, and at 30 it is ${c.at({ yearsTo: 30 }).main}. The early years are the cheapest ones.` },
      { q: 'How does the money pay out after retirement?', a: `As a monthly withdrawal, with the rest still invested. The page has the corpus earn ${pct(c.v.after!)} a year while each month's spending is taken out and rises with prices, so it ends near nothing in the last year. The <a href="/swp-calculator/">SWP calculator</a> shows any corpus year by year.` },
      { q: 'Should EPF, PPF and NPS be counted?', a: `Yes, as money already saved. ₹20 lakh in them today, growing at the return before retiring, brings the SIP on this case from ${c.main} to ${c.at({ saved: 2000000 }).main} a month. They earn less than the page's ${pct(c.v.before!)} opening rate, so lower that rate if they are most of the savings.` },
    ],
  },
  'rent-vs-buy-calculator': {
    formula: ['Buyer = home\'s price then − loan left + savings', 'Renter = down payment and savings, invested'], where: [['savings', 'the gap between rent and EMI, invested by whichever household pays less that month'], ['then', 'after the years you stay']],
    proof: (c) => `${c.fig('Renter ends with')} − ${c.fig('Buyer ends with')} = ${c.main}, after ${yrs(c.v.stay!)}`,
    rule: (c) => bars('What each household has, by how long it stays', [5, 10, 20].flatMap((y) => { const x = c.at({ stay: y }); const n = (s: string) => parseFloat(s.replace(/[₹,]/g, '')) * (/crore/.test(s) ? 100 : 1); const b = x.fig('Buyer ends'), r = x.fig('Renter ends'); return [{ name: `Buyer, ${yrs(y)}`, value: n(b), shown: b, lit: true }, { name: `Renter, ${yrs(y)}`, value: n(r), shown: r }]; }), `A ${short(c.v.price!)} home against ${rs(c.v.rent!)} a month, prices rising ${pct(c.v.growth!)} and money earning ${pct(c.v.invest!)}.`),
    faqs: (c) => [
      { q: 'Is it better to rent or buy a home in India?', a: `It turns on how the rent compares with the price, and on how long the household stays. At ${rs(c.v.rent!)} a month for a ${short(c.v.price!)} home, renting ends ${c.main} ahead after ${yrs(c.v.stay!)}. A tie needs the home's price to rise ${c.fig('A tie if').replace(' a year', '')} a year.` },
      { q: 'What rent makes buying the better choice?', a: `The higher the rent for the same home, the better buying looks. With rent at ₹50,000 instead of ${rs(c.v.rent!)} on this ${short(c.v.price!)} home, ${c.at({ rent: 50000 }).r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${c.at({ rent: 50000 }).main} after ${yrs(c.v.stay!)}.` },
      { q: 'Does a longer stay favour buying?', a: `Often, since the EMI is fixed while rent rises, and one day the loan ends. It does not on every set of figures: here ${c.at({ stay: 5 }).r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${c.at({ stay: 5 }).main} after 5 years, and ${c.at({ stay: 20 }).r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${c.at({ stay: 20 }).main} after 20.` },
      { q: 'Is paying rent a waste of money?', a: `No more than loan interest is. In the first years most of an EMI is interest, which buys no more of the home than rent does. The renter also keeps the down payment, ${short((c.v.price! * c.v.down!) / 100)} here, invested. What matters is what each household holds at the end.` },
    ],
  },
  'insurance-policy-return-calculator': {
    formula: ['0 = Σ (paid in or out in year k) ÷ (1 + r)<sup>k</sup>'], where: [['r', 'the policy\'s return a year, found by trial'], ['paid in', 'each premium, counted as minus'], ['paid out', 'the maturity amount and any income, counted as plus']],
    proof: (c) => `${c.v.payYears} premiums of ${rs(c.v.premium!)}, each grown at ${c.main} a year, come to ${rs(c.v.maturity!)} in year ${c.v.term}`,
    rule: (c) => timeline('Why more than double is a small return', c.v.term!, [{ at: 0, when: 'Year 1', says: 'First premium' }, { at: c.v.payYears!, when: `Year ${c.v.payYears}`, says: `${c.fig('You pay in all')} paid in` }, { at: c.v.term!, when: `Year ${c.v.term}`, says: `${c.fig('It pays back')} paid out, ${c.main} a year`, lit: true }], `After the last premium the money waits ${c.v.term! - c.v.payYears!} more years, and the first premium waits ${c.v.term}.`),
    faqs: (c) => [
      { q: 'What return does an endowment policy give?', a: `Work it from the policy's own figures. ${rs(c.v.premium!)} a year for ${yrs(c.v.payYears!)} that pays ${short(c.v.maturity!)} in year ${c.v.term} returns ${c.main} a year. If the same premiums paid ₹20 lakh it would be ${c.at({ maturity: 2000000 }).main}, and for ₹30 lakh ${c.at({ maturity: 3000000 }).main}.` },
      { q: 'Is a term plan with a separate investment better?', a: `It ends ahead when the investment earns more than the policy's own return. Here a term plan with the rest invested at ${pct(c.v.elsewhere!)} reaches ${c.fig('Investing ends')} against ${short(c.v.maturity!)}. At 5% it reaches ${c.at({ elsewhere: 5 }).fig('Investing ends')}. It also needs the discipline to keep investing.` },
      { q: 'Is the maturity amount of a life policy tax-free?', a: 'It can be, with conditions. For policies issued from 1 April 2023, Schedule II of the Income-tax Act, 2025 asks that the premium be no more than 10% of the sum assured and that yearly premiums on all such policies stay within ₹5 lakh. Unit-linked policies have a lower limit of ₹2.5 lakh.' },
      { q: 'Should I surrender a policy that returns little?', a: 'Compare only what is still ahead. Set the surrender value today, invested at your own rate, against the premiums left and the maturity amount. Money already paid cannot be recovered either way. A policy near its end is often worth keeping, and life cover should be in place before any policy is given up.' },
    ],
  },
  'real-return-calculator': {
    formula: ['Real return = (1 + r × (1 − t)) ÷ (1 + p) − 1'], where: [['r', 'the return a year'], ['t', 'the tax rate on it'], ['p', 'the rise in prices a year']],
    proof: (c) => `(1 + ${pct(c.v.rate!)} × (1 − ${pct(c.v.tax!)})) ÷ (1 + ${pct(c.v.inflation!)}) − 1: ${c.r.headline.label.toLowerCase()}, ${c.main}`,
    rule: (c) => { const net = (c.v.rate! * (100 - c.v.tax!)) / 100; return bars('What is left of the return', [{ name: 'The return', value: c.v.rate!, shown: pct(c.v.rate!) }, { name: 'After tax', value: net, shown: c.fig('After tax'), lit: true }], 'Below the line, money grows in number and shrinks in what it buys.', { value: c.v.inflation!, shown: `Prices rise ${pct(c.v.inflation!)} a year` }); },
    faqs: (c) => [
      { q: 'Does a 7% fixed deposit beat inflation?', a: `Not for an investor in the 30% slab when prices rise 6%: after tax the deposit earns ${c.at({ rate: 7, tax: 30, inflation: 6 }).fig('After tax')}, so buying power falls ${c.at({ rate: 7, tax: 30, inflation: 6 }).main} a year. With no tax to pay, the same deposit gains ${c.at({ rate: 7, tax: 0, inflation: 6 }).main} a year.` },
      { q: 'What return is needed just to keep up with prices?', a: `${c.fig('Return to keep up')} a year before tax, for an investor who pays ${pct(c.v.tax!)} on the gain while prices rise ${pct(c.v.inflation!)}. In the 20% slab it is ${c.at({ tax: 20 }).fig('Return to keep up')}, and with no tax it is the same as the rise in prices.` },
      { q: 'What is ₹1 lakh in a deposit worth after 10 years?', a: `${c.fig('₹1 lakh in 10')} in the account, but only ${c.fig('In today')} in today's money, at ${pct(c.v.rate!)} with ${pct(c.v.tax!)} tax and prices rising ${pct(c.v.inflation!)}. The balance grew and what it can buy shrank. Both figures are true; the second is the one that pays bills.` },
      { q: 'Which inflation rate should I use?', a: 'The one that matches your own spending. The official consumer price index is an average basket; school fees, rent and medical bills often rise faster than it does. Try the official figure and one that is two points higher, and see whether the answer changes sign. This page does not forecast either.' },
    ],
  },
};
