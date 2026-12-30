/**
 * The words read at each source are kept in a file beside the data (`<name>.words.json`), so that a page does not send
 * them to every reader. These checks hold each pair together: every quotation names a place that the data file has, is
 * long enough to be a quotation, and no quotation has crept back into a file a page carries.
 */
import { describe, expect, it } from 'vitest';
import LOANS from '../engine/data/loans.json';
import LOANS_WORDS from '../engine/data/loans.words.json';
import HOME from '../engine/data/home-loan.json';
import HOME_WORDS from '../engine/data/home-loan.words.json';
import SAVINGS from '../engine/data/savings-tax.json';
import SAVINGS_WORDS from '../engine/data/savings-tax.words.json';
import GOLD from '../engine/data/gold-loan.json';
import GOLD_WORDS from '../engine/data/gold-loan.words.json';
import LENDING from '../engine/data/lending.json';
import LENDING_WORDS from '../engine/data/lending.words.json';
import CAPITAL from '../engine/data/working-capital.json';
import CAPITAL_WORDS from '../engine/data/working-capital.words.json';

const at = (data: unknown, path: string) => path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), data);

describe('the words read at each source', () => {
  for (const [name, data, words] of [['loans', LOANS, LOANS_WORDS], ['home-loan', HOME, HOME_WORDS], ['savings-tax', SAVINGS, SAVINGS_WORDS], ['gold-loan', GOLD, GOLD_WORDS], ['lending', LENDING, LENDING_WORDS], ['working-capital', CAPITAL, CAPITAL_WORDS]] as const) {
    it(`${name}: each quotation names a place in the data, and the data carries no quotation of its own`, () => {
      expect(words.words.length).toBeGreaterThan(2);
      const lost = words.words.filter((w) => typeof at(data, w.at) !== 'object' || at(data, w.at) === null).map((w) => w.at);
      expect(lost).toEqual([]);
      for (const w of words.words) expect(w.words.length, w.at).toBeGreaterThan(40);
      expect(JSON.stringify(data).includes('"quote"')).toBe(false);
    });
  }
});
