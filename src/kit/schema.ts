/** Everything a search engine reads as data (JSON-LD), made in one place. Each maker takes what the page shows and says no more
 * than that: a fact that is not on the page is not in its data. src/components/Head.astro writes the result into the head. */
import { SITE } from './site';
import { GROUPS, type Group, type Spec } from './types';
import { IN_LOCALE } from './locale';

type Node = Record<string, unknown>;
const at = (path: string) => SITE.url + path;
const node = (type: string, rest: Node): Node => ({ '@context': 'https://schema.org', '@type': type, ...rest });
/** The site and who stands behind it are described in full on the home page and named by these everywhere else. */
const ORG = at('/#organization'), WEBSITE = at('/#website'), PERSON = at(`/about/#${SITE.maker.id}`);

export interface Step { name: string; path: string }
export const breadcrumbs = (steps: Step[]) => node('BreadcrumbList', { itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: at(s.path) })) });

/** A heading that asks something, with the words under it, is a question and its answer. */
export const isQuestion = (s: { h: string }) => s.h.endsWith('?');
const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'" };
export const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e: string) => ENTITY[e]!).replace(/\s+/g, ' ').trim();
/** Only the questions the page prints, word for word (scripts/check.mjs reads both and compares). None printed, none said. */
export function faq(sections: Spec['sections']): Node[] {
  const asked = sections.filter(isQuestion);
  return asked.length ? [node('FAQPage', { mainEntity: asked.map((s) => ({ '@type': 'Question', name: plain(s.h), acceptedAnswer: { '@type': 'Answer', text: s.body.map(plain).join(' ') } })) })] : [];
}

/** The steps above a calculator, by the short names the header uses, then the page itself by its heading. */
export const above = (spec: Spec, parent?: Spec): Step[] => [{ name: 'Home', path: '/' }, { name: GROUPS[spec.group].name, path: `/${GROUPS[spec.group].hub}/` }, ...(parent ? [{ name: parent.name, path: `/${parent.slug}/` }] : [])];

export function calculatorPage(spec: Spec, description: string, parent?: Spec): Node[] {
  const url = at(`/${spec.slug}/`), L = spec.locale ?? IN_LOCALE;
  return [
    node('WebApplication', { '@id': `${url}#app`, name: spec.h1, url, description, applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: L.currency.code }, dateModified: SITE.checked, inLanguage: L.tag, publisher: { '@type': 'Organization', '@id': ORG, name: SITE.name, url: SITE.url } }),
    node('WebPage', { '@id': url, url, name: spec.h1, inLanguage: L.tag, isPartOf: { '@id': WEBSITE }, lastReviewed: SITE.checked, reviewedBy: { '@id': PERSON } }),
    breadcrumbs([...above(spec, parent), { name: spec.h1, path: `/${spec.slug}/` }]),
    ...faq(spec.sections),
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

/** The home page: who runs the site, and the site with its search. The search's address is a real one: the list of all
 * calculators opens narrowed to what follows `?q=` (src/kit/shell.ts). */
export const homePage = (): Node[] => [
  node('Organization', { '@id': ORG, name: SITE.name, url: SITE.url, logo: { '@type': 'ImageObject', url: at('/apple-touch-icon.png'), width: 180, height: 180 }, email: SITE.email }),
  node('WebSite', { '@id': WEBSITE, name: SITE.name, url: at('/'), description: SITE.tagline, inLanguage: IN_LOCALE.tag, publisher: { '@id': ORG },
    potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: at('/all-calculators/?q={search_term_string}') }, 'query-input': 'required name=search_term_string' } }),
];

/** A page of words: About, Contact, Privacy and the rest. */
export const wordsPage = (type: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage', path: string, name: string, description: string): Node[] =>
  [node(type, { '@id': at(path), url: at(path), name, description, inLanguage: IN_LOCALE.tag, isPartOf: { '@id': WEBSITE }, publisher: { '@id': ORG } })];

/** The one Person on the site, described on About alone. No employer is ever named. */
export function maker(): Node {
  const M = SITE.maker;
  return node('Person', { '@id': PERSON, name: M.name, url: PERSON,
    description: `Makes ${SITE.name} and its calculation engine, and reviews its sums. ${M.credential}, with ${M.years} of practical experience evaluating retail and business loan proposals against public Indian lending norms.`,
    hasCredential: { '@type': 'EducationalOccupationalCredential', name: M.credential, recognizedBy: { '@type': 'Organization', name: M.body, url: M.bodyUrl } } });
}
/** As it is written into the page: a "<" inside a string could close the script early. */
export const written = (d: object) => JSON.stringify(d).replace(/</g, '\\u003c');
