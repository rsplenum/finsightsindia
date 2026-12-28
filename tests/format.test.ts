// How figures are written on every page. Each case is a figure a page could print wrongly: a comma left out of a
// large crore figure, a whole percent cut short, "-0%".
import { describe, expect, it } from 'vitest';
import { an, pct, rs, short, span } from '../src/kit/format';

describe('figures as the pages write them', () => {
  it('says a figure with its article', () => { expect(['80%', '8.5%', '8%', '11%', '11.5%', '18%', '72%', '10%', '110%', '1.8%'].map(an)).toEqual(['an 80%', 'an 8.5%', 'an 8%', 'an 11%', 'an 11.5%', 'an 18%', 'a 72%', 'a 10%', 'a 110%', 'a 1.8%']); });
  it('short: rupees, lakh, crore, with Indian commas at every size', () => {
    expect(short(43392)).toBe('₹43,392');
    expect(short(5000000)).toBe('₹50 lakh');
    expect(short(1235000)).toBe('₹12.35 lakh');
    expect(short(12800000)).toBe('₹1.28 crore');
    expect(short(100000000000)).toBe('₹10,000 crore');
    expect(short(1234567 * 1e7)).toBe('₹12,34,567 crore');
    expect(short(-250000)).toBe('−₹2.5 lakh');
  });
  it('pct: zeros after the point dropped, a whole figure kept whole, a fall with a true minus, never "-0%"', () => {
    expect(pct(7.1)).toBe('7.1%');
    expect(pct(10)).toBe('10%');
    expect(pct(10, 0)).toBe('10%');
    expect(pct(100, 0)).toBe('100%');
    expect(pct(-2.5)).toBe('−2.5%');
    expect(pct(-0.001)).toBe('0%');
    expect(pct(0)).toBe('0%');
  });
  it('rs and span', () => {
    expect(rs(-1234.4)).toBe('−₹1,234');
    expect(span(356)).toBe('29 years 8 months');
    expect(span(0)).toBe('0 months');
  });
});
