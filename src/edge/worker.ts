/** The one piece of code between a reader and the built pages. It hands over the page as it stands in dist/, and where the address carries figures or a search
 * ("?salary=100000") it adds a header that keeps that address out of search results. The page's canonical link asks the same, but Google takes that as a hint
 * and listed two such addresses all the same (Search Console, 31-12-2026). The clean address never gets the header.
 *
 * `public/_headers` cannot do this: its rules read an address's path, never what follows "?". `wrangler.jsonc` sends page addresses alone through here; every
 * other file is served without it. robots.txt must go on allowing these addresses: a crawler that may not open one never reads the header. */
interface Env { ASSETS: { fetch(request: Request): Promise<Response> } }
const NOT_THIS_ONE = 'noindex, follow';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const page = await env.ASSETS.fetch(request);
    // A preview, and a prototype, already say "noindex, nofollow" (public/_headers): the stricter word stands.
    if (!new URL(request.url).search || page.headers.has('X-Robots-Tag')) return page;
    // "Not changed since you last read it" has no type of its own, and a crawler that read the page before the header was there must still be told.
    if (page.status !== 304 && !page.headers.get('Content-Type')?.startsWith('text/html')) return page;
    const told = new Response(page.body, page);
    told.headers.set('X-Robots-Tag', NOT_THIS_ONE);
    return told;
  },
};
