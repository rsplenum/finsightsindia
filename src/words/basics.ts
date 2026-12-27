import { compoundInterest, inflation, purchasingPower } from '../../engine/everyday';
import { pct, rs, short, times, yrs } from '../kit/format';
import type { Case, Words } from './types';
import { bars, curve, stacks } from './visuals';

const num = (s: string) => parseFloat(s.replace(/[₹,%]/g, '')) * (/crore/.test(s) ? 1e7 : /lakh/.test(s) ? 1e5 : 1);
const path = (x: Case): [number, number][] => x.r.years!.rows.map((r, i): [number, number] => [i + 1, r.parts.reduce((a, b) => a + b, 0)]);

export const BASICS: Record<string, Words> = {
  'cagr-calculator': {
    formula: ['CAGR = (end ÷ start)<sup>1 ÷ t</sup> − 1'], where: [['start, end', 'the value on the first and last day'], ['t', 'the years between them']],
    proof: (c) => `(${rs(c.v.to!)} ÷ ${rs(c.v.from!)})^(1 ÷ ${c.v.years}) − 1 = ${c.main}`,
    rule: (c) => { const g = num(c.main) / 100, y = c.v.years!, s = c.v.from!, a = num(c.fig('Total change ÷')) / 100; const p = (r: number) => Array.from({ length: y + 1 }, (_, i): [number, number] => [i, compoundInterest(s, r * 100, i).total]); return curve('The steady rate, and the one that overshoots', [{ label: `At the CAGR, ${c.main}`, points: p(g), lit: true }, { label: `At total change ÷ years, ${pct(a * 100)}`, points: p(a) }], ['Start', `Year ${y}`], short(s * Math.pow(1 + a, y)), `Only ${c.main} a year ends at ${short(c.v.to!)}. The simple average ignores that each year's growth also grows.`); },
    faqs: (c) => [
      { q: 'What is a CAGR in simple words?', a: `The one steady yearly rate that would take the first value to the last. ${short(c.v.from!)} becoming ${short(c.v.to!)} in ${yrs(c.v.years!)} is a CAGR of ${c.main}. The real years may have gone up and down; the CAGR says only how fast the whole trip was.` },
      { q: 'What CAGR doubles money in 5 years?', a: `${c.at({ from: 100000, to: 200000, years: 5 }).main} a year. Doubling in 7 years takes ${c.at({ from: 100000, to: 200000, years: 7 }).main} and in 10 years ${c.at({ from: 100000, to: 200000, years: 10 }).main}. The amount does not matter: ₹1 lakh to ₹2 lakh and ₹50 lakh to ₹1 crore need the same rate.` },
      { q: 'Can CAGR be used for a SIP?', a: 'No. CAGR takes one amount at the start and one at the end, while a SIP puts money in every month, each instalment invested for a different time. A SIP needs XIRR, which counts the date of every payment. Using CAGR on a SIP makes its return look lower than it was.' },
      { q: 'Can a CAGR be negative?', a: `Yes, when the last value is below the first. ₹1 lakh falling to ₹80,000 in 3 years is ${c.at({ from: 100000, to: 80000, years: 3 }).main.replace('−', 'a fall of ')} a year. To get back to ₹1 lakh in the next 3 years it would have to grow ${c.at({ from: 80000, to: 100000, years: 3 }).main} a year, a little faster than it fell.` },
    ],
  },
  'compound-interest-calculator': {
    formula: ['Amount = P × (1 + r ÷ m)<sup>m × t</sup>'], where: [['P', 'the sum at the start'], ['r', 'the yearly rate'], ['m', 'how many times a year interest is added'], ['t', 'the years']],
    proof: (c) => `${rs(c.v.amount!)} × (1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${c.v.per! * c.v.years!} = ${c.main}`,
    rule: (c) => { const P = c.v.amount!, y = c.v.years! * 2, p = path(c.at({ years: y })); return curve('Simple interest walks, compound interest climbs', [{ label: 'Compound', points: [[0, P], ...p], lit: true }, { label: 'Simple', points: [0, y].map((t): [number, number] => [t, P * (1 + (c.v.rate! * t) / 100)]) }], ['Start', `Year ${y}`], c.at({ years: y }).main, `Both start at ${short(P)} and earn ${pct(c.v.rate!)}. The gap is ${c.fig('Compounding adds')} after ${yrs(c.v.years!)} and ${c.at({ years: y }).fig('Compounding adds')} after ${y}.`); },
    faqs: (c) => [
      { q: 'What is the compound interest on ₹10,000 at 8% for 3 years?', a: `${c.at({ amount: 10000, rate: 8, years: 3 }).fig('Interest in all')}, with interest added once a year, so ₹10,000 becomes ${c.at({ amount: 10000, rate: 8, years: 3 }).main}. Simple interest on the same figures is ${c.at({ amount: 10000, rate: 8, years: 3 }).fig('Simple interest')}. Over three years the difference is small; it grows with time.` },
      { q: 'Does monthly compounding earn much more than yearly?', a: `A little more. ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.years!)} becomes ${c.main} with interest added once a year and ${c.at({ per: 12 }).main} with it added every month. One extra point on the rate does more than any change in how often interest is added: at 9% it is ${c.at({ rate: 9 }).main}.` },
      { q: 'Do banks use compound interest?', a: 'On deposits, usually every quarter. On loans the month\'s interest is worked on what is still owed, and as long as each EMI is paid it does not build up on itself. On a credit card left unpaid it does: the unpaid interest joins the balance and is charged interest the next month.' },
      { q: 'How long until interest is larger than the sum put in?', a: `${c.of('doubling-time-calculator', { rate: c.v.rate! }).main} years at ${pct(c.v.rate!)} a year: that is when the money has doubled, so half of it is interest. At 6% it takes ${c.of('doubling-time-calculator', { rate: 6 }).main} years and at 12% ${c.of('doubling-time-calculator', { rate: 12 }).main} years. From then on each year adds more than the year before.` },
    ],
  },
  'depreciation-calculator': {
    formula: ['Straight line: (cost − scrap) ÷ life', 'Written down: value at the start of the year × rate'], where: [['cost', 'the price paid for the asset'], ['scrap', 'what it should fetch at the end'], ['life', 'the years of use']],
    proof: (c) => `(${rs(c.v.cost!)} − ${rs(c.v.scrap!)}) ÷ ${c.v.life} = ${c.main} a year; written down, ${rs(c.v.cost!)} × ${pct(c.v.rate!)} = ${c.fig('Written down, year 1')}`,
    rule: (c) => { const v = Array.from({ length: c.v.life! + 1 }, (_, i): [number, number] => [i, c.v.cost! * Math.pow(1 - c.v.rate! / 100, i)]); return curve('What the books say the asset is worth', [{ label: 'Written down', points: v, lit: true }, { label: 'Straight line', points: [[0, c.v.cost!], [c.v.life!, c.v.scrap!]] }], ['New', `Year ${c.v.life}`], short(c.v.cost!), `Written down loses most at first, ${c.fig('Written down, year 1')} in year 1. The straight line loses ${c.main} every year.`); },
    faqs: (c) => [
      { q: 'Which depreciation method gives a higher charge at first?', a: `The written down method. On ${short(c.v.cost!)} at ${pct(c.v.rate!)} it charges ${c.fig('Written down, year 1')} in the first year against ${c.main} by the straight line. By year ${c.v.life} it is down to ${c.fig(`Written down, year ${c.v.life}`)}, well under the straight line's unchanged figure.` },
      { q: 'Does the written down value ever reach zero?', a: `No. Each year takes a share of what is left, so something always remains: ${c.fig('Written down leaves')} after ${yrs(c.v.life!)} here, and ${c.at({ life: 10 }).fig('Written down leaves')} after 10. The straight line reaches the scrap value exactly on the last day of the asset's life, because it is built to.` },
      { q: 'Is depreciation a cash expense?', a: 'No. The cash left when the asset was bought; depreciation only spreads that cost over the years of use in the books. That is why a lender adds it back to profit when working out the cash a business has for its loan payments. It still lowers taxable profit.' },
      { q: 'Which rate should I use for a computer or a machine?', a: 'The one that the purpose calls for. Company accounts follow useful lives set out in the Companies Act, and tax returns follow block rates in the income tax rules; the two differ for the same asset. This page takes any rate and life as typed and does not say which applies.' },
    ],
  },
  'discount-calculator': {
    formula: ['You pay = price × (1 − d₁) × (1 − d₂)'], where: [['d₁', 'the first discount'], ['d₂', 'any further discount, taken on the reduced price']],
    proof: (c) => `${rs(c.v.price!)} × (1 − ${pct(c.v.off!)}) = ${c.main}`,
    rule: (c) => { const p = c.v.price!, two = c.at({ off: 20, extra: 10 }), flat = c.at({ off: 30, extra: 0 }); return bars('20% then 10% is not 30%', [{ name: 'Marked price', value: p, shown: rs(p) }, { name: 'After 20%', value: num(c.at({ off: 20, extra: 0 }).main), shown: c.at({ off: 20, extra: 0 }).main }, { name: 'Then 10% more', value: num(two.main), shown: two.main, lit: true }, { name: 'A flat 30%', value: num(flat.main), shown: flat.main }], 'The second discount is taken on a price already cut, so it is worth less than its name.'); },
    faqs: (c) => [
      { q: 'What is 40% off on ₹2,999?', a: `${c.at({ price: 2999, off: 40, extra: 0 }).main} to pay, a saving of ${c.at({ price: 2999, off: 40, extra: 0 }).fig('You save')}. In the head: 40% of ₹3,000 is ₹1,200, so it is about ₹1,800. If a card offer takes a further 10% at the counter, it falls to ${c.at({ price: 2999, off: 40, extra: 10 }).main}.` },
      { q: 'What is the real discount in buy two, get one free?', a: `One third, if all three are wanted. Three shirts at ₹1,000 each cost ₹2,000, which is ₹667 a shirt or about 33% off. If only one is needed, ₹2,000 has been spent instead of ₹1,000. A plain 33% off would let a buyer save on a single one.` },
      { q: 'Is a flat ₹500 off better than 10% off?', a: `Below ₹5,000 it is; above ₹5,000 the 10% is better; at ₹5,000 they are the same. On a ₹3,000 item ₹500 off is about 17%, and on a ₹10,000 item it is only 5%. Dividing the flat amount by the price shows its true percentage.` },
      { q: 'Is GST charged before or after the discount?', a: 'On the price after a discount shown on the bill, so the tax falls with the price. A cashback paid later is different: the tax was worked on the full amount billed. Prices on Indian shop tags already include GST, so a percent off the tag is a percent off the final price.' },
    ],
  },
  'doubling-time-calculator': {
    formula: ['Years to double = ln 2 ÷ ln (1 + r)', 'In the head: 72 ÷ rate'], where: [['ln', 'the natural logarithm'], ['r', 'the growth a year']],
    proof: (c) => `0.693147 ÷ ${Math.log(1 + c.v.rate! / 100).toFixed(6)} = ${c.main} years; by the rule of 72, ${c.fig('Rule of 72')}`,
    rule: (c) => bars('Years to double, by rate', [4, 6, 8, 12].map((r) => { const x = c.at({ rate: r }); return { name: `${r}% a year`, value: num(x.main), shown: `${x.main} years`, lit: r === c.v.rate }; }), 'Twice the rate takes about half the time.'),
    faqs: (c) => [
      { q: 'How long does an FD take to double at 7%?', a: `${c.at({ rate: 7 }).main} years, with interest added once a year and left in. The rule of 72 says ${c.at({ rate: 7 }).fig('Rule of 72')}. With interest added every quarter, as most banks do, it is a few months sooner. Tax on the interest makes it longer for anyone who has to pay it.` },
      { q: 'What rate doubles money in 5 years?', a: `About ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 5 }).main} a year. For 7 years it is ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 7 }).main} and for 10 years ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 10 }).main}. An offer to double money much faster than that with no risk should be doubted.` },
      { q: 'Does the rule of 72 work for inflation?', a: `Yes, the other way round. At 6% a year prices double in about ${c.at({ rate: 6 }).fig('Rule of 72')}, so cash kept aside buys half as much by then. The exact figure is ${c.at({ rate: 6 }).main} years. The same rule tells how fast an unpaid debt grows.` },
      { q: 'How long does money take to become four times?', a: `Twice as long as it takes to double, since it is two doublings: ${c.at({ times: 4 }).main} years at ${pct(c.v.rate!)} against ${c.main}. Tripling takes ${c.at({ times: 3 }).main} years. Every further doubling takes the same time, which is why the last years of a long investment add the most.` },
    ],
  },
  'effective-annual-rate-calculator': {
    formula: ['True rate = (1 + r ÷ m)<sup>m</sup> − 1'], where: [['r', 'the rate quoted for the year'], ['m', 'how many times a year interest is added']],
    proof: (c) => `(1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${c.v.per} − 1 = ${c.main}`,
    rule: (c) => bars(`${pct(c.v.rate!)} quoted, five ways to add it`, [[1, 'Once a year'], [2, 'Every six months'], [4, 'Every quarter'], [12, 'Every month'], [365, 'Every day']].map(([m, name]) => { const s = m === 1 ? pct(c.v.rate!) : c.at({ per: m as number }).main; return { name: name as string, value: num(s), shown: s, lit: m === c.v.per }; }), 'Most of the gain comes from the first few additions. Every day is hardly more than every month.'),
    faqs: (c) => [
      { q: 'What is the true yearly rate of 3.5% a month?', a: `${c.at({ rate: 42, per: 12 }).main} a year. Twelve times 3.5% is 42%, and because each month's unpaid interest is itself charged, the full-year cost is higher. This is a common rate on credit card balances, so ₹1 lakh left unpaid for a year grows by ${c.at({ rate: 42, per: 12 }).fig("Year's interest")}.` },
      { q: 'Which FD is better: 7% every quarter or 7.1% once a year?', a: `They are close, and the first is a little ahead: 7% added every quarter comes to ${c.at({ rate: 7, per: 4 }).main} a year, against 7.1% added once. Turning both offers into their true yearly rate is the only fair way to compare, since the quoted rates hide how often interest is added.` },
      { q: 'Is the effective rate the same as the APR on a loan?', a: 'No. The APR a bank shows in the Key Facts Statement also counts fees and charges and spreads them over the loan. The effective annual rate counts only how often interest is added. A loan with a processing fee costs more than either its quoted rate or this page\'s figure.' },
      { q: 'Do I pay the effective rate on a home loan?', a: `Not in rupees, if every EMI is paid. Each month's interest is paid as it falls due, so none of it is charged again. A ${pct(c.v.rate!)} loan then costs ${pct(c.v.rate! / 12)} a month on what is still owed. The effective rate is felt when interest is left unpaid and added to the loan.` },
    ],
  },
  'gst-calculator': {
    formula: ['Price with GST = price × (1 + g)', 'Price before GST = bill ÷ (1 + g)'], where: [['g', 'the GST rate'], ['bill', 'a price with GST already inside']],
    proof: (c) => `${rs(c.v.amount!)} × 1.${c.v.rate} = ${c.main}; and back, ${c.main} ÷ 1.${c.v.rate} = ${rs(c.v.amount!)}`,
    rule: (c) => { const g = c.v.rate!; return stacks(`${g}% on the price is ${pct((g / (100 + g)) * 100)} of the bill`, [{ name: `A bill of ${c.main}`, parts: [{ value: 100, shown: `${rs(c.v.amount!)} price` }, { value: g, shown: `${c.fig('GST at')} tax` }] }], ['Price before GST', 'GST'], `The bill has ${100 + g} parts, of which ${g} are tax. Taking ${g}% off the bill takes too much.`); },
    faqs: (c) => [
      { q: 'How do I remove 18% GST from ₹1,000?', a: `Divide by 1.18: the price is ${c.at({ mode: 2, amount: 1000, rate: 18 }).main} and the GST ${c.at({ mode: 2, amount: 1000, rate: 18 }).fig('GST at')}. Taking 18% off ₹1,000 gives ₹820, which is wrong, because the tax was worked on the lower price and not on the bill.` },
      { q: 'What is the GST on ₹50,000 at 5% and at 18%?', a: `${c.at({ amount: 50000, rate: 5 }).fig('GST at')} at 5%, for a bill of ${c.at({ amount: 50000, rate: 5 }).main}, and ${c.at({ amount: 50000, rate: 18 }).fig('GST at')} at 18%, for a bill of ${c.at({ amount: 50000, rate: 18 }).main}. The rate depends on what is sold, so check the item's own rate before using either.` },
      { q: 'Is the total different when CGST and SGST are charged?', a: `No. A sale within one state shows the tax as two equal halves, ${c.fig('CGST')} and ${c.fig('SGST')} here, and a sale to another state shows the same ${c.fig('GST at')} as one line of IGST. The buyer pays the same total; only which government receives it changes.` },
      { q: 'Can a business get back the GST it paid?', a: 'A registered business can usually set the GST on its purchases against the GST it collects on sales, and pays over only the difference. It needs a proper tax invoice, and some purchases are barred. A buyer who is not registered cannot, so for a household the full bill is the cost.' },
    ],
  },
  'inflation-calculator': {
    formula: ['Cost then = cost now × (1 + p)<sup>t</sup>'], where: [['p', 'the rise in prices a year'], ['t', 'the years ahead']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${rs(inflation(c.v.amount!, c.v.rate!, c.v.years!).later)}`,
    rule: (c) => { const p = (r: number) => Array.from({ length: c.v.years! + 1 }, (_, i): [number, number] => [i, inflation(c.v.amount!, r, i).later]); const hi = c.at({ rate: 8 }); return curve('Two points of inflation, fifteen years on', [{ label: `Prices rise ${pct(c.v.rate!)} a year`, points: p(c.v.rate!), lit: true }, { label: 'Prices rise 8% a year', points: p(8) }], ['Today', `Year ${c.v.years}`], hi.main, `What costs ${short(c.v.amount!)} now costs ${c.main} at ${pct(c.v.rate!)} and ${hi.main} at 8%.`); },
    faqs: (c) => [
      { q: 'What will ₹1 lakh be worth after 20 years?', a: `At a 6% rise in prices it will buy what ${c.of('purchasing-power-calculator', { amount: 100000, rate: 6, years: 20 }).main} buys today, if it is kept as cash. Put the other way, what costs ₹1 lakh now will cost ${c.at({ amount: 100000, rate: 6, years: 20 }).main}. At 4% it will cost ${c.at({ amount: 100000, rate: 4, years: 20 }).main}.` },
      { q: 'How much will a ₹10 lakh college course cost in 15 years?', a: `${c.at({ amount: 1000000, years: 15 }).main} if fees rise 6% a year, and ${c.at({ amount: 1000000, years: 15, rate: 10 }).main} if they rise 10%. Fees have a rate of their own, which can run above general prices, so test a higher figure for education and medical costs than for a household budget.` },
      { q: 'What inflation rate should I plan with in India?', a: 'There is no certain figure. The Reserve Bank aims for 4% consumer inflation, with two points allowed on either side, so 4% to 6% is a common planning range. This page opens at 6%, the upper end. For a goal such as education, use the pace at which that cost itself has been rising.' },
      { q: 'Does a salary that rises 6% a year keep up?', a: `Only just, if prices rise 6% as well: it buys the same each year and no more. A raise below the rise in prices is a cut in what the pay can buy. Over ${yrs(c.v.years!)} at ${pct(c.v.rate!)}, pay has to become ${c.fig('Price rises by').replace('×', ' times')} what it is now merely to stand still.` },
    ],
  },
  'percentage-calculator': {
    formula: ['X% of Y = Y × X ÷ 100', 'X as a percent of Y = X ÷ Y × 100', 'Change = (Y − X) ÷ X × 100'], where: [['X, Y', 'the two figures, in the order they are asked']],
    proof: (c) => `${c.v.y!.toLocaleString('en-IN')} × ${c.v.x} ÷ 100 = ${c.main}`,
    rule: () => bars('A fall of 20% needs a rise of 25%', [{ name: 'Before', value: 100, shown: '100' }, { name: 'After a 20% fall', value: 80, shown: '80', lit: true }, { name: 'After a 20% rise from there', value: 96, shown: '96' }, { name: 'After a 25% rise from there', value: 100, shown: '100' }], 'The way back is measured on a smaller figure, so it takes a larger percent.', { value: 100, shown: 'Where it started' }),
    faqs: (c) => [
      { q: 'What is 15% of 2,400?', a: `${c.at({ ask: 1, x: 15, y: 2400 }).main}. One percent is 24, so ten percent is 240, five percent is half of that, 120, and the two add to 360. Breaking a percent into tens and fives is the quickest way to do it in the head, and it works for any figure.` },
      { q: 'How do I find what percent 450 is of 600?', a: `Divide the part by the whole and multiply by 100: 450 ÷ 600 is 0.75, which is ${c.at({ ask: 2, x: 450, y: 600 }).main}. The figure after "of" always goes underneath. Marks out of a total, and the share of income spent on rent, are both this sum.` },
      { q: 'What is the percent rise from 80 to 100?', a: `${c.at({ ask: 3, x: 80, y: 100 }).main}: the rise of 20 is measured on the starting 80. Going back from 100 to 80 is a fall of only 20%, because the same 20 is then measured on 100. Always divide by the figure where the change began.` },
      { q: 'Is a rise from 5% to 6% a rise of 1%?', a: `It is a rise of one percentage point, and of ${c.at({ ask: 3, x: 5, y: 6 }).main.replace(/^\+/, '')} in percent, since 1 is a fifth of 5. News about interest rates usually means points. The difference matters on a loan: one point more on the rate raises the interest by far more than one percent.` },
    ],
  },
  'present-value-calculator': {
    formula: ['Worth today = A ÷ (1 + r)<sup>t</sup>'], where: [['A', 'the amount due later'], ['r', 'what money could earn a year in the meantime'], ['t', 'the years of waiting']],
    proof: (c) => `${rs(c.v.amount!)} ÷ ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${c.main}`,
    rule: (c) => bars(`What ${short(c.v.amount!)} is worth today, by the wait`, [1, 5, 10, 20].map((y) => { const x = c.at({ years: y }); return { name: yrs(y), value: num(x.main), shown: x.main, lit: y === c.v.years }; }), `If money can earn ${pct(c.v.rate!)} a year. The promise is the same in each row; only the wait differs.`),
    faqs: (c) => [
      { q: 'What is ₹1 crore after 20 years worth today?', a: `${c.at({ amount: 10000000, years: 20 }).main} if money can earn ${pct(c.v.rate!)} a year, and ${c.at({ amount: 10000000, years: 20, rate: 6 }).main} at 6%. That is the test for a policy or plan that promises ₹1 crore far away: the sum sounds large mostly because the wait is long.` },
      { q: 'Should I take ₹5 lakh now or ₹10 lakh in 10 years?', a: `At ${pct(c.v.rate!)} a year, take the ₹5 lakh: ₹10 lakh in 10 years is worth ${c.at({ amount: 1000000, years: 10, rate: c.v.rate! }).main} today. If the money could earn only 6%, the later sum is worth ${c.at({ amount: 1000000, years: 10, rate: 6 }).main} and waiting is better, provided the payer can be relied on.` },
      { q: 'Does a higher rate make present value lower?', a: `Yes. The more money can earn meanwhile, the less a later sum is worth now. ${short(c.v.amount!)} due in ${yrs(c.v.years!)} is worth ${c.at({ rate: 6 }).main} at 6%, ${c.main} at ${pct(c.v.rate!)} and ${c.at({ rate: 12 }).main} at 12%. The rate chosen matters more than any other figure here.` },
      { q: 'How do I value a pension of ₹1 lakh a year?', a: `Choose "Every year" and enter the number of years. ₹1 lakh a year for 20 years is ₹20 lakh in all but worth ${c.at({ amount: 100000, years: 20, kind: 2 }).main} today at ${pct(c.v.rate!)}. A lump sum offered in place of the pension should be compared with that figure and not with the ₹20 lakh.` },
    ],
  },
  'profit-margin-calculator': {
    formula: ['Margin = (price − cost) ÷ price', 'Markup = (price − cost) ÷ cost', 'Price for a margin = cost ÷ (1 − margin)'], where: [['price', 'what the buyer pays, before GST'], ['cost', 'what the item cost the seller']],
    proof: (c) => `(${rs(c.v.price!)} − ${rs(c.v.cost!)}) ÷ ${rs(c.v.price!)} = ${c.main}; ÷ ${rs(c.v.cost!)} = ${c.fig('Markup')}`,
    rule: (c) => bars(`What a discount leaves of a ${c.main} margin`, [0, 5, 10, 20].map((d) => { const p = c.v.price! * (1 - d / 100), left = Math.max(0, p - c.v.cost!); return { name: d ? `${d}% off` : 'Full price', value: left, shown: left ? `${rs(left)} profit` : 'Nothing', lit: d === 10 }; }), `On an item that costs ${rs(c.v.cost!)} and sells at ${rs(c.v.price!)}. The cost stays, so every rupee of discount is a rupee of profit.`),
    faqs: (c) => [
      { q: 'What price gives a 40% margin on a ₹600 cost?', a: `${c.at({ cost: 600, price: 1000, target: 40 }).fig('Price for a 40%')}: divide the cost by 1 less the margin, ₹600 ÷ 0.60. Adding 40% to the cost gives ₹840, which is a margin of only ${c.at({ cost: 600, price: 840 }).main}. That is the most common pricing slip in a small shop.` },
      { q: 'What margin is a 50% markup?', a: `${c.at({ cost: 100, price: 150 }).main}. An item bought at ₹100 and sold at ₹150 earns ₹50, which is half the cost but a third of the price. A 25% markup is a ${c.at({ cost: 100, price: 125 }).main} margin and a 100% markup a ${c.at({ cost: 100, price: 200 }).main} margin.` },
      { q: 'How much more must I sell after a 10% discount?', a: `At a ${c.main} margin, twice as much to earn the same profit. Each item made ${c.fig('Profit')} at full price and makes ${rs(c.v.price! * 0.9 - c.v.cost!)} at 10% off. The thinner the margin, the steeper this gets, so work it out before announcing a sale.` },
      { q: 'Should GST be included in the selling price?', a: 'No. GST is collected for the government and is not the seller\'s income, so leave it out of both the price and, if the credit is claimed, the cost. For a tag price that includes GST, take the tax out first with the <a href="/gst-calculator/">GST calculator</a>, then work the margin.' },
    ],
  },
  'purchasing-power-calculator': {
    formula: ['Buys, in today\'s money = A × (1 + e)<sup>t</sup> ÷ (1 + p)<sup>t</sup>'], where: [['A', 'the money today'], ['e', 'what it earns a year'], ['p', 'the rise in prices a year'], ['t', 'the years']],
    proof: (c) => `${rs(c.v.amount!)} ÷ ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${c.main}`,
    rule: (c) => bars(`What ${short(c.v.amount!)} in cash still buys`, [0, 5, 10, 20, 30].map((y) => { const s = y ? c.at({ years: y }).main : rs(c.v.amount!); return { name: y ? `After ${y} years` : 'Today', value: num(s), shown: s, lit: y === c.v.years }; }), `In today's money, with prices up ${pct(c.v.rate!)} a year. It halves every ${c.fig('It halves').replace('every ', '')}.`),
    faqs: (c) => [
      { q: 'How much was ₹100 of 20 years ago worth in today\'s money?', a: `${rs(inflation(100, 6, 20).later)}, if prices rose 6% a year on average: it took ₹100 then to buy what takes that much now. This page works forward, so read "to buy the same then". For a past stretch, use the rise in the official price index over those very years.` },
      { q: 'What must money earn to hold its value?', a: `The same as the rise in prices, after tax. With prices up ${pct(c.v.rate!)} and the money earning ${pct(c.v.rate!)}, ${short(c.v.amount!)} still buys ${c.at({ earn: c.v.rate! }).main} worth after ${yrs(c.v.years!)}. Earning 4% it buys ${c.at({ earn: 4 }).main} worth. For a taxpayer the deposit's own rate has to be higher still.` },
      { q: 'Does cash at home lose value?', a: `Yes, a little every day. With prices rising ${pct(c.v.rate!)} a year, ${short(c.v.amount!)} at home buys ${c.at({ years: 5 }).main} worth in 5 years and ${c.at({ years: 10 }).main} worth in 10. Some cash is needed for emergencies; the cost of keeping more than that is this loss.` },
      { q: 'Is purchasing power the same as inflation?', a: `They are two sides of one thing. Inflation says how much more things cost; purchasing power says how much less money buys. The percentages differ: prices ${times(purchasingPower(c.v.amount!, c.v.rate!, c.v.years!).prices)} as high after ${yrs(c.v.years!)} mean ${c.fig('Buying power lost')} of buying power lost, never more than 100%.` },
    ],
  },
  'salary-hike-calculator': {
    formula: ['Hike = (new pay − old pay) ÷ old pay × 100'], where: [['old pay, new pay', 'the same kind of figure: both monthly, or both CTC']],
    proof: (c) => `(${rs(c.v.next!)} − ${rs(c.v.old!)}) ÷ ${rs(c.v.old!)} = ${c.main}`,
    rule: (c) => bars(`The first ${pct(c.v.prices!)} of any raise goes to prices`, [5, 10, 15, 20].map((h) => { const x = c.at({ next: (c.v.old! * (100 + h)) / 100 }); return { name: `${h}% hike`, value: h, shown: h === c.v.prices ? 'Buys the same' : x.fig(`After ${pct(c.v.prices!)}`), lit: h === num(c.main) }; }), 'The figure beside each bar is how much more the new pay buys.', { value: c.v.prices!, shown: `Prices up ${pct(c.v.prices!)}` }),
    faqs: (c) => [
      { q: 'What is a 30% hike on ₹50,000 a month?', a: `${c.at({ old: 50000, hike: 30 }).fig('A 30% hike')} a month, ₹15,000 more, before tax. On a CTC of ₹6 lakh the same hike gives ₹7.8 lakh. In-hand pay rises by less than the hike, since provident fund and income tax rise with the salary.` },
      { q: 'Is a hike worked on CTC or on in-hand pay?', a: 'Employers almost always mean the CTC. A 20% hike in CTC usually brings a smaller rise in the bank credit, because provident fund grows with basic pay and the top part of the salary may be taxed. Compare two offers by their monthly in-hand pay, worked at the same tax regime.' },
      { q: 'Do two hikes of 10% make 20%?', a: `No, 21%. The second is worked on pay already raised: ₹50,000 becomes ${c.at({ old: 50000, hike: 10 }).fig('A 10% hike')} after the first and ₹60,500 after the second, which is ${c.at({ old: 50000, next: 60500 }).main} above where it began. Over many years this adds up to a good deal.` },
      { q: 'What hike do I need when changing jobs?', a: `At least enough to cover what is left behind and the rise in prices. A bonus forgone, gratuity lost by leaving before five years and a longer commute all have a rupee value. With prices up ${pct(c.v.prices!)}, the first ${pct(c.v.prices!)} of any hike only keeps the pay where it was.` },
    ],
  },
  'simple-interest-calculator': {
    formula: ['Interest = P × r × t ÷ 100'], where: [['P', 'the sum lent or borrowed'], ['r', 'the rate a year, in percent'], ['t', 'the years']],
    proof: (c) => `${rs(c.v.amount!)} × ${c.v.rate} × ${c.v.years} ÷ 100 = ${c.main}`,
    rule: (c) => bars('The same interest every year', [1, 2, 3, 4, 5].map((y) => { const x = c.at({ years: y }); return { name: `After ${yrs(y)}`, value: num(x.main), shown: x.main, lit: y === c.v.years }; }), `${short(c.v.amount!)} at ${pct(c.v.rate!)}: ${c.fig('Interest each year')} is added each year, never more, because it is always worked on the sum first lent.`),
    faqs: (c) => [
      { q: 'What is the interest on ₹50,000 at 2% a month for a year?', a: `${c.at({ amount: 50000, rate: 24, years: 1 }).main}: 2% a month is 24% a year. This way of quoting, two rupees for every hundred each month, is common between people who know each other. If the interest is left unpaid and is itself charged, the true cost is higher than simple interest shows.` },
      { q: 'How do I work simple interest for some months or days?', a: `Use the part of a year. For 6 months halve the yearly interest: ${short(c.v.amount!)} at ${pct(c.v.rate!)} earns ${rs((c.v.amount! * c.v.rate!) / 200)}. For days, multiply the yearly interest by the days and divide by 365: 90 days bring ${rs((c.v.amount! * c.v.rate! * 90) / 36500)}.` },
      { q: 'How much does compound interest add over simple?', a: `On ${short(c.v.amount!)} at ${pct(c.v.rate!)}, ${rs(num(c.fig('At compound')) - num(c.main))} over ${yrs(c.v.years!)}: ${c.fig('At compound')} against ${c.main}. In the first year the two are the same. Over 20 years it is ${c.at({ years: 20 }).fig('At compound')} against ${c.at({ years: 20 }).main}, so the gap is a matter of time.` },
      { q: 'What rate am I paying if I know the interest?', a: `Divide the interest by the sum and the years, then multiply by 100. Paying back ₹1,30,000 on ₹1 lakh after 2 years is ₹30,000 of interest, 15% a year simple. If the loan was repaid in instalments the true rate is far higher, since the sum owed kept falling.` },
    ],
  },
};
