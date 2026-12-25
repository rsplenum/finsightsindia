import type { Line, Spec, Values } from '../kit/types';
import DATA from '../../engine/data/hra.json';
import { HRA_CITIES, hraExemption, rentThatFillsIt, type HraLimit, type HraOut } from '../../engine/hra';
import { pct, rs, short } from '../kit/format';
import { choice, paperSum, rupees } from '../kit/parts';

const input = (v: Values) => ({ salary: v.salary!, received: v.hra!, rent: v.rent!, namedCity: v.city === 1 });
const list = (names: string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const CITIES = list(HRA_CITIES), ADDED = list(DATA.citiesAdded), BEFORE = list(DATA.citiesBefore);
const TENTH = `${DATA.rentAboveSalaryPct}%`;
/** Each limit by the name the answer card gives it, short enough for one line on a phone. */
const limitName = (k: HraLimit, x: HraOut) => (k === 'received' ? 'HRA received' : k === 'rent' ? `Rent − ${TENTH}` : `${x.cityPct}% of salary`);
/** The old regime's slab rates above nil, for the optional line on tax saved. */
const SLABS: number[] = DATA.oldRegimeSlabRatesPct;

// The cases the words below quote, each worked by the engine.
const D = { salary: 1000000, hra: 400000, rent: 360000, city: 1, slab: 0 };
const EG = hraExemption(input(D));
const FULL = rentThatFillsIt({ salary: D.salary, received: D.hra, namedCity: true });
const MOVE = { salary: 1500000, received: 750000, rent: 960000 };
const MOVE_OLD = hraExemption({ ...MOVE, namedCity: false }), MOVE_NEW = hraExemption({ ...MOVE, namedCity: true });

const spec: Spec = {
  slug: 'hra-calculator',
  group: 'tax',
  rank: 3,
  name: 'HRA exemption',
  h1: 'HRA calculator, FY 2026-27',
  lede: 'How much of a house rent allowance is free of tax, and which of the three limits sets it.',
  fields: [
    rupees('salary', 'Basic salary and dearness allowance, a year', D.salary, 0, 1000000000, 50000, [600000, 1000000, 1500000, 2400000],
      { slide: [0, 10000000], hint: 'Basic pay for the year. Add dearness allowance only where the terms of employment provide for it. No other allowance counts.' }),
    rupees('hra', 'HRA received, a year', D.hra, 0, 1000000000, 10000, [240000, 400000, 600000, 900000], { slide: [0, 5000000] }),
    rupees('rent', 'Rent paid, a year', D.rent, 0, 1000000000, 12000, [180000, 240000, 360000, 480000, 600000],
      { slide: [0, 5000000], hint: `Twelve months of rent: ${rs(D.rent / 12)} a month is ${rs(D.rent)} a year.` }),
    choice('city', 'Where the job is', D.city, [{ value: 1, label: `Metro, 8 cities (${DATA.namedCitiesPct}%)` }, { value: 0, label: `Non-metro (${DATA.otherPlacesPct}%)` }],
      { hint: `Metro here means ${CITIES}. Any other place is non-metro.` }),
    choice('slab', 'Old-regime slab rate, to show the tax saved', D.slab, [{ value: 0, label: 'Leave out' }, ...SLABS.map((r) => ({ value: r, label: `${r}%` }))],
      { more: true, hint: 'The rate on the top part of your income in the old regime. A rough figure: surcharge is left out.' }),
  ],
  compute(v) {
    const x = hraExemption(input(v)), named = v.city === 1, rate = v.slab!;
    const win = (k: HraLimit) => (x.lowest.includes(k) ? (x.lowest.length > 1 ? 'level with the lowest' : 'the lowest of the three') : undefined);
    const rentLines: Line[] = x.rent > x.tenth
      ? [{ label: 'Rent paid for the year', value: rs(x.rent) }, { op: '−', label: `One-tenth of salary`, note: `${TENTH} of ${rs(x.salary)}`, value: rs(x.tenth) }, { op: '=', label: 'Rent above one-tenth of salary', value: rs(x.rentOver) }]
      : [{ label: 'Rent paid for the year', value: rs(x.rent) }, { label: 'One-tenth of salary', note: `${TENTH} of ${rs(x.salary)}`, value: rs(x.tenth) },
        { op: '=', label: 'Rent above one-tenth of salary', note: x.rent > 0 ? 'the rent is not above one-tenth of salary' : 'no rent is paid', value: rs(0) }];
    const saved = rate > 0 && x.exempt > 0 ? paperSum().start(`${rate}% of ${rs(x.exempt)}`, (x.exempt * rate) / 100, 'the exempt part, at your slab rate')
      .plus(`Health and Education Cess at ${DATA.cessPct}%`, (x.exempt * rate * DATA.cessPct) / 10000).total('Old-regime tax saved, about') : undefined;
    const savedTax = saved ? saved.lines.at(-1)!.value : undefined;
    const why = x.received === 0 ? 'No house rent allowance is received, so there is nothing to exempt.'
      : x.rent === 0 ? 'No rent is paid, so the whole allowance is taxed as salary.'
      : x.exempt === 0 ? `The rent is not above one-tenth of salary (${rs(x.tenth)}), so nothing is exempt and the whole allowance is taxed.`
      : x.taxable === 0 ? `The whole allowance is exempt: the rent and the ${x.cityPct}% of salary both allow at least as much as was received.`
      : x.limit === 'rent' ? `The rent sets the limit. Only rent above one-tenth of salary counts, ${rs(x.rentOver)} here, so ${rs(x.taxable)} of the allowance is taxed. Rent of ${rs(rentThatFillsIt(input(v)))} a year or more would use all that the other two limits allow.`
      : `The ${x.cityPct}% of salary sets the limit, so ${rs(x.taxable)} of the allowance is taxed however much more rent is paid.${named ? '' : ` In one of the eight metro cities the share would be ${DATA.namedCitiesPct}%.`}`;
    return {
      caseLine: `${short(x.salary)} salary, ${short(x.received)} HRA, ${short(x.rent)} rent, ${named ? 'metro' : 'non-metro'}`,
      headline: { label: 'Exempt HRA for the year', brief: 'Exempt HRA', value: rs(x.exempt) },
      figures: [
        { label: 'Taxable HRA', value: rs(x.taxable), tone: x.taxable > 0 ? 'bad' : undefined },
        { label: 'Limiting rule', value: limitName(x.limit, x) },
        ...(savedTax ? [{ label: `Tax saved at ${rate}%, about`, value: savedTax, tone: 'good' as const }] : []),
      ],
      split: x.received > 0 ? [{ label: 'Exempt', value: x.exempt, shown: rs(x.exempt) }, { label: 'Taxable', value: x.taxable, shown: rs(x.taxable) }] : undefined,
      compare: x.received > 0 ? ([['received', x.received], ['rent', x.rentOver], ['city', x.cityLimit]] as [HraLimit, number][]).map(([k, n]) => ({ label: limitName(k, x), value: n, shown: rs(n), on: k === x.limit })) : undefined,
      insight: why + ' The exemption is for the old regime only.',
      working: [
        { title: 'Limit 2: rent above one-tenth of salary', lines: rentLines },
        { title: 'The three limits: the lowest is exempt', lines: [
          { label: '1. HRA received', note: win('received'), value: rs(x.received) },
          { label: `2. Rent − ${TENTH} of salary`, note: win('rent'), value: rs(x.rentOver) },
          { label: `3. ${x.cityPct}% of salary`, note: [`${x.cityPct}% of ${rs(x.salary)}, ${named ? 'metro' : 'non-metro'}`, win('city')].filter(Boolean).join('; '), value: rs(x.cityLimit) },
          { op: '=', label: 'Exempt HRA for the year', note: `limit ${x.lowest.map((k) => ({ received: 1, rent: 2, city: 3 })[k]).join(' and ')}`, value: rs(x.exempt) },
        ] },
        { title: 'What is taxed', lines: [
          { label: 'HRA received', value: rs(x.received) },
          { op: '−', label: 'Exempt HRA', value: rs(x.exempt) },
          { op: '=', label: 'Taxable HRA', note: 'taxed as salary', value: rs(x.taxable) },
        ] },
        ...(saved ? [{ title: 'What the exemption saves in tax, roughly', lines: saved.lines }] : []),
      ],
    };
  },
  title: () => `HRA exemption calculator FY 2026-27: ${HRA_CITIES.length} metro cities at ${DATA.namedCitiesPct}%, all three limits worked`,
  description: (r) => `${r.caseLine}: ${r.headline.value} of HRA is exempt and ${r.figures[0]!.value} is taxed in FY 2026-27. All three limits worked, with Bengaluru, Hyderabad, Pune and Ahmedabad now at 50%.`,
  capsule: (r, v) => {
    const x = hraExemption(input(v));
    return `House rent allowance is free of tax up to the lowest of three amounts: the allowance received (${rs(x.received)}), the rent paid above one-tenth of salary (${rs(x.rentOver)}), and ${x.cityPct}% of salary (${rs(x.cityLimit)}). Here ${rs(x.exempt)} is exempt for the tax year ${DATA.taxYear} and ${rs(x.taxable)} is taxed as salary. The exemption is for the old regime only.`;
  },
  quick(v) {
    return {
      caption: `Exempt HRA by rent, on ${short(v.salary!)} of salary and ${short(v.hra!)} of HRA, ${v.city === 1 ? 'metro' : 'non-metro'}`,
      head: ['Rent paid', 'Exempt HRA (₹)', 'Taxable HRA (₹)'],
      rows: [10000, 15000, 20000, 25000, 30000, 40000, 50000, 60000].map((m) => {
        const x = hraExemption({ ...input(v), rent: m * 12 });
        return { cells: [`${rs(m)} a month`, rs(x.exempt).slice(1), rs(x.taxable).slice(1)], set: { rent: m * 12 } };
      }),
      note: 'Tap a rent to set a year of it, twelve times the monthly figure. Salary, HRA and the city stay as you set them.',
    };
  },
  sections: [
    { h: 'Three limits, and the lowest one counts', body: [
      `An employer pays house rent allowance as part of salary. The part that really went on rent is not taxed, within limits, and the rest is taxed like any other salary. The limits are three: the allowance received; the rent paid, less one-tenth of salary; and ${DATA.namedCitiesPct}% of salary where the job is in one of eight named cities, ${DATA.otherPlacesPct}% anywhere else. The lowest of the three is the exempt part.`,
      `Take ${short(EG.salary)} of salary, ${short(EG.received)} of allowance and ${rs(EG.rent / 12)} of rent a month in a metro. The three limits are ${rs(EG.received)}, ${rs(EG.rentOver)} and ${rs(EG.cityLimit)}. The middle one is the lowest, so ${rs(EG.exempt)} is exempt and ${rs(EG.taxable)} is taxed. At a rent of ${rs(FULL / 12)} a month or more, the whole ${short(EG.received)} would be exempt.`,
      'Salary here is narrower than the pay slip: basic pay, with dearness allowance only where the terms of employment provide for it. Every other allowance and perquisite is left out. The rule is in Schedule III of the Income-tax Act, 2025 (serial 11 of its table) and rule 279 of the Income-tax Rules, 2026.',
    ] },
    { h: 'Eight cities at 50% from 1 April 2026', body: [
      `The Income-tax Rules, 2026 came into force on 1 April 2026 and name eight cities for the ${DATA.namedCitiesPct}% limit: ${CITIES}. Until then only four stood at ${DATA.namedCitiesPct}%: ${BEFORE}. So ${ADDED} are new to the higher limit from the tax year 2026-27, and returns for the financial year 2025-26 still use the list of four.`,
      `The change matters only where the third limit is the lowest. On ${short(MOVE.salary)} of salary with ${short(MOVE.received)} of allowance and ${rs(MOVE.rent / 12)} of rent a month, the exempt part is ${rs(MOVE_OLD.exempt)} at ${DATA.otherPlacesPct}% and ${rs(MOVE_NEW.exempt)} at ${DATA.namedCitiesPct}%: ${rs(MOVE_NEW.exempt - MOVE_OLD.exempt)} more income out of tax for someone in one of the four added cities.`,
    ] },
    { h: 'Only in the old regime', body: [
      'The new regime, which applies unless a person opts out of it, allows no exemption for house rent allowance: the whole allowance is taxed. The figure on this page counts only for someone who chooses the old regime.',
      'To see which regime leaves less tax, add the exempt figure to the deductions box of the <a href="/income-tax-calculator/">income tax calculator</a>. The <a href="/salary-calculator/">in-hand salary calculator</a> starts from the CTC.',
    ] },
    { h: 'The papers that go with the claim', body: [
      `An employee claims the exemption from the employer by a declaration in Form No. ${DATA.declaration.form} (Form 12BB under the earlier rules). Where the rent for the year is above ${rs(DATA.declaration.landlordPanWhereRentAbove)}, the form asks for the landlord's name, address and Permanent Account Number, and for the relationship with the landlord, if any.`,
      `A tenant who pays more than ${rs(DATA.tdsOnRent.rentAMonthAbove)} of rent a month deducts tax at ${DATA.tdsOnRent.ratePct}% from the rent and pays it to the Government. Someone who pays rent but gets no house rent allowance has a separate, smaller deduction: rent above ${DATA.noAllowance.rentAboveIncomePct}% of total income, up to ${rs(DATA.noAllowance.capAMonth)} a month or ${DATA.noAllowance.capIncomePct}% of total income, whichever is less (section ${DATA.noAllowance.law.split(' ')[1]} of the 2025 Act, which was section 80GG of the 1961 Act). This page does not work that deduction out.`,
    ] },
    { h: 'What this page leaves out', body: [
      'The page works the year as one period, with the same salary, allowance, rent and city for all twelve months. The rule itself is applied for the period a home was occupied, so a year in which the rent, the pay or the city changed is worked in parts, one for each stretch, and the parts added.',
      'The exemption needs rent actually paid for a home the employee lives in and does not own. The page takes the rent as typed and checks neither.',
    ] },
  ],
  conventions: [
    `For the tax year ${DATA.taxYear} (${DATA.period}), under rule 279 of the Income-tax Rules, 2026, in force from 1 April 2026.`,
    `Exempt HRA = the lowest of: the HRA received; the rent paid less ${TENTH} of salary; ${DATA.namedCitiesPct}% of salary in ${CITIES}, ${DATA.otherPlacesPct}% in any other place.`,
    'Salary is basic pay plus dearness allowance where the terms of employment provide for it. No other allowance or perquisite is counted, and the page takes the figure as typed.',
    'Every figure is taken to the rupee, so the exempt part and the taxed part add to the allowance exactly.',
    'The year is worked as one period: the same salary, allowance, rent and city for all twelve months.',
    `The optional tax saved is the exempt part at the slab rate you choose plus the ${DATA.cessPct}% cess. It leaves out surcharge and is exact only where the whole exempt part falls in one slab.`,
  ],
  sources: DATA.sources.filter((s) => s.sure === 'verified').map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  related: ['income-tax-calculator', 'salary-calculator', 'capital-gains-tax-calculator', 'rent-vs-buy-calculator', 'epf-calculator', 'home-loan-emi-calculator'],
  // The opening case, said short for the home page: the card is only ever drawn for it.
  card: (r) => `${short(D.salary)} basic, ${rs(D.rent / 12)} rent a month: ${r.headline.value} exempt`,
};
export default spec;
