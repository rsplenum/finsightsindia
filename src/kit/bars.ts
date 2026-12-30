import { esc, held } from './render';
import type { Result } from './types';

/** The chart of a page with no years: one row for each figure, the longest filling the width; then, where the page has them, the reader's
 * figure on the way to the one that would change the answer, and a short ledger. */
export function barsHtml(r: Result): string {
  if (r.problem || !r.bars) return '';
  const { scale: s, ledger: l } = r.bars, top = Math.max(...r.bars.rows.map((x) => x.value), 1), end = s ? s.end ?? Math.max(s.at.value, s.to.value ?? 0, 1) : 1;
  const place = (x: number) => (Math.min(1, x / end) * 100).toFixed(1);
  const pair = (x: { name: string; shown: string; total?: boolean }) => `<div${x.total ? ' class="total"' : ''}><dt>${esc(held(x.name))}</dt><dd>${esc(x.shown)}</dd></div>`;
  return `<h2>${esc(r.bars.title)}</h2><dl class="rows-chart">` + r.bars.rows.map((x) => `<div${x.lit ? ' class="lit"' : ''}><dt>${esc(x.name)}</dt><dd>${x.value > 0 ? `<i style="width:${Math.max(0.6, (x.value / top) * 100).toFixed(1)}%">${x.of ? `<b style="width:${((x.of / x.value) * 100).toFixed(2)}%"></b>` : ''}</i>` : ''}</dd><dd class="fig">${esc(x.shown)}</dd></div>`).join('') + '</dl>' +
    (r.bars.key ? `<ul class="split-key">${r.bars.key.map((k, i) => `<li><i class="part-${i}"></i>${esc(k)}</li>`).join('')}</ul>` : '') +
    (s ? `<div class="scale"><h3>${esc(s.title)}</h3><p aria-hidden="true"><i style="width:${s.to.value === undefined ? 0 : place(s.at.value)}%"></i>${s.to.value === undefined ? '' : `<b style="left:${place(s.to.value)}%"></b>`}</p><dl class="slip">${pair(s.at)}${pair(s.to)}</dl></div>` : '') +
    (l ? `<div class="scale"><h3>${esc(l.title)}</h3><dl class="slip">${l.rows.map(pair).join('')}</dl></div>` : '');
}
