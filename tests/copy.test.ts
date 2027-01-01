// The site's voice, held in one place: phrases the owner struck out on 27-12-2026 stay out of every page's words, every label a sum
// prints and every card; and the next-step cards find the figures they look for by name.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SPECS, defaults } from '../src/kit/registry';
import { GUIDES } from '../src/guides';
import { wordsOf } from '../src/words';
import { ROUTES, stepsFor } from '../src/data/next-steps';

const GONE = /what it rests on|owns the question|in the boxes|\bcan carry\b|\bcarries a\b|another tenth|joins the certificate|line by line|every year in figures|how this is worked|the least of the three|room for the new emi|put aside now|you put in|in the head\b|first principles/i;
const said = SPECS.map((s) => { const v = defaults(s), r = s.compute(v); return { s, v, r, text: JSON.stringify([s.title(r), s.description(r), s.lede, s.fields.map((f) => [f.label, f.hint, f.options?.map((o) => o.label)]), r, s.quick?.(v), s.conventions, wordsOf(s), stepsFor(s.slug, v, r).map((x) => x.ask), s.gap?.(v)]) }; });

describe('the voice', () => {
  for (const { s, text } of said) it(s.slug, () => { const m = text.match(GONE); expect(m ? text.slice(Math.max(0, m.index! - 40), m.index! + 60) : '').toBe(''); });
  // An example is a kind of borrower or a plain amount, never a made-up person or firm (.claude/skills/plain-finance-copy/SKILL.md).
  it('has no invented person or firm', () => {
    const NAMED = /\b(?:Mr|Mrs|Ms|Shri|Smt)\.? [A-Z]|\b(?:Rohan|Divya|Karthik|Kiran|Asha|Priya|Ramesh|Suresh|Rajesh|Amit|Anita|Sunita|Neha|Meera|Ravi|Vikram|Arjun|Pooja|Iyer|Patil|Sharma|Gupta|Patel|Kumar|Singh|Reddy|Nair)\b|\b[A-Z][a-z]+ (?:Traders|Enterprises|Industries|Foods|Fabrics|Distributors|Packaging|Namkeen|Pvt|Private Limited)\b/;
    const guides = GUIDES.map((g) => ({ name: g.slug, text: JSON.stringify(g) }));
    expect([...said.map(({ s, text }) => ({ name: s.slug, text })), ...guides].filter((x) => NAMED.test(x.text)).map((x) => `${x.name}: ${x.text.match(NAMED)![0]}`)).toEqual([]);
  });
  // A rate is "p.a." or "per year" and a label "per month" or "Monthly …" (the owner, 29-12-2026). "Once a year", "in a month" and the like are plain speech.
  it('says a rate and a period one way: never "8.5% a year", "₹6,486 a month" or "Fee a year"', () => {
    const PLAIN = /\b(?:once|twice|more than|less than|differ by|within|over|in|for|of|service,) a (?:month|year|quarter|day)\b|\b(?:In the dated tab, a year|each year, a month taken|a (?:year-by-year|month-by-month|day later|year later))\b/gi, OFF = /\ba (?:month|year|quarter|day)\b|\/(?:mo|yr)\b|\bper [a-z ]+ a (?:month|year)\b|\bper annum\b/i;
    const guides = GUIDES.map((g) => ({ name: g.slug, text: JSON.stringify(g) }));
    expect([...said.map(({ s, text }) => ({ name: s.slug, text })), ...guides].map(({ name, text }) => { const t = text.replace(PLAIN, ''), m = t.match(OFF); return m ? `${name}: ${t.slice(Math.max(0, m.index! - 40), m.index! + 20)}` : ''; }).filter(Boolean)).toEqual([]);
  });
  // The owner, 30-12-2026, of "Why profit is not cash, how banks size a limit, and what frees money." A test sees only the shape and the worst turns; the rest is read by eye (the skill, 5a).
  it('says what a page holds under its title and in its headings, and never teases', () => {
    const lines = [...SPECS.map((s) => [s.slug, s.lede]), ...GUIDES.flatMap((g) => [[g.slug, g.lede], [g.slug, g.description], ...g.sections.map((x) => [g.slug, x.h2])])] as [string, string][];
    const TEASE = /^why\b.*,|, (?:and )?(?:why|what|how|when) (?!(?:is|are|do|does)\b).*, and (?:why|what|how|when)\b|, and what\b|\bwinner\b|people miss/i;
    expect(lines.filter(([, t]) => TEASE.test(t)).map((x) => x.join(': '))).toEqual([]);
    const ACTS = /\bfree(?:s|d|ing)? (?:the |up )?(?:cash|money)\b|\bcash freed\b|\bbanks? (?:may )?sizes?\b|\b(?:offer [a-d]|prepaying|investing|renting|buying|lower rate|loan) (?:only )?wins\b|\bstarts to win\b|\bbumpy\b|\bdoes two jobs\b|\bon your side\b|\basks (?:one|a different) question\b/i;
    const all = [...said.map(({ s, text }) => ({ name: s.slug, text })), ...GUIDES.map((g) => ({ name: g.slug, text: JSON.stringify(g) })), ...readdirSync('src/words').map((f) => ({ name: f, text: readFileSync(`src/words/${f}`, 'utf8') }))];
    expect(all.flatMap(({ name, text }) => { const m = text.match(ACTS); return m ? [`${name}: ${m[0]}`] : []; })).toEqual([]);
  });
  it('names the maker on the About page and as the reviewer of a guide, never on a calculator', () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p]; });
    expect(walk('src').filter((p) => /\.(ts|astro)$/.test(p) && readFileSync(p, 'utf8').includes('Rahul Sharma'))).toEqual(['src/kit/site.ts']);
    expect(walk('src').filter((p) => /\.(ts|astro)$/.test(p) && /SITE\.maker|maker\(\)/.test(readFileSync(p, 'utf8'))).sort()).toEqual(['src/kit/schema.ts', 'src/pages/about.astro', 'src/pages/guides/[guide].astro']);
  });
  it('the sentence under an answer is short enough to be read whole on a phone, at every figure its page allows', () => {
    const long: string[] = [];
    for (const { s, v } of said) for (const f of s.fields) for (const x of new Set([f.min, f.max, ...(f.chips ?? []), ...(f.options ?? []).map((o) => o.value)])) {
      if (f.kind === 'choice' && !f.options!.some((o) => o.value === x)) continue;
      const says = s.compute({ ...v, [f.id]: x }).insight ?? '';
      if (says.length > 98) long.push(`${s.slug} ${f.id}=${x}: ${says.length} "${says}"`);
    }
    expect(long).toEqual([]);
  });
  it('a next-step card reads a figure by a name its page prints', () => {
    const src = readFileSync('src/data/next-steps.ts', 'utf8');
    for (const [slug] of Object.entries(ROUTES)) {
      const line = src.split('\n').find((l) => l.trimStart().startsWith(`'${slug}':`)) ?? '';
      const page = said.find((x) => x.s.slug === slug)!;
      for (const m of line.matchAll(/of\(r, '([^']+)'\)/g)) expect(page.r.figures.some((f) => f.label.startsWith(m[1]!)), `${slug} looks for "${m[1]}" among ${page.r.figures.map((f) => f.label).join(', ')}`).toBe(true);
    }
  });
});
