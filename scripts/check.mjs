// Opens every built page on a phone and on a desktop and fails if a reader would meet a fault:
// a page error, a request to another host, a line wider than the screen, a broken figure (NaN, undefined), or, on a
// calculator, an answer that is not on the first phone screen or that does not change when a figure does.
// On a calculator it also holds the page to one state: every part that shows a figure (the answer, the summary, the
// working, the chart, the year table, the ready cases, the thin bar) must follow the boxes and agree with what the build
// wrote; the thin bar must stay on one line; a ready case must change only its own figure; and the copied link must be the
// clean address of the case. Every page's canonical address must be on the real domain, whatever host serves the build.
// It holds the shared frame of every page too: the header's search and light-or-dark switch are on the screen and never in
// a row that scrolls; a first visit is light even on a device set to dark; the search finds a calculator by its short
// form; ready values never leave one alone on a row or cut a label; on a 390 by 844 phone the first box's name is on the
// first screen, so a reader sees there are figures to set; a slider, its box and the answer move together; the chart reads out the year tapped; a long
// table opens short.
// And it holds what a phone must never cut: a table of four columns or fewer fits a 360 and a 390 px screen whole; a wider
// table scrolls inside its frame with its first column in place, its right edge faded and a line that says to swipe, and
// loses all three when its end is reached; no cell's figures are out of sight without them. The headline's unit stays
// A table says its rupees once: in a line over it when every column of figures is in rupees, in the headings of its rupee
// columns when a rate, a time or a count stands beside them; and a ready case is named whole in its first column, the
// figure with its unit ("₹30,000", "8%", "10 years"), at every size. The headline's unit stays
// beside its figure; the figures under it stand on one line across a row, their names on one line at 390 px; the
// sentence under them is whole on two lines of it; a row of ready values fills its width; and a tap on each ready value in
// turn moves the slider's thumb left to right, while a figure typed past the track's end is kept, the thumb at that end.
// It holds what a search engine reads to what the page shows: every page's data parses and is of the kind its page is; every
// question in it stands on the page with its answer; the canonical, shared-link and country addresses are the page's own; the
// site map lists every page meant for search and no other. A page does not move as it loads (layout shift of 0.02 at most, and any is printed), in light and
// in dark at each size. Advertisements, when a build has them, stand in their three places at their fixed heights, never over
// the answer or among the boxes; when it has none, no page holds a trace of one. CHECK_DIST=dist-ads checks such a build.
// It follows a reader onward: a tap on a case in the comparison, a row or one figure of a crossed table, sets exactly the boxes it
// stands for; the copied link and the three cards under "Continue with these figures" follow the boxes, and the page a card
// opens says the figure the card promised, under a canonical address with no figures in it. And it measures the contrast of
// the words as drawn, in light and in dark, from the pixels behind them (4.5 to 1; 3 to 1 for large letters).
// Pages are opened several at a time (CHECK_WORKERS, 6 unless set); CHECK_BROWSER=webkit runs the same in WebKit, and
// CHECK_ONLY=<parts of addresses, with commas between> opens only the pages that fit; "/" alone is the home page.
// CHECK_PART=1/2 opens every other page, and 2/2 the rest, so that two machines share the work; between them they open every page once.
// CHECK_WIDER=4 draws every word 4% wider and CHECK_HINTING=full fits letters to whole pixels: the room-to-spare runs.
// CHECK_LIMIT=<seconds> is the most one page may take at one size (120 unless set): over it the page is named as stalled and the run fails. Every
// minute a line says how far the check is and what is open, so that a run ended from outside shows where it stood.
// It also reports the script each page loads. Usage: npm run build && npm run check
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
import { Stalled, endsWithin, watcher } from './watch.mjs';
const playwright = createRequire(import.meta.url)('playwright');
const ENGINE = process.env.CHECK_BROWSER || 'chromium', WORKERS = Number(process.env.CHECK_WORKERS) || 6, started = Date.now();

const DIST = process.env.CHECK_DIST || 'dist', PORT = Number(process.env.CHECK_PORT) || 4388, ORIGIN = `http://localhost:${PORT}`;
// Before compression, per page. It stood at 60 while this check read a page's script before all of it had arrived (the
// heaviest page was said to load 53 KB). Counted whole, the scheme pages loaded up to 83 KB while the rules of every scheme
// travelled in one file; split by scheme they load about 50 KB. The heaviest page is now home loan eligibility, then at 78 KB.
// On 27-12-2026 the list of every calculator's parts left the script all pages share, and the loan sums a page does not ask for left its own: 68 KB.
// On 30-12-2026 the owner asked for 60 KB on every page. The search box, the reading of an address and the bars of a page with no years are now fetched only where
// they are used, and the words that say where a rule was read stay in the page (astro.config.mjs).
const SCRIPT_BUDGET_KB = 60;
const pages = [];
(function walk(dir) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html') pages.push('/' + dir.slice(DIST.length + 1).replace(/\\/g, '/') + (dir === DIST ? '' : '/')); } })(DIST);
pages.sort();
// A page under /_preview/ is a sandbox: a prototype to look at on a preview address, built to be judged by eye. It is held
// to none of the rules below for a live page (the frame, the first screen, the script budget, the tables), and no live
// page may link to it: it is left out of the list here, so a link to one is a link to a page that is not built. It is
// held instead to what keeps a sandbox harmless (see `sandbox` at the foot): never indexed, in no site map, no fault on
// opening, nothing asked of another host, nothing past the screen's edge.
const SANDBOX = '/_preview/';
const sandboxes = pages.filter((p) => p.startsWith(SANDBOX));
pages.splice(0, pages.length, ...pages.filter((p) => !p.startsWith(SANDBOX)));
const everyPage = [...pages];
if (process.env.CHECK_ONLY) { const only = process.env.CHECK_ONLY.split(','), fits = (p) => only.some((o) => (o === '/' ? p === '/' : p.includes(o))); pages.splice(0, pages.length, ...pages.filter(fits)); sandboxes.splice(0, sandboxes.length, ...sandboxes.filter(fits)); }
if (process.env.CHECK_PART) {
  const [part, of] = process.env.CHECK_PART.split('/').map(Number);
  if (!(Number.isInteger(part) && Number.isInteger(of) && part >= 1 && part <= of)) throw new Error(`CHECK_PART is "${process.env.CHECK_PART}"; it reads like 1/2`);
  const mine = (_, i) => i % of === part - 1;
  pages.splice(0, pages.length, ...pages.filter(mine)); sandboxes.splice(0, sandboxes.length, ...sandboxes.filter(mine));
}

// Every link inside the site must lead to a page that was built: a broken link wastes a reader's tap and a crawler's visit.
const built = new Set([...everyPage, ...readdirSync(DIST).filter((f) => !statSync(join(DIST, f)).isDirectory()).map((f) => '/' + f)]);
const broken = new Set();
const SITE_URL = 'https://arthametic.com', SLOTS = ['answer', 'working', 'chart', 'years', 'quick', 'bars', 'facts', 'gap', 'inputs'];
const headers = readFileSync(join(DIST, '_headers'), 'utf8');
if (!/https:\/\/:\w+\.:\w+\.workers\.dev\/\*\n\s+X-Robots-Tag: noindex, nofollow/.test(headers)) broken.add('_headers does not keep workers.dev addresses out of search');
const liveBuild = process.env.PUBLIC_LIVE === '1' && (!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main');
if (!liveBuild && !/\n\/\*\n\s+X-Robots-Tag: noindex, nofollow/.test(headers)) broken.add('a build that is not the live site does not send X-Robots-Tag: noindex on every file');
for (const path of pages) {
  const html = readFileSync(join(DIST, path, 'index.html'), 'utf8');
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
  if (canonical !== SITE_URL + path) broken.add(`${path} has the canonical address ${canonical}, not ${SITE_URL + path}`);
  // A width in ch is measured in no letter while the site's own are on their way, and the page moves when they come (27-12-2026).
  if (/[:( ,][\d.]+ch\b/.test([...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join(''))) broken.add(`${path} has a width in ch in its styles; say it in em (--measure in src/styles/global.css)`);
  if (!liveBuild && !/<meta name="robots" content="noindex/.test(html)) broken.add(`${path} can be indexed from a build that is not the live site`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) if (!built.has(m[1]) && !m[1].startsWith('/_astro/') && !m[1].startsWith('/fonts/')) broken.add(`${path} links to ${m[1]}, which is not built`);
  readData(path, html);
}

// The site map lists every page meant for search, once, at its canonical address, and nothing else; robots.txt leads to it.
const mapped = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
if (new Set(mapped).size !== mapped.length) broken.add('the site map lists a page twice');
for (const path of everyPage) if (!mapped.includes(SITE_URL + path)) broken.add(`the site map leaves out ${path}`);
for (const url of mapped) if (!everyPage.includes(url.slice(SITE_URL.length)) || !url.startsWith(SITE_URL + '/')) broken.add(`the site map lists ${url}, which is not a page of this build`);
if (!readFileSync(join(DIST, 'robots.txt'), 'utf8').includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) broken.add('robots.txt does not lead to the site map');
const llms = readFileSync(join(DIST, 'llms.txt'), 'utf8');
for (const m of llms.matchAll(/\]\((https?:[^)]+)\)/g)) if (!mapped.includes(m[1])) broken.add(`llms.txt links to ${m[1]}, which is not in the site map`);
// Nothing built keeps the name the site was planned under.
(function scan(dir) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) scan(p); else if (/\.(html|js|css|svg|txt|xml|json)$|^_/.test(f) && /project[\s_.-]*finsight/i.test(readFileSync(p, 'utf8'))) broken.add(`${p} keeps the site's old name`); } })(DIST);
// ads.txt either authorises nobody (a comment) or names Google and one publisher.
const adsTxt = readFileSync(join(DIST, 'ads.txt'), 'utf8').trim().split('\n').filter((l) => !l.startsWith('#'));
if (adsTxt.length > 1 || (adsTxt[0] && !/^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0$/.test(adsTxt[0]))) broken.add(`ads.txt reads "${adsTxt.join(' | ')}"`);
for (const f of readdirSync(DIST).filter((f) => f === '404.html')) readData('/404/', readFileSync(join(DIST, f), 'utf8'), false);

/** What a page says to a search engine and to a shared link, read from the file: held to the page's own address and kind. */
function readData(path, html, listed = true) {
  const say = (m) => broken.add(`${path} ${m}`), meta = (p) => new RegExp(`<meta property="${p}" content="([^"]*)"`).exec(html)?.[1];
  const nodes = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { nodes.push(...[JSON.parse(m[1])].flat()); } catch (e) { say(`has data for search engines that does not parse: ${e.message}`); }
  if (nodes.some((n) => n['@context'] !== 'https://schema.org' || !n['@type'])) say('has data without its context or its type');
  if (meta('og:site_name') !== 'ArthaMetic' || meta('og:url') !== SITE_URL + path) say(`says it is "${meta('og:site_name')}" at ${meta('og:url')} to a shared link`);
  if (!listed) return;
  const one = (type) => { const got = nodes.filter((n) => n['@type'] === type); if (got.length !== 1) say(`has ${got.length} ${type} in its data, not one`); return got[0]; };
  const own = (n, type) => { if (n && n.url !== SITE_URL + path) say(`its ${type} is at ${n.url}`); };
  const calc = html.includes('data-calc='), hub = html.includes('class="family"');
  if (path === '/') {
    if (one('Organization')?.url !== SITE_URL) say('names the organisation at another address');
    if (one('WebSite')?.potentialAction) say('names a search in its data: Google followed the pattern of its address as if it were a page');
  } else if (calc) {
    const app = one('WebApplication'); own(app, 'WebApplication');
    if (app?.applicationCategory !== 'FinanceApplication' || app?.operatingSystem !== 'Any' || app?.isAccessibleForFree !== true || app?.offers?.price !== '0' || !app?.offers?.priceCurrency) say('is not described as a free finance application');
    one('FAQPage'); one('BreadcrumbList');
  } else if (html.includes('data-guide=')) {
    own(one('Article'), 'Article'); one('FAQPage'); one('BreadcrumbList');
    if (meta('og:type') !== 'article') say(`says it is a "${meta('og:type')}" to a shared link`);
  } else if (hub) { own(one('CollectionPage'), 'CollectionPage'); one('ItemList'); one('BreadcrumbList'); }
  else if (!nodes.length) say('has no data for search engines');
  for (const n of nodes.filter((n) => n['@type'] === 'BreadcrumbList' || n['@type'] === 'ItemList')) for (const [i, s] of n.itemListElement.entries()) {
    const to = s.item ?? s.url;
    if (s.position !== i + 1 || !everyPage.includes(to.slice(SITE_URL.length))) say(`its ${n['@type']} leads to ${to} at place ${s.position}`);
  }
  // The country tags: the page names itself, each address is built, and a pair names each other alike from both sides.
  const tags = (h) => [...h.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)].map((m) => `${m[1]} ${m[2]}`), mine = tags(html);
  const abroad = path.startsWith('/us/');
  if (!mine.includes(`${abroad ? 'en-US' : 'en-IN'} ${SITE_URL}${path}`) || (!abroad && !mine.includes(`x-default ${SITE_URL}${path}`))) say(`does not name itself for its own country: ${mine.join(', ')}`);
  for (const t of mine) {
    const other = t.split(' ')[1].slice(SITE_URL.length);
    if (!everyPage.includes(other)) say(`names ${other} for another country, which is not built`);
    else if (tags(readFileSync(join(DIST, other, 'index.html'), 'utf8')).join() !== mine.join()) say(`and ${other} do not name each other alike`);
  }
}

// A sandbox says noindex in its own tag in every build, the live one included, and is in no site map.
const siteMap = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
if (siteMap.includes(SANDBOX)) broken.add(`the site map lists a page under ${SANDBOX}`);
for (const path of sandboxes) {
  const html = readFileSync(join(DIST, path, 'index.html'), 'utf8');
  if (!/<meta name="robots" content="noindex, nofollow"/.test(html)) broken.add(`${path} is a sandbox page without noindex, nofollow`);
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) if (!built.has(m[1]) && !m[1].startsWith('/_astro/') && !m[1].startsWith('/fonts/')) broken.add(`${path} links to ${m[1]}, which is not built`);
}

const server = await serve(DIST, PORT);
// Chromium on Linux takes its font hinting from the machine. With hinting on (GitHub's runner), every letter is fitted to
// whole pixels and a line of words comes out a little wider than on a phone, which never hints: a name that fits a 360 px
// phone then wraps here, and the check would fault pages no reader of theirs sees wrong. Hinting is turned off, so the
// check measures what a phone draws, and the same on every machine. CHECK_HINTING=full brings the whole pixels back.
// No two devices draw a line of words to the same width, though, so a layout that fits with a pixel to spare is one that
// wraps on somebody's phone. CHECK_WIDER=4 draws every word 4% wider (the font's own size-adjust; no box or gap grows),
// which is more than whole-pixel hinting adds. A layout must pass that way too: run it before a push that changes words,
// type or spacing. Both at once is the hardest case.
const HINTING = process.env.CHECK_HINTING || 'none', WIDER = Number(process.env.CHECK_WIDER) || 0;
const browser = await playwright[ENGINE].launch(ENGINE === 'chromium' ? { args: ['--font-render-hinting=' + HINTING] } : {});
/** The pages as built, but that lettering which comes late is waited for: a reader keeps the letters of the first paint (`font-display:
 * optional`), and on a busy machine a page would then be measured in the machine's own. With CHECK_WIDER the letters are drawn wider too. */
const lettered = (on) => on.route('**/*', async (route) => {
  if (route.request().resourceType() !== 'document') return route.continue();
  const res = await route.fetch({ maxRetries: 3 }), html = await res.text();
  await route.fulfill({ response: res, body: html.replaceAll('font-display:optional;', `font-display:swap;${WIDER ? `size-adjust:${100 + WIDER}%;` : ''}`) });
});
const faults = [];
/** Run in every page: waits until two frames are drawn, so that what is read next is the page as settled. Chromium on GitHub's machines now and
 * then stops giving one page its frames (/loan-amount-calculator/ on 29-12-2026, the same page being sound in every other run), and the wait then
 * had no end. After 5 s it goes on, as reading a box's place makes the browser lay the page out anyway; it says so, and the run prints it.
 * A page that stops at two sizes or more is at fault itself, and fails the run. */
const drawn = () => { let late = false; window.__drawn = () => new Promise((done) => {
  const t = setTimeout(() => { if (!late) console.debug('check: no frame drawn'); late = true; done(); }, late ? 250 : 5000);
  requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); late = false; done(); }));
}); };
const undrawn = new Map();
const fresh = async (options) => {
  const ctx = await browser.newContext(options); await ctx.addInitScript(drawn);
  ctx.on('console', (m) => { if (m.text() === 'check: no frame drawn') { const path = new URL(m.page().url()).pathname; undrawn.set(path, (undrawn.get(path) ?? new Set()).add(options.viewport.width)); } });
  return ctx;
};
// The slowest job on a busy machine takes well under half of this; the walk of the shared parts is longer and has twice as much.
const LIMIT = (Number(process.env.CHECK_LIMIT) || 120) * 1000, STALLS_MOST = 3, watch = watcher({ limit: LIMIT });
let all = 0, stalls = 0;
const progress = setInterval(() => console.log(`${Math.round((Date.now() - started) / 60000)} min: ${watch.say(all)}`), 60000);

/** The parts every page shares, checked once at each screen size: the theme, the search, the header's row of families,
 * and the two pages that are lists. */
async function frame(ctx, name, viewport) {
  const fault = (m) => faults.push(`[${name}] ${m}`);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains('dark'));
  const go = (path) => page.goto(ORIGIN + path, { waitUntil: 'networkidle' });

  // Light on a first visit, whatever the device prefers; dark once chosen, and still dark on the next page.
  await go('/');
  if (await isDark()) fault('a first visit is dark');
  const lightBar = await page.locator('meta[name="theme-color"]').getAttribute('content');
  await page.locator('[data-theme]').click();
  if (!(await isDark())) fault('the light-or-dark switch does not turn the page dark');
  await go('/emi-calculator/');
  if (!(await isDark())) fault('the choice of dark is not kept on the next page');
  if ((await page.locator('meta[name="theme-color"]').getAttribute('content')) === lightBar) fault("the browser's bar stays white on a dark page");
  await page.locator('[data-theme]').click();
  if (await isDark()) fault('the light-or-dark switch does not turn the page light again');

  // The search over the page: opened by its button and by Ctrl K, it finds a calculator by short form, other name or use.
  const dialog = page.locator('dialog[data-search]'), box = dialog.locator('[data-find]');
  const firstHit = async (typed) => { await box.fill(typed); await page.waitForTimeout(120); return dialog.locator('[data-find-list] a').first().getAttribute('href', { timeout: 2000 }).catch(() => null); };
  await page.locator('[data-search-open]').click();
  if (!(await dialog.evaluate((d) => d.open))) fault('the search button does not open the search');
  for (const [typed, slug] of [['swp', 'swp-calculator'], ['pomis', 'post-office-monthly-income-scheme-calculator'], ['take home', 'salary-calculator'], ['rule of 72', 'doubling-time-calculator']]) {
    const got = await firstHit(typed);
    if (got !== `/${slug}/`) fault(`the search for "${typed}" gives ${got} first, not /${slug}/`);
  }
  await box.fill('crypto'); await page.waitForTimeout(120);
  if (!/No calculator for/.test(await dialog.locator('[data-find-status]').innerText())) fault('a search with no result does not say so');
  const fits = await dialog.evaluate((d) => { const r = d.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; });
  if (!fits) fault('the search box runs past the screen');
  await page.keyboard.press('Escape');
  if (await dialog.evaluate((d) => d.open)) fault('Escape does not close the search');
  await page.keyboard.press('Control+k');
  if (!(await dialog.evaluate((d) => d.open))) fault('Ctrl K does not open the search');
  await box.fill('ppf'); await page.waitForTimeout(120); await page.keyboard.press('Enter');
  await page.waitForURL('**/ppf-calculator/', { timeout: 3000 }).catch(() => fault('Enter in the search does not open the first result'));

  // The row of families: on a phone it scrolls, and each end fades only while more lies beyond it.
  await go('/income-tax-calculator/');
  const strip = await page.evaluate(async () => {
    const nav = [...document.querySelectorAll('[data-cats]')].find((n) => n.getClientRects().length), s = nav.querySelector('.cats-row'), at = () => [nav.hasAttribute('data-left'), nav.hasAttribute('data-right')];
    // How much of the first name that runs past the right edge lies before it: under about 20 px the fade hides it whole.
    const peek = () => { const a = [...s.querySelectorAll('a')].find((a) => a.getBoundingClientRect().right - parseFloat(getComputedStyle(a).paddingRight) > innerWidth - 12); return a ? Math.round(innerWidth - a.getBoundingClientRect().left - parseFloat(getComputedStyle(a).paddingLeft)) : null; };
    // The ends are set by the page a frame after it moves, later on a busy machine: wait for the state, not for a time.
    const to = async (l, r) => { for (let n = 0; n < 100 && (at()[0] !== l || at()[1] !== r); n++) await new Promise((k) => setTimeout(k, 20)); return at(); };
    const scrolls = s.scrollWidth > s.clientWidth + 4, here = at(), peeks = [peek()];
    s.scrollLeft = 0; const start = await to(false, true); peeks.push(peek());
    s.scrollLeft = s.scrollWidth; const end = await to(true, false);
    return { scrolls, here, start, end, peeks, lines: Math.round(s.getBoundingClientRect().height) };
  });
  if (strip.lines > 64) fault('the row of families wraps onto a second line');
  if (strip.scrolls && (strip.start[0] || !strip.start[1] || !strip.end[0] || strip.end[1])) fault(`the row of families fades the wrong ends: at its start ${strip.start}, at its end ${strip.end}`);
  if (!strip.scrolls && (strip.here[0] || strip.here[1])) fault('the row of families fades though all of it is in view');
  if (viewport.width < 500 && !strip.scrolls) fault('the row of families is expected to scroll on a phone');
  if (strip.scrolls && strip.peeks.some((p) => p !== null && p < 20)) fault(`the row of families goes on to the right with no name showing under the fade (as opened and at its start, px of the next name in view: ${strip.peeks})`);

  // The home page's own search: a name finds its calculator, a figure with a name opens that calculator on the figure, and
  // the header's button and Ctrl K both lead to it.
  await go('/');
  const seek = page.locator('[data-seek-input]'), found = page.locator('[data-seek-list] a').first();
  for (const [typed, href] of [['sukanya', '/sukanya-samriddhi-calculator/'], ['60 lakh emi', '/emi-calculator/?amount=6000000']]) {
    await seek.fill(typed);
    await page.waitForFunction((to) => { const a = document.querySelector('[data-seek-list] a'); return a && a.getAttribute('href') + (a.dataset.chainParams ? `?${a.dataset.chainParams}` : '') === to; }, href, { timeout: 4000 }).catch(async () => fault(`the home page search for "${typed}" gives ${await found.getAttribute('href', { timeout: 500 }).catch(() => null)} first, not ${href}`));
  }
  await seek.fill('crypto'); await page.waitForTimeout(200);
  if (!/No calculator for/.test(await page.locator('[data-seek-none]').innerText())) fault('a home page search with no result does not say so');
  await seek.fill('');
  for (const [way, act] of [["the header's button", () => page.locator('[data-seek-open]').click()], ['Ctrl K', () => page.keyboard.press('Control+k')]]) {
    await seek.evaluate((el) => el.blur()); await act();
    if (!(await seek.evaluate((el) => el === document.activeElement))) fault(`on the home page ${way} does not lead to the search`);
  }

  // The home page's worked sum, at every tab and every ready figure: the answer changes, each line's name stands on one line
  // beside its amount, no ready value is cut, the way on is whole inside the card, and the calculator it opens gives the same answer.
  await go('/');
  const homeFaults = () => page.evaluate(() => {
    const rows = (node) => { const r = document.createRange(); r.selectNodeContents(node); return new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size; };
    const out = [], card = document.querySelector('.spec-card'), edge = card.getBoundingClientRect(), what = card.querySelector('[data-s="case"]').textContent;
    for (const th of card.querySelectorAll('.ledger th')) if (rows(th.firstChild) > 1) out.push(`in the hero's sum for ${what}, "${th.firstChild.textContent}" runs to ${rows(th.firstChild)} lines`);
    for (const chip of card.querySelectorAll('.chip')) if (rows(chip) > 1 || chip.scrollWidth > chip.clientWidth + 1) out.push(`in the hero, the ready value "${chip.textContent}" is cut`);
    const cta = card.querySelector('.cta'), b = cta.getBoundingClientRect();
    if (b.left < edge.left || b.right > edge.right + 0.5 || rows(cta.querySelector('span')) > 2) out.push(`the hero's button for ${what} does not fit its card in two lines`);
    return out;
  });
  const ends = [], tabs = await page.locator('[data-seg="tab"] button').all();
  for (const tab of tabs) {
    await tab.click(); await page.waitForTimeout(250);
    const answers = new Set(), chips = await page.locator('[data-chips] .chip').all();
    for (const chip of chips) {
      await chip.click(); await page.waitForTimeout(250);
      answers.add(await page.locator('[data-s="value"]').innerText());
      for (const m of await homeFaults()) fault(m);
    }
    if (answers.size !== chips.length) fault(`the hero's "${await tab.innerText()}" gives ${answers.size} answers to ${chips.length} ready figures`);
    ends.push([await page.locator('[data-s="cta"]').evaluate((a) => a.getAttribute('href') + (a.dataset.chainParams ? `?${a.dataset.chainParams}` : '')), await page.locator('[data-s="value"]').innerText()]);
  }
  // The six cards: every switch, with nothing past a card's edge at any choice.
  for (const b of await page.locator('.bento [data-seg] button').all()) {
    await b.click(); await page.waitForTimeout(60);
    for (const m of await b.evaluate((el) => { const c = el.closest('.card'), r = c.getBoundingClientRect(); return [...c.querySelectorAll('.big strong, .card-head, .stats, .card-foot .go')].filter((x) => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5); }).map((x) => `on the card "${c.querySelector('h3').textContent}" at "${el.textContent}", "${x.textContent.trim().slice(0, 40)}" runs past the edge`); })) fault(m);
  }
  // Every calculator is on a board with its case and its answer, whichever family is chosen.
  // On a desk the left of the hero is full: the questions under the search end on the line the card ends on.
  if (name === 'desktop') {
    const gap = await page.evaluate(() => { const at = (s) => document.querySelector(s).getBoundingClientRect(); return { foot: Math.round(at('.asked').bottom - at('.spec-card').bottom), above: Math.round(at('.asked').top - at('.pitch').bottom) }; });
    if (Math.abs(gap.foot) > 8) fault(`the left of the hero ends ${gap.foot}px from the foot of its card`);
    if (gap.above > 64) fault(`the hero leaves ${gap.above}px empty under the search`);
  }
  for (const m of await page.evaluate(() => [...document.querySelectorAll('.board li:not(.fill) a')].filter((a) => !a.querySelector('svg') || !a.querySelector('.eg').textContent.trim() || !a.querySelector('.ans').textContent.trim()).map((a) => `on its board, "${a.querySelector('b').textContent}" has no picture, case or answer`))) fault(m);
  for (const b of await page.locator('[data-seg="fam"] button').all()) {
    if (!(await b.isVisible())) continue;
    await b.click(); await page.waitForTimeout(80);
    for (const m of await page.evaluate(() => [...document.querySelectorAll('.board a')].filter((a) => a.getClientRects().length && a.scrollWidth > a.clientWidth + 1).map((a) => `on its board, "${a.querySelector('b').textContent}" is wider than its row`))) fault(m);
  }
  for (const [href, value] of ends) {
    await go(href);
    const there = await page.locator('[data-out="answer"] .headline-value').innerText();
    if (there !== value) fault(`the home page says ${value} but ${href} opens on ${there}`);
  }

  // All calculators: one list, no second "About" block, and a box that narrows it.
  await go('/all-calculators/');
  if (await page.locator('main h2', { hasText: /^About/ }).count()) fault('the list of all calculators repeats the footer\'s About block');
  const everything = await page.locator('[data-item]').count();
  await page.locator('main [data-find]').fill('12 lpa'); await page.waitForTimeout(300);
  const left = await page.locator('[data-item]:not([hidden])').evaluateAll((els) => els.map((e) => e.dataset.slug));
  if (left.length !== 1 || left[0] !== 'salary-calculator') fault(`"12 lpa" narrows the list of all calculators to ${left.join(', ') || 'nothing'}`);
  if (everything < 40) fault(`the list of all calculators has ${everything} entries`);

  // How we check: one calculator's rules open from a link to them, the families stay at the top, the box narrows the list.
  // An address with a search in it opens that list already narrowed.
  await go('/all-calculators/?q=sukanya');
  const sent = await page.locator('[data-item]:not([hidden])').evaluateAll((els) => els.map((e) => e.dataset.slug));
  if (sent.length !== 1 || sent[0] !== 'sukanya-samriddhi-calculator') fault(`/all-calculators/?q=sukanya opens on ${sent.join(', ') || 'nothing'}`);

  await go('/how-we-check/#ppf-calculator');
  if (!(await page.locator('#ppf-calculator').evaluate((d) => d.open))) fault('a link to one calculator\'s rules does not open them');
  if ((await page.locator('details.rule[open]').count()) !== 1) fault('"How we check" opens more than the rules asked for');
  const stuck = await page.evaluate(() => { const j = document.querySelector('.jump').getBoundingClientRect(), d = document.getElementById('ppf-calculator').querySelector('summary').getBoundingClientRect(); return { top: Math.round(j.top - document.querySelector('[data-top]').getBoundingClientRect().bottom), under: d.top < j.bottom - 1 }; });
  if (Math.abs(stuck.top) > 1) fault('the families on "How we check" do not stay under the header');
  if (stuck.under) fault('the rules a link opens are hidden under the bar of families');
  await page.locator('.jump [data-find]').fill('emi'); await page.waitForTimeout(300);
  const rules = await page.locator('details.rule:not([hidden])').evaluateAll((els) => els.map((e) => e.id));
  if (!rules.includes('emi-calculator') || rules.includes('ppf-calculator') || rules.length > 10) fault(`"emi" narrows the rules to ${rules.join(', ') || 'nothing'}`);
  if (await page.locator('[data-family]:not([hidden])').evaluateAll((els) => els.some((s) => !s.querySelector('[data-item]:not([hidden])')))) fault('"How we check" shows a family with no calculator under it');
  await page.evaluate(() => { try { localStorage.removeItem('am-theme'); } catch { /* no storage */ } });
  await page.close();
}

/** What a reader would see of every table on the page: how many columns, how far it runs past its frame, whether any
 * cell's words or figures are out of sight, and whether the frame says so. */
const tablesSeen = () => [...document.querySelectorAll('[data-tbl]')].filter((t) => t.getClientRects().length).map((t) => {
  const s = t.querySelector('.scroller'), table = s.querySelector('table'), box = s.getBoundingClientRect();
  const text = (cell) => { const r = document.createRange(); r.selectNodeContents(cell); return r.getBoundingClientRect(); };
  const cells = [...table.querySelectorAll('th, td')].filter((c) => c.getClientRects().length && c.textContent.trim());
  const first = table.tBodies[0].rows[0].cells[0], style = getComputedStyle(first), hint = t.querySelector('.swipe');
  return { name: (table.closest('[data-out]')?.dataset.out ?? 'table') + ' table', cols: table.tHead.rows[0].cells.length, over: s.scrollWidth - s.clientWidth, cut: cells.filter((c) => text(c).right > box.right + 0.5).length,
    wide: t.hasAttribute('data-wide'), left: t.hasAttribute('data-left'), right: t.hasAttribute('data-right'), hint: hint.getClientRects().length ? hint.innerText.trim() : '',
    hintOver: Math.round(t.querySelector('.tbl-note').scrollWidth - t.querySelector('.tbl-note').clientWidth), fade: Number(getComputedStyle(t.querySelector('.tbl-box'), '::after').opacity),
    sticky: /sticky/.test(style.position) && !/rgba\(.*, 0\)|transparent/.test(style.backgroundColor), firstLeft: Math.round(first.getBoundingClientRect().left - box.left), shadow: style.boxShadow !== 'none',
    ...(() => {
      // How the table says its rupees, read from what is printed. A figure that is plainly not rupees is a rate, a figure
      // with a decimal point, a time or a multiple; a heading may name a unit of its own in brackets.
      const heads = [...table.tHead.rows[0].cells].map((c) => c.textContent.replace(/\u00a0/g, ' ').trim()), rows = [...table.tBodies[0].rows].map((r) => [...r.cells].map((c) => c.textContent.trim()));
      const line = [...t.querySelectorAll('.tbl-note > span:not(.swipe)')].some((n) => n.getClientRects().length && /All amounts in ₹/.test(n.textContent));
      const notRupees = (c) => !c.includes('₹') && /%|\d\.\d|\b(years?|months?|days?|times)\b/.test(c), bare = (c) => /^−?\d{1,3}(,\d{2,3})+$/.test(c);
      const col = (j) => rows.map((r) => r[j] ?? ''), signed = heads.filter((h) => /\(₹\)$/.test(h));
      const wrong = !line ? [] : heads.filter((h, j) => j && (/\((?!₹\))[^()]*\)$/.test(h) || col(j).some(notRupees)));
      const unsaid = line ? [] : heads.filter((h, j) => j && !/\([^()]*\)$/.test(h) && col(j).some(bare));
      // A heading's "(₹)" stands on the line of the word before it.
      const alone = [...table.tHead.rows[0].cells].filter((c) => { const n = c.lastChild; if (!n || n.nodeType !== 3 || !/\(₹\)$/.test(n.data) || n.data.length < 5) return false;
        const at = (i) => { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); return r.getBoundingClientRect().top; }; return Math.abs(at(n.data.length - 2) - at(n.data.length - 5)) > 2; }).length;
      const quick = table.classList.contains('quick');
      return { line, signed: signed.length, wrong, unsaid, alone, quick, firstHead: heads[0], bareNames: quick ? col(0).filter((c) => !/[^\d\s,.−-]/.test(c)) : [] };
    })() };
});

let heaviest = 0;
const VIEWS = [['phone', { width: 390, height: 844 }], ['small phone', { width: 360, height: 640 }], ['desktop', { width: 1440, height: 900 }]];
async function visit(ctx, name, viewport, path) {
  {
    const page = await ctx.newPage();
    const fault = (m) => faults.push(`${path} [${name}] ${m}`);
    let script = 0;
    page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
    page.on('console', (m) => m.type() === 'error' && fault(`console error: ${m.text().slice(0, 160)}`));
    page.on('request', (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:')) fault(`asks another host: ${r.url().slice(0, 100)}`); });
    const weighing = [];
    page.on('response', (r) => { if (r.status() >= 400) fault(`${r.status()} for ${r.url().slice(ORIGIN.length)}`); if (r.request().resourceType() === 'script') weighing.push(r.body().catch(() => Buffer.alloc(0)).then((b) => { script += b.length; })); });
    // A page is ready when it has loaded, its font is in, and (a calculator) its script answers to the boxes: quicker to
    // wait for than half a second of silence on the network, and it is what a reader's first tap needs.
    const open = async () => {
      await page.goto(ORIGIN + path, { waitUntil: 'load' });
      await page.waitForFunction(() => document.fonts.status === 'loaded' && document.documentElement.hasAttribute('data-shell') && (!document.querySelector('[data-calc]') || document.querySelector('[data-calc][data-ready]')), null, { timeout: 15000 });
      // Safari calls its fonts loaded before it has asked for them: the page is laid out once, then asked again.
      await page.evaluate(async () => { await window.__drawn(); await document.fonts.ready; await window.__drawn(); });
      await Promise.all(weighing);
    };
    // The link a reader copies is kept on the page itself: many pages are open at once, and they would share one clipboard.
    await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__copied = text; } } }); });
    await open();
    await still(page, fault, `${path} [${name}]`);
    // What a crawler that runs the page meets: no address of ours with figures in it, and the page's own address as it was asked for (src/kit/chain.ts).
    const figured = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h.includes('?') && !h.startsWith('mailto:') && new URL(h, location.href).origin === location.origin));
    if (figured.length) fault(`links to ${figured.length} address(es) with figures before a reader touches it: ${figured[0]}`);
    if (page.url() !== ORIGIN + path) fault(`its address became ${page.url()} as it opened`);
    const loaded = script; // the script of one visit; a later load in this check is not counted twice
    // The first visit was the page as built, and its movement was counted there. From here on its layout is read, with the site's lettering in.
    await lettered(page);
    await open();
    // Where the lettering came late the sentence under the answer keeps its first cut; what follows reads it as cut in the site's own.
    await page.evaluate(() => { dispatchEvent(new Event('resize')); return window.__drawn(); });
    const seen = await page.evaluate(() => {
      const wide = [...document.querySelectorAll('body *')].filter((el) => {
        // The sheet drawn under the home page's card is only an ornament, trimmed by the page's edge.
        if (el.closest('.scroller, nav, .spec-under')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > innerWidth + 1;
      }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
      const tables = [...document.querySelectorAll('table')].filter((t) => getComputedStyle(t).display !== 'table' || (t.tHead && t.tBodies[0]?.rows[0] && [...t.tHead.rows[0].cells].some((c, i) => Math.abs(c.getBoundingClientRect().right - (t.tBodies[0].rows[0].cells[i]?.getBoundingClientRect().right ?? 0)) > 1))).length;
      const head = document.querySelector('[data-out="answer"] .headline-value');
      // The header: the search and the light-or-dark switch are whole on the screen, on the brand's row, outside any row that scrolls.
      const brand = document.querySelector('.top .brand').getBoundingClientRect();
      const acts = [...document.querySelectorAll('.top [data-search-open], .top [data-theme]')].filter((el) => { const r = el.getBoundingClientRect(); const least = innerWidth >= 900 ? 40 : 43; return r.width < least || r.height < least || r.left < 0 || r.right > innerWidth || r.top > brand.bottom || el.closest('.cats-row'); }).length;
      const current = [...document.querySelectorAll('.cats-row [aria-current]')].find((a) => a.getClientRects().length)?.getBoundingClientRect();
      // Ready values: none alone on a last row, none with its label cut.
      const chips = [...document.querySelectorAll('.chips')].filter((box) => box.getClientRects().length).map((box) => {
        const all = [...box.children], tops = all.map((c) => Math.round(c.getBoundingClientRect().top)), rows = [...new Set(tops)];
        const alone = rows.length > 1 && tops.filter((t) => t === rows.at(-1)).length === 1 && tops.filter((t) => t === rows[0]).length > 1;
        const cut = all.some((c) => c.scrollWidth > c.clientWidth + 1 || (innerWidth < 768 && c.getBoundingClientRect().height < 43));
        return alone ? 'one ready value alone on a row' : innerWidth >= 900 && rows.length > 1 && !(rows.length === 2 && (all.length === 4 ? box.closest('[data-half]') : all.length === 2 && box.closest('fieldset[data-half]'))) ? 'ready values run to a second row on a desk' : cut ? 'a ready value is cut or under 44 px tall' : '';
      }).filter(Boolean);
      const firstBox = document.querySelector('[data-boxes] :is(label, legend)')?.getBoundingClientRect().bottom;
      // A row of ready values fills its width: no empty place is left at the end of a row.
      const holes = [...document.querySelectorAll('.chips')].filter((box) => box.getClientRects().length).filter((box) => {
        const edge = box.getBoundingClientRect().right, ends = {};
        for (const c of box.children) { const r = c.getBoundingClientRect(); ends[Math.round(r.top)] = Math.max(ends[Math.round(r.top)] ?? 0, r.right); }
        return Object.values(ends).some((right) => right < edge - 2);
      }).length;
      // The answer card: the unit beside its figure, the names of the figures on one line each, each row's figures on one line.
      const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
      const unit = document.querySelector('[data-out="answer"] .headline-unit'), fig = document.querySelector('[data-out="answer"] .headline-fig');
      const parted = !!(head && unit && unit.getBoundingClientRect().top >= head.getBoundingClientRect().bottom - 2), figOver = fig ? Math.round(fig.getBoundingClientRect().right - fig.parentElement.getBoundingClientRect().right) : 0;
      const names = [...document.querySelectorAll('[data-out="answer"] .figures dt')], twoLine = names.filter((d) => lines(d) > 1).map((d) => d.textContent);
      const uneven = [...document.querySelectorAll('[data-out="answer"] .figures dd')].filter((d, i, all) => all.some((o) => Math.abs(o.getBoundingClientRect().top - d.getBoundingClientRect().top) > 1 && Math.abs(o.getBoundingClientRect().top - d.getBoundingClientRect().top) < 14)).length;
      // The sentence under the answer is short enough to be read whole: it is never cut, and nothing offers the rest of it.
      const say = document.querySelector('[data-out="answer"] .insight p');
      const insight = say ? { lines: lines(say), cut: say.scrollHeight - say.clientHeight > 1 || say.scrollWidth - say.clientWidth > 1 || /…|\.\.\.|\bMore$/.test(say.parentElement.textContent.trim()), more: !!document.querySelector('.answer [data-insight], .answer .insight button') } : null;
      const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
      // The chart keeps clear of the words under it.
      const bars = box('.chart svg'), scale = box('.plot .ends'), year = box('.readout'), sheet = box('.years-sheet');
      // Below 1024 px the year read out stands over the bars; on a desk under them.
      const chartOver = bars && scale && year ? Math.round(innerWidth < 1024 ? Math.max(year.bottom - bars.top, bars.bottom - scale.top, scale.bottom - sheet.bottom) : Math.max(bars.bottom - scale.top, scale.bottom - year.top, year.bottom - sheet.bottom)) : 0;
      const plain = [...document.querySelectorAll('.tool, .roll > li, .page-head.pic')].filter((e) => !e.querySelector('.ico svg')).length;
      // The crumbs a reader sees and the list a search engine reads name each step alike and lead to the same page.
      const steps = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => [JSON.parse(s.textContent)].flat()).find((d) => d['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
      const crumbs = [...document.querySelectorAll('nav.crumbs a')].filter((a, i) => a.textContent !== steps[i]?.name || a.pathname !== new URL(steps[i].item).pathname).map((a) => a.textContent);
      return { chartOver, plain, crumbs, holes, parted, figOver, twoLine, uneven, insight, acts, chips: [...new Set(chips)], firstBox: firstBox === undefined ? null : Math.round(firstBox), activeOff: current ? current.left < -1 || current.right > innerWidth + 1 : false, dark: document.documentElement.classList.contains('dark'), tables, over: document.documentElement.scrollWidth - innerWidth, wide, text: document.body.innerText, h1: document.querySelectorAll('h1').length,
        answerBottom: head ? Math.round(head.getBoundingClientRect().bottom) : null, vh: innerHeight, answer: head?.textContent ?? null, calc: !!document.querySelector('[data-calc]') };
    });
    if (seen.over > 0) fault(`page is ${seen.over}px wider than the screen`);
    for (const m of await page.evaluate(asShown)) fault(m);
    await tables(page, name, fault, 'as the page opens');
    if (seen.crumbs.length) fault(`the crumbs and the list for search engines differ at: ${seen.crumbs.join('; ')}`);
    if (seen.chartOver > 0) fault(`the chart runs ${seen.chartOver}px over the words under it`);
    if (seen.plain) fault(`${seen.plain} calculator(s) stand without their picture`);
    if (seen.holes) fault(`${seen.holes} row(s) of ready values leave an empty place at the end`);
    if (name !== 'desktop' && seen.parted) fault('the unit of the headline has dropped under its figure');
    if (seen.figOver > 0) fault(`the headline runs ${seen.figOver}px past the answer card`);
    if (name !== 'desktop' && seen.twoLine.length) fault(`a name over a figure of the answer runs to two lines at ${viewport.width} px: ${seen.twoLine.join('; ')}`);
    if (seen.uneven) fault('the figures of the answer card do not stand on one line across a row');
    if (seen.insight?.cut || seen.insight?.more) fault('the sentence under the answer is cut, or a button offers the rest of it');
    if (seen.insight && name === 'phone' && seen.insight.lines > 2) fault(`the sentence under the answer takes ${seen.insight.lines} lines of a 390 px phone, not 2`);
    if (seen.wide.length) fault(`runs past the screen edge: ${seen.wide.join(', ')}`);
    if (seen.tables) fault(seen.tables + ' table(s) whose headings do not line up with their columns');
    if (seen.h1 !== 1) fault(`has ${seen.h1} main headings`);
    if (seen.acts) fault('the search or the light-or-dark switch is off the screen, too small, or in a row that scrolls');
    if (seen.activeOff) fault('the family of this page is out of sight in the header');
    if (seen.dark !== (name === 'desktop')) fault(seen.dark ? 'is dark though the reader never chose dark' : 'is light though the reader chose dark');
    for (const c of seen.chips) fault(c);
    for (const bad of ['NaN', 'undefined', 'Infinity', '₹-', '[object', '−₹0']) if (seen.text.includes(bad)) fault(`shows "${bad}"`);
    if (seen.calc) for (const m of await page.evaluate(quality)) fault(m);
    if (seen.calc && name !== 'desktop') { await phone(page, fault); for (const m of await strip(page)) fault(m); for (const m of [...await oneFigure(page), ...await anyLetters(page, '.figures > div')]) fault(m); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); }
    if (seen.calc) {
      if (seen.answerBottom === null) fault('has no answer');
      else if (name !== 'desktop' && seen.answerBottom > seen.vh) fault(`answer ends at ${seen.answerBottom}px, below the first screen (${seen.vh}px)`);
      if (name === 'phone' && seen.firstBox > seen.vh - FOLD_ROOM) fault(`the first box's name ends at ${seen.firstBox}px, less than ${FOLD_ROOM}px clear of the foot of the first screen (${seen.vh}px)`);
      // One state for the whole page. What the build wrote into every slot is kept; the first figure is raised, and every
      // part that says the case must move with it; the figure is lowered again, and every slot must be, to the letter, what
      // the build wrote. So no part is left behind, and the browser and the build cannot differ.
      const slots = () => page.evaluate((names) => {
        const got = {};
        // What a table's frame says of its own width and place (src/kit/shell.ts) is the screen's, not the sum's: it is
        // held by `tables` below, and left out here, where a browser may also write the same marks in another order.
        const sum = (el) => { const c = el.cloneNode(true); for (const t of c.querySelectorAll('[data-tbl]')) for (const a of ['data-wide', 'data-left', 'data-right', 'style']) t.removeAttribute(a); return c.innerHTML.trim(); };
        for (const el of document.querySelectorAll('[data-out]')) got[el.dataset.out] = sum(el);
        got.bar = document.querySelector('[data-bar]')?.innerHTML ?? '';
        got.barSays = document.querySelector('[data-bar] b')?.textContent.replace(/\s+/g, ' ').trim() ?? '';
        got.cardSays = [document.querySelector('[data-out="answer"] .headline-value'), document.querySelector('[data-out="answer"] .headline-unit')].map((el) => el?.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
        got.unknown = [...document.querySelectorAll('[data-out]')].map((el) => el.dataset.out).filter((k) => !names.includes(k)).join(', ');
        return got;
      }, SLOTS);
      const built = await slots(), summary = () => page.locator('[data-summary]').innerHTML(), said = await summary();
      if (built.unknown) fault(`has a slot the page script does not fill: ${built.unknown}`);
      for (const must of ['answer', 'working']) if (!(must in built)) fault(`has no "${must}" slot`);
      const firstBox = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]):not([hidden])').first();
      await firstBox.locator('button[data-step="1"]').click();
      const moved = await slots();
      if (built.answer === moved.answer) fault('the answer did not change when the first figure was raised');
      const sameFigure = (at, when) => { if (at.barSays !== at.cardSays) fault(`the thin bar says "${at.barSays}" and the answer card "${at.cardSays}" ${when}`); };
      sameFigure(built, 'as built'); sameFigure(moved, 'after a figure was raised');
      if (!page.url().includes('?')) fault('the changed figure is not kept in the link');
      if (name === 'phone') {
        // The copied link is the clean address of the case: this host, this page, every main figure, nothing else.
        await page.locator('.share-card > summary').click();
        await page.locator('[data-copy="link"]:visible').click();
        const copied = await page.waitForFunction(() => window.__copied, null, { timeout: 2000 }).then((h) => h.jsonValue()).catch(() => '');
        const now = new URL(page.url()), want = await page.evaluate(() => [...document.querySelectorAll('[data-boxes] .trays .field:not([hidden])')].map((f) => { const on = f.dataset.kind === 'choice' ? f.querySelector('input:checked').value : f.querySelector('.box input, input[type="hidden"]').value.replace(/,/g, ''); return `${f.dataset.field}=${Number(on)}`; }).join('&'));
        if (copied !== `${now.origin}${now.pathname}?${want}`) fault(`the copied link is "${copied}", not the figures in the boxes: ${want}`);
        if (!copied.includes(now.search.slice(1))) fault(`the copied link "${copied}" leaves out the figure that was changed`);
        await shared(page, fault);
      }
      await firstBox.locator('button[data-step="-1"]').click();
      const back = await slots();
      const parts = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `the build wrote "${a.slice(Math.max(0, i - 40), i + 60)}", the browser "${b.slice(Math.max(0, i - 40), i + 60)}"`; };
      for (const part of [...SLOTS, 'bar']) if (part in built && built[part] !== back[part]) fault(`"${part}" as the browser redraws it is not what the build wrote: ${parts(built[part], back[part])}`);
      if (page.url().includes('?')) fault('the link still carries a figure after it was set back');
      // The chart reads out the year that is tapped, in the figures of that year's row of the table; a long table opens
      // at its milestones, opens in full from its button, and stays open when a figure changes.
      if (await page.locator('.chart').count()) {
        const read = await page.evaluate(() => {
          document.querySelector('.chart g[data-i="1"] .hit').dispatchEvent(new MouseEvent('click', { bubbles: true }));
          const row = document.querySelectorAll('[data-out="years"] tbody tr')[1];
          // A phone's one line over the bars names the year and gives one amount for each part of its bar; a desk says the table's whole row.
          const at = document.querySelector('.chart .at'), short = at.getClientRects().length ? { year: at.querySelector('strong').textContent, amounts: [...at.querySelectorAll('span')].filter((s) => /\d/.test(s.textContent)).length, parts: document.querySelectorAll('.ends .split-key li').length } : null;
          return { short, second: row.cells[0].textContent.trim(), said: document.querySelector('[data-readout]').innerText.replace(/[₹\s]+/g, ' ').trim(), row: [...row.cells].map((c) => c.innerText.trim()).filter(Boolean), lit: document.querySelector('.chart g.on')?.dataset.i };
        });
        if (read.short) { if (read.lit !== '1' || !read.short.year.endsWith(` ${read.second}`) || read.short.amounts !== read.short.parts) fault(`the chart reads out ${JSON.stringify(read.short)} for the second year, ${read.second}`); }
        else if (read.lit !== '1' || !read.row.every((c) => read.said.includes(c))) fault(`the chart reads out "${read.said}" for the second year, whose row is ${read.row.join(' | ')}`);
      }
      const more = page.locator('[data-rows]');
      if (await more.count()) {
        const shown = () => page.evaluate(() => [...document.querySelectorAll('[data-out="years"] tbody tr')].filter((tr) => tr.getClientRects().length).length);
        const all = Number(await more.getAttribute('data-rows')), short = await shown();
        if (short >= all || short > 16) fault(`a table of ${all} years opens with ${short} rows`);
        await more.click();
        if ((await shown()) !== all) fault('"Show all years" does not show every year');
        await tables(page, name, fault, 'with every year shown');
        await firstBox.locator('button[data-step="1"]').click(); await firstBox.locator('button[data-step="-1"]').click();
        if ((await page.locator('[data-rows]').count()) && (await page.locator('[data-rows]').getAttribute('aria-expanded')) !== 'true') fault('the table closes again when a figure changes');
        if (await page.locator('[data-rows]').count()) await page.locator('[data-rows]').click();
      }
      if (name !== 'desktop') {
        // The thin bar, shown as it is while the boxes are in use: one line, the figure whole, the label not cut short.
        const bar = await page.evaluate(() => {
          const b = document.querySelector('[data-bar]'); b.setAttribute('data-on', '');
          const label = b.querySelector('span'), value = b.querySelector('b'), r = b.getBoundingClientRect(), lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
          const got = { h: Math.round(r.height), over: b.scrollWidth - b.clientWidth, cut: label.scrollWidth - label.clientWidth, lines: Math.max(lines(label), lines(value)), right: Math.round(value.getBoundingClientRect().right - innerWidth) };
          b.removeAttribute('data-on');
          return got;
        });
        if (bar.lines > 1 || bar.h > 52) fault(`the thin bar is ${bar.h}px tall: it wraps`);
        if (bar.over > 0 || bar.right > 0) fault('the thin bar runs past the screen edge');
        if (bar.cut > 0) fault(`the thin bar's label is cut short by ${bar.cut}px: the headline needs a shorter "brief"`);
      }
      // Every figure box is raised once. The working states the case, so it must now read differently; the summary states the rule and must not,
      // and the thin bar must still say what the answer card says.
      const steppers = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]):not([hidden]) button[data-step="1"]');
      const closed = page.locator('[data-boxes] details:not([open]) > summary');
      if (await closed.count()) await closed.first().click();
      for (let i = 0, n = await steppers.count(); i < n; i++) await steppers.nth(i).click();
      const all = await slots();
      if (await summary() !== said) fault('the summary changed with the figures: it answers for anyone, not for the case being worked');
      if (await page.locator('[data-out="answer"] .problem').count()) {
        // The raised figures make a case with no answer: the parts that would show a stale one must be out of sight.
        for (const part of ['working', 'quick']) if (await page.locator(`[data-part="${part}"]:not([hidden])`).count()) fault(`"${part}" still shows the last case when the boxes have no answer`);
        await open();
      } else {
        if (built.working === all.working) fault('"working" did not change when every figure was raised');
        sameFigure(all, 'after every figure was raised');
        for (const part of ['working', 'quick']) if (await page.locator(`[data-part="${part}"][hidden]`).count()) fault(`"${part}" is hidden while the page has an answer`);
      }
      // A ready case changes only the figures it names and leaves them in the boxes to the letter, becomes the marked one, and leaves
      // the table as it was. A tap anywhere on the row does it, and on a table of two figures crossed, a tap on any figure.
      const tap = page.locator('[data-out="quick"] [data-set]:not([aria-current])').first();
      if (await tap.count()) {
        const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-out="quick"] tbody tr')].map((tr) => tr.innerText).join('|'));
        const boxes = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-boxes] .field')].map((f) => [f.dataset.field, Number(f.dataset.kind === 'choice' ? f.querySelector('input:checked').value : f.dataset.kind === 'date' ? Date.parse(f.querySelector('.box input').value) / 864e5 : f.querySelector('.box input, input[type="hidden"]').value.replace(/,/g, ''))])));
        const was = await rows(), before = await boxes(), set = JSON.parse(await tap.getAttribute('data-set')), cell = await tap.evaluate((el) => (el.tagName === 'TD' ? el.innerText.trim() : ''));
        await (cell ? tap : tap.locator('td').first()).click();
        const after = await boxes();
        for (const [k, x] of Object.entries(set)) if (after[k] !== x) fault(`a ready case sets ${k} to ${x}, but its box says ${after[k]}`);
        const strays = Object.keys(before).filter((k) => !(k in set) && before[k] !== after[k]);
        if (strays.length) fault(`a ready case also changed ${strays.join(', ')}`);
        const got = await slots();
        sameFigure(got, 'after a ready case was tapped');
        if (cell && !got.cardSays.includes(cell)) fault(`the figure tapped is ${cell} and the answer card says ${got.cardSays}`);
        if (was !== await rows()) fault('the ready cases changed when one of them was tapped');
        if (!(await page.locator('[data-out="quick"] [aria-current]').count())) fault('the ready case that was tapped is not marked as the case in the boxes');
        if ((await page.locator('[data-out="answer"] .problem').count()) > 0) fault('a ready case led to no answer');
        if (await page.evaluate(() => document.activeElement?.closest('.out') === null)) fault('a tapped ready case does not hand the focus to the answer');
      }
      // A figure typed with units is read: "75 L" in the first rupee box.
      const amount = page.locator('[data-boxes] .field[data-kind="rupees"] input').first();
      if (await amount.count()) {
        // A box that takes less (the price of a gram of gold) is given "75 K".
        await amount.fill('75 L'); await amount.blur();
        const small = (await page.locator('[data-boxes] .said.bad').count()) > 0, typed = small ? '75 K' : '75 L', whole = small ? '75,000' : '75,00,000';
        if (small) { await amount.fill(typed); await amount.blur(); }
        if ((await amount.inputValue()) !== whole) fault(`"${typed}" was read as ${await amount.inputValue()}`);
        await amount.fill('abc');
        if ((await page.locator('[data-boxes] .said.bad').count()) < 1) fault('a figure that cannot be read is not said');
      }
      // A slider, its box and the answer move together: dragged, the box takes the figure and the link carries it; an
      // arrow key moves the figure by one step of the box.
      // The ready values under a slider lie along its track in order: a tap on each in turn moves the thumb left to
      // right, never back and never past the end. Every box of the page is tried.
      const taps = await page.evaluate(() => [...document.querySelectorAll('[data-boxes] .field:not([hidden])')].filter((f) => f.querySelector('.slide') && f.querySelector('[data-chip]')).map((f) => {
        const slide = f.querySelector('.slide'), at = [];
        for (const chip of f.querySelectorAll('[data-chip]')) { chip.click(); at.push(Number(f.querySelector('.slide').value)); }
        return { id: f.dataset.field, at, lo: Number(slide.dataset.lo), hi: Number(slide.dataset.hi), chips: [...f.querySelectorAll('[data-chip]')].map((c) => Number(c.dataset.chip)) };
      }));
      for (const t of taps) {
        if (t.at.some((p, i) => i && p <= t.at[i - 1])) fault(`the ready values of "${t.id}" do not move its slider left to right: ${t.at.join(', ')} of 1000`);
        if (t.chips.some((c) => c < t.lo || c > t.hi)) fault(`a ready value of "${t.id}" lies off its slider's track (${t.lo} to ${t.hi})`);
      }
      // A figure typed past the end of a slider's track is kept as typed, and the thumb waits at that end.
      const past = page.locator('[data-boxes] .field:not([hidden]):has(.slide)').first();
      if (await past.count()) {
        const got = await past.evaluate((f) => ({ id: f.dataset.field, hi: Number(f.querySelector('.slide').dataset.hi), max: Number(f.dataset.max), step: Number(f.dataset.step) }));
        const beyond = got.hi + got.step;
        if (beyond <= got.max) {
          const box = past.locator('.box input');
          await box.fill(String(beyond));
          const typed = await past.evaluate((f) => ({ box: f.querySelector('.box input').value, thumb: Number(f.querySelector('.slide').value), bad: f.querySelector('.box input').hasAttribute('aria-invalid') }));
          if (typed.box !== String(beyond) || typed.bad) fault(`a figure typed past the track of "${got.id}" (${beyond}) is not kept as typed: the box says ${typed.box}`);
          if (typed.thumb !== 1000) fault(`with ${beyond} typed in "${got.id}", past its track's end of ${got.hi}, the thumb stands at ${typed.thumb} of 1000`);
          if (new URL(page.url()).searchParams.get(got.id) !== String(beyond)) fault(`a figure typed past the track of "${got.id}" is not the figure the page works with`);
          await box.blur();
        }
      }
      const slide = page.locator('[data-boxes] .field:not([hidden]):not(:has([aria-invalid])) .slide:visible').last();
      if (await slide.count()) {
        const field = slide.locator('xpath=ancestor::*[@data-field][1]'), id = await field.getAttribute('data-field'), step = Number(await field.getAttribute('data-step'));
        const box = field.locator('.box input'), num = async () => Number((await box.inputValue()).replace(/,/g, ''));
        const was = await num();
        // The link leaves out a figure that is the page's opening one, so a place that lands on it is passed over.
        const linked = () => new URL(page.url()).searchParams.get(id);
        let moved = was;
        for (const to of (Number(await slide.inputValue()) > 500 ? [250, 120, 800] : [800, 930, 250])) {
          await slide.evaluate((el, to) => { el.value = String(to); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, to);
          moved = await num();
          if (moved !== was && linked() !== null) break;
        }
        if (moved === was) fault(`the slider of "${id}" did not move its box`);
        if (linked() !== String(moved)) fault(`the slider of "${id}" set the box to ${moved} but the link says ${linked()}`);
        await slide.focus(); await page.keyboard.press('ArrowRight');
        const stepped = await num(), max = Number(await field.getAttribute('data-max'));
        if (Math.abs(stepped - Math.min(max, moved + step)) > 1e-9) fault(`an arrow key on the slider of "${id}" moved ${moved} to ${stepped}, not by ${step}`);
        const at = await slide.evaluate((el) => [el.value, el.style.getPropertyValue('--p'), el.getAttribute('aria-valuetext')]);
        if (Math.abs(Number(at[0]) / 10 - parseFloat(at[1])) > 0.2 || !at[2]) fault(`the slider of "${id}" is drawn at ${at[1]} but stands at ${at[0]} of 1000`);
      }
      const txt = await page.evaluate(() => document.body.innerText);
      for (const bad of ['NaN', 'undefined', 'Infinity']) if (txt.includes(bad)) fault(`shows "${bad}" after a change`);
      if (name !== 'desktop') { await open(); await oneCard(page, fault); }
      if (name !== 'small phone') { await open(); await onward(page, fault); await paper(page, fault, ORIGIN + path); }
    }
    if (loaded / 1024 > SCRIPT_BUDGET_KB) fault(`loads ${(loaded / 1024).toFixed(1)} KB of script, over the ${SCRIPT_BUDGET_KB} KB budget`);
    heaviest = Math.max(heaviest, loaded);
    // Last, and on the page as it opens: on GitHub's machine a picture of the whole page leaves a touch screen answering as one with a
    // mouse until the next load (27-12-2026), and a table then says "Scroll" where it should say "Swipe".
    if (name !== 'small phone') { await open(); for (const m of await faint(page)) fault(`is hard to read in ${name === 'desktop' ? 'dark' : 'light'}: ${m}`); }
    await page.close();
  }
}

/** What a phone's "Share" opens: three actions a finger can hit, inside the screen, over the card and never moving it; a line that says a copied link carries
 * the figures; a summary in plain words whose address carries none; and Escape, or a tap elsewhere, puts it away. */
async function shared(page, fault) {
  const toast = () => page.locator('[data-toast]').textContent();
  if ((await toast()) !== 'Link copied — anyone with this link can see your entered figures.') fault(`a copied link says "${await toast()}"`);
  const tall = () => page.evaluate(() => document.querySelector('.calc .out').getBoundingClientRect().height), was = await tall();
  await page.locator('.share-card > summary').click();
  const menu = await page.evaluate(() => [...document.querySelectorAll('.share-card button')].map((b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth; }));
  if (menu.length !== 3 || menu.includes(false) || (await tall()) !== was) fault(`"Share" opens ${menu.length} actions (${menu}) and the card goes from ${was} to ${await tall()}px`);
  await page.keyboard.press('Escape');
  if (await page.locator('.share-card[open]').count()) fault('Escape does not close "Share"');
  await page.evaluate(() => { window.__copied = ''; });
  await page.locator('.share-card > summary').click();
  await page.locator('[data-copy="summary"]:visible').click();
  const text = await page.waitForFunction(() => window.__copied, null, { timeout: 2000 }).then((h) => h.jsonValue()).catch(() => ''), said = await page.evaluate(() => ({ at: location.pathname, figure: (document.querySelector('.headline-value') ?? document.querySelector('.problem')).textContent, name: document.querySelector('h1').textContent }));
  if (!text.startsWith(said.name) || !text.includes(said.figure) || !text.endsWith(`${SITE_URL}${said.at}`) || /[?&]\w+=|[?#]/.test(text)) fault(`"Copy summary" gives "${text}"`);
  if (await page.locator('.share-card[open]').count()) fault('"Share" stays open once an action is taken');
}

/** The page on paper: black on white, the case, its answer, one table and the assumptions, the clean address, and nothing that belongs to a screen. Printed from an address
 * with figures in it, that address is cleaned first and given back after. It is read on a page of its own, so that no later part of this check runs on one that was set to print. */
async function paper(from, fault, address) {
  const page = await from.beside();
  await page.goto(address, { waitUntil: 'load' });
  await page.waitForSelector('[data-calc][data-ready]', { state: 'attached', timeout: 15000 });
  const move = (by) => page.locator(`[data-boxes] .field:not([data-kind="choice"]):not([hidden]) button[data-step="${by}"]`).first().click();
  await move(1);
  // A box that opens at a scheme's limit is moved the other way.
  if (await page.locator('[data-out="answer"] .problem').count()) { await move(-1); await move(-1); }
  const before = page.url();
  await page.evaluate(() => { dispatchEvent(new Event('beforeprint')); });
  if (page.url().includes('?')) fault('prints with the figures in its address');
  await page.emulateMedia({ media: 'print' });
  const got = await page.evaluate((SITE) => {
    const seen = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', any = (q) => [...document.querySelectorAll(q)].filter(seen);
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m[3] === 0 ? null : m[0] * .3 + m[1] * .59 + m[2] * .11; };
    const words = any('main *').filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
    const boxes = [...document.querySelectorAll('[data-boxes] .field')].filter((f) => !f.hidden).length, table = document.querySelector('[data-out="years"] table'), ready = document.querySelector('[data-out="quick"] table');
    return {
      left: any('.top, .cats, .here, .bar, .now, .foot, .slide, .chip, .box, .share button, .share summary, .ad, .toast, dialog, #summary, #next, #formula, #faq, .related, .chart, .rows-chart').map((e) => e.className || e.tagName).slice(0, 4),
      want: ['.paper-top', 'h1', '.paper-case', '.headline-value', '.figures', '.worked', '.paper-foot'].filter((q) => !any(q).length),
      rows: document.querySelectorAll('.paper-case tr').length - boxes, tables: any('.grid').length, both: !!table && !!ready, all: table ? [...table.querySelectorAll('tbody tr')].filter((r) => !seen(r)).length : 0, breaks: any('.grid tbody tr').filter((r) => getComputedStyle(r).breakInside !== 'avoid').length,
      grey: words.filter((e) => lum(getComputedStyle(e).color) > 30).length, dark: any('main *, body').filter((e) => { const l = lum(getComputedStyle(e).backgroundColor); return l !== null && l < 250; }).length,
      foot: document.querySelector('.paper-foot').textContent, at: document.querySelector('.paper-case p').innerText.split('\n').pop(), clean: SITE + location.pathname, answer: document.querySelector('.headline-value').getBoundingClientRect().height,
    };
  }, SITE_URL);
  if (got.left.length) fault(`prints what belongs to a screen: ${got.left.join(', ')}`);
  if (got.want.length) fault(`prints without ${got.want.join(', ')}`);
  if (got.rows !== 0) fault(`the printed case has ${got.rows} row(s) more than the boxes in use`);
  if (got.tables > 1 || got.all || got.breaks) fault(`prints ${got.tables} tables, ${got.all} years short, ${got.breaks} rows free to break`);
  if (got.grey || got.dark) fault(`prints ${got.grey} part(s) not in black and ${got.dark} on a dark ground`);
  if (got.foot !== 'Generated in your browser on arthametic.com — indicative calculation for personal reference.' || got.at !== got.clean) fault(`the printed sheet says "${got.at}" and "${got.foot}"`);
  await page.emulateMedia({ media: null });
  await page.evaluate(() => { dispatchEvent(new Event('afterprint')); });
  if (page.url() !== before) fault(`the address is ${page.url()} after printing, not ${before}`);
  await page.close();
}

/** "Continue with these figures": the three cards follow the boxes, each in the figures it carries (beside its address, never in it: src/kit/chain.ts) and its answer, the copied link follows with
 * them, and the first card's page opens on the figures it was sent, with the answer the card promised and a canonical address that
 * carries none of them. */
async function onward(page, fault) {
  const cards = () => page.evaluate(() => [...document.querySelectorAll('[data-next]')].map((a) => ({ href: `${a.getAttribute('href')}?${a.dataset.chainParams}`, gives: a.querySelector('[data-gives] b').textContent, ask: a.querySelector('[data-ask]').textContent })));
  const link = () => page.locator('[data-copy="link"]').first().getAttribute('data-link');
  const settled = () => page.waitForFunction(() => { const a = [...document.querySelectorAll('[data-gives] b')]; return a.length === 3 && a.every((b) => b.textContent !== '…'); }, null, { timeout: 5000 }).catch(() => fault('a card under "Continue with these figures" never says its answer'));
  const moved = new Set(), at = await cards(), was = await link();
  // On a journey the step is said, every step is a link but the one the reader is on, and the links carry the figures as the cards do.
  const steps = () => page.evaluate(() => { const t = document.querySelector('.trail'); return t && { said: t.querySelector('p').textContent, now: [...t.querySelectorAll('li')].findIndex((l) => l.getAttribute('aria-current') === 'step') + 1, all: t.querySelectorAll('li').length, links: [...t.querySelectorAll('a')].map((a) => a.getAttribute('href') + (a.dataset.chainParams ? `?${a.dataset.chainParams}` : '')), low: [...t.querySelectorAll('a')].some((a) => a.getBoundingClientRect().height < 44), cut: [...t.querySelectorAll('li > *')].some((x) => x.scrollWidth > x.clientWidth + 1) }; });
  const step = await steps();
  if (step && (!step.said.startsWith(`Step ${step.now} of ${step.all} · `) || step.links.length !== step.all - 1 || step.low || step.cut)) fault(`the journey over the cards is not whole: ${JSON.stringify(step)}`);
  if (at.length !== 3) return fault(`has ${at.length} cards to go on to, not three`);
  // Each box is moved, to its last ready value and then its first where it has them and by three steps where it has not, until every card
  // has followed. (A card may stand still for one figure: a scheme takes no more than its limit.) Their script comes in at the first touch.
  const boxes = page.locator('[data-boxes] .trays > .field:not([hidden]), [data-boxes] .cells > .adds');
  for (let i = 0, n = await boxes.count(); i < n && moved.size < 3; i++) {
    const box = boxes.nth(i), ready = box.locator('button.chip:not([aria-pressed="true"]), label.chip:not(:has(input:checked))');
    for (const way of (await ready.count()) ? ['last', 'first'] : ['steps']) {
      if (way !== 'steps') await ready[way]().click();
      else for (let k = 0; k < 3; k++) await box.locator('button[data-step="1"]:visible').first().click({ timeout: 2000 }).catch(() => {});
      if (!moved.size) await page.waitForFunction((was) => [...document.querySelectorAll('[data-next]')].some((a, j) => `${a.getAttribute('href')}?${a.dataset.chainParams}` !== was[j]), at.map((c) => c.href), { timeout: 3000 }).catch(() => {});
      if (!(await page.locator('[data-out="answer"] .problem').count())) (await cards()).forEach((c, j) => { if (c.href !== at[j].href) moved.add(j); });
      if (moved.size === 3) break;
    }
  }
  if (await page.locator('[data-out="answer"] .problem').count()) return;
  if ((await link()) === was) fault('the copied link does not follow the boxes');
  // The last page of a journey may have no figure an earlier one asks for (a sale's tax says nothing of a salary); every other carries its own.
  const sent = !!step && step.links.some((l) => l.includes('?'));
  if (step && !sent && step.now < step.all) fault('no step of the journey carries the figures'); else if (sent && (await steps()).links.join() === step.links.join()) fault('the steps of the journey do not follow the boxes');
  if (moved.size < 3) fault(`only ${moved.size} of the three cards follow the boxes: ${at.map((c) => c.href).join(' ')}`);
  await settled();
  const card = (await cards()).find((c) => /\d/.test(c.gives)), there = await page.beside();
  await there.goto(ORIGIN + card.href, { waitUntil: 'load' });
  await there.waitForSelector('[data-calc][data-ready]', { state: 'attached', timeout: 15000 });
  const got = await there.evaluate(() => ({ says: document.querySelector('.answer').innerText + ' ' + [...document.querySelectorAll('[data-boxes] .box input')].map((i) => i.value).join(' '), canonical: document.querySelector('link[rel="canonical"]').href, bad: !!document.querySelector('.answer .problem') }));
  const flat = (s) => s.replace(/[\s₹]+/g, ' ').trim();
  if (got.bad || !flat(got.says).includes(flat(card.gives))) fault(`the card "${card.ask}" promises ${card.gives}, and ${card.href} opens without it`);
  if (got.canonical !== SITE_URL + card.href.split('?')[0]) fault(`${card.href} has the canonical address ${got.canonical}`);
  await there.close();
}

/** Every word in sight against what it stands on: 4.5 to 1, or 3 to 1 where the letters are large (WCAG 2.2, 1.4.3). The page is drawn
 * once without its letters, and the colours under each line of words are read from that picture, so a surface that shades from
 * one colour to another counts as it is where the words are. */
async function faint(page, tries = 3) {
  // From the top, where the bar that stays over a page lies on nothing but its own row.
  await page.evaluate(() => new Promise((ok) => { scrollTo({ top: 0, behavior: 'instant' }); setTimeout(ok, 120); }));
  const marked = () => page.evaluate(() => [...document.querySelectorAll('[aria-current]')].map((e) => e.textContent).join('|')), first = await marked();
  const bare = await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; color: transparent !important; -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; } svg text { fill: transparent !important; } .here { position: static !important; }' });
  const picture = (await page.screenshot({ fullPage: true, animations: 'disabled', scale: 'css' })).toString('base64');
  await bare.evaluate((el) => { el.textContent = '*, *::before, *::after { animation: none !important; transition: none !important; } .here { position: static !important; }'; });
  const out = await page.evaluate(async (picture) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + picture; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, cv.width, cv.height).data, dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), known = new Map();
    const rgba = (c) => { if (!known.has(c)) { dot.clearRect(0, 0, 1, 1); dot.fillStyle = c; dot.fillRect(0, 0, 1, 1); const d = dot.getImageData(0, 0, 1, 1).data; known.set(c, [d[0], d[1], d[2], d[3] / 255]); } return known.get(c); };
    const line = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }, lum = (c) => 0.2126 * line(c[0]) + 0.7152 * line(c[1]) + 0.0722 * line(c[2]);
    const out = new Map(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n; (n = walk.nextNode()); ) {
      const el = n.parentElement;
      if (!n.data.trim() || !el.getClientRects().length || el.closest('script, style, .sr, [hidden], [aria-hidden="true"], :disabled, dialog:not([open]), details:not([open]) > :not(summary)')) continue;
      const s = getComputedStyle(el), svg = el.closest('svg'), size = parseFloat(s.fontSize), want = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5;
      if (s.visibility === 'hidden' || (s.clipPath === 'inset(50%)' && el.offsetWidth <= 1)) continue;
      let fade = 1; for (let e = el; e; e = e.parentElement) fade *= +getComputedStyle(e).opacity;
      if (fade < 0.05) continue;
      const ink = rgba(svg ? s.fill : s.color), frame = el.closest('.scroller, nav div, nav, .insight p')?.getBoundingClientRect(), got = [];
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) {
        if (frame && (q.left < frame.left - 1 || q.right > frame.right + 1 || q.bottom > frame.bottom + 4)) continue; // out of its frame: not in sight
        for (let i = 0; i < 12; i++) for (const up of [0.3, 0.5, 0.7]) {
          const x = Math.round(q.left + scrollX + (q.width * (i + 0.5)) / 12), y = Math.round(q.top + scrollY + q.height * up), at = (y * cv.width + x) * 4;
          if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) continue;
          const under = [px[at], px[at + 1], px[at + 2]], k = ink[3] * fade, [hi, lo] = [lum(under.map((c, j) => ink[j] * k + c * (1 - k))), lum(under)].sort((p, q) => q - p);
          got.push((hi + 0.05) / (lo + 0.05));
        }
      }
      if (!got.length) continue;
      got.sort((p, q) => p - q);
      const worst = got[Math.floor(got.length * 0.08)], k = `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className ? '.' + el.className : ''}`;
      if (worst < want - 0.03 && !out.has(k)) out.set(k, `"${n.data.trim().slice(0, 40)}" (${k}) at ${worst.toFixed(2)} to 1`);
    }
    return [...out.values()].slice(0, 8);
  }, picture);
  await bare.evaluate((el) => el.remove());
  // The strip marks the part in view: were its mark to move between the picture and the reading, the two would not be of one page.
  return (await marked()) !== first && tries > 1 ? faint(page, tries - 1) : out;
}

/** Run in the page. The questions given to search engines stand on the page, in sight, with their answers word for word;
 * and any advertisement is where one may be, at the height kept for it. */
const asShown = () => {
  const out = [], flat = (s) => s.replace(/\s+/g, ' ').trim(), seen = (el) => !!el && el.getClientRects().length > 0;
  const heads = [...document.querySelectorAll('main #faq h3')].filter((h) => seen(h) && !h.closest('details'));
  const nodes = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => [JSON.parse(s.textContent)].flat());
  const asked = nodes.filter((n) => n['@type'] === 'FAQPage').flatMap((n) => n.mainEntity);
  for (const q of asked) {
    const h = heads.find((h) => flat(h.textContent) === q.name);
    if (!h) out.push(`tells search engines of a question it does not show: "${q.name}"`);
    else if (flat([...h.parentElement.querySelectorAll('p')].filter(seen).map((p) => p.textContent).join(' ')) !== q.acceptedAnswer.text) out.push(`gives search engines an answer that is not the one it shows to "${q.name}"`);
  }
  const calc = document.querySelector('.calc'), ads = [...document.querySelectorAll('[data-ad]')], before = (a, b) => !!(a.compareDocumentPosition(b) & 4);
  if (!ads.length && /adsbygoogle/.test(document.documentElement.outerHTML)) out.push('asks for advertisements with no box to put them in');
  const guide = document.querySelector('[data-guide]');
  if (!calc && !guide && ads.length) out.push('has an advertisement though it is no calculator and no guide');
  if ((!calc && !guide) || !ads.length) return out;
  const names = ads.map((a) => a.dataset.ad).sort().join();
  if (names !== 'desktop-rail,mid-content,result-anchor') out.push(`has these advertisement boxes: ${names}`);
  const slot = (n) => document.querySelector(`[data-ad="${n}"]`), working = document.querySelector('[data-part="working"]'), foot = (calc ?? document.querySelector('#summary')).getBoundingClientRect().bottom;
  for (const a of ads) {
    const box = a.querySelector('.ad-box').getBoundingClientRect(), n = a.dataset.ad;
    if (a.closest('.calc, [data-boxes], .answer, header') || !before(document.querySelector('h1'), a)) out.push(`puts the ${n} advertisement in the calculator or over the heading`);
    if (n === 'desktop-rail' ? seen(a) !== innerWidth >= 1200 : !seen(a)) out.push(`${seen(a) ? 'shows' : 'does not show'} the ${n} advertisement at ${innerWidth}px`);
    if (!seen(a)) continue;
    const want = n === 'desktop-rail' ? 600 : innerWidth >= 900 ? 280 : 250;
    if (Math.round(box.height) !== want || (n === 'desktop-rail' && Math.round(box.width) !== 300)) out.push(`keeps ${Math.round(box.width)} by ${Math.round(box.height)} px for the ${n} advertisement`);
    if (box.top < foot) out.push(`the ${n} advertisement starts above the foot of the calculator`);
  }
  // A guide: the first box under its summary, the second after a part of it, and none inside a part.
  if (guide) {
    const parts = [...document.querySelectorAll('.guide-part')];
    if (ads.some((a) => a.closest('.guide-part, #summary, #faq'))) out.push('puts an advertisement inside a part of the guide');
    if (!before(slot('result-anchor'), parts[0]) || !before(parts[1], slot('mid-content')) || !before(slot('mid-content'), document.querySelector('#faq'))) out.push('does not keep the advertisements under the summary and between two parts');
    return out;
  }
  if (!before(slot('result-anchor'), working)) out.push('puts the first advertisement after the working');
  if (!before(working, slot('mid-content')) || !before(slot('mid-content'), document.querySelector('.worked'))) out.push('does not put the middle advertisement between the working and the rules');
  return out;
};

/** Nothing on a page moves by itself once it is drawn (only Chromium counts it), whether the site's lettering is there at the first paint
 * or comes late: the letters of the first paint are kept for that visit (`font-display: optional` in src/styles/frame.css). */
const countShift = () => { if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) { window.__shift = (window.__shift ?? 0) + e.value; (window.__moved ??= []).push(...e.sources.map((s) => s.node?.className || s.node?.nodeName)); } }).observe({ type: 'layout-shift', buffered: true }); };
/** The most a page may move as it loads: a fifth of what search engines call good (0.1). Less is not a fault, but it is printed, so it is never lost. */
const SHIFT_MOST = 0.02, stirs = [];
async function still(page, fault, said) {
  const got = await page.evaluate(() => ({ shift: window.__shift ?? 0, moved: [...new Set(window.__moved ?? [])].slice(0, 4).join(', ') }));
  if (got.shift > 0.0005 && got.shift <= SHIFT_MOST) stirs.push(`${said} ${got.shift.toFixed(4)} (${got.moved})`);
  if (got.shift > SHIFT_MOST) fault(`moves as it loads: a layout shift of ${got.shift.toFixed(4)} (${got.moved})`);
}
/** The home page on a real laptop: the worked sum and the questions beside it end on the first screen at every tab, with nothing under them
 * moving as the tabs change, and each of the six cards stands whole between the header and the foot of the screen at every switch. */
async function homeLaptop(ctx, name, viewport) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`/ [${name}] ${m}`);
  await page.goto(ORIGIN + '/', { waitUntil: 'load' }); await page.waitForTimeout(600);
  const feet = new Set();
  for (const tab of await page.locator('[data-seg="tab"] button').all()) {
    await tab.click(); await page.waitForTimeout(900);
    const got = await page.evaluate(() => { const f = (s) => Math.ceil(document.querySelector(s).getBoundingClientRect().bottom + scrollY); return { 'worked sum': f('.spec-card'), 'way on': f('.spec-card .cta'), 'list of questions': f('.asked') }; });
    for (const [part, foot] of Object.entries(got)) if (foot > viewport.height) fault(`with "${await tab.innerText()}" open the ${part} ends at ${foot}px, off a screen of ${viewport.height}px`);
    feet.add(got['worked sum']);
  }
  // "Start with a decision": one row of four, each with its four ways on, straight over the list of every calculator.
  const start = await page.evaluate(() => { const s = document.querySelector('.start'), c = [...s.querySelectorAll(':scope > ul > li')].map((e) => e.getBoundingClientRect()); return { row: c.length === 4 && c.every((r) => Math.abs(r.top - c[0].top) < 1 && Math.abs(r.height - c[0].height) < 1), links: s.querySelectorAll('a[href]').length, next: s.nextElementSibling?.matches('[data-all]') }; });
  if (!start.row || start.links !== 16 || !start.next) fault(`"Start with a decision" is not one row of four over the list: ${JSON.stringify(start)}`);
  if (feet.size > 1) fault(`the worked sum changes height with its tabs (${[...feet].join(', ')}px)`);
  const room = viewport.height - 56 - 16, seen = new Set();
  const tall = async () => { for (const m of await page.evaluate((most) => [...document.querySelectorAll('.bento .card')].map((c) => [c.querySelector('h3').textContent, Math.ceil(c.offsetHeight)]).filter(([, h]) => h > most).map(([n, h]) => `the card "${n}" is ${h}px tall, over the ${most}px a screen has for it`), room)) if (!seen.has(m)) { seen.add(m); fault(m); } };
  await tall();
  const sizes = await page.evaluate(() => [...document.querySelectorAll('.bento .card')].map((c) => [c.offsetWidth, c.offsetHeight]));
  if (sizes.some(([w, h]) => Math.abs(w - sizes[0][0]) > 1 || Math.abs(h - sizes[0][1]) > 1 || h < w * 1.2)) fault(`the six cards are not upright and of one size: ${sizes.map((x) => x.join(' by ')).join(', ')}`);
  for (const b of await page.locator('.bento [data-seg] button').all()) { await b.click(); await page.waitForTimeout(60); await tall(); }
  // Each card as a reader first meets it leads to its calculator with "More options" shut from its head.
  const cards = await page.locator('.bento .card').count();
  for (let i = 0; i < cards; i++) {
    await page.goto(ORIGIN + '/', { waitUntil: 'load' });
    const card = page.locator('.bento .card').nth(i), title = await card.locator('h3').innerText();
    await card.scrollIntoViewIfNeeded(); await card.locator('[data-go]').click();
    await page.waitForFunction(() => document.querySelector('[data-calc][data-ready]'), null, { timeout: 15000 });
    const got = await page.evaluate(() => { const f = (e) => Math.ceil(e.getBoundingClientRect().bottom); return { open: !!document.querySelector('.calc details[open]'), foot: Math.max(f(document.querySelector('.calc')), f(document.querySelector('.calc .out'))), top: Math.round(scrollY) }; });
    if (got.open) fault(`"${title}" opens its calculator with "More options" open: ${page.url().slice(ORIGIN.length)}`);
    if (got.top !== 0) fault(`"${title}" opens its calculator ${got.top}px down the page`);
  }
  // An address opens "More options" only for a box in it that is not at its opening figure.
  for (const [query, want] of [['rise=0.5', false], ['amount=5000000&after=2', false], ['rise=0', true], ['rise=1', true]]) {
    await page.goto(`${ORIGIN}/home-loan-emi-calculator/?${query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('[data-calc][data-ready]'), null, { timeout: 15000 });
    if ((await page.locator('.calc details[open]').count()) > 0 !== want) fault(`/home-loan-emi-calculator/?${query} opens with "More options" ${want ? 'shut' : 'open'}`);
  }
  await page.close();
}

/** What a reader sees wrong at a glance, held on every calculator at every size (the owner, 27-12-2026):
 * 1. no figure in a box is cut, as the page opens and with one crore typed in every rupee box that takes it;
 * 2. the title over the chart is one line, clear of every button and of its neighbours;
 * 3. no hollow: in the answer and in each card of the formula, at most 48 px between one thing seen and the next one down. */
const quality = () => {
  const out = [], VOID = 48, seenBox = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > 0 && !e.closest('.sr') && r.width > 1; };
  // 1. The boxes, "More options" opened to read those in it and shut again.
  const more = document.querySelector('.calc details.more'), was = more?.open;
  if (more) more.open = true;
  const boxes = [...document.querySelectorAll('[data-boxes] .box input')].filter((e) => e.getClientRects().length);
  if (!boxes.length) out.push('has no figure box to read');
  const cut = (when) => { for (const i of boxes) if (i.scrollWidth > i.clientWidth + 1) out.push(`cuts "${i.value}" in "${i.closest('.field').dataset.field}" by ${i.scrollWidth - i.clientWidth}px ${when}`); };
  cut('as it opens');
  const kept = boxes.map((i) => i.value);
  // Only the drawing of the box is in question here: the value is set without an event, so nothing is worked from it.
  for (const i of boxes) if (i.closest('.field').dataset.kind === 'rupees' && Number(i.closest('.field').dataset.max) >= 1e7) i.value = '1,00,00,000';
  cut('with one crore typed');
  boxes.forEach((i, n) => { i.value = kept[n]; });
  if (more) more.open = was;
  // 2. The titles in the output panel.
  for (const h of document.querySelectorAll('.years-sheet h2')) {
    if (!h.getClientRects().length) continue;
    const g = document.createRange(); g.selectNodeContents(h);
    const lines = new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size, b = h.getBoundingClientRect(), words = g.getBoundingClientRect();
    if (b.height > 28 || lines > 1) out.push(`the chart title "${h.textContent}" takes ${lines} line(s), ${Math.round(b.height)}px`);
    for (const o of [...document.querySelectorAll('.calc button, .title button'), ...h.parentElement.children]) {
      if (o === h || !o.getClientRects().length) continue;
      const r = o.getBoundingClientRect();
      if (r.right > words.left + 1 && r.left < words.right - 1 && r.bottom > words.top + 1 && r.top < words.bottom - 1) out.push(`the chart title "${h.textContent}" and ${o.className || o.tagName} lie over each other`);
    }
  }
  // 3. Everything drawn in a card, down the page: words, and the parts that are a picture (a bar, a rule, a drawing).
  const hollow = (card, name) => {
    if (!card) return;
    const spots = [];
    for (const e of card.querySelectorAll('*')) {
      if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
      if (!seenBox(e)) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()), s = getComputedStyle(e), r = e.getBoundingClientRect();
      const picture = e.tagName.toLowerCase() === 'svg' || ((!e.children.length || e.closest('.draw')) && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || s.backgroundImage !== 'none')) || e.tagName === 'BUTTON';
      if (own || picture) spots.push([r.top, r.bottom, e]);
    }
    spots.sort((a, b) => a[0] - b[0]);
    let foot = spots[0]?.[1] ?? 0, last = spots[0]?.[2];
    for (const [top, bottom, e] of spots) {
      if (top - foot > VOID) out.push(`${Math.round(top - foot)}px of nothing in ${name}, between "${last.textContent.trim().slice(0, 24) || last.className}" and "${e.textContent.trim().slice(0, 24) || e.className}"`);
      if (bottom > foot) { foot = bottom; last = e; }
    }
    if (!spots.length) out.push(`nothing to be seen in ${name}`);
  };
  hollow(document.querySelector(innerWidth < 1024 ? '.calc .out' : '.answer'), 'the answer');
  hollow(document.querySelector('#formula .plate'), 'the formula card');
  hollow(document.querySelector('#formula .rule-card'), 'the card of the drawn rule');
  return out;
};

/** One calculator on a real laptop: opened with nothing in its address, the whole of it (every main box, the answer, the chart) ends above
 * the foot of the screen with "More options" shut, and nothing that stays on the screen while a reader scrolls lies over the strip "On this
 * page". "More options" is the foot of the boxes' card; the output panel keeps its height and stays in view, whole, as they are worked. */
async function laptop(ctx, name, viewport, path) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`${path} [${name}] ${m}`);
  await page.goto(ORIGIN + path, { waitUntil: 'load' });
  await page.waitForFunction(() => document.fonts.status === 'loaded' && document.querySelector('[data-calc][data-ready]'), null, { timeout: 15000 });
  const got = await page.evaluate(() => {
    const at = (el) => el.getBoundingClientRect(), foot = (els) => Math.ceil(Math.max(0, ...[...els].filter((e) => e.getClientRects().length).map((e) => at(e).bottom)));
    const calc = document.querySelector('.calc'), sheets = [...calc.querySelectorAll('.years-sheet')], top = document.querySelector('.top'), band = at(document.querySelector('.title')), copy = document.querySelector('.title [data-copy="link"]'), acts = [...document.querySelectorAll('.share-head button')].map((b) => b.getBoundingClientRect()), out = calc.querySelector('.out'), boxes = calc.querySelector('.boxes');
    const halves = [calc.querySelector('.answer'), ...sheets].filter((e) => e.getClientRects().length).map(at);
    return { calc: foot([calc]), boxes: foot(calc.querySelectorAll('[data-boxes] .trays .field')), answer: foot(calc.querySelectorAll('.headline-value')), chart: foot(sheets), open: !!calc.querySelector('details[open]'),
      bar: Math.round(at(top).height), band: Math.round(band.height), copy: !!copy && copy.getClientRects().length > 0 && at(copy).bottom <= band.bottom + 1 && at(copy).top >= band.top - 1 && Math.abs(at(copy).right - at(calc).right) <= 1 && at(copy).left > at(document.querySelector('h1')).left, acts: acts.length === 3 && acts.every((a) => Math.abs(a.top - acts[0].top) <= 1 && Math.abs(a.height - acts[0].height) <= 1) && acts[0].left > at(document.querySelector('.title h1')).left + (() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.title h1')); return at(r).width; })() + 8, copies: [...document.querySelectorAll('[data-copy="link"]')].filter((e) => e.getClientRects().length).length,
      input: Math.round(at(boxes).width), share: at(boxes).width / at(calc).width, level: Math.round(at(out).top - at(boxes).top), slack: Math.round(at(out).bottom - Math.max(...halves.map((h) => h.bottom))),
      narrow: [...calc.querySelectorAll('.field[data-kind="rupees"]')].filter((f) => f.getClientRects().length && !f.closest('.cells') && at(f).width < at(boxes).width * .8).map((f) => f.dataset.field),
      loose: (() => { const f = [...calc.querySelectorAll('.trays > .field')].filter((e) => e.getClientRects().length); return f.filter((e) => at(e).width < at(boxes).width * .8 && !f.some((o) => o !== e && Math.abs(at(o).top - at(e).top) < 2)).map((e) => e.dataset.field); })(),
      svg: [...calc.querySelectorAll('.chart svg')].map((e) => at(e).width / at(e).height)[0] ?? 1, bars: Math.round([...calc.querySelectorAll('.chart svg')].map((e) => at(e).height)[0] ?? 999), out: Math.round(at(out).height) };
  });
  if (got.open) fault('opens with "More options" open');
  if (!got.answer || !got.boxes) fault('has no answer or no main box');
  // The title has lines of its own, one under the other, and air over and under them. How tall that makes it is a matter for the eye.
  const lines = await page.evaluate(() => { const at = (s) => document.querySelector(s).getBoundingClientRect(), crumbs = at('.title .crumbs'), h1 = at('.title h1'), p = at('.title .page-head p'); return { order: crumbs.bottom <= h1.top + 1 && h1.bottom <= p.top + 1, over: Math.round(crumbs.top - at('.top').bottom), under: Math.round(at('.calc').top - p.bottom) }; });
  if (!lines.order) fault('the crumbs, the name and the line under it do not stand one under the other');
  if (lines.over < 14 || lines.under < 14) fault(`the title has ${lines.over}px over it and ${lines.under}px under it, under 14`);
  const short = await page.evaluate(() => [...document.querySelectorAll('.calc .trays .box')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 42).length);
  if (short) fault(`${short} box(es) stand under 42px tall`);
  // The boxes have a column wide enough for a figure of eleven characters, a rupee box has all of it, and no half stands alone.
  if (got.input < 400 || got.share < .39 || got.share > .43) fault(`the boxes have ${got.input}px, ${Math.round(got.share * 100)}% of the calculator, not 40 to 42% and 400px or more`);
  if (got.narrow.length) fault(`rupee box(es) in half a column: ${got.narrow.join(', ')}`);
  if (got.loose.length) fault(`half a row stands alone: ${got.loose.join(', ')}`);
  if (got.level !== 0) fault(`the output panel starts ${got.level}px off the boxes`);
  if (got.slack > 1) fault(`the output panel is ${got.slack}px taller than what it holds`);
  if (got.svg > 3) fault(`the chart is ${got.svg.toFixed(1)} times as wide as it is tall, over 3`);
  if (got.bars < BARS_LEAST) fault(`the chart's bars have ${got.bars}px to stand in, under ${BARS_LEAST}`);
  if (got.out < OUT_LEAST) fault(`the output panel is ${got.out}px tall, under ${OUT_LEAST}`);
  if (!got.acts) fault('"Copy summary", "Print / PDF" and "Copy link" do not stand on one line, clear of the page\'s name');
  if (!got.copy || got.copies !== 1) fault('the one button that copies the link is not at the right of the title\'s row');
  for (const m of await page.evaluate(quality)) fault(m);
  if (await page.locator('.calc details.more').count()) {
    // "More options" is the foot of the boxes' own card, shut and open: never a drawer under the answer. Opening it lengthens that card alone.
    const read = () => page.evaluate(() => {
      const at = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY, width: r.width, height: r.height }; };
      return { more: at('.calc details.more'), card: at('.calc .inputs'), out: at('.calc .out'), boxes: at('.calc .boxes'), wide: [...document.querySelectorAll('.calc details.more .field')].filter((f) => f.getClientRects().length).map((f) => f.getBoundingClientRect().width) };
    });
    const inside = (g, when) => { if (g.more.width > g.card.width + 1 || g.more.left < g.card.left - 1 || g.more.right > g.card.right + 1 || g.more.bottom > g.card.bottom + 1 || g.more.right > g.out.left) fault(`"More options" (${Math.round(g.more.width)}px wide) is not inside the card of the boxes (${Math.round(g.card.width)}px) ${when}`); };
    const shut = await read(); inside(shut, 'shut');
    await page.locator('.calc details.more > summary').click();
    const open = await read(); inside(open, 'open');
    if (Math.abs(open.out.height - shut.out.height) > 10) fault(`opening "More options" changes the output panel by ${Math.round(open.out.height - shut.out.height)}px, over 10`);
    if (Math.abs(open.boxes.height - shut.boxes.height) > 1) fault(`opening "More options" moves the main boxes by ${Math.round(open.boxes.height - shut.boxes.height)}px`);
    if (open.card.height <= shut.card.height || !open.wide.length || Math.max(...open.wide) > open.card.width) fault('opening "More options" does not lengthen the card of the boxes, or a box in it is wider than the card');
    // With its last box brought to the foot of the screen the whole answer is still beside it, whole and clear of the header.
    const stay = await page.evaluate(async () => {
      const more = document.querySelector('.calc details.more'), out = document.querySelector('.calc .out'), bar = document.querySelector('.top').getBoundingClientRect().height;
      scrollTo({ top: Math.max(0, more.getBoundingClientRect().bottom + scrollY - innerHeight + 8), behavior: 'instant' });
      await window.__drawn();
      const r = out.getBoundingClientRect(), got = { top: Math.round(r.top), foot: Math.round(r.bottom), bar, tall: innerHeight }; scrollTo({ top: 0, behavior: 'instant' });
      return got;
    });
    // An output taller than the screen under the header cannot be whole on it; one that fits must be.
    if (stay.foot - stay.top + stay.bar + 12 <= stay.tall && (stay.top < stay.bar || stay.foot > stay.tall)) fault(`the answer and its chart run from ${stay.top} to ${stay.foot}px of a screen of ${stay.tall}px, under a header of ${stay.bar}px, when the last of "More options" is worked`);
    await page.locator('.calc details.more > summary').click();
  }
  tallest[viewport.height] = Math.max(tallest[viewport.height] ?? 0, got.calc);
  for (const m of await strip(page)) fault(m);
  if (viewport.height > 700) { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await steady(page, fault, viewport, path); }
  await page.close();
}
/** The stability gate. A calculator keeps its height: the output panel moves 32 px at most as the salary goes from ₹10 lakh to ₹2 crore, never
 * down to the strip under it; a page opened from a link with figures in it stands as it was first painted; and the height of the window (a browser's
 * bars coming and going) changes nothing. The last is what made the page "enlarge" after it had loaded, until 27-12-2026. */
const STEADY = 32;
async function steady(page, fault, viewport, path) {
  const ready = () => page.waitForFunction(() => document.fonts.status === 'loaded' && document.querySelector('[data-calc][data-ready]'), null, { timeout: 15000 });
  const now = () => page.evaluate(async () => {
    await window.__drawn();
    const at = (s) => document.querySelector(s).getBoundingClientRect(), out = at('.calc .out');
    return { out: Math.round(out.height), boxes: Math.round(at('.calc .inputs').height), foot: Math.round(out.bottom - at('[data-here]').top), wide: Math.round(at('.calc .headline-value').right - at('.calc .answer').right), shown: [...document.querySelectorAll('.calc .scale')].filter((e) => e.getClientRects().length).length };
  });
  const first = await now();
  const gap = Math.abs(first.boxes - first.out);
  if (gap > LEVEL) fault(`the boxes are ${first.boxes}px tall and the output ${first.out}px, ${gap} apart, over ${LEVEL}`);
  apart = Math.max(apart, gap);
  for (const m of await anyLetters(page, '.field-head')) fault(m);
  // The window's own height.
  for (const height of [viewport.height - 40, viewport.height + 60]) {
    await page.setViewportSize({ ...viewport, height });
    const got = await now();
    if (got.out !== first.out || got.boxes !== first.boxes) fault(`a window ${height}px tall changes the calculator from ${first.boxes} and ${first.out}px to ${got.boxes} and ${got.out}px`);
  }
  await page.setViewportSize(viewport);
  if (path === '/income-tax-calculator/') {
    const seen = [];
    for (const salary of [1000000, 1500000, 3000000, 20000000]) {
      const box = page.locator('[data-field="salary"] .box input'); await box.fill(String(salary)); await box.blur();
      const got = await now(); seen.push(got);
      if (got.foot > 0) fault(`at a salary of ${salary} the output panel runs ${got.foot}px over the strip "On this page"`);
      if (got.wide > -16) fault(`at a salary of ${salary} the headline ends ${-got.wide}px from the edge of its half, under 16`);
      if (got.shown !== 2) fault(`at a salary of ${salary} the scale or the slabs are not there`);
    }
    const swing = Math.max(...seen.map((x) => x.out)) - Math.min(...seen.map((x) => x.out));
    if (swing > STEADY) fault(`the output panel moves ${swing}px between a salary of ₹10 lakh and ₹2 crore, over ${STEADY}`);
  }
  const linked = { '/income-tax-calculator/': '?salary=20000000', '/home-loan-emi-calculator/': '?rise=1&after=5', '/retirement-calculator/': '?saved=1000000', '/swp-calculator/': '?corpus=20000000&monthly=200000' }[path];
  if (linked) {
    await page.addInitScript(() => {
      window.heights = [];
      const see = () => { const c = document.querySelector('.calc'); if (c && document.querySelector('[data-here]')) heights.push(Math.round(c.getBoundingClientRect().height)); if (!document.querySelector('[data-calc][data-ready]')) requestAnimationFrame(see); else requestAnimationFrame(() => { heights.push(Math.round(c.getBoundingClientRect().height)); window.drawn = true; }); };
      requestAnimationFrame(see);
    });
    // The script comes 400 ms late, as on a slow line, so the page is painted before it has run: on a fast machine nothing else shows a page that grows.
    await page.route(/\.js(\?|$)/, async (r) => { await new Promise((go) => setTimeout(go, 400)); await r.continue(); });
    await page.goto(ORIGIN + path + linked, { waitUntil: 'load' }); await ready();
    // Until the page has drawn itself with the link's figures in it, however long a busy machine takes: a fixed wait once read no height at all.
    await page.waitForFunction(() => window.drawn, null, { timeout: 15000 });
    const h = await page.evaluate(() => heights);
    if (!h.length || Math.max(...h) - Math.min(...h) > STEADY) fault(`opened from a link the calculator goes from ${Math.min(...h)} to ${Math.max(...h)}px after it is first painted`);
  }
}
/** The boxes' card and the output end within 4 px of each other as the page opens. */
const LEVEL = 4;
/** What a laptop has room for is used: the output is never pressed under 470 px, nor a chart's bars under 130. */
const OUT_LEAST = 470, BARS_LEAST = 130;
let apart = 0;
/** A row of one name and one figure is as tall in the device's letters as in the site's, so nothing moves if the site's come late: GitHub's run of
 * 27-12-2026 saw a card grow by 4 px that way, a pixel a row.
 * Fixed-width letters are far wider than any device's own, so with them a name is held to its line, and the sentence under the figures to its lines: they stand for odd heights, not for width. */
async function anyLetters(page, rows) {
  return page.evaluate((rows) => {
    const tall = () => [...document.querySelectorAll(rows)].map((e) => e.getBoundingClientRect().height), ours = tall(), say = document.querySelector('.insight p')?.getBoundingClientRect().height ?? 0, style = document.head.appendChild(document.createElement('style')), out = [];
    for (const name of ['serif', 'sans-serif', 'monospace']) { style.textContent = `body, button, input { font-family: ${name} !important; }${name === 'monospace' ? ` :is(${rows}, .chart, .rows-chart, .scale) * { white-space: nowrap !important; } .ends .split-key { flex-wrap: nowrap !important; } .insight p { height: ${say}px; overflow: hidden; }` : ''}`; const n = tall().filter((h, i) => Math.abs(h - ours[i]) > .05).length; if (n) out.push(`${n} row(s) (${rows}) change height when drawn in ${name}`); }
    style.remove();
    return out;
  }, rows);
}
/** One live figure on a phone. Read from head to foot, the screen never holds the answer twice in things that stay as the page scrolls, and once the answer
 * card has gone up off it the bar is there and says what the card says. */
async function oneFigure(page) {
  return page.evaluate(async () => {
    const plain = (e) => e.textContent.replace(/\s+/g, ''), out = new Set(), says = plain(document.querySelector('.answer .headline-fig, .answer .headline-value')), seen = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; };
    for (let y = 0; y < document.documentElement.scrollHeight - innerHeight; y += Math.round(innerHeight * .6)) {
      scrollTo({ top: y, behavior: 'instant' });
      // The bar comes and goes a moment after the scroll, later on a busy machine: a fault is one that is still there after a second and a half.
      const read = () => {
        const wrong = [], live = [...document.querySelectorAll('[data-bar], [data-now]')].filter(seen), card = document.querySelector('.calc .out').getBoundingClientRect(), figure = document.querySelector('.answer .headline').getBoundingClientRect();
        if (live.length > 1) wrong.push(`${live.length} badges say the answer at once`);
        if (figure.bottom < 0 && live.length !== 1) wrong.push('nothing says the answer once the figure at the head of its card is off the screen');
        if (card.bottom > 60 && card.top >= 0 && live.length) wrong.push('the bar says the answer over the card that says it');
        if (live[0] && !plain(live[0].querySelector('b')).startsWith(says)) wrong.push(`the bar says "${live[0].querySelector('b').textContent}" and the card "${says}"`);
        return wrong;
      };
      let wrong;
      for (let tries = 0; tries < 25; tries++) { await new Promise((r) => setTimeout(r, 60)); wrong = read(); if (!wrong.length) break; }
      for (const m of wrong) out.add(m);
    }
    scrollTo({ top: 0, behavior: 'instant' });
    return [...out];
  });
}
/** The home page on a laptop stands still as the window's height changes: its hero and its cards keep their size. */
async function homeSteady(ctx, name, viewport) {
  const page = await ctx.newPage();
  await page.goto(ORIGIN + '/', { waitUntil: 'load' });
  const now = () => page.evaluate(async () => { await window.__drawn(); return ['.hero', '.bento', '.bento > .card'].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().height)).join(', '); });
  const first = await now();
  for (const height of [viewport.height - 60, viewport.height + 60]) { await page.setViewportSize({ ...viewport, height }); const got = await now(); if (got !== first) faults.push(`/ [${name}] a window ${height}px tall changes the hero and the cards from ${first} to ${got}px`); }
  await page.close();
}
/** The home page's cards of a curve on a phone: each line is drawn from its first year to its last, with nothing cut off it, from the moment it is seen. */
async function curves(ctx, name) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`/ [${name}] ${m}`);
  await page.goto(ORIGIN + '/', { waitUntil: 'load' });
  const n = await page.locator('.curve').count();
  if (!n) fault('the home page has no card with a curve');
  for (let i = 0; i < n; i++) {
    await page.locator('.curve').nth(i).evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const got = await page.locator('.curve').nth(i).evaluate((e) => {
      const svg = e.querySelector('svg'), line = svg.querySelector('.line'), s = getComputedStyle(svg), a = line.getBoundingClientRect(), b = svg.getBoundingClientRect();
      const end = Math.max(...[...e.querySelectorAll('.pin')].map((p) => p.getBoundingClientRect().left));
      return { clip: s.clipPath, off: getComputedStyle(line).strokeDashoffset, share: a.width / b.width, ends: Math.abs(a.right - end) < 4, seen: +getComputedStyle(e.querySelector('.pin') ?? e).opacity, name: e.closest('.card').querySelector('h2, h3')?.textContent.trim() };
    });
    if (got.clip !== 'none' || got.off !== '0px') fault(`the curve of "${got.name}" is uncovered bit by bit (${got.clip}, ${got.off}): a phone that stops part way leaves it cut`);
    // It reaches the last year, or the marked year the money ends in.
    if (got.share < 0.98 && !got.ends) fault(`the curve of "${got.name}" stops at ${Math.round(got.share * 100)}% of its years, at no marked year`);
  }
  await page.close();
}
/** Scrolled from its head to its foot by half a screen at a time: whatever is fixed or stays in place lies clear of the strip, but the strip's own parts. */
const strip = (page) => page.evaluate(async () => {
  const here = document.querySelector('[data-here]'), out = new Set();
  // What stays while the page scrolls is known by its style; only these can come to lie over the strip.
  const stays = [...document.querySelectorAll('body *')].filter((el) => !here.contains(el) && !el.contains(here) && /fixed|sticky/.test(getComputedStyle(el).position));
  let held = false;
  for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(innerHeight / 2)) {
    scrollTo({ top: y, behavior: 'instant' });
    await window.__drawn();
    const s = here.getBoundingClientRect();
    if (s.bottom < 0 || s.top > innerHeight) continue;
    // Below 1024 px the bar at the head of the screen is the one place the answer follows the reader; the strip shows its own from there up.
    const pill = here.querySelector('[data-now]'), shown = pill.getClientRects().length > 0;
    if (shown !== innerWidth >= 1024) out.add(shown ? 'the strip shows the answer again on a phone, under the bar that already says it' : 'the strip does not show the answer on a desk');
    if (!shown) { held ||= Math.abs(s.top - parseFloat(getComputedStyle(here).top)) < 1.5; }
    const now = shown ? pill.getBoundingClientRect() : s, names = here.querySelector('div').getBoundingClientRect();
    if (now.top < s.top - 0.5 || now.bottom > s.bottom + 0.5 || (shown && now.left < names.right - 0.5) || now.right > innerWidth) out.add('the answer in the strip lies over its links or out of the strip');
    const stuck = Math.abs(s.top - parseFloat(getComputedStyle(here).top)) < 1.5;
    held ||= stuck;
    for (const el of stays) {
      const r = el.getBoundingClientRect();
      if (!el.getClientRects().length || el.closest('.scroller, dialog') || !r.width || !r.height || r.bottom <= s.top + 0.5 || r.top >= s.bottom - 0.5 || r.right <= s.left || r.left >= s.right) continue;
      // At the foot of its part the strip leaves with the page, up under the header: that is no collision, from the first half pixel that would else be read as one.
      if (el.matches('.top') && s.top < parseFloat(getComputedStyle(here).top) - 0.5) continue;
      if (getComputedStyle(el).position === 'fixed' || el.matches('.top, .bar')) out.add(`${el.className || el.tagName} lies over the strip "On this page"`);
    }
  }
  if (!held) out.add('the strip "On this page" never stays under the header');
  return [...out];
});
/** Below 1024 px the answer and its chart are one card over the boxes (the owner, 27-12-2026): one coloured sheet, with nothing coloured under the boxes. "Chart" puts the
 * drawing in the breakdown's place with the figure still over it, and neither the card nor a box under it moves by a pixel; the drawing follows a slider, and a redraw
 * keeps it on show. Without a chart there are no buttons. Read by its place on the screen, since a shift that follows a tap is not counted by the browser. */
// The card was held to 290 px, and to leaving the whole first box on the first screen. That squashed its lines to 20 px and its chart to 100 (the owner, 28-12-2026).
// What is held now is the other way about: room for each line and for the drawing, and an end before the card outgrows the screen.
const CARD_LEAST = 380, CARD_TALLEST = 480, LINE_LEAST = 36, DRAWN_LEAST = 120;
async function oneCard(page, fault) {
  const read = () => page.evaluate(() => {
    const at = (e) => e.getBoundingClientRect(), calc = document.querySelector('.calc'), out = calc.querySelector('.out'), o = at(out), boxes = at(calc.querySelector('.boxes')), seen = (e) => !!e && e.getClientRects().length > 0 && at(e).width > 1 && getComputedStyle(e).visibility === 'visible';
    const within = (e) => at(e).top >= o.top && at(e).bottom <= o.bottom + 0.5 && at(e).left >= o.left && at(e).right <= o.right + 0.5;
    const painted = [...calc.querySelectorAll('.dark')].filter((e) => seen(e) && getComputedStyle(e).backgroundImage !== 'none'), drawing = out.querySelector('.chart svg, .rows-chart'), slide = calc.querySelector('.boxes .field:not([hidden]) .slide');
    const swap = [...out.querySelectorAll('.views button')].filter(seen);
    // A finger 21 px over or under a button's middle still lands on it.
    const reach = swap.every((b) => { const r = at(b), x = r.left + r.width / 2, y = r.top + r.height / 2; return [-21, 21].every((d) => document.elementFromPoint(x, y + d)?.closest('button') === b); });
    return { painted: painted.length, first: painted[0] === out && o.bottom <= boxes.top, tall: o.height, top: o.top + scrollY, boxes: boxes.top + scrollY, swap: swap.length, reach, pressed: swap.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.show).join(),
      figure: seen(out.querySelector('.headline-value')) && within(out.querySelector('.headline-value')), says: out.querySelector('.headline-value')?.textContent, all: out.textContent, lines: [...out.querySelectorAll('.answer :is(.figures, .split, .insight)')].filter(seen).length, drawn: seen(drawing) && within(drawing) && at(drawing).height >= 40, art: drawing?.outerHTML ?? '', has: !!drawing,
      slide: slide ? Math.round(at(slide).bottom + scrollY) : null, over: [...out.querySelectorAll('.headline-label, .headline-value, .figures > div, .split-key, .at, .ends, .rows-chart > div > *, .slip')].filter((e) => seen(e) && (!within(e) || e.scrollWidth > e.clientWidth + 1)).map((e) => `${e.className || e.tagName} "${e.textContent.trim().slice(0, 40)}"`) };
  });
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  const plain = await read(), same = (a, b) => ['tall', 'top', 'boxes'].filter((k) => Math.abs(a[k] - b[k]) > 0.5).map((k) => `${k} ${a[k]} to ${b[k]}`).join(', ');
  if (plain.painted !== 1 || !plain.first) fault(`shows ${plain.painted} coloured card(s) in the calculator, not the one over the boxes`);
  if (!plain.figure || !plain.lines) fault('the card does not open on the answer with its breakdown');
  if (plain.over.length) fault(`the breakdown runs past its card or its line: ${plain.over.join('; ')}`);
  if (plain.swap !== (plain.has ? 2 : 0)) fault(`has ${plain.swap} button(s) to change the card, with ${plain.has ? 'a' : 'no'} chart to show`);
  if (!plain.has || plain.swap !== 2) return;
  if (plain.drawn || plain.pressed !== 'breakdown') fault('the card does not open on its breakdown');
  if (!plain.reach) fault('"Breakdown" and "Chart" are under 44 px to a finger');
  await page.locator('[data-show="chart"]').click();
  const chart = await read();
  if (!chart.drawn || !chart.figure || chart.lines || chart.pressed !== 'chart') fault(`"Chart" does not put the chart in the breakdown's place under the answer: ${JSON.stringify({ ...chart, art: undefined, all: undefined })}`);
  if (chart.painted !== 1) fault(`"Chart" shows ${chart.painted} coloured cards`);
  if (chart.over.length) fault(`the chart runs past its card or its line: ${chart.over.join('; ')}`);
  if (same(plain, chart)) fault(`"Chart" moves the page: ${same(plain, chart)}`);
  // Every slider in turn, up or, where that has no answer, down again: the card follows, and at least one moves the drawing while it is in sight.
  const sliders = page.locator('.boxes .field:not([hidden]) .slide'), slideBy = (i, by) => sliders.nth(i).evaluate((e, by) => { e.value = String(+e.value + (+e.value > 500 ? -by : by)); for (const n of ['input', 'change']) e.dispatchEvent(new Event(n, { bubbles: true })); }, by);
  let drew = 0;
  for (let i = 0; i < await sliders.count(); i++) {
    const was = await read();
    await slideBy(i, 120);
    let is = await read();
    if (is.says === undefined) {
      // These figures have no answer: the card says why in the answer's place, its buttons are put away, and no box jumps.
      if (is.swap || is.tall < was.tall - 20) fault(`with no answer to give the card shows ${is.swap} buttons and goes from ${was.tall}px to ${is.tall}px`);
      await sliders.nth(i).evaluate((e, by) => { e.value = String(by); for (const n of ['input', 'change']) e.dispatchEvent(new Event(n, { bubbles: true })); }, 0);
      is = await read();
      if (is.says === undefined) { await page.goto(page.url().split('?')[0]); await page.waitForSelector('[data-ready]'); await page.locator('[data-show="chart"]').click(); continue; }
    }
    if (is.all === was.all && is.art === was.art) fault(`slider ${i + 1} changes nothing in the card`);
    if (is.art !== was.art) drew++;
    if (!is.drawn || is.pressed !== 'chart') fault('a slider puts the chart away');
    if (is.over.length) fault(`with slider ${i + 1} moved the chart runs past its card or its line: ${is.over.join('; ')}`);
  }
  if (await sliders.count() && !drew) fault('no slider moves the chart');
  const last = await read();
  await page.locator('[data-show="breakdown"]').click();
  const again = await read();
  if (again.drawn || again.pressed !== 'breakdown' || (again.says !== undefined && !again.lines)) fault('"Breakdown" does not bring the breakdown back');
  if (same(last, again)) fault(`"Breakdown" moves the page: ${same(last, again)}`);
}
/** A tablet and a narrow window: the same one card, on every calculator. Movement is counted on the first visit, the page as built;
 * only then is late lettering let in to read the layout, as in `visit`. Counted together, the check would see a move it made itself. */
async function tablet(ctx, name, viewport, path) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`${path} [${name}] ${m}`);
  page.on('pageerror', (e) => fault(`error: ${e.message}`));
  const open = async () => { await page.goto(ORIGIN + path); await page.waitForSelector('[data-ready]'); await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 15000 }); await page.evaluate(() => window.__drawn()); };
  await open();
  await still(page, fault, `${path} [${name}]`);
  await lettered(page);
  await open();
  await oneCard(page, fault);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) fault('is wider than the screen');
  await page.close();
}

/** A calculator on a phone: "Share" stands in the answer card clear of the words over it and of the card's edge,
 * the strip opens at its start with "Calculator" whole, and the page ends where its foot does, on one colour. */
async function phone(page, fault) {
  const got = await page.evaluate(() => {
    const at = (s) => document.querySelector(s).getBoundingClientRect(), copy = at('.share-card > summary'), card = at('.calc .out');
    // Its distance from the nearest words, whichever side of it they are on.
    const words = [...document.querySelectorAll('[data-out="answer"] *')].filter((e) => !e.children.length && e.textContent.trim() && !e.closest('.case')).flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; });
    const near = Math.min(...words.map((w) => Math.max(w.left - copy.right, copy.left - w.right, w.top - copy.bottom, copy.top - w.bottom)));
    const row = document.querySelector('[data-here] > div'), first = row.querySelector('a').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect();
    const art = document.querySelector('.calc .out :is(.chart svg, .rows-chart)');
    return { clear: Math.round(near), tall: Math.round(card.height), line: Math.round(Math.min(...[...document.querySelectorAll('.figures > div')].map((e) => e.getBoundingClientRect().height))), drawn: art ? Math.round(art.getBoundingClientRect().height) : null, edge: Math.round(Math.min(card.bottom - copy.bottom, copy.top - card.top)), side: Math.round(Math.min(copy.left - card.left, card.right - copy.right)), flow: document.querySelector('.share-card').open ? 'open' : '',
      moved: row.scrollLeft, left: Math.round(first.left), under: Math.round(document.documentElement.scrollHeight - (foot.bottom + scrollY)), wash: getComputedStyle(document.querySelector('.foot')).backgroundColor };
  });
  if (got.clear < 4 || got.edge < 12 || got.side < 12 || got.flow) fault(`"Share" is not clear in the answer card: ${JSON.stringify(got)}`);
  if (got.tall > CARD_TALLEST || got.tall < CARD_LEAST) fault(`the answer card is ${got.tall}px tall on a phone, not ${CARD_LEAST} to ${CARD_TALLEST}`);
  if (got.line < LINE_LEAST) fault(`a line of the breakdown is ${got.line}px tall on a phone, under ${LINE_LEAST}`);
  if (got.drawn !== null && got.drawn < DRAWN_LEAST) fault(`the chart is ${got.drawn}px tall on a phone, under ${DRAWN_LEAST}`);
  if (got.moved !== 0 || got.left < 8) fault(`the strip opens ${got.moved}px along with "Calculator" at ${got.left}px`);
  if (got.under > 1) fault(`${got.under}px of empty page lie under the footer`);
  if (!/, 0\)$/.test(got.wash)) fault(`the footer has a ground of its own (${got.wash}), which parts it from the page`);
}
/** Every page again in the other theme (dark on the phones, light on the desk), read to its foot: the same width, the same
 * stillness, the theme that was chosen. */
async function look(ctx, name, viewport, path) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`${path} [${name}] ${m}`), dark = !name.endsWith(', light');
  page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
  await page.goto(ORIGIN + path, { waitUntil: 'load' });
  await page.waitForFunction(() => document.fonts.status === 'loaded' && (document.documentElement.hasAttribute('data-shell') || location.pathname === '/'), null, { timeout: 15000 });
  const got = await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await window.__drawn(); }
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m[0] * .3 + m[1] * .59 + m[2] * .11; }, fill = (s) => getComputedStyle(document.querySelector(s)).fill;
    const names = document.querySelector('.cats-desk .cats-row');
    return { over: document.documentElement.scrollWidth - innerWidth, names: names?.clientWidth ? names.scrollWidth - names.clientWidth : 0, dark: document.documentElement.classList.contains('dark'), ink: lum(fill('.brand .logo-ink')), page: lum(getComputedStyle(document.body).backgroundColor) };
  });
  if (got.over > 0) fault(`page is ${got.over}px wider than the screen`);
  if (got.names > 1) fault(`the names in the header run ${got.names}px past their room`);
  if (got.dark !== dark) fault(`is ${got.dark ? 'dark' : 'light'}, not the theme that was chosen`);
  if (Math.abs(got.ink - got.page) < 150) fault('the mark does not stand out from the page');
  await still(page, fault, `${path} [${name}]`);
  if (!name.startsWith('small phone')) for (const m of await faint(page)) fault(`is hard to read in ${dark ? 'dark' : 'light'}: ${m}`);
  await page.close();
}

/** A sandbox page, opened and scrolled to its foot: no error, nothing from another host, nothing missing, nothing past
 * the screen's edge. Its look, its motion and the weight of its script are for the eye. */
async function sandbox(ctx, name, viewport, path) {
  const page = await ctx.newPage(), fault = (m) => faults.push(`${path} [${name}] ${m}`);
  page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
  page.on('console', (m) => m.type() === 'error' && fault(`console error: ${m.text().slice(0, 160)}`));
  page.on('request', (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:')) fault(`asks another host: ${r.url().slice(0, 100)}`); });
  page.on('response', (r) => { if (r.status() >= 400) fault(`${r.status()} for ${r.url().slice(ORIGIN.length)}`); });
  await page.goto(ORIGIN + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < tall; y += viewport.height) { await page.evaluate((to) => scrollTo({ top: to, behavior: 'instant' }), y); await page.waitForTimeout(60); }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) fault(`runs ${over} px past the screen's edge`);
  const txt = await page.evaluate(() => document.body.innerText);
  for (const bad of ['NaN', 'undefined', 'Infinity']) if (txt.includes(bad)) fault(`shows "${bad}"`);
  await page.close();
}

/** Every table in view, held to the rule for its width. `when` says which state of the page a fault was met in. */
async function tables(page, name, fault, when) {
  const phone = name !== 'desktop';
  let seen = await page.evaluate(tablesSeen);
  // A fade on its way in or out (150 ms) is given time to arrive. Read in its first frame it is still exactly 0 or 1, so it is
  // held against what the table says of itself; one that never arrives is a fault below.
  const settling = (t) => t.fade !== (t.right ? 1 : 0);
  for (let tries = 0; tries < 5 && seen.some(settling); tries++) { await page.waitForTimeout(120); seen = await page.evaluate(tablesSeen); }
  for (const t of seen) {
    const said = `the ${t.name} (${t.cols} columns) ${when}`;
    if (t.line && t.signed) fault(`${said} says its rupees over the table and again in ${t.signed} heading(s)`);
    if (t.wrong.length) fault(`${said} says "All amounts in ₹" over what is not in rupees: ${t.wrong.join('; ')}`);
    if (t.unsaid.length) fault(`${said} holds amounts with nothing to say what they are in: ${t.unsaid.join('; ')}`);
    if (t.alone) fault(`${said} parts the (₹) of ${t.alone} heading(s) from the word before it`);
    if (t.quick && /\([^()]*\)$/.test(t.firstHead)) fault(`${said} keeps a unit in its first heading, "${t.firstHead}", that each ready case should say`);
    if (t.bareNames.length) fault(`${said} names ready cases by a bare figure: ${t.bareNames.join(', ')}`);
    if (phone && t.cols <= 4 && t.over > 0) fault(`${said} is ${t.over}px wider than its frame: four columns must fit a phone whole`);
    if (t.cut && !(t.wide && t.right && t.fade === 1 && t.hint && t.sticky)) fault(`${said} has ${t.cut} cell(s) out of sight and does not say so: ${JSON.stringify({ wide: t.wide, right: t.right, fade: t.fade, hint: t.hint, sticky: t.sticky })}`);
    if (!t.cut && t.over <= 0 && (t.wide || t.hint || t.fade)) fault(`${said} fits its frame but says there is more to the side`);
    if (t.hint && phone && !/^Swipe across/.test(t.hint)) fault(`${said} says "${t.hint}" on a touch screen`);
    if (t.hint && !phone && !/^Scroll across/.test(t.hint)) fault(`${said} says "${t.hint}" to a reader with a mouse`);
    if (t.hintOver > 0) fault(`the line over ${said} is cut by ${t.hintOver}px`);
  }
  // A wide table, moved to its end: the first column has stayed and taken its shadow, and the right edge no longer fades.
  const move = (end) => page.evaluate((toEnd) => { for (const s of document.querySelectorAll('[data-tbl][data-wide] .scroller')) { s.scrollLeft = toEnd ? s.scrollWidth : 0; s.dispatchEvent(new Event('scroll')); } }, end);
  if (!(await page.locator('[data-tbl][data-wide]').count())) return;
  await move(true);
  await page.waitForTimeout(180); // the fade leaves over 150 ms
  let moved = await page.evaluate(tablesSeen);
  for (let tries = 0; tries < 5 && moved.some((t) => t.wide && (t.right || settling(t))); tries++) { await page.waitForTimeout(120); moved = await page.evaluate(tablesSeen); }
  moved = moved.filter((t) => t.wide);
  await move(false);
  for (const t of moved) {
    const said = `the ${t.name} (${t.cols} columns) ${when}, moved to its end,`;
    if (!t.left || !t.shadow) fault(`${said} gives its first column no shadow`);
    if (t.firstLeft > 1) fault(`${said} lets its first column slide ${t.firstLeft}px away`);
    if (t.right || t.fade !== 0) fault(`${said} still fades its right edge`);
    if (!t.hint) fault(`${said} has dropped the line that says it goes on sideways`);
  }
}

const tallest = {}; // where the lowest calculator ends on each laptop: said, never a fault (the owner, 28-12-2026)
const FOLD_ROOM = 24; // px between the foot of the first box's name and the foot of a 390 by 844 screen
const context = async ([name, viewport]) => {
  const ctx = await fresh({ viewport, hasTouch: name !== 'desktop', colorScheme: name === 'desktop' ? 'dark' : 'light' });
  return ctx;
};
// The shared parts are walked in a browser of their own (they change the theme as they go), beside the pages.
const frames = VIEWS.map(async (view) => { const ctx = await context(view); await lettered(ctx); await watch.run(`the shared parts [${view[0]}]`, ctx, (own) => frame(own, ...view), 2 * LIMIT).catch((e) => faults.push(`[${view[0]}] the check of the shared parts ${e instanceof Stalled ? e.message : `itself failed: ${String(e).slice(0, 200)}`}`)); await endsWithin(LIMIT, ctx.close()); });
const ctxs = await Promise.all(VIEWS.map(async (view) => {
  const ctx = await context(view);
  await ctx.addInitScript(countShift);
  if (view[0] === 'desktop') await ctx.addInitScript(() => { try { localStorage.setItem('am-theme', 'dark'); } catch { /* no storage */ } });
  return ctx;
}));
// The same three sizes in the other theme, for `look`.
const OTHER = [['phone, dark', VIEWS[0][1], 'dark'], ['small phone, dark', VIEWS[1][1], 'dark'], ['desktop, light', VIEWS[2][1], 'light']];
const others = await Promise.all(OTHER.map(async ([, viewport, theme]) => {
  const ctx = await fresh({ viewport });
  await ctx.addInitScript((t) => { try { localStorage.setItem('am-theme', t); } catch { /* no storage */ } }, theme);
  await ctx.addInitScript(countShift);
  return ctx;
}));
// Every page at every size is one job; the workers take them in turn until none is left.
const jobs = VIEWS.flatMap(([name, viewport], i) => [...pages.map((path) => [visit, ctxs[i], name, viewport, path]), ...sandboxes.map((path) => [sandbox, ctxs[i], name, viewport, path])]);
jobs.push(...OTHER.flatMap(([name, viewport], i) => pages.map((path) => [look, others[i], name, viewport, path])));
// Every calculator, and the home page, on three laptops, on the screen a browser leaves of them.
// 625 px is what a 1366 by 768 laptop leaves a page under its browser's bars.
const LAPTOPS = [['laptop 1366', { width: 1366, height: 625 }], ['laptop 1280', { width: 1280, height: 720 }], ['laptop 1440', { width: 1440, height: 800 }]];
const desks = await Promise.all(LAPTOPS.map(([, viewport]) => fresh({ viewport })));
await Promise.all(desks.map((ctx) => lettered(ctx)));
const sums = pages.filter((path) => existsSync(join(DIST, path, 'index.html')) && readFileSync(join(DIST, path, 'index.html'), 'utf8').includes('data-calc='));
jobs.push(...LAPTOPS.flatMap(([name, viewport], i) => sums.map((path) => [laptop, desks[i], name, viewport, path])));
// The guides on two of those laptops in both themes: nothing past the edge, nothing moving, the words dark enough, the header's names whole.
const GUIDES = pages.filter((p) => p.startsWith('/guides/')), READ = LAPTOPS.slice(1).flatMap(([name, viewport]) => ['light', 'dark'].map((theme) => [`${name}, ${theme}`, viewport, theme]));
const readers = await Promise.all(READ.map(async ([, viewport, theme]) => { const ctx = await fresh({ viewport }); await ctx.addInitScript((t) => { try { localStorage.setItem('am-theme', t); } catch { /* no storage */ } }, theme); await ctx.addInitScript(countShift); return ctx; }));
jobs.push(...READ.flatMap(([name, viewport], i) => GUIDES.map((path) => [look, readers[i], name, viewport, path])));
const TABLETS = [['tablet', { width: 820, height: 1180 }], ['narrow window', { width: 1023, height: 700 }]];
const slates = await Promise.all(TABLETS.map(async ([, viewport]) => { const ctx = await fresh({ viewport, hasTouch: true }); await ctx.addInitScript(countShift); return ctx; }));
jobs.push(...TABLETS.flatMap(([name, viewport], i) => sums.map((path) => [tablet, slates[i], name, viewport, path])));
if (pages.includes('/')) jobs.push(...VIEWS.slice(0, 2).map(([name], i) => [curves, ctxs[i], name]), ...LAPTOPS.map(([name, viewport], i) => [homeSteady, desks[i], name, viewport]));
if (pages.includes('/')) jobs.push(...LAPTOPS.map(([name, viewport], i) => [homeLaptop, desks[i], name, viewport]));
all = jobs.length + frames.length;
await Promise.all(Array.from({ length: WORKERS }, async () => { for (let job; (job = jobs.shift()); ) {
  const [work, ctx, name, viewport, path] = job, said = `${path ?? '/'} [${name}]`;
  await watch.run(said, ctx, (own) => work(own, name, viewport, path)).catch((e) => {
    if (!(e instanceof Stalled)) return faults.push(`${said} the check itself failed: ${String(e).slice(0, 200)}`);
    // Chromium on GitHub's machines now and then stops answering for one page, never the same one, on main too (29 and 30-12-2026); the cause is not known. The page is then
    // read once more, whole, in a new tab: one that stops again is at fault. Every stop is printed, and three still end the run.
    console.log(`${said} ${e.message}; asked again, the page ${e.heard ? 'answered' : 'did not answer'}`);
    if (!job.again) jobs.push(Object.assign([...job], { again: true })); else faults.push(`${said} ${e.message}, twice`);
    // One page that stalls is one fault, and the rest are still read. Several mean the browser itself is gone: nothing more is learnt by waiting for each.
    if (++stalls === STALLS_MOST) { faults.push(`${jobs.length} more jobs were not begun, as ${stalls} had stalled`); jobs.length = 0; }
  });
} }));
await Promise.all(frames);
clearInterval(progress);
if (!(await endsWithin(LIMIT, Promise.all([...ctxs, ...others, ...desks, ...readers, ...slates].map((ctx) => ctx.close())).then(() => browser.close())))) faults.push(`the browser did not close in ${LIMIT / 1000} s`);
server.close();
console.log(`${pages.length}${pages.length < everyPage.length ? ` of ${everyPage.length}` : ''} pages opened at 3 sizes, in light and in dark, in ${ENGINE}, ${WORKERS} at a time, in ${Math.round((Date.now() - started) / 1000)} s${HINTING !== 'none' ? `, font hinting ${HINTING}` : ''}${WIDER ? `, words ${WIDER}% wider` : ''}. Heaviest page loads ${Math.round(heaviest / 1024)} KB of script before compression.${sandboxes.length ? ` Sandbox pages, opened but held to none of the live pages' rules: ${sandboxes.join(', ')}.` : ''}`);
if (tallest[625] && tallest[720] && tallest[800]) console.log(`${sums.length} calculator pages on a laptop: the lowest ends at ${tallest[625]}px of 1366 by 625, ${tallest[720]}px of 1280 by 720 and ${tallest[800]}px of 1440 by 800; at most ${apart}px between the feet of the two columns.`);
if (stirs.length) console.log(`${stirs.length} page(s) stirred as they loaded, under the ${SHIFT_MOST} that is a fault: ${stirs.join('; ')}`);
for (const [path, widths] of undrawn) {
  const said = `${path} stopped being drawn for 5 s at ${[...widths].join(', ')} px`;
  if (widths.size > 1) faults.push(said); else console.log(`${said}; it was read all the same`);
}
faults.push(...broken);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n` + [...new Set(faults)].join('\n')); process.exit(1); }
console.log(`${all} jobs; the longest took ${Math.round(watch.longest.ms / 1000)} s of the ${LIMIT / 1000} allowed: ${watch.longest.name}.`);
console.log('No faults.');
