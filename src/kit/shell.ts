/** The script every page but the home page loads (that one has its own, src/home/home.ts): the search across all calculators, the header's row of families, the edges of a table
 * wider than its frame, and the list on "How we check". It holds no figures; a calculator's own script is `client.ts`. The search list is fetched from this site the
 * first time a reader reaches for the search, so a page that is only read pays nothing for it. */
import { find, type Entry } from './search';
import './menus';

let list: Promise<Entry[]> | undefined;
const load = () => (list ??= fetch('/search.json').then((r) => r.json() as Promise<Entry[]>).catch(() => { list = undefined; return [] as Entry[]; }));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const some = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`, count = (n: number) => some(n, 'calculator');
/** A guide is found by the search over any page; the lists a filter narrows hold calculators alone. */
const isGuide = (e: Entry) => e.s.startsWith('guides/');
const found = (hits: Entry[]) => { const g = hits.filter(isGuide).length, c = hits.length - g; return [c && count(c), g && some(g, 'guide')].filter(Boolean).join(' and '); };

/** One search box and what it drives. `results` boxes list the pages that fit; `filter` boxes hide what does not fit in a
 * list the page already holds (every element with `data-slug`, inside sections marked `data-family`). */
function finder(root: HTMLElement) {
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

// The list of all calculators opens narrowed to what follows "?q=" in its address: the search a search engine is told of
// (src/kit/schema.ts), and a link to a search that can be sent to someone.
const asked = new URLSearchParams(location.search).get('q');
document.querySelectorAll<HTMLElement>('[data-finder]').forEach((el) => {
  if (el.closest('dialog')) return;
  const box = finder(el);
  if (asked) { box.input.value = asked.slice(0, 80); box.run(); }
});

// The search box that opens over any page: from the header's button, Ctrl K or ⌘K, or "/" when no box is being typed in.
const dialog = document.querySelector<HTMLDialogElement>('dialog[data-search]');
const opener = document.querySelector<HTMLElement>('[data-search-open]');
if (dialog && opener && typeof dialog.showModal === 'function') {
  const box = finder(dialog.querySelector<HTMLElement>('[data-finder]')!);
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  opener.setAttribute('role', 'button');
  opener.setAttribute('aria-haspopup', 'dialog');
  const key = opener.querySelector('kbd'); if (key) key.textContent = mac ? '⌘K' : 'Ctrl K';
  const open = () => { if (dialog.open) return; load(); box.input.value = ''; box.run(); dialog.showModal(); box.input.focus(); };
  opener.addEventListener('click', (e) => { e.preventDefault(); open(); });
  opener.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); open(); } });
  opener.addEventListener('pointerenter', load, { once: true });
  document.addEventListener('keydown', (e) => {
    const typing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]');
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(); }
  });
  // Escape closes the box at once, whether or not something is typed in it (a search field would only clear itself first).
  dialog.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); dialog.close(); } });
  // A tap on the dimmed page behind the box closes it, as does its Close button.
  dialog.addEventListener('click', (e) => { if (e.target === dialog || (e.target as HTMLElement).closest('[data-search-close]')) dialog.close(); });
}

// The families stand in the bar on a desk and in a row of their own under it on a phone, where the row scrolls sideways. Each end fades only while more lies beyond it, so a name is
// never cut off without a sign that the row goes on; the family of the page in view is brought into sight.
document.querySelectorAll<HTMLElement>('[data-cats]').forEach((cats) => {
  const strip = cats.querySelector<HTMLElement>('.cats-row')!;
  const ends = () => {
    cats.toggleAttribute('data-left', strip.scrollLeft > 4);
    cats.toggleAttribute('data-right', strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 4);
  };
  const here = strip.querySelector<HTMLElement>('[aria-current]');
  const place = () => {
    if (!here || !strip.clientWidth) return;
    strip.scrollLeft = here.offsetLeft - (strip.clientWidth - here.offsetWidth) / 2;
    // Centred, the row can end exactly between two names, with nothing under the fade to say it goes on. It then moves
    // on a little, so the next name shows its first letters.
    const pad = parseFloat(getComputedStyle(here).paddingLeft), edge = strip.scrollLeft + strip.clientWidth;
    const next = [...strip.querySelectorAll<HTMLElement>('a')].find((a) => a.offsetLeft + a.offsetWidth - pad > edge - 12);
    if (strip.scrollLeft > 0 && next && next !== here) strip.scrollLeft += Math.max(0, next.offsetLeft + pad + 28 - edge);
  };
  place();
  // On a first visit the font can arrive after this has run, and every name then changes width: the row is placed once
  // more, unless the reader has already moved it.
  let touched = false;
  for (const e of ['pointerdown', 'wheel', 'keydown'] as const) strip.addEventListener(e, () => { touched = true; }, { passive: true, once: true });
  document.fonts?.ready.then(() => { if (!touched) { place(); ends(); } });
  strip.addEventListener('scroll', ends, { passive: true });
  addEventListener('resize', ends);
  ends();
});
// On a phone the bar and the row under it read as one header; the bar draws its lower edge only once the row has scrolled away.
const topBar = document.querySelector('[data-top]'), under = document.querySelector('[data-cats-phone]');
if (topBar && under && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => topBar.toggleAttribute('data-alone', !e!.isIntersecting), { rootMargin: '-52px 0px 0px 0px' }).observe(under);

// A table wider than its frame scrolls sideways inside it. The frame is told three things, by the same test as the row of
// families above: that the table is wide (the line over it then says to swipe across), that it has moved (its first column,
// which stays put, takes a shadow), and that more lies to the right (that edge fades). A calculator redraws its tables as
// figures change and says so (`pf:drawn`, src/kit/client.ts); a table also changes width when its font arrives.
function tableEdges() {
  document.querySelectorAll<HTMLElement>('[data-tbl]').forEach((t) => {
    const s = t.querySelector<HTMLElement>('.scroller');
    if (!s) return;
    // A table that runs over by no more than the empty edge of its last column hides nothing: it is not called wide.
    const edge = parseFloat(getComputedStyle(s.querySelector('thead th:last-child') ?? s).paddingRight) || 0;
    const more = s.scrollWidth - s.clientWidth - s.scrollLeft, wide = s.scrollWidth > s.clientWidth + edge + 1;
    t.toggleAttribute('data-wide', wide);
    t.toggleAttribute('data-left', wide && s.scrollLeft > 1);
    t.toggleAttribute('data-right', wide && more > 1);
    // The fade is no wider than what it stands for, so a table a few pixels too wide does not lose a column of figures to it.
    if (wide && more < 36) t.style.setProperty('--more', `${Math.max(0, Math.round(more))}px`);
    else if (t.hasAttribute('style')) t.removeAttribute('style');
  });
}
// A table of up to four columns is meant to fit its frame whole. Where it would not (a phone that draws its letters wider
// than ours, or figures longer than the ready ones), it is marked tight and draws in before it scrolls: the stylesheet
// holds how. It is measured as it would stand unmarked, so a table that fits again is let out again.
function tableFit() {
  const frames = [...document.querySelectorAll<HTMLElement>('[data-tbl]')].filter((t) => t.querySelector('.scroller') && !t.querySelector('table.many'));
  for (const t of frames) t.removeAttribute('data-tight');
  for (const t of frames.filter((t) => { const s = t.querySelector<HTMLElement>('.scroller')!; return s.scrollWidth > s.clientWidth; })) t.setAttribute('data-tight', '');
  tableEdges();
}
// A scroll does not bubble, so it is caught on its way down to the table's frame.
document.addEventListener('scroll', (e) => { if ((e.target as HTMLElement).classList?.contains('scroller')) tableEdges(); }, { capture: true, passive: true });
document.addEventListener('pf:drawn', tableFit);
addEventListener('resize', tableFit);
// Safari says its fonts are ready before it has fetched them, so the arrival of each is heard as well.
document.fonts?.ready.then(tableFit);
document.fonts?.addEventListener?.('loadingdone', tableFit);
tableFit();

// "How we check": a link to one calculator's rules opens them.
function openRules() {
  const el = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  if (el instanceof HTMLDetailsElement && !el.open) { el.open = true; el.scrollIntoView({ block: 'start', behavior: 'instant' }); }
}
addEventListener('hashchange', openRules);
openRules();

// Every part above now answers: the page check waits for this before it reads the page.
document.documentElement.setAttribute('data-shell', '');
