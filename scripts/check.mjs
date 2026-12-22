// Opens every built page on a phone and on a desktop and fails if a reader would meet a fault:
// a page error, a request to another host, a line wider than the screen, a broken figure (NaN, undefined), or, on a
// calculator, an answer that is not on the first phone screen or that does not change when a figure does.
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
for (const path of pages) {
  const html = readFileSync(join(DIST, path, 'index.html'), 'utf8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) if (!built.has(m[1]) && !m[1].startsWith('/_astro/') && !m[1].startsWith('/fonts/')) broken.add(`${path} links to ${m[1]}, which is not built`);
}

const server = await serve(DIST, PORT);
const browser = await chromium.launch();
const faults = [];
let heaviest = 0;
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['small phone', { width: 360, height: 640 }], ['desktop', { width: 1440, height: 900 }]]) {
  const ctx = await browser.newContext({ viewport, colorScheme: name === 'desktop' ? 'dark' : 'light' });
  for (const path of pages) {
    const page = await ctx.newPage();
    const fault = (m) => faults.push(`${path} [${name}] ${m}`);
    let script = 0;
    page.on('pageerror', (e) => fault(`page error: ${String(e).slice(0, 160)}`));
    page.on('console', (m) => m.type() === 'error' && fault(`console error: ${m.text().slice(0, 160)}`));
    page.on('request', (r) => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:')) fault(`asks another host: ${r.url().slice(0, 100)}`); });
    page.on('response', async (r) => { if (r.status() >= 400) fault(`${r.status()} for ${r.url().slice(ORIGIN.length)}`); if (r.request().resourceType() === 'script') script += (await r.body().catch(() => Buffer.alloc(0))).length; });
    await page.goto(ORIGIN + path, { waitUntil: 'networkidle' });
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
      // Every figure box must move the answer region when stepped.
      const before = await page.locator('[data-out="answer"]').innerHTML();
      await page.locator('[data-boxes] .field[data-kind]:not([data-kind="choice"]) button[data-step="1"]').first().click();
      const after = await page.locator('[data-out="answer"]').innerHTML();
      if (before === after) fault('the answer did not change when the first figure was raised');
      if (!page.url().includes('?')) fault('the changed figure is not kept in the link');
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
    if (script / 1024 > SCRIPT_BUDGET_KB) fault(`loads ${Math.round(script / 1024)} KB of script, over the ${SCRIPT_BUDGET_KB} KB budget`);
    heaviest = Math.max(heaviest, script);
    await page.close();
  }
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${pages.length} pages opened at 3 sizes. Heaviest page loads ${Math.round(heaviest / 1024)} KB of script before compression.`);
faults.push(...broken);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n` + [...new Set(faults)].join('\n')); process.exit(1); }
console.log('No faults.');
