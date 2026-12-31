/** The browser side of every calculator page: read the boxes, run the page's own Spec, and write every part of the page
 * that shows a figure. The page already holds a full answer in HTML, so this only has to keep it true as figures change.
 *
 * One rule keeps the page from ever saying two things: `show` is the only place that writes a figure, it works the Spec
 * once, and every slot on the page (`data-out`) is filled from that one result. A slot named here must be on the page, and
 * a slot on the page must be named here; `scripts/check.mjs` fails the build if they part. */
import type { Field, Result, Spec, Values } from './types';
import { SLIDE, answerHtml, assumed, barHtml, chartHtml, factsHtml, fromPos, hintOf, inputsHtml, quickHtml, readoutHtml, saidOf, sayValue, toPos, track, workingHtml, yearsHtml } from './render';
import { IN_LOCALE, type LocaleConfig } from './locale';
import { writeParams } from './params';
import { place } from './place';
import { summaryText } from './share';
import { markStrip } from './strip';

type File = { default: Spec; variants?: Spec[] };
const listed = async (name: string): Promise<File | undefined> => (await import('./specs')).specs[`./${name}.ts`]?.();

const fmt = (f: Field, v: number, L: LocaleConfig) => (f.kind === 'rupees' ? L.group(v) : f.day ? f.day.write(v) : String(+v.toFixed(4)));
const clamp = (f: Field, v: number) => Math.min(f.max, Math.max(f.min, v));
const places = (step: number) => (String(step).split('.')[1] ?? '').length;
const calm = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

async function boot() {
  const root = document.querySelector<HTMLElement>('[data-calc]');
  if (!root) return;
  // A built page names its calculator's file; the site as it is being worked on asks the list.
  const { src, calc } = root.dataset, get: Promise<File | undefined> = src ? import(/* @vite-ignore */ src) : listed(calc!);
  // Two parts few visits need: the bars of a page with no years, and the figures of an address that has some.
  const [mod, bars, sent] = await Promise.all([get, document.querySelector('[data-out="bars"]') ? import('./bars') : undefined, location.search.length > 1 ? import('./params-read') : undefined]);
  if (!mod) return;
  const spec = [mod.default, ...(mod.variants ?? [])].find((s) => s.slug === root.dataset.slug) ?? mod.default;
  // The country whose money the page writes: India's unless the page's own Spec names another.
  const L: LocaleConfig = spec.locale ?? IN_LOCALE;
  const fields = new Map(spec.fields.map((f) => [f.id, f]));
  const values: Values = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
  // The slots are looked for on the whole page: the working, the years and the ready cases sit below the calculator's own box.
  const out = (name: string) => document.querySelector<HTMLElement>(`[data-out="${name}"]`);
  const bar = document.querySelector<HTMLElement>('[data-bar]'), said = document.querySelectorAll<HTMLElement>('[data-bar], [data-now]');
  // On a desk the calculator is seen whole; below that the card over the boxes is the place a reader is brought back to.
  const desk = () => matchMedia('(min-width: 64rem)').matches, panel = root.querySelector<HTMLElement>('[data-out-card]')!, answer = out('answer')!.closest<HTMLElement>('section')!;
  const card = () => (desk() ? answer : panel), home = () => (desk() ? root : panel).scrollIntoView({ behavior: calm(), block: 'start' });

  /** The figures in the boxes that differ from the page's opening case, as the address bar carries them. */
  const query = () => writeParams(spec, values);
  /** The address the copy button hands over: this page with every main figure in it, no tracking words, no place on the page. */
  const link = () => `${location.origin}${location.pathname}?${writeParams(spec, values, true)}`;
  /** The button holds the figures alone: a whole address in the page would be one more for a crawler to follow (src/kit/chain.ts). */
  const relink = () => document.querySelectorAll<HTMLElement>('[data-copy="link"]').forEach((b) => { b.dataset.link = writeParams(spec, values, true); });

  /** "Continue with these figures": its script and the three sums it draws on come in at the first touch of a box, so a reader who
   * only reads the page never fetches them. */
  let next: typeof import('./next') | undefined, asked = false;
  const file = async (name: string) => (await listed(name))?.default;
  function follow() {
    if (now?.problem) return;
    if (next) { next.follow(spec.under ?? spec.slug, values, result(), file); return; }
    if (asked) return;
    asked = true;
    import('./next').then((m) => { next = m; follow(); }, () => { asked = false; });
  }

  /** The answer now on the page, and whether the reader has opened the long table in full: both outlive a redraw. */
  let now: Result | undefined, allRows = false;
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

  /** `arriving`: the page is opening on the figures of a link. The address is then left as it came. Written again at once, without the figures that are at
   * their opening value, it was a second address for the same page, and Google took the first for a redirect to it (Search Console, 31-12-2026). */
  function show(arriving = false) {
    const r = (now = spec.compute(values));
    // A box the answers no longer call for is put away, and one they now call for is brought out.
    for (const f of spec.fields) if (f.when || f.says || typeof f.hint === 'function') {
      const el = root!.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!, says = f.says?.(values);
      if (f.when) el.hidden = !f.when(values);
      if (typeof f.hint === 'function') el.querySelector('.hint > span')!.textContent = hintOf(f, values)!;
      if (says) { const line = el.querySelector<HTMLElement>('[data-says]')!; if (line.textContent !== says.text) line.textContent = says.text; line.toggleAttribute('data-on', !!says.applied); }
    }
    // A table the reader has moved sideways stays where they left it when its figures are redrawn.
    const put = (name: string, html: string) => {
      const el = out(name);
      if (!el) return;
      const at = [...el.querySelectorAll('.scroller')].map((s) => s.scrollLeft);
      el.innerHTML = html;
      el.querySelectorAll('.scroller').forEach((s, i) => { if (at[i]) s.scrollLeft = at[i]!; });
    };
    put('answer', answerHtml(r));
    put('inputs', inputsHtml(spec.fields, values, L));
    put('working', workingHtml(r, L));
    put('chart', chartHtml(r, L));
    if (bars) put('bars', bars.barsHtml(r));
    put('facts', factsHtml(r.facts ? r : { ...r, facts: assumed(spec.fields, values, L) }));
    document.querySelectorAll('[data-chart-name]').forEach((e) => { e.textContent = r.years?.title ?? 'Year by year'; });
    if (spec.gap) put('gap', r.problem ? '' : spec.gap(values));
    put('years', yearsHtml(r, L));
    if (allRows) rows();
    if (spec.quick && !r.problem) put('quick', quickHtml(spec.quick(values), values, L));
    // A part with nothing to show is put away whole, heading and all, so no heading stands over an old figure or over nothing.
    document.querySelectorAll<HTMLElement>('[data-part]').forEach((el) => { el.hidden = !!r.problem || (el.dataset.part === 'years' && !r.years) || (el.dataset.part === 'views' && !r.years && !r.bars); });
    said.forEach((b) => { b.innerHTML = barHtml(r); b.toggleAttribute('data-empty', !!r.problem); b.setAttribute('aria-label', r.problem ? '' : `Back to the answer: ${r.headline.label} ${r.headline.value}${r.headline.unit ? ' ' + r.headline.unit : ''}`); });
    // Where the reader's own figure falls on a drawn scale.
    document.querySelectorAll<HTMLElement>('[data-you]').forEach((el) => {
      const from = el.dataset.you!, x = from.startsWith('split:') ? r.split?.[+from.slice(6)]?.value : values[from], you = el.querySelector<HTMLElement>('.v-you');
      if (you && x !== undefined && !r.problem) { you.style.setProperty('--at', `${place(x, JSON.parse(el.dataset.stops!) as number[]).toFixed(1)}%`); you.querySelector('span')!.textContent = L.compact(x); }
    });
    drawn();
    if (!arriving) { const s = query(); history.replaceState(null, '', s ? `?${s}` : location.pathname); }
    relink();
    follow();
  }

  function paint(f: Field, typing = false, sliding = false) {
    const el = root!.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!;
    const v = values[f.id]!;
    if (f.kind === 'choice') { el.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.checked = +i.value === v)); return; }
    const input = el.querySelector<HTMLInputElement>('input')!;
    if (!typing) input.value = fmt(f, v, L);
    const said = el.querySelector<HTMLElement>('.said')!;
    said.textContent = saidOf(f, v, L);
    if (f.adds) el.dataset.count = String(v);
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

  /** `byHand`: a reader changed this box. A figure from a link, or one that follows another box, is only put in its place. */
  function set(id: string, v: number, typing = false, sliding = false, byHand = true) {
    const f = fields.get(id);
    if (!f || !Number.isFinite(v)) return;
    // A choice takes only one of its own answers: a link cannot put the page in a state its boxes could not.
    if (f.kind === 'choice' && !f.options!.some((o) => o.value === v)) return;
    values[id] = f.kind === 'choice' ? v : clamp(f, +v.toFixed(Math.max(places(f.step), 2)));
    paint(f, typing, sliding);
    const also = spec.follow?.(values, id, byHand);
    for (const k in also) if (values[k] !== also[k]) set(k, also[k]!, false, false, false);
  }

  // Figures carried in the link: a shared case, or the reader's own from another calculator (src/kit/params.ts).
  relink();
  for (const [id, x] of Object.entries(sent?.readParams(location.search, spec) ?? {})) set(id, x, false, false, false);
  if (query()) {
    show(true);
    // A figure the link changed inside "More options" is shown, not left working unseen. The page opens it before it is first drawn
    // (src/pages/[slug].astro) for a box named by its own name; this is for the other names a link may use.
    if (spec.fields.some((f) => f.more && values[f.id] !== f.value)) root.querySelector<HTMLDetailsElement>('details.more')?.setAttribute('open', '');
  }

  root.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement;
    const el = input.closest<HTMLElement>('[data-field]');
    if (!el) return;
    const f = fields.get(el.dataset.field!)!;
    if (f.kind === 'choice') { set(f.id, +input.value); show(); return; }
    if (input.type === 'range') { set(f.id, fromPos(f, +input.value / SLIDE), false, true); show(); return; }
    const v = f.day ? f.day.read(input.value) : f.kind === 'rupees' ? L.parse(input.value) : Number(input.value.replace(/[^0-9.]/g, ''));
    const said = el.querySelector<HTMLElement>('.said')!;
    if (v === undefined || !Number.isFinite(v) || input.value.trim() === '' || v < f.min || v > f.max) {
      said.textContent = f.day ? 'Choose a date.' : `Type a figure from ${fmt(f, f.min, L)} to ${fmt(f, f.max, L)}.`;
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
    // Below 1024 px the card shows one of two things under the answer. Only the card's mark changes, so a redraw keeps the choice.
    if (t?.dataset.show) {
      panel.dataset.view = t.dataset.show;
      panel.querySelectorAll<HTMLElement>('[data-show]').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
      return;
    }
    // A longer way of answering a box, under "More options": set, opened and brought to the reader.
    if (t?.dataset.opens) {
      const to = JSON.parse(t.dataset.opens) as Values, id = Object.keys(to)[0]!;
      for (const k in to) set(k, to[k]!);
      show();
      root.querySelector<HTMLDetailsElement>('details.more')!.open = true;
      const at = root.querySelector<HTMLElement>(`[data-field="${id}"]`)!;
      at.scrollIntoView({ behavior: calm(), block: 'start' });
      at.querySelector<HTMLElement>('input:checked')!.focus({ preventScroll: true });
      return;
    }
    const el = t?.closest<HTMLElement>('[data-field]');
    if (!t || !el) return;
    const f = fields.get(el.dataset.field!)!;
    if (t.dataset.chip) set(f.id, +t.dataset.chip);
    else if (t.dataset.step) set(f.id, values[f.id]! + +t.dataset.step * f.step);
    else return;
    show();
    // A button that adds or takes away a line of a grid gives way to the next one, which keeps the reader's place.
    if (t.dataset.at) el.querySelector<HTMLElement>(`[data-at="${values[f.id]}"]`)?.focus();
  });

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

  /** Says in one calm line what a button did. The line lies over the page, so nothing moves for it. */
  const toast = document.querySelector<HTMLElement>('[data-toast]')!;
  let gone = 0;
  function tell(words: string, btn: HTMLElement, ok: boolean) {
    toast.textContent = words; toast.toggleAttribute('data-on', true); btn.toggleAttribute('data-done', ok);
    clearTimeout(gone); gone = window.setTimeout(() => { toast.textContent = ''; toast.removeAttribute('data-on'); document.querySelectorAll('[data-done]').forEach((b) => b.removeAttribute('data-done')); }, 5000);
  }
  // A printed page's edge carries its name and address as the browser has them. The reader's figures are on the sheet and are kept out of the address.
  const page = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href, titled = document.title;
  addEventListener('beforeprint', () => { history.replaceState(null, '', location.pathname); document.title = `${spec.h1} - ArthaMetic`; });
  addEventListener('afterprint', () => { const s = query(); history.replaceState(null, '', s ? `?${s}` : location.pathname); document.title = titled; });

  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement, share = document.querySelector<HTMLDetailsElement>('details.share');
    // On a phone the three actions wait behind "Share"; a tap on one of them, or anywhere else, puts them away.
    if (share?.open && !t.closest('details.share > summary')) share.open = false;
    // A ready case, tapped anywhere on its row (or on its figure, where two are crossed), sets the figures it is a case of; the rest
    // stay as the reader left them. The page goes back up to the answer, which is lit for a moment and takes the focus: the button
    // that was pressed is redrawn with the table.
    const row = t.closest<HTMLElement>('[data-set]');
    if (row && !t.closest('a') && !getSelection()?.toString()) {
      for (const [k, v] of Object.entries(JSON.parse(row.dataset.set!) as Values)) set(k, v);
      show();
      const at = card();
      at.focus({ preventScroll: true });
      at.classList.remove('fresh'); void at.offsetWidth; at.classList.add('fresh');
      home();
    }
    const btn = t.closest<HTMLButtonElement>('[data-copy]');
    if (btn) {
      const whole = btn.dataset.copy === 'link';
      copy(whole ? link() : summaryText(spec.h1, result(), page)).then((ok) => tell(!ok ? `Could not copy. ${whole ? 'The link is in the address bar.' : 'Select the figures on the page instead.'}` : whole ? 'Link copied — anyone with this link can see your entered figures.' : 'Summary copied.', btn, ok));
    }
    if (t.closest('[data-print]')) print();
    // The long table opens in full and closes again.
    if (t.closest('[data-rows]')) { allRows = !allRows; rows(); drawn(); }
    // A tap on a year of the chart reads that year out.
    const year = t.closest<SVGGElement>('.chart g[data-i]');
    if (year) pick(+year.dataset.i!);
    // The answer in one line is a way back up to the answer card.
    if (t.closest('[data-bar], [data-now]')) home();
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

  document.addEventListener('keydown', (e) => { const share = document.querySelector<HTMLDetailsElement>('details.share[open]'); if (e.key === 'Escape' && share) { share.open = false; share.querySelector('summary')!.focus(); } });
  markStrip(calm);
  // A first touch of the boxes fetches what the three cards need, so they are ready by the time a figure changes.
  root.addEventListener('pointerdown', follow, { once: true, passive: true });
  // The page now answers to its boxes; the page check waits for this before it touches one.
  root.setAttribute('data-ready', '');

  // Once the figure at the head of the card has gone up off the screen a thin bar says it for the rest of the page: the one place a phone does. The
  // card's chart can then still be in view over the lower boxes, with the figure above it. The copy button stands in that head and is never redrawn.
  const top = answer.querySelector('.share-card');
  if (bar && top && 'IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => bar.toggleAttribute('data-on', !en!.isIntersecting && en!.boundingClientRect.top < 0)).observe(top);
  }
}
boot();
