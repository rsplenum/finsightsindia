/** Working capital and the cash conversion cycle: the days, the rupees they hold, why growth needs cash, and how a bank looks at the same business. Every figure is asked
 * of engine/working-capital.ts. The calculator gives the sum; this guide gives the reasons and the difference between the cycle and a bank's method. */
import { YEAR, bankView, cycleOf, freedBy } from '../../engine/working-capital';
import { marginPct as MARGIN, turnover as NORM } from '../../engine/data/working-capital.json';
import { rs, short } from '../kit/format';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

const K = RULES.capital, X = { sales: 20000000, cogs: 14000000, stockDays: 45, debtorDays: 60, creditorDays: 30 }, PROFIT_PCT = 5;
const plain = (n: number) => rs(n).slice(1), c = cycleOf(X)!, bank = bankView(X, MARGIN)!;
const at = (growthPct: number) => { const up = 1 + growthPct / 100, d = cycleOf({ ...X, sales: X.sales * up, cogs: X.cogs * up })!, profit = Math.round((X.sales * up * PROFIT_PCT) / 100); return { sales: X.sales * up, more: d.net - c.net, profit, left: profit - (d.net - c.net) }; };
const GROWTH = [10, 20, 35, 50], g = GROWTH.map(at), half = at(50);
if (!(g[1]!.left > 0 && half.left < 0)) throw new Error('Growth no longer outruns the profit where the guide says it does');
/** The growth at which the extra working capital takes the whole year's profit: need × g = profit × (1 + g). */
const full = Math.round((100 * (X.sales * PROFIT_PCT) / 100) / (c.net - (X.sales * PROFIT_PCT) / 100));
const assets = c.stock + c.receivables, mpbf = Math.round(assets * (1 - K.mpbf.ownPct / 100)) - c.payables;
const TEN = 10, day = (n: number) => Math.round((n / YEAR) * TEN), debtors = freedBy(X, TEN).cash, stock = day(X.cogs), NEW = { stockDays: 40, debtorDays: 50, creditorDays: 35 }, three = cycleOf({ ...X, ...NEW })!;
const box = { sales: X.sales, cogs: X.cogs, stock: X.stockDays, debtors: X.debtorDays, creditors: X.creditorDays };

export const WORKING_CAPITAL: Guide = {
  slug: 'working-capital-cash-conversion-cycle-india',
  name: 'Working capital and the cash cycle',
  h1: 'Working capital and the cash conversion cycle for Indian businesses',
  title: 'Working Capital and Cash Conversion Cycle: A Guide for India',
  description: `Calculate the cash conversion cycle from inventory, debtor and creditor days. Includes the 20% turnover norm, drawing power and ways to reduce working capital.`,
  lede: 'Cash conversion cycle, bank assessment methods and ways to reduce working capital.',
  summary: `Working capital is the money a business needs between paying its suppliers and collecting from its customers. The amount depends on three periods.

- Inventory days: how long goods stay in stock before they are sold.
- Debtor days: how long customers take to pay.
- Creditor days: how long the business takes to pay its suppliers.

Inventory days plus debtor days, less creditor days, is the cash conversion cycle. When sales grow and the cycle stays the same, the business needs more working capital. This is why a profitable business can still run short of cash.

A bank uses its own method to fix a cash credit limit, and the owner must fund part of the need. Collecting sooner or holding less stock reduces the amount to be borrowed.`,
  sections: [
    { id: 'three-counts', jump: 'Day counts', h2: 'How to calculate inventory, debtor and creditor days', blocks: [
      `Consider a small factory with annual sales of ${short(X.sales)}. The goods it sold cost ${short(X.cogs)} to buy and make. To find the inventory days, divide the stock in the accounts by one day’s cost of goods: ${rs(c.stock)} ÷ ${rs(Math.round(X.cogs / YEAR))} = ${X.stockDays} days. The other two are worked out in the same way.`,
      { table: { caption: 'How each day count is worked out', head: ['Day count', 'Balance in the accounts', 'One day of', 'Working', 'Days'], rows: [
        ['Inventory days', 'Closing stock', 'Cost of goods sold', `${rs(c.stock)} ÷ ${rs(X.cogs / YEAR)}`, String(X.stockDays)], ['Debtor days', 'Trade receivables', 'Sales', `${rs(c.receivables)} ÷ ${rs(X.sales / YEAR)}`, String(X.debtorDays)], ['Creditor days', 'Trade payables', 'Cost of goods sold', `${rs(c.payables)} ÷ ${rs(X.cogs / YEAR)}`, String(X.creditorDays)],
      ], note: `One day is the yearly figure ÷ ${YEAR}. Take all figures without GST, or all with it.` } },
      `Stock is valued at cost, while customer bills are at the selling price. So debtor days use sales, and the other two use the cost of goods sold. The balances on 31 March may not be typical of the year. If stock is usually low on that date, use the average of several months.`,
    ] },
    { id: 'cycle', jump: 'Cash cycle', h2: 'Cash conversion cycle and working capital', blocks: [
      { steps: [
        `<b>The cycle is ${c.days} days.</b> Goods stay in stock for ${X.stockDays} days and customers pay ${X.debtorDays} days later, so payment is received on day ${c.operating}. Suppliers are paid on day ${X.creditorDays}. The factory funds the ${c.days} days in between.`,
        `<b>Stock and receivables total ${rs(assets)}.</b> Stock is ${rs(c.stock)} and unpaid customer bills are ${rs(c.receivables)}.`,
        `<b>Supplier credit covers ${rs(c.payables)}.</b> The remaining ${rs(c.net)} is the working capital the factory must arrange.`,
      ] },
      `This amount stays invested in the business. When one customer pays, the money is used to buy the next batch of stock.`,
      `Some businesses have a negative cycle. A grocery shop may sell its stock for cash in four weeks and pay its suppliers in five, so supplier credit funds the stock. If sales fall, the shop must pay last month’s bills from this month’s lower sales.`,
    ] },
    { id: 'growth', jump: 'Effect of growth', h2: 'Why growth needs more working capital', blocks: [
      `Suppose the factory’s profit after tax is ${PROFIT_PCT}% of sales and its day counts do not change. Its ${to('profit-margin-calculator', 'gross margin')} is higher, because rent, salaries, interest and tax are paid out of it. Higher sales need more stock and create more unpaid bills. The factory pays for these before it receives the extra profit.`,
      { table: { caption: 'Extra working capital against the year’s profit', head: ['Sales growth', 'Extra working capital (₹)', `Profit at ${PROFIT_PCT}% of sales (₹)`, 'Cash left from profit (₹)'], rows: GROWTH.map((p, i) => [`${p}%`, plain(g[i]!.more), plain(g[i]!.profit), g[i]!.left < 0 ? `−${plain(-g[i]!.left)}` : plain(g[i]!.left)]), note: `The ${PROFIT_PCT}% profit is an assumption for this example. Loan repayments and the owner’s drawings are not counted.` } },
      `At about ${full}% growth, the extra working capital equals the whole year’s profit. At 50%, the factory is short by ${rs(-half.left)}, even though its profit has gone up. Arrange a bank limit or shorten the cycle before accepting larger orders.`,
    ] },
    { id: 'bank-methods', jump: 'Bank assessment', h2: 'How banks assess a working capital limit', blocks: [
      `The cash cycle shows the total need. A bank then decides how much of it to fund. For micro and small enterprises, RBI’s FAQs describe the turnover norm, which came from the Nayak Committee:`,
      { quote: K.turnover },
      `SSI is the older name for small-scale units. The norm takes the need as ${NORM.needPct}% of projected sales. The bank gives at least ${NORM.bankPct}% and the owner brings ${NORM.ownPct}%. It is based on sales alone and does not consider the length of the cycle.`,
      { table: { caption: 'Working capital of the same factory under four methods', head: ['Method', 'Basis', 'Result (₹)'], rows: [
        ['Cash cycle', 'Stock and receivables, less suppliers', plain(c.net)], [`Turnover norm (${NORM.bankPct}%)`, 'Projected yearly sales', plain(bank.bank)], [`Drawing power (${MARGIN}% margin)`, 'Stock and receivables this month, less suppliers and the margin', plain(bank.drawing)], [`MPBF, second method`, `${100 - K.mpbf.ownPct}% of current assets, less suppliers`, plain(mpbf)],
      ], note: `The ${MARGIN}% margin is an example of lender practice. No RBI rule fixes it. The MPBF row counts only stock and receivables as current assets, and only suppliers as current liabilities.` } },
      `The amount you can draw may be lower than the sanctioned limit. Here the turnover norm gives ${short(bank.bank)}, but drawing power allows only ${rs(bank.drawing)} on the current stock and receivables. RBI’s Directions for urban co-operative banks state:`,
      { quote: K.drawing },
      `Stock you have not paid for is excluded, because the supplier is already funding it. The bank asks for a stock and receivables statement every month to work out this figure.`,
      `The fourth row, Maximum Permissible Bank Finance (MPBF), is an older method. RBI no longer prescribes it, but banks may still use a version of it. For a limit above ${short(NORM.limitUpTo)}, the turnover norm does not apply and the bank chooses its method. A CMA file presents these figures over several years; <a href="https://arthaganit.com" target="_blank" rel="noopener">ArthaGanit</a> prepares one.`,
      `If you also need a term loan for machinery, the bank assesses its repayment separately, using the ${to('dscr-calculator', 'debt service coverage ratio')}.`,
    ] },
    { id: 'levers', jump: 'Reduce the need', h2: 'How to reduce working capital', blocks: [
      { table: { caption: `Effect of a ${TEN}-day change for this factory`, head: ['Change', 'Working capital falls by', 'How to do it'], rows: [
        [`Collect ${TEN} days sooner`, rs(debtors), 'Raise the invoice on the day of dispatch and follow up before the due date'], [`Hold ${TEN} days less stock`, rs(stock), 'Clear slow-moving stock and order fast-moving items more often'], [`Pay suppliers ${TEN} days later`, rs(stock), 'Agree longer credit in writing and check that you do not lose a discount'],
      ] } },
      `Collecting sooner has the largest effect, because one day of sales is worth more than one day of costs. A discount for early payment also has a cost. If you give a customer 1% off to pay 30 days sooner, you give up 1% to have the money one month early. Over a year that comes to about ${Math.round((1 / 99) * (YEAR / 30) * 100)}%, which may be more than the bank’s interest rate.`,
      `Take care when you delay payment to a small supplier. If the supplier is a registered micro or small enterprise, the law limits the credit period. RBI’s FAQs state:`,
      { quote: K.supplierDays },
      `Smaller changes can also be made together. If inventory days fall from ${X.stockDays} to ${NEW.stockDays}, debtor days fall from ${X.debtorDays} to ${NEW.debtorDays} and creditor days rise from ${X.creditorDays} to ${NEW.creditorDays}, the factory’s cycle falls from ${c.days} days to ${three.days}, and its working capital from ${rs(c.net)} to ${rs(three.net)}. It needs ${rs(c.net - three.net)} less from its own funds or the bank. To use your own figures, open the ${open('working-capital-calculator', box, 'working capital calculator')}.`,
    ] },
  ],
  faqs: [
    { q: 'What is the difference between working capital and a cash credit limit?', a: 'Working capital is the total amount the business needs for its stock and receivables, after supplier credit. A cash credit limit is the part a bank agrees to fund after its margin and its own assessment. The owner has to bring the rest from capital, profits or long-term funds.' },
    { q: 'What is the 20% turnover method for working capital?', a: `It is a norm for micro and small enterprises, from the Nayak Committee. The bank gives at least ${NORM.bankPct}% of projected yearly sales, for limits up to ${short(NORM.limitUpTo)}. On sales of ${short(X.sales)}, that is ${short(bank.bank)}. Banks check the projected sales against past accounts and GST returns.` },
    { q: 'Why is my drawing power lower than my sanctioned limit?', a: 'Drawing power is calculated on your current stock and receivables, after deducting unpaid stock and the bank’s margin. If stock or receivables fall, or you owe suppliers more, drawing power also falls, even though the sanctioned limit has not changed.' },
    { q: 'Should I use a term loan or cash credit for working capital?', a: 'Use cash credit or an overdraft for day-to-day needs, as you pay interest only on the amount you draw. A term loan suits the purchase of a machine or a permanent increase in working capital. Its EMI is due every month even if customers pay late, so it is less suitable for needs that change.' },
  ],
  related: ['working-capital-calculator', 'dscr-calculator', 'profit-margin-calculator'],
  sources: [source('msmeFaq'), source('ucb'), source('msme'), source('advances')],
  also: ['nayak committee turnover method', 'mpbf', 'operating cycle guide', 'why profitable business has no cash', 'drawing power guide', 'cash credit assessment'],
  published: '2026-12-30', checked: '2026-12-30',
};
