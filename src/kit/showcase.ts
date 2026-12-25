/** Which calculators stand on a coloured card, on which surface, and in which form their graphic is drawn. Only the choice
 * is made here: every mark and figure on a card comes from the calculator's own worked case (src/kit/graphics.ts). */
import type { Group } from './types';
import type { Kind } from './graphics';
import { inGroup } from './registry';

/** The six surfaces; their colours are in src/styles/global.css, each set for light and for dark. */
export type Tone = 'forest' | 'navy' | 'amber' | 'cobalt' | 'charcoal' | 'terracotta';
export interface Show { slug: string; tone: Tone; kind?: Kind }

/** The home page's six, in reading order: three to a row on a desktop. */
export const HOME: Show[] = [
  { slug: 'home-loan-emi-calculator', tone: 'forest', kind: 'bars' },
  { slug: 'step-up-sip-calculator', tone: 'amber', kind: 'bars' },
  { slug: 'swp-calculator', tone: 'charcoal', kind: 'trend' },
  { slug: 'home-loan-eligibility-calculator', tone: 'navy', kind: 'compare' },
  { slug: 'hra-calculator', tone: 'terracotta', kind: 'compare' },
  { slug: 'salary-calculator', tone: 'cobalt', kind: 'split' },
];
/** The other calculators that open a family's page. Where a family's first two would be drawn alike (two loans, two
 * SIPs), one is drawn as its whole and the other year by year. */
const MORE: Show[] = [
  { slug: 'emi-calculator', tone: 'navy', kind: 'split' },
  { slug: 'sip-calculator', tone: 'forest', kind: 'split' },
  { slug: 'epf-calculator', tone: 'navy', kind: 'split' },
  { slug: 'ppf-calculator', tone: 'forest', kind: 'bars' },
  { slug: 'income-tax-calculator', tone: 'terracotta', kind: 'compare' },
  { slug: 'purchasing-power-calculator', tone: 'charcoal', kind: 'bars' },
  { slug: 'gst-calculator', tone: 'cobalt', kind: 'split' },
];
const SPARE: Record<Group, [Tone, Tone]> = { loans: ['navy', 'forest'], invest: ['forest', 'amber'], save: ['navy', 'forest'], tax: ['terracotta', 'cobalt'], basics: ['charcoal', 'cobalt'] };

/** A family's first two calculators, as cards. One not named above still gets a card, on its family's spare surface and
 * in the form its result is drawn in by default, so a change of order never leaves a family's page without its opening. */
export const featured = (g: Group): Show[] =>
  inGroup(g).slice(0, 2).map((s, i) => [...HOME, ...MORE].find((x) => x.slug === s.slug) ?? { slug: s.slug, tone: SPARE[g][i]! });
