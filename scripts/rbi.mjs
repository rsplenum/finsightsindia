/**
 * What RBI has changed since we last looked: `npm run rbi`.
 * RBI's mobile site opens these pages for a phone and sends a desktop browser to its home page (the owner, 01-01-2027), so this opens them as a phone.
 * It reads the list of Master Directions in force and every notification numbered after the last one we saw, and prints what is new, re-dated or gone
 * against docs/rbi/index.json. Nothing is written without `-- --save`, which makes today's list the one to compare with: save only after reading the news.
 *   npm run rbi -- --get <file or notification number> <folder>   downloads one paper; where RBI's link to a notification's PDF is broken, the words on its page
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { chromium, devices } from 'playwright';

const SITE = 'https://m.rbi.org.in/Scripts/', LIST = `${SITE}BS_ViewMasterDirections.aspx?did=401`, INDEX = new URL('../docs/rbi/index.json', import.meta.url);
const paper = (id) => `${SITE}NotificationUser.aspx?Id=${id}&Mode=0`;
/** Notifications are numbered in order; this many empty numbers in a row is the end. */
const GAP = 20;
const args = process.argv.slice(2), seen = JSON.parse(await readFile(INDEX, 'utf8'));
const browser = await chromium.launch();
const phone = await browser.newContext({ ...devices['Pixel 7'], locale: 'en-IN' });

/** Each Direction under its kind of lender, with its title, its page and its PDF. */
async function directions() {
  const page = await phone.newPage();
  await page.goto(LIST, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => document.querySelectorAll('a[href*=".PDF" i]').length > 50, null, { timeout: 20000 })
    .catch(() => { throw new Error(`RBI did not show its list (it opened ${page.url()}). Try again later, or ask the owner for the PDF.`); });
  return page.evaluate(() => {
    const out = []; let lender = '', date = '';
    for (const row of document.querySelectorAll('tr')) {
      if (row.querySelector('tr')) continue;
      const text = row.innerText.trim().replace(/\s+/g, ' '), links = [...row.querySelectorAll('a')], pdf = links.find((a) => /\.pdf/i.test(a.href));
      if (/^[A-Z][a-z]{2} \d\d, \d{4}$/.test(text)) date = text;
      else if (!pdf) { if (text && text.length < 80) lender = text; }
      else { const name = links.find((a) => a !== pdf && a.innerText.trim()); out.push({ lender, date, title: (name?.innerText ?? text).trim().replace(/\s+/g, ' '), page: name?.href ?? '', pdf: pdf.href }); }
    }
    return out;
  });
}
async function notification(id) {
  const html = await (await phone.request.get(paper(id), { timeout: 30000 })).text();
  const title = (/class="?tableheader"?[^>]*>\s*<b>([\s\S]*?)<\/b>/i.exec(html)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  return title && { id, title, number: /RBI\/20\d\d-\d\d\/\d+/.exec(html)?.[0] ?? '', pdf: /https?:[^"' ]+notification\/PDFs\/[^"' ]+\.pdf/i.exec(html)?.[0] ?? '' };
}
/** The paper as RBI prints it on the notification's own page, without the site's menus round it. */
async function wordsOf(id) {
  const page = await phone.newPage(); await page.goto(paper(id), { waitUntil: 'domcontentloaded', timeout: 30000 });
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\n\s*\n+/g, '\n\n'), from = text.search(/RBI\/20\d\d-\d\d\/\d+/), end = text.search(/\n2\d{3}\n+2\d{3}\n+2\d{3}\n/);
  if (from < 0) throw new Error(`${paper(id)} did not show the paper`);
  return `${paper(id)}\n\n${text.slice(from, end > from ? end : undefined).trim()}\n`;
}
async function newer(after) {
  const found = [];
  for (let id = after + 1, empty = 0; empty < GAP; id += 4) for (const n of await Promise.all([0, 1, 2, 3].map((k) => notification(id + k)))) { if (n) { found.push(n); empty = 0; } else empty++; }
  return found;
}

try {
  const at = args.indexOf('--get');
  if (at >= 0) {
    const [what, folder = '.'] = args.slice(at + 1);
    const note = /^\d+$/.test(what ?? ''), url = note ? (await notification(Number(what)))?.pdf : seen.directions.find((d) => basename(d.pdf) === what)?.pdf;
    if (!url) throw new Error(`No paper called ${what}. Give a PDF's name as in docs/rbi/index.json, or a notification's number.`);
    const body = await (await phone.request.get(url, { timeout: 60000 })).body();
    const whole = body.subarray(0, 4).toString() === '%PDF';
    if (!whole && !note) throw new Error(`${url} did not send a PDF`);
    await mkdir(folder, { recursive: true });
    const to = join(folder, whole ? basename(url) : `${what}.txt`);
    await writeFile(to, whole ? body : await wordsOf(what));
    console.log(`Saved ${to}${whole ? '' : " (RBI's link to the PDF is broken, so these are the words on its page)"}`);
  } else {
    const [now, notes] = await Promise.all([directions(), newer(seen.lastNotification)]), key = (d) => d.page || d.pdf;
    const before = new Map(seen.directions.map((d) => [key(d), d])), after = new Map(now.map((d) => [key(d), d]));
    const say = (name, rows) => { console.log(`\n${name}: ${rows.length}`); rows.forEach((r) => console.log(`  ${r}`)); };
    console.log(`RBI's list holds ${now.length} Master Directions. Ours was read on ${seen.read}.`);
    say('New Directions', now.filter((d) => !before.has(key(d))).map((d) => `${d.title}\n    ${d.pdf}`));
    say('Updated since', now.filter((d) => before.has(key(d)) && before.get(key(d)).title !== d.title).map((d) => `${d.title}\n    was: ${before.get(key(d)).title}`));
    say('No longer listed', seen.directions.filter((d) => !after.has(key(d))).map((d) => d.title));
    say('Notifications since (an amendment counts from its own date, before the Directions show it)', notes.map((n) => `${n.id} ${n.number} ${n.title}`));
    if (args.includes('--save')) {
      await writeFile(INDEX, `${JSON.stringify({ read: new Date().toISOString().slice(0, 10), lastNotification: notes.at(-1)?.id ?? seen.lastNotification, directions: now }, null, 1)}\n`);
      console.log('\nSaved to docs/rbi/index.json.');
    }
  }
} finally { await browser.close(); }
