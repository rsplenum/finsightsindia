// What a page settles about a desk when it is built (src/kit/balance.ts): the rows its boxes take, whether hints are printed, how four sums are set out.
import { describe, expect, it } from 'vitest';
import { hintsShow, readsDown, rowsOf } from '../src/kit/balance';
import type { Field } from '../src/kit/types';

const row = '<tr><td class="op"></td><th scope="row">A line</th><td class="num">1</td></tr>';
const paper = (...rows: number[]) => rows.map((n) => `<div class="sum"><h3>S</h3><table>${row.repeat(n)}</table></div>`).join('');
const box = (id: string, more: Partial<Field> = {}) => ({ id, label: id, kind: 'rupees', value: 1, min: 0, max: 9, step: 1, ...more }) as Field;

describe('the boxes on a desk', () => {
  it('counts two halves as one row, and a half with no partner as a row of its own', () => {
    expect(rowsOf([box('a'), box('b')], {})).toBe(2);
    expect(rowsOf([box('a'), box('b', { half: true }), box('c', { half: true })], {})).toBe(2);
    expect(rowsOf([box('b', { half: true }), box('c', { half: true }), box('d', { half: true })], {})).toBe(2);
  });
  it('does not count a box that is put away', () => {
    const f = [box('a'), box('b', { when: (v) => v.a === 2 }), box('c')];
    expect(rowsOf(f, { a: 1 })).toBe(2);
    expect(rowsOf(f, { a: 2 })).toBe(3);
  });
  it('prints the hints only where one or two rows leave room for them', () => {
    expect(hintsShow([box('a'), box('b')], {})).toBe(true);
    expect(hintsShow([box('a'), box('b'), box('c')], {})).toBe(false);
  });
  it('reads four unequal sums down, and four alike across', () => {
    expect(readsDown(paper(2, 9, 2, 9))).toBe(true);
    expect(readsDown(paper(4, 4, 4, 4))).toBe(false);
    expect(readsDown(paper(2, 9))).toBe(false);
  });
});
