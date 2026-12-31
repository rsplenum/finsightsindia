import type { Result, Spec, Values } from '../kit/types';
import { YEAR, bankView, cycleOf, freedBy } from '../../engine/working-capital';
import { marginPct as MARGIN, sources as READ, turnover as NORM } from '../../engine/data/working-capital.json';
import { an, pct, rs, short } from '../kit/format';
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
  lede: 'Cash cycle in days, and the working capital needed in rupees.',
  fields: [
    rupees('sales', 'Annual sales', 20000000, 0, 10000000000, 500000, [5000000, 20000000, 50000000, 100000000]),
    rupees('cogs', 'Annual cost of goods sold', 14000000, 0, 10000000000, 500000, [3500000, 14000000, 35000000, 70000000], { hint: 'Purchases and direct costs of what was sold. Use purchases if you do not have this figure.' }),
    number('stock', 'Inventory days', 45, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('debtors', 'Debtor days', 60, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('creditors', 'Creditor days', 30, 0, 365, 1, 'days', undefined, { cell: {} }),
    number('cut', 'Cut debtor days by', 10, 0, 365, 1, 'days', [5, 10, 15, 30], { more: true, slide: [0, 60], says: (v) => { const f = freedBy(inOf(v), v.cut!); return { text: f.cash > 0 ? `Collecting ${days(f.days)} sooner reduces receivables by ${rs(f.cash)}.` : 'These figures give no reduction in receivables.', applied: f.cash > 0 }; } }),
    rupees('opex', 'Annual operating expenses', 0, 0, 10000000000, 100000, undefined, { more: true, hint: 'Optional: rent, salaries and other overheads. Shows how many days of expenses faster collection covers.' }),
    percent('margin', 'Bank margin on stock and receivables', MARGIN, 0, 60, 5, [20, 25, 30, 40], { more: true, hint: 'Each bank sets its own. Used only for the indicative bank limit.' }),
  ],
  compute(v): Result {
    const x = inOf(v), c = cycleOf(x), caseLine = `${short(v.sales!)} sales, ${v.stock} inventory, ${v.debtors} debtor and ${v.creditors} creditor days`;
    if (!c) return none(caseLine, 'Enter annual sales or the cost of goods sold to calculate working capital.');
    const f = freedBy(x, v.cut!), short_ = c.net >= 0, perDay = v.opex! / YEAR;
    return {
      caseLine,
      headline: short_ ? { label: 'Net working capital needed', brief: 'Working capital', value: rs(c.net) } : { label: 'Net credit from suppliers', brief: 'Supplier credit', value: rs(-c.net) },
      figures: [
        { label: 'Cash conversion cycle', value: days(c.days), ...(c.days < 0 ? { tone: 'good' as const } : {}) }, { label: 'Share of annual sales', value: c.ofSales === undefined ? 'No sales' : pct(c.ofSales, 1) },
        { label: 'Funded by suppliers', value: short(c.payables) }, { label: `Collect ${days(f.days)} sooner`, value: `${f.cash > 0 ? '−' : ''}${short(f.cash)}`, ...(f.cash > 0 ? { tone: 'good' as const } : {}) },
      ],
      insight: c.days < 0 ? 'Customers pay before suppliers are due, so supplier credit funds the cycle.' : c.net < 0 ? 'Unpaid supplier bills are larger than your stock and receivables together.'
        : c.net === 0 ? 'Supplier credit covers all your stock and receivables.' : c.days === 0 ? 'Customers pay on the day suppliers are due. The balance is mostly your margin on credit sales.'
        : `You pay on day ${v.creditors} and collect on day ${c.operating}. You or a bank must fund ${c.days === 1 ? 'that day' : `those ${days(c.days)}`}.`,
      working: [
        { title: 'Cash conversion cycle', lines: [
          { label: 'Inventory days', value: String(v.stock) }, { op: '+', label: 'Debtor days', value: String(v.debtors) }, { op: '=', label: 'Operating cycle', note: 'from buying stock to being paid', value: String(c.operating) },
          { op: '−', label: 'Creditor days', value: String(v.creditors) }, { op: '=', label: 'Cash conversion cycle', value: days(c.days) },
        ] },
        { title: 'Net working capital', lines: [
          { label: 'Inventory', note: `${rs(v.cogs!)} ÷ ${YEAR} × ${v.stock}`, value: rs(c.stock) }, { op: '+', label: 'Receivables', note: `${rs(v.sales!)} ÷ ${YEAR} × ${v.debtors}`, value: rs(c.receivables) },
          { op: '−', label: 'Funded by suppliers', note: `${rs(v.cogs!)} ÷ ${YEAR} × ${v.creditors}`, value: rs(c.payables) }, { op: '=', label: 'Net working capital', value: rs(c.net) },
        ] },
        { title: 'Effect of faster collection', lines: [
          { label: 'Receivables now', note: `${days(v.debtors!)} of sales`, value: rs(c.receivables) }, { op: '−', label: 'Receivables after the change', note: `${days(v.debtors! - f.days)} of sales`, value: rs(c.receivables - f.cash) }, { op: '=', label: 'Reduction in receivables', value: rs(f.cash) },
        ] },
        ...(v.opex! > 0 ? [{ title: 'Operating expenses covered', lines: [
          { label: 'Reduction in receivables', value: rs(f.cash) }, { op: '÷' as const, label: 'Operating expenses per day', note: `${rs(v.opex!)} ÷ ${YEAR}`, value: rs(perDay) }, { op: '=' as const, label: 'Days of expenses covered', value: String(Math.floor(f.cash / perDay)) },
        ] }] : []),
      ],
      bars: {
        title: 'Components of working capital',
        rows: [{ name: 'Inventory', value: c.stock, shown: short(c.stock), lit: true }, { name: 'Receivables', value: c.receivables, shown: short(c.receivables), lit: true }, { name: 'Less: supplier credit', value: c.payables, shown: `−${short(c.payables)}` }],
        scale: { title: c.days < 0 ? `Customers pay ${days(-c.days)} before suppliers` : `Cash cycle: ${days(c.days)} to fund`, at: { name: 'You pay suppliers', value: v.creditors!, shown: `Day ${v.creditors}` }, to: { name: 'Customers pay you', value: c.operating, shown: `Day ${c.operating}` } },
        ledger: { title: 'Net working capital', rows: [{ name: 'Inventory', shown: rs(c.stock) }, { name: 'Receivables', shown: rs(c.receivables) }, { name: 'Supplier credit', shown: `−${rs(c.payables)}` }, { name: 'Net working capital', shown: rs(c.net), total: true }] },
      },
    };
  },
  gap(v) {
    const b = bankView(inOf(v), v.margin!);
    if (!b) return '';
    const li = (name: string, figure: string, says: string) => `<li><small>${name}</small><b>${figure}</b><span>${says}</span></li>`, over = 'This is above ₹5 crore, so the norm does not apply.';
    return `<h2>Indicative bank limit</h2><p>These figures follow common lending practice and are separate from the cash cycle. The bank fixes the actual limit after studying your accounts.</p><ol>` +
      li(`Cash credit at ${pct(v.margin!)} margin`, rs(b.drawing), 'Stock and receivables, less unpaid suppliers, less the margin. This is called drawing power: you can draw only up to this amount, even if the bank has sanctioned a higher limit.') +
      li('Your margin', rs(b.margin), `${pct(v.margin!)} of the stock and receivables left after unpaid suppliers. You fund this part yourself, so that the limit stays covered if some stock or receivables lose value. No RBI rule fixes the margin.`) +
      li(`Turnover norm: ${NORM.bankPct}% of sales`, b.within ? rs(b.bank) : 'Not applied', b.within ? `A business with higher sales needs more stock and receivables, so this norm fixes the minimum limit on projected sales. It applies to a micro or small enterprise for limits up to ${short(NORM.limitUpTo)}, and comes from the Nayak Committee.` : over) +
      li(`Your share in that norm: ${NORM.ownPct}%`, b.within ? rs(b.own) : 'Not applied', b.within ? `The norm takes the total need as ${NORM.needPct}% of sales, and the owner brings in this part.` : over) + '</ol>';
  },
  title: () => 'Working Capital Calculator: Cash Conversion Cycle in Days',
  description: (r) => `${r.caseLine.split(',')[0]} with ${an(r.figures[0]!.value.replace(' days', '-day'))} cash cycle needs ${r.headline.value} of working capital. Calculate yours from inventory, debtor and creditor days.`,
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
    'Rent, salaries and other expenses are not added separately. Your selling price already covers them, and receivables are counted at the selling price.',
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
