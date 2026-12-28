import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ORDER, SPECS, bySlug, inGroup, worked, lenderPage } from '../src/kit/registry';
import { LENDER_PAGES } from '../src/lenders/pages';
import { GROUPS } from '../src/kit/types';
import { SITE } from '../src/kit/site';
import { alternates } from '../src/kit/hreflang';
import { calculatorPage, faq, homePage, hubPage, plain, written } from '../src/kit/schema';
import { AD_SLOTS, readAds } from '../src/kit/build';
import { CITED, PRIMARY } from '../src/kit/sources';
import { wordsOf } from '../src/words';

const typed = (nodes: Record<string, any>[], type: string) => nodes.find((n) => n['@type'] === type)!;

describe('the name and the address', () => {
  it('no file of the site keeps the working name it was planned under', () => {
    // Read from git, so what is built or downloaded is left out. The old name is spelt in two parts here for the same reason.
    const old = new RegExp(['project', 'finsight'].join('[\\s_.-]*'), 'i');
    const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter((f) => f && !/\.(png|jpe?g|webp|avif|woff2?|ico|pdf|lock)$/i.test(f));
    const kept = files.filter((f) => { try { return old.test(f) || old.test(readFileSync(f, 'utf8')); } catch { return false; } });
    expect(kept).toEqual([]);
  });
  it('the site is ArthaMetic at arthametic.com', () => {
    expect([SITE.name, SITE.url]).toEqual(['ArthaMetic', 'https://arthametic.com']);
  });
});

describe('which country a page is for', () => {
  const us = { '/emi-calculator/': '/us/loan-payment-calculator/' };
  it('an India page with no counterpart names itself and is the default', () => {
    expect(alternates('/', us)).toEqual([{ hreflang: 'en-IN', href: `${SITE.url}/` }, { hreflang: 'x-default', href: `${SITE.url}/` }]);
  });
  it('a pair names both pages, from both sides alike', () => {
    const india = alternates('/emi-calculator/', us);
    expect(india).toEqual([
      { hreflang: 'en-IN', href: `${SITE.url}/emi-calculator/` },
      { hreflang: 'en-US', href: `${SITE.url}/us/loan-payment-calculator/` },
      { hreflang: 'x-default', href: `${SITE.url}/emi-calculator/` },
    ]);
    expect(alternates('/us/loan-payment-calculator/', us)).toEqual(india);
  });
  it('a page under /us/ with no counterpart is never called an India page', () => {
    expect(alternates('/us/401k-calculator/', us)).toEqual([{ hreflang: 'en-US', href: `${SITE.url}/us/401k-calculator/` }]);
  });
});

describe('what a search engine reads', () => {
  it('the home page names the organisation, its picture and a search that opens a real page', () => {
    const [org, web] = [typed(homePage(), 'Organization'), typed(homePage(), 'WebSite')];
    expect(org).toMatchObject({ name: 'ArthaMetic', url: 'https://arthametic.com' });
    expect(org.logo.url).toBe('https://arthametic.com/apple-touch-icon.png');
    expect(web.potentialAction).toMatchObject({ '@type': 'SearchAction', target: { urlTemplate: 'https://arthametic.com/all-calculators/?q={search_term_string}' } });
  });
  it('every calculator is a free finance application with its trail and the questions on its page', () => {
    for (const s of SPECS) {
      const nodes = calculatorPage(s, s.description(worked(s)), wordsOf(s).faqs, s.under ? bySlug(s.under) : undefined);
      // A lender's page is a calculator about that lender's loan, told as software and never as the lender's own.
      expect(typed(nodes, lenderPage(s) ? 'SoftwareApplication' : 'WebApplication')).toMatchObject({ applicationCategory: 'FinanceApplication', operatingSystem: 'Any', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } });
      const steps = typed(nodes, 'BreadcrumbList').itemListElement as { item: string }[];
      expect([steps[0]!.item, steps[1]!.item, steps.at(-1)!.item], s.slug).toEqual([`${SITE.url}/`, `${SITE.url}/${GROUPS[s.group].hub}/`, `${SITE.url}/${s.slug}/`]);
      const asked = wordsOf(s).faqs;
      expect(asked.length, `${s.slug} answers fewer than four questions`).toBeGreaterThanOrEqual(4);
      expect(typed(nodes, 'FAQPage').mainEntity.map((q: any) => [q.name, q.acceptedAnswer.text])).toEqual(asked.map((x) => [plain(x.q), plain(x.a)]));
    }
  });
  it('a page that asks nothing has no list of questions', () => {
    expect(faq([])).toEqual([]);
  });
  it('an answer is the words of the page without their tags', () => {
    expect(plain('Use the <a href="/fd-calculator/">FD calculator</a> &amp; compare.')).toBe('Use the FD calculator & compare.');
    for (const s of SPECS) for (const n of faq(wordsOf(s).faqs)) expect(JSON.stringify(n), s.slug).not.toMatch(/<\/?[a-z]|&[a-z#0-9]+;/i);
  });
  it('a hub lists its family in order', () => {
    for (const g of ORDER) {
      const list = typed(hubPage(g, inGroup(g)), 'ItemList');
      expect(list.itemListElement.map((i: any) => i.url)).toEqual(inGroup(g).map((s) => `${SITE.url}/${s.slug}/`));
      expect(list.numberOfItems).toBe(inGroup(g).length);
    }
  });
  it('a closing tag inside a string cannot end the script early', () => {
    const d = { a: '</script><b>' };
    expect(written(d)).not.toContain('<');
    expect(JSON.parse(written(d))).toEqual(d);
  });
});

describe('advertisements', () => {
  const none = { 'result-anchor': null, 'desktop-rail': null, 'mid-content': null }, all = { 'result-anchor': '1', 'desktop-rail': '2', 'mid-content': '3' };
  const pub = 'pub-0123456789012345';
  it('are off unless they are asked for', () => {
    for (const v of [undefined, '', 'false', '0', 'no']) expect(readAds({ PUBLIC_ADSENSE_ENABLED: v, PUBLIC_ADSENSE_PUB_ID: pub }, all, true).enabled).toBe(false);
    for (const v of ['true', 'TRUE', '1']) expect(readAds({ PUBLIC_ADSENSE_ENABLED: v, PUBLIC_ADSENSE_PUB_ID: pub }, all, true).enabled).toBe(true);
  });
  it('take the publisher with or without "ca-", and refuse a mistyped one', () => {
    expect(readAds({ PUBLIC_ADSENSE_PUB_ID: ` ca-${pub} ` }, none, true).publisher).toBe(pub);
    expect(() => readAds({ PUBLIC_ADSENSE_PUB_ID: 'pub-123' }, none, false)).toThrow(/16 digits/);
  });
  it('never put an empty box on the live site', () => {
    expect(() => readAds({ PUBLIC_ADSENSE_ENABLED: 'true' }, none, true)).toThrow(/PUBLIC_ADSENSE_PUB_ID.*result-anchor.*desktop-rail.*mid-content/);
    expect(readAds({ PUBLIC_ADSENSE_ENABLED: 'true' }, none, false).enabled).toBe(true);
  });
  it('have three places and no more', () => { expect([...AD_SLOTS]).toEqual(['result-anchor', 'desktop-rail', 'mid-content']); });
  it('public/ads.txt authorises nobody until the build writes the publisher in', () => {
    for (const line of readFileSync('public/ads.txt', 'utf8').trim().split('\n')) expect(line).toMatch(/^#/);
  });
});

describe('the documents on "How we check"', () => {
  const listed = PRIMARY.flatMap((g) => g.docs);
  it('are every document a calculator cites, once each', () => {
    expect(listed.map((d) => d.href).sort()).toEqual([...CITED].sort());
  });
  it('are official, and each carries the day it was read', () => {
    // What a lender charges is read on that lender's own site, and nowhere else.
    const lenders = new Set(LENDER_PAGES.flatMap((p) => [p.lender.sourceUrl, ...(p.lender.also ?? []).map((s) => s.href)]));
    for (const d of listed) {
      if (lenders.has(d.href)) { expect(new URL(d.href).hostname, d.doc).toMatch(/(\.bank\.in|^www\.bajajfinserv\.in|\.muthootfinance\.com|^www\.manappuram\.com|^www\.credila\.com|^bankofbaroda\.bank\.in)$/); expect(d.read).toMatch(/^2026-\d\d-\d\d$/); continue; }
      expect(new URL(d.href).hostname, d.doc).toMatch(/(\.gov\.in|\.org\.in|^sansad\.in|^pfrda\.org\.in|^gstcouncil\.gov\.in)$/);
      expect(d.read).toMatch(/^2026-\d\d-\d\d$/);
    }
  });
});
