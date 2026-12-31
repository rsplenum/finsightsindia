#!/usr/bin/env node
/**
 * `npm run hygiene`: the copy check of docs/copy/indian-credit-language-reference.md, section 5 (the owner, 31-12-2026). It holds these to
 * scripts/copy-rules.mjs (rates and periods, loans named by their kind, circular English) and to the article before a figure ("an 8.5% rate"):
 *   - every piece of text in `src/`, whether a page shows it today or not;
 *   - docs/copy-deck.txt, each live sentence finished with its figures;
 *   - every built page in `dist/` (after `npm run build`; it says so when there is none).
 * It does not ask whether a bank is named: this site may compare banks' products (the owner, 31-12-2026).
 * tests/copy-hygiene.test.ts holds the rules themselves, and holds every loan callout to its rule, reason, figures and action.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyHits, namedLoanCode } from './copy-rules.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/** "a 8.5% rate", "an ₹5 lakh loan": the article follows the figure as it is said (eight, eleven, eighteen take "an"). In the source it is `an()` of src/kit/format.ts. */
export const articleHits = (s) => [...s.matchAll(/(?<![\w.’'])(a|an) (₹?(?:\d[\d,.]*))/gi)].filter(([, a, n]) => (/^₹?(?:8|1[18](?!\d))/.test(n)) !== (a.toLowerCase() === 'an')).map(([m, a]) => `"${m}": say ${a.toLowerCase() === 'an' ? 'a' : 'an'}`);
export const hygieneHits = (s) => [...new Set([...copyHits(s), ...articleHits(s)])];

const cut = (s) => (s.length > 130 ? `${s.slice(0, 130)}…` : s), tidy = (s) => s.replace(/\s+/g, ' ').trimEnd();
/** The text of a source file, piece by piece: comments out, then parted at each quote and each slot. "₹${n} a month" leaves " a month", which is a unit. */
export const pieces = (code) => code.replace(/<!--[^]*?-->|\/\*[^]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).split('\n').flatMap((line, i) => line.replace(/(^|\s)\/\/.*$/, '').replace(/\\(['"`])/g, '’')
  .split(/["`]|(?<![\p{L}\d])'|'(?![\p{L}\d])|\$\{[^{}]*\}|\$\{|[{}]/u).map((text) => ({ line: i + 1, text: tidy(text) })).filter((x) => /\p{L}/u.test(x.text)));
export const sourceHygiene = (file, code) => [...pieces(code).flatMap(({ line, text }) => hygieneHits(text).map((h) => `${file}:${line}: ${h}, in "${cut(text.trim())}"`)), ...namedLoanCode(code).map((h) => `${file}: ${h}`)];

const ENT = { amp: '&', nbsp: ' ', quot: '"', '#39': "'", '#34': '"', lt: '<', gt: '>', rsquo: '’' };
/** A page's words, cut where a block ends and joined through <b> and <span>, so "<b>₹5,000</b> a month" is read whole. Its title, its descriptions and its data for search engines are read too. */
export const pageLines = (html) => [...html.matchAll(/\s(?:aria-label|title|alt|placeholder|content)="([^"]*)"/gi)].map((m) => m[1])
  .concat([...html.matchAll(/<script type="application\/ld\+json"[^>]*>([^]*?)<\/script>/gi)].flatMap((m) => [...m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => x[1])))
  .concat(html.replace(/<(script|style|template)\b[^>]*>[^]*?<\/\1>|<!--[^]*?-->/gi, '\n').replace(/<\/?(?:b|i|em|strong|span|a|abbr|small|sup|sub|mark)\b[^>]*>/gi, '').replace(/<[^>]*>/g, '\n').split('\n'))
  .map((l) => tidy(l.replace(/&(\w+|#\d+);/g, (m, k) => ENT[k] ?? m)).trim()).filter(Boolean);
export const pageHygiene = (path, html) => [...new Set(pageLines(html))].flatMap((l) => hygieneHits(l).map((h) => `${path}: ${h}, in "${cut(l)}"`));

const walk = (dir, end) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && end.test(e.name)).map((e) => join(e.parentPath, e.name)).sort() : []);
/** Everything a reader sees. `built: false` leaves out dist, which may be older than the source (the tests). */
export function hygiene({ root = ROOT, dist = process.env.AUDIT_DIST ?? 'dist', built = true } = {}) {
  const read = (f) => readFileSync(f, 'utf8'), name = (f) => relative(root, f), out = join(root, dist);
  const source = walk(join(root, 'src'), /\.(?:ts|astro)$/), deck = read(join(root, 'docs/copy-deck.txt')).split('\n'), pages = built ? walk(out, /\.html$/) : [];
  const hits = [
    ...source.flatMap((f) => sourceHygiene(name(f), read(f))),
    ...deck.flatMap((l, i) => hygieneHits(l).map((h) => `docs/copy-deck.txt:${i + 1}: ${h}, in "${cut(l.trim())}"`)),
    ...pages.flatMap((f) => pageHygiene(name(f), read(f))),
  ];
  return { hits: [...new Set(hits)], pages: pages.length, read: `${source.length} source files, ${deck.length} deck lines, ${pages.length} built pages` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { hits, pages, read } = hygiene();
  console.log(hits.length ? `${hits.join('\n')}\nhygiene: ${hits.length} fault(s) in ${read}. Rewrite the words (docs/copy/indian-credit-language-reference.md); never loosen a rule for one.` : `hygiene: no fault in ${read}`);
  if (!pages) console.log('hygiene: no built site, so no built page was read; run `npm run build` first.');
  process.exit(hits.length ? 1 : 0);
}
