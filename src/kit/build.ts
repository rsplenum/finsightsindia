/** What this one build is told by its environment: whether it is the live site, and whether it carries advertisements.
 * Read when a page is built and never in the browser. */
import units from '../ads.json';

/** Only the build of main for the real domain may be indexed; every preview says noindex. Cloudflare gives the dashboard's
 * build variables to preview builds too, so the branch is checked as well (astro.config.mjs holds the same rule). */
export const LIVE = import.meta.env.PUBLIC_LIVE === '1' && (!process.env.WORKERS_CI_BRANCH || process.env.WORKERS_CI_BRANCH === 'main');

/** The three places an advertisement may stand on a calculator's page, and no other. */
export const AD_SLOTS = ['result-anchor', 'desktop-rail', 'mid-content'] as const;
export type AdSlotName = (typeof AD_SLOTS)[number];
export interface Ads {
  /** PUBLIC_ADSENSE_ENABLED. Off, a page holds no trace of an ad box. On, the three boxes stand at their fixed heights. */
  enabled: boolean;
  /** PUBLIC_ADSENSE_PUB_ID, as "pub-…". Set alone, it writes ads.txt and the tag AdSense reads to know the site is ours. */
  publisher: string | null;
  /** The number AdSense gives each ad unit (src/ads.json). They are public, as the publisher's number is. */
  units: Record<AdSlotName, string | null>;
}

/** A setting that is wrong stops the build: a live page never carries an empty box or a mistyped publisher. */
export function readAds(env: Record<string, string | undefined>, unit: Ads['units'], live: boolean): Ads {
  const typed = (env.PUBLIC_ADSENSE_PUB_ID ?? '').trim(), publisher = /^(?:ca-)?(pub-\d{16})$/.exec(typed)?.[1] ?? null;
  if (typed && !publisher) throw new Error(`PUBLIC_ADSENSE_PUB_ID should read "pub-" and 16 digits; it is "${typed}"`);
  const said = (env.PUBLIC_ADSENSE_ENABLED ?? '').trim().toLowerCase(), enabled = said === 'true' || said === '1';
  const missing = [...(publisher ? [] : ['PUBLIC_ADSENSE_PUB_ID']), ...AD_SLOTS.filter((s) => !unit[s]).map((s) => `the unit "${s}" in src/ads.json`)];
  if (enabled && live && missing.length) throw new Error(`Advertisements are on, but the live site would show empty boxes. Missing: ${missing.join(', ')}`);
  return { enabled, publisher, units: unit };
}
export const ADS = readAds({ PUBLIC_ADSENSE_ENABLED: import.meta.env.PUBLIC_ADSENSE_ENABLED, PUBLIC_ADSENSE_PUB_ID: import.meta.env.PUBLIC_ADSENSE_PUB_ID }, units.units, LIVE);
