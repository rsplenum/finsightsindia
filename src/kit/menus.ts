/** The menus in a desk's header, on every page. A mouse opens one by resting on its name and closes it by leaving; a click, Enter or a tap opens and shuts it;
 * the arrow keys walk its links and Escape gives the focus back to its name. Without script the stylesheet opens them (src/styles/frame.css). */
const menus = [...document.querySelectorAll<HTMLElement>('[data-menu]')];
let wait = 0, since = 0, on: HTMLElement | undefined;
function show(menu?: HTMLElement) {
  on = menu;
  for (const m of menus) { m.toggleAttribute('data-open', m === on); m.firstElementChild!.setAttribute('aria-expanded', String(m === on)); }
}
const soon = (ms: number, menu?: HTMLElement) => { clearTimeout(wait); wait = window.setTimeout(show, ms, menu); };
for (const m of menus) {
  const stops = [...m.querySelectorAll<HTMLElement>('button, a')], name = stops[0]!;
  // Straight away when a menu is already open; a moment's rest otherwise, so a pointer on its way to the page opens nothing.
  m.onpointerenter = (e) => { if (e.pointerType === 'mouse') { if (on !== m) since = e.timeStamp; soon(on ? 0 : 60, m); } };
  m.onpointerleave = (e) => { if (e.pointerType === 'mouse') soon(160); };
  // The click of a hand that has only just come to rest here keeps open what the resting opened.
  name.onclick = (e) => { clearTimeout(wait); show(on === m && e.timeStamp - since > 500 ? undefined : m); };
  m.onkeydown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (e.key === 'Escape' && on) { show(); name.focus(); }
    if (step) { e.preventDefault(); show(m); stops[Math.min(Math.max(stops.indexOf(document.activeElement as HTMLElement) + step, 0), stops.length - 1)]!.focus(); }
  };
  m.addEventListener('focusout', (e) => { if (on === m && e.relatedTarget && !m.contains(e.relatedTarget as Node)) show(); });
}
document.addEventListener('pointerdown', (e) => { if (on && !on.contains(e.target as Node)) show(); });
