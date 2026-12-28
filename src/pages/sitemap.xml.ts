// The site map lists every page meant for search, and nothing else. No dates: a date that is not each page's true last change
// teaches a search engine to ignore the dates.
import { SITE } from '../kit/site';
import { ORDER, SPECS, inGroup } from '../kit/registry';
import { GROUPS } from '../kit/types';
import { GUIDES } from '../guides';
export const GET = () => {
  const paths = ['/', ...ORDER.filter((g) => inGroup(g).length).map((g) => `/${GROUPS[g].hub}/`), ...SPECS.map((s) => `/${s.slug}/`), '/all-calculators/', '/guides/', ...GUIDES.map((g) => `/guides/${g.slug}/`), '/how-we-check/', '/about/', '/contact/', '/privacy/', '/terms/'];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` + paths.map((p) => `<url><loc>${SITE.url}${p}</loc></url>`).join('\n') + `\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml' } });
};
