// Every sentence the site can say, with its real figures in it: whole, and in agreement with its own figures. A phrase list cannot see "You entered ₹0" or "falls ₹8.85 lakh short" of nothing named.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain script, no types
import { deckOf, faults, faultsIn } from '../scripts/copy-deck.mjs';
import { SPECS } from '../src/kit/registry';
import { cases, fixed, swept, title } from './copy-cases';

const rows = (all: object) => (faultsIn(all) as { part: string; case: string; fault: string; line: string }[]).map((x) => `${x.part} · ${x.case}: ${x.fault}: ${x.line}`);

describe('every finished sentence', () => {
  it('is sound as each page opens', () => expect(rows(cases(SPECS))).toEqual([]));
  it('is sound with each box at its least, its most and each ready value', () => expect(rows(swept(SPECS))).toEqual([]));
  it('is sound in the summaries, assumptions, questions and guides', () => expect(rows(fixed())).toEqual([]));
  it('is the one in docs/copy-deck.txt, so a change shows whole in the pull request: write it with "npm run copy"', () => expect(readFileSync('docs/copy-deck.txt', 'utf8')).toBe(deckOf(cases(), swept(), title)));
  it('would be caught: a shortfall with no amounts beside it, an amount of nil, one with a plural', () => {
    for (const [bad, good] of [
      ["The year's cash falls ₹8.85 lakh short of the loan payments.", "The year's cash of ₹5 lakh is ₹8.85 lakh short of the ₹13.85 lakh of loan payments."],
      ['The old regime is cheaper only if deductions reach ₹5,43,776. You entered ₹0.', 'The old regime is cheaper only if deductions reach ₹5,43,776. You have entered none.'],
      ['The loan closes 1 years sooner.', 'The loan closes 1 year sooner.'],
    ]) { expect(faults(bad)).not.toEqual([]); expect(faults(good)).toEqual([]); }
  });
});
