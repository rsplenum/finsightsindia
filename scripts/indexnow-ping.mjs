/**
 * Tells the search engines that read IndexNow (Bing and its partners; Google does not) which pages the site holds:
 * `npm run indexnow` reads the built sitemap (dist/sitemap.xml) and sends its addresses to api.indexnow.org.
 * `npm run indexnow -- --dry-run` sends nothing: it checks the key file and the addresses and prints what would go.
 *
 * The key is public by design: IndexNow proves who owns the site by reading it back at <site>/<key>.txt, so the file in public/
 * holds the key alone. Run it on main after a deploy, never before: the engines fetch the key file and the pages at once.
 */
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const ENDPOINT = 'https://api.indexnow.org/indexnow';
/** The most addresses one call may carry (indexnow.org/documentation). */
export const MOST = 10000;
const KEY_FILE = /^[0-9a-f]{32}\.txt$/;

/** What is sent, from the sitemap's text and the key file's name and text; every fault stops it (pure, for the tests). */
export function payload(xml, files) {
  const keys = files.filter((f) => KEY_FILE.test(f.name));
  if (keys.length !== 1) throw new Error(`public/ must hold one IndexNow key file, 32 hex characters and .txt; it holds ${keys.length}`);
  const key = keys[0].name.slice(0, -4);
  if (keys[0].text !== key) throw new Error(`${keys[0].name} must hold its own name's key and nothing else`);
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (!urlList.length) throw new Error('the sitemap lists no address');
  if (urlList.length > MOST) throw new Error(`the sitemap lists ${urlList.length} addresses; one call carries ${MOST}`);
  const { origin, host } = new URL(urlList[0]);
  const other = urlList.filter((u) => new URL(u).origin !== origin);
  if (other.length) throw new Error(`addresses on another host: ${other.slice(0, 3).join(', ')}`);
  return { host, key, keyLocation: `${origin}/${key}.txt`, urlList };
}

async function main() {
  const dry = process.argv.includes('--dry-run'), at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
  const xml = await readFile(at('dist/sitemap.xml'), 'utf8').catch(() => { throw new Error('no dist/sitemap.xml; run `npm run build` first'); });
  const names = (await readdir(at('dist'))).filter((n) => KEY_FILE.test(n));
  const body = payload(xml, await Promise.all(names.map(async (name) => ({ name, text: await readFile(at(`dist/${name}`), 'utf8') }))));
  console.log(`indexnow: ${body.urlList.length} addresses on ${body.host}, key file ${body.keyLocation}`);
  if (dry) { console.log(`${body.urlList.join('\n')}\nindexnow: dry run, nothing sent`); return; }
  const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${ENDPOINT} answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  console.log(`indexnow: sent, answered ${r.status}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`indexnow: ${e.message}`); process.exit(1); });
