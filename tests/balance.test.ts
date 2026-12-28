// What a page settles about a desk when it is built (src/kit/balance.ts): the rows its boxes take, whether hints are printed, how four sums are set out.
import { describe, expect, it } from 'vitest';
import { hintsShow, readsDown, rowsOf } from '../src/kit/balance';
import { SPECS, defaults } from '../src/kit/registry';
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

describe('halves', () => {
  it('no rupee box is ever half a row, and no half stands alone, whatever the choices say', () => {
    const bad: string[] = [];
    for (const s of SPECS) {
      for (const f of s.fields) if (f.half && f.kind === 'rupees') bad.push(`${s.slug}: ${f.id} is a rupee box in half a row`);
      const cases = [defaults(s), ...s.fields.filter((f) => f.kind === 'choice').flatMap((f) => f.options!.map((o) => ({ ...defaults(s), [f.id]: o.value })))];
      for (const v of cases) for (const part of [false, true]) {
        let open: string | undefined;
        for (const f of s.fields.filter((x) => !!x.more === part && (!x.when || x.when(v)))) {
          if (f.half) open = open ? undefined : f.id;
          else { if (open) bad.push(`${s.slug}: ${open} stands alone in ${JSON.stringify(v)}`); open = undefined; }
        }
        if (open) bad.push(`${s.slug}: ${open} stands alone at the foot in ${JSON.stringify(v)}`);
      }
    }
    expect([...new Set(bad)].slice(0, 12)).toEqual([]);
  });
});
