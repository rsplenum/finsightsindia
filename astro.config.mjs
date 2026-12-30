// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

// Only the build of main for the real domain may be indexed (src/layouts/Base.astro holds the same rule for the page's own
// tag). Every other build, whatever address it is served from, also says so in a header on every file, so a preview is
// kept out of search even where a crawler reads no HTML (a PDF, the sitemap).
const live = process.env.PUBLIC_LIVE === '1' && (!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main');
const previewHeaders = {
  name: 'preview-noindex',
  hooks: { 'astro:build:done': ({ dir }) => { if (!live) appendFileSync(new URL('_headers', dir), '\n# This build is not the live site.\n/*\n  X-Robots-Tag: noindex, nofollow\n'); } },
};

// public/ads.txt is a note that no one may sell advertisements here yet. Once PUBLIC_ADSENSE_PUB_ID is set, the built file
// names Google and that publisher instead (src/kit/build.ts stops a build whose number is mistyped).
const publisher = /^(?:ca-)?(pub-\d{16})$/.exec((process.env.PUBLIC_ADSENSE_PUB_ID ?? '').trim())?.[1];
const adsTxt = {
  name: 'ads-txt',
  hooks: { 'astro:build:done': ({ dir }) => { if (publisher) writeFileSync(new URL('ads.txt', dir), `google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`); } },
};

// A calculator's file holds its boxes, its sum and its words. The words are in the page's HTML already and its script never reads
// them, so they are left out of what a browser is sent: every part named here is written as an empty list in the script.
const PRINTED = new Set(['conventions', 'sources', 'related', 'aside', 'checked']);
// A calculator's own title, description and line under its name are printed when the page is built too. Those names are used for other
// things deeper in the file (a chart's title), so they are cut only from the object that is a calculator: the one with a `slug` and an `h1`.
const PAGE = new Set(['title', 'description', 'lede']);
// Where a rule was read stands beside the rule in its dated file, for the page's sources and for whoever checks it. No script reads these.
const PROOF = new Set(['source', 'url', 'note', 'sure']);
/** @type {import('vite').Plugin} */
const wordsStayHome = {
  name: 'words-stay-home', enforce: 'post', apply: 'build',
  transform(code, id) {
    if (this.environment.name !== 'client') return null;
    if (!/\/src\/calculators\/[a-z0-9-]+\.ts$/.test(id)) return null;
    /** @type {[number, number][]} */
    const cut = [];
    const walk = (/** @type {any} */ n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      const keys = n.type === 'ObjectExpression' ? n.properties.map((/** @type {any} */ p) => p.key?.name) : [];
      if (keys.includes('slug') && keys.includes('h1')) n.properties.forEach((/** @type {any} */ p) => { if (PAGE.has(p.key?.name)) p.printed = true; });
      if (n.printed) { cut.push([n.start, n.end]); return; }
      if (n.type === 'Property' && !n.computed && PRINTED.has(n.key.name)) { cut.push([n.start, n.end]); return; }
      for (const k in n) if (k !== 'type') walk(n[k]);
    };
    walk(this.parse(code).body);
    let out = code;
    for (const [from, to] of cut.sort((a, b) => b[0] - a[0])) out = `${out.slice(0, from)}${/^\w+/.exec(code.slice(from, to))?.[0]}: []${out.slice(to)}`;
    return { code: out, map: null };
  },
};

/** @type {import('vite').Plugin} */
const proofStaysHome = {
  name: 'proof-stays-home', enforce: 'pre', apply: 'build',
  transform(code, id) {
    if (this.environment.name !== 'client' || !/\/engine\/data\/.+\.json$/.test(id)) return null;
    return { code: JSON.stringify(JSON.parse(code), (key, value) => (PROOF.has(key) ? undefined : value)), map: null };
  },
};

// The builder wraps each fetched part in 1.8 KB that first fetches the part's stylesheet and preloads. Styles here are in the page and there is no list to preload, so the part is
// simply asked for.
/** @type {import('vite').Plugin} */
const plainFetch = {
  name: 'plain-fetch', enforce: 'post', apply: 'build',
  transform(_, id) { return this.environment.name === 'client' && /vite\/preload-helper/.test(id) ? { code: 'export const __vitePreload = (load) => load();', map: null } : null; },
};

// A calculator's page names its own files in its head, so the browser asks for all of them at once. The script that fetches a calculator
// therefore carries no list of what each of them needs: with one, every page sent the names of every other calculator's parts too.
/** @type {Map<string, string[]>} each calculator's file, and the files it imports */
const filesOf = new Map();
/** @type {import('vite').Plugin} */
const noteFiles = {
  name: 'note-files', apply: 'build', configEnvironment: (env) => (env === 'client' ? { build: { modulePreload: false } } : undefined),
  generateBundle(_, bundle) {
    if (this.environment.name !== 'client') return;
    for (const chunk of Object.values(bundle)) {
      const name = chunk.type === 'chunk' && /\/src\/calculators\/([a-z0-9-]+)\.ts$/.exec(chunk.facadeModuleId ?? '')?.[1];
      if (!name) continue;
      const all = new Set([chunk.fileName]);
      for (const f of all) { const c = bundle[f]; if (c?.type === 'chunk') c.imports.forEach((i) => all.add(i)); }
      filesOf.set(name, [...all]);
    }
  },
};
const nameFiles = {
  name: 'name-files',
  hooks: { 'astro:build:done': ({ dir, pages }) => {
    for (const { pathname } of pages) {
      const at = new URL(`${pathname}index.html`, dir), html = existsSync(at) ? readFileSync(at, 'utf8') : '', files = filesOf.get(/ data-calc="([a-z0-9-]+)"/.exec(html)?.[1] ?? '');
      if (files) writeFileSync(at, html.replace(/ data-calc="[a-z0-9-]+"/, (m) => `${m} data-src="/${files[0]}"`).replace('</head>', () => `${files.map((f) => `<link rel="modulepreload" href="/${f}">`).join('')}</head>`));
    }
  } },
};

// Static pages only: every page is plain HTML built ahead of time, and each calculator runs in the reader's browser.
export default defineConfig({
  integrations: [previewHeaders, adsTxt, nameFiles],
  site: 'https://arthametic.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss(), wordsStayHome, proofStaysHome, plainFetch, noteFiles] },
});
