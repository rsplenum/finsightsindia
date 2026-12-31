import { compoundInterest, inflation, purchasingPower } from '../../engine/everyday';
import { an, pct, rs, short, times, yrs } from '../kit/format';
import type { Case, Words } from './types';
import { bars, curve, stacks } from './visuals';

const num = (s: string) => parseFloat(s.replace(/[₹,%]/g, '')) * (/crore/.test(s) ? 1e7 : /lakh/.test(s) ? 1e5 : 1);
const path = (x: Case): [number, number][] => x.r.years!.rows.map((r, i): [number, number] => [i + 1, r.parts.reduce((a, b) => a + b, 0)]);

export const BASICS: Record<string, Words> = {
  'net-worth-calculator': {
    formula: ['Net worth = Total assets − Total liabilities', 'Liquid net worth = Cash + Funds and shares + Gold − Other loans', 'Debt-to-asset ratio = Total liabilities ÷ Total assets'], where: [['Total assets', 'everything you own, at today\'s sale value'], ['Total liabilities', 'every loan and card balance outstanding'], ['Other loans', 'all but the home loan']],
    proof: (c) => `${c.fig('Total assets')} − ${c.fig('Total liabilities')} = ${c.main}`,
    rule: (c) => { const n = c.v, liquid = n.cash! + n.equity! + n.gold!, own = liquid + n.retirement! + n.property!; return bars('How soon each part can be used', [{ name: 'In days: cash, funds, shares, gold', value: liquid, shown: short(liquid), lit: true }, { name: 'In months: real estate', value: n.property!, shown: short(n.property!) }, { name: 'At retirement: EPF, PPF, NPS', value: n.retirement!, shown: short(n.retirement!) }], `${pct((liquid / own) * 100, 0)} of these assets can meet an emergency. Net worth counts all of them, so check the liquid figure too.`); },
    faqs: (c) => [
      { q: 'What should be included in net worth?', a: `Everything you could sell, and everything you owe. Count bank balances, FDs, shares, funds, EPF, PPF, NPS, gold and property, then subtract home, car, personal and education loans and card dues. Leave out future salary, term insurance cover and household goods, which bring in little on sale.` },
      { q: 'Should I include my own house in net worth?', a: `Yes, in total net worth, with its home loan on the other side. It should not be part of what you plan to live on, because you cannot spend it without moving out. Here, the total is ${c.main}, but the liquid figure is ${c.fig('Liquid net worth')}.` },
      { q: 'What is a healthy debt-to-asset ratio?', a: `Lower is safer, and it should fall with age. A young home buyer may be above 50% for a few years, since the loan is new. The example here is ${c.fig('Debt-to-asset')}. Near retirement, aim for a ratio close to zero, because EMIs then come out of savings.` },
      { q: 'How often should I calculate my net worth?', a: `Once or twice a year is enough, on the same date each time. The change matters more than the figure: it shows whether savings and loan repayments are ahead of spending. Use the same method for property and gold each time, or price changes will hide your own progress.` },
      { q: 'How do I value jewellery and old property?', a: `Take gold at its weight and the day's price, without making charges or stones. For property, use recent sales of similar homes nearby, not asking prices, and take off about 2% for brokerage. Enter a lower figure if you are unsure, because a quick sale usually brings less.` },
    ],
  },
  'daily-interest-calculator': {
    formula: ['Interest per day = Principal × Yearly rate ÷ 365', 'Interest for the period = Principal × Yearly rate × Days ÷ 365', 'Compounded daily = Principal × ((1 + Yearly rate ÷ 365)<sup>days</sup> − 1)'], where: [['365', 'or 366, where the lender counts a leap year so'], ['Days', 'from the first day up to the day of repayment']],
    proof: (c) => `${rs(c.v.amount!)} × ${pct(c.v.rate!)} ÷ 365 = ${c.main} per day; for ${c.v.days} days, ${c.fig('Interest for')}`,
    rule: (c) => bars('Interest per day on ₹1 lakh', [8, 12, 18, 24, 36].map((rate) => { const x = c.at({ amount: 100000, rate }); return { name: `${rate}% per year`, value: num(x.main), shown: `${x.main} per day`, lit: rate === c.v.rate }; }), 'For any other principal, multiply by the number of lakhs. Double the rate is double the interest.'),
    faqs: (c) => [
      { q: 'How much is interest per day on ₹1 lakh at 1% per month?', a: `${c.at({ amount: 100000, rate: 12 }).main} per day. 1% per month is 12% per year, and ₹1,00,000 × 12% ÷ 365 gives the daily figure. Lenders often quote 2 rupees per hundred, which is 2% per month or 24% per year: ${c.at({ amount: 100000, rate: 24 }).main} per day on the same amount.` },
      { q: 'Do banks charge loan interest daily or monthly?', a: `Most term loans charge interest once a month on the balance, so paying a few days early in the month may not cut it. Overdrafts, cash credit and many gold loans work on the daily balance: each rupee repaid stops costing you from that day. Your loan agreement says which applies.` },
      { q: 'Should I divide by 365 or 366?', a: `Use 365 unless your agreement says otherwise. Some lenders divide by 366 in a leap year, which lowers the daily figure slightly. On ${short(c.v.amount!)} at ${pct(c.v.rate!)}, it is ${c.at({ method: 1 }).main} per day against ${c.main}. A 360-day year, used in some foreign-currency loans, raises it.` },
      { q: 'Is the last day counted when I repay a loan?', a: `Normally no. Interest runs from the day you receive the money up to the day before you repay. From 1 October to 30 December is therefore ${c.at({ mode: 1 }).fig('Interest for') === c.fig('Interest for') ? 90 : ''} days. A lender that counts both dates charges one more day, or ${c.main} here.` },
      { q: 'How much does daily compounding add?', a: `Little over a few months, and more over years. On ${short(c.v.amount!)} at ${pct(c.v.rate!)}, simple interest for a year is ${c.at({ days: 365 }).fig('Interest for')}, and daily compounding makes it ${c.at({ days: 365, method: 2 }).fig('Interest for')}. The gap grows quickly at high rates, as on unpaid card dues.` },
    ],
  },
  'cagr-calculator': {
    formula: ['CAGR = (Final value ÷ Initial value)<sup>1 ÷ t</sup> − 1'], where: [['Initial value', 'at the start'], ['Final value', 'at the end'], ['t', 'number of years']],
    proof: (c) => `(${rs(c.v.to!)} ÷ ${rs(c.v.from!)})^(1 ÷ ${c.v.years}) − 1 = ${c.main}`,
    rule: (c) => { const g = num(c.main) / 100, y = c.v.years!, s = c.v.from!, a = num(c.fig('Simple average')) / 100; const p = (r: number) => Array.from({ length: y + 1 }, (_, i): [number, number] => [i, compoundInterest(s, r * 100, i).total]); return curve('CAGR vs simple average', [{ label: `At the CAGR, ${c.main}`, points: p(g), lit: true }, { label: `At the simple average, ${pct(a * 100)}`, points: p(a) }], ['Start', `Year ${y}`], short(s * Math.pow(1 + a, y)), `Growth of ${c.main} per year reaches ${short(c.v.to!)}. The simple average overshoots because it ignores compounding.`); },
    faqs: (c) => [
      { q: 'What is CAGR?', a: `CAGR is the steady yearly rate at which an investment grows from its initial value to its final value. ${short(c.v.from!)} growing to ${short(c.v.to!)} in ${yrs(c.v.years!)} is a CAGR of ${c.main}. Actual returns may vary each year, and CAGR does not show those ups and downs.` },
      { q: 'What CAGR is needed to double money in 5 years?', a: `${c.at({ from: 100000, to: 200000, years: 5 }).main} per year. To double in 7 years you need ${c.at({ from: 100000, to: 200000, years: 7 }).main}, and in 10 years ${c.at({ from: 100000, to: 200000, years: 10 }).main}. The amount does not matter: the same rate turns ₹1 lakh into ₹2 lakh and ₹50 lakh into ₹1 crore.` },
      { q: 'Can I use CAGR for a SIP?', a: `No. CAGR works only for one investment at the start and one value at the end. In a SIP you invest every month, so each instalment is invested for a different period. Use XIRR, which considers the date of every instalment. CAGR would show a misleading SIP return.` },
      { q: 'Can CAGR be negative?', a: `Yes, when the final value is below the initial value. ₹1 lakh falling to ₹80,000 in 3 years is a CAGR of ${c.at({ from: 100000, to: 80000, years: 3 }).main}. To recover to ₹1 lakh over the next 3 years, the investment must grow at ${c.at({ from: 80000, to: 100000, years: 3 }).main} per year.` },
    ],
  },
  'compound-interest-calculator': {
    formula: ['Maturity value = P × (1 + r ÷ m)<sup>m × t</sup>', 'Compound interest = Maturity value − P'], where: [['P', 'principal'], ['r', 'yearly interest rate'], ['m', 'compounding periods per year'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} × (1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${c.v.per! * c.v.years!} = ${c.main}`,
    rule: (c) => { const P = c.v.amount!, y = c.v.years! * 2, p = path(c.at({ years: y })); return curve('Simple vs compound interest', [{ label: 'Compound', points: [[0, P], ...p], lit: true }, { label: 'Simple', points: [0, y].map((t): [number, number] => [t, P * (1 + (c.v.rate! * t) / 100)]) }], ['Start', `Year ${y}`], c.at({ years: y }).main, `Both start at ${short(P)} and earn ${pct(c.v.rate!)}. The gap is ${c.fig('Compounding adds')} after ${yrs(c.v.years!)} and ${c.at({ years: y }).fig('Compounding adds')} after ${y}.`); },
    faqs: (c) => [
      { q: 'What is the compound interest on ₹10,000 at 8% for 3 years?', a: `${c.at({ amount: 10000, rate: 8, years: 3 }).fig('Compound interest')} with yearly compounding, so ₹10,000 grows to ${c.at({ amount: 10000, rate: 8, years: 3 }).main}. Simple interest for the same period is ${c.at({ amount: 10000, rate: 8, years: 3 }).fig('Simple interest')}. The difference is small over three years but increases with a longer tenure.` },
      { q: 'Is monthly compounding much better than yearly?', a: `Only slightly. ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.years!)} grows to ${c.main} with yearly compounding and ${c.at({ per: 12 }).main} with monthly compounding. A higher rate makes a bigger difference: at 9% with yearly compounding, it grows to ${c.at({ rate: 9 }).main}.` },
      { q: 'Do banks use compound interest?', a: `On deposits, yes, usually with quarterly compounding. On loans, interest is calculated on the outstanding balance and does not compound as long as you pay every EMI. On an unpaid credit card balance, interest is added to what you owe, so you pay interest on interest.` },
      { q: 'When does the interest exceed the principal?', a: `Once your money doubles, which takes ${c.of('doubling-time-calculator', { rate: c.v.rate! }).main} years at ${pct(c.v.rate!)}. At 6% it takes ${c.of('doubling-time-calculator', { rate: 6 }).main} years, and at 12% ${c.of('doubling-time-calculator', { rate: 12 }).main} years. After that, more than half of the balance is interest.` },
    ],
  },
  'depreciation-calculator': {
    formula: ['SLM depreciation = (Cost − Scrap value) ÷ Useful life', 'WDV depreciation = Book value at start of year × WDV rate'], where: [['SLM', 'straight-line method'], ['WDV', 'written-down value method']],
    proof: (c) => `(${rs(c.v.cost!)} − ${rs(c.v.scrap!)}) ÷ ${c.v.life} = ${c.main} per year (SLM); ${rs(c.v.cost!)} × ${pct(c.v.rate!)} = ${c.fig('WDV in year 1')}`,
    rule: (c) => { const v = Array.from({ length: c.v.life! + 1 }, (_, i): [number, number] => [i, c.v.cost! * Math.pow(1 - c.v.rate! / 100, i)]); return curve('Book value of the asset', [{ label: 'WDV', points: v, lit: true }, { label: 'SLM', points: [[0, c.v.cost!], [c.v.life!, c.v.scrap!]] }], ['New', `Year ${c.v.life}`], short(c.v.cost!), `WDV depreciation is highest in year 1 at ${c.fig('WDV in year 1')}. SLM depreciation is ${c.main} every year.`); },
    faqs: (c) => [
      { q: 'Which method gives higher depreciation in the first year?', a: `Usually the WDV method. On ${short(c.v.cost!)} at ${pct(c.v.rate!)}, it gives ${c.fig('WDV in year 1')} in the first year against ${c.main} under SLM. By year ${c.v.life}, WDV depreciation falls to ${c.fig(`WDV in year ${c.v.life}`)}, while SLM depreciation stays the same every year.` },
      { q: 'Does WDV depreciation ever reach zero?', a: `No. Each year's depreciation is a percentage of the remaining book value, so some value always remains: ${c.fig('End value (WDV)')} after ${yrs(c.v.life!)} here, and ${c.at({ life: 10 }).fig('End value (WDV)')} after 10 years. Under SLM, the book value equals the scrap value at the end of the asset's life.` },
      { q: 'Is depreciation a cash expense?', a: `No. You pay for the asset when you buy it, and depreciation only spreads that cost over its useful life in your accounts. Lenders therefore add it back to profit when they calculate the cash available to repay loans. It still reduces your taxable profit.` },
      { q: 'Which depreciation rate should I use?', a: `It depends on the purpose. Company accounts follow the useful lives in Schedule II of the Companies Act, 2013, while income tax returns use the block rates in the Income-tax Rules. The two can differ for the same asset, so confirm the correct rate with your accountant before filing.` },
    ],
  },
  'discount-calculator': {
    formula: ['Final price = Marked price × (1 − d₁) × (1 − d₂)'], where: [['Marked price', 'before any discount'], ['d₁', 'first discount'], ['d₂', 'additional discount, applied to the reduced price']],
    proof: (c) => `${rs(c.v.price!)} × (1 − ${pct(c.v.off!)}) = ${c.main}`,
    rule: (c) => { const p = c.v.price!, two = c.at({ off: 20, extra: 10 }), flat = c.at({ off: 30, extra: 0 }); return bars('20% + 10% vs a flat 30%', [{ name: 'Marked price', value: p, shown: rs(p) }, { name: 'After 20%', value: num(c.at({ off: 20, extra: 0 }).main), shown: c.at({ off: 20, extra: 0 }).main }, { name: 'Then an extra 10%', value: num(two.main), shown: two.main, lit: true }, { name: 'Flat 30% off', value: num(flat.main), shown: flat.main }], 'The second discount applies to the reduced price, so 20% + 10% is a 28% discount.'); },
    faqs: (c) => [
      { q: 'What is 40% off on ₹2,999?', a: `${c.at({ price: 2999, off: 40, extra: 0 }).main}, a saving of ${c.at({ price: 2999, off: 40, extra: 0 }).fig('You save')}. For a quick estimate, 40% of ₹3,000 is ₹1,200, so you pay about ₹1,800. With an additional 10% card offer, the final price is ${c.at({ price: 2999, off: 40, extra: 10 }).main}.` },
      { q: 'What is the actual discount in buy 2 get 1 free?', a: `About 33%, if you need all three items. Three shirts at ₹1,000 each cost ₹2,000, or ₹667 per shirt. If you need only one, you spend ₹2,000 instead of ₹1,000, so a direct 33% discount on a single shirt is better for you.` },
      { q: 'Is ₹500 off better than 10% off?', a: `It is better if the price is below ₹5,000. Above ₹5,000, 10% off saves more, and at exactly ₹5,000 both are equal. ₹500 off is a discount of about 17% on a ₹3,000 item but only 5% on a ₹10,000 item.` },
      { q: 'Is GST calculated before or after the discount?', a: `After the discount, if the discount is shown on the invoice. A cashback given later does not reduce the GST. The MRP on a product already includes GST, so a percentage discount on the MRP is the same percentage off your final price.` },
    ],
  },
  'doubling-time-calculator': {
    formula: ['Years to double = ln 2 ÷ ln (1 + r)', 'Rule of 72: Years to double ≈ 72 ÷ rate'], where: [['ln', 'natural logarithm'], ['r', 'yearly growth rate']],
    proof: (c) => `0.693147 ÷ ${Math.log(1 + c.v.rate! / 100).toFixed(6)} = ${c.main} years; by the rule of 72, ${c.fig('Rule of 72')}`,
    rule: (c) => bars('Years to double by growth rate', [4, 6, 8, 12].map((r) => { const x = c.at({ rate: r }); return { name: `${r}% per year`, value: num(x.main), shown: `${x.main} years`, lit: r === c.v.rate }; }), 'Doubling the rate roughly halves the time.'),
    faqs: (c) => [
      { q: 'How long does an FD take to double at 7%?', a: `${c.at({ rate: 7 }).main} years with yearly compounding. The rule of 72 estimates ${c.at({ rate: 7 }).fig('Rule of 72')}. With quarterly compounding, which most banks use, it takes a few months less. If you pay tax on the interest every year, it takes longer.` },
      { q: 'What interest rate doubles money in 5 years?', a: `About ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 5 }).main} per year. To double in 7 years you need ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 7 }).main}, and in 10 years ${c.of('cagr-calculator', { from: 100000, to: 200000, years: 10 }).main}. Be careful of any scheme that promises to double your money faster without risk.` },
      { q: 'Can I use the rule of 72 for inflation?', a: `Yes. It estimates how long prices take to double. At 6% inflation, prices double in about ${c.at({ rate: 6 }).fig('Rule of 72')}, so your cash loses half its value in that time. The exact figure is ${c.at({ rate: 6 }).main} years. The rule also works for unpaid debt.` },
      { q: 'How long does it take for money to grow 4 times?', a: `Twice the time it takes to double: ${c.at({ times: 4 }).main} years at ${pct(c.v.rate!)}, compared with ${c.main} to double. Tripling takes ${c.at({ times: 3 }).main} years. Every doubling takes the same time, so most of the growth in a long-term investment comes in the final years.` },
    ],
  },
  'effective-annual-rate-calculator': {
    formula: ['Effective annual rate = (1 + r ÷ m)<sup>m</sup> − 1'], where: [['r', 'quoted yearly rate'], ['m', 'compounding periods per year'], ['r ÷ m', 'rate for one period']],
    proof: (c) => `(1 + ${pct(c.v.rate!)} ÷ ${c.v.per})^${c.v.per} − 1 = ${c.main}`,
    rule: (c) => bars(`${pct(c.v.rate!)} quoted, five ways to add it`, [[1, 'Once a year'], [2, 'Every six months'], [4, 'Every quarter'], [12, 'Every month'], [365, 'Every day']].map(([m, name]) => { const s = m === 1 ? pct(c.v.rate!) : c.at({ per: m as number }).main; return { name: name as string, value: num(s), shown: s, lit: m === c.v.per }; }), 'Most of the gain comes from the first few additions. Every day is hardly more than every month.'),
    faqs: (c) => [
      { q: 'What is the effective annual rate of 3.5% per month?', a: `${c.at({ rate: 42, per: 12 }).main}. The quoted yearly rate is 42% (12 × 3.5%), but unpaid interest is added to the balance every month. This rate is common on credit cards. On ₹1 lakh left unpaid for a year, the interest is ${c.at({ rate: 42, per: 12 }).fig('Interest in one year')}.` },
      { q: 'Is 7% compounded quarterly better than 7.1% yearly?', a: `Yes, slightly. 7% compounded quarterly is an effective ${c.at({ rate: 7, per: 4 }).main} per year, against 7.1% with yearly compounding. Always compare FDs on the effective annual rate, because quoted rates do not show how often the bank compounds interest.` },
      { q: 'Is the effective annual rate the same as APR?', a: `No. The APR in a loan's Key Facts Statement includes fees and charges as well as interest. The effective annual rate considers only the interest rate and how often it compounds. For a loan with a processing fee, the APR is the better measure of cost.` },
      { q: 'Do I pay the effective rate on a home loan?', a: `No, not if you pay every EMI on time. Each EMI covers that month's interest in full, so interest does not compound. At ${pct(c.v.rate!)}, you pay ${pct(c.v.rate! / 12)} per month on the outstanding balance. The effective rate matters if unpaid interest is added to your loan.` },
    ],
  },
  'gst-calculator': {
    formula: ['Price with GST = Price × (1 + g)', 'Price before GST = Bill ÷ (1 + g)'], where: [['g', 'GST rate'], ['bill', 'price including GST']],
    proof: (c) => `${rs(c.v.amount!)} × 1.${c.v.rate} = ${c.main}; in reverse, ${c.main} ÷ 1.${c.v.rate} = ${rs(c.v.amount!)}`,
    rule: (c) => { const g = c.v.rate!; return stacks(`${g}% GST is ${pct((g / (100 + g)) * 100)} of the bill`, [{ name: `Bill of ${c.main}`, parts: [{ value: 100, shown: `${rs(c.v.amount!)} price` }, { value: g, shown: `${c.fig('GST at')} tax` }] }], ['Price before GST', 'GST'], `To remove GST, divide the bill by 1.${g}. Subtracting ${g}% from the bill removes too much.`); },
    faqs: (c) => [
      { q: 'How do I remove 18% GST from ₹1,000?', a: `Divide by 1.18. The price before GST is ${c.at({ mode: 2, amount: 1000, rate: 18 }).main} and the GST is ${c.at({ mode: 2, amount: 1000, rate: 18 }).fig('GST at')}. Do not subtract 18% from ₹1,000. That gives ₹820, which is too low, because GST was calculated on the price before tax.` },
      { q: 'What is the GST on ₹50,000 at 5% and 18%?', a: `At 5%, GST is ${c.at({ amount: 50000, rate: 5 }).fig('GST at')} and the final price is ${c.at({ amount: 50000, rate: 5 }).main}. At 18%, GST is ${c.at({ amount: 50000, rate: 18 }).fig('GST at')} and the final price is ${c.at({ amount: 50000, rate: 18 }).main}. The rate depends on the product or service, so check the rate for your item.` },
      { q: 'Is IGST higher than CGST plus SGST?', a: `No, the total is the same. A sale within the state has ${c.fig('CGST')} of CGST and ${c.fig('SGST')} of SGST here. A sale to another state has ${c.fig('GST at')} of IGST. You pay the same amount, and only the share between the Centre and the states changes.` },
      { q: 'Can a business claim back GST paid on purchases?', a: `Yes, if it is registered under regular GST. It can set off GST paid on purchases against GST collected on sales, called input tax credit, and pay only the difference. It needs a valid tax invoice, and some purchases do not qualify. Unregistered buyers cannot claim it.` },
    ],
  },
  'inflation-calculator': {
    formula: ['Future cost = Cost today × (1 + i)<sup>t</sup>'], where: [['Cost today', 'price of the same thing now'], ['i', 'yearly inflation rate'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} × ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${rs(inflation(c.v.amount!, c.v.rate!, c.v.years!).later)}`,
    rule: (c) => { const p = (r: number) => Array.from({ length: c.v.years! + 1 }, (_, i): [number, number] => [i, inflation(c.v.amount!, r, i).later]); const hi = c.at({ rate: 8 }); return curve(`Future cost at ${pct(c.v.rate!)} vs 8% inflation`, [{ label: `${pct(c.v.rate!)} inflation`, points: p(c.v.rate!), lit: true }, { label: '8% inflation', points: p(8) }], ['Today', `Year ${c.v.years}`], hi.main, `A cost of ${short(c.v.amount!)} today becomes ${c.main} at ${pct(c.v.rate!)} and ${hi.main} at 8%.`); },
    faqs: (c) => [
      { q: 'What will ₹1 lakh be worth after 20 years?', a: `At 6% inflation, ₹1 lakh kept as cash will be worth ${c.of('purchasing-power-calculator', { amount: 100000, rate: 6, years: 20 }).main} in today's money. Something that costs ₹1 lakh now will cost ${c.at({ amount: 100000, rate: 6, years: 20 }).main}. At 4% inflation, it will cost ${c.at({ amount: 100000, rate: 4, years: 20 }).main}.` },
      { q: 'How much will a ₹10 lakh college course cost in 15 years?', a: `${c.at({ amount: 1000000, years: 15 }).main} if fees rise 6% per year, and ${c.at({ amount: 1000000, years: 15, rate: 10 }).main} if they rise 10%. Education and medical costs often rise faster than general inflation, so use a higher rate for these goals than for household expenses.` },
      { q: 'What inflation rate should I use for India?', a: `Use 5% to 6% for long-term planning. The Reserve Bank of India targets 4% consumer inflation, within a range of 2% to 6%, and this calculator starts at the upper end. For a specific goal such as education, use the rate at which that cost has actually been rising.` },
      { q: 'Is a 6% salary hike enough to beat inflation?', a: `Only if inflation is below 6%. At 6% inflation, your salary buys the same as before, with no real increase. Over ${yrs(c.v.years!)} at ${pct(c.v.rate!)} inflation, your salary must grow to ${c.fig('Price increase').replace('×', ' times')} its present level just to maintain your standard of living.` },
    ],
  },
  'percentage-calculator': {
    formula: ['X% of Y = Y × X ÷ 100', 'X as a % of Y = X ÷ Y × 100', '% change = (Y − X) ÷ X × 100'], where: [['X', 'the percentage, or the first value'], ['Y', 'the whole, or the second value']],
    proof: (c) => `${c.v.y!.toLocaleString('en-IN')} × ${c.v.x} ÷ 100 = ${c.main}`,
    rule: () => bars('A 20% decrease needs a 25% increase to recover', [{ name: 'Initial value', value: 100, shown: '100' }, { name: 'After a 20% decrease', value: 80, shown: '80', lit: true }, { name: 'Then a 20% increase', value: 96, shown: '96' }, { name: 'Or a 25% increase', value: 100, shown: '100' }], 'The increase applies to a smaller value, so the percentage must be higher.', { value: 100, shown: 'Initial value' }),
    faqs: (c) => [
      { q: 'What is 15% of 2,400?', a: `${c.at({ ask: 1, x: 15, y: 2400 }).main}. For a quick calculation, 10% of 2,400 is 240 and 5% is half of that, or 120, which add up to 360. You can split most percentages into 10%, 5% and 1% in the same way.` },
      { q: 'How do I calculate my marks percentage?', a: `Divide your marks by the total marks and multiply by 100. For 450 out of 600, 450 ÷ 600 × 100 is ${c.at({ ask: 2, x: 450, y: 600 }).main}. Use the same method for any share, such as the part of your income that goes to rent or EMIs.` },
      { q: 'What is the percentage increase from 80 to 100?', a: `${c.at({ ask: 3, x: 80, y: 100 }).main}, because the increase of 20 is divided by the initial value of 80. The decrease from 100 to 80 is only 20%, because it is divided by 100. Always divide the difference by the value you started from.` },
      { q: 'What is the difference between percentage and percentage points?', a: `An increase from 5% to 6% is one percentage point, but it is ${an(c.at({ ask: 3, x: 5, y: 6 }).main.replace(/^\+/, ''))} increase. News about interest rates usually refers to percentage points. On a loan, a one-point increase in the rate raises your total interest by much more than 1%.` },
    ],
  },
  'present-value-calculator': {
    formula: ['Present value = A ÷ (1 + r)<sup>t</sup>'], where: [['A', 'future amount'], ['r', 'discount rate p.a.'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} ÷ ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${c.main}`,
    rule: (c) => bars(`Present value of ${short(c.v.amount!)}`, [1, 5, 10, 20].map((y) => { const x = c.at({ years: y }); return { name: yrs(y), value: num(x.main), shown: x.main, lit: y === c.v.years }; }), `At a discount rate of ${pct(c.v.rate!)}. The longer you wait, the less the payment is worth today.`),
    faqs: (c) => [
      { q: 'What is ₹1 crore after 20 years worth today?', a: `${c.at({ amount: 10000000, years: 20 }).main} at a discount rate of ${pct(c.v.rate!)}, and ${c.at({ amount: 10000000, years: 20, rate: 6 }).main} at 6%. Use this check for any insurance policy or plan that promises ₹1 crore in the distant future. The amount looks large mainly because the payment is far away.` },
      { q: 'Should I take ₹5 lakh now or ₹10 lakh after 10 years?', a: `At ${pct(c.v.rate!)} per year, take ₹5 lakh now, because ₹10 lakh after 10 years is worth ${c.at({ amount: 1000000, years: 10, rate: c.v.rate! }).main} today. If you can earn only 6%, it is worth ${c.at({ amount: 1000000, years: 10, rate: 6 }).main}, so waiting is better if the payment is certain.` },
      { q: 'What discount rate should I use for present value?', a: `Use the after-tax return you could earn on an investment of similar risk. A higher rate gives a lower present value: ${short(c.v.amount!)} after ${yrs(c.v.years!)} is worth ${c.at({ rate: 6 }).main} at 6%, ${c.main} at ${pct(c.v.rate!)} and ${c.at({ rate: 12 }).main} at 12%.` },
      { q: 'What is the present value of a ₹1 lakh yearly pension?', a: `Over 20 years, it is ${c.at({ amount: 100000, years: 20, kind: 2 }).main} at ${pct(c.v.rate!)}, although the total payments are ₹20 lakh. Choose "Every year" as the payment type to calculate it. If you are offered a lump sum instead of the pension, compare it with this present value.` },
    ],
  },
  'profit-margin-calculator': {
    formula: ['Margin = (Price − Cost) ÷ Price', 'Markup = (Price − Cost) ÷ Cost', 'Price for a target margin = Cost ÷ (1 − margin)'], where: [['Price', 'selling price before GST'], ['Cost', 'cost of the item']],
    proof: (c) => `(${rs(c.v.price!)} − ${rs(c.v.cost!)}) ÷ ${rs(c.v.price!)} = ${c.main}; ÷ ${rs(c.v.cost!)} = ${c.fig('Markup')}`,
    rule: (c) => bars(`Effect of a discount on ${an(c.main)} margin`, [0, 5, 10, 20].map((d) => { const p = c.v.price! * (1 - d / 100), left = Math.max(0, p - c.v.cost!); return { name: d ? `${d}% off` : 'Full price', value: left, shown: left ? `${rs(left)} profit` : 'No profit', lit: d === 10 }; }), `For an item with a cost of ${rs(c.v.cost!)} and a price of ${rs(c.v.price!)}. Every rupee of discount comes out of your profit.`),
    faqs: (c) => [
      { q: 'What selling price gives a 40% margin on a ₹600 cost?', a: `${c.at({ cost: 600, price: 1000, target: 40 }).fig('Price for 40%')}, which is ₹600 ÷ (1 − 40%). A common mistake is to add 40% to the cost instead. That gives a price of ₹840, which is a margin of only ${c.at({ cost: 600, price: 840 }).main}.` },
      { q: 'What is the margin on a 50% markup?', a: `${c.at({ cost: 100, price: 150 }).main}. An item bought at ₹100 and sold at ₹150 earns ₹50, which is 50% of the cost but one-third of the price. A 25% markup is ${an(c.at({ cost: 100, price: 125 }).main)} margin, and a 100% markup is ${an(c.at({ cost: 100, price: 200 }).main)} margin.` },
      { q: 'How much more must I sell after giving a 10% discount?', a: `Twice as much to earn the same profit, at ${an(c.main)} margin. Each item earns ${c.fig('Profit')} at full price but only ${rs(c.v.price! * 0.9 - c.v.cost!)} after a 10% discount. The lower your margin, the more you must sell to recover the cost of a discount.` },
      { q: 'Should I include GST in the profit margin?', a: `No. GST belongs to the government and is not your income, so use the price before GST. If you claim input tax credit, exclude GST from the cost as well. For a price that includes GST, first remove the tax with the <a href="/gst-calculator/">GST calculator</a>.` },
    ],
  },
  'purchasing-power-calculator': {
    formula: ['Future amount = P × (1 + r)<sup>t</sup>', 'Buying power today = Future amount ÷ (1 + i)<sup>t</sup>'], where: [['P', 'starting amount'], ['r', 'yearly return after tax'], ['i', 'yearly inflation rate'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} (at ${pct(c.v.earn!)} return) ÷ ${(1 + c.v.rate! / 100).toFixed(2)}^${c.v.years} = ${c.main}`,
    rule: (c) => bars(`Value of ${short(c.v.amount!)} in cash over time`, [0, 5, 10, 20, 30].map((y) => { const s = y ? c.at({ years: y }).main : rs(c.v.amount!); return { name: y ? `After ${y} years` : 'Today', value: num(s), shown: s, lit: y === c.v.years }; }), `In today's money at ${pct(c.v.rate!)} inflation. The value halves every ${c.fig('Value halves')}.`),
    faqs: (c) => [
      { q: 'What is ₹100 from 20 years ago worth today?', a: `About ${rs(inflation(100, 6, 20).later)}, if inflation averaged 6% per year. That means you need this amount today to buy what ₹100 bought 20 years ago. For an exact figure, use the Consumer Price Index for the actual years.` },
      { q: 'What return keeps my purchasing power the same?', a: `More than the inflation rate, after tax. At ${pct(c.v.rate!)} inflation and ${an(pct(c.v.rate!))} after-tax return, ${short(c.v.amount!)} keeps its value. At a 4% return, it is worth ${c.at({ earn: 4 }).main} in today's money after ${yrs(c.v.years!)}. A fully taxable FD needs a higher rate to break even.` },
      { q: 'How much value does cash at home lose?', a: `At ${pct(c.v.rate!)} inflation, ${short(c.v.amount!)} kept at home is worth ${c.at({ years: 5 }).main} after 5 years and ${c.at({ years: 10 }).main} after 10 years, in today's money. Keep enough cash for emergencies, and put the rest where it earns a return.` },
      { q: 'What is the difference between inflation and purchasing power?', a: `Inflation measures how much prices rise, while purchasing power measures how much your money can buy. The percentages are different. After ${yrs(c.v.years!)}, prices are ${times(purchasingPower(c.v.amount!, c.v.rate!, c.v.years!).prices)} today's level, but purchasing power falls by ${c.fig('Purchasing power lost')}. It can never fall by more than 100%.` },
    ],
  },
  'salary-hike-calculator': {
    formula: ['Hike % = (New salary − Current salary) ÷ Current salary × 100', 'New salary = Current salary × (1 + hike %)'], where: [['Current salary', 'pay before the hike'], ['New salary', 'pay after it; compare CTC with CTC, or in-hand with in-hand']],
    proof: (c) => `(${rs(c.v.next!)} − ${rs(c.v.old!)}) ÷ ${rs(c.v.old!)} = ${c.main}`,
    rule: (c) => bars(`Real hike after ${pct(c.v.prices!)} inflation`, [5, 10, 15, 20].map((h) => { const x = c.at({ next: (c.v.old! * (100 + h)) / 100 }); return { name: `${h}% hike`, value: h, shown: h === c.v.prices ? 'No real increase' : x.fig('Real hike'), lit: h === num(c.main) }; }), 'The figure beside each bar is the increase in your purchasing power.', { value: c.v.prices!, shown: `Inflation, ${pct(c.v.prices!)}` }),
    faqs: (c) => [
      { q: 'What is a 30% hike on ₹50,000 per month?', a: `${c.at({ old: 50000, hike: 30 }).fig('Pay at 30%')} per month before tax, an increase of ₹15,000. On a CTC of ₹6 lakh, a 30% hike gives ₹7.8 lakh. Your in-hand salary usually rises by a smaller percentage, because PF and income tax also increase.` },
      { q: 'Is a salary hike calculated on CTC or in-hand salary?', a: `On CTC, in almost all companies. A 20% hike in CTC usually gives a smaller increase in your bank account, because PF rises with basic pay and part of the increase may be taxed. Compare job offers on monthly in-hand salary under the same tax regime.` },
      { q: 'Do two 10% hikes equal a 20% hike?', a: `No, they equal 21%. The second hike applies to a higher salary: ₹50,000 becomes ${c.at({ old: 50000, hike: 10 }).fig('Pay at 10%')} after the first hike and ₹60,500 after the second. That is ${c.at({ old: 50000, next: 60500 }).main} more than your original salary.` },
      { q: 'How much hike should I ask for when changing jobs?', a: `Ask for enough to cover inflation and whatever you lose by leaving. This includes any bonus due, gratuity if you leave before five years, and higher commuting or relocation costs. At ${pct(c.v.prices!)} inflation, the first ${pct(c.v.prices!)} of a hike only maintains your current purchasing power.` },
    ],
  },
  'simple-interest-calculator': {
    formula: ['Simple interest = P × r × t ÷ 100', 'Total amount = P + Simple interest'], where: [['P', 'principal'], ['r', 'yearly interest rate (%)'], ['t', 'years']],
    proof: (c) => `${rs(c.v.amount!)} × ${c.v.rate} × ${c.v.years} ÷ 100 = ${c.main}`,
    rule: (c) => bars('Simple interest over time', [1, 2, 3, 4, 5].map((y) => { const x = c.at({ years: y }); return { name: `After ${yrs(y)}`, value: num(x.main), shown: x.main, lit: y === c.v.years }; }), `On ${short(c.v.amount!)} at ${pct(c.v.rate!)}, interest is ${c.fig('Annual interest')} every year.`),
    faqs: (c) => [
      { q: 'What is the interest on ₹50,000 at 2% per month for a year?', a: `${c.at({ amount: 50000, rate: 24, years: 1 }).main}. A rate of 2% per month, often called ₹2 per ₹100, is 24% per year. If unpaid interest is added to the loan and charged again, you pay more than this simple interest amount.` },
      { q: 'How do I calculate simple interest for months or days?', a: `Use a fraction of the year. For 6 months, ${short(c.v.amount!)} at ${pct(c.v.rate!)} earns ${rs((c.v.amount! * c.v.rate!) / 200)}, which is half the yearly interest. For days, multiply the yearly interest by the number of days and divide by 365. For 90 days, the interest is ${rs((c.v.amount! * c.v.rate! * 90) / 36500)}.` },
      { q: 'How much more is compound interest than simple interest?', a: `On ${short(c.v.amount!)} at ${pct(c.v.rate!)} for ${yrs(c.v.years!)}, compound interest is ${c.fig('Compound interest')} and simple interest is ${c.main}, a difference of ${rs(num(c.fig('Compound interest')) - num(c.main))}. Both are equal in the first year. Over 20 years, they are ${c.at({ years: 20 }).fig('Compound interest')} and ${c.at({ years: 20 }).main}.` },
      { q: 'How do I find the interest rate from the interest paid?', a: `Divide the interest by the principal and the number of years, then multiply by 100. If you repay ₹1,30,000 on a ₹1 lakh loan after 2 years, the interest is ₹30,000, or 15% per year. If you repaid in EMIs, the actual rate is much higher.` },
    ],
  },
};
