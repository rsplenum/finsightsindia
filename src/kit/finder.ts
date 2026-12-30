/** The search box: over any page, and at the head of a list it narrows. Its script comes in when a reader reaches for the search, or with a page that holds such a list; the list of
 * names is fetched from this site then too. */
import { find, type Entry } from './search';

let list: Promise<Entry[]> | undefined;
export const load = () => (list ??= fetch('/search.json').then((r) => r.json() as Promise<Entry[]>).catch(() => { list = undefined; return [] as Entry[]; }));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const some = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`, count = (n: number) => some(n, 'calculator');
/** A guide is found by the search over any page; the lists a filter narrows hold calculators alone. */
const isGuide = (e: Entry) => e.s.startsWith('guides/');
const found = (hits: Entry[]) => { const g = hits.filter(isGuide).length, c = hits.length - g; return [c && count(c), g && some(g, 'guide')].filter(Boolean).join(' and '); };

/** One search box and what it drives. `results` boxes list the pages that fit; `filter` boxes hide what does not fit in a
 * list the page already holds (every element with `data-slug`, inside sections marked `data-family`). */
export function finder(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>('[data-find]')!;
  const status = root.querySelector<HTMLElement>('[data-find-status]')!;
  const out = root.querySelector<HTMLElement>('[data-find-list]');
  const scope = root.dataset.finder === 'filter' ? document : null, most = Number(root.dataset.most) || 99;
  const idle = status.textContent ?? '';
  let turn = 0;
  root.removeAttribute('data-waiting');

  async function run() {
    const typed = input.value.trim(), mine = ++turn;
    const all = typed ? find(await load(), typed) : [], hits = scope ? all.filter((e) => !isGuide(e)) : all;
    if (mine !== turn) return; // a later keystroke has already asked again
    const none = typed && !hits.length ? `No calculator for “${typed}” yet.` : '';
    if (scope) {
      const fit = new Set(hits.map((e) => e.s));
      let shown = 0, all = 0;
      scope.querySelectorAll<HTMLElement>('[data-family] [data-item]').forEach((el) => {
        const on = !typed || [el, ...el.querySelectorAll<HTMLElement>('[data-slug]')].some((x) => fit.has(x.dataset.slug ?? ''));
        el.hidden = !on; all++; if (on) shown++;
      });
      scope.querySelectorAll<HTMLElement>('[data-family]').forEach((sec) => { sec.hidden = !sec.querySelector('[data-item]:not([hidden])'); });
      status.textContent = none || (typed ? `${shown} of ${count(all)}` : idle);
    } else if (out) {
      out.innerHTML = hits.slice(0, most).map((e) => `<li><a href="/${esc(e.s)}/"><b>${esc(e.t)}</b><span>${esc(e.g)}</span></a></li>`).join('');
      out.hidden = !hits.length;
      status.textContent = none || (typed ? found(hits) + (hits.length > most ? `, the first ${most} shown` : '') : idle);
    }
    root.toggleAttribute('data-none', !!none);
  }

  input.addEventListener('input', run);
  input.addEventListener('focus', load, { once: true });
  root.addEventListener('keydown', (e) => {
    const links = out ? [...out.querySelectorAll<HTMLAnchorElement>('a')] : [];
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' && links.length) { e.preventDefault(); links[Math.min(at + 1, links.length - 1)]!.focus(); }
    else if (e.key === 'ArrowUp' && at >= 0) { e.preventDefault(); (at === 0 ? input : links[at - 1]!).focus(); }
    else if (e.key === 'Enter' && e.target === input && links[0]) { e.preventDefault(); location.href = links[0].href; }
    else if (e.key === 'Escape' && input.value && !root.closest('dialog')) { e.preventDefault(); input.value = ''; run(); }
  });
  return { input, run };
}
