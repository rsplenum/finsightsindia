// Draws what is made from the logo: the tab's icon (public/favicon.svg), a phone's home-screen icon (public/apple-touch-icon.png)
// and the picture a shared link shows (public/share.png). The last two are PNG because phones and link previews read no SVG.
// The shapes are read from src/components/ArthaMeticLogo.astro, so there is one drawing of them. Run by hand: node scripts/brand.mjs
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
const logo = await readFile('src/components/ArthaMeticLogo.astro', 'utf8'), site = await readFile('src/kit/site.ts', 'utf8');
const [markInk, markTeal, wordInk, wordTeal] = [...logo.matchAll(/class="logo-(?:ink|teal)" d="([^"]+)"/g)].map((m) => m[1]);
const LIGHT = ['#0F172A', '#0F766E'], DARK = ['#F8FAFC', '#2DD4BF'], host = site.match(/url: 'https:\/\/([^']+)'/)[1];
await writeFile('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>.i{fill:${LIGHT[0]}}.t{fill:${LIGHT[1]}}@media (prefers-color-scheme:dark){.i{fill:${DARK[0]}}.t{fill:${DARK[1]}}}</style><path class="i" d="${markInk}"/><path class="t" d="${markTeal}"/></svg>\n`);
const mark = (h, [ink, teal]) => `<svg viewBox="0 0 16 16" height="${h}" width="${h}"><path fill="${ink}" d="${markInk}"/><path fill="${teal}" d="${markTeal}"/></svg>`;
const word = (h, [ink, teal]) => `<svg viewBox="0 -1 170 26" height="${h}" width="${(h * 170) / 26}"><path fill="${ink}" d="${wordInk}"/><path fill="${teal}" d="${wordTeal}"/></svg>`;
const font = (await readFile('public/fonts/inter-latin.woff2')).toString('base64');
const style = `<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:I}</style>`;
const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const draw = async (file, width, height, html) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
};
await draw('public/share.png', 1200, 630, `<body style="height:630px;padding:76px 84px;display:flex;flex-direction:column;justify-content:space-between;background:#f5f5f7;color:#0f172a">
  <div style="display:flex;align-items:center;gap:22px">${mark(64, LIGHT)}${word(42, LIGHT)}</div>
  <div style="font-size:112px;line-height:1.06;font-weight:700;letter-spacing:-.045em">The answer first.<br><span style="color:#0f766e">Then the working.</span></div>
  <div style="display:flex;justify-content:space-between;font-size:32px;color:#4b4d54"><span>Free money calculators for India</span><span>${host}</span></div></body>`);
await draw('public/apple-touch-icon.png', 180, 180, `<body style="height:180px;display:grid;place-items:center;background:#0f172a">${mark(112, DARK)}</body>`);
await browser.close();
