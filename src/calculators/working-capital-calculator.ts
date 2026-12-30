import type { Result, Spec, Values } from '../kit/types';
import { YEAR, bankView, cycleOf, freedBy } from '../../engine/working-capital';
import { marginPct as MARGIN, sources as READ, turnover as NORM } from '../../engine/data/working-capital.json';
import { pct, rs, short } from '../kit/format';
import { number, percent, rupees } from '../kit/parts';
import { none, plain } from '../kit/lending';

const inOf = (v: Values, set: Values = {}) => { const x = { ...v, ...set }; return { sales: x.sales!, cogs: x.cogs!, stockDays: x.stock!, debtorDays: x.debtors!, creditorDays: x.creditors! }; };
const days = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n)} day${Math.abs(n) === 1 ? '' : 's'}`;

const spec: Spec = {
  slug: 'working-capital-calculator',
  group: 'loans',
  rank: 12,
  name: 'Working capital',
  h1: 'Working capital and cash conversion cycle calculator',
  lede: 'The cash your stock and customers hold, less supplier credit.',
  fields: [
    rupees('sales', 'Annual sales', 20000000, 0, 10000000000, 500000, [5000000, 20000000, 50000000, 100000000]),
    rupees('cogs', 'Annual cost of goods sold', 14000000, 0, 10000000000, 500000, [3500000, 14000000, 35000000, 70000000], { hint: 'Purchases and direct costs of what was sold. Use purchases if you do not have this figure.' }),
    number('stock', 'Inventory days', 45, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('debtors', 'Debtor days', 60, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('creditors', 'Creditor days', 30, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('cut', 'Cut debtor days by', 10, 0, 365, 1, 'days', [5, 10, 15, 30], { more: true, slide: [0, 60], says: (v) => { const f = freedBy(inOf(v), v.cut!); return { text: `Customers paying ${days(f.days)} sooner would free ${rs(f.cash)}, once.`, applied: f.cash > 0 }; } }),
    rupees('opex', 'Annual operating expenses', 0, 0, 10000000000, 100000, undefined, { more: true, hint: 'Optional: rent, salaries and other overheads. Shows how many days of them the freed cash would pay for.' }),
    percent('margin', 'Bank margin on stock and receivables', MARGIN, 0, 60, 5, [20, 25, 30, 40], { more: true, hint: 'Each bank sets its own. It is used only in the bank view under the calculator.' }),
  ],
  compute(v): Result {
    const x = inOf(v), c = cycleOf(x), caseLine = `${short(v.sales!)} sales, ${v.stock} inventory, ${v.debtors} debtor and ${v.creditors} creditor days`;
    if (!c) return none(caseLine, 'Enter annual sales or the cost of goods sold to see the cash they hold.');
    const f = freedBy(x, v.cut!), short_ = c.net >= 0, perDay = v.opex! / YEAR;
    return {
      caseLine,
      headline: short_ ? { label: 'Net working capital needed', brief: 'Working capital', value: rs(c.net) } : { label: 'Cash suppliers provide', brief: 'Supplier cash', value: rs(-c.net) },
      figures: [
        { label: 'Cash conversion cycle', value: days(c.days), ...(c.days < 0 ? { tone: 'good' as const } : {}) }, { label: 'Share of annual sales', value: c.ofSales === undefined ? 'No sales' : pct(c.ofSales, 1) },
        { label: 'Funded by suppliers', value: short(c.payables) }, { label: `Collect ${days(f.days)} sooner`, value: `${f.cash > 0 ? '+' : ''}${short(f.cash)}`, ...(f.cash > 0 ? { tone: 'good' as const } : {}) },
      ],
      insight: c.days < 0 ? 'Customers pay before suppliers are due, so supplier credit funds the cycle.' : c.net < 0 ? 'Unpaid supplier bills are larger than your stock and receivables together.'
        : c.net === 0 ? 'Supplier credit covers all the cash in your stock and receivables.' : c.days === 0 ? 'Customers pay on the day suppliers are due. What is left is mostly your own margin.'
        : `You pay suppliers on day ${v.creditors} and collect on day ${c.operating}, so you fund ${days(c.days)} yourself.`,
      working: [
        { title: 'Cash conversion cycle', lines: [
          { label: 'Inventory days', value: String(v.stock) }, { op: '+', label: 'Debtor days', value: String(v.debtors) }, { op: '=', label: 'Operating cycle', note: 'from buying stock to being paid', value: String(c.operating) },
          { op: '−', label: 'Creditor days', value: String(v.creditors) }, { op: '=', label: 'Cash conversion cycle', value: days(c.days) },
        ] },
        { title: 'Net working capital', lines: [
          { label: 'Cash in inventory', note: `${rs(v.cogs!)} ÷ ${YEAR} × ${v.stock}`, value: rs(c.stock) }, { op: '+', label: 'Cash in receivables', note: `${rs(v.sales!)} ÷ ${YEAR} × ${v.debtors}`, value: rs(c.receivables) },
          { op: '−', label: 'Funded by suppliers', note: `${rs(v.cogs!)} ÷ ${YEAR} × ${v.creditors}`, value: rs(c.payables) }, { op: '=', label: 'Net working capital', value: rs(c.net) },
        ] },
        { title: 'Cash freed by faster collection', lines: [
          { label: 'Receivables now', note: `${days(v.debtors!)} of sales`, value: rs(c.receivables) }, { op: '−', label: 'Receivables after the cut', note: `${days(v.debtors! - f.days)} of sales`, value: rs(c.receivables - f.cash) }, { op: '=', label: 'Cash freed, once', value: rs(f.cash) },
        ] },
        ...(v.opex! > 0 ? [{ title: 'What the freed cash pays for', lines: [
          { label: 'Cash freed', value: rs(f.cash) }, { op: '÷' as const, label: 'Operating expenses per day', note: `${rs(v.opex!)} ÷ ${YEAR}`, value: rs(perDay) }, { op: '=' as const, label: 'Days of expenses covered', value: String(Math.floor(f.cash / perDay)) },
        ] }] : []),
      ],
      bars: {
        title: 'Where the cash is held',
        rows: [{ name: 'Inventory', value: c.stock, shown: short(c.stock), lit: true }, { name: 'Receivables', value: c.receivables, shown: short(c.receivables), lit: true }, { name: 'Less: supplier credit', value: c.payables, shown: `−${short(c.payables)}` }],
        scale: { title: c.days < 0 ? `Customers pay ${days(-c.days)} before suppliers` : `Cash cycle: ${days(c.days)} to fund`, at: { name: 'You pay suppliers', value: v.creditors!, shown: `Day ${v.creditors}` }, to: { name: 'Customers pay you', value: c.operating, shown: `Day ${c.operating}` } },
        ledger: { title: 'Net working capital', rows: [{ name: 'Inventory', shown: rs(c.stock) }, { name: 'Receivables', shown: rs(c.receivables) }, { name: 'Supplier credit', shown: `−${rs(c.payables)}` }, { name: 'Net working capital', shown: rs(c.net), total: true }] },
      },
    };
  },
  gap(v) {
    const b = bankView(inOf(v), v.margin!);
    if (!b) return '';
    const li = (name: string, figure: string, says: string) => `<li><small>${name}</small><b>${figure}</b><span>${says}</span></li>`, over = 'The limit passes ₹5 crore, so this norm no longer applies.';
    return `<h2>How a bank may size the limit</h2><p>These are lending conventions, separate from the cash cycle. Indicative only: a bank sets the limit after studying the accounts.</p><ol>` +
      li(`Cash credit at ${pct(v.margin!)} margin`, rs(b.drawing), 'Stock and receivables, less unpaid suppliers, less the margin. This is called drawing power. No RBI rule fixes the margin.') +
      li('Your own share of it', rs(b.margin), 'The margin, which has to come from the business and not from the limit.') +
      li(`Turnover norm: ${NORM.bankPct}% of sales`, b.within ? rs(b.bank) : 'Not applied', b.within ? `The least a bank is asked to lend a micro or small enterprise on its projected sales, for limits up to ${short(NORM.limitUpTo)}. It comes from the Nayak Committee.` : over) +
      li(`Your share in that norm: ${NORM.ownPct}%`, b.within ? rs(b.own) : 'Not applied', b.within ? `The norm takes the whole need as ${NORM.needPct}% of sales and expects the owner to bring in this part.` : over) + '</ol>';
  },
  title: () => 'Working Capital Calculator: Cash Conversion Cycle in Days',
  description: (r) => `${r.caseLine.split(',')[0]} with a ${r.figures[0]!.value.replace(' days', '-day')} cash cycle needs ${r.headline.value} of working capital. See what stock, debtors and creditors each hold.`,
  quick(v) {
    return {
      caption: 'Working capital by type of business',
      head: ['Business', 'Inventory (days)', 'Debtors (days)', 'Creditors (days)', 'Cash cycle (days)', 'Working capital (₹)'],
      rows: KINDS.map(([name, stock, debtors, creditors]) => { const set = { stock, debtors, creditors }, c = cycleOf(inOf(v, set)); return { cells: [name, String(stock), String(debtors), String(creditors), days(c ? c.days : stock + debtors - creditors).replace(/ days?/, ''), c ? plain(c.net) : '–'], set }; }),
      bar: -1,
      note: 'Working capital is on your own sales and cost of goods. The days are examples of each type, not published averages, so replace them with your own. Tap a row to load its days.',
    };
  },
  conventions: [
    `Each year is taken as ${YEAR} days. Stock and supplier credit are valued at the cost of goods, receivables at the selling price.`,
    'Sales are taken as even through the year. A seasonal business needs more at its peak than this average shows.',
    'Use figures without GST on both sides, or with GST on both. Mixing the two overstates or understates the need.',
    'Operating expenses are not added to the working capital, because receivables at selling price already carry them.',
    `The ${pct(MARGIN)} margin is an example of lender practice, not a rule. The ${NORM.bankPct}% turnover norm is RBI's, for micro and small enterprises.`,
  ],
  sources: [
    { label: READ.faq.label + ` (limits on at least ${NORM.bankPct}% of turnover, up to ₹5 crore)`, href: READ.faq.url, date: READ.faq.read },
    { label: READ.ucb.label + ' (the same norm in full, for co-operative banks, and drawing power)', href: READ.ucb.url, date: READ.ucb.read },
    { label: READ.msme.label + ' (banks told to follow the Nayak Committee)', href: READ.msme.url, date: READ.msme.read },
  ],
  aside: { says: 'Preparing a bank cash-credit proposal or CMA Data file?', does: 'Build a multi-year CMA assessment and DSCR statement at ArthaGanit', href: 'https://arthaganit.com' },
  checked: '2026-12-30',
  related: ['dscr-calculator', 'apr-calculator', 'profit-margin-calculator', 'loan-against-property-calculator'],
  card: (r) => `${r.caseLine.split(',')[0]}, ${r.figures[0]!.value.replace(' days', '-day')} cycle: ${r.headline.value}`,
};
/** Day counts that show how the cycle differs by type of business: examples, and said to be. */
const KINDS: [string, number, number, number][] = [['Trading', 45, 60, 30], ['Manufacturing', 75, 60, 45], ['Grocery retail', 25, 2, 35], ['B2B services', 0, 60, 15], ['Export', 60, 90, 45]];
export default spec;
