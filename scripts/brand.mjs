// Draws the two pictures made from the mark: what a shared link shows (public/share.png) and a phone's home-screen icon
// (public/touch-icon.png). The mark is read from the header, so there is one drawing of it. Run by hand: node scripts/brand.mjs
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const header = await readFile('src/components/Header.astro', 'utf8'), site = await readFile('src/kit/site.ts', 'utf8');
const path = header.match(/class="brand"[^>]*><svg viewBox="0 0 18 24"[^>]*><path d="([^"]+)"/)[1], name = site.match(/name: '([^']+)'/)[1], host = site.match(/url: 'https:\/\/([^']+)'/)[1];
const font = (await readFile('public/fonts/inter-latin.woff2')).toString('base64');
const mark = (h) => `<svg viewBox="0 0 18 24" height="${h}" width="${(h * 18) / 24}" fill="currentColor"><path d="${path}"/></svg>`;
const style = `<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:I}</style>`;
const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const draw = async (file, width, height, html) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(style + html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file });
  await page.close();
};
await draw('public/share.png', 1200, 630, `<body style="height:630px;padding:76px 84px;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(60rem 34rem at 100% 0,#e4f1ec,transparent),radial-gradient(50rem 34rem at 0 0,#eceafa,transparent),#f5f5f8;color:#16171a">
  <div style="display:flex;align-items:center;gap:22px;font-size:50px;font-weight:650;letter-spacing:-.02em">${mark(62)}${name}</div>
  <div style="font-size:112px;line-height:1.06;font-weight:700;letter-spacing:-.045em">The answer first.<br><span style="color:#6d6f76">Then the working.</span></div>
  <div style="display:flex;justify-content:space-between;font-size:32px;color:#4b4d54"><span>Free money calculators for India</span><span>${host}</span></div></body>`);
await draw('public/touch-icon.png', 180, 180, `<body style="height:180px;display:grid;place-items:center;background:#0f172a;color:#fff">${mark(112)}</body>`);
await browser.close();
