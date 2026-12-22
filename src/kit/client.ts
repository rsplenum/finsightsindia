/** The browser side of every calculator page: read the boxes, run the page's own Spec, write the answer into its slots.
 * The page already holds a full answer in HTML, so this only has to keep it true as figures change. */
import type { Field, Spec, Values } from './types';
import { answerHtml, chartHtml, workingHtml, yearsHtml } from './render';
import { inWords } from './format';
import { parseAmount } from '../../engine/parse';

const specs = import.meta.glob<{ default: Spec; variants?: Spec[] }>('../calculators/*.ts');

const fmt = (f: Field, v: number) => (f.kind === 'rupees' ? v.toLocaleString('en-IN') : String(+v.toFixed(4)));
const clamp = (f: Field, v: number) => Math.min(f.max, Math.max(f.min, v));
const places = (step: number) => (String(step).split('.')[1] ?? '').length;

async function boot() {
  const root = document.querySelector<HTMLElement>('[data-calc]');
  if (!root) return;
  const load = specs[`../calculators/${root.dataset.calc}.ts`];
  if (!load) return;
  const mod = await load();
  const spec = [mod.default, ...(mod.variants ?? [])].find((s) => s.slug === root.dataset.slug) ?? mod.default;
  const fields = new Map(spec.fields.map((f) => [f.id, f]));
  const values: Values = Object.fromEntries(spec.fields.map((f) => [f.id, f.value]));
  const out = (name: string) => root.querySelector<HTMLElement>(`[data-out="${name}"]`);
  const bar = document.querySelector<HTMLElement>('[data-bar]');

  function show() {
    const r = spec.compute(values);
    out('answer')!.innerHTML = answerHtml(r);
    const w = out('working'); if (w) w.innerHTML = workingHtml(r);
    const c = out('chart'); if (c) c.innerHTML = chartHtml(r);
    const y = out('years'); if (y) y.innerHTML = yearsHtml(r);
    if (bar) bar.innerHTML = r.problem ? '' : `<span>${r.headline.label}</span><b>${r.headline.value}</b>`;
    const q = new URLSearchParams();
    for (const f of spec.fields) if (values[f.id] !== f.value) q.set(f.id, String(values[f.id]));
    const s = q.toString();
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
    values[id] = f.kind === 'choice' ? v : clamp(f, +v.toFixed(Math.max(places(f.step), 2)));
    paint(f, typing);
  }

  // Figures carried in the link (a shared case, or a row tapped on another page).
  const q = new URLSearchParams(location.search);
  for (const f of spec.fields) if (q.has(f.id)) set(f.id, +q.get(f.id)!);
  if ([...q.keys()].length) show();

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

  // A row of a ready-cases table sets the calculator to that case.
  document.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('tr[data-set]');
    if (row && (e.target as HTMLElement).closest('button')) {
      for (const [k, v] of Object.entries(JSON.parse(row.dataset.set!) as Values)) set(k, v);
      show();
      root.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    const copy = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copy]');
    if (copy) navigator.clipboard?.writeText(location.href).then(() => { copy.textContent = 'Link copied'; setTimeout(() => (copy.textContent = 'Copy link to these figures'), 2000); });
  });

  // While the answer card is off screen and the boxes are in use, a thin bar keeps the answer in sight.
  const card = out('answer')!.closest('section')!;
  const boxes = root.querySelector<HTMLElement>('[data-boxes]');
  if (bar && boxes && 'IntersectionObserver' in window) {
    let cardSeen = true, boxesSeen = false;
    const sync = () => bar.toggleAttribute('data-on', !cardSeen && boxesSeen);
    new IntersectionObserver(([en]) => { cardSeen = en!.isIntersecting; sync(); }).observe(card);
    new IntersectionObserver(([en]) => { boxesSeen = en!.isIntersecting; sync(); }).observe(boxes);
  }
}
boot();
