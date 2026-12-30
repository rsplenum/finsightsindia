import type { Result } from './types';

/** What "Copy summary" puts on the clipboard: the calculator, the case, its answer and its figures, one to a line, and the page's own address. That address
 * is cut at its first "?" or "#", so the figures in the boxes are never in it: a summary can be sent on without handing over a link that opens on them. */
export function summaryText(name: string, r: Result, page: string): string {
  const line = (x: { label: string; value: string; unit?: string }) => `${x.label}: ${x.value}${x.unit ? ` ${x.unit}` : ''}`;
  return [name, ...(r.problem ? [r.problem] : [r.caseLine, '', line(r.headline), ...r.figures.map(line)]), '', page.split(/[?#]/)[0]!].join('\n');
}
