/** What changes from one country's pages to another's in the shared frame: the currency, how a figure is grouped and
 * shortened, how an amount is said in words, how a typed amount is read, and the line over a table of money. The shared
 * renderer (`render.ts`) and the page's script (`client.ts`) take one of these and hold no country's habits themselves.
 *
 * Every page is India's unless its Spec names another (`Spec.locale`), so `IN_LOCALE` is the default everywhere and the
 * India pages say nothing about it. A second country adds a file of its own beside this one (its config, its formatters)
 * and sets it on its Specs; nothing here or in the renderer changes.
 *
 * A calculator's own words and figures are not routed through here: a page is written for one country, in that country's
 * terms, and calls that country's formatters directly (India's are in `format.ts`). */
import { parseAmount } from '../../engine/parse';
import { inWords, rs, short } from './format';

export interface LocaleConfig {
  /** The language tag of the page: `<html lang>` and the `inLanguage` a search engine reads. */
  tag: string;
  currency: {
    /** ISO 4217, for the `priceCurrency` a search engine reads. */
    code: string;
    /** As written before a figure, in a box and in a table heading's "(₹)". */
    symbol: string;
    /** As said aloud: "all amounts in rupees". */
    name: string;
  };
  /** A whole figure with the country's commas, as it stands in a box: 12,34,567. */
  group(n: number): string;
  /** An exact amount with its sign: ₹12,34,567. */
  money(n: number): string;
  /** An amount shortened for a headline, a chart's scale and a slider: ₹12.35 lakh. */
  compact(n: number): string;
  /** A ready value's label under a box: ₹50 lakh. */
  chip(n: number): string;
  /** An amount in words, under its box, so nobody counts zeros: "fifty lakh rupees". Empty where words add nothing. */
  spoken(n: number): string;
  /** A typed amount as a number: India reads "70 L" and "1.2 Cr". Undefined when it cannot be read. */
  parse(typed: string): number | undefined;
  /** The line over a table whose every column of figures is money, and the same for a screen reader. */
  tableCaption: string;
  tableSaid: string;
  /** Words of magnitude a figure never parts from at the end of a line: "12 lakh", "1.2 crore". */
  magnitudes: string[];
}

export const IN_LOCALE: LocaleConfig = {
  tag: 'en-IN',
  currency: { code: 'INR', symbol: '₹', name: 'rupees' },
  group: (n) => n.toLocaleString('en-IN'),
  money: rs,
  compact: short,
  chip: (v) => (v >= 1e7 ? `₹${+(v / 1e7).toFixed(2)} crore` : v >= 1e5 ? `₹${+(v / 1e5).toFixed(2)} lakh` : '₹' + v.toLocaleString('en-IN')),
  spoken: inWords,
  parse: parseAmount,
  tableCaption: 'All amounts in ₹',
  tableSaid: 'all amounts in rupees',
  magnitudes: ['lakh', 'crore', 'LPA'],
};

/** "(₹)" at the end of a table heading says the column is money. Each locale's own sign, made once. */
const signs = new WeakMap<LocaleConfig, RegExp>();
export function moneyHead(L: LocaleConfig): RegExp {
  let re = signs.get(L);
  if (!re) signs.set(L, (re = new RegExp(` \\(${L.currency.symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)$`)));
  return re;
}
