// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import { appendFileSync, writeFileSync } from 'node:fs';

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

// Static pages only: every page is plain HTML built ahead of time, and each calculator runs in the reader's browser.
export default defineConfig({
  integrations: [previewHeaders, adsTxt],
  site: 'https://arthametic.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss()] },
});
