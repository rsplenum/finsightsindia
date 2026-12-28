/** The strip "On this page" marks the part being read: the last one whose top has passed under the strip. A calculator's script and a
 * guide's page both call it. */
export function markStrip(calm: () => ScrollBehavior) {
  const here = document.querySelector<HTMLElement>('[data-here]'), jumps = [...(here?.querySelectorAll<HTMLAnchorElement>('a') ?? [])];
  if (!here || !('IntersectionObserver' in window)) return;
  const parts = jumps.map((a) => document.querySelector<HTMLElement>(a.hash));
  let at = -1;
  const mark = () => {
    // Until the strip has reached its place under the header the reader is still at the head of the page, whatever stands close under the strip.
    const at0 = here.getBoundingClientRect(), edge = at0.bottom + 80, stuck = at0.top <= parseFloat(getComputedStyle(here).top) + 1;
    const i = !stuck ? 0 : Math.max(0, parts.reduce((k, el, n) => (el && !el.hidden && el.getBoundingClientRect().top <= edge ? n : k), 0));
    if (i === at) return;
    at = i;
    jumps.forEach((a, n) => (n === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    const a = jumps[i]!, row = a.parentElement!;
    here.toggleAttribute('data-moved', i > 0);
    // Away from its place under the header the strip is not being read, so its names go back at once and are never caught half way.
    row.scrollTo({ left: i ? a.offsetLeft - row.offsetLeft - 24 : 0, behavior: stuck ? calm() : 'instant' });
  };
  let due = 0;
  addEventListener('scroll', () => { if (!due) due = requestAnimationFrame(() => { due = 0; mark(); }); }, { passive: true });
  mark();
}
