/**
 * The shared frame holds no country's habits: given another country's `LocaleConfig` it writes that country's money and
 * nothing of India's, and given none it writes India's exactly as before. No page of another country exists yet; the
 * locale here is a stand-in made for this test, so the seam is proved before anything is built on it.
 */
import { describe, expect, it } from 'vitest';
import type { Field, QuickTable, Result } from '../src/kit/types';
import { IN_LOCALE, type LocaleConfig } from '../src/kit/locale';
import { chartHtml, fieldHtml, quickHtml, readoutHtml, rupeesSaid, sayValue, yearsHtml } from '../src/kit/render';
import { inWords, rs, short } from '../src/kit/format';

const group = (n: number) => n.toLocaleString('en-US');
const TEST: LocaleConfig = {
  tag: 'en-US', currency: { code: 'USD', symbol: '$', name: 'dollars' },
  group, money: (n) => (n < 0 ? '−$' : '$') + group(Math.abs(Math.round(n))),
  compact: (n) => (n >= 1e6 ? `$${+(n / 1e6).toFixed(2)} million` : '$' + group(Math.round(n))),
  chip: (n) => (n >= 1e6 ? `$${+(n / 1e6).toFixed(2)} million` : '$' + group(n)),
  spoken: (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)} million dollars` : ''),
  parse: (t) => { const n = Number(t.replace(/[$,\s]/g, '')); return Number.isFinite(n) ? n : undefined; },
  tableCaption: 'All amounts in $', tableSaid: 'all amounts in dollars', magnitudes: ['million', 'billion'],
};
const INDIA = /₹|lakh|crore|rupee|en-IN/;

const field: Field = { id: 'price', label: 'Home price', kind: 'rupees', value: 1500000, min: 0, max: 1e9, step: 10000, chips: [500000, 1500000, 2500000] };
const years: NonNullable<Result['years']> = { head: ['Year', 'Paid in ($)', 'Value ($)'], partLabels: ['Value'],
  rows: [1, 2, 3].map((y) => ({ label: String(y), cells: [group(y * 1000), group(y * 1500000)], parts: [y * 1500000] })) };
const result: Result = { caseLine: '', headline: { label: 'Value', value: '$4,500,000' }, figures: [], working: [], years };
const quick: QuickTable = { caption: 'By price', head: ['Home price', 'Payment ($)', 'Interest ($)'], rows: [{ cells: ['$1.5 million', '9,000', '2,100,000'], set: { price: 1500000 } }] };
const mixed: QuickTable = { caption: 'By rate', head: ['Rate', 'Payment ($)', 'Time (months)'], rows: [{ cells: ['6%', '9,000', '360'], set: { price: 1 } }] };

describe('the shared frame under another country\'s locale', () => {
  const parts = { field: fieldHtml(field, field.value, TEST), chart: chartHtml(result, TEST), years: yearsHtml(result, TEST), quick: quickHtml(quick, { price: 1500000 }, TEST),
    mixed: quickHtml(mixed, {}, TEST), readout: readoutHtml(years, 0, TEST), said: sayValue(field, 2500000, TEST) };
  it('writes nothing of India\'s', () => {
    // A box of money is of kind 'rupees' in the code, whatever the currency: a name no reader sees, set aside here.
    for (const [name, html] of Object.entries(parts)) { const seen = html.replace(/ data-kind="rupees"/g, ''); expect(INDIA.test(seen), `${name}: ${INDIA.exec(seen)?.[0]}`).toBe(false); }
  });
  it('writes the box in that country\'s money: its sign, its commas, its words, its short forms', () => {
    expect(parts.field).toContain('<span class="unit">$</span>');
    expect(parts.field).toContain('value="1,500,000"');
    expect(parts.field).toContain('1.5 million dollars');
    expect(parts.field).toContain('>$2.5 million</button>');
    expect(parts.said).toBe('$2.5 million');
  });
  it('says a table\'s money once, in that country\'s words, by the same rule as India\'s tables', () => {
    expect(rupeesSaid(years.head, years.rows.map((r) => [r.label, ...r.cells]), TEST)).toBe('over');
    expect(parts.years).toContain('<span>All amounts in $</span>');
    expect(parts.years).toContain('aria-label="Year by year, all amounts in dollars"');
    expect(parts.years).not.toContain('($)');
    expect(rupeesSaid(mixed.head, mixed.rows.map((r) => r.cells), TEST)).toBe('heads');
    expect(parts.mixed).toContain('Payment&nbsp;($)');
    expect(parts.mixed).not.toContain('All amounts');
  });
  it('keeps a figure with its word of size, and reads a year out with the sign', () => {
    expect(parts.quick).toContain('$1.5&nbsp;million');
    expect(parts.readout).toContain('<dd>$1,500,000</dd>');
    expect(parts.chart).toContain('<span>$0</span>');
  });
});

describe('India is the default, and is what it was', () => {
  it('is used when no locale is named', () => {
    const f: Field = { ...field, chips: [500000, 1500000, 10000000] };
    expect(fieldHtml(f, f.value)).toBe(fieldHtml(f, f.value, IN_LOCALE));
    expect(fieldHtml(f, f.value)).toContain('<span class="unit">₹</span>');
    expect(fieldHtml(f, f.value)).toContain('value="15,00,000"');
    expect(fieldHtml(f, f.value)).toContain('>₹1 crore</button>');
  });
  it('is the same formatters every India page calls', () => {
    for (const n of [0, 999, 43392, 99995, 1234567, 12800000, 1e11]) {
      expect(IN_LOCALE.money(n)).toBe(rs(n));
      expect(IN_LOCALE.compact(n)).toBe(short(n));
      expect(IN_LOCALE.spoken(n)).toBe(inWords(n));
    }
    expect(IN_LOCALE.parse('1.2 Cr')).toBe(12000000);
    expect(IN_LOCALE.parse('70 L')).toBe(7000000);
  });
});
