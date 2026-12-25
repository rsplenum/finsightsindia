/** The script of the home page prototype at /_preview/alive/. It works no sum: every figure it shows was worked when the
 * site was built and travels inside the page (src/preview/data.ts). A tap, a drag or a key only chooses which of those
 * figures is shown, and moves the picture to it. */
import type { Entry } from '../kit/search';
// The site's one matcher, taken as a copy of this page's own (the "?alive" on its address): the live pages' script then
// shares nothing with the prototype's, and is built exactly as it is without it.
// @ts-expect-error the address carries a query, which only the bundler reads
import { find as matcher } from '../kit/search?alive';
const find = matcher as typeof import('../kit/search').find;

interface Line { op?: string; label: string; value: string; note?: string }
interface Case { label: string; caseLine: string; head: string; value: string; unit: string; href: string; on: boolean; mix: { label: string; shown: string; share: number }[]; lines: Line[] }
interface Step { x: number; ys?: number[]; tag: string; cells: string[] }
interface Scrub { names: string[]; restNames: string[]; rest: string[]; steps: Step[] }
interface Data {
  hero: { tab: string; vary: string; cta: string; cases: Case[] }[];
  home: Scrub; swp: Scrub; sip: Scrub;
  pay: { caseLine: string; monthly: string; href: string; rows: { value: string; from: number; width: number }[] }[];
  hra: { exempt: string; taxed: string; href: string; limbs: { name: string; shown: string; width: number; low: boolean }[] }[];
  gates: string[];
}

const D: Data = JSON.parse(document.getElementById('alive-data')!.textContent!);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const one = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const all = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const EASE = 'cubic-bezier(.22, 1, .36, 1)';
/** The same curve as EASE, near enough, for a figure that counts to its new value. */
const ease = (t: number) => 1 - Math.pow(1 - t, 4);

// ── A figure that rolls to its new value ──
const NUMBER = /\d[\d,]*(?:\.\d+)?/g;
const rolling = new WeakMap<HTMLElement, number>();
/** A quick dip and return, for words that change and cannot count. */
const blink = (el: HTMLElement) => { if (!still && el.animate) el.animate([{ opacity: 0.15, transform: 'translateY(3px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE }); };
/** Sets the element to `to`. Where the old and new words are one number in the same setting ("₹43,392" to "₹86,784"), the
 * number counts across; anything else changes at once. The last frame is always `to` itself, to the letter. */
function roll(el: HTMLElement, to: string, ms = 700): void {
  cancelAnimationFrame(rolling.get(el) ?? 0);
  const from = el.textContent ?? '';
  if (from === to) return;
  const a = from.match(NUMBER), b = to.match(NUMBER);
  if (still || !a || !b || a.length !== 1 || b.length !== 1 || from.replace(NUMBER, '#') !== to.replace(NUMBER, '#')) { el.textContent = to; blink(el); return; }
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
function seg(name: string, pick: (k: number, button: HTMLElement) => void): void {
  const el = one(`[data-seg="${name}"]`), buttons = all('button', el);
  const place = () => { const on = buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0]!; el.style.setProperty('--x', `${on.offsetLeft}px`); el.style.setProperty('--w', `${on.offsetWidth}px`); };
  place();
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('ready')));
  new ResizeObserver(place).observe(el);
  document.fonts?.ready.then(place);
  el.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    place();
    pick(Number(b.dataset.k), b);
  });
}

// ── Act 1: the worked sum ──
(() => {
  const root = one('[data-spec]'), chips = one('[data-chips]', root), fit = one('[data-ledger-fit]', root), body = one('[data-ledger] tbody', root);
  const bars = all('[data-mix-bar] i', root), keys = all('[data-mix-key] li', root), s = (k: string) => one(`[data-s="${k}"]`, root);
  let tab = 0;
  const picked = D.hero.map((h) => Math.max(0, h.cases.findIndex((c) => c.on)));
  const row = (l: Line, n: number) => {
    const tr = document.createElement('tr'), op = document.createElement('td'), th = document.createElement('th'), num = document.createElement('td');
    if (l.op === '=') tr.classList.add('total');
    tr.classList.add('new'); tr.style.setProperty('--n', String(n));
    op.className = 'op'; op.textContent = l.op ?? ''; th.scope = 'row'; th.textContent = l.label; num.className = 'num'; num.textContent = l.value;
    if (l.note) { const small = document.createElement('small'); small.textContent = l.note; th.append(small); }
    tr.append(op, th, num);
    return tr;
  };
  function show(fresh: boolean): void {
    const h = D.hero[tab]!, c = h.cases[picked[tab]!]!;
    say(s('case'), c.caseLine); s('head').textContent = c.head; roll(s('value'), c.value); s('unit').textContent = c.unit;
    bars.forEach((bar, i) => { bar.style.flexGrow = String(c.mix[i]?.share ?? 0); bar.classList.toggle('nil', !c.mix[i]); });
    keys.forEach((li, i) => { const m = c.mix[i]; li.hidden = !m; if (m) { one('span', li).textContent = m.label; roll(one('b', li), m.shown); } });
    (s('cta') as HTMLAnchorElement).href = c.href; s('cta-text').textContent = h.cta;
    const rows = all<HTMLTableRowElement>('tr', body);
    if (!fresh && rows.length === c.lines.length) {
      // The same sum at another figure: each line keeps its place and its amount counts across.
      rows.forEach((tr, i) => {
        const l = c.lines[i]!, th = tr.children[1] as HTMLElement, text = th.firstChild as Text;
        if (text.data !== l.label) text.data = l.label;
        const small = th.querySelector('small');
        if (l.note) { if (small) small.textContent = l.note; else { const n = document.createElement('small'); n.textContent = l.note; th.append(n); } } else small?.remove();
        roll(tr.children[2] as HTMLElement, l.value);
      });
      return;
    }
    // Another sum: the lines are written again and the paper grows or shrinks to them.
    const was = fit.offsetHeight;
    body.replaceChildren(...c.lines.map(row));
    if (still) return;
    const now = body.parentElement!.offsetHeight + (fit.offsetHeight - fit.clientHeight);
    fit.style.height = `${was}px`; void fit.offsetHeight; fit.style.height = `${now}px`;
    fit.addEventListener('transitionend', () => { fit.style.height = ''; }, { once: true });
    setTimeout(() => { fit.style.height = ''; }, 700);
  }
  function chipsFor(): void {
    const h = D.hero[tab]!;
    chips.setAttribute('aria-label', h.vary);
    chips.replaceChildren(...h.cases.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.k = String(i); b.textContent = c.label; b.setAttribute('aria-pressed', String(i === picked[tab])); return b; }));
  }
  seg('tab', (k) => { tab = k; chipsFor(); show(true); });
  chips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.chip');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    picked[tab] = Number(b.dataset.k);
    all('.chip', chips).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    show(false);
  });
})();

// ── The search ──
(() => {
  const root = one('[data-seek]'), input = one<HTMLInputElement>('[data-seek-input]', root), list = one('[data-seek-list]', root), none = one('[data-seek-none]', root);
  let index: Entry[] | undefined, loading: Promise<void> | undefined, at = -1;
  const load = () => (loading ??= fetch('/search.json').then((r) => r.json()).then((j: Entry[]) => { index = j; }).catch(() => { loading = undefined; }));
  const close = () => { list.hidden = true; none.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = (to: number) => {
    const items = all('li', list);
    at = items.length ? (to + items.length) % items.length : -1;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
    if (at >= 0) input.setAttribute('aria-activedescendant', items[at]!.id); else input.removeAttribute('aria-activedescendant');
  };
  async function run(): Promise<void> {
    const typed = input.value.trim();
    if (!typed) return close();
    await load();
    if (!index || input.value.trim() !== typed) return;
    const hits = find(index, typed).slice(0, 6);
    list.replaceChildren(...hits.map((e, i) => {
      const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), g = document.createElement('span');
      li.id = `seek-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
      a.href = `/${e.s}/`; a.tabIndex = -1; b.textContent = e.t; g.textContent = e.g; a.append(b, g); li.append(a);
      return li;
    }));
    list.hidden = !hits.length; none.hidden = !!hits.length; at = -1;
    if (!hits.length) none.textContent = `No calculator for “${typed}”. Try a short form such as EMI, SIP or PPF.`;
    input.setAttribute('aria-expanded', String(!!hits.length));
  }
  input.addEventListener('focus', () => { load(); run(); });
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (list.hidden) return; e.preventDefault(); mark(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1)); }
    else if (e.key === 'Enter') { const a = all<HTMLAnchorElement>('a', list)[Math.max(0, at)]; if (a && !list.hidden) location.href = a.href; }
    else if (e.key === 'Escape') { close(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target as Node)) close(); });
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.focus(); input.select(); } });
})();

// ── Act 2: a chart to drag across ──
function scrub(card: HTMLElement): void {
  const d = D[card.dataset.scrub as 'home' | 'swp' | 'sip'], plot = one('[data-plot]', card), tag = one('[data-tag]', card);
  const cells = all('[data-cell]', card), names = all('[data-cell-name]', card), dots = all('[data-dot]', card), cols = all('[data-i]', card);
  let at = -1;
  const set = (i: number) => {
    if (i === at) return;
    at = i;
    card.classList.toggle('scrubbing', i >= 0);
    cols.forEach((c, k) => c.classList.toggle('on', k === i));
    const step = d.steps[i];
    if (!step) {
      cells.forEach((c, k) => { c.textContent = d.rest[k]!; }); names.forEach((n, k) => { n.textContent = d.restNames[k]!; });
      plot.setAttribute('aria-valuetext', 'All years');
      return;
    }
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
    const r = plot.getBoundingClientRect(), p = ((clientX - r.left) / r.width) * 100;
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
    const last = d.steps.length - 1, to = e.key === 'ArrowRight' ? Math.min(last, at + 1) : e.key === 'ArrowLeft' ? Math.max(0, at < 0 ? last : at - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : e.key === 'Escape' ? -1 : undefined;
    if (to === undefined) return;
    e.preventDefault(); set(to);
  });
  plot.addEventListener('blur', () => set(-1));
}
all('[data-scrub]').forEach(scrub);

// ── The pay slip at three salaries ──
(() => {
  const card = one('[data-pay]'), rows = all('[data-pay-row]', card);
  seg('pay', (k) => {
    const c = D.pay[k]!;
    rows.forEach((tr, i) => { const bar = one('.fall i', tr), r = c.rows[i]!; bar.style.left = `${r.from}%`; bar.style.width = `${r.width}%`; roll(one('[data-v]', tr), r.value); });
    roll(one('[data-pay-net]', card), c.monthly, 900);
    say(one('[data-pay-case]', card), c.caseLine);
    one<HTMLAnchorElement>('[data-pay-go]', card).href = c.href;
  });
})();

// ── HRA in a named city and anywhere else ──
(() => {
  const card = one('[data-hra]'), limbs = all('[data-limb]', card);
  seg('hra', (k) => {
    const s = D.hra[k]!;
    limbs.forEach((li, i) => { const l = s.limbs[i]!; li.classList.toggle('low', l.low); say(one('[data-n]', li), l.name); roll(one('[data-v]', li), l.shown); one('.limb-bar i', li).style.width = `${l.width}%`; });
    roll(one('[data-hra-exempt]', card), s.exempt, 900); roll(one('[data-hra-taxed]', card), s.taxed, 900);
    one<HTMLAnchorElement>('[data-hra-go]', card).href = s.href;
  });
})();

// ── The three gates: each says what it rests on ──
(() => {
  const card = one('[data-gates]'), gates = all('.gate', card), why = one('[data-why]', card);
  const home = gates.findIndex((g) => g.getAttribute('aria-pressed') === 'true');
  const pick = (k: number) => { gates.forEach((g, i) => g.setAttribute('aria-pressed', String(i === k))); say(why, D.gates[k]!); };
  gates.forEach((g, k) => {
    g.addEventListener('click', () => pick(k));
    g.addEventListener('focus', () => pick(k));
    g.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(k); });
  });
  one('.gates', card).addEventListener('pointerleave', (e) => { if ((e as PointerEvent).pointerType === 'mouse' && !card.contains(document.activeElement)) pick(home); });
})();

// ── Each card draws itself once, when it comes into view; its edge follows the pointer ──
(() => {
  const cards = all('[data-card]');
  if (!('IntersectionObserver' in window)) { cards.forEach((c) => c.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.3 });
  cards.forEach((c) => io.observe(c));
  if (matchMedia('(hover: hover)').matches) cards.forEach((c) => c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); }));
})();

// ── Act 3: one family's board at a time ──
(() => {
  const root = one('[data-all]'), strip = one('[data-fams]', root), boards = all('[data-board]', root);
  seg('fam', (k, button) => {
    boards.forEach((b, i) => b.toggleAttribute('data-on', i === k));
    button.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    // A shorter board must not leave the reader below its end: bring the strip's own board back under it.
    const top = boards[k]!.getBoundingClientRect().top, under = strip.getBoundingClientRect().bottom;
    if (top < under - 1 || top > innerHeight) scrollBy({ top: top - under - 10, behavior: still ? 'auto' : 'smooth' });
  });
})();
