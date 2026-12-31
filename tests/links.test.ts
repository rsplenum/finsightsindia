// How a link carries figures without showing them, and what a search engine may open. `npm run links` holds the same on the built site in Cloudflare's own
// runtime (scripts/links.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chained, lead } from '../src/kit/chain';
import { hrefOf } from '../src/data/next-steps';
import { open } from '../src/guides/kit';
import { GET } from '../src/pages/robots.txt';

const LOAN = '/home-loan-eligibility-calculator/';

it('the site is plain files, and robots.txt shuts no address off', async () => {
  // Cloudflare's own rule keeps an address with a query out of search. Code before the pages would count every page view towards a daily limit, and a crawler
  // that may not open an address never reads the rule's header.
  const set = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  expect(set.main).toBeUndefined();
  expect(Object.keys(set.assets).sort()).toEqual(['directory', 'not_found_handling']);
  expect(await (GET as unknown as () => Response)().text()).not.toMatch(/Disallow:\s*\//);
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
