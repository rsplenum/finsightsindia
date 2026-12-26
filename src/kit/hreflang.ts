/** Which page of one country answers the same question in another, for the `hreflang` tags in every page's head.
 *
 * India's pages stand at the root and are the default for a reader no country's page is written for (`x-default`). A page for
 * another country stands under that country's folder. Each pair is said once, here, and both of its pages then name each
 * other: search engines ignore a pair that only one side names. */
import { SITE } from './site';

/** India's path to its counterpart in the United States: `'/emi-calculator/': '/us/loan-payment-calculator/'`. None is built yet. */
export const US_PAIRS: Record<string, string> = {};

export interface Alternate { hreflang: 'en-IN' | 'en-US' | 'x-default'; href: string }

/** The tags for one page. An India page names itself, its counterpart where it has one, and itself again as the default. A page
 * under /us/ names itself, and its India counterpart with the default where it has one. */
export function alternates(path: string, pairs: Record<string, string> = US_PAIRS): Alternate[] {
  const at = (p: string) => SITE.url + p, abroad = path.startsWith('/us/');
  const india = abroad ? Object.keys(pairs).find((k) => pairs[k] === path) : path, us = abroad ? path : pairs[path];
  return [
    ...(india ? [{ hreflang: 'en-IN' as const, href: at(india) }] : []),
    ...(us ? [{ hreflang: 'en-US' as const, href: at(us) }] : []),
    ...(india ? [{ hreflang: 'x-default' as const, href: at(india) }] : []),
  ];
}
