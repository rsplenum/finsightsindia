/** The script of the home page prototype at /_preview/alive/.
 *
 * The hero and the search run the calculators themselves: a figure typed, dragged or searched for is worked by that
 * calculator's own `compute`, the code its page runs, loaded when it is first wanted. The six cards work no sum: each
 * switch chooses among cases worked when the site was built (src/preview/data.ts), and moves the picture to it.
 *
 * Every import here is a copy of the prototype's own (astro.config.mjs, "?alive"), so no live page's script shares a file
 * with this one. */
import type { Field, Spec, Values } from '../kit/types';
import { find, type Entry } from '../kit/search';
import { inWords, short } from '../kit/format';
import { IN_LOCALE } from '../kit/locale';
import { SLIDE, fromPos, toPos } from '../kit/render';
import { defaultsOf, link, parted, view, type View } from './view';

interface Step { x: number; ys?: number[]; tag: string; cells: string[] }
interface Scrub { names: string[]; restNames: string[]; rest: string[]; steps: Step[] }
interface Limb { shown: string; width: number; low: boolean }
interface Data {
  hero: { slug: string; field: string; ask: string; cta: string; value: number; min: number; max: number; picks: { v: number; label: string }[] }[];
  home: { names: string[]; restNames: string[]; states: { caseLine: string; head: string; shock: string[]; turn: number; foot: string; rest: string[]; href: string; years: { hRepaid: number; hInterest: number; hot: boolean; cells: string[] }[] }[] };
  swp: { names: string[]; restNames: string[]; states: { lasts: boolean; caseLine: string; head: string; value: string; note: string; rest: string[]; href: string; line: string; area: string; ys: number[]; end: [number, number]; peak?: { at: [number, number]; text: string }; steps: Step[] }[] };
  sip: { names: string[]; restNames: string[]; states: { caseLine: string; head: string; value: string; href: string; rest: string[]; put: string; grew: string; putYs: number[]; grewYs: number[]; cross?: { year: number; at: [number, number] }; steps: Step[] }[] };
  tax: { caseLine: string; head: string; value: string; rows: Limb[]; at: number; claim: string; href: string }[];
  gates: { caseLine: string; head: string; value: string; href: string; on: number; cap: number; capText: string; all: { shown: string; height: number; why: string }[] }[];
  hra: { exempt: string; taxed: string; href: string; badge: string; limbs: (Limb & { name: string })[] }[];
  cards: Record<string, [string, string]>;
  boxes: Record<string, [string, number, number, number][]>;
  also: Record<string, string>;
}

const D: Data = JSON.parse(document.getElementById('alive-data')!.textContent!);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const one = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const all = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const EASE = 'cubic-bezier(.22, 1, .36, 1)';
/** The same curve as EASE, near enough, for a figure that counts to its new value. */
const ease = (t: number) => 1 - Math.pow(1 - t, 4);

// ── The calculators, each loaded when first wanted ──
const files = import.meta.glob<{ default: Spec }>('../calculators/*.ts');
const loaded = new Map<string, Promise<Spec | undefined>>();
function calculator(slug: string): Promise<Spec | undefined> {
  let p = loaded.get(slug);
  if (!p) {
    const file = files[`../calculators/${slug}.ts`];
    p = file ? file().then((m) => m.default, () => { loaded.delete(slug); return undefined; }) : Promise.resolve(undefined);
    loaded.set(slug, p);
  }
  return p;
}

// ── A figure that rolls to its new value ──
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const rolling = new WeakMap<HTMLElement, number>();
/** A quick dip and return, for words that change and cannot count. They never go fully out of sight. */
const blink = (el: HTMLElement) => { if (!still && el.animate) el.animate([{ opacity: 0.35, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE }); };
/** Sets the element to `to`. Where the old and new words are one number in the same setting ("₹43,392" to "₹86,784"), the
 * number counts across; anything else changes at once. The last frame is always `to` itself, to the letter. */
function roll(el: HTMLElement, to: string, ms = 700): void {
  cancelAnimationFrame(rolling.get(el) ?? 0);
  const from = el.textContent ?? '';
  if (from === to) return;
  const a = from.match(NUMBER), b = to.match(NUMBER);
  if (still || ms <= 0 || !a || !b || a.length !== 1 || b.length !== 1 || from.replace(NUMBER, '#') !== to.replace(NUMBER, '#')) { el.textContent = to; if (ms > 0) blink(el); return; }
  const x0 = Number(a[0].replace(/,/g, '')), x1 = Number(b[0].replace(/,/g, '')), places = (b[0].split('.')[1] ?? '').length;
  const [before, after] = to.split(b[0]) as [string, string];
  const start = performance.now();
  const frame = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    if (t === 1) { el.textContent = to; return; }
    el.textContent = before + (x0 + (x1 - x0) * ease(t)).toLocaleString('en-IN', { minimumFractionDigits: places, maximumFractionDigits: places }) + after;
    rolling.set(el, requestAnimationFrame(frame));
  };
  rolling.set(el, requestAnimationFrame(frame));
}
const say = (el: HTMLElement, to: string) => { if (el.textContent !== to) { el.textContent = to; blink(el); } };

// ── A segmented switch whose thumb slides to the choice ──
function seg(name: string, pick: (k: number, button: HTMLElement) => void): { set(k: number): void } {
  const el = one(`[data-seg="${name}"]`), buttons = all('button', el);
  const place = () => { const on = buttons.find((b) => b.getAttribute('aria-pressed') === 'true'); el.style.setProperty('--x', `${on?.offsetLeft ?? 0}px`); el.style.setProperty('--w', `${on?.offsetWidth ?? 0}px`); };
  const press = (b: HTMLElement) => { buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); place(); };
  place();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ready')));
  new ResizeObserver(place).observe(el);
  document.fonts?.ready.then(place);
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    press(b);
    pick(Number(b.dataset.k), b);
  });
  return { set: (k) => { const b = buttons.find((x) => Number(x.dataset.k) === k); if (b) press(b); } };
}

// ── A line that turns into another: both are read at the same 101 places across, and the pen moves between them ──
const drawn = new WeakMap<SVGPathElement, number[]>();
/** `ys` at every whole step from 0 to 100 across; a line that has reached the ground (100) stops there. */
function poly(ys: number[]): { d: string; end: number } {
  let d = '', end = 0;
  for (let x = 0; x < ys.length; x++) { d += `${x ? 'L' : 'M'}${x} ${ys[x]!.toFixed(2)}`; end = x; if (x > 0 && ys[x]! >= 100) break; }
  return { d, end };
}
function morph(line: SVGPathElement, area: SVGPathElement | null, from: number[], to: number[], last: { line: string; area?: string }, ms = 800): void {
  const begin = drawn.get(line) ?? from;
  const done = () => { drawn.set(line, to); line.setAttribute('d', last.line); if (area && last.area) area.setAttribute('d', last.area); };
  if (still) return done();
  const start = performance.now(), token = {};
  (line as unknown as { token: object }).token = token;
  const frame = (now: number) => {
    if ((line as unknown as { token: object }).token !== token) return;
    const t = Math.min(1, (now - start) / ms);
    if (t === 1) return done();
    const k = ease(t), ys = to.map((y, i) => begin[i]! + (y - begin[i]!) * k), p = poly(ys);
    drawn.set(line, ys);
    line.setAttribute('d', p.d);
    area?.setAttribute('d', `${p.d}L${p.end} 100L0 100Z`);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// ── Act 1: one worked sum, on the reader's own figure ──
(() => {
  const root = one('[data-spec]'), chips = one('[data-chips]', root), fit = one('[data-ledger-fit]', root), body = one('[data-ledger] tbody', root);
  const bars = all('[data-mix-bar] i', root), keys = all('[data-mix-key] li', root), s = (k: string) => one(`[data-s="${k}"]`, root);
  const box = one<HTMLInputElement>('[data-ask-box]', root), slide = one<HTMLInputElement>('[data-ask-slide]', root), said = s('said');
  // `amounts` holds the figure in each sum's box; `worked` the last one its calculator could work, which the answer on show is for.
  const H = D.hero, amounts = H.map((h) => h.value), worked = [...amounts];
  let tab = 0, run = 0;

  const line = (l: View['lines'][number], n: number) => {
    const tr = document.createElement('tr'), op = document.createElement('td'), th = document.createElement('th'), num = document.createElement('td');
    if (l.op === '=') tr.classList.add('total');
    tr.classList.add('new'); tr.style.setProperty('--n', String(n));
    op.className = 'op'; op.textContent = l.op ?? ''; th.scope = 'row'; th.textContent = l.label; num.className = 'num'; num.textContent = l.value;
    if (l.note) { const small = document.createElement('small'); small.textContent = l.note; th.append(small); }
    tr.append(op, th, num);
    return tr;
  };
  /** Writes one answer into the card. `fresh` is another calculator's sum: its lines are written again. `ms` is how long a
   * figure takes to count across: short while a slider is being dragged, so the card keeps up with the hand. */
  function draw(c: View, href: string, fresh: boolean, ms: number): void {
    say(s('case'), c.caseLine); s('head').textContent = c.head; roll(s('value'), c.value, ms); s('unit').textContent = c.unit;
    bars.forEach((bar, i) => { bar.style.flexGrow = String(c.mix[i]?.share ?? 0); bar.classList.toggle('nil', !c.mix[i]); });
    keys.forEach((li, i) => { const m = c.mix[i]; li.hidden = !m; if (m) { one('span', li).textContent = m.label; roll(one('b', li), m.shown, ms); } });
    (s('cta') as HTMLAnchorElement).href = href; s('cta-text').textContent = H[tab]!.cta;
    const rows = all<HTMLTableRowElement>('tr', body);
    if (!fresh && rows.length === c.lines.length) {
      // The same sum at another figure: each line keeps its place and its amount counts across.
      rows.forEach((tr, i) => {
        const l = c.lines[i]!, th = tr.children[1] as HTMLElement, text = th.firstChild as Text;
        if (text.data !== l.label) text.data = l.label;
        const small = th.querySelector('small');
        if (l.note) { if (small) small.textContent = l.note; else { const n = document.createElement('small'); n.textContent = l.note; th.append(n); } } else small?.remove();
        roll(tr.children[2] as HTMLElement, l.value, ms);
      });
      return;
    }
    // Another sum, or one with more or fewer lines: they are written again and the paper grows or shrinks to them.
    const was = fit.offsetHeight;
    body.replaceChildren(...c.lines.map(line));
    if (still) return;
    const now = body.parentElement!.offsetHeight + (fit.offsetHeight - fit.clientHeight);
    fit.style.height = `${was}px`; void fit.offsetHeight; fit.style.height = `${now}px`;
    fit.addEventListener('transitionend', () => { fit.style.height = ''; }, { once: true });
    setTimeout(() => { fit.style.height = ''; }, 700);
  }

  /** A figure half typed is not yet a wrong one: the box says what it takes only once the typing has stopped. */
  let wait = 0;
  const note = (text: string, bad: boolean) => { said.textContent = text; said.classList.toggle('bad', bad); box.setAttribute('aria-invalid', String(bad)); };
  /** The box, the slider, the words and the ready figures, all at the figure now held. `from` is the control the reader
   * is using, which is left as their hand has it. */
  function paint(from?: 'box' | 'slide', f?: Field): void {
    const v = amounts[tab]!;
    clearTimeout(wait);
    if (from !== 'box') box.value = IN_LOCALE.group(v);
    note(inWords(v), false);
    if (f && from !== 'slide') slide.value = String(Math.round(toPos(f, v) * SLIDE));
    slide.style.setProperty('--f', String(Number(slide.value) / SLIDE));
    slide.setAttribute('aria-valuetext', short(v));
    all('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(Number(c.dataset.v) === v)));
  }
  /** Works the calculator on the figure held and draws its answer. */
  async function answer(fresh: boolean, from?: 'box' | 'slide', ms = 700): Promise<void> {
    const h = H[tab]!, mine = ++run, spec = await calculator(h.slug);
    if (!spec || mine !== run) return;
    const f = spec.fields.find((x) => x.id === h.field)!, values: Values = { ...defaultsOf(spec), [h.field]: amounts[tab]! }, r = spec.compute(values);
    paint(from, f);
    // A figure the calculator cannot work (a PPF deposit over the year's limit) is said, and the last answer stays.
    if (r.problem) { note(r.problem, true); amounts[tab] = worked[tab]!; return; }
    worked[tab] = amounts[tab]!;
    draw(view(r), link(spec, values), fresh, ms);
  }
  function field(): void {
    const h = H[tab]!;
    s('ask').textContent = h.ask;
    slide.setAttribute('aria-label', `${h.ask}, on a slider`);
    chips.setAttribute('aria-label', `${h.ask}: ready figures`);
    chips.replaceChildren(...h.picks.map((c) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.v = String(c.v); b.textContent = c.label; return b; }));
    paint();
  }

  seg('tab', (k) => { tab = k; field(); answer(true); });
  chips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.chip');
    if (!b) return;
    amounts[tab] = Number(b.dataset.v);
    paint(); answer(false);
  });
  box.addEventListener('input', () => {
    const h = H[tab]!, typed = box.value, v = typed.trim() === '' ? undefined : IN_LOCALE.parse(typed);
    // Plain digits are set out with their commas as they are typed, while the caret is at the end.
    if (/^[\d,]+$/.test(typed) && box.selectionStart === typed.length) box.value = IN_LOCALE.group(Number(typed.replace(/,/g, '')));
    clearTimeout(wait);
    if (v === undefined || !Number.isFinite(v) || v < h.min || v > h.max) { wait = window.setTimeout(() => note(`Type an amount from ${short(h.min)} to ${short(h.max)}.`, true), 700); return; }
    amounts[tab] = Math.round(v);
    answer(false, 'box', 350);
  });
  box.addEventListener('blur', () => paint());
  box.addEventListener('keydown', (e) => { if (e.key === 'Enter') box.blur(); });
  slide.addEventListener('input', async () => {
    const h = H[tab]!, spec = await calculator(h.slug), f = spec?.fields.find((x) => x.id === h.field);
    if (!f || h !== H[tab]) return;
    amounts[tab] = fromPos(f, Number(slide.value) / SLIDE);
    answer(false, 'slide', 0);
  });
  // The four calculators are fetched once the page is at rest, so the first figure typed is answered at once.
  const warm = () => H.forEach((h) => calculator(h.slug));
  if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 1200);
  root.addEventListener('pointerenter', warm, { once: true });
  root.addEventListener('focusin', warm, { once: true });
})();

// ── The search: a name, or a figure with a name ("60 lakh emi", "22 lpa", "15000 sip") ──
const UNIT: Record<string, number> = { k: 1e3, thousand: 1e3, l: 1e5, lac: 1e5, lacs: 1e5, lakh: 1e5, lakhs: 1e5, lpa: 1e5, cr: 1e7, crore: 1e7, crores: 1e7 };
const YEARS = new Set(['year', 'years', 'yr', 'yrs']), PERCENT = new Set(['%', 'percent', 'pc']);
/** Words that join a figure to a name and name nothing themselves. */
const JOIN = new Set(['at', 'for', 'of', 'on', 'a', 'an', 'the', 'with', 'and', 'rs', 'rs.', 'inr', '₹', 'per', 'my', 'to', 'is', 'what']);
interface Asked { topic: string; amount?: number; rate?: number; years?: number }
/** What was typed, parted into the figures in it and the words that name a calculator. A bare number is an amount only
 * from 1,000 up, so "rule 72", "section 198" and "80c" stay names; and a year after FY or AY stays a year. */
function asked(typed: string): Asked {
  const tokens = typed.toLowerCase().replace(/₹/g, ' ').split(/\s+/).filter(Boolean), out: Asked = { topic: '' }, topic: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!, next = tokens[i + 1], m = /^(?:rs\.?)?(\d[\d,]*(?:\.\d+)?)(%|[a-z]+)?$/.exec(t);
    if (!m) { if (!JOIN.has(t)) topic.push(t); continue; }
    const n = Number(m[1]!.replace(/,/g, '')), tail = m[2], after = tail ?? next;
    const take = () => { if (!tail) i++; };
    if (after && PERCENT.has(after) && out.rate === undefined) { out.rate = n; take(); }
    else if (after && (YEARS.has(after) || (tail === 'y')) && out.years === undefined) { out.years = n; take(); }
    else if (after && UNIT[after] && out.amount === undefined) { out.amount = n * UNIT[after]!; take(); if (after === 'lpa') topic.push('lpa'); }
    else if (!tail && out.amount === undefined && (m[1]!.includes(',') || n >= 1000) && !(n >= 1900 && n <= 2100 && /^(fy|ay|year)$/.test(tokens[i - 1] ?? ''))) out.amount = n;
    else topic.push(t);
  }
  out.topic = topic.join(' ');
  return out;
}
const hasFigure = (q: Asked) => q.amount !== undefined || q.rate !== undefined || q.years !== undefined;
/** How far an amount is from a box's opening figure, as a ratio: ₹60 lakh is near a ₹50 lakh loan and far from a ₹10,000 SIP. */
const apart = (amount: number, opens: number, step = 1000) => Math.abs(Math.log(amount / (opens > 0 ? opens : step * 10)));
/** A figure a hundred times a box's opening one, or a hundredth of it, was not meant for that box: ₹15,000 is a monthly
 * SIP, never the ₹1 crore a goal is set at. */
const FAR = Math.log(100);
/** The figures typed, put into the calculator's own boxes: an amount into the amount box whose opening figure it is
 * nearest, a rate into the first rate box, years into the first tenure. Nothing is set that the box would not take. */
function filled(spec: Spec, q: Asked): { values: Values; with: string[] } | undefined {
  const values = defaultsOf(spec), open = (f: Field) => !f.more && (!f.when || f.when(values)), used: string[] = [];
  if (q.amount !== undefined) {
    const f = spec.fields.filter((x) => x.kind === 'rupees' && open(x) && q.amount! >= x.min && q.amount! <= x.max && apart(q.amount!, x.value, x.step) < FAR).sort((a, b) => apart(q.amount!, a.value, a.step) - apart(q.amount!, b.value, b.step))[0];
    if (f) { values[f.id] = q.amount; used.push(short(q.amount)); }
  }
  if (q.rate !== undefined) {
    const f = spec.fields.find((x) => x.kind === 'percent' && open(x) && q.rate! >= x.min && q.rate! <= x.max);
    if (f) { values[f.id] = q.rate; used.push(`${q.rate}%`); }
  }
  if (q.years !== undefined) {
    const f = spec.fields.find((x) => open(x) && (x.kind === 'years' ? Number.isInteger(q.years) && q.years! >= x.min && q.years! <= x.max : x.kind === 'choice' && x.id === 'years' && x.options!.some((o) => o.value === q.years)));
    if (f) { values[f.id] = q.years; used.push(`${q.years} year${q.years === 1 ? '' : 's'}`); }
  }
  return used.length ? { values, with: used } : undefined;
}

(() => {
  const root = one('[data-seek]'), input = one<HTMLInputElement>('[data-seek-input]', root), list = one('[data-seek-list]', root), none = one('[data-seek-none]', root);
  let index: Entry[] | undefined, loading: Promise<void> | undefined, at = -1, turn = 0;
  // The site's own list, with the few more words this page knows a calculator by.
  const load = () => (loading ??= fetch('/search.json').then((r) => r.json()).then((j: Entry[]) => { index = j.map((e) => (D.also[e.s] ? { ...e, a: e.a ? `${e.a}|${D.also[e.s]}` : D.also[e.s]! } : e)); }).catch(() => { loading = undefined; }));
  const close = () => { list.hidden = true; none.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = (to: number) => {
    const items = all('li', list);
    at = items.length ? (to + items.length) % items.length : -1;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
    if (at >= 0) input.setAttribute('aria-activedescendant', items[at]!.id); else input.removeAttribute('aria-activedescendant');
  };
  /** One result: the calculator, its family, and a worked line, which is the page's own opening case until the reader's
   * figure has been worked. */
  function item(e: Entry, i: number): HTMLLIElement {
    const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), g = document.createElement('span'), line = document.createElement('span'), eg = document.createElement('span'), ans = document.createElement('strong');
    li.id = `seek-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
    a.href = `/${e.s}/`; a.tabIndex = -1; b.textContent = e.t; g.className = 'fam'; g.textContent = e.g; line.className = 'pv'; eg.className = 'eg';
    const card = D.cards[e.s];
    if (card) { eg.textContent = card[0]; ans.textContent = card[1]; }
    line.append(eg, ans); a.append(b, g, line); li.append(a);
    return li;
  }
  /** The reader's figure worked by the result's own calculator: its line and its link then carry that figure. */
  async function work(e: Entry, li: HTMLLIElement, q: Asked, mine: number): Promise<void> {
    const spec = e.u ? undefined : await calculator(e.s), fill = spec && filled(spec, q);
    if (!spec || !fill || mine !== turn || !li.isConnected) return;
    const r = spec.compute(fill.values);
    if (r.problem) return;
    const p = parted(spec.card(r)), a = one<HTMLAnchorElement>('a', li), yours = document.createElement('span');
    a.href = link(spec, fill.values);
    one('.eg', li).textContent = p.eg; one('strong', li).textContent = p.answer;
    yours.className = 'yours'; yours.textContent = `Opens with ${fill.with.join(', ')}`;
    one('.fam', li).replaceWith(yours);
    li.classList.add('worked');
  }
  /** With a figure and no name, the calculators whose amount box opens nearest that figure. */
  function nearest(amount: number): Entry[] {
    const far = (slug: string) => Math.min(...(D.boxes[slug] ?? []).filter(([, , min, max]) => amount >= min && amount <= max).map(([, opens]) => apart(amount, opens)), Infinity);
    return index!.filter((e) => !e.u && far(e.s) < Infinity).sort((a, b) => far(a.s) - far(b.s));
  }
  async function search(): Promise<void> {
    const typed = input.value.trim(), mine = ++turn;
    if (!typed) return close();
    await load();
    if (!index || mine !== turn) return;
    const q = asked(typed), figure = hasFigure(q);
    // With a figure typed, a page worked on one fixed figure ("20 LPA in-hand salary") steps aside: the calculator opens on the reader's own.
    const hits = (q.topic ? find(index, q.topic).filter((e) => !figure || !e.u) : q.amount !== undefined ? nearest(q.amount) : []).slice(0, figure ? 5 : 6);
    const items = hits.map(item);
    list.replaceChildren(...items);
    list.hidden = !hits.length; none.hidden = !!hits.length; at = -1;
    if (!hits.length) none.textContent = `No calculator for “${typed}”. Try a short form such as EMI, SIP or PPF, or an amount with it: 60 lakh emi.`;
    input.setAttribute('aria-expanded', String(!!hits.length));
    if (figure) hits.forEach((e, i) => work(e, items[i]!, q, mine));
  }
  input.addEventListener('focus', () => { load(); search(); });
  input.addEventListener('input', search);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (list.hidden) return; e.preventDefault(); mark(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1)); }
    else if (e.key === 'Enter') { const a = all<HTMLAnchorElement>('a', list)[Math.max(0, at)]; if (a && !list.hidden) location.href = a.href; }
    else if (e.key === 'Escape') { close(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target as Node)) close(); });
  const open = () => { input.focus({ preventScroll: true }); input.select(); root.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); };
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); } });
  one('[data-seek-open]').addEventListener('click', open);
})();

// ── The header's row of families: its end fades only while more lies beyond it ──
(() => {
  const nav = one('[data-cats]'), row = one('.cats-row', nav);
  const edges = () => { nav.toggleAttribute('data-left', row.scrollLeft > 2); nav.toggleAttribute('data-right', row.scrollLeft + row.clientWidth < row.scrollWidth - 2); };
  row.addEventListener('scroll', edges, { passive: true });
  new ResizeObserver(edges).observe(row);
  edges();
})();

// ── Act 2: a chart to drag across. `now` gives the case the card's switch is on. ──
function scrub(card: HTMLElement, now: () => Scrub): { rest(): void } {
  const plot = one('[data-plot]', card), tag = one('[data-tag]', card);
  const cells = all('[data-cell]', card), names = all('[data-cell-name]', card), dots = all('[data-dot]', card), cols = all('[data-i]', card);
  let at = -1;
  const rest = () => {
    const d = now();
    at = -1;
    card.classList.remove('scrubbing');
    cols.forEach((c) => c.classList.remove('on'));
    cells.forEach((c, k) => { c.textContent = d.rest[k]!; }); names.forEach((n, k) => { n.textContent = d.restNames[k]!; });
    plot.setAttribute('aria-valuemax', String(d.steps.length));
    plot.setAttribute('aria-valuetext', 'All years');
  };
  const set = (i: number) => {
    if (i === at) return;
    const d = now(), step = d.steps[i];
    if (!step) return rest();
    at = i;
    card.classList.add('scrubbing');
    cols.forEach((c, k) => c.classList.toggle('on', k === i));
    plot.style.setProperty('--x', String(step.x));
    dots.forEach((dot, k) => dot.style.setProperty('--y', String(step.ys?.[k] ?? 0)));
    tag.textContent = step.tag;
    // The year's tag rides the hairline but never leaves the chart.
    const w = plot.clientWidth, half = tag.offsetWidth / 2, px = (step.x / 100) * w;
    tag.style.setProperty('--nudge', `${Math.max(half - px, Math.min(0, w - half - px))}px`);
    cells.forEach((c, k) => { c.textContent = step.cells[k]!; }); names.forEach((n, k) => { n.textContent = d.names[k]!; });
    plot.setAttribute('aria-valuenow', String(i + 1));
    plot.setAttribute('aria-valuetext', `${step.tag}: ${d.names.map((n, k) => `${n} ${step.cells[k]}`).join(', ')}`);
  };
  const near = (clientX: number) => {
    const d = now(), r = plot.getBoundingClientRect(), p = ((clientX - r.left) / r.width) * 100;
    return d.steps.reduce((best, s, k) => (Math.abs(s.x - p) < Math.abs(d.steps[best]!.x - p) ? k : best), 0);
  };
  if ('PointerEvent' in window) {
    plot.addEventListener('pointerdown', (e) => set(near(e.clientX)));
    plot.addEventListener('pointermove', (e) => set(near(e.clientX)));
    plot.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') set(-1); });
    document.addEventListener('pointerdown', (e) => { if (at >= 0 && !plot.contains(e.target as Node)) set(-1); });
  } else {
    // An older Safari: a finger's own events, listened to without holding the page's scroll.
    const touch = (e: TouchEvent) => { const t = e.touches[0]; if (t) set(near(t.clientX)); };
    plot.addEventListener('touchstart', touch, { passive: true });
    plot.addEventListener('touchmove', touch, { passive: true });
    plot.addEventListener('mousemove', (e) => set(near(e.clientX)));
    plot.addEventListener('mouseleave', () => set(-1));
  }
  plot.addEventListener('keydown', (e) => {
    const last = now().steps.length - 1, to = e.key === 'ArrowRight' ? Math.min(last, at + 1) : e.key === 'ArrowLeft' ? Math.max(0, at < 0 ? last : at - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'Escape' ? -1 : undefined;
    if (to === undefined) return;
    e.preventDefault(); set(to);
  });
  plot.addEventListener('blur', () => set(-1));
  return { rest };
}
const pressed = (name: string) => Math.max(0, all(`[data-seg="${name}"] button`).findIndex((b) => b.getAttribute('aria-pressed') === 'true'));
const go = (card: HTMLElement, href: string) => { one<HTMLAnchorElement>('[data-go]', card).href = href; };
const place = (el: HTMLElement, p: [number, number]) => { el.style.left = `${p[0]}%`; el.style.top = `${p[1]}%`; };

// ── 1. Home loan: the rate stays, or rises by half a point or one, with the EMI kept ──
(() => {
  const card = one('[data-home]'), cols = all('[data-i]', card), axis = one('[data-axis]', card), shock = one('[data-shock]', card);
  let k = pressed('home');
  const state = () => D.home.states[k]!;
  const chart = scrub(card, () => { const s = state(), n = s.years.length; return { names: D.home.names, restNames: D.home.restNames, rest: s.rest, steps: s.years.map((y, i) => ({ x: ((i + 0.5) / n) * 100, tag: `Year ${i + 1}`, cells: y.cells })) }; });
  seg('home', (to) => {
    k = to;
    const s = state();
    card.classList.toggle('risen', k > 0);
    cols.forEach((col, i) => {
      const y = s.years[i];
      col.classList.toggle('off', !y); col.classList.toggle('hot', !!y?.hot);
      if (y) { one('.int', col).style.height = `${y.hInterest}%`; one('.rep', col).style.height = `${y.hRepaid}%`; }
    });
    axis.style.setProperty('--n', String(s.years.length));
    say(one('[data-case]', card), s.caseLine); one('[data-head]', card).textContent = s.head; say(one('[data-foot]', card), s.foot);
    shock.replaceChildren(...s.shock.map((x) => { const el = document.createElement('span'); el.textContent = x; return el; }));
    blink(shock);
    chart.rest(); go(card, s.href);
  });
})();

// ── 2. SWP: three monthly draws; the line moves to each ──
(() => {
  const card = one('[data-swp]'), line = one<SVGPathElement>('[data-line]', card), area = one<SVGPathElement>('[data-area]', card), peak = one('[data-peak]', card), end = one('[data-end]', card);
  let k = pressed('swp');
  const state = () => D.swp.states[k]!;
  const chart = scrub(card, () => ({ names: D.swp.names, restNames: D.swp.restNames, rest: state().rest, steps: state().steps }));
  seg('swp', (to) => {
    const from = state();
    k = to;
    const s = state();
    card.classList.toggle('lasts', s.lasts);
    morph(line, area, from.ys, s.ys, { line: s.line, area: s.area });
    place(end, s.end); one('em', end).textContent = s.note;
    peak.hidden = !s.peak;
    if (s.peak) { place(peak, s.peak.at); one('em', peak).textContent = s.peak.text; }
    say(one('[data-case]', card), s.caseLine); one('[data-head]', card).textContent = s.head; say(one('[data-value]', card), s.value);
    chart.rest(); go(card, s.href);
  });
})();

// ── 3. Old regime or new, at three amounts of deductions ──
(() => {
  const card = one('[data-tax]'), limbs = all('[data-limb]', card), reach = one('[data-reach]', card);
  seg('tax', (k) => {
    const s = D.tax[k]!;
    limbs.forEach((li, i) => { const l = s.rows[i]!; li.classList.toggle('low', l.low); roll(one('[data-v]', li), l.shown); one<HTMLElement>('.limb-bar i', li).style.width = `${l.width}%`; });
    reach.style.setProperty('--at', String(s.at));
    reach.classList.toggle('won', s.rows[1]!.low);
    say(one('[data-case]', card), s.caseLine); say(one('[data-head]', card), s.head); roll(one('[data-value]', card), s.value, 900); say(one('[data-claim]', card), s.claim); say(one('[data-foot]', card), s.foot);
    go(card, s.href);
  });
})();

// ── 4. Step-up SIP: three yearly rises; both lines move, and the year growth passes what was put in moves with them ──
(() => {
  const card = one('[data-sip]'), cross = one('[data-cross]', card);
  const put = one<SVGPathElement>('[data-put]', card), putArea = one<SVGPathElement>('[data-put-area]', card), grew = one<SVGPathElement>('[data-grew]', card), grewArea = one<SVGPathElement>('[data-grew-area]', card);
  let k = pressed('sip');
  const state = () => D.sip.states[k]!;
  const chart = scrub(card, () => ({ names: D.sip.names, restNames: D.sip.restNames, rest: state().rest, steps: state().steps }));
  seg('sip', (to) => {
    const from = state();
    k = to;
    const s = state();
    morph(put, putArea, from.putYs, s.putYs, { line: s.put, area: `${s.put}L100 100L0 100Z` });
    morph(grew, grewArea, from.grewYs, s.grewYs, { line: s.grew, area: `${s.grew}L100 100L0 100Z` });
    cross.hidden = !s.cross;
    if (s.cross) { place(cross, s.cross.at); say(one('[data-cross-year]', card), `Year ${s.cross.year}`); cross.classList.toggle('late', s.cross.at[0] > 86); }
    say(one('[data-case]', card), s.caseLine); one('[data-head]', card).textContent = s.head; roll(one('[data-value]', card), s.value, 900);
    chart.rest(); go(card, s.href);
  });
})();

// ── 5. The three limits on a home loan: a salary and an amount of cash choose the case; each gate says what it rests on ──
(() => {
  const card = one('[data-gates]'), plot = one('[data-gate-plot]', card), gates = all('.gate', card), why = one('[data-why]', card);
  const cash = all('[data-seg="gate-cash"] button', card).length;
  let pay = pressed('gate-pay'), down = pressed('gate-cash');
  const state = () => D.gates[pay * cash + down]!;
  const read = (g: number) => { gates.forEach((el, i) => el.setAttribute('aria-pressed', String(i === g))); say(why, state().all[g]!.why); };
  const show = () => {
    const s = state();
    plot.style.setProperty('--cap', String(s.cap));
    gates.forEach((el, i) => { const g = s.all[i]!; el.style.setProperty('--h', String(g.height)); el.classList.toggle('binds', i === s.on); roll(one('[data-v]', el), g.shown); });
    say(one('[data-cap-text]', card), s.capText);
    say(one('[data-case]', card), s.caseLine); one('[data-head]', card).textContent = s.head; roll(one('[data-value]', card), s.value, 900);
    read(s.on); go(card, s.href);
  };
  seg('gate-pay', (k) => { pay = k; show(); });
  seg('gate-cash', (k) => { down = k; show(); });
  gates.forEach((g, i) => {
    g.addEventListener('click', () => read(i));
    g.addEventListener('focus', () => read(i));
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') read(i); });
  });
  plot.addEventListener('pointerleave', (e) => { if ((e as PointerEvent).pointerType === 'mouse' && !plot.contains(document.activeElement)) read(state().on); });
})();

// ── 6. HRA in a named city and anywhere else ──
(() => {
  const card = one('[data-hra]'), limbs = all('[data-limb]', card);
  seg('hra', (k) => {
    const s = D.hra[k]!;
    limbs.forEach((li, i) => { const l = s.limbs[i]!; li.classList.toggle('low', l.low); one('[data-badge]', li).textContent = s.badge; say(one('[data-n]', li), l.name); roll(one('[data-v]', li), l.shown); one<HTMLElement>('.limb-bar i', li).style.width = `${l.width}%`; });
    roll(one('[data-hra-exempt]', card), s.exempt, 900); roll(one('[data-hra-taxed]', card), s.taxed, 900);
    go(card, s.href);
  });
})();

// ── Each card draws itself once, when it comes into view; its edge follows the pointer ──
(() => {
  const cards = all('[data-card]');
  if (!('IntersectionObserver' in window)) { cards.forEach((c) => c.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  cards.forEach((c) => io.observe(c));
  if (matchMedia('(hover: hover)').matches) cards.forEach((c) => c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }));
})();

// ── Act 3: every calculator. On a desk all families at once, or one; on a phone one at a time. ──
(() => {
  const root = one('[data-all]'), strip = one('[data-fams]', root), boards = all('[data-board]', root), desk = matchMedia('(min-width: 900px)');
  const show = (k: number) => { root.dataset.pick = k < 0 ? 'all' : String(k); boards.forEach((b, i) => b.toggleAttribute('data-on', i === k)); };
  const fams = seg('fam', (k, button) => {
    show(k);
    button.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    // A shorter list must not leave the reader below its end: bring the strip's own list back under it.
    const first = boards[Math.max(0, k)]!, top = first.getBoundingClientRect().top, under = strip.getBoundingClientRect().bottom;
    if (top < under - 1 || top > innerHeight) scrollBy({ top: top - under - 10, behavior: still ? 'auto' : 'smooth' });
  });
  // A phone has no "All": it opens on the first family, and a window drawn in to a phone's width goes there too.
  const fitScreen = () => { if (!desk.matches && root.dataset.pick === 'all') { fams.set(0); show(0); } };
  desk.addEventListener('change', fitScreen);
  fitScreen();
})();
