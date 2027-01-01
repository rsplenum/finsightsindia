// The live build (dist-live/) as Cloudflare serves it, plain files with public/_headers and public/_redirects, in Cloudflare's own runtime on this machine
// (wrangler dev). It holds what no other check can see, as they read dist/ through a plain file server: that a clean address is open to search, where old
// addresses lead, and that the figures a link carries reach the next calculator although no link in the page shows them (src/kit/chain.ts).
// The header that keeps an address with a query out of search is not here: a rule in Cloudflare's own settings adds it (docs/rebuild/03-owner-steps.md).
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const DIST = process.env.LINKS_DIST ?? 'dist-live', PORT = +(process.env.LINKS_PORT ?? 8791), AT = `http://localhost:${PORT}`;
const faults = [], fault = (m) => faults.push(m);

const server = spawn('npx', ['wrangler', 'dev', '--assets', DIST, '--port', String(PORT), '--inspector-port', '0', '--show-interactive-dev-session=false'], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; server.stdout.on('data', (d) => { log += d; }); server.stderr.on('data', (d) => { log += d; });
const stop = () => { try { process.kill(-server.pid); } catch { /* already gone */ } };
process.on('exit', stop);
for (let i = 0; ; i++) {
  if (await fetch(AT + '/robots.txt').then((r) => r.ok, () => false)) break;
  if (i > 120 || server.exitCode !== null) { console.log(`wrangler did not start:\n${log}`); process.exit(1); }
  await new Promise((ok) => setTimeout(ok, 500));
}

// ── What each address answers ──
const ask = async (path, headers = {}) => { const r = await fetch(AT + path, { redirect: 'manual', headers }); const body = await r.text(); return { status: r.status, to: r.headers.get('location'), robots: r.headers.get('x-robots-tag'), sniff: r.headers.get('x-content-type-options'), body }; };
const pages = readdirSync(DIST, { recursive: true }).map(String).filter((f) => f.endsWith('index.html')).map((f) => `/${f.replaceAll('\\', '/').slice(0, -'index.html'.length)}`);
const LOAN = '/home-loan-eligibility-calculator/', SHARED = `${LOAN}?salary=100000&value=8000000`;
for (const path of pages) {
  const clean = await ask(path), asked = await ask(`${path}?salary=100000`);
  if (clean.status !== 200 || clean.robots || /<meta name="robots"/.test(clean.body)) fault(`${path} answers ${clean.status} and says "${clean.robots ?? 'noindex in its head'}" to a search engine: a clean address is there to be found`);
  if (asked.status !== 200) fault(`${path}?salary=100000 answers ${asked.status}`);
  if (!asked.body.includes(`<link rel="canonical" href="https://arthametic.com${path}"`)) fault(`${path}?salary=100000 does not name its clean address as canonical`);
  if (!clean.sniff || !asked.sniff) fault(`${path} is sent without the headers of public/_headers`);
}
if (/^\s*Disallow:\s*\S/im.test((await ask('/robots.txt')).body)) fault('robots.txt shuts an address off: a crawler that may not open it never reads that it should be left out');
const MOVED = '/home-loan-balance-transfer-calculator/';
for (const [old, to] of [['/loan-balance-transfer-calculator/', MOVED], ['/loan-balance-transfer-calculator', MOVED], ['/loan-balance-transfer-calculator/?owed=6500000', `${MOVED}?owed=6500000`]]) { const r = await ask(old); if (r.status !== 301 || r.to !== to) fault(`${old} answers ${r.status} to ${r.to}, not 301 to ${to}`); }

// ── What a reader meets ──
const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const ready = (page) => page.waitForSelector('[data-calc][data-ready]', { state: 'attached', timeout: 15000 });
const open = async (path) => { const page = await ctx.newPage(); await page.goto(AT + path, { waitUntil: 'load' }); await ready(page); return page; };
const box = (page, id) => page.locator(`[data-field="${id}"] .box input`).inputValue().then((x) => +x.replace(/,/g, ''));
const here = (page) => page.url().slice(AT.length);

// A shared link fills the boxes, and its address stays as it was sent. Every address the site leads to is opened: one that wrote itself again as it opened
// was read by Google as a redirect, 68 of 277 of them (31-12-2026).
const leads = new Set([SHARED, `${LOAN}?salary=150000&value=8000000&down=2400000`]);
for (const path of pages) for (const m of readFileSync(join(DIST, path, 'index.html'), 'utf8').matchAll(/<a\b[^>]*>/g)) { const q = / data-chain-params="([^"]*)"/.exec(m[0])?.[1]; if (q) leads.add(`${/ href="([^"]*)"/.exec(m[0])[1]}?${q.replace(/&(amp|#38);/g, '&')}`); }
if (leads.size < 100) fault(`only ${leads.size} addresses with figures were found in the pages`);
const list = [...leads];
await Promise.all(Array.from({ length: 6 }, async () => {
  const page = await ctx.newPage();
  for (let to; (to = list.pop());) {
    await page.goto(AT + to, { waitUntil: 'load' }); await ready(page);
    if (here(page) !== to) fault(`${to} becomes ${here(page)} as it opens`);
    const wrong = await page.evaluate(() => [...new URLSearchParams(location.search)].filter(([id, x]) => { const f = document.querySelector(`[data-field="${id}"]`); if (!f) return true; const has = f.dataset.kind === 'choice' ? f.querySelector('input:checked')?.value : f.querySelector('.box input, input[type="hidden"]')?.value.replace(/,/g, ''); return /^\d{4}-/.test(x) ? has !== x : +has !== +x; }).map(([id, x]) => `${id}=${x}`));
    if (wrong.length) fault(`${to} opens without ${wrong.join(', ')} in its boxes`);
  }
  await page.close();
}));

// "Continue with these figures": the reader's own figures reach the next calculator by a click, in a new tab and by the Enter key, after the boxes were changed
// by typing and by the slider. The links themselves stay clean until one of them is touched.
const from = await open('/home-loan-emi-calculator/');
const dirty = () => from.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h.startsWith('/') && h.includes('?')));
const card = from.locator('[data-next]').first(), carried = () => card.getAttribute('data-chain-params'), first = await carried();
await from.locator('[data-field="amount"] .box input').fill('7300000');
await from.waitForFunction((was) => document.querySelector('[data-next]').dataset.chainParams !== was, first, { timeout: 8000 }).catch(() => fault('the first card does not follow a figure typed'));
const typed = await carried();
await from.locator('[data-field="rate"] .slide').focus(); for (let i = 0; i < 4; i++) await from.keyboard.press('ArrowRight');
await from.waitForFunction((was) => document.querySelector('[data-next]').dataset.chainParams !== was, typed, { timeout: 8000 }).catch(() => fault('the first card does not follow a slider'));
if ((await dirty()).length) fault(`links show figures before any is touched: ${(await dirty()).join(' ')}`);
const want = await carried(), rate = await box(from, 'rate'), target = `${await card.getAttribute('href')}?${want}`;
if (!want.includes('7300000') || !want.includes(`=${rate}`)) fault(`the first card carries "${want}", not ₹73,00,000 at ${rate}%`);
const arrived = async (page, way) => {
  await page.waitForLoadState('load'); await ready(page);
  if (here(page) !== target) fault(`${way} opens ${here(page)}, not ${target}`);
  const page73 = await page.evaluate(() => [...document.querySelectorAll('[data-boxes] .box input')].map((i) => +i.value.replace(/,/g, '')));
  if (!page73.includes(7300000) || !page73.includes(rate)) fault(`${way} opens on the figures ${page73.join(', ')}`);
};
for (const [way, act] of [['Ctrl and a click', () => card.click({ modifiers: ['ControlOrMeta'] })], ['the middle button', () => card.click({ button: 'middle' })]]) {
  const [tab] = await Promise.all([ctx.waitForEvent('page', { timeout: 8000 }), act()]);
  await arrived(tab, way); await tab.close();
}
// A card's figure may arrive while it is pressed. The press still opens it: it was lost for good when it had landed on the words replaced (the run on main of 01-01-2027).
await card.scrollIntoViewIfNeeded();
const spot = await card.locator('[data-gives] b').boundingBox(); await from.mouse.move(spot.x + 8, spot.y + 8);
await from.keyboard.down('ControlOrMeta'); await from.mouse.down();
await card.locator('[data-gives]').evaluate((g) => { g.innerHTML = g.innerHTML; });
const late = ctx.waitForEvent('page', { timeout: 8000 }).catch(() => null); await from.mouse.up(); await from.keyboard.up('ControlOrMeta');
const opened = await late; if (opened) { await arrived(opened, 'a press while the figure changes'); await opened.close(); } else fault('a press on a card whose figure changes meanwhile opens nothing');
await card.focus(); await Promise.all([from.waitForURL((u) => u.pathname + u.search === target, { timeout: 8000 }).catch(() => {}), from.keyboard.press('Enter')]);
await arrived(from, 'the Enter key');
await from.goBack(); await ready(from);
const back = await box(from, 'amount'); if (back !== 7300000) fault(`going back opens the first calculator on ${back}, not the reader's ₹73,00,000`);
await from.waitForFunction((q) => document.querySelector('[data-next]').dataset.chainParams === q, want, { timeout: 8000 }).catch(() => fault('after going back the first card has lost the figures'));
await Promise.all([from.waitForURL((u) => u.pathname + u.search === target, { timeout: 8000 }).catch(() => {}), card.click()]);
await arrived(from, 'a click');

await browser.close(); stop();
console.log(`${pages.length} pages and ${leads.size} addresses with figures, as Cloudflare's runtime serves them.`);
if (faults.length) { console.log(`\n${faults.length} fault(s):\n${faults.join('\n')}`); process.exit(1); }
console.log('No faults.');
process.exit(0);
