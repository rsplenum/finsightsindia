// What `npm run indexnow` sends (scripts/indexnow-ping.mjs): the key file is sound, and a fault stops it before anything goes.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain script, without types
import { MOST, payload } from '../scripts/indexnow-ping.mjs';
import { GUIDES } from '../src/guides';
import { SPECS } from '../src/kit/registry';
import { GET } from '../src/pages/sitemap.xml';

const KEY = '0123456789abcdef0123456789abcdef', file = { name: `${KEY}.txt`, text: KEY };
const map = (...u: string[]) => u.map((x) => `<url><loc>${x}</loc></url>`).join('');

describe('IndexNow', () => {
  it('the key file in public/ holds its own key and nothing else', () => {
    const files = readdirSync('public').filter((n) => /^[0-9a-f]{32}\.txt$/.test(n)).map((name) => ({ name, text: readFileSync(`public/${name}`, 'utf8') }));
    const urlList = ['https://arthametic.com/', 'https://arthametic.com/sip-calculator/'];
    expect(payload(map(...urlList), files)).toEqual({ host: 'arthametic.com', key: files[0].text, keyLocation: `https://arthametic.com/${files[0].name}`, urlList });
  });
  it('sends every calculator and all ten guides, each once at its clean address', async () => {
    const { urlList } = payload(await GET().text(), [file]) as { urlList: string[] }, at = (path: string) => `https://arthametic.com/${path}/`;
    expect(GUIDES).toHaveLength(10);
    for (const path of [...GUIDES.map((g) => `guides/${g.slug}`), ...SPECS.map((s) => s.slug), 'loan-offer-comparison-calculator']) expect(urlList).toContain(at(path));
    expect(urlList.filter((u, i) => !/^https:\/\/arthametic\.com\/(?:[a-z0-9-]+\/)*$/.test(u) || urlList.indexOf(u) !== i)).toEqual([]);
  });
  it('refuses a missing, second or wrong key, an empty or overlong map and another host', () => {
    const u = map('https://a.com/');
    expect(() => payload(u, [])).toThrow(/one IndexNow key file/);
    expect(() => payload(u, [file, { name: `${'f'.repeat(32)}.txt`, text: 'f'.repeat(32) }])).toThrow(/one IndexNow key file/);
    expect(() => payload(u, [{ ...file, text: `${KEY}\n` }])).toThrow(/its own name's key/);
    expect(() => payload('<urlset/>', [file])).toThrow(/no address/);
    expect(() => payload(map(...Array.from({ length: MOST + 1 }, (_, i) => `https://a.com/${i}/`)), [file])).toThrow(/one call carries/);
    expect(() => payload(map('https://a.com/', 'https://b.com/'), [file])).toThrow(/another host/);
  });
});
