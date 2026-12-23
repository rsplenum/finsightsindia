/** The browser side of every calculator page: read the boxes, run the page's own Spec, and write every part of the page
 * that shows a figure. The page already holds a full answer in HTML, so this only has to keep it true as figures change.
 *
 * One rule keeps the page from ever saying two things: `show` is the only place that writes a figure, it works the Spec
 * once, and every slot on the page (`data-out`) is filled from that one result. A slot named here must be on the page, and
 * a slot on the page must be named here; `scripts/check.mjs` fails the build if they part. */
import type { Field, Spec, Values } from './types';
import { answerHtml, barHtml, chartHtml, quickHtml, workingHtml, yearsHtml } from './render';
import { inWords } from './format';
import { parseAmount } from '../../engine/parse';

const specs = import.meta.glob<{ default: Spec; variants?: Spec[] }>('../calculators/*.ts');

const fmt = (f: Field, v: number) => (f.kind === 'rupees' ? v.toLocaleString('en-IN') : String(+v.toFixed(4)));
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

  function show() {
    const r = spec.compute(values);
    const put = (name: string, html: string) => { const el = out(name); if (el) el.innerHTML = html; };
    put('answer', answerHtml(r));
    put('working', workingHtml(r));
    put('chart', chartHtml(r));
    put('years', yearsHtml(r));
    const cap = out('capsule'); if (cap && !r.problem) cap.textContent = spec.capsule(r, values);
    if (spec.quick && !r.problem) put('quick', quickHtml(spec.quick(values), values));
    // A part with nothing to show is put away whole, heading and all, so no heading stands over an old figure or over nothing.
    document.querySelectorAll<HTMLElement>('[data-part]').forEach((el) => { el.hidden = !!r.problem || (el.dataset.part === 'years' && !r.years); });
    if (bar) { bar.innerHTML = barHtml(r); bar.toggleAttribute('data-empty', !!r.problem); bar.setAttribute('aria-label', r.problem ? '' : `Back to the answer: ${r.headline.label} ${r.headline.value}${r.headline.unit ? ' ' + r.headline.unit : ''}`); }
    const s = query();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
  }

  function paint(f: Field, typing = false) {
    const el = root!.querySelector<HTMLElement>(`[data-field="${f.id}"]`)!;
    const v = values[f.id]!;
    if (f.kind === 'choice') { el.querySelectorAll<HTMLInputElement>('input').forEach((i) => (i.checked = +i.value === v)); return; }
    const input = el.querySelector<HTMLInputElement>('input')!;
    if (!typing) input.value = fmt(f, v);
    const said = el.querySelector<HTMLElement>('.said')!;
    said.textContent = f.kind === 'rupees' ? inWords(v) : '';
    said.classList.remove('bad');
    input.removeAttribute('aria-invalid');
    el.querySelectorAll<HTMLElement>('[data-chip]').forEach((c) => c.setAttribute('aria-pressed', String(+c.dataset.chip! === v)));
  }

  function set(id: string, v: number, typing = false) {
    const f = fields.get(id);
    if (!f || !Number.isFinite(v)) return;
    // A choice takes only one of its own answers: a link cannot put the page in a state its boxes could not.
    if (f.kind === 'choice' && !f.options!.some((o) => o.value === v)) return;
    values[id] = f.kind === 'choice' ? v : clamp(f, +v.toFixed(Math.max(places(f.step), 2)));
    paint(f, typing);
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
    const v = f.kind === 'rupees' ? parseAmount(input.value) : Number(input.value.replace(/[^0-9.]/g, ''));
    const said = el.querySelector<HTMLElement>('.said')!;
    if (v === undefined || !Number.isFinite(v) || input.value.trim() === '' || v < f.min || v > f.max) {
      said.textContent = `Type a figure from ${fmt(f, f.min)} to ${fmt(f, f.max)}.`;
      said.classList.add('bad');
      input.setAttribute('aria-invalid', 'true');
      return;
    }
    set(f.id, v, true);
    show();
  });
  root.addEventListener('focusout', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (el && !(e.target as HTMLElement).hasAttribute('aria-invalid')) paint(fields.get(el.dataset.field!)!);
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
      const was = btn.dataset.was ?? (btn.dataset.was = btn.textContent ?? '');
      copy(link()).then((ok) => { btn.textContent = ok ? 'Link copied' : 'Could not copy. The link is in the address bar.'; setTimeout(() => (btn.textContent = was), 2500); });
    }
    // The thin bar is a way back up to the answer card.
    if (t.closest('[data-bar]')) card.scrollIntoView({ behavior: calm(), block: 'start' });
  });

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
