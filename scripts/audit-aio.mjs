// Reads every calculator's page as it is built, with no script run, and fails if a search engine's crawler would find less than it
// should. On all of them: the short answer in words, 40 to 80 of them, with the figure the answer card shows; one table that compares
// real cases, with its name, its headings and four rows or more; the formula with the opening case in it; four questions or more, each
// a heading with its answer straight after it, word for word what the page's FAQPage data says; the strip "On this page", whose every
// link lands on a part that is there; three calculators to go on to, each on an address that carries figures; a title of 65 letters or
// fewer and a description, both the page's own and no other's; a canonical address with nothing after the path; and 450 words or more
// to read under the calculator. The guides (dist/guides/) are read by a rule of their own, at the foot of this file. Usage: npm run build && npm run audit. AUDIT_DIST=dist-ads reads another build.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Phrases taken off the site for good (the owner, 27-12-2026), looked for in all a page prints and tells, and the one page that names its maker.
const BANNED = ['what it rests on', 'owns the question', 'in the boxes', 'can carry', 'carries a', 'another tenth', 'joins the certificate', 'put aside now', 'line by line, on the figures', 'every year in figures', 'how this is worked', 'in short', 'the least of the three', 'first principles'];
const MAKER = 'Rahul Sharma', ABOUT = 'about';

const DIST = process.env.AUDIT_DIST || 'dist', SITE = 'https://arthametic.com';
const faults = [], titles = new Map(), descriptions = new Map(), answers = new Map();
const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#160': ' ', '#38': '&', '#34': '"' };
const read = (s) => s.replace(/&(#?\w+);/g, (all, e) => ENTITY[e] ?? all);
const text = (html) => read(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
/** For counting words: a tag parts two words, as it does on the page. */
const words = (html) => read(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')).split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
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

/** A lender's name used to say whose rates these are, and no more (Trade Marks Act 1999, section 30; the owner, 28-12-2026). The notice, word for word, is the first
 * thing after the summary; nothing on the page speaks as the lender or for it; no logo, no picture from anywhere, no colour but the loans' own; nothing asks a reader for
 * their details or sends them to apply. */
const NOTICE = /^Independent reference calculator by ArthaMetic — not affiliated with or endorsed by ([^.]+)\. Confirm final rates and fees directly on \1('s|') official website\.$/;
function neutral(html, all, say) {
  const notices = [...html.matchAll(/<p\b([^>]*)\bdata-notice\b([^>]*)>([\s\S]*?)<\/p>/g)], notice = notices[0] && text(notices[0][3]);
  if (notices.length !== 1 || !NOTICE.test(notice)) return say(`does not say in the set words that the site is not the lender's: "${notice}"`);
  if (/\bhidden\b|\bsr\b|style=/.test(notices[0][1] + notices[0][2])) say('hides its notice that the site is not the lender\'s');
  const summary = inside(html, /<section\b[^>]*id="summary"[^>]*>/), end = html.indexOf(summary) + summary.length + '</section>'.length;
  if (html.slice(end, notices[0].index).trim()) say('has something between its summary and the notice that the site is not the lender\'s');
  const meta = [...html.matchAll(/<(?:title>([^<]*)|meta\b[^>]*content="([^"]*)"|script type="application\/ld\+json">([\s\S]*?)<\/script>)/g)].map((m) => read(m[1] ?? m[2] ?? m[3])).join(' ');
  // The sources name documents as their lenders do; everything else is ours.
  const ours = (all.replace(notice, ' ').replace(text(inside(html, /<div\b[^>]*class="stamp"[^>]*>/) ?? ''), ' ') + ' ' + meta), loud = ours.match(/.{0,30}(official|authori[sz]ed|partner|apply (?:now|online)).{0,20}/i);
  if (loud) say(`speaks as the lender might: "${loud[0]}"`);
  const lede = text(inside(html, /<header\b[^>]*class="page-head[^>]*>/) ?? '');
  if (!/published|indicative/.test(lede)) say(`does not say under its heading whose rate it is: "${lede}"`);
  const main = inside(html, /<main\b[^>]*>/) ?? html, art = main.match(/<(img|picture|image|source|object|embed|iframe|video)\b[^>]*>/i) ?? html.match(/url\(["']?(https?:)?\/\/[^)]*\)/i);
  if (art) say(`has a picture that is not drawn by the site: ${art[0].slice(0, 90)}`);
  if (/<form\b|type="(email|tel|password|file)"/i.test(html)) say('has a form, or a box for a reader\'s details');
  if (!/data-calc=/.test(html) || !/class="dark out" data-tone="forest"/.test(html)) say('stands in colours that are not the loans\' own');
}

/** What a lender's page must hold besides: a summary of 45 to 65 words, the line that says whose site it is not, its lender compared with four or five others in
 * a second table with a way to each that has a page here, its lender's own page first among the sources, and data that calls it software and not the lender's. */
function lender(html, path, say, n, said) {
  if (n < 45 || n > 65) say(`gives its summary in ${n} words, not 45 to 65`);
  if (!/\d%/.test(said ?? '')) say('gives no rate in its summary');
  const parent = `/${path.split('/')[1]}/`, all = text(html);
  neutral(html, all, say);
  const peers = inside(html, /<div\b[^>]*class="peers-part"[^>]*>/), body = peers && inside(peers, /<tbody\b[^>]*>/), rows = (body?.match(/<tr\b/g) ?? []).length;
  if (rows < 5 || rows > 6) say(`compares its lender with ${rows - 1} others`);
  if ((body?.match(/data-peer="[\d.]+\|\d+"/g) ?? []).length !== rows) say('has a lender with no EMI');
  const to = [...(body ?? '').matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  if (to.length !== rows - 1 || to.some((h) => (h.startsWith('/') ? h === path || !h.startsWith(parent) || !existsSync(join(DIST, h, 'index.html')) : !h.startsWith('https://')))) say(`leads to these lenders: ${to.join(', ')}`);
  const types = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).map((d) => d['@type']);
  for (const t of ['SoftwareApplication', 'BreadcrumbList', 'FAQPage']) if (types.filter((x) => x === t).length !== 1) say(`has not one ${t} in its data`);
  if (!readFileSync(join(DIST, parent, 'index.html'), 'utf8').includes(`href="${path}"`)) say(`is not linked from ${parent}`);
}

let count = 0, main = 0, byLender = 0, least = [Infinity, ''];
// A lender's page stands one level down, under the calculator whose sum it is (/gold-loan-calculator/sbi/).
const folders = (at) => readdirSync(join(DIST, at), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => (at ? `${at}/${d.name}` : d.name));
const top = folders('');
for (const name of [...top, ...top.filter((d) => d.endsWith('-calculator')).flatMap(folders)]) {
  const dir = { name }, file = join(DIST, name, 'index.html');
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  if (!html.includes('data-calc=')) continue;
  const path = `/${dir.name}/`, say = (m) => faults.push(`${path} ${m}`);
  count++;
  if (one(html, /data-calc="([^"]+)"/) === dir.name) main++;

  const title = read(one(html, /<title>([^<]*)<\/title>/) ?? ''), description = read(one(html, /<meta name="description" content="([^"]*)"/) ?? '');
  if (!title || title.length > 65) say(`has a title of ${title.length} letters: "${title}"`);
  if (description.length < 90 || description.length > 160) say(`has a description of ${description.length} letters`);
  own(titles, title, path, 'title', say); own(descriptions, description, path, 'description', say);
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
  if (canonical.length !== 1 || canonical[0] !== SITE + path) say(`has the canonical address ${canonical.join(', ')}`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) say('has not one main heading');

  const capsule = inside(html, /<p\b[^>]*data-out="capsule"[^>]*>/), said = capsule && text(capsule), n = capsule ? words(capsule) : 0;
  if (n < 40 || n > 80) say(`gives its short answer in ${n} words`);
  if (said) own(answers, said, path, 'short answer', say);
  const headline = text(inside(inside(html, /<div\b[^>]*data-out="answer"[^>]*>/) ?? '', /<\w+\b[^>]*class="headline-value"[^>]*>/) ?? '');
  // The words may round a figure the card prints in full, or the other way: what must be there is the figure itself in one of the two.
  const digits = (s) => (s.match(/\d[\d,.]*\d|\d/g) ?? []).map((x) => x.replace(/,/g, ''));
  if (!headline || !(digits(headline).every((d) => digits(said ?? '').includes(d)) || (headline === '₹0' && /\bno (income )?tax\b/.test(said ?? '')))) say(`does not say its answer, ${headline}, in the short answer`);

  if (html.includes('data-lender=')) { byLender++; lender(html, path, say, n, said); }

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
  for (const [q, a] of asked) { const k = a.split(' ').length; if (k < 30 || k > 60) say(`answers "${q}" in ${k} words`); }

  const strip = inside(html, /<nav\b[^>]*data-here[^>]*>/) ?? '', jumps = [...strip.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  if (jumps.join() !== 'calculator,summary,comparison-table,formula,faq') say(`has these links under "On this page": ${jumps.join(', ')}`);
  for (const id of jumps) if ((html.match(new RegExp(`\\sid="${id}"`, 'g')) ?? []).length !== 1) say(`links to #${id}, which is not one part of the page`);

  const next = [...html.matchAll(/<a\b[^>]*data-next[^>]*>/g)].map((m) => read(one(m[0], /href="([^"]*)"/) ?? ''));
  if (next.length !== 3 || next.some((h) => !/^\/[a-z0-9-]+\/\?[A-Za-z]+=/.test(h) || !existsSync(join(DIST, h.split('?')[0], 'index.html')))) say(`goes on to: ${next.join(' ')}`);
  if (!/<button\b[^>]*data-copy[^>]*data-link="\/[^"]*\?/.test(html)) say('has no "Copy link with my numbers"');

  // The words to read: all that stands under the calculator but the links away from it.
  const under = html.slice(html.indexOf('id="after"')).split('class="block related"')[0], total = words(under.slice(under.indexOf('>') + 1));
  if (total < 450) say(`has ${total} words under the calculator, fewer than 450`);
  if (total < least[0]) least = [total, path];
}
/** The guides: the answer first in 45 to 65 words, 1,000 to 1,300 words in all, two tables of rules or more, four or five questions as told to
 * search engines, an Article by the site and never by a person, its sources on the page, its links on into calculators that are built. */
let guides = 0;
const GUIDES = join(DIST, 'guides');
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
  const capsule = inside(main, /<p\b[^>]*class="capsule"[^>]*>/) ?? '', n = words(capsule);
  if (n < 45 || n > 65) say(`gives its summary in ${n} words`);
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
  if (asked.length < 4 || asked.length > 5) say(`answers ${asked.length} questions, not four or five`);
  if (JSON.stringify(asked) !== JSON.stringify(node('FAQPage').flatMap((d) => d.mainEntity).map((q) => [q.name, q.acceptedAnswer.text]))) say('tells search engines other questions, or other answers, than it shows');
  const a = node('Article')[0] ?? {}, shown = [...(inside(main, /<section\b[^>]*id="sources"[^>]*>/) ?? '').matchAll(/<a href="([^"]*)"/g)].map((m) => read(m[1]));
  if (a.headline !== h1[0] || a.description !== description || a.mainEntityOfPage?.['@id'] !== SITE + path || !a.datePublished || !a.dateModified) say('is described to search engines in other words than its own');
  if (a.author?.['@type'] !== 'Organization' || a.publisher?.['@type'] !== 'Organization') say('is not said to be written and published by the site');
  if (!shown.length || JSON.stringify(shown) !== JSON.stringify((a.citation ?? []).map((c) => c.url))) say('cites other documents than it lists');
  if (!/<a href="\/how-we-check\/">Verified against primary sources<\/a> · Checked \d/.test(main)) say('does not say it was verified, with its date');
  const jumps = [...(inside(main, /<nav\b[^>]*data-here[^>]*>/) ?? '').matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  if (jumps.length < 5 || jumps.some((id) => (html.match(new RegExp(`\\sid="${id}"`, 'g')) ?? []).length !== 1)) say(`has these links under "On this page": ${jumps.join(', ')}`);
  const cards = [...(inside(main, /<section\b[^>]*class="block related"[^>]*>/) ?? '').matchAll(/<a class="tool" href="\/([^"]+)\/"/g)].map((m) => m[1]);
  if (cards.length < 3 || cards.some((c) => !existsSync(join(DIST, c, 'index.html')))) say(`leads to these calculators: ${cards.join(', ')}`);
  // The other way: each of those calculators leads back to the guide.
  for (const c of cards) if (existsSync(join(DIST, c, 'index.html')) && !inside(readFileSync(join(DIST, c, 'index.html'), 'utf8'), /<section\b[^>]*id="summary"[^>]*>/)?.includes(`href="${path}"`)) say(`is not linked from /${c}/`);
  // All a reader reads: the summary, the parts and the questions, without the strip, the cards, the sources and any advertisement.
  const total = words(main.slice(main.indexOf('class="capsule"') + 16, main.indexOf('class="block related"')).replace(/<(nav|aside)\b[\s\S]*?<\/\1>/g, ' ').replace(/<p class="by[\s\S]*?<\/p>/g, ' '));
  if (total < 1000 || total > 1300) say(`has ${total} words, not 1,000 to 1,300`);
}
if (guides !== 6) faults.push(`${guides} guides were read: the site has 6`);
const labels = {};
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const at = join(dir, f.name);
    if (f.isDirectory()) { walk(at); continue; }
    if (!/\.(html|txt|xml)$/.test(f.name)) continue;
    const raw = readFileSync(at, 'utf8'), page = at.slice(DIST.length), low = read(raw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toLowerCase();
    for (const p of BANNED) if (low.includes(p)) faults.push(`${page} says "${p}"`);
    if (raw.includes(MAKER) !== (page === `/${ABOUT}/index.html`)) faults.push(`${page} ${raw.includes(MAKER) ? 'names' : 'does not name'} ${MAKER}: About alone does`);
    if (raw.includes('data-calc=')) {
      // Two labels: a page that cites a law, a scheme or a regulator was verified against those documents; the rest is arithmetic.
      const label = raw.match(/<a href="\/how-we-check\/[^"]*">(Verified against primary sources|Formula verified)<\/a> · Checked \d/)?.[1], cites = !raw.includes('This is arithmetic on your own figures.');
      if (!label) faults.push(`${page} says neither "Verified against primary sources" nor "Formula verified" with its date`);
      else if ((label[0] === 'V') !== cites) faults.push(`${page} says "${label}" and ${cites ? 'cites' : 'does not cite'} a primary source`);
      if (label && page === `/${one(raw, /data-calc="([^"]+)"/)}/index.html`) labels[label] = (labels[label] ?? 0) + 1;
    }
  }
})(DIST);
if (byLender !== 17) faults.push(`${byLender} lender pages were read: the site has 17`);
if (main < 62) faults.push(`only ${main} calculators were read: the site has 62`);
console.log(`${Object.entries(labels).map(([l, n]) => `"${l}" on ${n}`).join(', ')} of the ${main} calculators.`);
console.log(`${guides} guides read as built.`);
console.log(`${count} calculator pages read as built, ${main} calculators and ${count - main - byLender} worked pages and ${byLender} lender pages under them. Fewest words: ${least[0]} on ${least[1]}.`);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n${faults.join('\n')}`); process.exit(1); }
console.log('No faults.');
