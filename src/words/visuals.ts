/** The drawings that stand beside a formula: five shapes, each made of what it says. Every word and figure is text in the
 * page (never text inside an SVG, which would shrink on a phone and which a reader could not enlarge), and every length is
 * worked from the figures passed in. Drawn when the page is built; only the "you are here" mark moves afterwards. */
import { place } from '../kit/place';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pc = (x: number) => `${Math.max(0, Math.min(100, x)).toFixed(1)}%`;

export interface Visual { title: string; html: string; note: string }

/** Lengths side by side: one row for each figure, the longest filling the width. `cap` draws a limit across every row. */
export function bars(title: string, rows: { name: string; value: number; shown: string; lit?: boolean }[], note: string, cap?: { value: number; shown: string }): Visual {
  const top = Math.max(...rows.map((r) => r.value), cap?.value ?? 0);
  return { title, note, html: `<dl class="v-bars"${cap ? ` style="--cap:${pc((cap.value / top) * 100)}"` : ''}>` + rows.map((r) => `<div${r.lit ? ' class="lit"' : ''}><dt>${esc(r.name)}</dt><dd><i style="--w:${pc((r.value / top) * 100)}"></i><b>${esc(r.shown)}</b></dd></div>`).join('') + '</dl>' + (cap ? `<p class="v-cap"><i></i>${esc(cap.shown)}</p>` : '') };
}

/** What one amount is made of, row by row: each row is a whole bar parted by share. The first part is the lit one. */
export function stacks(title: string, rows: { name: string; parts: { value: number; shown: string }[] }[], key: string[], note: string): Visual {
  return { title, note, html: `<ul class="v-key">${key.map((k, i) => `<li><i class="p${i}"></i>${esc(k)}</li>`).join('')}</ul><dl class="v-stacks">` + rows.map((r) => {
    const all = r.parts.reduce((s, p) => s + p.value, 0) || 1;
    return `<div><dt>${esc(r.name)}</dt><dd><span class="v-row" aria-hidden="true">${r.parts.map((p, i) => `<i class="p${i}" style="--w:${pc((p.value / all) * 100)}"></i>`).join('')}</span><span class="v-says">${r.parts.map((p, i) => `<b><span class="sr">${esc(key[i]!)} </span>${esc(p.shown)}</b>`).join('')}</span></dd></div>`;
  }).join('') + '</dl>' };
}

/** A scale with steps in it: what applies from one limit to the next. Steps are drawn equal, since the limits run from
 * thousands to crores. Each is filled from the floor as far as its own percent says. `you` marks where the reader's own figure falls: a box's id, or "split:0" for a part of the answer. */
export function bands(title: string, steps: { says: string; to: number; name: string; lit?: boolean }[], note: string, you?: { from: string; at: number; label: string }): Visual {
  const stops = [0, ...steps.map((s) => s.to)];
  return { title, note, html: `<div class="v-bands" style="--n:${steps.length}"${you ? ` data-you="${esc(you.from)}" data-stops="${esc(JSON.stringify(stops))}"` : ''}>${you ? `<p class="v-you" style="--at:${pc(place(you.at, stops))}"><span>${esc(you.label)}</span></p>` : ''}<ol>` + steps.map((s) => `<li${s.lit ? ' class="lit"' : ''} style="--share:${esc(s.says)}"><b>${esc(s.says)}</b><span>${esc(s.name)}</span></li>`).join('') + '</ol></div>' };
}
/** Points in time on one line, each at its true place, with what happens there. */
export function timeline(title: string, total: number, marks: { at: number; when: string; says: string; lit?: boolean }[], note: string): Visual {
  return { title, note, html: `<div class="v-time"><div class="v-line" aria-hidden="true">${marks.map((m) => `<i${m.lit ? ' class="lit"' : ''} style="--at:${pc((m.at / total) * 100)}"></i>`).join('')}</div><ol>${marks.map((m) => `<li${m.lit ? ' class="lit"' : ''}><b>${esc(m.when)}</b><span>${esc(m.says)}</span></li>`).join('')}</ol></div>` };
}

/** One or two lines over a range, for a rule that bends: the curve is drawn, the figures at its ends and its turn are text. */
export function curve(title: string, lines: { label: string; points: [number, number][]; lit?: boolean }[], x: string[], y: string, note: string): Visual {
  const all = lines.flatMap((l) => l.points), lo = Math.min(...all.map((p) => p[0])), hi = Math.max(...all.map((p) => p[0])), top = Math.max(...all.map((p) => p[1])) || 1;
  const d = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? 'L' : 'M'}${(((a - lo) / (hi - lo)) * 600).toFixed(1)} ${(180 - (b / top) * 176).toFixed(1)}`).join('');
  return { title, note, html: `<ul class="v-key">${lines.map((l, i) => `<li><i class="${l.lit ? 'p0' : 'p1'}"></i>${esc(l.label)}</li>`).join('')}</ul><div class="v-curve"><span class="v-top">${esc(y)}</span><svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">${lines.map((l) => (l.lit ? `<path class="area" d="${d(l.points)}L600 180L0 180Z"/>` : '') + `<path class="${l.lit ? 'lit' : 'dim'}" d="${d(l.points)}" pathLength="1"/>`).join('')}</svg><p class="v-x">${x.map((t) => `<span>${esc(t)}</span>`).join('')}</p></div>` };
}
