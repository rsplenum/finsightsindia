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
// screen; a slider, its box and the answer move together; the chart reads out the year tapped; a long table opens short.
// It also reports the script each page loads. Usage: npm run build && npm run check
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const DIST = 'dist', PORT = Number(process.env.CHECK_PORT) || 4388, ORIGIN = `http://localhost:${PORT}`;
const SCRIPT_BUDGET_KB = 60; // before compression, per page
const pages = [];
(function walk(dir) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p); else if (f === 'index.html') pages.push('/' + dir.slice(DIST.length + 1).replace(/\\/g, '/') + (dir === DIST ? '' : '/')); } })(DIST);
pages.sort();

// Every link inside the site must lead to a page that was built: a broken link wastes a reader's tap and a crawler's visit.
const built = new Set([...pages, ...readdirSync(DIST).filter((f) => !statSync(join(DIST, f)).isDirectory()).map((f) => '/' + f)]);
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
const browser = await chromium.launch();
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
  await box.fill('hra'); await page.waitForTimeout(120);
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
    const scrolls = s.scrollWidth > s.clientWidth + 4, here = at();
    s.scrollLeft = 0; await new Promise((r) => setTimeout(r, 80)); const start = at();
    s.scrollLeft = s.scrollWidth; await new Promise((r) => setTimeout(r, 80)); const end = at();
    return { scrolls, here, start, end, lines: Math.round(s.getBoundingClientRect().height) };
  });
  if (strip.lines > 64) fault('the row of families wraps onto a second line');
  if (strip.scrolls && (strip.start[0] || !strip.start[1] || !strip.end[0] || strip.end[1])) fault(`the row of families fades the wrong ends: at its start ${strip.start}, at its end ${strip.end}`);
  if (!strip.scrolls && (strip.here[0] || strip.here[1])) fault('the row of families fades though all of it is in view');
  if (viewport.width < 500 && !strip.scrolls) fault('the row of families is expected to scroll on a phone');

  // The home page's own search stands in for its lists while something is typed.
  await go('/');
  const home = page.locator('main [data-finder] [data-find]');
  await home.fill('sukanya'); await page.waitForTimeout(300);
  if ((await page.locator('main [data-find-list] a').first().getAttribute('href').catch(() => null)) !== '/sukanya-samriddhi-calculator/') fault('the home page search does not find Sukanya Samriddhi');
  if (await page.locator('[data-browse]:not([hidden])').count()) fault('the home page still lists every family under its search results');
  await home.fill(''); await page.waitForTimeout(150);
  if (await page.locator('[data-browse][hidden]').count()) fault('the home page does not bring its lists back when the search is cleared');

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

let heaviest = 0;
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['small phone', { width: 360, height: 640 }], ['desktop', { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport, colorScheme: name === 'desktop' ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'] });
  await frame(ctx, name, viewport);
  if (name === 'desktop') await ctx.addInitScript(() => { try { localStorage.setItem('pf-theme', 'dark'); } catch { /* no storage */ } });
  for (const path of pages) {
    const page = await ctx.newPage();
    const fault = (m) => faults.push(`${path} [${name}] ${m}`);
    let script = 0;
    page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
    page.on('console', (m) => m.type() === 'error' && fault(`console error: ${m.text().slice(0, 160)}`));
    page.on('request', (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:')) fault(`asks another host: ${r.url().slice(0, 100)}`); });
    page.on('response', async (r) => { if (r.status() >= 400) fault(`${r.status()} for ${r.url().slice(ORIGIN.length)}`); if (r.request().resourceType() === 'script') script += (await r.body().catch(() => Buffer.alloc(0))).length; });
    await page.goto(ORIGIN + path, { waitUntil: 'networkidle' });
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
      return { acts, chips: [...new Set(chips)], firstBox: firstBox === undefined ? null : Math.round(firstBox), activeOff: current ? current.left < -1 || current.right > innerWidth + 1 : false, dark: document.documentElement.classList.contains('dark'), tables, over: document.documentElement.scrollWidth - innerWidth, wide, text: document.body.innerText, h1: document.querySelectorAll('h1').length,
        answerBottom: head ? Math.round(head.getBoundingClientRect().bottom) : null, vh: innerHeight, answer: head?.textContent ?? null, calc: !!document.querySelector('[data-calc]') };
    });
    if (seen.over > 0) fault(`page is ${seen.over}px wider than the screen`);
    if (seen.wide.length) fault(`runs past the screen edge: ${seen.wide.join(', ')}`);
    if (seen.tables) fault(seen.tables + ' table(s) whose headings do not line up with their columns');
    if (seen.h1 !== 1) fault(`has ${seen.h1} main headings`);
    if (seen.acts) fault('the search or the light-or-dark switch is off the screen, too small, or in a row that scrolls');
    if (seen.activeOff) fault('the family of this page is out of sight in the header');
    if (seen.dark !== (name === 'desktop')) fault(seen.dark ? 'is dark though the reader never chose dark' : 'is light though the reader chose dark');
    for (const c of seen.chips) fault(c);
    for (const bad of ['NaN', 'undefined', 'Infinity', '₹-', '[object', '−₹0']) if (seen.text.includes(bad)) fault(`shows "${bad}"`);
    if (seen.calc) {
      if (seen.answerBottom === null) fault('has no answer');
      else if (name !== 'desktop' && seen.answerBottom > seen.vh) fault(`answer ends at ${seen.answerBottom}px, below the first screen (${seen.vh}px)`);
      if (name === 'phone' && seen.firstBox > seen.vh) fault(`the first box ends at ${seen.firstBox}px, below the first screen (${seen.vh}px)`);
      // One state for the whole page. What the build wrote into every slot is kept; the first figure is raised, and every
      // part that says the case must move with it; the figure is lowered again, and every slot must be, to the letter, what
      // the build wrote. So no part is left behind, and the browser and the build cannot differ.
      const slots = () => page.evaluate((names) => {
        const got = {};
        for (const el of document.querySelectorAll('[data-out]')) got[el.dataset.out] = el.innerHTML.trim();
        got.bar = document.querySelector('[data-bar]')?.innerHTML ?? '';
        got.barSays = document.querySelector('[data-bar] b')?.textContent.replace(/\s+/g, ' ').trim() ?? '';
        got.cardSays = [document.querySelector('[data-out="answer"] .headline-value'), document.querySelector('[data-out="answer"] .headline-unit')].map((el) => el?.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
        got.unknown = [...document.querySelectorAll('[data-out]')].map((el) => el.dataset.out).filter((k) => !names.includes(k)).join(', ');
        return got;
      }, SLOTS);
      const built = await slots();
      if (built.unknown) fault(`has a slot the page script does not fill: ${built.unknown}`);
      for (const must of ['answer', 'capsule', 'working']) if (!(must in built)) fault(`has no "${must}" slot`);
      const firstBox = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"])').first();
      await firstBox.locator('button[data-step="1"]').click();
      const moved = await slots();
      if (built.answer === moved.answer) fault('the answer did not change when the first figure was raised');
      const sameFigure = (at, when) => { if (at.barSays !== at.cardSays) fault(`the thin bar says "${at.barSays}" and the answer card "${at.cardSays}" ${when}`); };
      sameFigure(built, 'as built'); sameFigure(moved, 'after a figure was raised');
      if (!page.url().includes('?')) fault('the changed figure is not kept in the link');
      if (name === 'phone') {
        // The copied link is the clean address of the case: this host, this page, the changed figures, nothing else.
        await page.locator('[data-copy]').click();
        const copied = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
        const want = new URL(page.url());
        if (copied !== want.origin + want.pathname + want.search || !/^\?[a-z][A-Za-z0-9]*=[0-9.]+$/.test(want.search)) fault(`the copied link is "${copied}"`);
      }
      await firstBox.locator('button[data-step="-1"]').click();
      const back = await slots();
      for (const part of [...SLOTS, 'bar']) if (part in built && built[part] !== back[part]) fault(`"${part}" as the browser redraws it is not what the build wrote`);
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
      const steppers = page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]) button[data-step="1"]');
      const closed = page.locator('[data-boxes] details:not([open]) > summary');
      if (await closed.count()) await closed.first().click();
      for (let i = 0, n = await steppers.count(); i < n; i++) await steppers.nth(i).click();
      const all = await slots();
      if (await page.locator('[data-out="answer"] .problem').count()) {
        // The raised figures make a case with no answer: the parts that would show a stale one must be out of sight.
        for (const part of ['short', 'working', 'quick']) if (await page.locator(`[data-part="${part}"]:not([hidden])`).count()) fault(`"${part}" still shows the last case when the boxes have no answer`);
        await page.goto(ORIGIN + path, { waitUntil: 'networkidle' });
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
      const slide = page.locator('[data-boxes] .field:not(:has([aria-invalid])) .slide').last();
      if (await slide.count()) {
        const field = slide.locator('xpath=ancestor::*[@data-field][1]'), id = await field.getAttribute('data-field'), step = Number(await field.getAttribute('data-step'));
        const box = field.locator('.box input'), num = async () => Number((await box.inputValue()).replace(/,/g, ''));
        const was = await num();
        await slide.evaluate((el) => { el.value = String(Number(el.value) > 500 ? 250 : 800); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
        const moved = await num();
        if (moved === was) fault(`the slider of "${id}" did not move its box`);
        if (new URL(page.url()).searchParams.get(id) !== String(moved)) fault(`the slider of "${id}" set the box to ${moved} but the link says ${new URL(page.url()).searchParams.get(id)}`);
        await slide.focus(); await page.keyboard.press('ArrowRight');
        const stepped = await num(), max = Number(await field.getAttribute('data-max'));
        if (Math.abs(stepped - Math.min(max, moved + step)) > 1e-9) fault(`an arrow key on the slider of "${id}" moved ${moved} to ${stepped}, not by ${step}`);
        const at = await slide.evaluate((el) => [el.value, el.style.getPropertyValue('--p'), el.getAttribute('aria-valuetext')]);
        if (Math.abs(Number(at[0]) / 10 - parseFloat(at[1])) > 0.2 || !at[2]) fault(`the slider of "${id}" is drawn at ${at[1]} but stands at ${at[0]} of 1000`);
      }
      const txt = await page.evaluate(() => document.body.innerText);
      for (const bad of ['NaN', 'undefined', 'Infinity']) if (txt.includes(bad)) fault(`shows "${bad}" after a change`);
    }
    if (loaded / 1024 > SCRIPT_BUDGET_KB) fault(`loads ${Math.round(loaded / 1024)} KB of script, over the ${SCRIPT_BUDGET_KB} KB budget`);
    heaviest = Math.max(heaviest, loaded);
    await page.close();
  }
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${pages.length} pages opened at 3 sizes. Heaviest page loads ${Math.round(heaviest / 1024)} KB of script before compression.`);
faults.push(...broken);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n` + [...new Set(faults)].join('\n')); process.exit(1); }
console.log('No faults.');
