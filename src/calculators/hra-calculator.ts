import type { Line, Spec, Values } from '../kit/types';
import DATA from '../../engine/data/hra.json';
import { HRA_CITIES, hraExemption, rentThatFillsIt, type HraLimit, type HraOut } from '../../engine/hra';
import { pct, rs, short } from '../kit/format';
import { choice, paperSum, rupees } from '../kit/parts';

const input = (v: Values) => ({ salary: v.salary!, received: v.hra!, rent: v.rent!, namedCity: v.city === 1 });
const list = (names: string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const CITIES = list(HRA_CITIES);
const TENTH = `${DATA.rentAboveSalaryPct}%`;
/** Each limit by the name the answer card gives it, short enough for one line on a phone. */
const limitName = (k: HraLimit, x: HraOut) => (k === 'received' ? 'HRA received' : k === 'rent' ? `Rent − ${TENTH}` : `${x.cityPct}% of salary`);
/** The old regime's slab rates above nil, for the optional line on tax saved. */
const SLABS: number[] = DATA.oldRegimeSlabRatesPct;

/** The case the page opens at. */
const D = { salary: 1000000, hra: 400000, rent: 360000, city: 1, slab: 0 };

/** What a link may say in place of the number: a city's name, or "metro" and "non-metro". */
const CITY_WORDS: Record<string, number> = { ...Object.fromEntries(HRA_CITIES.map((c) => [c.toLowerCase(), 1])), bangalore: 1, bombay: 1, metro: 1, 'non-metro': 0, other: 0 };

const spec: Spec = {
  slug: 'hra-calculator',
  group: 'tax',
  rank: 3,
  name: 'HRA exemption',
  h1: 'HRA calculator, FY 2026-27',
  lede: 'Exempt and taxable HRA in the old tax regime.',
  fields: [
    rupees('salary', 'Yearly basic + DA', D.salary, 0, 1000000000, 50000, [600000, 1000000, 1500000, 2000000],
      { slide: [0, 10000000], hint: 'Include dearness allowance only if it forms part of your retirement benefits.' }),
    rupees('hra', 'Yearly HRA received', D.hra, 0, 1000000000, 10000, [240000, 400000, 600000, 800000], { slide: [0, 5000000] }),
    rupees('rent', 'Yearly rent paid', D.rent, 0, 1000000000, 12000, [180000, 240000, 360000, 600000],
      { slide: [0, 5000000], hint: `${rs(D.rent / 12)} a month is ${rs(D.rent)} a year.` }),
    choice('city', 'Work location', D.city, [{ value: 1, label: `Metro, 8 cities (${DATA.namedCitiesPct}%)` }, { value: 0, label: `Non-metro (${DATA.otherPlacesPct}%)` }],
      { words: CITY_WORDS, hint: `Metro: ${CITIES}.` }),
    choice('slab', 'Old regime slab rate, to see tax saved', D.slab, [{ value: 0, label: 'Skip' }, ...SLABS.map((r) => ({ value: r, label: `${r}%` }))],
      { more: true, hint: 'Your highest slab rate in the old regime. The estimate excludes surcharge.' }),
  ],
  compute(v) {
    const x = hraExemption(input(v)), named = v.city === 1, rate = v.slab!;
    const win = (k: HraLimit) => (x.lowest.includes(k) ? (x.lowest.length > 1 ? 'tied for lowest' : 'lowest') : undefined);
    const rentLines: Line[] = x.rent > x.tenth
      ? [{ label: 'Yearly rent paid', value: rs(x.rent) }, { op: '−', label: `${TENTH} of salary`, note: `${TENTH} of ${rs(x.salary)}`, value: rs(x.tenth) }, { op: '=', label: `Rent above ${TENTH} of salary`, value: rs(x.rentOver) }]
      : [{ label: 'Yearly rent paid', value: rs(x.rent) }, { label: `${TENTH} of salary`, note: `${TENTH} of ${rs(x.salary)}`, value: rs(x.tenth) },
        { op: '=', label: `Rent above ${TENTH} of salary`, note: x.rent > 0 ? 'rent does not exceed this' : 'no rent paid', value: rs(0) }];
    const saved = rate > 0 && x.exempt > 0 ? paperSum().start(`${rate}% of ${rs(x.exempt)}`, (x.exempt * rate) / 100, 'exempt HRA at your slab rate')
      .plus(`Health and Education Cess at ${DATA.cessPct}%`, (x.exempt * rate * DATA.cessPct) / 10000).total('Estimated old regime tax saved') : undefined;
    const savedTax = saved ? saved.lines.at(-1)!.value : undefined;
    const why = x.received === 0 ? 'You receive no HRA, so there is no exemption.'
      : x.rent === 0 ? 'You pay no rent, so your full HRA is taxable.'
      : x.exempt === 0 ? `Your rent is within ${TENTH} of salary (${rs(x.tenth)}), so your full HRA is taxable.`
      : x.taxable === 0 ? 'Your full HRA is exempt.'
      : x.limit === 'rent' ? `Your rent sets the limit. A rent of ${rs(rentThatFillsIt(input(v)))} a year would give the maximum exemption.`
      : `The ${x.cityPct}% of salary limit applies, so a higher rent will not increase the exemption.`;
    return {
      caseLine: `${short(x.salary)} salary, ${short(x.received)} HRA, ${short(x.rent)} rent, ${named ? 'metro' : 'non-metro'}`,
      headline: { label: 'Exempt HRA', value: rs(x.exempt) },
      figures: [
        { label: 'Taxable HRA', value: rs(x.taxable), tone: x.taxable > 0 ? 'bad' : undefined },
        { label: 'Limit that applies', value: limitName(x.limit, x) },
        ...(x.received > 0 ? [{ label: 'Share of HRA exempt', value: pct((x.exempt / x.received) * 100) }] : []),
        ...(savedTax ? [{ label: `Tax saved at ${rate}%`, value: savedTax, tone: 'good' as const }] : []),
      ],
      split: x.received > 0 ? [{ label: 'Exempt', value: x.exempt, shown: rs(x.exempt) }, { label: 'Taxable', value: x.taxable, shown: rs(x.taxable) }] : undefined,
      bars: { title: 'The three HRA limits', rows: [{ name: 'HRA received', value: x.received, shown: rs(x.received), lit: x.limit === 'received' }, { name: `Rent − ${TENTH} of salary`, value: x.rentOver, shown: rs(x.rentOver), lit: x.limit === 'rent' }, { name: `${x.cityPct}% of salary`, value: x.cityLimit, shown: rs(x.cityLimit), lit: x.limit === 'city' }],
        ...(x.received > 0 ? { scale: { title: 'Rent for the maximum exemption', at: { name: 'Yearly rent paid', value: x.rent, shown: rs(x.rent) }, to: { name: 'Yearly rent needed', value: rentThatFillsIt(input(v)), shown: rs(rentThatFillsIt(input(v))) } } } : {}),
        ledger: { title: 'In a month', rows: [{ name: 'Exempt HRA', shown: rs(x.exempt / 12) }, { name: 'Taxable HRA', shown: rs(x.taxable / 12) }] } },
      insight: why,
      working: [
        { title: `Rent above ${TENTH} of salary`, lines: rentLines },
        { title: 'Lowest of the three limits', lines: [
          { label: '1. HRA received', note: win('received'), value: rs(x.received) },
          { label: `2. Rent − ${TENTH} of salary`, note: win('rent'), value: rs(x.rentOver) },
          { label: `3. ${x.cityPct}% of salary`, note: [`${x.cityPct}% of ${rs(x.salary)}, ${named ? 'metro' : 'non-metro'}`, win('city')].filter(Boolean).join('; '), value: rs(x.cityLimit) },
          { op: '=', label: 'Exempt HRA', note: `limit ${x.lowest.map((k) => ({ received: 1, rent: 2, city: 3 })[k]).join(' and ')}`, value: rs(x.exempt) },
        ] },
        { title: 'Taxable HRA', lines: [
          { label: 'HRA received', value: rs(x.received) },
          { op: '−', label: 'Exempt HRA', value: rs(x.exempt) },
          { op: '=', label: 'Taxable HRA', note: 'taxed as salary', value: rs(x.taxable) },
        ] },
        ...(saved ? [{ title: 'Estimated tax saved', lines: saved.lines }] : []),
      ],
    };
  },
  title: () => `HRA Exemption Calculator FY 2026-27: ${HRA_CITIES.length} Cities at ${DATA.namedCitiesPct}%`,
  description: (r) => `${r.caseLine}: ${r.headline.value} of HRA is exempt and ${r.figures[0]!.value} is taxable in FY 2026-27. Eight cities now get the 50% limit.`,
  capsule: (r, v) => {
    const x = hraExemption(input(v));
    return `HRA exemption is the lowest of three amounts: HRA received (${rs(x.received)}), rent paid less ${TENTH} of salary (${rs(x.rentOver)}), and ${x.cityPct}% of salary (${rs(x.cityLimit)}). For the tax year ${DATA.taxYear}, ${rs(x.exempt)} is exempt and ${rs(x.taxable)} is taxable as salary. The exemption is available only in the old tax regime.`;
  },
  quick(v) {
    return {
      caption: `HRA exemption by monthly rent, ${short(v.salary!)} salary and ${short(v.hra!)} HRA, ${v.city === 1 ? 'metro' : 'non-metro'}`,
      head: ['Monthly rent', 'Exempt HRA (₹)', 'Taxable HRA (₹)'],
      rows: [10000, 15000, 20000, 30000, 40000, 50000].map((m) => {
        const x = hraExemption({ ...input(v), rent: m * 12 });
        return { cells: [rs(m), rs(x.exempt).slice(1), rs(x.taxable).slice(1)], set: { rent: m * 12 } };
      }),
      note: 'Tap a row to load it. Other inputs stay the same.',
    };
  },
  conventions: [
    `For the tax year ${DATA.taxYear} (${DATA.period}), under rule 279 of the Income-tax Rules, 2026.`,
    'Salary means basic pay plus dearness allowance where the terms of employment provide for it. Other allowances are excluded.',
    'Salary, HRA, rent and location are taken as the same for all 12 months.',
    `The tax saved is an estimate: exempt HRA × slab rate, plus ${DATA.cessPct}% cess, without surcharge.`,
  ],
  sources: DATA.sources.filter((s) => s.sure === 'verified').map((s) => ({ label: `${s.what}: ${s.label}`, href: s.url, date: s.read })),
  related: ['income-tax-calculator', 'salary-calculator', 'capital-gains-tax-calculator', 'rent-vs-buy-calculator', 'epf-calculator', 'home-loan-emi-calculator'],
  // The opening case, said short for the home page: the card is only ever drawn for it.
  card: (r) => `${short(D.salary)} basic, ${rs(D.rent / 12)} rent a month: ${r.headline.value} exempt`,
};
export default spec;
