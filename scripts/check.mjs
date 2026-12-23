// Opens every built page on a phone and on a desktop and fails if a reader would meet a fault:
// a page error, a request to another host, a line wider than the screen, a broken figure (NaN, undefined), or, on a
// calculator, an answer that is not on the first phone screen or that does not change when a figure does.
// On a calculator it also holds the page to one state: every part that shows a figure (the answer, "In short", the
// working, the chart, the year table, the ready cases, the thin bar) must follow the boxes and agree with what the build
// wrote; the thin bar must stay on one line; a ready case must change only its own figure; and the copied link must be the
// clean address of the case. Every page's canonical address must be on the real domain, whatever host serves the build.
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
let heaviest = 0;
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['small phone', { width: 360, height: 640 }], ['desktop', { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport, colorScheme: name === 'desktop' ? 'dark' : 'light', permissions: ['clipboard-read', 'clipboard-write'] });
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
      return { tables, over: document.documentElement.scrollWidth - innerWidth, wide, text: document.body.innerText, h1: document.querySelectorAll('h1').length,
        answerBottom: head ? Math.round(head.getBoundingClientRect().bottom) : null, vh: innerHeight, answer: head?.textContent ?? null, calc: !!document.querySelector('[data-calc]') };
    });
    if (seen.over > 0) fault(`page is ${seen.over}px wider than the screen`);
    if (seen.wide.length) fault(`runs past the screen edge: ${seen.wide.join(', ')}`);
    if (seen.tables) fault(seen.tables + ' table(s) whose headings do not line up with their columns');
    if (seen.h1 !== 1) fault(`has ${seen.h1} main headings`);
    for (const bad of ['NaN', 'undefined', 'Infinity', '₹-', '[object', '−₹0']) if (seen.text.includes(bad)) fault(`shows "${bad}"`);
    if (seen.calc) {
      if (seen.answerBottom === null) fault('has no answer');
      else if (name !== 'desktop' && seen.answerBottom > seen.vh) fault(`answer ends at ${seen.answerBottom}px, below the first screen (${seen.vh}px)`);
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
