import type { Result, Spec, Values } from '../kit/types';
import { rentVsBuy } from '../../engine/planning';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D: Values = { price: 10000000, rent: 25000, down: 20, stay: 10, loanRate: 8.5, tenure: 20, rentRise: 5, growth: 5, invest: 10, costs: 0 };
const run = (v: Values) => rentVsBuy({ price: v.price!, downPct: v.down!, costsPct: v.costs!, loanPct: v.loanRate!, loanYears: v.tenure!, rent: v.rent!, rentRisePct: v.rentRise!, homeGrowthPct: v.growth!, investPct: v.invest!, stayYears: v.stay! });

const spec: Spec = {
  slug: 'rent-vs-buy-calculator',
  group: 'invest',
  name: 'Rent vs buy',
  h1: 'Rent vs buy calculator',
  lede: 'Compare your net worth after buying a home with renting and investing the difference.',
  fields: [
    rupees('price', 'Home price', D.price!, 500000, 1000000000, 500000, [5000000, 7500000, 10000000, 20000000]),
    rupees('rent', 'Monthly rent for a similar home', D.rent!, 1000, 10000000, 1000, [15000, 25000, 40000, 60000]),
    percent('down', 'Down payment', D.down!, 5, 100, 5, [10, 20, 30, 50], { half: true, hint: 'As a % of the price. The rest is a home loan.' }),
    years('stay', 'Years you plan to stay', D.stay!, 1, 30, [5, 10, 15, 20], { half: true }),
    percent('loanRate', 'Home loan rate a year', D.loanRate!, 1, 20, 0.05, undefined, { more: true }),
    years('tenure', 'Loan tenure', D.tenure!, 1, 30, undefined, { more: true }),
    percent('rentRise', 'Annual rent increase', D.rentRise!, 0, 20, 0.5, undefined, { more: true }),
    percent('growth', 'Annual home price growth', D.growth!, 0, 20, 0.5, undefined, { more: true }),
    percent('invest', 'Annual return on investments', D.invest!, 0, 25, 0.5, undefined, { more: true }),
    percent('costs', 'One-time buying costs', D.costs!, 0, 20, 0.5, undefined, { more: true, hint: 'Stamp duty, registration and brokerage, as a % of the price. They vary by state, so this starts at 0.' }),
  ],
  compute(v): Result {
    const caseLine = `${short(v.price!)} home or ${rs(v.rent!)} a month rent, for ${yrs(v.stay!)}`;
    const r = run(v);
    if (!r) return { caseLine, problem: 'These figures do not make a home loan. Check the price, the down payment and the tenure.', headline: { label: '', value: '' }, figures: [], working: [] };
    const tie = r.tieGrowthPct, buy = r.ahead === 'buy', same = r.ahead === 'same';
    const tieSaid = tie === undefined ? 'None' : tie < 0 ? `−${pct(-tie)} a year` : `${pct(tie)} a year`;
    return {
      caseLine,
      headline: same ? { label: `Buying and renting are equal after ${yrs(v.stay!)}`, brief: 'Equal', value: '₹0' } : { label: `${buy ? 'Buying' : 'Renting'} is ahead after ${yrs(v.stay!)} by`, brief: `${buy ? 'Buying' : 'Renting'} ahead by`, value: short(r.by) },
      figures: [
        { label: 'Buyer\'s net worth', value: short(r.buyer) },
        { label: 'Renter\'s net worth', value: short(r.renter) },
        { label: 'EMI', value: rs(r.emi) },
        { label: 'Break-even growth', value: tieSaid },
      ],
      insight: tie === undefined
        ? 'On these figures, no rate of home price growth makes buying match renting.'
        : tie < 0
          ? `Buying stays ahead even if the home price does not grow. It falls behind only if the price drops by more than ${pct(-tie)} a year.`
          : buy
            ? `Buying stays ahead if the home price grows more than ${pct(tie)} a year. This case assumes ${pct(v.growth!)}, and a ${pct(v.invest!)} return on the renter's investments.`
            : `Buying breaks even only if the home price grows ${pct(tie)} a year. This case assumes ${pct(v.growth!)}, and a ${pct(v.invest!)} return on the renter's investments.`,
      working: [
        { title: `Buyer's net worth after ${yrs(v.stay!)}`, lines: [
          { label: 'Home value then', note: `${short(v.price!)} growing ${pct(v.growth!)} a year`, value: rs(r.homeValue) },
          { op: '−', label: 'Outstanding loan', note: `${short(r.loan)} borrowed at ${pct(v.loanRate!)} for ${yrs(v.tenure!)}`, value: rs(r.owed) },
          ...(r.buyerInvested > 0 ? [{ op: '+' as const, label: 'Savings invested', note: 'once rent is higher than the EMI', value: rs(r.buyerInvested) }] : []),
          { op: '=', label: 'Buyer\'s net worth', value: rs(r.buyer) },
        ] },
        { title: `Renter's net worth after ${yrs(v.stay!)}`, lines: [
          { label: r.costs > 0 ? 'Down payment and costs, invested' : 'Down payment, invested', note: `${short(r.down + r.costs)} at ${pct(v.invest!)} a year`, value: rs(r.renterStart) },
          { op: '+', label: 'Monthly savings, invested', note: 'while the EMI is higher than the rent', value: rs(r.renterSaved) },
          { op: '=', label: 'Renter\'s net worth', value: rs(r.renter) },
        ] },
        { title: 'Difference', lines: [
          { label: buy ? 'Buyer\'s net worth' : 'Renter\'s net worth', value: rs(Math.max(r.buyer, r.renter)) },
          { op: '−', label: buy ? 'Renter\'s net worth' : 'Buyer\'s net worth', value: rs(Math.min(r.buyer, r.renter)) },
          { op: '=', label: same ? 'No difference' : `${buy ? 'Buying' : 'Renting'} is ahead by`, value: rs(r.by) },
        ] },
      ],
      years: {
        head: ['Year', 'Rent a month (₹)', 'EMI a month (₹)', 'Home value (₹)', 'Loan outstanding (₹)', 'Buyer\'s net worth (₹)', 'Renter\'s net worth (₹)'],
        partLabels: ['Buyer', 'Renter'],
        rows: r.rows.map((y) => ({ label: String(y.year), cells: [rs(y.rent).slice(1), rs(y.emi).slice(1), rs(y.homeValue).slice(1), rs(y.owed).slice(1), rs(y.buyer).slice(1), rs(y.renter).slice(1)], parts: [y.buyer, y.renter] })),
      },
    };
  },
  title: (r) => `Rent vs Buy Calculator: ${r.caseLine.split(' a month')[0]} rent`,
  description: (r) => `A ${r.caseLine.split(' or ')[0]} against rent of ${r.caseLine.split(' or ')[1]!.split(' rent')[0]}: after ${r.caseLine.split('for ')[1]} the buyer has ${r.figures[0]!.value}, the renter ${r.figures[1]!.value}. Change every growth rate.`,
  capsule: (r, v) => `For a ${short(v.price!)} home against rent of ${rs(v.rent!)} a month, ${/^Buying and/.test(r.headline.label) ? `buying and renting are equal after ${yrs(v.stay!)}` : `${r.headline.label.split(' ')[0]!.toLowerCase()} is ahead by ${r.headline.value} after ${yrs(v.stay!)}`}. The buyer's net worth is ${r.figures[0]!.value}. The renter, who invests the down payment and monthly savings, has ${r.figures[1]!.value}. This assumes the home ${v.growth ? `grows ${pct(v.growth)} a year` : 'price stays flat'} and investments earn ${v.invest ? pct(v.invest) : 'nothing'}. Both are assumptions you can change.`,
  quick(v) {
    return {
      caption: `Buy a ${short(v.price!)} home or rent at ${rs(v.rent!)} a month for ${yrs(v.stay!)}, by home price growth`,
      head: ['Home price growth a year', 'Buyer\'s net worth (₹)', 'Renter\'s net worth (₹)', 'Ahead'],
      rows: [3, 4, 5, 6, 7, 8, 10].flatMap((growth) => {
        const r = run({ ...v, growth });
        return r ? [{ cells: [pct(growth), rs(r.buyer).slice(1), rs(r.renter).slice(1), r.ahead === 'same' ? 'Equal' : `${r.ahead === 'buy' ? 'Buying' : 'Renting'}, by ${short(r.by)}`], set: { growth } }] : [];
      }),
      note: 'Tap a growth rate to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    'Both households start with the same cash and have the same monthly outgo. Whoever pays less in a month invests the difference.',
    'Rent and home price rise once a year. Investments earn one-twelfth of the annual return each month.',
    'The 8.5% loan rate, 5% rent increase, 5% price growth and 10% return are examples, not forecasts. Change them under More options.',
    'Buying costs start at 0. Maintenance, property tax, selling costs and tax benefits are not included.',
  ],
  related: ['emi-calculator', 'loan-prepayment-calculator', 'sip-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.label.split(' is ')[0]!.toLowerCase()} ahead by ${r.headline.value}`,
};
export default spec;
