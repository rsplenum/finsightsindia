/** The sentence under the answer. On a phone it is cut to three lines, with a "More" button, only when the cut would hide
 * something worth a tap: more than one further line, or one further line that runs past the middle. Three lines or fewer, or a
 * few words over, show whole.
 *
 * It is run twice from this one place: by a line of script straight after the card, before the page is first painted, so the
 * boxes under it never move (`INSIGHT_BOOT`), and by the page's script whenever the figures or the screen change (src/kit/client.ts).
 * With `held` the first answer stands and only the button is seen to: the site's lettering may arrive after the first paint, and a
 * sentence near the edge would then be cut one way and at once the other, moving every box. It is sent to the page as its own text,
 * so it may lean on nothing outside itself. */
export function cutSentence(box: HTMLElement | null, open: boolean, held = false) {
  const btn = box?.querySelector<HTMLButtonElement>('[data-insight]'), p = box?.querySelector('p');
  if (!box || !btn || !p) return;
  box.classList.toggle('open', open);
  if (!held) {
    // The sentence is measured as it lies with nothing cut: its lines, and how far the last of them runs.
    box.classList.add('whole');
    const line = parseFloat(getComputedStyle(p).lineHeight), count = Math.round(p.getBoundingClientRect().height / line);
    let cut = count > 4;
    if (count === 4) {
      const all = document.createRange(); all.selectNodeContents(p);
      const rects = Array.from(all.getClientRects()), last = rects[rects.length - 1];
      cut = !!last && rects.filter((r) => Math.abs(r.top - last.top) < line / 2).reduce((w, r) => w + r.width, 0) >= p.clientWidth / 2;
    }
    box.classList.toggle('whole', !cut);
  }
  // The cut itself is the stylesheet's, and only on a phone: where it has cut nothing, there is nothing to open.
  btn.hidden = !open && p.scrollHeight <= p.clientHeight + 1;
  btn.setAttribute('aria-expanded', String(open));
  btn.textContent = open ? 'Less' : 'More';
}
export const INSIGHT_BOOT = `(${cutSentence.toString()})(document.querySelector('.insight'),false)`;
