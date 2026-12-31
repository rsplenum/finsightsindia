/** What the guides share: links into the calculators, and the HTML of a block. Every figure in a guide is asked of `engine/` or read from
 * `engine/data/`; a guide never types one in. */
import RULES from '../../engine/data/guide-rules.json';
import { bySlug, defaults } from '../kit/registry';
import { IN_LOCALE, moneyHead } from '../kit/locale';
import { writeParams } from '../kit/params';
import { rupeesSaid } from '../kit/render';
import { showDate } from '../kit/site';
import type { Source, Values } from '../kit/types';
import type { Block, GuideTable, Quoted } from './types';

export { RULES };
type DocName = keyof typeof RULES.documents;
export const source = (doc: DocName, read?: string): Source => { const d = RULES.documents[doc]; return { label: d.label, href: d.url, date: read ?? d.read }; };

const known = (slug: string) => { const s = bySlug(slug); if (!s) throw new Error(`A guide links to ${slug}, which is no calculator`); return s; };
/** A link to a calculator, in the sentence's own words. */
export const to = (slug: string, says: string) => `<a href="/${known(slug).slug}/">${says}</a>`;
/** The same, opened on the figures the sentence speaks of (src/kit/chain.ts). */
export function open(slug: string, set: Values, says: string): string {
  const s = known(slug);
  for (const k of Object.keys(set)) if (!s.fields.some((f) => f.id === k)) throw new Error(`${slug} has no box called ${k}`);
  return `<a href="/${slug}/" data-chain-params="${writeParams(s, { ...defaults(s), ...set }, true).replace(/&/g, '&amp;')}">${says}</a>`;
}
/** A link to another guide. */
export const guide = (slug: string, says: string) => `<a href="/guides/${slug}/">${says}</a>`;

export const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** A column of figures alone stands to the right, so its digits line up; a column of words reads from the left. */
const FIGURE = /^(Nil|No amount|−?₹?[\d,.]+( ?%| lakh| crore)?)$/;

export function tableHtml(t: GuideTable): string {
  const L = IN_LOCALE, RUPEES = moneyHead(L), over = rupeesSaid(t.head, t.rows, L) === 'over';
  if (t.rows.some((r) => r.length !== t.head.length)) throw new Error(`"${t.caption}" has a row of the wrong length`);
  const figures = t.head.map((_, j) => j > 0 && t.rows.every((r) => FIGURE.test(r[j]!)));
  const cls = (j: number) => (figures[j] ? ' class="num"' : '');
  const th = (h: string) => (RUPEES.test(h) ? esc(h.replace(RUPEES, '')) + (over ? '' : `&nbsp;(${L.currency.symbol})`) : esc(h));
  return `<div class="tbl" data-tbl><p class="tbl-note">${over ? `<span>${L.tableCaption}</span>` : ''}<span class="swipe" aria-hidden="true"><span class="touch">Swipe</span><span class="mouse">Scroll</span> across for all columns →</span></p>` +
    `<div class="tbl-box"><div class="scroller" tabindex="0" role="region" aria-label="${esc(t.caption)}${over ? `, ${L.tableSaid}` : ''}"><table class="grid${t.head.length > 4 ? ' many' : ''}"><caption>${esc(t.caption)}</caption><thead><tr>` +
    t.head.map((h, j) => `<th scope="col"${cls(j)}>${th(h)}</th>`).join('') + '</tr></thead><tbody>' +
    t.rows.map((r) => `<tr>${r.map((c, j) => (j ? `<td${cls(j)}>${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`)).join('')}</tr>`).join('') +
    `</tbody></table></div></div></div>${t.note ? `<p class="fine">${t.note}</p>` : ''}`;
}

const quoteHtml = (q: Quoted) => {
  const d = RULES.documents[q.doc as DocName];
  return `<blockquote><p>“${esc(q.words)}”</p><footer><a href="${esc(d.url)}" rel="noopener">${esc(d.label)}</a>, ${esc(q.where)}. Read ${showDate(q.read ?? d.read)}.</footer></blockquote>`;
};

/** An amount never parts at a line's end: "₹12.75" and "lakh" stay together. */
export const kept = (html: string) => html.replace(/(₹[\d,.]+) (lakh|crore)/g, '$1&nbsp;$2');

export const blockHtml = (b: Block) => kept(drawn(b));
function drawn(b: Block): string {
  if (typeof b === 'string') return `<p>${b}</p>`;
  if ('list' in b) return `<ul class="list">${b.list.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  if ('steps' in b) return `<ol class="list">${b.steps.map((x) => `<li>${x}</li>`).join('')}</ol>`;
  if ('table' in b) return tableHtml(b.table);
  return quoteHtml(b.quote);
}
