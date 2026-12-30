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
  description: `Why a profitable business runs out of cash: inventory, debtor and creditor days in rupees, how banks size a cash credit limit, and what frees cash.`,
  lede: 'Why profit is not cash, how banks size a limit, and what frees money.',
  summary: `Working capital is the cash a business needs between paying its suppliers and being paid by its customers. Three things decide how much.

- Inventory days: how long goods wait before they are sold.
- Debtor days: how long customers take to pay.
- Creditor days: how long suppliers wait for their money.

Inventory days plus debtor days, less creditor days, is the cash conversion cycle. A business that grows needs more cash on the same cycle, so it can be profitable and still run short.

A bank does not simply lend this gap. It applies its own method, and the owner must fund a part. Shortening the cycle frees cash without borrowing.`,
  sections: [
    { id: 'three-counts', jump: 'The three day counts', h2: 'Three day counts, and where to find them', blocks: [
      `Take a small factory with ${short(X.sales)} of annual sales. The goods it sold cost ${short(X.cogs)} to buy and make. Each day count is a balance from its accounts, divided by one day of the matching yearly figure.`,
      { table: { caption: 'How each day count is worked out', head: ['Day count', 'Balance in the accounts', 'One day of', 'Working', 'Days'], rows: [
        ['Inventory days', 'Closing stock', 'Cost of goods sold', `${rs(c.stock)} ÷ ${rs(X.cogs / YEAR)}`, String(X.stockDays)], ['Debtor days', 'Trade receivables', 'Sales', `${rs(c.receivables)} ÷ ${rs(X.sales / YEAR)}`, String(X.debtorDays)], ['Creditor days', 'Trade payables', 'Cost of goods sold', `${rs(c.payables)} ÷ ${rs(X.cogs / YEAR)}`, String(X.creditorDays)],
      ], note: `One day is the yearly figure ÷ ${YEAR}. Take all figures without GST, or all with it.` } },
      `Stock is valued at what it cost, while a customer’s bill is at the selling price. That is why debtor days use sales and the other two use the cost of goods. Balances on 31 March can also mislead. If stock is always low then, use the average of several months.`,
    ] },
    { id: 'cycle', jump: 'The cash cycle', h2: 'From days to rupees', blocks: [
      { steps: [
        `<b>The cycle is ${c.days} days.</b> Goods wait ${X.stockDays} days and customers pay ${X.debtorDays} days later, so money returns on day ${c.operating}. Suppliers are paid on day ${X.creditorDays}. The factory funds the ${c.days} days in between.`,
        `<b>Stock and customers hold ${rs(assets)}.</b> Stock is ${rs(c.stock)} and unpaid customer bills are ${rs(c.receivables)}.`,
        `<b>Suppliers fund ${rs(c.payables)} of it.</b> The rest, ${rs(c.net)}, is the working capital the factory must find.`,
      ] },
      `This money comes back, but it does not stay. As one customer pays, the cash goes into the next batch of stock, so the amount remains tied up for as long as the business runs.`,
      `Some businesses have a cycle below zero. A grocery shop may sell its stock for cash in four weeks and pay its suppliers in five, so suppliers fund the shelves. If sales fall, last month’s bills still have to be paid from this month’s smaller takings.`,
    ] },
    { id: 'growth', jump: 'Growth and cash', h2: 'Why a profitable business runs out of cash as it grows', blocks: [
      `Suppose the factory keeps ${PROFIT_PCT}% of sales as profit after tax (its ${to('profit-margin-calculator', 'gross margin')} is higher, but rent, salaries, interest and tax come out of it), and nothing about its days changes. Higher sales need more stock and create more unpaid bills. That cash goes out before the extra profit comes in.`,
      { table: { caption: 'Extra working capital against the year’s profit', head: ['Sales growth', 'Extra working capital (₹)', `Profit at ${PROFIT_PCT}% of sales (₹)`, 'Cash left from profit (₹)'], rows: GROWTH.map((p, i) => [`${p}%`, plain(g[i]!.more), plain(g[i]!.profit), g[i]!.left < 0 ? `−${plain(-g[i]!.left)}` : plain(g[i]!.left)]), note: `The ${PROFIT_PCT}% profit is an assumption for this example. Loan repayments and the owner’s drawings are not counted.` } },
      `At about ${full}% growth, the extra working capital takes the whole year’s profit. At 50%, the factory is ${rs(-half.left)} short in its best year. The profit is real, but it is sitting in stock and customers’ bills. Arrange a limit or shorten the cycle before the orders arrive.`,
    ] },
    { id: 'bank-methods', jump: 'How banks assess it', h2: 'What the cycle says, and what a bank may lend', blocks: [
      `The cycle measures what the business needs. A bank asks a different question: how much of that need should it fund? For micro and small enterprises, RBI’s FAQs describe the turnover norm, which came from the Nayak Committee:`,
      { quote: K.turnover },
      `SSI is the older name for small-scale units. The norm takes the need as ${NORM.needPct}% of projected sales. The bank gives at least ${NORM.bankPct}% and the owner brings ${NORM.ownPct}%. It looks at sales alone, not at the length of the cycle.`,
      { table: { caption: 'The same factory, measured four ways', head: ['Method', 'What it looks at', 'Result (₹)'], rows: [
        ['Cash cycle', 'Stock and receivables, less suppliers', plain(c.net)], [`Turnover norm (${NORM.bankPct}%)`, 'Projected yearly sales', plain(bank.bank)], [`Drawing power (${MARGIN}% margin)`, 'Paid stock and receivables this month, less the margin', plain(bank.drawing)], [`MPBF, second method`, `${100 - K.mpbf.ownPct}% of current assets, less suppliers`, plain(mpbf)],
      ], note: `The ${MARGIN}% margin is an example of lender practice. No RBI rule fixes it. The MPBF row counts only stock and receivables as current assets, and only suppliers as current liabilities.` } },
      `A sanctioned limit is not the amount you can draw. Here the turnover norm points to ${short(bank.bank)}, yet drawing power allows only ${rs(bank.drawing)} on this month’s stock and bills. RBI’s Directions for urban co-operative banks say so directly:`,
      { quote: K.drawing },
      `Stock you have not paid for is left out, because the supplier is already funding it. This is also why the bank asks for a stock and receivables statement every month.`,
      `The fourth row, Maximum Permissible Bank Finance (MPBF), is the older formula. RBI no longer prescribes it, but banks may keep a version of it, and it remains a common layout in larger proposals. Above ${short(NORM.limitUpTo)}, the turnover norm does not apply to a small enterprise and the bank chooses its method. A CMA file sets the same figures out over several years; <a href="https://arthaganit.com" target="_blank" rel="noopener">ArthaGanit</a> prepares one.`,
      `If you are also taking a term loan for machinery, the bank will test yearly repayments separately, with the ${to('dscr-calculator', 'debt service coverage ratio')}.`,
    ] },
    { id: 'levers', jump: 'Free the cash', h2: 'What frees cash, in order of effect', blocks: [
      { table: { caption: `What ${TEN} days are worth to this factory`, head: ['Change', 'Cash freed once', 'What it takes'], rows: [
        [`Collect ${TEN} days sooner`, rs(debtors), 'Bill on the day of dispatch, and follow up before the due date'], [`Hold ${TEN} days less stock`, rs(stock), 'Clear slow items, and order the fast ones more often'], [`Pay suppliers ${TEN} days later`, rs(stock), 'Agree longer credit in writing, without losing a discount'],
      ] } },
      `Collection comes first because one day’s sales are worth more than one day’s costs. A discount for early payment also has a price. Giving 1% to be paid 30 days sooner costs about ${Math.round((1 / 99) * (YEAR / 30) * 100)}% per year, which may be more than the bank charges.`,
      `Do not stretch small suppliers too far. When the supplier is a registered micro or small enterprise, the law limits agreed credit. RBI’s FAQs put it this way:`,
      { quote: K.supplierDays },
      `Small changes add up. With ${NEW.stockDays} inventory days, ${NEW.debtorDays} debtor days and ${NEW.creditorDays} creditor days, the factory’s cycle falls from ${c.days} days to ${three.days}, and its working capital from ${rs(c.net)} to ${rs(three.net)}. That is ${rs(c.net - three.net)} it does not have to borrow. Try your own days in the ${open('working-capital-calculator', box, 'working capital calculator')}.`,
    ] },
  ],
  faqs: [
    { q: 'What is the difference between working capital and a cash credit limit?', a: 'Working capital is what the business needs to run its cycle. A cash credit limit is the part a bank agrees to fund, after its margin and its own assessment. The owner has to bring the rest from capital, profits or long-term funds, so the two figures are rarely equal.' },
    { q: 'What is the 20% turnover method for working capital?', a: `It is a norm for micro and small enterprises, from the Nayak Committee. The bank gives at least ${NORM.bankPct}% of projected yearly sales, for limits up to ${short(NORM.limitUpTo)}. On sales of ${short(X.sales)}, that is ${short(bank.bank)}. The projected sales must be believable, so banks check them against past accounts and GST returns.` },
    { q: 'Why is my drawing power lower than my sanctioned limit?', a: 'Drawing power follows the stock and receivables you hold now, after leaving out unpaid stock and the bank’s margin. If either falls, or suppliers are owed more, it drops, even though the sanctioned limit has not changed.' },
    { q: 'Should I use a term loan or cash credit for working capital?', a: 'Use cash credit or an overdraft for needs that rise and fall with the cycle, as you pay interest only on what you draw. A term loan suits a lasting increase or a machine, because its EMI is due every month even when customers pay late.' },
  ],
  related: ['working-capital-calculator', 'dscr-calculator', 'profit-margin-calculator'],
  sources: [source('msmeFaq'), source('ucb'), source('msme'), source('advances')],
  also: ['nayak committee turnover method', 'mpbf', 'operating cycle guide', 'why profitable business has no cash', 'drawing power guide', 'cash credit assessment'],
  published: '2026-12-30', checked: '2026-12-30',
};
