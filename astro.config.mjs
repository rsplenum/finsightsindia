// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import { appendFileSync, readFileSync } from 'node:fs';

// Only the build of main for the real domain may be indexed (src/layouts/Base.astro holds the same rule for the page's own
// tag). Every other build, whatever address it is served from, also says so in a header on every file, so a preview is
// kept out of search even where a crawler reads no HTML (a PDF, the sitemap).
const live = process.env.PUBLIC_LIVE === '1' && (!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main');
const previewHeaders = {
  name: 'preview-noindex',
  hooks: { 'astro:build:done': ({ dir }) => { if (!live) appendFileSync(new URL('_headers', dir), '\n# This build is not the live site.\n/*\n  X-Robots-Tag: noindex, nofollow\n'); } },
};

// The sandbox under /_preview/ may run the calculators themselves, and must still leave every live page's files as they
// are. A module asked for with "?alive" is a copy of its own, and so is everything that copy imports: the prototype's
// script is then built from its own copies and shares no file with a live page.
const HELPER = '\0vite/preload-helper.js';
const sandboxCopies = {
  name: 'preview-own-copies',
  enforce: /** @type {const} */ ('pre'),
  /** @param {string} source @param {string | undefined} importer @param {object} options */
  async resolveId(source, importer, options) {
    if (!importer?.endsWith('?alive') || source.includes('?')) return null;
    // The bundler's helper for a file loaded on demand is copied too, or the prototype and the live pages would share it.
    if (source === HELPER) return HELPER + '?alive';
    const found = await this.resolve(source, importer.slice(0, -'?alive'.length), { ...options, skipSelf: true });
    // Only a file of this repo is copied: the bundler's own helpers are left as they are.
    return found && !found.external && found.id.startsWith('/') && !found.id.includes('?') && !found.id.includes('/node_modules/') ? { ...found, id: found.id + '?alive' } : found;
  },
  /** A copy of a data file is read as the data it is. @param {string} id */
  async load(id) {
    if (id === HELPER + '?alive') return (await this.load({ id: HELPER })).code;
    return id.endsWith('.json?alive') ? 'export default ' + readFileSync(id.slice(0, -'?alive'.length), 'utf8') : null;
  },
};

// Static pages only: every page is plain HTML built ahead of time, and each calculator runs in the reader's browser.
export default defineConfig({
  integrations: [previewHeaders],
  site: 'https://projectfinsight.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss(), sandboxCopies] },
});
