/** The browser side of every calculator page: read the boxes, run the page's own Spec, and write every part of the page
 * that shows a figure. The page already holds a full answer in HTML, so this only has to keep it true as figures change.
 *
 * One rule keeps the page from ever saying two things: `show` is the only place that writes a figure, it works the Spec
 * once, and every slot on the page (`data-out`) is filled from that one result. A slot named here must be on the page, and
 * a slot on the page must be named here; `scripts/check.mjs` fails the build if they part. */
import type { Field, Result, Spec, Values } from './types';
import { SLIDE, answerHtml, barHtml, chartHtml, fromPos, quickHtml, readoutHtml, sayValue, toPos, track, workingHtml, yearsHtml } from './render';
import { IN_LOCALE, type LocaleConfig } from './locale';

const specs = import.meta.glob<{ default: Spec; variants?: Spec[] }>('../calculators/*.ts');

const fmt = (f: Field, v: number, L: LocaleConfig) => (f.kind === 'rupees' ? L.group(v) : String(+v.toFixed(4)));
const clamp = (f: Field, v: number) => Math.min(f.max, Math.max(f.min, v));
const places = (step: number) => (String(step).split('.')[1] ?? '').length;
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

async function boot() {
  const root = document.querySelector<HTMLElement>('[data-calc]');
  if (!root) return;
  const load = specs[`../calculators/${root.dataset.calc}.ts`];
  if (!load) return;
  const mod = await load();
  const spec = [mod.default, ...(mod.variants ?? [])].find((s) => s.slug === root.dataset.slug) ?? mod.default;
  // The country whose money the page writes: India's unless the page's own Spec names another.
  const L: LocaleConfig = spec.locale ?? IN_LOCALE;
  const fields = new Map(spec.fields.map((f) => [f.id, f]));
  const values: Values = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
  // The slots are looked for on the whole page: the working, the years and the ready cases sit below the calculator's own box.
  const out = (name: string) => document.querySelector<HTMLElement>(`[data-out="${name}"]`);
  const bar = document.querySelector<HTMLElement>('[data-bar]');
  const card = out('answer')!.closest<HTMLElement>('section')!;

  /** The figures in the boxes that differ from the page's opening case, as the link carries them. */
  function query(): string {
    const q = new URLSearchParams();
    for (const f of spec.fields) if (values[f.id] !== f.value) q.set(f.id, String(values[f.id]));
    return q.toString();
  }

  /** The answer now on the page, and whether the reader has opened the long table in full: both outlive a redraw. */
  let now: Result | undefined, allRows = false, allInsight = false;
  const result = () => (now ??= spec.compute(values));
  function rows() {
    const btn = document.querySelector<HTMLButtonElement>('[data-rows]');
    if (!btn) return;
    btn.closest('[data-out]')?.querySelector('table')?.classList.toggle('all', allRows);
    btn.setAttribute('aria-expanded', String(allRows));
    btn.textContent = allRows ? 'Show fewer years' : `Show all ${btn.dataset.rows} years`;
  }
  /** Tells the page's shared script that the tables were redrawn or changed size, so it sets their edges again. */
  const drawn = () => document.dispatchEvent(new Event('pf:drawn'));

  /** The sentence under the answer. On a phone it is cut to three lines, with a "More" button, only when the cut would
   * hide something worth a tap: more than one further line, or one further line that runs past the middle. Three lines
   * or fewer, or a few words over, show whole. An opened sentence stays open as the figures change. */
  function insight() {
    const box = card.querySelector<HTMLElement>('.insight'), btn = box?.querySelector<HTMLButtonElement>('[data-insight]'), p = box?.querySelector('p');
    if (!box || !btn || !p) return;
    box.classList.toggle('open', allInsight);
    // The sentence is measured as it lies with nothing cut: its lines, and how far the last of them runs.
    box.classList.add('whole');
    const line = parseFloat(getComputedStyle(p).lineHeight), count = Math.round(p.getBoundingClientRect().height / line);
    let cut = count > 4;
    if (count === 4) {
      const all = document.createRange(); all.selectNodeContents(p);
      const rects = [...all.getClientRects()], last = rects.at(-1);
      cut = !!last && rects.filter((r) => Math.abs(r.top - last.top) < line / 2).reduce((w, r) => w + r.width, 0) >= p.clientWidth / 2;
    }
    box.classList.toggle('whole', !cut);
    // The cut itself is the stylesheet's, and only on a phone: where it has cut nothing, there is nothing to open.
    btn.hidden = !allInsight && p.scrollHeight <= p.clientHeight + 1;
    btn.setAttribute('aria-expanded', String(allInsight));
    btn.textContent = allInsight ? 'Less' : 'More';
  }

  function show() {
    const r = (now = spec.compute(values));
    // A box the answers no longer call for is put away, and one they now call for is brought out.
    for (const f of spec.fields) if (f.when) root!.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!.hidden = !f.when(values);
    // A table the reader has moved sideways stays where they left it when its figures are redrawn.
    const put = (name: string, html: string) => {
      const el = out(name);
      if (!el) return;
      const at = [...el.querySelectorAll('.scroller')].map((s) => s.scrollLeft);
      el.innerHTML = html;
      el.querySelectorAll('.scroller').forEach((s, i) => { if (at[i]) s.scrollLeft = at[i]!; });
    };
    put('answer', answerHtml(r));
    insight();
    put('working', workingHtml(r, L));
    put('chart', chartHtml(r, L));
    put('years', yearsHtml(r, L));
    if (allRows) rows();
    const cap = out('capsule'); if (cap && !r.problem) cap.textContent = spec.capsule(r, values);
    if (spec.quick && !r.problem) put('quick', quickHtml(spec.quick(values), values, L));
    // A part with nothing to show is put away whole, heading and all, so no heading stands over an old figure or over nothing.
    document.querySelectorAll<HTMLElement>('[data-part]').forEach((el) => { el.hidden = !!r.problem || (el.dataset.part === 'years' && !r.years); });
    if (bar) { bar.innerHTML = barHtml(r); bar.toggleAttribute('data-empty', !!r.problem); bar.setAttribute('aria-label', r.problem ? '' : `Back to the answer: ${r.headline.label} ${r.headline.value}${r.headline.unit ? ' ' + r.headline.unit : ''}`); }
    drawn();
    const s = query();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
  }

  function paint(f: Field, typing = false, sliding = false) {
    const el = root!.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!;
    const v = values[f.id]!;
    if (f.kind === 'choice') { el.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.checked = +i.value === v)); return; }
    const input = el.querySelector<HTMLInputElement>('input')!;
    if (!typing) input.value = fmt(f, v, L);
    const said = el.querySelector<HTMLElement>('.said')!;
    said.textContent = f.kind === 'rupees' ? L.spoken(v) : f.read ? f.read(v) : '';
    said.classList.remove('bad');
    input.removeAttribute('aria-invalid');
    el.querySelectorAll<HTMLElement>('[data-chip]').forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.chip! === v)));
    const slide = el.querySelector<HTMLInputElement>('.slide');
    if (slide) {
      // While a thumb is being dragged it stays under the finger; it settles on the figure's true place when let go. A
      // figure typed beyond the track is kept in the box, and the thumb waits at that end of the track.
      const pos = sliding ? +slide.value / SLIDE : toPos(f, v);
      if (!sliding) slide.value = String(Math.round(pos * SLIDE));
      slide.style.setProperty('--p', `${(pos * 100).toFixed(1)}%`);
      slide.setAttribute('aria-valuetext', sayValue(f, v, L));
    }
  }

  function set(id: string, v: number, typing = false, sliding = false) {
    const f = fields.get(id);
    if (!f || !Number.isFinite(v)) return;
    // A choice takes only one of its own answers: a link cannot put the page in a state its boxes could not.
    if (f.kind === 'choice' && !f.options!.some((o) => o.value === v)) return;
    values[id] = f.kind === 'choice' ? v : clamp(f, +v.toFixed(Math.max(places(f.step), 2)));
    paint(f, typing, sliding);
  }

  // Figures carried in the link (a shared case, or a row tapped on another page).
  const q = new URLSearchParams(location.search);
  for (const f of spec.fields) if (q.has(f.id) && q.get(f.id)!.trim() !== '') set(f.id, Number(q.get(f.id)));
  if (query()) {
    show();
    // A figure the link changed inside "More options" is shown, not left working unseen.
    if (spec.fields.some((f) => f.more && values[f.id] !== f.value)) root.querySelector<HTMLDetailsElement>('details.more')?.setAttribute('open', '');
  }

  root.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    const el = input.closest<HTMLElement>('[data-field]');
    if (!el) return;
    const f = fields.get(el.dataset.field!)!;
    if (f.kind === 'choice') { set(f.id, +input.value); show(); return; }
    if (input.type === 'range') { set(f.id, fromPos(f, +input.value / SLIDE), false, true); show(); return; }
    const v = f.kind === 'rupees' ? L.parse(input.value) : Number(input.value.replace(/[^0-9.]/g, ''));
    const said = el.querySelector<HTMLElement>('.said')!;
    if (v === undefined || !Number.isFinite(v) || input.value.trim() === '' || v < f.min || v > f.max) {
      said.textContent = `Type a figure from ${fmt(f, f.min, L)} to ${fmt(f, f.max, L)}.`;
      said.classList.add('bad');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    set(f.id, v, true);
    show();
  });
  // A slider let go settles on its figure's place; its arrow keys move the figure by the box's own step, as + and − do.
  root.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement, el = input.closest<HTMLElement>('[data-field]');
    if (el && input.type === 'range') paint(fields.get(el.dataset.field!)!);
  });
  root.addEventListener('keydown', (e) => {
    const input = e.target as HTMLInputElement, el = input.closest?.<HTMLElement>('[data-field]');
    if (!el || input.type !== 'range') return;
    const f = fields.get(el.dataset.field!)!;
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    const to = by ? values[f.id]! + by * f.step : e.key === 'Home' ? track(f).lo : e.key === 'End' ? track(f).hi : undefined;
    if (to === undefined) return;
    e.preventDefault();
    set(f.id, to);
    show();
  });
  root.addEventListener('focusout', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (el && (e.target as HTMLInputElement).type !== 'range' && !(e.target as HTMLElement).hasAttribute('aria-invalid')) paint(fields.get(el.dataset.field!)!);
  });
  root.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    const el = t?.closest<HTMLElement>('[data-field]');
    if (!t || !el) return;
    const f = fields.get(el.dataset.field!)!;
    if (t.dataset.chip) set(f.id, +t.dataset.chip);
    else if (t.dataset.step) set(f.id, values[f.id]! + +t.dataset.step * f.step);
    else return;
    show();
  });

  /** The address of this page with the figures in the boxes and nothing else: no tracking words, no place on the page. */
  const link = () => { const s = query(); return location.origin + location.pathname + (s ? `?${s}` : ''); };
  async function copy(text: string): Promise<boolean> {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* an older browser, or a page not on https */ }
    const box = document.createElement('textarea');
    box.value = text; box.setAttribute('readonly', ''); box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.append(box); box.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* nothing more to try */ }
    box.remove();
    return ok;
  }

  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    // A row of the ready cases sets the one figure it changes; the rest stay as the reader left them.
    const row = t.closest<HTMLElement>('tr[data-set]');
    if (row && t.closest('button')) {
      for (const [k, v] of Object.entries(JSON.parse(row.dataset.set!) as Values)) set(k, v);
      show();
      root.scrollIntoView({ behavior: calm() });
    }
    const btn = t.closest<HTMLButtonElement>('[data-copy]');
    if (btn) {
      const says = btn.parentElement!.querySelector<HTMLElement>('[data-copied]')!;
      copy(link()).then((ok) => { says.textContent = ok ? 'Link copied' : 'Could not copy. The link is in the address bar.'; setTimeout(() => (says.textContent = ''), 2500); });
    }
    if (t.closest('[data-insight]')) { allInsight = !allInsight; insight(); }
    // The long table opens in full and closes again.
    if (t.closest('[data-rows]')) { allRows = !allRows; rows(); drawn(); }
    // A tap on a year of the chart reads that year out.
    const year = t.closest<SVGGElement>('.chart g[data-i]');
    if (year) pick(+year.dataset.i!);
    // The thin bar is a way back up to the answer card.
    if (t.closest('[data-bar]')) card.scrollIntoView({ behavior: calm(), block: 'start' });
  });

  /** The year the chart reads out: its bar is lit and its figures are said under the bars. */
  function pick(i: number) {
    const y = result().years, chart = document.querySelector<HTMLElement>('.chart');
    if (!y || !chart || !y.rows[i]) return;
    chart.querySelectorAll('g[data-i]').forEach((g) => g.classList.toggle('on', +(g as SVGGElement).dataset.i! === i));
    chart.querySelector<HTMLElement>('[data-readout]')!.innerHTML = readoutHtml(y, i, L);
  }
  const picked = () => +(document.querySelector<SVGGElement>('.chart g.on')?.dataset.i ?? 0);
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const year = (e.target as Element).closest?.<SVGGElement>('.chart g[data-i]');
    if (year && !year.classList.contains('on')) pick(+year.dataset.i!);
  });
  document.addEventListener('keydown', (e) => {
    if (!(e.target as HTMLElement).matches?.('.chart')) return;
    const last = (result().years?.rows.length ?? 1) - 1;
    const to = e.key === 'ArrowRight' ? Math.min(last, picked() + 1) : e.key === 'ArrowLeft' ? Math.max(0, picked() - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : undefined;
    if (to === undefined) return;
    e.preventDefault();
    pick(to);
  });

  insight();
  addEventListener('resize', insight);
  // The sentence is measured again once the site's own lettering is in: on a slow line the first measure was of other letters.
  document.fonts?.ready.then(insight);
  document.fonts?.addEventListener?.('loadingdone', insight);
  // The page now answers to its boxes; the page check waits for this before it touches one.
  root.setAttribute('data-ready', '');

  // While the answer card is off screen and the boxes are in use, a thin bar keeps the answer in sight.
  const boxes = root.querySelector<HTMLElement>('[data-boxes]');
  if (bar && boxes && 'IntersectionObserver' in window) {
    let cardSeen = true, boxesSeen = false;
    const sync = () => bar.toggleAttribute('data-on', !cardSeen && boxesSeen);
    new IntersectionObserver(([en]) => { cardSeen = en!.isIntersecting; sync(); }).observe(card);
    new IntersectionObserver(([en]) => { boxesSeen = en!.isIntersecting; sync(); }).observe(boxes);
  }
}
boot();
