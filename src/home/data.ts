/** Everything the home page shows when it opens, worked when the site is built. Each figure
 * is the engine's own, read from a calculator's `Result` or from the engine module that page uses; this file only lays them
 * out to scale (a bar's width, a point on a curve). A card's switch chooses among cases worked here. The hero and the search
 * go further: they run the calculators themselves in the browser, on the figure typed (src/home/home.ts). */
import { familyTone, iconHtml } from '../kit/icons';
import { ORDER, SPECS, TOOLS, bySlug, defaults, inGroup, worked } from '../kit/registry';
import { GROUPS, type Spec, type Values } from '../kit/types';
import { inWords, pct, rs, short, span, yrs } from '../kit/format';
import { IN_LOCALE } from '../kit/locale';
import { SLIDE, held, toPos } from '../kit/render';
import { showDate } from '../kit/site';
import { loanInReach, type Holds } from '../../engine/home-loan';
import { hraExemption, type HraLimit } from '../../engine/hra';
import { compare, type Age } from '../../engine/income-tax';
import { emiLoan, rateChange } from '../../engine/loans';
import HRA from '../../engine/data/hra.json';
import TAX from '../../engine/data/income-tax.json';
import { link, parted, view } from './view';

const spec = (slug: string): Spec => { const s = bySlug(slug); if (!s) throw new Error(`preview: no calculator at ${slug}`); return s; };
/** A printed figure back as a number, to place it on a scale: "₹2,400" is 2400. */
const num = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const round2 = (x: number) => Math.round(x * 100) / 100;
const list = (names: string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const must = (ok: boolean, what: string) => { if (!ok) throw new Error(`preview: ${what}`); };

/** A smooth line through points that never rises above or dips below them between two points (monotone cubic), as an SVG
 * path in a 100 by 100 box. The points are the engine's; the curve between them is only the pen. */
function curve(pts: [number, number][]): string {
  const n = pts.length, dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1]![0] - pts[i]![0]); m.push((pts[i + 1]![1] - pts[i]![1]) / dx[i]!); }
  t.push(m[0]!);
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1]! * m[i]! <= 0 ? 0 : (2 * m[i - 1]! * m[i]!) / (m[i - 1]! + m[i]!));
  t.push(m[n - 2]!);
  let d = `M${round2(pts[0]![0])} ${round2(pts[0]![1])}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!, h = dx[i]! / 3;
    d += `C${round2(x0 + h)} ${round2(y0 + t[i]! * h)} ${round2(x1 - h)} ${round2(y1 - t[i + 1]! * h)} ${round2(x1)} ${round2(y1)}`;
  }
  return d;
}
/** The same points read at every whole step from 0 to 100 across, joined by straight lines: what the pen moves through
 * while one case's line turns into another's. Past the last point the line lies on the ground (100). */
function sampled(pts: [number, number][]): number[] {
  return Array.from({ length: 101 }, (_, x) => {
    const i = pts.findIndex((p) => p[0] >= x);
    if (i < 0) return 100;
    if (i === 0) return pts[0]![1];
    const [x0, y0] = pts[i - 1]!, [x1, y1] = pts[i]!;
    return round2(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  });
}

// ── The hero's worked sum: four calculators, each with one figure to type, drag or tap. ──
const SHOWN: { slug: string; tab: string; field: string; ask: string; picks: number[]; pick?: (v: number) => string }[] = [
  { slug: 'emi-calculator', tab: 'EMI', field: 'amount', ask: 'Loan amount', picks: [2000000, 3000000, 5000000, 10000000] },
  { slug: 'sip-calculator', tab: 'SIP', field: 'monthly', ask: 'Monthly SIP', picks: [5000, 10000, 20000, 50000] },
  { slug: 'ppf-calculator', tab: 'PPF', field: 'yearly', ask: 'Annual deposit', picks: [12000, 60000, 100000, 150000] },
  { slug: 'salary-calculator', tab: 'In-hand salary', field: 'ctc', ask: 'Annual CTC', picks: [600000, 1200000, 2000000, 3000000], pick: (v) => `${v / 1e5} LPA` },
];
export const hero = SHOWN.map(({ slug, tab, field, ask, picks, pick }) => {
  const s = spec(slug), v = defaults(s), f = s.fields.find((x) => x.id === field);
  if (!f || f.kind !== 'rupees') throw new Error(`preview: ${slug} has no amount box named ${field}`);
  const name = /^[A-Z]+$/.test(s.name) ? s.name : s.name.toLowerCase();
  return {
    slug, tab, field, ask, value: f.value, min: f.min, max: f.max,
    cta: `Open the ${name} calculator with these figures`,
    picks: picks.map((p) => ({ v: p, label: (pick ?? IN_LOCALE.chip)(p) })),
    // What the page shows before any script has run: the calculator's own opening case.
    view: view(s.compute(v)), href: link(s, v), said: inWords(f.value), typed: IN_LOCALE.group(f.value), at: Math.round(toPos(f, f.value) * SLIDE),
  };
});

// ── 1. Home loan EMI, and what a rise in a floating rate does to it when the EMI is kept. ──
export const home = (() => {
  const s = spec('home-loan-emi-calculator'), v = defaults(s);
  const loan = { amount: v.amount!, ratePct: v.rate!, months: v.years! * 12 }, base = emiLoan(loan);
  if (!base) throw new Error('preview: the home loan card needs a loan');
  must(base.years.every((y) => y.instalments === 12), 'the home loan card reads a loan in whole years');
  const top = base.first * 12;
  const states = [0, 0.5, 1].map((rise) => {
    let years = base.years.map((y) => ({ repaid: y.principal, interest: y.interest, owed: y.closing, hot: false }));
    let interest = base.interest, caseLine = s.compute({ ...v, rise: 0 }).caseLine, head = 'Monthly EMI';
    let shock = [`${pct(v.rate!)} for all ${yrs(v.years!)}`], foot = '';
    if (rise > 0) {
      const newPct = +(v.rate! + rise).toFixed(2), c = rateChange({ ...loan, after: v.after! * 12, newPct });
      if (!c || !c.keepEmi) throw new Error('preview: the home loan card needs a rise the EMI can bear');
      // The years before the rise are the loan's own; the years after it are the balance paid down at the same EMI.
      let owed = c.owed;
      const later = c.keepEmi.years.map((y) => { const repaid = y.paid - y.interest; must(owed - repaid === y.closing, 'a year after the rise does not add up'); owed = y.closing; return { repaid, interest: y.interest, owed, hot: true }; });
      years = [...years.slice(0, v.after!), ...later];
      // The interest of every year, added up, against the engine's own total: the loan's interest and what the rise adds.
      interest = years.reduce((a, y) => a + y.interest, 0);
      must(interest === base.interest + c.moreIfEmiKept!, 'the years after the rise do not add up to the engine\'s interest');
      caseLine = `${short(v.amount!)} at ${pct(v.rate!)}, rising to ${pct(newPct)} after ${yrs(v.after!)}`;
      head = 'EMI kept at';
      shock = [`${span(c.monthsMore!)} longer`, `${short(c.moreIfEmiKept!)} more interest`];
      foot = `To finish in ${yrs(v.years!)} instead, the EMI rises to ${rs(c.emiAfter)}.`;
    }
    must(years.reduce((a, y) => a + y.repaid, 0) === v.amount, 'the years do not repay the loan');
    const turn = years.findIndex((y) => y.repaid > y.interest) + 1;
    return {
      label: rise ? `+${pct(rise)} hike` : pct(v.rate!), caseLine, head, shock, turn,
      foot: foot || (turn ? `From year ${turn}, more of a year's EMIs repays the loan than pays interest.` : ''),
      rest: [short(v.amount!), short(interest), short(v.amount! + interest)],
      href: link(s, { ...v, rise }),
      years: years.map((y) => ({ hRepaid: round2((y.repaid / top) * 100), hInterest: round2((y.interest / top) * 100), hot: y.hot, cells: [short(y.repaid), short(y.interest), short(y.owed)] })),
    };
  });
  return {
    name: 'Home loan EMI and a rate rise', on: 0, states, most: Math.max(...states.map((x) => x.years.length)),
    value: rs(base.first), unit: 'a month', names: ['Loan repaid', 'Interest paid', 'Still owed'], restNames: ['Loan repaid', 'Interest paid', 'Repaid in all'],
  };
})();

// ── 2. SWP: what is left at each year's end, at three monthly draws. One lasts; two run out. ──
export const swp = (() => {
  const s = spec('swp-calculator'), v = defaults(s);
  const runs = [40000, 50000, 60000].map((monthly) => {
    const vv = { ...v, monthly }, r = s.compute(vv);
    return { vv, r, rows: r.years!.rows.map((row) => ({ year: Number(row.label), monthly: num(row.cells[0]!), left: row.parts[0]! })) };
  });
  const years = v.years!, top = Math.max(v.corpus!, ...runs.flatMap((x) => x.rows.map((y) => y.left)));
  const at = (year: number, left: number): [number, number] => [round2((year / years) * 100), round2(100 - (left / top) * 88)];
  const states = runs.map(({ vv, r, rows }) => {
    const mark = r.years!.mark, lasts = !mark;
    // A plan that runs out ends where the money does, part of the way through its last year.
    const pts: [number, number][] = lasts
      ? [at(0, v.corpus!), ...rows.map((x) => at(x.year, x.left))]
      : [at(0, v.corpus!), ...rows.slice(0, -1).map((x) => at(x.year, x.left)), at(r.split![0]!.value / 12, 0)];
    const line = curve(pts), end = pts.at(-1)!, peak = rows.reduce((a, b) => (b.left > a.left ? b : a));
    return {
      label: rs(vv.monthly!), lasts, caseLine: `${short(v.corpus!)}, ${rs(vv.monthly!)} a month rising ${pct(v.rise!)} a year, at ${pct(v.rate!)}`,
      head: r.headline.label, value: r.headline.value, note: mark ? mark.note : `Lasts all ${yrs(years)}`,
      rest: [rs(vv.monthly!), r.figures[0]!.value], href: link(s, vv),
      line, area: `${line}L${end[0]} 100L0 100Z`, ys: sampled(pts), end,
      peak: peak.left > v.corpus! ? { at: at(peak.year, peak.left), text: `${short(peak.left)} in year ${peak.year}` } : undefined,
      steps: rows.map((x, i) => { const p = !lasts && i === rows.length - 1 ? end : at(x.year, x.left); return { x: p[0], ys: [p[1]], tag: `Year ${x.year}`, cells: [rs(x.monthly), short(x.left)] }; }),
    };
  });
  return { name: s.name, on: 1, span: years, states, names: ['Monthly draw', 'Left at year end'], restNames: ['First monthly draw', 'Withdrawn in all'] };
})();

// ── 3. Old regime or new: the two taxes on one salary, at three amounts of deductions, and where the old one wins. ──
export const tax = (() => {
  const s = spec('income-tax-calculator'), v = defaults(s);
  const runs = [150000, 350000, 550000].map((deductions) => ({ deductions, c: compare({ salary: v.salary!, other: v.other!, age: v.age as Age, deductions }) }));
  const even = runs[0]!.c.breakEven;
  if (even === undefined) throw new Error('preview: the tax card needs a salary on which deductions can make the old regime lower');
  const most = Math.max(...runs.flatMap((x) => [x.c.new.tax, x.c.old.tax]));
  const states = runs.map(({ deductions, c }) => ({
    label: IN_LOCALE.chip(deductions), caseLine: `${short(v.salary!)} salary, ${short(deductions)} of deductions in the old regime`,
    head: c.lower === 'same' ? 'Both regimes come to' : `Lower in the ${c.lower} regime by`, value: rs(c.lower === 'same' ? c.new.tax : c.saving),
    rows: [{ shown: rs(c.new.tax), width: round2((c.new.tax / most) * 100), low: c.lower === 'new' }, { shown: rs(c.old.tax), width: round2((c.old.tax / most) * 100), low: c.lower === 'old' }],
    href: link(s, { ...v, deductions }),
  }));
  // The engine's break-even is the least deductions at which the old regime's tax is the lower one: it wins from that figure.
  return { name: 'Old or new tax regime', year: `FY ${TAX.taxYear}`, on: 0, states, rowNames: ['New regime', 'Old regime'], even: `Old regime wins from ${rs(even)} in deductions` };
})();

// ── 4. Step-up SIP: what was put in against what it grew by, at three yearly rises. ──
export const sip = (() => {
  const s = spec('step-up-sip-calculator'), v = defaults(s);
  const runs = [0, 10, 15].map((step) => {
    const vv = { ...v, step }, r = s.compute(vv);
    return { vv, r, rows: r.years!.rows.map((row) => ({ year: Number(row.label), put: row.parts[0]!, grew: row.parts[1]! })) };
  });
  const years = v.years!, top = Math.max(...runs.flatMap((x) => x.rows.flatMap((y) => [y.put, y.grew])));
  const at = (year: number, x: number): [number, number] => [round2((year / years) * 100), round2(100 - (x / top) * 90)];
  const states = runs.map(({ vv, r, rows }) => {
    const put: [number, number][] = [at(0, 0), ...rows.map((x) => at(x.year, x.put))], grew: [number, number][] = [at(0, 0), ...rows.map((x) => at(x.year, x.grew))];
    const i = rows.findIndex((x) => x.grew > x.put);
    // Where the two lines cross, between the last year growth was behind and the first it is ahead: only to place the badge.
    const cross = i > 0 ? (() => { const a = rows[i - 1]!, b = rows[i]!, f = (a.put - a.grew) / (a.put - a.grew + (b.grew - b.put)); return { year: b.year, at: at(a.year + f, a.put + (b.put - a.put) * f) }; })() : undefined;
    return {
      label: pct(vv.step!), caseLine: r.caseLine, head: r.headline.label, value: r.headline.value, href: link(s, vv),
      rest: [r.figures[0]!.value, r.figures[1]!.value, r.figures[2]!.value],
      put: curve(put), grew: curve(grew), putYs: sampled(put), grewYs: sampled(grew), cross,
      steps: rows.map((x) => ({ x: at(x.year, 0)[0], ys: [at(x.year, x.put)[1], at(x.year, x.grew)[1]], tag: `Year ${x.year}`, cells: [short(x.put), short(x.grew), short(x.put + x.grew)] })),
    };
  });
  const r = runs[0]!.r;
  return { name: s.name, on: 1, span: years, states, names: ['You put in', 'Growth', 'Value'], restNames: [r.figures[0]!.label, r.figures[1]!.label, r.figures[2]!.label] };
})();

// ── 5. The home loan in reach: three ceilings, each of which rises with what it is named for, and the lowest is the loan.
// The cash is read as a ceiling of its own (engine/home-loan.ts `loanInReach`): the loan it can be the down payment for.
// Three salaries and two amounts of cash, on one home. Every bar is drawn on one scale, the largest figure of the six cases.
export const gates = (() => {
  const s = spec('home-loan-eligibility-calculator'), v = defaults(s);
  const PAY = [50000, 100000, 150000], CASH = [1200000, 2400000], VALUE = 8000000;
  const runs = PAY.flatMap((salary) => CASH.map((down) => {
    const vv: Values = { ...v, salary, value: VALUE, down };
    const a = loanInReach({ salary, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, value: VALUE, down });
    if (!a || a.sets === 'none') throw new Error('preview: the eligibility card needs cases with a loan');
    return { vv, a, caseLine: s.compute(vv).caseLine };
  }));
  const top = Math.max(...runs.flatMap(({ a }) => [a.bySalary, a.byRbi, a.byCash]));
  const KEYS: Holds[] = ['salary', 'rbi', 'cash'], SETS: Record<Holds, string> = { salary: 'Your salary', rbi: 'RBI\'s limit', cash: 'Your cash', none: '' };
  const states = runs.map(({ vv, a, caseLine }) => {
    const amounts = [a.bySalary, a.byRbi, a.byCash], on = KEYS.indexOf(a.sets), cash = `${short(vv.down!)} of cash`;
    must(a.loan === Math.min(...amounts) && amounts[on] === a.loan, 'the loan is not the lowest of the three bars');
    const why = [
      `${pct(v.foir!)} of ${rs(vv.salary!)} in hand is ${rs(a.share)} a month for EMIs. At ${pct(v.rate!)} over ${yrs(v.years!)}, that carries a loan of ${short(a.bySalary)}.`,
      `On a ${short(VALUE)} home, RBI lets a bank lend ${pct(a.rbiPct)} of the price: ${short(a.byRbi)}.`,
      // Held at a band's top: the band's share would reach further, but the share ends at loans of that size.
      a.cashTop !== undefined
        ? `At RBI's ${pct(a.cashPct)} share, ${cash} would reach a loan of ${short(a.cashShare)}. That share ends at loans of ${short(a.cashTop)}, and the smaller share above it asks for more cash. So ${short(a.byCash)}.`
        : `${cash} is the buyer's ${pct(100 - a.cashPct)} of a ${short(a.cashHome)} home at most. A bank lends the other ${pct(a.cashPct)}: ${short(a.byCash)}.`,
    ];
    // What the loan means for the home priced: it and the cash buy it, or they buy a cheaper one and this one costs more.
    const then = a.short > 0
      ? (a.sets === 'cash' && a.cashTop === undefined ? ` This home costs ${short(a.short)} more.` : ` With the ${cash} it buys a ${short(a.home)} home; this one costs ${short(a.short)} more.`)
      : ` The home then needs ${short(a.downNeeded)} down, within the ${cash}.`;
    return {
      caseLine, head: 'Home loan you can get', value: short(a.loan), href: link(s, vv),
      on, cap: round2((a.loan / top) * 100), capText: `${SETS[a.sets]} sets the loan`,
      all: amounts.map((x, i) => ({ shown: short(x), height: round2((x / top) * 100), why: why[i]! + (i === on ? then : '') })),
    };
  });
  return {
    name: s.name, pay: PAY.map((p) => IN_LOCALE.chip(p)), cash: CASH.map((c) => IN_LOCALE.chip(c)), payOn: 1, cashOn: 0, states,
    gateNames: ['Salary limit', 'RBI limit', 'Cash limit'],
  };
})();

// ── 6. HRA: the three limits in a named city and anywhere else, on one case where the city's limit decides in both. ──
export const hra = (() => {
  const s = spec('hra-calculator'), v = defaults(s);
  const CASE = { salary: 1500000, received: 800000, rent: 960000 };
  const out = [false, true].map((namedCity) => hraExemption({ ...CASE, namedCity }));
  const top = Math.max(...out.flatMap((x) => [x.received, x.rentOver, x.cityLimit]));
  const names: Record<HraLimit, (p: number) => string> = { received: () => 'HRA received', rent: () => `Rent less ${HRA.rentAboveSalaryPct}% of salary`, city: (p) => `${p}% of salary` };
  const states = out.map((x, i) => ({
    label: i ? `Metro ${HRA.namedCitiesPct}%` : `Non-metro ${HRA.otherPlacesPct}%`, sub: i ? `${HRA.namedCities.length} cities` : '',
    exempt: rs(x.exempt), taxed: rs(x.taxable), href: link(s, { ...v, salary: CASE.salary, hra: CASE.received, rent: CASE.rent, city: i }),
    // Two limits level at the lowest figure are both marked, and said to be tied.
    badge: x.lowest.length > 1 ? 'Tied lowest' : 'Lowest',
    limbs: ([['received', x.received], ['rent', x.rentOver], ['city', x.cityLimit]] as [HraLimit, number][]).map(([k, amount]) => ({ name: names[k](x.cityPct), shown: rs(amount), width: round2((amount / top) * 100), low: x.lowest.includes(k) })),
  }));
  return {
    name: 'HRA exemption', year: `FY ${HRA.taxYear}`, on: 0, states,
    caseLine: `${short(CASE.salary)} basic, ${short(CASE.received)} HRA, ${rs(CASE.rent / 12)} rent a month, old regime`,
    moved: `${list(HRA.citiesAdded)} moved to ${HRA.namedCitiesPct}% on ${showDate(HRA.addedOn)}. On this pay and rent, that takes ${rs(out[1]!.exempt - out[0]!.exempt)} more out of tax.`,
  };
})();

// ── The catalogue: every family's calculators, each with its opening case and answer. ──
const card = (s: Spec) => {
  const p = parted(s.card(worked(s)));
  if (!p.eg) throw new Error(`preview: ${s.slug}'s card must read "case: answer"`);
  p.eg = held(p.eg); p.answer = held(p.answer);
  return p;
};
export const families = ORDER.filter((g) => inGroup(g).length).map((g) => ({
  id: g, name: GROUPS[g].name, hub: `/${GROUPS[g].hub}/`, count: inGroup(g).length,
  title: GROUPS[g].h1, blurb: GROUPS[g].blurb, tone: familyTone(g),
  // On a desk a family is three to a row. Where its last row would end short, a closing tile takes the places left over.
  over: (3 - (inGroup(g).length % 3)) % 3,
  rows: inGroup(g).map((s) => ({ href: `/${s.slug}/`, name: s.h1.replace(/:? calculator(?=$|,)/, ''), icon: iconHtml(s), ...card(s) })),
}));

/** Six questions people come with, under the search: each opens the calculator that answers it, with that page's own opening
 * case and answer beside it. None is among the hero's four sums or the six cards further down. */
export const asked = ([
  ['prepay-or-invest-calculator', 'Prepay the loan, or invest?'],
  ['rent-vs-buy-calculator', 'Rent a home, or buy one?'],
  ['epf-calculator', 'What will a PF come to?'],
  ['capital-gains-tax-calculator', 'Tax on shares you sold?'],
  ['retirement-calculator', 'What will retirement take?'],
  ['purchasing-power-calculator', 'What will cash buy later?'],
] as const).map(([slug, q]) => { const s = spec(slug); return { href: `/${slug}/`, q, icon: iconHtml(s), ...card(s) }; });

export const count = TOOLS.length;
/** The tax year the tax pages work, for the hero's sentence. */
export const year = `FY ${TAX.taxYear}`;

/** Words this page's search also knows a page by, beyond the site's own list (src/kit/search-words.ts). Only what the page truly answers: these are the pages whose own boxes ask for an 80C figure. */
const ALSO: Record<string, string> = {
  'income-tax-calculator': '80c|80d|section 80c|deductions|old regime deductions',
  'salary-calculator': '80c',
};

/** What the page's script needs: the cases worked here, and a little about each calculator for the search. */
export const forScript = {
  hero: hero.map(({ slug, field, ask, cta, value, min, max, picks }) => ({ slug, field, ask, cta, value, min, max, picks })),
  home: { names: home.names, restNames: home.restNames, states: home.states.map(({ label: _, ...x }) => x) },
  swp: { names: swp.names, restNames: swp.restNames, states: swp.states.map(({ label: _, ...x }) => x) },
  sip: { names: sip.names, restNames: sip.restNames, states: sip.states.map(({ label: _, ...x }) => x) },
  tax: tax.states.map(({ label: _, ...x }) => x),
  gates: gates.states,
  hra: hra.states.map(({ label: _, sub: __, ...x }) => x),
  /** Every page's card line, parted: what a search result shows until the reader's own figure is worked. */
  cards: Object.fromEntries(SPECS.map((s) => { const p = parted(s.card(worked(s))); return [s.slug, [p.eg, p.answer]]; })),
  /** Each calculator's amount boxes (name, opening figure, least, most), to tell which calculators a bare amount suits. */
  boxes: Object.fromEntries(TOOLS.map((s) => [s.slug, s.fields.filter((f) => f.kind === 'rupees' && !f.more).map((f) => [f.id, f.value, f.min, f.max])])),
  also: ALSO,
};
