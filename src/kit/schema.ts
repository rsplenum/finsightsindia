/** Everything a search engine reads as data (JSON-LD), made in one place. Each maker takes what the page shows and says no more
 * than that: a fact that is not on the page is not in its data. src/components/Head.astro writes the result into the head. */
import { SITE } from './site';
import { GROUPS, type Group, type Spec } from './types';
import { IN_LOCALE } from './locale';
import type { Guide } from '../guides/types';

type Node = Record<string, unknown>;
const at = (path: string) => SITE.url + path;
const node = (type: string, rest: Node): Node => ({ '@context': 'https://schema.org', '@type': type, ...rest });
/** The site and who stands behind it are described in full on the home page and named by these everywhere else. */
const ORG = at('/#organization'), WEBSITE = at('/#website'), ABOUT = at('/about/'), PERSON = `${ABOUT}#${SITE.maker.id}`;

export interface Step { name: string; path: string }
export const breadcrumbs = (steps: Step[]) => node('BreadcrumbList', { itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: at(s.path) })) });

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
export const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e: string) => ENTITY[e]!).replace(/\s+/g, ' ').trim();
/** The questions under "Questions people ask", word for word as the page prints them, and nothing else (scripts/audit-aio.mjs
 * reads both from the built page and compares). */
export const faq = (asked: { q: string; a: string }[]): Node[] =>
  asked.length ? [node('FAQPage', { mainEntity: asked.map((x) => ({ '@type': 'Question', name: plain(x.q), acceptedAnswer: { '@type': 'Answer', text: plain(x.a) } })) })] : [];

/** The steps above a calculator, by the short names the header uses, then the page itself by its heading. */
export const above = (spec: Spec, parent?: Spec): Step[] => [{ name: 'Home', path: '/' }, { name: GROUPS[spec.group].name, path: `/${GROUPS[spec.group].hub}/` }, ...(parent ? [{ name: parent.name, path: `/${parent.slug}/` }] : [])];

export function calculatorPage(spec: Spec, description: string, asked: { q: string; a: string }[], parent?: Spec): Node[] {
  const url = at(`/${spec.slug}/`), L = spec.locale ?? IN_LOCALE;
  return [
    node('WebApplication', { '@id': `${url}#app`, name: spec.h1, url, description, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: L.currency.code }, dateModified: spec.checked ?? SITE.checked, inLanguage: L.tag, publisher: { '@type': 'Organization', '@id': ORG, name: SITE.name, url: SITE.url } }),
    node('WebPage', { '@id': url, url, name: spec.h1, inLanguage: L.tag, isPartOf: { '@id': WEBSITE }, lastReviewed: spec.checked ?? SITE.checked }),
    breadcrumbs([...above(spec, parent), { name: spec.h1, path: `/${spec.slug}/` }]),
    ...faq(asked),
  ];
}

export function hubPage(group: Group, tools: Spec[]): Node[] {
  const g = GROUPS[group], url = at(`/${g.hub}/`);
  return [
    node('CollectionPage', { '@id': url, name: g.h1, url, description: g.blurb, inLanguage: IN_LOCALE.tag, isPartOf: { '@id': WEBSITE }, mainEntity: { '@id': `${url}#list` } }),
    node('ItemList', { '@id': `${url}#list`, name: g.h1, numberOfItems: tools.length, itemListElement: tools.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.h1, url: at(`/${s.slug}/`) })) }),
    breadcrumbs([{ name: 'Home', path: '/' }, { name: g.h1, path: `/${g.hub}/` }]),
  ];
}

/** The steps above a guide. */
export const aboveGuide: Step[] = [{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides/' }];
/** The day a guide last changed, as its page prints it and as search engines are told. */
export const updated = (g: Guide) => g.modified ?? g.checked;
/** A guide: an article by the site itself, the person who reviewed it as its page names them, and the documents it cites. schema.org keeps `reviewedBy` for the page, not the article. */
export function guidePage(g: Guide): Node[] {
  const url = at(`/guides/${g.slug}/`), site = { '@type': 'Organization', '@id': ORG, name: SITE.name, url: SITE.url, logo: { '@type': 'ImageObject', url: at('/apple-touch-icon.png'), width: 180, height: 180 } };
  return [
    node('Article', { '@id': `${url}#article`, url, headline: g.h1, description: g.description, image: at('/share.png'), datePublished: g.published, dateModified: updated(g), inLanguage: IN_LOCALE.tag,
      author: site, publisher: site, mainEntityOfPage: { '@type': 'WebPage', '@id': url, lastReviewed: g.checked, reviewedBy: { '@type': 'Person', '@id': PERSON, name: SITE.maker.name, url: ABOUT } }, isPartOf: { '@id': WEBSITE }, citation: g.sources.map((s) => ({ '@type': 'CreativeWork', name: s.label, url: s.href })) }),
    breadcrumbs([...aboveGuide, { name: g.h1, path: `/guides/${g.slug}/` }]),
    ...faq(g.faqs),
  ];
}
export function guidesHub(name: string, description: string, guides: Guide[]): Node[] {
  const url = at('/guides/');
  return [
    node('CollectionPage', { '@id': url, name, url, description, inLanguage: IN_LOCALE.tag, isPartOf: { '@id': WEBSITE }, mainEntity: { '@id': `${url}#list` } }),
    node('ItemList', { '@id': `${url}#list`, name, numberOfItems: guides.length, itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.h1, url: at(`/guides/${g.slug}/`) })) }),
    breadcrumbs(aboveGuide),
  ];
}

/** The home page: who runs the site, and the site. No search is named: Google ended its search box in results in November 2024, and followed the pattern of
 * the address as if it were a page (Search Console, 31-12-2026). */
export const homePage = (): Node[] => [
  node('Organization', { '@id': ORG, name: SITE.name, url: SITE.url, logo: { '@type': 'ImageObject', url: at('/apple-touch-icon.png'), width: 180, height: 180 }, email: SITE.email }),
  node('WebSite', { '@id': WEBSITE, name: SITE.name, url: at('/'), description: SITE.tagline, inLanguage: IN_LOCALE.tag, publisher: { '@id': ORG } }),
];

/** A page of words: About, Contact, Privacy and the rest. */
export const wordsPage = (type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage', path: string, name: string, description: string): Node[] =>
  [node(type, { '@id': at(path), url: at(path), name, description, inLanguage: IN_LOCALE.tag, isPartOf: { '@id': WEBSITE }, publisher: { '@id': ORG } })];

/** The one Person on the site, described on About alone; a guide names them as its reviewer and points there. No employer is ever named. */
export function maker(): Node {
  const M = SITE.maker;
  return node('Person', { '@id': PERSON, name: M.name, url: ABOUT,
    description: `Makes ${SITE.name} and its calculation engine, and reviews its sums. ${M.credential}, with ${M.years} of practical experience evaluating retail and business loan proposals against public Indian lending norms.`,
    hasCredential: { '@type': 'EducationalOccupationalCredential', name: M.credential, recognizedBy: { '@type': 'Organization', name: M.body, url: M.bodyUrl } } });
}
/** As it is written into the page: a "<" inside a string could close the script early. */
export const written = (d: object) => JSON.stringify(d).replace(/</g, '\\u003c');
