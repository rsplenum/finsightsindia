/** The words under "Summary", as short parts a phone can show without a brick of text. In the source a blank line parts two paragraphs, and lines
 * that begin "- " are bullets; a bullet may open with its name and a colon ("Income: …"). Read when a page is built, never sent as script. */
export type Part = { p: string } | { list: string[] };
/** The most words one paragraph or bullet may take: past it a phone shows a wall. The whole Summary has no limit of its own. */
export const MOST_IN_ONE = 75;

export const partsOf = (summary: string): Part[] => summary.split(/\n\n+/).map((b) => {
  const lines = b.split('\n').map((l) => l.trim());
  return lines.every((l) => l.startsWith('- ')) ? { list: lines.map((l) => l.slice(2)) } : { p: lines.join(' ') };
});
/** Every paragraph and bullet on its own. */
export const piecesOf = (summary: string): string[] => partsOf(summary).flatMap((x) => ('p' in x ? [x.p] : x.list));
/** The whole of it in one line, as a search engine lifts it. */
export const flatOf = (summary: string) => piecesOf(summary).join(' ');

/** `inner` draws the words of one piece: it escapes them and sets their figures. */
export const summaryHtml = (summary: string, inner: (words: string) => string) => partsOf(summary).map((x) => ('p' in x ? `<p>${inner(x.p)}</p>`
  : `<ul>${x.list.map((l) => { const [, name, rest] = l.match(/^([A-Z][^:.]{2,40}):( .*)$/) ?? []; return `<li>${name ? `<b>${inner(name)}:</b>${inner(rest!)}` : inner(l)}</li>`; }).join('')}</ul>`)).join('');
