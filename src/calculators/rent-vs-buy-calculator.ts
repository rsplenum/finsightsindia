import type { Result, Spec, Values } from '../kit/types';
import { rentVsBuy } from '../../engine/planning';
import { pct, rs, short, yrs } from '../kit/format';
import { percent, rupees, years } from '../kit/parts';

const D: Values = { price: 10000000, rent: 25000, down: 20, stay: 10, loanRate: 8.5, tenure: 20, rentRise: 5, growth: 5, invest: 10, costs: 0 };
const run = (v: Values) => rentVsBuy({ price: v.price!, downPct: v.down!, costsPct: v.costs!, loanPct: v.loanRate!, loanYears: v.tenure!, rent: v.rent!, rentRisePct: v.rentRise!, homeGrowthPct: v.growth!, investPct: v.invest!, stayYears: v.stay! });
const EG = run(D)!;
const COSTS = 5, SHORT = run({ ...D, costs: COSTS, stay: 2 })!, LONG = run({ ...D, costs: COSTS })!;

const spec: Spec = {
  slug: 'rent-vs-buy-calculator',
  group: 'invest',
  name: 'Rent vs buy',
  h1: 'Rent vs buy calculator',
  lede: 'What a household has after some years of owning a home, against renting one and investing the difference.',
  fields: [
    rupees('price', 'Price of the home', D.price!, 500000, 1000000000, 500000, [5000000, 7500000, 10000000, 20000000]),
    rupees('rent', 'Rent a month for a similar home', D.rent!, 1000, 10000000, 1000, [15000, 25000, 40000, 60000]),
    percent('down', 'Down payment', D.down!, 5, 100, 5, [10, 20, 30, 50], { hint: 'As a share of the price. The rest is a home loan.' }),
    years('stay', 'Years you would stay', D.stay!, 1, 30, [5, 7, 10, 15, 20]),
    percent('loanRate', 'Home loan rate a year', D.loanRate!, 1, 20, 0.05, undefined, { more: true }),
    years('tenure', 'Loan tenure', D.tenure!, 1, 30, undefined, { more: true }),
    percent('rentRise', 'Rent rises each year', D.rentRise!, 0, 20, 0.5, undefined, { more: true }),
    percent('growth', 'The home\'s price grows each year', D.growth!, 0, 20, 0.5, undefined, { more: true }),
    percent('invest', 'Return a year on money invested instead', D.invest!, 0, 25, 0.5, undefined, { more: true }),
    percent('costs', 'One-time buying costs', D.costs!, 0, 20, 0.5, undefined, { more: true, hint: 'Stamp duty, registration and brokerage, as a share of the price. They differ by state, so this starts at 0.' }),
  ],
  compute(v): Result {
    const caseLine = `${short(v.price!)} home or ${rs(v.rent!)} a month rent, for ${yrs(v.stay!)}`;
    const r = run(v);
    if (!r) return { caseLine, problem: 'These figures do not make a home loan. Check the price, the down payment and the tenure.', headline: { label: '', value: '' }, figures: [], working: [] };
    const tie = r.tieGrowthPct, buy = r.ahead === 'buy', same = r.ahead === 'same';
    const tieSaid = tie === undefined ? 'no growth rate does it' : tie < 0 ? `a fall of ${pct(-tie)} a year` : `${pct(tie)} a year`;
    return {
      caseLine,
      headline: same ? { label: `The two end level after ${yrs(v.stay!)}`, brief: 'The two end level', value: '₹0' } : { label: `${buy ? 'Buying' : 'Renting'} ends ahead after ${yrs(v.stay!)} by`, brief: `${buy ? 'Buying' : 'Renting'} ahead by`, value: short(r.by) },
      figures: [
        { label: 'Buyer ends with', value: short(r.buyer) },
        { label: 'Renter ends with', value: short(r.renter) },
        { label: 'EMI a month', value: rs(r.emi) },
        { label: 'A tie if price moves', value: tieSaid },
      ],
      compare: [{ label: 'Buyer ends with', value: r.buyer, shown: short(r.buyer), on: buy }, { label: 'Renter ends with', value: r.renter, shown: short(r.renter), on: r.ahead === 'rent' }],
      insight: tie === undefined
        ? 'On these figures no growth in the home\'s price brings the buyer level with the renter.'
        : tie < 0
          ? `Buying stays ahead here even if the home's price does not grow at all. It falls behind only if the price drops by more than ${pct(-tie)} a year.`
          : buy
            ? `Buying stays ahead as long as the home's price grows more than ${pct(tie)} a year; this sum assumes ${pct(v.growth!)}. The answer rests on that guess and on the ${pct(v.invest!)} assumed for the renter's investments.`
            : `The home's price would have to grow ${pct(tie)} a year, not ${pct(v.growth!)}, for buying to draw level. The answer rests on that guess and on the ${pct(v.invest!)} assumed for the renter's investments.`,
      working: [
        { title: `The buyer after ${yrs(v.stay!)}`, lines: [
          { label: 'The home\'s price then', note: `${short(v.price!)} growing ${pct(v.growth!)} a year`, value: rs(r.homeValue) },
          { op: '−', label: 'Loan still owed', note: `${short(r.loan)} borrowed at ${pct(v.loanRate!)} for ${yrs(v.tenure!)}`, value: rs(r.owed) },
          ...(r.buyerInvested > 0 ? [{ op: '+' as const, label: 'Invested in months when rent would have cost more than the EMI', value: rs(r.buyerInvested) }] : []),
          { op: '=', label: 'Buyer ends with', value: rs(r.buyer) },
        ] },
        { title: `The renter after ${yrs(v.stay!)}`, lines: [
          { label: r.costs > 0 ? 'Down payment and buying costs, invested instead' : 'Down payment, invested instead', note: `${short(r.down + r.costs)} at ${pct(v.invest!)} a year`, value: rs(r.renterStart) },
          { op: '+', label: 'Monthly savings, invested', note: 'in months when the EMI would have cost more than the rent', value: rs(r.renterSaved) },
          { op: '=', label: 'Renter ends with', value: rs(r.renter) },
        ] },
        { title: 'The gap', lines: [
          { label: buy ? 'Buyer ends with' : 'Renter ends with', value: rs(Math.max(r.buyer, r.renter)) },
          { op: '−', label: buy ? 'Renter ends with' : 'Buyer ends with', value: rs(Math.min(r.buyer, r.renter)) },
          { op: '=', label: same ? 'The two end level' : `${buy ? 'Buying' : 'Renting'} ends ahead by`, value: rs(r.by) },
        ] },
      ],
      years: {
        head: ['Year', 'Rent a month (₹)', 'EMI a month (₹)', 'Home\'s price (₹)', 'Loan owed (₹)', 'Buyer has (₹)', 'Renter has (₹)'],
        partLabels: ['Buyer has', 'Renter has'],
        rows: r.rows.map((y) => ({ label: String(y.year), cells: [rs(y.rent).slice(1), rs(y.emi).slice(1), rs(y.homeValue).slice(1), rs(y.owed).slice(1), rs(y.buyer).slice(1), rs(y.renter).slice(1)], parts: [y.buyer, y.renter] })),
      },
    };
  },
  title: (r) => `Rent vs Buy Calculator: ${r.caseLine.split(' a month')[0]} rent`,
  description: (r) => `A ${r.caseLine.split(' or ')[0]} against rent of ${r.caseLine.split(' or ')[1]!.split(' rent')[0]}: after ${r.caseLine.split('for ')[1]} the buyer has ${r.figures[0]!.value}, the renter ${r.figures[1]!.value}. Every growth rate is yours to change.`,
  capsule: (r, v) => `Buying builds a share in a home; renting leaves the down payment and any monthly saving free to invest. For a ${short(v.price!)} home against rent of ${rs(v.rent!)} a month, after ${yrs(v.stay!)} the buyer has ${r.figures[0]!.value} and the renter ${r.figures[1]!.value}, if the home ${v.growth ? `grows ${pct(v.growth)} a year` : 'holds its price'} and investments earn ${v.invest ? pct(v.invest) : 'nothing'}. The answer rests on both guesses.`,
  quick(v) {
    return {
      caption: `Buying a ${short(v.price!)} home against renting at ${rs(v.rent!)} a month for ${yrs(v.stay!)}, by growth in the home's price`,
      head: ['Home\'s price grows a year', 'Buyer ends with (₹)', 'Renter ends with (₹)', 'Ahead'],
      rows: [3, 4, 5, 6, 7, 8, 10].flatMap((growth) => {
        const r = run({ ...v, growth });
        return r ? [{ cells: [pct(growth), rs(r.buyer).slice(1), rs(r.renter).slice(1), r.ahead === 'same' ? 'Level' : `${r.ahead === 'buy' ? 'Buying' : 'Renting'}, by ${short(r.by)}`], set: { growth } }] : [];
      }),
      note: 'Tap a growth rate to set the growth in the home\'s price to it. The other figures stay as you set them.',
    };
  },
  sections: [
    { h: 'What each household ends with', body: [
      'The buyer hands over the down payment and then pays an EMI. Part of each EMI is interest, which is gone; the rest repays the loan and is kept, as a larger share of the home. At the end the buyer has the home at its new price, less whatever loan is left.',
      'The renter keeps the down payment and invests it, pays rent, which is gone, and in any month when the EMI would have been larger than the rent invests the difference. At the end the renter has those investments. This page gives both households the same money to spend each month, so the two are compared like for like.',
    ] },
    { h: 'Rent is not the only money that is gone', body: [
      `Rent buys nothing lasting, and that is the usual case for buying. But a buyer loses money too: the interest on the loan, the one-time costs of buying, and what the down payment would have earned elsewhere. In the worked case, over ${yrs(D.stay!)} the renter pays ${short(EG.rentPaid)} in rent and the buyer pays ${short(EG.interestPaid)} in interest.`,
      'Which loss is larger depends mostly on the price of the home against its rent. A home that rents for little compared with its price favours renting; one that rents for a lot favours buying.',
    ] },
    { h: 'Three guesses decide the answer', body: [
      'How fast the home\'s price grows, how fast rent rises and what invested money earns are all unknown, and each is yours to set under More options. Small changes move the result a long way, because they compound for years. The "they tie" figure gives the growth in the home\'s price at which the two paths end level, to set your own belief against.',
      `The table above changes only the first guess: each step moves what the buyer ends with a long way, and can change which side is ahead. Buying costs weigh most on a short stay, because they are paid once and have few years to be earned back: if they came to ${pct(COSTS)} of the price, the home would have to grow ${pct(SHORT.tieGrowthPct!)} a year to tie over ${yrs(2)}, against ${pct(LONG.tieGrowthPct!)} over ${yrs(D.stay!)}.`,
    ] },
    { h: 'What the sum leaves out', body: [
      'Upkeep, society charges, property tax and insurance fall on the owner. Selling costs and tax on a gain reduce what the buyer finally keeps, and tax on investment gains reduces what the renter keeps. Tax relief on home-loan interest or on rent paid, for a taxpayer who qualifies, is not counted. Nor is what cannot be priced: not being asked to move, or being free to.',
      'The loan itself, month by month, is on the <a href="/emi-calculator/">EMI calculator</a>, and what paying it off early saves on the <a href="/loan-prepayment-calculator/">prepayment calculator</a>.',
    ] },
  ],
  conventions: [
    'Both households start with the down payment and the buying costs in hand, and each month both spend the larger of that month\'s rent and that month\'s EMI. Whoever pays less that month invests the difference.',
    'The loan is worked as on the EMI calculator: interest each month on the balance, the EMI rounded up to the next rupee. Once it is repaid the buyer invests the whole rent each month. The loan\'s last, smaller instalment is spread over its year.',
    'Rent rises once a year. The home\'s price, and the down payment invested instead, compound once a year. Monthly savings go in at the start of each month and earn one twelfth of the yearly return a month.',
    'Buying costs are 0 until you enter them: stamp duty and registration differ by state.',
    'The loan rate, the rise in rent, the growth in the home\'s price and the investment return are your own assumptions, the same every year: 8.5%, 5%, 5% and 10% are a worked example, not a forecast.',
    'Upkeep, property tax, selling costs and every income-tax effect are left out.',
  ],
  related: ['emi-calculator', 'loan-prepayment-calculator', 'sip-calculator', 'lumpsum-calculator'],
  card: (r) => `${r.caseLine}: ${r.headline.label.split(' ends')[0]!.toLowerCase()} ahead by ${r.headline.value}`,
};
export default spec;
