// Reads every calculator's page as it is built, with no script run, and fails if a search engine's crawler would find less than it
// should. On all of them: the short answer in paragraphs of 75 words or fewer that point at nothing else on the page, with the figure the answer card shows only where the page is for one salary; one table that compares
// real cases, with its name, its headings and four rows or more; the formula with the opening case in it; four questions or more, each
// a heading with its answer straight after it, word for word what the page's FAQPage data says; the strip "On this page", whose every
// link lands on a part that is there; three calculators to go on to, each on an address that carries figures; a title of 65 letters or
// fewer and a description, both the page's own and no other's; a canonical address with nothing after the path; and 450 words or more
// to read under the calculator. The guides (dist/guides/) are read by a rule of their own, at the foot of this file. Usage: npm run build && npm run audit. AUDIT_DIST=dist-ads reads another build.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Phrases taken off the site for good (the owner, 27-12-2026), looked for in all a page prints and tells, and who may be named: the maker, on About in full and on each guide as its reviewer.
const BANNED = ['what it rests on', 'owns the question', 'in the boxes', 'can carry', 'carries a', 'another tenth', 'joins the certificate', 'put aside now', 'line by line, on the figures', 'every year in figures', 'how this is worked', 'in short', 'the least of the three', 'first principles'];
const MAKER = 'Rahul Sharma', ABOUT = 'about';

const DIST = process.env.AUDIT_DIST || 'dist', SITE = 'https://arthametic.com';
const MOST_IN_ONE = 75, LONG = 160, notes = [];
const faults = [], titles = new Map(), descriptions = new Map(), answers = new Map();
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#160': ' ', '#38': '&', '#34': '"' };
const read = (s) => s.replace(/&(#?\w+);/g, (all, e) => ENTITY[e] ?? all);
const text = (html) => read(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<\/(?:p|li)>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
/** For counting words: a tag parts two words, as it does on the page. */
const words = (html) => read(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
/** A Summary is held by the paragraph, never by its total: no part of it may be a wall of words on a phone. A long whole is only noted. */
function short(capsule, path, say) {
  const parts = [...capsule.matchAll(/<(p|li)>([\s\S]*?)<\/\1>/g)].map((m) => words(m[2])), n = words(capsule);
  if (!parts.length) say('has no short answer');
  for (const k of parts) if (k > MOST_IN_ONE) say(`has a paragraph of ${k} words in its short answer, over ${MOST_IN_ONE}`);
  if (n > LONG) notes.push(`${path} its Summary is ${n} words in ${parts.length} parts`);
}
/** The inside of the first element that `open` matches, its own kind counted in and out. */
function inside(html, open) {
  const m = open.exec(html);
  if (!m) return null;
  const tag = m[0].match(/^<(\w+)/)[1], re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
  re.lastIndex = m.index;
  for (let depth = 0, t; (t = re.exec(html)); ) if ((depth += t[1] ? -1 : 1) === 0) return html.slice(m.index + m[0].length, t.index);
  return null;
}
const one = (html, re) => re.exec(html)?.[1];
const own = (map, key, path, what, say) => { if (map.has(key)) say(`has the same ${what} as ${map.get(key)}`); else map.set(key, path); };

let count = 0, main = 0, least = [Infinity, ''];
for (const dir of readdirSync(DIST, { withFileTypes: true })) {
  const file = join(DIST, dir.name, 'index.html');
  if (!dir.isDirectory() || !existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  if (!html.includes('data-calc=')) continue;
  const path = `/${dir.name}/`, say = (m) => faults.push(`${path} ${m}`);
  count++;
  const worked = one(html, /data-calc="([^"]+)"/) !== dir.name;
  if (!worked) main++;

  const title = read(one(html, /<title>([^<]*)<\/title>/) ?? ''), description = read(one(html, /<meta name="description" content="([^"]*)"/) ?? '');
  if (!title || title.length > 65) say(`has a title of ${title.length} letters: "${title}"`);
  if (description.length < 90 || description.length > 160) say(`has a description of ${description.length} letters`);
  own(titles, title, path, 'title', say); own(descriptions, description, path, 'description', say);
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canonical.length !== 1 || canonical[0] !== SITE + path) say(`has the canonical address ${canonical.join(', ')}`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) say('has not one main heading');

  const capsule = inside(html, /<div\b[^>]*data-summary[^>]*>/), said = capsule && text(capsule);
  short(capsule ?? '', path, say);
  alone(said ?? '', say);
  if (said) own(answers, said, path, 'short answer', say);
  const headline = text(inside(inside(html, /<div\b[^>]*data-out="answer"[^>]*>/) ?? '', /<\w+\b[^>]*class="headline-value"[^>]*>/) ?? '');
  // A worked page's question is its salary, so its answer belongs in the words; a calculator's answers for anyone, and holds no example's figure.
  // The words may round a figure the card prints in full, or the other way: what must be there is the figure itself in one of the two.
  const digits = (s) => (s.match(/\d[\d,.]*\d|\d/g) ?? []).map((x) => x.replace(/,/g, ''));
  if (!headline) say('has no answer in its answer card');
  else if (worked && !(digits(headline).every((d) => digits(said ?? '').includes(d)) || (headline === '₹0' && /\b(?:no|zero) (?:income )?tax\b/i.test(said ?? '')))) say(`does not say its answer, ${headline}, in the short answer`);

  const compare = inside(html, /<section\b[^>]*id="comparison-table"[^>]*>/), table = compare && inside(compare, /<table\b[^>]*>/);
  if (!table) say('has no table of cases');
  else {
    const body = inside(table, /<tbody\b[^>]*>/) ?? '', head = inside(table, /<thead\b[^>]*>/) ?? '', rows = (body.match(/<tr\b/g) ?? []).length;
    if (!text(inside(table, /<caption\b[^>]*>/) ?? '')) say('has a table with no name');
    if ((head.match(/<th\b/g) ?? []).length < 2) say('has a table without headings');
    if (rows < 4) say(`compares ${rows} cases, fewer than four`);
    if ((body.match(/<th scope="row"/g) ?? []).length !== rows) say('has a row whose first cell is not its heading');
    if ((text(body).match(/\d/g) ?? []).length < rows) say('has a table of cases without figures');
  }

  const formula = inside(html, /<section\b[^>]*id="formula"[^>]*>/);
  if (!formula || !text(inside(formula, /<div\b[^>]*class="formula"[^>]*>/) ?? '')) say('has no formula');
  else if (!/\d/.test(text(inside(formula, /<p\b[^>]*class="proof"[^>]*>/) ?? ''))) say('does not put the opening case into its formula');
  if (formula && !/<svg\b|class="v-/.test(formula)) say('draws no rule');

  const asked = [...(inside(html, /<section\b[^>]*id="faq"[^>]*>/) ?? '').matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
  const told = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).filter((d) => d['@type'] === 'FAQPage').flatMap((d) => d.mainEntity).map((q) => [q.name, q.acceptedAnswer.text]);
  if (asked.length < 4) say(`answers ${asked.length} questions, fewer than four`);
  if (JSON.stringify(asked) !== JSON.stringify(told)) say('tells search engines other questions, or other answers, than it shows');
  for (const [q, a] of asked) { const k = a.split(' ').length; if (k < 30 || k > MOST_IN_ONE) say(`answers "${q}" in ${k} words`); }

  const strip = inside(html, /<nav\b[^>]*data-here[^>]*>/) ?? '', jumps = [...strip.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  if (jumps.join() !== 'calculator,summary,comparison-table,formula,faq') say(`has these links under "On this page": ${jumps.join(', ')}`);
  for (const id of jumps) if ((html.match(new RegExp(`\\sid="${id}"`, 'g')) ?? []).length !== 1) say(`links to #${id}, which is not one part of the page`);

  const next = [...html.matchAll(/<a\b[^>]*data-next[^>]*>/g)].map((m) => `${one(m[0], /href="([^"]*)"/)} ${read(one(m[0], /data-chain-params="([^"]*)"/) ?? '')}`);
  if (next.length !== 3 || next.some((h) => !/^\/[a-z0-9-]+\/ [A-Za-z]+=/.test(h) || !existsSync(join(DIST, h.split(' ')[0], 'index.html')))) say(`goes on to: ${next.join(' ')}`);
  if (!/<button\b[^>]*data-copy[^>]*data-link="[A-Za-z]+=/.test(html)) say('has no "Copy link with my numbers"');

  // The words to read: all that stands under the calculator but the links away from it.
  const under = html.slice(html.indexOf('id="after"')).split('class="block related"')[0], total = words(under.slice(under.indexOf('>') + 1));
  if (total < 450) say(`has ${total} words under the calculator, fewer than 450`);
  if (total < least[0]) least = [total, path];
}
/** An answer box is read off the page by a search engine, so it may not point at another part of the page (tests/summaries.test.ts holds the rest). */
function alone(said, say) {
  const place = said.match(/\b(?:shown|given|listed|calculator|table|chart|formula|page|example|figures?|box(?:es)?) (?:above|below)\b|\bthis (?:page|calculator|tool|table|example)\b|\bsee the\b/i);
  if (place) say(`points at another part of the page in its short answer: "${place[0]}"`);
}
/** The guides: the answer first in short paragraphs, two tables of rules or more, four questions or more as told to
 * search engines, an Article by the site with its reviewer and its date as the page prints them, its sources on the page, its links on into calculators that are built. */
let guides = 0;
const GUIDES = join(DIST, 'guides');
const PERSON = [...readFileSync(join(DIST, ABOUT, 'index.html'), 'utf8').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).find((d) => d['@type'] === 'Person');
if (PERSON?.name !== MAKER || PERSON.url !== `${SITE}/${ABOUT}/`) faults.push(`/${ABOUT}/ does not describe ${MAKER} to search engines at its own address`);
for (const dir of existsSync(GUIDES) ? readdirSync(GUIDES, { withFileTypes: true }) : []) {
  if (!dir.isDirectory()) continue;
  const html = readFileSync(join(GUIDES, dir.name, 'index.html'), 'utf8'), path = `/guides/${dir.name}/`, say = (m) => faults.push(`${path} ${m}`), main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  guides++;
  const title = read(one(html, /<title>([^<]*)<\/title>/) ?? ''), description = read(one(html, /<meta name="description" content="([^"]*)"/) ?? '');
  if (!title || title.length > 65) say(`has a title of ${title.length} letters: "${title}"`);
  if (description.length < 90 || description.length > 160) say(`has a description of ${description.length} letters`);
  own(titles, title, path, 'title', say); own(descriptions, description, path, 'description', say);
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canonical.join() !== SITE + path) say(`has the canonical address ${canonical.join(', ')}`);
  const h1 = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => text(m[1]));
  if (h1.length !== 1) say('has not one main heading');
  const capsule = inside(main, /<div\b[^>]*class="capsule"[^>]*>/) ?? '';
  short(capsule, path, say);
  alone(text(capsule), say);
  if (main.indexOf('class="capsule"') > main.indexOf('class="tbl"')) say('has a table before its summary');
  own(answers, text(capsule), path, 'short answer', say);
  const tables = [...main.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/g)].map((m) => m[1]);
  if (tables.length < 2) say(`has ${tables.length} table(s), fewer than two`);
  for (const t of tables) {
    const name = text(inside(t, /<caption\b[^>]*>/) ?? ''), cols = (inside(t, /<thead\b[^>]*>/) ?? '').match(/<th scope="col"/g)?.length ?? 0, body = inside(t, /<tbody\b[^>]*>/) ?? '', rows = (body.match(/<tr\b/g) ?? []).length;
    if (!name || cols < 2 || rows < 3 || (body.match(/<th scope="row"/g) ?? []).length !== rows || (body.match(/<td\b/g) ?? []).length !== rows * (cols - 1)) say(`has a table without its name, its headings or a cell: "${name}"`);
  }
  const nodes = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()), node = (t) => nodes.filter((d) => d['@type'] === t);
  if (nodes.map((d) => d['@type']).sort().join() !== 'Article,BreadcrumbList,FAQPage') say(`tells search engines it is: ${nodes.map((d) => d['@type']).join(', ')}`);
  const asked = [...(inside(main, /<section\b[^>]*id="faq"[^>]*>/) ?? '').matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
  if (asked.length < 4) say(`answers ${asked.length} questions, fewer than four`);
  if (JSON.stringify(asked) !== JSON.stringify(node('FAQPage').flatMap((d) => d.mainEntity).map((q) => [q.name, q.acceptedAnswer.text]))) say('tells search engines other questions, or other answers, than it shows');
  const a = node('Article')[0] ?? {}, shown = [...(inside(main, /<section\b[^>]*id="sources"[^>]*>/) ?? '').matchAll(/<a href="([^"]*)"/g)].map((m) => read(m[1]));
  if (a.headline !== h1[0] || a.description !== description || a.mainEntityOfPage?.['@id'] !== SITE + path || !a.datePublished || !a.dateModified) say('is described to search engines in other words than its own');
  if (a.author?.['@type'] !== 'Organization' || a.publisher?.['@type'] !== 'Organization') say('is not said to be written and published by the site');
  if (!shown.length || JSON.stringify(shown) !== JSON.stringify((a.citation ?? []).map((c) => c.url))) say('cites other documents than it lists');
  if (!/<a href="\/how-we-check\/">Verified against primary sources<\/a> · Checked \d/.test(main)) say('does not say it was verified, with its date');
  const who = main.match(/Reviewed by <a href="\/about\/#rahul-sharma">([^<]+)<\/a><span class="dot"> · <\/span>Updated <time datetime="([^"]+)">\d/), by = a.mainEntityOfPage?.reviewedBy;
  // The reviewer is the very Person that About describes, by the same @id, name and address.
  if (who?.[1] !== MAKER || who[2] !== a.dateModified || by?.name !== MAKER || ['@type', '@id', 'name', 'url'].some((k) => by[k] !== PERSON?.[k])) say('does not name its reviewer and the day it was updated, alike on the page and to search engines');
  const jumps = [...(inside(main, /<nav\b[^>]*data-here[^>]*>/) ?? '').matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  if (jumps.length < 5 || jumps.some((id) => (html.match(new RegExp(`\\sid="${id}"`, 'g')) ?? []).length !== 1)) say(`has these links under "On this page": ${jumps.join(', ')}`);
  const cards = [...(inside(main, /<section\b[^>]*class="block related"[^>]*>/) ?? '').matchAll(/<a class="tool" href="\/([^"]+)\/"/g)].map((m) => m[1]);
  if (cards.length < 3 || cards.some((c) => !existsSync(join(DIST, c, 'index.html')))) say(`leads to these calculators: ${cards.join(', ')}`);
  // The other way: each of those calculators leads back to the guide.
  for (const c of cards) if (existsSync(join(DIST, c, 'index.html')) && !inside(readFileSync(join(DIST, c, 'index.html'), 'utf8'), /<section\b[^>]*id="summary"[^>]*>/)?.includes(`href="${path}"`)) say(`is not linked from /${c}/`);
}
if (guides !== 10) faults.push(`${guides} guides were read: the site has 10`);
// The site map, which is also what `npm run indexnow` sends: every calculator and every guide as built, each once at its clean address.
const mapped = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const u of mapped) if (!/^https:\/\/arthametic\.com\/(?:[a-z0-9-]+\/)*$/.test(u) || mapped.indexOf(u) !== mapped.lastIndexOf(u)) faults.push(`the site map lists ${u}, which is not a clean address listed once`);
for (const path of titles.values()) if (!mapped.includes(SITE + path)) faults.push(`the site map leaves out ${path}`);
const labels = {};
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const at = join(dir, f.name);
    if (f.isDirectory()) { walk(at); continue; }
    if (!/\.(html|txt|xml)$/.test(f.name)) continue;
    const raw = readFileSync(at, 'utf8'), page = at.slice(DIST.length), low = read(raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
    for (const p of BANNED) if (low.includes(p)) faults.push(`${page} says "${p}"`);
    if (raw.includes(MAKER) !== (page === `/${ABOUT}/index.html` || /^\/guides\/[^/]+\/index\.html$/.test(page))) faults.push(`${page} ${raw.includes(MAKER) ? 'names' : 'does not name'} ${MAKER}: About and each guide do, no other page`);
    if (raw.includes('data-calc=')) {
      // Two labels: a page that cites a law, a scheme or a regulator was verified against those documents; the rest is arithmetic.
      const label = raw.match(/<a href="\/how-we-check\/[^"]*">(Verified against primary sources|Formula verified)<\/a> · Checked \d/)?.[1], cites = !raw.includes('This is arithmetic on your own figures.');
      if (!label) faults.push(`${page} says neither "Verified against primary sources" nor "Formula verified" with its date`);
      else if ((label[0] === 'V') !== cites) faults.push(`${page} says "${label}" and ${cites ? 'cites' : 'does not cite'} a primary source`);
      if (label && page === `/${one(raw, /data-calc="([^"]+)"/)}/index.html`) labels[label] = (labels[label] ?? 0) + 1;
    }
  }
})(DIST);
// One address for each page, wherever a crawler may find one: in a link, in the data a script reads, in a list. Google followed our own links to hundreds of cases
// of the same calculators and listed some (Search Console, 31-12-2026). The figures a link carries stand beside its address (src/kit/chain.ts).
let files = 0;
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const at = join(dir, f.name), page = at.slice(DIST.length);
    if (f.isDirectory()) { walk(at); continue; }
    if (!/\.(html|txt|xml|json)$/.test(f.name)) continue;
    const raw = readFileSync(at, 'utf8'); files++;
    for (const m of raw.matchAll(/<a\b[^>]*?\shref=(["'])(.*?)\1/g)) {
      const to = new URL(read(m[2]), `https://arthametic.com${page}`);
      if (/^https?:$/.test(to.protocol) && /(^|\.)arthametic\.com$/.test(to.hostname) && to.href.includes('?')) faults.push(`${page} links to ${m[2]}: a link of ours is the clean address`);
      if (to.hostname === 'arthametic.com' && !/\/$|\.[a-z]+$/.test(to.pathname)) faults.push(`${page} links to ${m[2]}, which has no "/" at its end and is led on`);
    }
    const written = read(raw).match(/(?:arthametic\.com|["'(\s])\/(?:[a-z0-9-]+\/)*\?[A-Za-z{][^"'\s<)]*/);
    if (written) faults.push(`${page} holds an address with figures in it: ${written[0].trim()}`);
    if (raw.includes('search_term_string')) faults.push(`${page} holds "search_term_string"`);
    if (/(?<!home-)\bloan-balance-transfer-calculator/.test(raw)) faults.push(`${page} names /loan-balance-transfer-calculator/, an address that moved`);
  }
})(DIST);
if (main < 64) faults.push(`only ${main} calculators were read: the site has 64`);
console.log(`${Object.entries(labels).map(([l, n]) => `"${l}" on ${n}`).join(', ')} of the ${main} calculators.`);
console.log(`${guides} guides read as built, and ${files} files for the addresses in them.`);
console.log(`${count} calculator pages read as built, ${main} calculators and ${count - main} worked pages under them. Fewest words: ${least[0]} on ${least[1]}.`);
if (notes.length) console.log(`\nTo look at, not a fault: ${notes.length} long Summar${notes.length > 1 ? 'ies' : 'y'} (over ${LONG} words).\n${notes.join('\n')}`);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n${faults.join('\n')}`); process.exit(1); }
console.log('No faults.');
