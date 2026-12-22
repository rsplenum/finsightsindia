import { SITE } from '../kit/site';
export const GET = () => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
