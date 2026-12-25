// Opens every built page on a phone and on a desktop and fails if a reader would meet a fault:
// a page error, a request to another host, a line wider than the screen, a broken figure (NaN, undefined), or, on a
// calculator, an answer that is not on the first phone screen or that does not change when a figure does.
// On a calculator it also holds the page to one state: every part that shows a figure (the answer, "In short", the
// working, the chart, the year table, the ready cases, the thin bar) must follow the boxes and agree with what the build
// wrote; the thin bar must stay on one line; a ready case must change only its own figure; and the copied link must be the
// clean address of the case. Every page's canonical address must be on the real domain, whatever host serves the build.
// It holds the shared frame of every page too: the header's search and light-or-dark switch are on the screen and never in
// a row that scrolls; a first visit is light even on a device set to dark; the search finds a calculator by its short
// form; ready values never leave one alone on a row or cut a label; on a 390 by 844 phone the first box is on the first
// screen with 24 px to spare; a slider, its box and the answer move together; the chart reads out the year tapped; a long
// table opens short.
// And it holds what a phone must never cut: a table of four columns or fewer fits a 360 and a 390 px screen whole; a wider
// table scrolls inside its frame with its first column in place, its right edge faded and a line that says to swipe, and
// loses all three when its end is reached; no cell's figures are out of sight without them. The headline's unit stays
// A table says its rupees once: in a line over it when every column of figures is in rupees, in the headings of its rupee
// columns when a rate, a time or a count stands beside them; and a ready case is named whole in its first column, the
// figure with its unit ("₹30,000", "8%", "10 years"), at every size. The headline's unit stays
// beside its figure; the figures under it stand on one line across a row, their names on one line at 390 px; "More" is
// offered only where it opens a line or more; a row of ready values fills its width; and a tap on each ready value in
// turn moves the slider's thumb left to right, while a figure typed past the track's end is kept, the thumb at that end.
// Pages are opened several at a time (CHECK_WORKERS, 6 unless set); CHECK_BROWSER=webkit runs the same in WebKit, and
// CHECK_ONLY=<parts of addresses, with commas between> opens only the pages that fit; "/" alone is the home page.
// CHECK_WIDER=4 draws every word 4% wider and CHECK_HINTING=full fits letters to whole pixels: the room-to-spare runs.
// The graphics drawn from each calculator's worked answer are held too (drawnFaults): a coloured card's words at 4.5 to 1
// and its marks at 3 to 1 against its surface, in light and in dark; no word past a card's edge; a board's small graphic
// inside its row and clear of its words; six cards on the home page and two at the head of each family's page. The home
// page's script stays under 10 KB, and neither it nor any footer says how the site works: the privacy page does.
// It also reports the script each page loads. Usage: npm run build && npm run check
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
const playwright = createRequire(import.meta.url)('playwright');
const ENGINE = process.env.CHECK_BROWSER || 'chromium', WORKERS = Number(process.env.CHECK_WORKERS) || 6, started = Date.now();

const DIST = 'dist', PORT = Number(process.env.CHECK_PORT) || 4388, ORIGIN = `http://localhost:${PORT}`;
// Before compression, per page. It stood at 60 while this check read a page's script before all of it had arrived (the
// heaviest page was said to load 53 KB). Counted whole, the scheme pages loaded up to 83 KB while the rules of every scheme
// travelled in one file; split by scheme they load about 50 KB. The heaviest pages are now the in-hand salary ones, at 76 KB.
const SCRIPT_BUDGET_KB = 78;
// The home page draws every graphic when the site is built and works nothing in the browser: its script is the search and
// the switch between answers already in the page. It loaded 6 KB when the graphics were added (25-12-2026).
const HOME_SCRIPT_BUDGET_KB = 10;
// What the home page and the footer no longer say of themselves; how a page works is said on the privacy page alone.
const BOAST = /your (own )?(browser|phone|device)|nothing you type|no sign[- ]?up|stays? with you/i;

/** The graphics drawn from a calculator's worked answer, wherever a page has them (the home page, a family's page), as a
 * reader meets them. A coloured card: a graphic, an answer on one line, no word past the card's edge, every word at 4.5 to
 * 1 or more against the card and every mark at 3 to 1 or more, in the theme the page is in. A plain card: a graphic, an
 * answer, its case, nothing cut, its words at 4.5 to 1. A board's row: a small graphic that stands inside the row and
 * clear of the row's words. And on every page, a footer that does not boast. */
const drawnFaults = (boast) => {
  const out = [], BOAST = new RegExp(boast, 'i');
  const text = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r; };
  const rows = (el) => new Set([...text(el).getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size;
  const said = (el) => el.textContent.replace(/\s+/g, ' ').trim();
  const rgb = (c) => { const m = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(c); return m && (m[4] === undefined || Number(m[4]) === 1) ? [+m[1], +m[2], +m[3]] : null; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const x = rgb(a), y = rgb(b); if (!x || !y) return null; const [hi, lo] = [lum(x), lum(y)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };
  const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  const words = (card, name, kind) => {
    const box = card.getBoundingClientRect(), ground = getComputedStyle(card).backgroundColor;
    for (const el of card.querySelectorAll('*')) {
      if (!own(el) || el.closest('[aria-hidden="true"]') || !el.getClientRects().length) continue;
      const r = text(el).getBoundingClientRect(), c = ratio(getComputedStyle(el).color, ground);
      if (r.right > box.right + 0.5 || r.left < box.left - 0.5) out.push(`on the ${kind} of "${name}", "${said(el)}" runs past the card's edge`);
      if (c === null) out.push(`on the ${kind} of "${name}", the colour of "${said(el)}" or of the card cannot be read as a plain colour`);
      else if (c < 4.5) out.push(`on the ${kind} of "${name}", "${said(el)}" stands at ${c.toFixed(2)} to 1 against the card, under 4.5`);
    }
    return ground;
  };
  for (const card of document.querySelectorAll('.bento')) {
    if (!card.getClientRects().length) continue;
    const name = said(card.querySelector('.bento-head b')), ground = words(card, name, 'coloured card'), fig = card.querySelector('.bento-foot strong');
    if (!card.querySelector('.fig svg')) out.push(`the coloured card of "${name}" has no graphic`);
    if (!said(fig) || rows(fig) > 1) out.push(`the coloured card of "${name}" has ${said(fig) ? 'an answer cut in two' : 'no answer'}`);
    for (const m of card.querySelectorAll('.fig svg [class]')) {
      const st = getComputedStyle(m), paint = st.fill !== 'none' ? st.fill : st.stroke, c = ratio(paint, ground);
      // The wash under a line is a tint, and a ring is the surface itself: neither is a mark that is read.
      if (m.classList.contains('g-wash') || m.classList.contains('g-ring') || m.classList.contains('g-base')) continue;
      if (c !== null && c < 3) out.push(`on the coloured card of "${name}", a mark (${m.getAttribute('class')}) stands at ${c.toFixed(2)} to 1 against the card, under 3`);
    }
  }
  for (const card of document.querySelectorAll('.acard')) {
    if (!card.getClientRects().length) continue;
    const name = said(card.querySelector('b'));
    words(card, name, 'card');
    if (!card.querySelector('.fig svg')) out.push(`the card of "${name}" has no graphic`);
    if (!said(card.querySelector(':scope > strong')) || !said(card.querySelector(':scope > span'))) out.push(`the card of "${name}" lacks its answer or its case`);
    if (card.scrollWidth > card.clientWidth + 1) out.push(`the card of "${name}" is wider than its frame`);
  }
  for (const a of document.querySelectorAll('.board a')) {
    if (!a.getClientRects().length) continue;
    const name = said(a.querySelector('b')), g = a.querySelector('.glyph');
    if (!g) { out.push(`on its board, "${name}" has no graphic`); continue; }
    const box = g.getBoundingClientRect(), row = a.getBoundingClientRect();
    if (Math.abs(box.width - 44) > 0.5 || Math.abs(box.height - 14) > 0.5) out.push(`on its board, the graphic of "${name}" is ${Math.round(box.width)} by ${Math.round(box.height)}, not 44 by 14`);
    if (box.left < row.left || box.right > row.right + 0.5 || box.top < row.top || box.bottom > row.bottom + 0.5) out.push(`on its board, the graphic of "${name}" stands outside its row`);
    for (const el of a.querySelectorAll('b, .eg, .ans, i')) for (const t of text(el).getClientRects())
      if (t.width > 0 && t.left < box.right && t.right > box.left && t.top < box.bottom && t.bottom > box.top) { out.push(`on its board, the graphic of "${name}" lies over "${said(el)}"`); break; }
  }
  const foot = document.querySelector('footer.foot');
  if (foot && BOAST.test(foot.innerText)) out.push(`the footer still says "${BOAST.exec(foot.innerText)[0]}"`);
  return out;
};
const pages = [];
(function walk(dir) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html') pages.push('/' + dir.slice(DIST.length + 1).replace(/\\/g, '/') + (dir === DIST ? '' : '/')); } })(DIST);
pages.sort();
const everyPage = [...pages];
if (process.env.CHECK_ONLY) { const only = process.env.CHECK_ONLY.split(','); pages.splice(0, pages.length, ...pages.filter((p) => only.some((o) => (o === '/' ? p === '/' : p.includes(o))))); }

// Every link inside the site must lead to a page that was built: a broken link wastes a reader's tap and a crawler's visit.
const built = new Set([...everyPage, ...readdirSync(DIST).filter((f) => !statSync(join(DIST, f)).isDirectory()).map((f) => '/' + f)]);
const broken = new Set();
const SITE_URL = 'https://projectfinsight.com', SLOTS = ['answer', 'capsule', 'working', 'chart', 'years', 'quick'];
const headers = readFileSync(join(DIST, '_headers'), 'utf8');
if (!/https:\/\/:\w+\.:\w+\.workers\.dev\/\*\n\s+X-Robots-Tag: noindex, nofollow/.test(headers)) broken.add('_headers does not keep workers.dev addresses out of search');
const liveBuild = process.env.PUBLIC_LIVE === '1' && (!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main');
if (!liveBuild && !/\n\/\*\n\s+X-Robots-Tag: noindex, nofollow/.test(headers)) broken.add('a build that is not the live site does not send X-Robots-Tag: noindex on every file');
for (const path of pages) {
  const html = readFileSync(join(DIST, path, 'index.html'), 'utf8');
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
  if (canonical !== SITE_URL + path) broken.add(`${path} has the canonical address ${canonical}, not ${SITE_URL + path}`);
  if (!liveBuild && !/<meta name="robots" content="noindex/.test(html)) broken.add(`${path} can be indexed from a build that is not the live site`);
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
const widen = (ctx) => ctx.route('**/*', async (route) => {
  if (route.request().resourceType() !== 'document') return route.continue();
  const res = await route.fetch(), html = await res.text();
  await route.fulfill({ response: res, body: html.replaceAll('font-display:swap;', `font-display:swap;size-adjust:${100 + WIDER}%;`) });
});
const faults = [];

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
  // The home page opens with a search of its own. On a desktop the header's search steps back while that one is in view
  // and returns once it has scrolled away; on a phone, where the header's is only an icon, it stays.
  const pill = async () => { await page.waitForTimeout(300); return page.evaluate(() => getComputedStyle(document.querySelector('.top [data-search-open]')).visibility === 'visible'); };
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-shell'));
  if (name !== 'desktop') { if (!(await pill())) fault('the search in the header is hidden on the home page'); }
  else {
    if (await pill()) fault("the home page shows the header's search beside its own");
    await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
    if (!(await pill())) fault("the header's search does not return once the home page's own has scrolled away");
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  }
  await page.locator('[data-theme]').click();
  if (!(await isDark())) fault('the light-or-dark switch does not turn the page dark');
  await go('/emi-calculator/');
  if (!(await isDark())) fault('the choice of dark is not kept on the next page');
  if ((await page.locator('meta[name="theme-color"]').getAttribute('content')) === '#ffffff') fault("the browser's bar stays white on a dark page");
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
    const nav = document.querySelector('[data-strip]'), s = nav.querySelector('.strip'), at = () => [nav.hasAttribute('data-left'), nav.hasAttribute('data-right')];
    // How much of the first name that runs past the right edge lies before it: under about 20 px the fade hides it whole.
    const peek = () => { const a = [...s.querySelectorAll('a')].find((a) => a.getBoundingClientRect().right - parseFloat(getComputedStyle(a).paddingRight) > innerWidth - 12); return a ? Math.round(innerWidth - a.getBoundingClientRect().left - parseFloat(getComputedStyle(a).paddingLeft)) : null; };
    const scrolls = s.scrollWidth > s.clientWidth + 4, here = at(), peeks = [peek()];
    s.scrollLeft = 0; await new Promise((r) => setTimeout(r, 80)); const start = at(); peeks.push(peek());
    s.scrollLeft = s.scrollWidth; await new Promise((r) => setTimeout(r, 80)); const end = at();
    return { scrolls, here, start, end, peeks, lines: Math.round(s.getBoundingClientRect().height) };
  });
  if (strip.lines > 64) fault('the row of families wraps onto a second line');
  if (strip.scrolls && (strip.start[0] || !strip.start[1] || !strip.end[0] || strip.end[1])) fault(`the row of families fades the wrong ends: at its start ${strip.start}, at its end ${strip.end}`);
  if (!strip.scrolls && (strip.here[0] || strip.here[1])) fault('the row of families fades though all of it is in view');
  if (viewport.width < 500 && !strip.scrolls) fault('the row of families is expected to scroll on a phone');
  if (strip.scrolls && strip.peeks.some((p) => p !== null && p < 20)) fault(`the row of families goes on to the right with no name showing under the fade (as opened and at its start, px of the next name in view: ${strip.peeks})`);

  // The home page's own search stands in for its lists while something is typed.
  await go('/');
  const home = page.locator('main [data-finder] [data-find]');
  await home.fill('sukanya'); await page.waitForTimeout(300);
  if ((await page.locator('main [data-find-list] a').first().getAttribute('href').catch(() => null)) !== '/sukanya-samriddhi-calculator/') fault('the home page search does not find Sukanya Samriddhi');
  if (await page.locator('[data-browse]:not([hidden])').count()) fault('the home page still lists every family under its search results');
  await home.fill(''); await page.waitForTimeout(150);
  if (await page.locator('[data-browse][hidden]').count()) fault('the home page does not bring its lists back when the search is cleared');

  // The home page's worked sums and its boards. In every sum of the hero, at every ready case, each line's name stands on
  // one line beside its amount, a ready value is never cut in two, and the way on is one button with every word inside it.
  // On a board every row has a case and an answer, each on one line, and a name that wraps keeps its tax year whole. On a
  // 1440 by 900 screen the whole hero, with the link to how the numbers are checked, is on the first screen.
  const homeFaults = () => page.evaluate(() => {
    const rows = (node) => { const r = document.createRange(); r.selectNodeContents(node); return new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size; };
    const shown = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length), out = [];
    const sheet = shown('.sheet')[0], edge = sheet.getBoundingClientRect(), what = sheet.querySelector('.shown:not([hidden]) .case').textContent;
    for (const th of shown('.sheet-sum th')) if (rows(th.firstChild) > 1) out.push(`in the hero's sum for ${what}, "${th.firstChild.textContent}" runs to ${rows(th.firstChild)} lines`);
    for (const chip of shown('.sheet .chip')) if (rows(chip) > 1) out.push(`in the hero, the ready value "${chip.textContent}" is cut in two`);
    for (const p of shown('.sheet-go')) { const go = p.querySelector('.go'), b = go.getBoundingClientRect();
      if (p.textContent.trim() !== go.textContent.trim()) out.push('words of the hero\'s way on stand outside its button');
      if (b.left < edge.left || b.right > edge.right + 0.5 || rows(go) > 2) out.push(`the hero's button for ${what} does not fit its sheet in two lines`); }
    // Between the ready values and the sum stands one bar of what the answer is made of, each part named with its figure on one line.
    const bar = shown('.sheet .fig'), parts = shown('.sheet .fig-key li');
    if (bar.length !== 1 || !bar[0].querySelector('svg rect') || parts.length < 2) out.push(`the hero's sum for ${what} has no bar of its parts`);
    for (const li of parts) if (li.getBoundingClientRect().height > 1.6 * parseFloat(getComputedStyle(li).lineHeight)) out.push(`in the hero's bar for ${what}, "${li.textContent}" parts its name from its amount`);
    return out;
  });
  await go('/');
  for (const tab of await page.locator('.tabs label').all()) {
    await tab.click();
    for (const chip of await page.locator('.sheet:not([hidden]) .chip').all()) { await chip.click(); for (const m of await homeFaults()) fault(m); }
  }
  for (const m of await page.evaluate((desktop) => {
    const rows = (node) => { const r = document.createRange(); r.selectNodeContents(node); return new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size; };
    const out = [];
    for (const a of document.querySelectorAll('.board a')) {
      const name = a.querySelector('b').textContent, eg = a.querySelector('.eg'), ans = a.querySelector('.ans');
      if (!eg.textContent.trim() || !ans.textContent.trim()) out.push(`on its board, "${name}" has an empty ${eg.textContent.trim() ? 'answer' : 'case'}`);
      for (const el of [eg, ans, ...a.querySelectorAll('.whole'), ...(desktop ? [a.querySelector('b')] : [])]) if (el.textContent.trim() && rows(el) > 1) out.push(`on its board, "${el.textContent}" of "${name}" runs to ${rows(el)} lines`);
      if (getComputedStyle(a.querySelector('i')).display === 'none') out.push(`on its board, "${name}" has no arrow to say it is a link`);
      // At the board's full width a row's parts hold one line each and do not give way, so a row with too many words would run past its edge and be cut.
      if (a.scrollWidth > a.clientWidth + 1) out.push(`on its board, the row of "${name}" is ${a.scrollWidth - a.clientWidth}px wider than the board: its words are cut at the edge`);
    }
    if (desktop) for (const sel of ['.facts-more a', '.sheet:not([hidden])']) { const b = document.querySelector(sel).getBoundingClientRect(); if (b.bottom > innerHeight) out.push(`the home page's hero runs past the first screen: ${sel} ends at ${Math.round(b.bottom)} px of ${innerHeight}`); }
    return out;
  }, name === 'desktop')) fault(m);

  // All calculators: one list, no second "About" block, and a box that narrows it.
  await go('/all-calculators/');
  if (await page.locator('main h2', { hasText: /^About/ }).count()) fault('the list of all calculators repeats the footer\'s About block');
  const everything = await page.locator('[data-item]').count();
  await page.locator('main [data-find]').fill('12 lpa'); await page.waitForTimeout(300);
  const left = await page.locator('[data-item]:not([hidden])').evaluateAll((els) => els.map((e) => e.dataset.slug));
  if (left.length !== 1 || left[0] !== 'salary-calculator') fault(`"12 lpa" narrows the list of all calculators to ${left.join(', ') || 'nothing'}`);
  if (everything < 40) fault(`the list of all calculators has ${everything} entries`);

  // How we check: one calculator's rules open from a link to them, the families stay at the top, the box narrows the list.
  await go('/how-we-check/#ppf-calculator');
  if (!(await page.locator('#ppf-calculator').evaluate((d) => d.open))) fault('a link to one calculator\'s rules does not open them');
  if ((await page.locator('details.rule[open]').count()) !== 1) fault('"How we check" opens more than the rules asked for');
  const stuck = await page.evaluate(() => { const j = document.querySelector('.jump').getBoundingClientRect(), d = document.getElementById('ppf-calculator').querySelector('summary').getBoundingClientRect(); return { top: Math.round(j.top), under: d.top < j.bottom - 1 }; });
  if (stuck.top !== 0) fault('the families on "How we check" do not stay at the top of the screen');
  if (stuck.under) fault('the rules a link opens are hidden under the bar of families');
  await page.locator('.jump [data-find]').fill('emi'); await page.waitForTimeout(300);
  const rules = await page.locator('details.rule:not([hidden])').evaluateAll((els) => els.map((e) => e.id));
  if (!rules.includes('emi-calculator') || rules.includes('ppf-calculator') || rules.length > 8) fault(`"emi" narrows the rules to ${rules.join(', ') || 'nothing'}`);
  if (await page.locator('[data-family]:not([hidden])').evaluateAll((els) => els.some((s) => !s.querySelector('[data-item]:not([hidden])')))) fault('"How we check" shows a family with no calculator under it');
  await page.evaluate(() => { try { localStorage.removeItem('pf-theme'); } catch { /* no storage */ } });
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
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => document.fonts.ready.then(() => requestAnimationFrame(() => done())))));
      await Promise.all(weighing);
    };
    // The link a reader copies is kept on the page itself: many pages are open at once, and they would share one clipboard.
    await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (text) => { window.__copied = text; } } }); });
    await open();
    const loaded = script; // the script of one visit; a later reload in this check is not counted twice
    const seen = await page.evaluate(() => {
      const wide = [...document.querySelectorAll('body *')].filter((el) => {
        if (el.closest('.scroller, nav')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > innerWidth + 1;
      }).slice(0, 3).map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
      const tables = [...document.querySelectorAll('table')].filter((t) => getComputedStyle(t).display !== 'table' || (t.tHead && t.tBodies[0]?.rows[0] && [...t.tHead.rows[0].cells].some((c, i) => Math.abs(c.getBoundingClientRect().right - (t.tBodies[0].rows[0].cells[i]?.getBoundingClientRect().right ?? 0)) > 1))).length;
      const head = document.querySelector('[data-out="answer"] .headline-value');
      // The header: the search and the light-or-dark switch are whole on the screen, on the brand's row, outside any row that scrolls.
      const brand = document.querySelector('.top .brand').getBoundingClientRect();
      const acts = [...document.querySelectorAll('.top [data-search-open], .top [data-theme]')].filter((el) => { const r = el.getBoundingClientRect(); return r.width < 43 || r.height < 43 || r.left < 0 || r.right > innerWidth || r.top > brand.bottom || el.closest('.strip'); }).length;
      const current = document.querySelector('.strip [aria-current]')?.getBoundingClientRect();
      // Ready values: none alone on a last row, none with its label cut.
      const chips = [...document.querySelectorAll('.chips')].filter((box) => box.getClientRects().length).map((box) => {
        const all = [...box.children], tops = all.map((c) => Math.round(c.getBoundingClientRect().top)), rows = [...new Set(tops)];
        const alone = rows.length > 1 && tops.filter((t) => t === rows.at(-1)).length === 1 && tops.filter((t) => t === rows[0]).length > 1;
        const cut = all.some((c) => c.scrollWidth > c.clientWidth + 1 || c.getBoundingClientRect().height < 43);
        return alone ? 'one ready value alone on a row' : cut ? 'a ready value is cut or under 44 px tall' : '';
      }).filter(Boolean);
      const firstBox = document.querySelector('[data-boxes] .box, [data-boxes] .chips')?.getBoundingClientRect().bottom;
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
      // "More" under the answer: offered only where the sentence, laid out whole, runs to a fifth line or far along a fourth.
      const say = document.querySelector('[data-out="answer"] .insight'), more = say?.querySelector('[data-insight]');
      let insight = null;
      if (say && more) {
        const p = say.querySelector('p'), offered = !more.hidden, whole = say.classList.contains('whole'), line = parseFloat(getComputedStyle(p).lineHeight), shown = Math.round(p.getBoundingClientRect().height / line);
        say.classList.add('whole');
        const count = Math.round(p.getBoundingClientRect().height / line), r = document.createRange(); r.selectNodeContents(p);
        const rects = [...r.getClientRects()], last = rects.at(-1), tail = rects.filter((x) => Math.abs(x.top - last.top) < line / 2).reduce((w, x) => w + x.width, 0) / p.clientWidth;
        say.classList.toggle('whole', whole);
        insight = { offered, shown, count, tail: Math.round(tail * 100) };
      }
      // The crumbs a reader sees and the list a search engine reads name each step alike and lead to the same page.
      const steps = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => [JSON.parse(s.textContent)].flat()).find((d) => d['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
      const crumbs = [...document.querySelectorAll('nav.crumbs a')].filter((a, i) => a.textContent !== steps[i]?.name || a.pathname !== new URL(steps[i].item).pathname).map((a) => a.textContent);
      return { crumbs, holes, parted, figOver, twoLine, uneven, insight, acts, chips: [...new Set(chips)], firstBox: firstBox === undefined ? null : Math.round(firstBox), activeOff: current ? current.left < -1 || current.right > innerWidth + 1 : false, dark: document.documentElement.classList.contains('dark'), tables, over: document.documentElement.scrollWidth - innerWidth, wide, text: document.body.innerText, h1: document.querySelectorAll('h1').length,
        answerBottom: head ? Math.round(head.getBoundingClientRect().bottom) : null, vh: innerHeight, answer: head?.textContent ?? null, calc: !!document.querySelector('[data-calc]') };
    });
    if (seen.over > 0) fault(`page is ${seen.over}px wider than the screen`);
    await tables(page, name, fault, 'as the page opens');
    if (seen.crumbs.length) fault(`the crumbs and the list for search engines differ at: ${seen.crumbs.join('; ')}`);
    if (seen.holes) fault(`${seen.holes} row(s) of ready values leave an empty place at the end`);
    if (name !== 'desktop' && seen.parted) fault('the unit of the headline has dropped under its figure');
    if (seen.figOver > 0) fault(`the headline runs ${seen.figOver}px past the answer card`);
    if (name !== 'desktop' && seen.twoLine.length) fault(`a name over a figure of the answer runs to two lines at ${viewport.width} px: ${seen.twoLine.join('; ')}`);
    if (seen.uneven) fault('the figures of the answer card do not stand on one line across a row');
    if (seen.insight && name !== 'desktop') {
      const { offered, shown, count, tail } = seen.insight, should = count > 4 || (count === 4 && tail >= 50);
      if (offered !== should) fault(`"More" is ${offered ? 'offered' : 'not offered'} for a sentence of ${count} lines whose last is ${tail}% of a line`);
      if (offered && shown !== 3) fault(`the sentence under the answer shows ${shown} lines with "More", not 3`);
      if (!offered && shown !== count) fault(`the sentence under the answer shows ${shown} of its ${count} lines and offers no "More"`);
    }
    if (seen.wide.length) fault(`runs past the screen edge: ${seen.wide.join(', ')}`);
    if (seen.tables) fault(seen.tables + ' table(s) whose headings do not line up with their columns');
    if (seen.h1 !== 1) fault(`has ${seen.h1} main headings`);
    if (seen.acts) fault('the search or the light-or-dark switch is off the screen, too small, or in a row that scrolls');
    if (seen.activeOff) fault('the family of this page is out of sight in the header');
    if (seen.dark !== (name === 'desktop')) fault(seen.dark ? 'is dark though the reader never chose dark' : 'is light though the reader chose dark');
    for (const c of seen.chips) fault(c);
    for (const bad of ['NaN', 'undefined', 'Infinity', '₹-', '[object', '−₹0']) if (seen.text.includes(bad)) fault(`shows "${bad}"`);
    for (const m of await page.evaluate(drawnFaults, BOAST.source)) fault(m);
    if (path === '/') {
      const told = await page.evaluate(() => [document.querySelector('main').innerText, document.querySelector('meta[name="description"]').content].join(' '));
      if (BOAST.test(told)) fault(`the home page still says "${BOAST.exec(told)[0]}"`);
      const cards = await page.locator('.showcase .bento').count();
      if (cards !== 6) fault(`the home page shows ${cards} coloured cards, not 6`);
    }
    if (/-calculators\/$/.test(path) && path !== '/all-calculators/') {
      const cards = await page.locator('.bentos.two .bento').count(), plain = await page.locator('.acard').count();
      if (cards !== 2) fault(`a family's page opens with ${cards} coloured cards, not 2`);
      if (!plain) fault("a family's page lists no calculator after its two coloured cards");
    }
    if (seen.calc) {
      if (seen.answerBottom === null) fault('has no answer');
      else if (name !== 'desktop' && seen.answerBottom > seen.vh) fault(`answer ends at ${seen.answerBottom}px, below the first screen (${seen.vh}px)`);
      if (name === 'phone' && seen.firstBox > seen.vh - FOLD_ROOM) fault(`the first box ends at ${seen.firstBox}px, less than ${FOLD_ROOM}px clear of the foot of the first screen (${seen.vh}px)`);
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
      const built = await slots();
      if (built.unknown) fault(`has a slot the page script does not fill: ${built.unknown}`);
      for (const must of ['answer', 'capsule', 'working']) if (!(must in built)) fault(`has no "${must}" slot`);
      const firstBox = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]):not([hidden])').first();
      await firstBox.locator('button[data-step="1"]').click();
      const moved = await slots();
      if (built.answer === moved.answer) fault('the answer did not change when the first figure was raised');
      const sameFigure = (at, when) => { if (at.barSays !== at.cardSays) fault(`the thin bar says "${at.barSays}" and the answer card "${at.cardSays}" ${when}`); };
      sameFigure(built, 'as built'); sameFigure(moved, 'after a figure was raised');
      if (!page.url().includes('?')) fault('the changed figure is not kept in the link');
      if (name === 'phone') {
        // The copied link is the clean address of the case: this host, this page, the changed figures, nothing else.
        await page.locator('[data-copy]').click();
        const copied = await page.waitForFunction(() => window.__copied, null, { timeout: 2000 }).then((h) => h.jsonValue()).catch(() => '');
        const want = new URL(page.url());
        if (copied !== want.origin + want.pathname + want.search || !/^\?[a-z][A-Za-z0-9]*=[0-9.]+$/.test(want.search)) fault(`the copied link is "${copied}"`);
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
          return { said: document.querySelector('[data-readout]').innerText.replace(/[₹\s]+/g, ' ').trim(), row: [...row.cells].map((c) => c.innerText.trim()).filter(Boolean), lit: document.querySelector('.chart g.on')?.dataset.i };
        });
        if (read.lit !== '1' || !read.row.every((c) => read.said.includes(c))) fault(`the chart reads out "${read.said}" for the second year, whose row is ${read.row.join(' | ')}`);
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
      // Every figure box is raised once. "In short" and the working state the case, so both must now read differently,
      // and the thin bar must still say what the answer card says.
      const steppers = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]):not([hidden]) button[data-step="1"]');
      const closed = page.locator('[data-boxes] details:not([open]) > summary');
      if (await closed.count()) await closed.first().click();
      for (let i = 0, n = await steppers.count(); i < n; i++) await steppers.nth(i).click();
      const all = await slots();
      if (await page.locator('[data-out="answer"] .problem').count()) {
        // The raised figures make a case with no answer: the parts that would show a stale one must be out of sight.
        for (const part of ['short', 'working', 'quick']) if (await page.locator(`[data-part="${part}"]:not([hidden])`).count()) fault(`"${part}" still shows the last case when the boxes have no answer`);
        await open();
      } else {
        for (const part of ['capsule', 'working']) if (part in built && built[part] === all[part]) fault(`"${part}" did not change when every figure was raised`);
        sameFigure(all, 'after every figure was raised');
        for (const part of ['short', 'working', 'quick']) if (await page.locator(`[data-part="${part}"][hidden]`).count()) fault(`"${part}" is hidden while the page has an answer`);
      }
      // A ready case changes only the figure it names, becomes the marked row, and leaves the table as it was.
      const tap = page.locator('[data-out="quick"] tr[data-set]:not([aria-current]) button').first();
      if (await tap.count()) {
        const rows = () => page.evaluate(() => [...document.querySelectorAll('[data-out="quick"] tbody tr')].map((tr) => tr.innerText).join('|'));
        const boxes = () => Object.fromEntries(new URL(page.url()).searchParams);
        const was = await rows(), before = boxes(), set = JSON.parse(await tap.locator('xpath=ancestor::tr').getAttribute('data-set'));
        await tap.click();
        const after = boxes();
        const strays = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => !(k in set) && before[k] !== after[k]);
        if (strays.length) fault(`a ready case also changed ${strays.join(', ')}`);
        sameFigure(await slots(), 'after a ready case was tapped');
        if (was !== await rows()) fault('the ready cases changed when one of them was tapped');
        if (!(await page.locator('[data-out="quick"] tr[aria-current]').count())) fault('the ready case that was tapped is not marked as the case in the boxes');
        if ((await page.locator('[data-out="answer"] .problem').count()) > 0) fault('a ready case led to no answer');
      }
      // A figure typed with units is read: "75 L" in the first rupee box.
      const amount = page.locator('[data-boxes] .field[data-kind="rupees"] input').first();
      if (await amount.count()) {
        await amount.fill('75 L'); await amount.blur();
        if ((await amount.inputValue()) !== '75,00,000') fault(`"75 L" was read as ${await amount.inputValue()}`);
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
      const slide = page.locator('[data-boxes] .field:not([hidden]):not(:has([aria-invalid])) .slide').last();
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
    }
    if (path === '/' && loaded / 1024 > HOME_SCRIPT_BUDGET_KB) fault(`the home page loads ${(loaded / 1024).toFixed(1)} KB of script, over its ${HOME_SCRIPT_BUDGET_KB} KB budget`);
    if (loaded / 1024 > SCRIPT_BUDGET_KB) fault(`loads ${Math.round(loaded / 1024)} KB of script, over the ${SCRIPT_BUDGET_KB} KB budget`);
    heaviest = Math.max(heaviest, loaded);
    await page.close();
  }
}

/** Every table in view, held to the rule for its width. `when` says which state of the page a fault was met in. */
async function tables(page, name, fault, when) {
  const phone = name !== 'desktop';
  let seen = await page.evaluate(tablesSeen);
  // A fade on its way in or out (150 ms) is given time to arrive.
  for (let tries = 0; tries < 5 && seen.some((t) => t.fade > 0 && t.fade < 1); tries++) { await page.waitForTimeout(120); seen = await page.evaluate(tablesSeen); }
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
  for (let tries = 0; tries < 5 && moved.some((t) => t.fade > 0 && t.fade < 1); tries++) { await page.waitForTimeout(120); moved = await page.evaluate(tablesSeen); }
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

const FOLD_ROOM = 24; // px between the foot of the first box and the foot of a 390 by 844 screen
const ctxs = await Promise.all(VIEWS.map(async ([name, viewport]) => {
  const ctx = await browser.newContext({ viewport, hasTouch: name !== 'desktop', colorScheme: name === 'desktop' ? 'dark' : 'light' });
  if (WIDER) await widen(ctx);
  await frame(ctx, name, viewport);
  if (name === 'desktop') await ctx.addInitScript(() => { try { localStorage.setItem('pf-theme', 'dark'); } catch { /* no storage */ } });
  return ctx;
}));
// Every page at every size is one job; the workers take them in turn until none is left.
const jobs = VIEWS.flatMap(([name, viewport], i) => pages.map((path) => [ctxs[i], name, viewport, path]));
await Promise.all(Array.from({ length: WORKERS }, async () => { for (let job; (job = jobs.shift()); ) await visit(...job).catch((e) => faults.push(`${job[3]} [${job[1]}] the check itself failed: ${String(e).slice(0, 200)}`)); }));
await Promise.all(ctxs.map((ctx) => ctx.close()));
await browser.close(); server.close();
console.log(`${pages.length}${pages.length < everyPage.length ? ` of ${everyPage.length}` : ''} pages opened at 3 sizes in ${ENGINE}, ${WORKERS} at a time, in ${Math.round((Date.now() - started) / 1000)} s${HINTING !== 'none' ? `, font hinting ${HINTING}` : ''}${WIDER ? `, words ${WIDER}% wider` : ''}. Heaviest page loads ${Math.round(heaviest / 1024)} KB of script before compression.`);
faults.push(...broken);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n` + [...new Set(faults)].join('\n')); process.exit(1); }
console.log('No faults.');
