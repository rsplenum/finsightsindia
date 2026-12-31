/** The browser side of "Continue with these figures", fetched when a reader first touches a box, never with the page. The links and
 * their words follow every figure at once. Each card's answer is worked by that calculator's own sum, whose file comes in behind;
 * until it has, the card shows no figure rather than an old one. */
import { answerOf, hrefOf, stepsFor, trailFor, type Shown } from '../data/next-steps';
import { aim, lead } from './chain';
import { held } from './render';
import type { Result, Spec, Values } from './types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const figureHtml = (a: Shown) => `<small>${esc(a.label)}</small><b>${esc(held(a.value))}</b>${a.unit ? `${a.unit[0] === '/' ? '' : ' '}<i>${esc(a.unit)}</i>` : ''}${a.note ? `<em>${esc(held(a.note))}</em>` : ''}`;

type Load = (file: string) => Promise<Spec | undefined>;
const known = new Map<string, Spec>();
let last: [string, Values, Result] | undefined;

export function follow(slug: string, v: Values, r: Result, load: Load) {
  last = [slug, v, r];
  const steps = stepsFor(slug, v, r), trail = trailFor(slug, v, r);
  document.querySelectorAll<HTMLAnchorElement>('[data-trail]').forEach((a) => { const s = trail.find((x) => x.to === a.dataset.trail); if (s) aim(a, lead(hrefOf(s))); });
  document.querySelectorAll<HTMLAnchorElement>('[data-next]').forEach((card) => {
    const s = steps[+card.dataset.next!];
    if (!s) return;
    aim(card, lead(hrefOf(s)));
    card.querySelector('[data-ask]')!.textContent = s.ask;
    const spec = known.get(s.to), gives = card.querySelector<HTMLElement>('[data-gives]')!, a = spec && answerOf(s, spec);
    gives.innerHTML = a ? figureHtml(a) : spec ? '<small>These figures make no case there yet</small><b>Open and change one</b>' : '<small>Opens with these figures</small><b aria-hidden="true">…</b>';
    if (!spec) load(card.dataset.file!).then((x) => { if (x && !known.has(s.to)) { known.set(s.to, x); if (last) follow(...last, load); } });
  });
}
