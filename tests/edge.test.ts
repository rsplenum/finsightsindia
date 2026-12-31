// What a search engine is told about an address with figures in it, and how a link carries figures without showing them. `npm run edge` holds the same on the
// built site in Cloudflare's own runtime (scripts/edge.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import worker from '../src/edge/worker';
import { chained, lead } from '../src/kit/chain';
import { hrefOf } from '../src/data/next-steps';
import { open } from '../src/guides/kit';
import { GET } from '../src/pages/robots.txt';

const SITE = 'https://arthametic.com', LOAN = '/home-loan-eligibility-calculator/';
const HTML = { 'Content-Type': 'text/html; charset=utf-8' };
const asks = (path: string, init: ResponseInit = { headers: HTML }, body: string | null = '<h1>Page</h1>') => worker.fetch(new Request(SITE + path), { ASSETS: { fetch: async () => new Response(body, init) } });
const told = async (...a: Parameters<typeof asks>) => (await asks(...a)).headers.get('X-Robots-Tag');

describe('the header that keeps an address out of search', () => {
  it('is on a page whose address has a query, and the page is otherwise as it was', async () => {
    for (const q of ['?salary=100000&value=8000000', '?salary=150000&value=8000000&down=2400000', '?q=emi', '?utm_source=x']) expect(await told(LOAN + q), q).toBe('noindex, follow');
    const r = await asks(`${LOAN}?salary=100000`);
    expect([r.status, await r.text(), r.headers.get('Content-Type')]).toEqual([200, '<h1>Page</h1>', HTML['Content-Type']]);
  });
  it('is never on a clean address, nor where nothing follows the "?"', async () => {
    for (const path of ['/', LOAN, '/all-calculators/', `${LOAN}?`]) expect(await told(path), path).toBeNull();
  });
  it('is on "not changed", and not on a redirect or a file', async () => {
    expect(await told(`${LOAN}?salary=1`, { status: 304 }, null)).toBe('noindex, follow');
    expect(await told(`${LOAN}?salary=1`, { status: 301, headers: { Location: '/' } }, null)).toBeNull();
    expect(await told('/share.png?v=1', { headers: { 'Content-Type': 'image/png' } })).toBeNull();
  });
  it('never loosens what a preview says', async () => {
    expect(await told(`${LOAN}?salary=1`, { headers: { ...HTML, 'X-Robots-Tag': 'noindex, nofollow' } })).toBe('noindex, nofollow');
  });
  it('can be read: page addresses go through the code, and robots.txt shuts none of them off', async () => {
    const set = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
    expect(set).toMatchObject({ main: './src/edge/worker.ts', assets: { binding: 'ASSETS', run_worker_first: ['/', '/*/'] } });
    expect(await (GET as unknown as () => Response)().text()).not.toMatch(/Disallow:\s*\//);
  });
});

describe('a link that carries figures', () => {
  const step = { to: 'home-loan-eligibility-calculator', ask: '', set: { salary: 100000, value: 8000000 } };
  it('shows the clean address and keeps the figures beside it', () => {
    expect(chained(lead(hrefOf(step)))).toEqual({ href: LOAN, 'data-chain-params': 'salary=100000&value=8000000' });
    expect(chained(lead(LOAN))).toEqual({ href: LOAN, 'data-chain-params': undefined });
    expect(open('emi-calculator', { amount: 6000000 }, 'EMI')).toMatch(/^<a href="\/emi-calculator\/" data-chain-params="amount=6000000&amp;/);
  });
});

it('the old balance transfer address leads on for good', () => {
  const lines = readFileSync('public/_redirects', 'utf8').split('\n');
  for (const old of ['/loan-balance-transfer-calculator/', '/loan-balance-transfer-calculator']) expect(lines).toContain(`${old} /home-loan-balance-transfer-calculator/ 301`);
});
