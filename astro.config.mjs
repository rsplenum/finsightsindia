// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Static pages only: every page is plain HTML built ahead of time, and each calculator runs in the reader's browser.
export default defineConfig({
  site: 'https://projectfinsight.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss()] },
});
