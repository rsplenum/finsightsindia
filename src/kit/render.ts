/** The answer's HTML, as plain strings. The build calls these to write the page; the browser calls the same functions when a
 * figure changes. One renderer, so the page before script and the page after it cannot differ. Every string comes from our
 * own code or from numbers: nothing the reader types is ever written back as HTML. */
import type { Field, QuickTable, Result, Values } from './types';
import { inWords } from './format';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function answerHtml(r: Result): string {
  if (r.problem) return `<p class="problem">${esc(r.problem)}</p>`;
  const total = r.split?.reduce((s, p) => s + Math.max(0, p.value), 0) ?? 0;
  const split = r.split && total > 0
    ? `<div class="split" role="img" aria-label="${esc(r.split.map((p) => `${p.label} ${p.shown}`).join(', '))}">` +
      r.split.map((p, i) => `<span class="split-${i}" style="flex:${Math.max(0, p.value) / total}"></span>`).join('') + `</div>` +
      `<ul class="split-key">` + r.split.map((p, i) => `<li><i class="split-${i}"></i>${esc(p.label)} <b>${esc(p.shown)}</b></li>`).join('') + `</ul>`
    : '';
  return (
    `<p class="case">${esc(r.caseLine)}</p>` +
    `<p class="headline"><span class="headline-label">${esc(r.headline.label)}</span>` +
    `<strong class="headline-value">${esc(r.headline.value)}</strong>${r.headline.unit ? `<span class="headline-unit">${esc(r.headline.unit)}</span>` : ''}</p>` +
    `<dl class="figures">` + r.figures.map((f) => `<div><dt>${esc(f.label)}</dt><dd${f.tone ? ` class="${f.tone}"` : ''}>${esc(f.value)}</dd></div>`).join('') + `</dl>` +
    split +
    (r.insight ? `<p class="insight">${esc(r.insight)}</p>` : '')
  );
}

export function workingHtml(r: Result): string {
  if (r.problem) return '';
  return r.working.map((b) =>
    `<div class="sum"><h3>${esc(b.title)}</h3><table>` +
    b.lines.map((l) => `<tr${l.op === '=' ? ' class="total"' : ''}><td class="op">${l.op ?? ''}</td><th scope="row">${esc(l.label)}${l.note ? `<small>${esc(l.note)}</small>` : ''}</th><td class="num">${esc(l.value)}</td></tr>`).join('') +
    `</table></div>`).join('');
}

/** Stacked bars, one per year, drawn as SVG with no library. The table under it carries the same figures as text. */
export function chartHtml(r: Result): string {
  const y = r.years;
  if (r.problem || !y || y.rows.length < 2) return '';
  const W = 640, H = 220, pad = 4, n = y.rows.length;
  const max = Math.max(...y.rows.map((row) => row.parts.reduce((s, p) => s + Math.max(0, p), 0)), 1);
  const bw = (W - pad * (n - 1)) / n;
  const bars = y.rows.map((row, i) => {
    let top = H;
    return row.parts.map((p, k) => {
      const h = (Math.max(0, p) / max) * H; top -= h;
      return h > 0 ? `<rect class="bar-${k}" x="${(i * (bw + pad)).toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}"/>` : '';
    }).join('');
  }).join('');
  const key = y.partLabels.map((l, k) => `<li><i class="split-${k}"></i>${esc(l)}</li>`).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(y.partLabels.join(' and '))}, year by year. The table below has the same figures.">${bars}</svg>` +
    `<figcaption><span>${esc(y.rows[0]!.label)}</span><ul class="split-key">${key}</ul><span>${esc(y.rows[n - 1]!.label)}</span></figcaption></figure>`;
}

export function yearsHtml(r: Result): string {
  const y = r.years;
  if (r.problem || !y) return '';
  return `<div class="scroller" tabindex="0" role="region" aria-label="Year by year"><table class="grid"><thead><tr>` +
    y.head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('') + `</tr></thead><tbody>` +
    y.rows.map((row) => `<tr><th scope="row">${esc(row.label)}</th>` + row.cells.map((c) => `<td class="num">${esc(c)}</td>`).join('') + `</tr>`).join('') +
    `</tbody>` + (y.foot ? `<tfoot><tr>` + y.foot.map((c, i) => (i ? `<td class="num">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('') + `</tr></tfoot>` : '') +
    `</table></div>`;
}

/** The thin bar's words: the answer in one line, and an arrow because a tap on it goes back up to the answer card. */
export function barHtml(r: Result): string {
  if (r.problem) return '';
  const h = r.headline;
  return `<span>${esc(h.brief ?? h.label)}</span><b>${esc(h.value)}${h.unit ? ` <small>${esc(h.unit)}</small>` : ''}</b><i aria-hidden="true">↑</i>`;
}

/** The ready cases, with their heading. The row that is the case in the boxes is marked, so the table and the answer are
 * seen to agree. */
export function quickHtml(q: QuickTable, v: Values): string {
  const on = (set: Values) => Object.entries(set).every(([k, x]) => v[k] === x);
  const first = (row: QuickTable['rows'][number]) => row.href ? `<a href="${esc(row.href)}">${esc(row.cells[0]!)}</a>` : row.set ? `<button type="button">${esc(row.cells[0]!)}</button>` : esc(row.cells[0]!);
  return `<h2>${esc(q.caption)}</h2><div class="scroller" tabindex="0" role="region" aria-label="${esc(q.caption)}"><table class="grid quick"><thead><tr>` +
    q.head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${esc(h)}</th>`).join('') + `</tr></thead><tbody>` +
    q.rows.map((row) => `<tr${row.href || !row.set ? '' : ` data-set="${esc(JSON.stringify(row.set))}"${on(row.set) ? ' aria-current="true"' : ''}`}><th scope="row">${first(row)}</th>` +
      row.cells.slice(1).map((c) => `<td class="num">${esc(c)}</td>`).join('') + `</tr>`).join('') +
    `</tbody></table></div>` + (q.note ? `<p class="fine">${esc(q.note)}</p>` : '');
}

const unitOf = (f: Field) => (f.kind === 'percent' ? '%' : f.kind === 'years' ? 'years' : f.kind === 'months' ? 'months' : f.kind === 'number' ? f.unit ?? '' : '');
const chipLabel = (f: Field, v: number) => {
  if (f.kind !== 'rupees') return `${v}${f.kind === 'percent' ? '%' : ''}`;
  if (v >= 1e7) return `₹${+(v / 1e7).toFixed(2)} crore`;
  if (v >= 1e5) return `₹${+(v / 1e5).toFixed(2)} lakh`;
  return '₹' + v.toLocaleString('en-IN');
};

export function fieldHtml(f: Field, value: number): string {
  const id = `f-${f.id}`;
  if (f.kind === 'choice') {
    return `<fieldset class="field" data-field="${f.id}" data-kind="choice"><legend>${esc(f.label)}</legend><div class="chips">` +
      f.options!.map((o) => `<label class="chip"><input type="radio" name="${id}" value="${o.value}"${o.value === value ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('') +
      `</div>${f.hint ? `<p class="hint">${esc(f.hint)}</p>` : ''}</fieldset>`;
  }
  const shown = f.kind === 'rupees' ? value.toLocaleString('en-IN') : String(value);
  return `<div class="field" data-field="${f.id}" data-kind="${f.kind}" data-min="${f.min}" data-max="${f.max}" data-step="${f.step}">` +
    `<label for="${id}">${esc(f.label)}</label>` +
    `<div class="box">${f.kind === 'rupees' ? '<span class="unit">₹</span>' : ''}` +
    `<input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${shown}" aria-describedby="${id}-said">` +
    `${unitOf(f) ? `<span class="unit">${unitOf(f)}</span>` : ''}` +
    `<button type="button" data-step="-1" aria-label="Less: ${esc(f.label)}">−</button><button type="button" data-step="1" aria-label="More: ${esc(f.label)}">+</button></div>` +
    `<p class="said" id="${id}-said">${f.kind === 'rupees' ? esc(inWords(value)) : ''}</p>` +
    (f.chips ? `<div class="chips">` + f.chips.map((c) => `<button type="button" class="chip" data-chip="${c}"${c === value ? ' aria-pressed="true"' : ''}>${esc(chipLabel(f, c))}</button>`).join('') + `</div>` : '') +
    (f.hint ? `<p class="hint">${esc(f.hint)}</p>` : '') + `</div>`;
}
