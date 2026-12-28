/** Every calculator's file, by name, each fetched when it is asked for. The list itself is some 6 KB, so a page does not carry it: a page's own calculator is
 * named in its HTML when the site is built (`data-src`, astro.config.mjs), and this file comes in with the three cards, at the first touch of a box. */
import type { Spec } from './types';

export const specs = import.meta.glob<{ default: Spec; variants?: Spec[] }>('./*.ts', { base: '../calculators' });
