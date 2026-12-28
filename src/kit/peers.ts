/** The table that sets a lender beside others, drawn when the page is built. Its rates, fees and tenures are what each lender publishes and never change with the
 * boxes; the column of EMIs does, and each of its cells carries the rate and the longest tenure it is worked at (`data-peer`, read by src/kit/client.ts). */
import type { Spec, Values } from './types';
import { esc, tableHtml } from './render';
import { IN_LOCALE } from './locale';
import { span } from './format';
import { peersOf, type Ready } from '../data/indian-lenders';
import type { LenderPage } from '../lenders/pages';

const places = (n: number) => `${n.toFixed(2)}%`;
export const rangeOf = (l: Pick<Ready, 'minRate' | 'maxRate'>) => (l.maxRate === undefined ? `From ${places(l.minRate)}` : `${places(l.minRate)} to ${places(l.maxRate)}`);
const tenure = (months: number) => (months % 12 ? span(months) : `${months / 12} year${months === 12 ? '' : 's'}`);
/** The rate a lender's EMI is worked at in the table: its lowest for a loan repaid by EMI. */
export const emiAt = (l: Ready) => l.emiRate ?? l.minRate;
/** What must be said of those rates, for the lenders in this page's table. */
export const emiNotes = (p: LenderPage) => peerRows(p).flatMap((l) => (l.emiNote ? [l.emiNote] : [])).join(' ');
export const peerRows = (p: LenderPage) => [p.lender, ...peersOf(p.lender)];
const HEAD = ['Lender', 'Published rate', 'Processing fee', 'Benchmark EMI (₹)', 'Longest tenure'];
const NAMES = { 'gold-loan': 'gold loan', 'home-loan': 'home loan', 'personal-loan': 'personal loan', 'education-loan': 'education loan' };

export function peersHtml(p: LenderPage, v: Values, built: (slug: string) => Spec | undefined): string {
  const all = peerRows(p), emi = (l: Ready) => p.peers!.cell(v, emiAt(l), l.maxTenure), caption = `${p.lender.shortName} ${NAMES[p.lender.product]} compared with ${all.length - 1} other lenders`;
  const name = (l: Ready, i: number) => { const to = `${p.under}/${l.slug}`; return i === 0 ? `<b>${esc(l.shortName)}</b>` : built(to) ? `<a href="/${to}/">${esc(l.shortName)}</a>` : `<a href="${esc(l.sourceUrl)}" rel="noopener">${esc(l.shortName)}</a>`; };
  const cells = (l: Ready) => [l.shortName, rangeOf(l), l.feeShort, emi(l), tenure(l.maxTenure)];
  return `<h2>${esc(caption)}</h2>` + tableHtml(IN_LOCALE, 'Lenders compared', 'grid peers', HEAD, all.map(cells), all.map((l, i) => { const [, range, fee, each, long] = cells(l); return `<tr${i ? '' : ' class="own"'}><th scope="row">${name(l, i)}</th><td class="num">${range}</td><td class="num">${esc(fee!)}</td><td class="num" data-peer="${emiAt(l)}|${l.maxTenure}">${each}</td><td class="num">${long}</td></tr>`; }).join(''), '', caption);
}
