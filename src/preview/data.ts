/** Everything the home page prototype at /_preview/alive/ shows, worked when the site is built. Each figure is the engine's
 * own, read from a calculator's `Result` or from the engine module that page uses; this file only lays them out to scale
 * (a bar's width, a point on a curve). Nothing here is worked again in the browser: a tap or a drag shows a figure that is
 * already in the page. The prototype is a sandbox: no production page imports this file. */
import { ORDER, TOOLS, bySlug, defaults, inGroup, worked } from '../kit/registry';
import { GROUPS, type Line, type Result, type Spec } from '../kit/types';
import { pct, rs, short, yrs } from '../kit/format';
import { showDate } from '../kit/site';
import { eligibility } from '../../engine/home-loan';
import { hraExemption, type HraLimit } from '../../engine/hra';
import HRA from '../../engine/data/hra.json';
import TAX from '../../engine/data/income-tax.json';

const spec = (slug: string): Spec => { const s = bySlug(slug); if (!s) throw new Error(`preview: no calculator at ${slug}`); return s; };
/** A printed figure back as a number, to place it on a scale: "₹2,400" is 2400. */
const num = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const round2 = (x: number) => Math.round(x * 100) / 100;
const list = (names: string[]) => `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const link = (slug: string, set: Record<string, number> = {}) => { const q = new URLSearchParams(Object.entries(set).map(([k, v]) => [k, String(v)])).toString(); return `/${slug}/${q ? '?' + q : ''}`; };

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

// ── The hero's worked sum: four calculators, each with its own ready cases (the same ones the home page offers). ──
const SHOWN: { slug: string; tab: string; pick: (number | string)[]; on: number | string }[] = [
  { slug: 'emi-calculator', tab: 'EMI', pick: [2000000, 3000000, 5000000, 10000000], on: 5000000 },
  { slug: 'sip-calculator', tab: 'SIP', pick: [5000, 10000, 20000, 50000], on: 10000 },
  { slug: 'ppf-calculator', tab: 'PPF', pick: [12000, 60000, 100000, 150000], on: 150000 },
  { slug: 'salary-calculator', tab: 'In-hand salary', pick: ['/6-lpa-in-hand-salary/', '/12-lpa-in-hand-salary/', '/20-lpa-in-hand-salary/', '/30-lpa-in-hand-salary/'], on: '/12-lpa-in-hand-salary/' },
];
/** The part of the working that ends in the headline's own figure; failing that, the first part. */
const block = (r: Result) => r.working.find((b) => b.lines.some((l) => l.op === '=' && l.label === r.headline.label)) ?? r.working[0]!;
export interface HeroCase { label: string; caseLine: string; head: string; value: string; unit: string; href: string; on: boolean; mix: { label: string; shown: string; share: number }[]; lines: Line[] }
export const hero = SHOWN.map(({ slug, tab, pick, on }) => {
  const s = spec(slug), v = defaults(s), q = s.quick!(v);
  const cases: HeroCase[] = q.rows.flatMap((row) => {
    const [key, to] = row.set ? Object.entries(row.set)[0]! : ['', row.href!];
    if (!pick.includes(to)) return [];
    const r = row.href ? worked(spec(row.href.replace(/\//g, ''))) : s.compute({ ...v, ...row.set });
    const whole = (r.split ?? []).reduce((a, p) => a + p.value, 0);
    return [{
      label: row.cells[0]!, caseLine: r.caseLine, head: r.headline.label, value: r.headline.value, unit: r.headline.unit ?? '',
      href: row.href ?? (v[key] === to ? `/${slug}/` : `/${slug}/?${key}=${to}`), on: to === on,
      mix: (r.split ?? []).map((p) => ({ label: p.label.replace(/^Set aside for you: /, ''), shown: p.shown, share: round2((p.value / whole) * 100) })),
      lines: block(r).lines,
    }];
  });
  const name = /^[A-Z]+$/.test(s.name) ? s.name : s.name.toLowerCase();
  return { tab, vary: q.head[0]!.replace(/ \(.*\)$/, ''), cta: `Open the ${name} calculator with these figures`, cases };
});

// ── 1. Home loan EMI: each year's EMIs, parted into loan repaid and interest. ──
export const home = (() => {
  const s = spec('home-loan-emi-calculator'), r = worked(s), y = r.years!;
  const rows = y.rows.map((row) => ({ year: Number(row.label), repaid: row.parts[0]!, interest: row.parts[1]!, owed: num(row.cells[2]!) }));
  const top = Math.max(...rows.map((x) => x.repaid + x.interest));
  return {
    name: s.name, href: `/${s.slug}/`, caseLine: r.caseLine, value: r.headline.value, unit: 'a month',
    names: ['Loan repaid', 'Interest paid', 'Still owed'], restNames: ['Loan repaid', 'Interest paid', 'Repaid in all'],
    rest: [r.split![0]!.shown, r.split![1]!.shown, r.figures[1]!.value],
    rows: rows.map((x) => ({ ...x, hRepaid: round2((x.repaid / top) * 100), hInterest: round2((x.interest / top) * 100), cells: [short(x.repaid), short(x.interest), short(x.owed)] })),
    /** The first year in which more of the EMIs repays the loan than pays interest. */
    turn: rows.find((x) => x.repaid > x.interest)?.year,
  };
})();

// ── 2. SWP: what is left at each year's end, until the money runs out. ──
export const swp = (() => {
  const s = spec('swp-calculator'), v = defaults(s), r = worked(s), y = r.years!;
  if (!y.mark) throw new Error('preview: the SWP card is drawn for a plan that runs out');
  const rows = y.rows.map((row) => ({ year: Number(row.label), monthly: num(row.cells[0]!), left: row.parts[0]! }));
  const span = rows.length, top = Math.max(v.corpus!, ...rows.map((x) => x.left)), months = r.split![0]!.value;
  const at = (year: number, left: number): [number, number] => [round2((year / span) * 100), round2(100 - (left / top) * 88)];
  // The line ends where the money does, part of the way through its last year.
  const pts: [number, number][] = [at(0, v.corpus!), ...rows.slice(0, -1).map((x) => at(x.year, x.left)), at(months / 12, 0)];
  const line = curve(pts), end = pts.at(-1)!;
  const peak = rows.reduce((a, b) => (b.left > a.left ? b : a));
  return {
    name: s.name, href: `/${s.slug}/`, caseLine: `${short(v.corpus!)}, ${rs(v.monthly!)} a month rising ${pct(v.rise!)} a year, at ${pct(v.rate!)}`,
    head: r.headline.label, value: r.headline.value, note: y.mark.note, span,
    names: ['Monthly draw', 'Left at year end'], restNames: ['First monthly draw', 'Withdrawn in all'], rest: [rs(v.monthly!), r.figures[0]!.value],
    line, area: `${line}L${end[0]} 100L0 100Z`, end, peak: { at: at(peak.year, peak.left), text: `${short(peak.left)} in year ${peak.year}` },
    rows: rows.map((x, i) => ({ year: x.year, at: i === rows.length - 1 ? end : at(x.year, x.left), cells: [rs(x.monthly), short(x.left)] })),
  };
})();

// ── 3. In-hand salary: from the CTC down to what reaches the bank, at three salaries. ──
export const pay = (() => {
  const s = spec('salary-calculator'), v = defaults(s);
  const cases = [1200000, 2000000, 3000000].map((ctc) => {
    const r = s.compute({ ...v, ctc }), lines = r.working.at(-1)!.lines, of = (label: string) => { const l = lines.find((x) => x.label === label); if (!l) throw new Error(`preview: the salary working has no line "${label}"`); return num(l.value); };
    const aside = Math.round(r.split![1]!.value), ptax = of('Professional tax'), tax = of('Income tax'), year = of('In hand for the year');
    if (ctc - aside - ptax - tax !== year) throw new Error(`preview: the pay slip for ${ctc} does not add up to the rupee`);
    const w = (x: number) => round2((x / ctc) * 100);
    // Each row: where its bar starts and how wide it is, as shares of the CTC, so the slip steps down like a waterfall.
    return {
      label: `${ctc / 1e5} LPA`, caseLine: r.caseLine, monthly: r.headline.value, href: ctc === v.ctc ? `/${s.slug}/` : link(s.slug, { ctc }),
      rows: [
        { value: rs(ctc), from: 0, width: 100 },
        { value: rs(aside), from: w(ctc - aside), width: w(aside) },
        { value: rs(ptax), from: w(ctc - aside - ptax), width: w(ptax) },
        { value: rs(tax), from: w(year), width: w(tax) },
        { value: rs(year), from: 0, width: w(year) },
      ],
    };
  });
  return { name: s.name, year: `FY ${TAX.taxYear}`, on: 0, cases, rowNames: ['CTC for the year', 'PF and gratuity, set aside', 'Professional tax', 'Income tax', 'In hand for the year'], ops: ['', '−', '−', '−', '='] };
})();

// ── 4. Step-up SIP: what was put in against what it grew by, year by year. ──
export const sip = (() => {
  const s = spec('step-up-sip-calculator'), r = worked(s), y = r.years!;
  const rows = y.rows.map((row) => ({ year: Number(row.label), put: row.parts[0]!, grew: row.parts[1]! }));
  const span = rows.length, top = Math.max(...rows.map((x) => Math.max(x.put, x.grew)));
  const at = (year: number, v: number): [number, number] => [round2((year / span) * 100), round2(100 - (v / top) * 90)];
  const put = curve([at(0, 0), ...rows.map((x) => at(x.year, x.put))]), grew = curve([at(0, 0), ...rows.map((x) => at(x.year, x.grew))]);
  const i = rows.findIndex((x) => x.grew > x.put);
  // Where the two lines cross, between the last year growth was behind and the first it is ahead: only to place the badge.
  const cross = i > 0 ? (() => { const a = rows[i - 1]!, b = rows[i]!, f = (a.put - a.grew) / (a.put - a.grew + (b.grew - b.put)); return { year: b.year, at: at(a.year + f, a.put + (b.put - a.put) * f) }; })() : undefined;
  return {
    name: s.name, href: `/${s.slug}/`, caseLine: r.caseLine, head: r.headline.label, value: r.headline.value, span,
    names: ['You put in', 'Growth', 'Value'], restNames: ['You put in', 'Growth', r.figures[2]!.label], rest: [r.figures[0]!.value, r.figures[1]!.value, r.figures[2]!.value],
    put, grew, putArea: `${put}L100 100L0 100Z`, grewArea: `${grew}L100 100L0 100Z`, cross,
    rows: rows.map((x) => ({ year: x.year, at: [at(x.year, x.put), at(x.year, x.grew)], cells: [short(x.put), short(x.grew), short(x.put + x.grew)] })),
  };
})();

// ── 5. Home loan eligibility: three limits, and the lowest is the loan. ──
export const gates = (() => {
  const s = spec('home-loan-eligibility-calculator'), v = defaults(s), r = worked(s);
  const e = eligibility({ salary: v.salary!, foirPct: v.foir!, otherEmi: v.other!, ratePct: v.rate!, years: v.years!, value: v.value!, down: v.down!, age: v.age });
  if (!e || e.sets === 'none') throw new Error('preview: the eligibility card needs a case with a loan');
  const top = Math.max(e.bySalary, e.byRbi, e.byDown);
  const all = [
    { key: 'salary', name: 'Salary limit', amount: e.bySalary, why: `${pct(v.foir!)} of ${rs(v.salary!)} in hand is ${rs(e.share)} a month for EMIs. At ${pct(v.rate!)} over ${yrs(v.years!)}, that carries a loan of ${short(e.bySalary)}.` },
    { key: 'rbi', name: 'RBI limit', amount: e.byRbi, why: `On a ${short(v.value!)} home, RBI lets a bank lend ${pct(e.rbiPct)} of the price: ${short(e.byRbi)}.` },
    { key: 'down', name: 'Cash limit', amount: e.byDown, why: `A ${short(v.value!)} home less ${short(v.down!)} of cash for the down payment leaves ${short(e.byDown)} to borrow.` },
  ];
  return {
    name: s.name, href: `/${s.slug}/`, caseLine: r.caseLine, head: r.headline.label, value: r.headline.value,
    cap: round2((e.loan / top) * 100), capText: `${r.figures.find((f) => f.label === 'Set by')!.value} sets the cap`,
    on: all.findIndex((g) => g.key === e.sets),
    all: all.map((g) => ({ ...g, shown: short(g.amount), height: round2((g.amount / top) * 100) })),
  };
})();

// ── 6. HRA: the three limits in a named city and anywhere else, on one case where the city's limit decides. ──
export const hra = (() => {
  const s = spec('hra-calculator');
  // The case the HRA page itself quotes for the four cities added on 1 April 2026.
  const CASE = { salary: 1500000, received: 750000, rent: 960000 };
  const out = [false, true].map((namedCity) => hraExemption({ ...CASE, namedCity }));
  const top = Math.max(...out.flatMap((x) => [x.received, x.rentOver, x.cityLimit]));
  const names: Record<HraLimit, (p: number) => string> = { received: () => 'HRA received', rent: () => `Rent less ${HRA.rentAboveSalaryPct}% of salary`, city: (p) => `${p}% of salary` };
  const states = out.map((x, i) => ({
    label: i ? `Metro ${HRA.namedCitiesPct}%` : `Non-metro ${HRA.otherPlacesPct}%`, sub: i ? `${HRA.namedCities.length} cities` : '',
    exempt: rs(x.exempt), taxed: rs(x.taxable), href: link(s.slug, { salary: CASE.salary, hra: CASE.received, rent: CASE.rent, city: i }),
    limbs: ([['received', x.received], ['rent', x.rentOver], ['city', x.cityLimit]] as [HraLimit, number][]).map(([k, amount]) => ({ name: names[k](x.cityPct), shown: rs(amount), width: round2((amount / top) * 100), low: x.lowest.includes(k) })),
  }));
  return {
    name: 'HRA exemption', year: `FY ${HRA.taxYear}`, on: 1, states,
    caseLine: `${short(CASE.salary)} basic, ${short(CASE.received)} HRA, ${rs(CASE.rent / 12)} rent a month, old regime`,
    moved: `${list(HRA.citiesAdded)} moved to ${HRA.namedCitiesPct}% on ${showDate(HRA.addedOn)}. On this pay and rent, that takes ${rs(out[1]!.exempt - out[0]!.exempt)} more out of tax.`,
  };
})();

// ── The catalogue: every family's calculators, each with its opening case and answer. ──
const parted = (s: Spec) => {
  const line = s.card(worked(s)), at = line.indexOf(': ');
  if (at < 1) throw new Error(`preview: ${s.slug}'s card must read "case: answer"`);
  return { eg: line.slice(0, at), answer: line.charAt(at + 2).toUpperCase() + line.slice(at + 3) };
};
export const families = ORDER.filter((g) => inGroup(g).length).map((g) => ({
  id: g, name: GROUPS[g].name, hub: `/${GROUPS[g].hub}/`, count: inGroup(g).length,
  rows: inGroup(g).map((s) => ({ href: `/${s.slug}/`, name: s.h1.replace(/:? calculator(?=$|,)/, ''), ...parted(s) })),
}));

export const count = TOOLS.length;
/** Two figures for the hero's inline marks: the rate the EMI page opens at, and the tax year the tax pages work. */
export const marks = { rate: pct(spec('emi-calculator').fields.find((f) => f.id === 'rate')!.value), year: `FY ${TAX.taxYear}` };

/** What the page's script needs to show a figure already worked here: sent once, inside the page. */
export const forScript = {
  hero,
  home: { names: home.names, restNames: home.restNames, rest: home.rest, steps: home.rows.map((x, i) => ({ x: round2(((i + 0.5) / home.rows.length) * 100), tag: `Year ${x.year}`, cells: x.cells })) },
  swp: { names: swp.names, restNames: swp.restNames, rest: swp.rest, steps: swp.rows.map((x) => ({ x: x.at[0], ys: [x.at[1]], tag: `Year ${x.year}`, cells: x.cells })) },
  sip: { names: sip.names, restNames: sip.restNames, rest: sip.rest, steps: sip.rows.map((x) => ({ x: x.at[0]![0], ys: [x.at[0]![1], x.at[1]![1]], tag: `Year ${x.year}`, cells: x.cells })) },
  pay: pay.cases, hra: hra.states, gates: gates.all.map((g) => g.why),
};
