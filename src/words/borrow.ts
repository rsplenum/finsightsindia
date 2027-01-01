/** The words under the pages on how much one can borrow and what it costs: gold, personal, car and property loans, a transfer, the APR and a one-year DSCR. */
import { BANDS, GOLD } from '../../engine/gold-loan';
import { LENDING, carLoan } from '../../engine/borrowing';
import { aprOf } from '../../engine/apr';
import { transferPlan } from '../../engine/loan-transfer';
import { READING } from '../../engine/dscr';
import { an, pct, rs, short, span, yrs } from '../kit/format';
import type { Words } from './types';
import { freedBy } from '../../engine/working-capital';
import { bands, bars, curve, stacks, timeline } from './visuals';

const FOIR_WORDS = ['Available EMI capacity = Income × FOIR − Existing EMIs', 'Loan = EMI × ((1 + r)<sup>n</sup> − 1) ÷ (r × (1 + r)<sup>n</sup>)'];
const FOIR_WHERE: [string, string][] = [['FOIR', 'share of income a lender lets all EMIs take'], ['r', 'monthly rate (annual rate ÷ 12)'], ['n', 'number of months']];
const loanOf = (c: { r: { split?: { value: number }[] } }) => c.r.split![0]!.value;
/** RBI's own worked example of the APR in a Key Facts Statement. */
const RBI_CASE = aprOf({ amount: 20000, ratePct: 15, months: 24, feePct: 0, fee: 400, gstPct: 0, other: 0 })!;

export const BORROW: Record<string, Words> = {
  'gold-loan-calculator': {
    formula: ['Gold value = Net weight × 24K price × Purity ÷ 24', 'Maximum loan = Gold value × RBI LTV limit', 'Repaid at maturity: Loan = Limit ÷ (1 + r × t)'],
    where: [['Purity', 'karat of the gold: 22 for 22K'], ['LTV', 'loan as a share of the gold value'], ['r × t', 'yearly rate × years to maturity']],
    proof: (c) => `${c.v.grams} g × ${rs(c.v.price!)} × ${c.v.karat} ÷ 24 × ${c.fig('RBI LTV')} = ${rs(loanOf(c))}`,
    rule: (c) => { const loan = loanOf(c); return bands('RBI LTV limit by loan size', BANDS.map((b, i) => ({ says: `${b.pct}%`, to: b.upTo ?? 2000000, name: b.upTo ? (i ? `to ${short(b.upTo)}` : `Loan up to ${short(b.upTo)}`) : `Above ${short(BANDS[i - 1]!.upTo!)}` })), 'The limit falls as the loan grows. For a loan repaid at maturity, it applies to principal and interest together.', { from: 'split:0', at: loan, label: short(loan) }); },
    faqs: (c) => [
      { q: 'How much gold loan can I get per gram?', a: `On 22K gold, ${c.at({ grams: 10 }).fig('Loan per gram')} per gram for a small loan at 85% LTV, and ${c.at({ grams: 100 }).fig('Loan per gram')} per gram above ${short(500000)} at 75%. These use 24K gold at ${rs(c.v.price!)} per gram. The figure moves with the day's gold price and the purity your lender finds.` },
      { q: 'Why does a bullet gold loan give me less money?', a: `RBI applies the limit to what you owe at maturity, including interest. The lender therefore lends less at the start, so that the interest also fits within the limit. On ${c.v.grams} g of ${c.v.karat}K gold, repaying at maturity gives ${c.at({ repay: 2 }).main}, against ${c.main} with monthly EMIs. The loan can run for ${GOLD.bullet.months} months at most.` },
      { q: 'Does a gold loan need income proof?', a: `Not by RBI's rule for a total of up to ${short(GOLD.assessment.above)}. Above that, the lender must assess your repayment capacity in detail, so expect to show income or bank statements. For a loan repaid at maturity, the total counted includes the interest due at the end.` },
      { q: 'Can I pledge gold coins, bars or gold ETFs?', a: `Coins, yes, up to ${GOLD.weight.coins} g for each borrower. Jewellery and ornaments are accepted up to 1 kg. Bars, bullion, and units of gold ETFs or gold mutual funds are not. RBI also bars a loan taken to buy gold in any form, or to buy those units.` },
      { q: 'Is the stone in my necklace counted?', a: `No. RBI allows only the value of the gold itself, so stones, gems, making charges and GST are left out. A 60 g necklace holding 10 g of stones is valued as ${c.v.grams} g of gold. Ask for the assay certificate, which shows gross weight, net weight and purity.` },
    ],
  },
  'home-loan-balance-transfer-calculator': {
    formula: ['Net savings = Interest with current lender − Interest with new lender − Switching costs', 'Break-even month = the first month when savings so far ≥ Switching costs'],
    where: [['Interest', 'still to be paid on the outstanding loan'], ['Switching costs', 'processing fee, legal, valuation, MODT and stamp duty']],
    proof: (c) => { const t = plan(c.v); return `${rs(t.old.interest)} − ${rs(t.interest)} − ${rs(c.v.fees!)} = ${rs(t.net)}`; },
    rule: (c) => {
      const t = plan(c.v), last = Math.min(t.sofar.length, Math.max(24, Math.ceil((t.evenAt ?? 12) * 2 / 12) * 12)), points = Array.from({ length: last + 1 }, (_, m): [number, number] => [m, m ? t.sofar[m - 1]! : 0]);
      return curve('Savings so far vs switching costs', [{ label: 'Savings so far', points, lit: true }, { label: `Switching costs, ${rs(c.v.fees!)}`, points: [[0, c.v.fees!], [last, c.v.fees!]] }], ['Transfer', ...(t.evenAt ? [`Break-even: month ${t.evenAt}`] : []), `Month ${last}`], short(Math.max(points.at(-1)![1], c.v.fees!)), `The lines cross in month ${t.evenAt}. Until then, the transfer has cost more than it has saved.`);
    },
    faqs: (c) => [
      { q: 'Is a home loan balance transfer worth it for 0.5% less?', a: `Usually yes, on a large loan with many years left. Going from ${pct(c.v.old!)} to ${pct(c.v.old! - 0.5)} on ${short(c.v.owed!)} with ${span(c.v.left!)} left saves ${c.at({ next: c.v.old! - 0.5 }).main} after ${rs(c.v.fees!)} of costs. With 5 years left, the same cut saves only ${c.at({ next: c.v.old! - 0.5, left: 60 }).main}.` },
      { q: 'What does it cost to transfer a home loan?', a: 'You pay the new lender a processing fee with GST, legal and valuation charges, and stamp duty on the new mortgage or MODT, which varies by state. The old lender may charge for documents. For foreclosure charges, see the rule on the <a href="/loan-prepayment-calculator/">loan prepayment calculator</a>.' },
      { q: 'Should I lower the EMI or keep it after a transfer?', a: `Keep the EMI if you can afford it. Here, keeping it saves ${c.at({ keep: 1 }).main} after costs and ends the loan ${c.at({ keep: 1 }).fig('Loan ends sooner')} sooner, against ${c.main} with a lower EMI. A lower EMI is the better choice when your monthly budget is tight.` },
      { q: 'Should I ask my own bank for a lower rate first?', a: `Yes. Many banks cut the rate on an existing loan for a conversion fee, with no new mortgage or valuation. If your bank matches ${pct(c.v.next!)} for ₹5,000, you save ${c.at({ fees: 5000 }).main}, more than the ${c.main} from switching. Take the new lender's offer letter with you.` },
      { q: 'When is it too late to transfer a home loan?', a: `When the interest saved is less than the switching costs. Most interest is paid in the early years, so the gain shrinks as the loan ages. On ${short(c.v.owed!)}, the same rate cut saves ${c.main} with ${span(c.v.left!)} left, but only ${c.at({ left: 24 }).main} with 2 years left.` },
    ],
  },
  'personal-loan-eligibility-calculator': {
    formula: FOIR_WORDS, where: FOIR_WHERE,
    proof: (c) => `${rs(c.v.salary!)} × ${pct(c.v.foir!)} − ${rs(c.v.other!)} = ${rs((c.v.salary! * c.v.foir!) / 100 - c.v.other!)} per month, which repays ${rs(loanOf(c))} over ${c.v.years! * 12} months`,
    rule: (c) => bars('How existing EMIs reduce the loan', [0, 5000, 10000, 20000].map((other) => { const x = c.at({ other }); return { name: other ? `${rs(other)} of EMIs` : 'No existing EMI', value: loanOf(x), shown: x.main, lit: other === c.v.other }; }), `On ${rs(c.v.salary!)} per month at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}. Each ₹1,000 of existing EMI reduces the loan by ${c.fig('Loan per')}.`),
    faqs: (c) => [
      { q: 'How much personal loan can I get on a ₹50,000 salary?', a: `Up to ${c.at({ salary: 50000 }).main} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}, if you have no other EMIs and the lender allows ${pct(c.v.foir!)} of income for EMIs. With a ₹10,000 car EMI, it falls to ${c.at({ salary: 50000, other: 10000 }).main}. Many lenders also set a ceiling of their own.` },
      { q: 'What is a good FOIR for a personal loan?', a: `At or below ${LENDING.foir.personal.value}% is widely accepted, and below 40% is comfortable. RBI fixes ${an(LENDING.household.pct)}% limit only for microfinance loans to households earning up to ${short(LENDING.household.income)} per year. For other personal loans, each lender decides its own share, often higher for larger salaries.` },
      { q: 'Does a longer tenure increase my eligibility?', a: `Yes, because the same EMI repays a larger loan over more months. On ${rs(c.v.salary!)} per month, the limit is ${c.at({ years: 3 }).main} over 3 years and ${c.at({ years: 7 }).main} over 7. The extra time is costly: total interest rises from ${c.at({ years: 3 }).fig('Total interest')} to ${c.at({ years: 7 }).fig('Total interest')}.` },
      { q: 'Do credit card dues count as an existing EMI?', a: 'Yes, in most cases. Lenders count card EMIs in full, and many count about 5% of the outstanding card balance as a monthly payment. Clearing a card before you apply can raise the loan you qualify for. Enter the monthly amount under existing EMIs.' },
      { q: 'What must a lender tell me before I sign?', a: 'A Key Facts Statement, which RBI requires for every new personal loan. It shows the APR, every fee, the EMI and the repayment schedule on one sheet. A charge missing from it cannot be collected later without your clear consent. Compare lenders on the APR, not the interest rate.' },
    ],
  },
  'car-loan-eligibility-calculator': {
    formula: ['Loan required = On-road price − Down payment', 'Eligible loan = Lower of (Income limit, On-road price × LTV)', 'Income limit = Loan that (Income × FOIR − Existing EMIs) can repay'],
    where: [['On-road price', 'ex-showroom price, registration, road tax and insurance'], ['LTV', 'share of the price the lender finances'], ['FOIR', 'share of income a lender lets all EMIs take'], ['Existing EMIs', 'every EMI you pay now']],
    proof: (c) => `Lower of ${incomeLimit(c)} on income and ${rs(Math.floor((c.v.price! * c.v.ltv!) / 100))} on the price = ${rs(Number(limits(c).eligible))}`,
    rule: (c) => stacks('Who pays for the car', [100000, 180000, 300000, 500000].map((cash) => { const x = c.at({ cash }), s = x.r.split!; return { name: `${short(cash)} down payment`, parts: [0, 1, 2].map((i) => ({ value: s[i]?.value ?? 0, shown: s[i] ? s[i]!.shown : 'No gap' })) }; }), ['Loan', 'Down payment', 'Shortfall'], `For ${an(short(c.v.price!))} car on ${rs(c.v.salary!)} per month. The lender finances ${pct(c.v.ltv!)} of the price at most.`),
    faqs: (c) => [
      { q: 'How much down payment is needed for a ₹10 lakh car?', a: `At least ${short(1000000 * (1 - c.v.ltv! / 100))} if the lender finances ${pct(c.v.ltv!)} of the on-road price. The remaining ${short(1000000 * c.v.ltv! / 100)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} is an EMI of ${c.at({ price: 1000000, cash: 150000 }).fig('EMI')}. A lender that finances the ex-showroom price asks for more.` },
      { q: 'What car can I afford on a ₹50,000 salary?', a: `With ${short(200000)} in hand and no other EMIs, a car of about ${short(budget(c, 50000))} on-road at ${pct(c.v.rate!)} over ${yrs(c.v.years!)}. That uses half of your salary for the EMI. Fuel, insurance, service and parking come on top, so a lower-priced car is safer.` },
      { q: 'Can I get 100% finance on a car?', a: 'Some lenders offer 100% of the ex-showroom price to borrowers with strong credit. Registration, road tax and insurance are still yours to pay, so it is rarely 100% of the on-road price. The EMI is also higher, and the loan may exceed the car\'s resale value for years.' },
      { q: 'Is a 7-year car loan better than a 5-year loan?', a: `Only if you need the lower EMI. On ${an(short(1000000))} loan, 7 years cuts the EMI from ${c.of('car-loan-emi-calculator', { price: 1200000, down: 200000, rate: c.v.rate!, years: 5 }).main} to ${c.of('car-loan-emi-calculator', { price: 1200000, down: 200000, rate: c.v.rate!, years: 7 }).main}, but you pay two more years of interest while the car loses value.` },
      { q: 'Does an existing home loan reduce car loan eligibility?', a: `Yes. The lender deducts the home loan EMI before it fixes the new one. On ${rs(c.v.salary!)} per month, an existing EMI of ₹20,000 brings the car loan down to ${c.at({ other: 20000 }).main}. A co-applicant's income can restore it.` },
    ],
  },
  'loan-against-property-calculator': {
    formula: ['Property limit = Market value × LTV', 'Income limit = Loan that (Income × FOIR − Existing EMIs) can repay', 'Eligible loan = Lower of the two'],
    where: [['LTV', 'loan-to-value ratio the lender allows'], ['FOIR', 'share of income a lender lets all EMIs take']],
    proof: (c) => `${rs(c.v.value!)} × ${pct(LENDING.propertyLtv.home)} = ${rs((c.v.value! * LENDING.propertyLtv.home) / 100)}; ${rs((c.v.income! * c.v.foir!) / 100)} per month repays ${c.fig('Income limit')}. The lower is ${c.main}`,
    rule: (c) => bars(`Loan on ${an(short(c.v.value!))} property by type`, [['Residential plot', 2], ['Home', 0], ['Commercial property', 1]].map(([name, kind]) => { const x = c.at({ kind: kind as number, income: 1000000 }), l = LENDING.propertyLtv; return { name: `${name}, ${[l.home, l.shop, l.plot][kind as number]}%`, value: loanOf(x), shown: x.main, lit: kind === c.v.kind }; }), 'What the property alone supports, with enough income for the EMI. The LTV figures are typical, and lenders differ.'),
    faqs: (c) => [
      { q: 'How much loan can I get against a ₹50 lakh house?', a: `About ${c.at({ value: 5000000 }).main} at ${LENDING.propertyLtv.home}% LTV, if your income supports the EMI of ${c.at({ value: 5000000 }).fig('Monthly EMI')} over ${yrs(c.v.years!)}. Against a shop or office of the same value, expect about ${c.at({ value: 5000000, kind: 1 }).main}. The lender's own valuer fixes the value used.` },
      { q: 'Is there an RBI limit on a loan against property?', a: 'RBI does not set one LTV figure for these loans. Each bank must have a policy, approved by its board, on margins, security and repayment for real estate loans. That is why offers differ. The RBI limits of 75% to 90% apply to housing loans.' },
      { q: 'Can I get a loan to buy a plot?', a: `Yes, if you declare that you will build a house on it. RBI allows banks to finance a residential plot on that condition, within the period the bank sets. Many lend about ${LENDING.propertyLtv.plot}% of the value. If you do not build in time, the bank may charge a higher rate.` },
      { q: 'Loan against property or personal loan: which is cheaper?', a: `A loan against property usually has a lower rate and a longer tenure, because the property secures it. ${short(1000000)} at ${pct(c.v.rate!)} over ${yrs(c.v.years!)} is an EMI of ${c.of('emi-calculator', { amount: 1000000, rate: c.v.rate!, years: c.v.years! }).main}. The risk is larger too: if you default, the lender can sell the property.` },
      { q: 'Can I use a rented-out property?', a: 'Yes. Lenders accept a self-occupied, rented or vacant property with a clear title, though a tenant with long-term rights can reduce the value. Rent may be added to your income, often in part. Add the share your lender counts to net monthly income.' },
    ],
  },
  'apr-calculator': {
    formula: ['Net money received = Σ EMI ÷ (1 + i)<sup>k</sup>, for k = 1 to n', 'APR = i × 12'],
    where: [['EMI', 'on the full loan amount'], ['i', 'the one monthly rate that makes both sides equal'], ['n', 'number of months'], ['k', 'the month of each EMI']],
    proof: (c) => `${rs(loan(c) - charges(c))} = ${c.v.years! * 12} EMIs discounted at ${(parseFloat(c.main) / 12).toFixed(4)}% per month; × 12 = ${c.main}`,
    rule: (c) => bars('The shorter the loan, the more a fee costs', [1, 2, 3, 5, 7].map((years) => { const x = c.at({ years }); return { name: yrs(years), value: parseFloat(x.main), shown: `${x.main} APR`, lit: years === c.v.years }; }), `Every bar has the same ${pct(c.v.rate!)} rate and ${pct(c.v.fee!)} fee with GST. Over a short loan, the fee is spread over fewer months.`),
    faqs: (c) => [
      { q: 'What is the difference between interest rate and APR?', a: `The interest rate covers interest alone. APR adds the processing fee, GST and other charges, and shows them as one yearly rate. Here ${pct(c.v.rate!)} becomes ${c.main}. When two lenders quote the same rate, the one with the lower APR is cheaper for the same amount and tenure.` },
      { q: 'What is APR in the Key Facts Statement?', a: `It is the all-inclusive yearly cost that RBI requires on every new retail and MSME term loan. In RBI's own example, a ₹20,000 loan at 15% over 24 months with ₹400 of charges has an APR of ${RBI_CASE.aprPct.toFixed(2)}%. Charges missing from the statement cannot be collected without your consent.` },
      { q: 'Does APR include insurance and GST?', a: 'Yes. RBI\'s rule counts charges the lender collects for others, such as insurance and legal charges, as part of the APR. The page adds GST on the processing fee for you. Enter insurance and valuation under More options, at the amount billed.' },
      { q: 'Is a loan with a lower rate and a higher fee cheaper?', a: `It depends on the tenure. On ${short(c.v.amount!)}, 10% with a 3% fee is ${c.at({ rate: 10, fee: 3, years: 1 }).main} APR over 1 year, costlier than 11.5% with no fee. Over 5 years it is ${c.at({ rate: 10, fee: 3, years: 5 }).main}, which is cheaper. Compare the APR for your own tenure.` },
      { q: 'What if I close the loan early?', a: `Your real cost goes above the APR, because the fee is already paid and is spread over fewer months. ${an(pct(c.v.fee!), 'A')} fee on a loan closed after 1 year costs about as much as a 1-year loan: ${c.at({ years: 1 }).main}. Ask about foreclosure charges as well.` },
    ],
  },
  'loan-offer-comparison-calculator': {
    formula: ['Fees with GST = Processing fee + 18% GST on it + Other charges', 'Total cost of credit = Total interest + Fees with GST', 'Loan − Fees with GST = Σ EMI ÷ (1 + i)<sup>k</sup>, and APR = i × 12'],
    where: [['Other charges', 'legal, valuation and insurance, as billed'], ['i', 'the one monthly rate that makes both sides equal'], ['k', 'the month of each EMI, from 1 to the last']],
    proof: (c) => { const [a, b] = [offerLine(c, 0), offerLine(c, 1)]; return `Offer B ${b} − Offer ${an(a, 'A')} = ${c.fig('Saved')} saved with ${c.main}`; },
    rule: (c) => { const w = c.r.working.at(-1)!, even = c.fig('Break-even'), k = Number(/\d+/.exec(w.lines[0]!.note!)![0]); return timeline('When Offer A becomes cheaper', c.v.years! * 12, [
      { at: 0, when: 'Day one', says: `Offer A costs ${w.lines[3]!.value} more in charges` }, { at: k, when: even, says: 'Interest saved equals this', lit: true }, { at: c.v.years! * 12, when: yrs(c.v.years!), says: `Offer A has saved ${c.fig('Saved')}` },
    ], 'Until the middle mark, the extra charges on Offer A are more than the interest it has saved. If you close the loan before then, Offer B costs less.'); },
    faqs: (c) => { const five = c.at({ years: 5 }); return [
      { q: 'Should I choose the loan with the lower interest rate?', a: `Yes, if the interest you save is more than the extra charges. On ${short(c.v.amount!)} over ${yrs(c.v.years!)}, ${pct(c.v.rateA!)} with ${offerFees(c, 0)} of charges costs ${c.fig('Saved')} less than ${pct(c.v.rateB!)} with ${offerFees(c, 1)}. If the same loan is taken for 5 years instead, ${five.main} is cheaper by ${five.fig('Saved')}.` },
      { q: 'How do I compare loans if I plan to close early?', a: `Compare what each has cost by the month you expect to close: its charges, plus the interest paid until then. In the example, the lower rate needs ${c.fig('Break-even')} to recover its extra charges. Banks cannot charge an individual for closing a floating-rate home loan early, so no closing charge needs to be added.` },
      { q: 'How much GST is added to a loan processing fee?', a: `GST is added at 18% of the fee. A 0.5% fee on ${short(c.v.amount!)} is ${rs(c.v.amount! * 0.005)}, and GST makes it ${rs(c.v.amount! * 0.005 * 1.18)}. Lenders often quote the fee as "plus GST", so ask for the full amount in rupees and check it against the Key Facts Statement.` },
      { q: 'Is loan insurance counted when comparing offers?', a: 'Yes. RBI counts insurance the lender collects for an insurer as part of the APR. Enter the premium under other charges for the offer that asks for it. From 1 January 2027, a lender cannot insist on a policy from the insurer it works with. If it needs cover for the loan, you can buy that from any provider. A separate policy may cost less, and it stays with you if you move the loan.' },
      { q: 'What if one offer has a lower APR but a higher total cost?', a: 'This happens when the tenures differ. A longer loan can charge less per year and still cost more in all, because interest runs for more years. The longer loan has the smaller EMI, so take it if you cannot afford the larger one. If you may close early, compare the interest and charges up to that month.' },
    ]; },
  },
  'working-capital-calculator': {
    formula: ['Cash conversion cycle = Inventory days + Debtor days − Creditor days', 'Net working capital = Inventory + Receivables − Payables', 'Each part = Yearly amount ÷ 365 × Days'],
    where: [['Inventory, payables', 'calculated on the yearly cost of goods sold'], ['Receivables', 'calculated on yearly sales'], ['Payables', 'what you owe suppliers']],
    proof: (c) => { const l = c.r.working[1]!.lines; return `${l[0]!.value} + ${l[1]!.value} − ${l[2]!.value} = ${c.main}`; },
    rule: (c) => { const { stock, debtors, creditors } = c.v as Record<string, number>, end = Math.max(1, stock! + debtors!, creditors!); return timeline('Cash conversion cycle by day', end, [
      { at: 0, when: 'Day 0', says: 'Stock arrives on credit' }, { at: creditors!, when: `Day ${creditors}`, says: 'You pay the supplier', lit: true }, { at: stock!, when: `Day ${stock}`, says: 'Stock is sold on credit' }, { at: stock! + debtors!, when: `Day ${stock! + debtors!}`, says: 'The customer pays', lit: true },
    ].sort((a, b) => a.at - b.at), `From paying the supplier to being paid is ${c.fig('Cash conversion')}. That gap has to be funded by the owner or a bank.`); },
    faqs: (c) => { const up = c.at({ sales: c.v.sales! * 1.2, cogs: c.v.cogs! * 1.2 }), gross = c.v.sales! - c.v.cogs!; return [
      { q: 'What is a good cash conversion cycle?', a: 'There is no single figure for all businesses. Compare your cycle with your own last year and with others in the same trade. A grocery shop that sells for cash can have a negative cycle, while an exporter may wait more than 100 days. If your days are rising, check whether stock or collections are the cause.' },
      { q: 'What does a negative cash conversion cycle mean?', a: 'Your customers pay before your suppliers must be paid, so supplier credit funds your stock. It is common in cash retail and in work paid for in advance. If sales fall, you must pay earlier supplier bills from lower sales, so keep some cash in reserve.' },
      { q: 'Why does a profitable business run out of cash?', a: `Higher sales need more stock and create more unpaid bills before the extra profit is received. If sales here grow 20%, working capital rises from ${c.main} to ${up.main} on the same days. The year's gross profit is ${short(gross)}, but rent, salaries, interest and tax are paid out of it first. If less than ${rs(money(up.main) - money(c.main))} is left, the owner or a bank must provide the rest.` },
      { q: 'How is a cash credit limit decided?', a: `Banks usually take stock and receivables, deduct unpaid suppliers and apply a margin that each bank sets for itself. For micro and small enterprises, RBI's norm is at least 20% of yearly sales for limits up to ₹5 crore. The two methods can give very different limits, and a bank may use other methods for larger limits.` },
      { q: 'How much working capital does faster collection save?', a: `Each day you collect sooner reduces receivables by one day of sales. With ${short(c.v.sales!)} of sales, each day is worth ${rs(c.v.sales! / 365)}, so collecting 10 days sooner saves ${short(freedBy({ sales: c.v.sales!, cogs: 0, stockDays: 0, debtorDays: c.v.debtors!, creditorDays: 0 }, 10).cash)}. This is a one-time reduction, and it lasts only while customers keep paying on the new terms.` },
    ]; },
  },
  'dscr-calculator': {
    formula: ['DSCR = Cash available ÷ Loan payments due in the year', 'Cash available = Net profit after tax + Depreciation + Term loan interest', 'Loan payments = Existing principal and interest + New EMI × 12'],
    where: [['Depreciation', 'added back because no cash is paid'], ['Term loan interest', 'added back because it is also in the payments']],
    proof: (c) => { const x = c.r.working; return `${x[0]!.lines.at(-1)!.value} ÷ ${x[1]!.lines.at(-1)!.value} = ${c.main}`; },
    rule: (c) => bars('DSCR as the new loan grows', [2000000, 4000000, 6000000, 8000000].map((loan) => { const x = c.at({ loan }); return { name: `${short(loan)} loan`, value: parseFloat(x.main), shown: `${x.main}, ${x.fig('Usual bank').toLowerCase()}`, lit: loan === c.v.loan }; }), `With the same cash and existing repayments. The usual benchmark is ${READING.target.value.toFixed(2)}×.`),
    faqs: (c) => [
      { q: 'What is a good DSCR for a business loan?', a: `Many banks look for ${READING.target.value.toFixed(2)}× or more, and 1.50× is comfortable. At 1.00×, every rupee of cash goes to lenders and one weak month means a missed EMI. The benchmark is each bank's own policy, and it can be higher for a new business or a long loan.` },
      { q: 'Why is depreciation added back in DSCR?', a: `Depreciation lowers profit but takes no cash out of the business. The machine was paid for when it was bought. So the ${rs(c.v.depreciation!)} charged here is still in the bank account and can pay an EMI. Leaving it out would bring this DSCR down from ${c.main} to ${c.at({ depreciation: 0 }).main}.` },
      { q: 'Do banks use the average DSCR or the lowest year?', a: 'Both. The average shows whether the loan works over its life, and the lowest year shows whether the business can survive its weakest one. This page checks a single year. See <a href="https://arthaganit.com/dscr/average-or-lowest/" target="_blank" rel="noopener">how the average and the lowest year are read</a> for a multi-year loan.' },
      { q: 'How can I improve my DSCR?', a: `Borrow over a longer tenure, borrow less, or close a costly loan first. For this business, 10 years in place of ${c.v.years} lifts the DSCR from ${c.main} to ${c.at({ years: 10 }).main}, and ${an(short(3000000))} loan gives ${c.at({ loan: 3000000 }).main}. Higher profit helps too, but lenders want it shown in filed accounts.` },
      { q: 'Is interest on a cash credit limit part of DSCR?', a: 'Usually it is left where it is: deducted from profit, and not added back. A cash credit limit has no fixed yearly repayment, so only term loan principal and interest are counted as payments. Some lenders use a wider ratio that includes working capital interest, so ask which one applies.' },
    ],
  },
};
function plan(v: Record<string, number>) { return transferPlan({ owed: v.owed!, months: v.left!, oldPct: v.old!, newPct: v.next!, costs: v.fees!, keepEmi: v.keep === 1 })!; }
type C = Parameters<Words['proof']>[0];
/** The car page's two limits as its working prints them. */
const limits = (c: C) => ({ eligible: Number(c.r.working[2]!.lines.at(-1)!.value.replace(/\D/g, '')) });
const incomeLimit = (c: C) => c.r.working[0]!.lines.at(-1)!.value;
/** One offer's total cost and its charges, as the comparison's own working prints them. */
const offerLine = (c: C, i: number) => c.r.working[i]!.lines.at(-1)!.value, offerFees = (c: C, i: number) => c.r.working[i]!.lines[3]!.value;
const money = (shown: string) => Number(shown.replace(/\D/g, ''));
const loan = (c: C) => c.v.amount!, charges = (c: C) => Number(c.fig('Fees with GST').replace(/\D/g, ''));
/** The dearest car on a salary with ₹2 lakh of cash, as the car page's own engine works it. */
function budget(c: C, salary: number) { return carLoan({ income: salary, foirPct: c.v.foir!, otherEmi: 0, ratePct: c.v.rate!, months: c.v.years! * 12, price: 1000000, cash: 200000, ltvPct: c.v.ltv! })!.budget; }
