// The arrangement of a calculator's page on a desk (src/kit/balance.ts): nothing is lost, and a lopsided page is evened.
import { describe, expect, it } from 'vitest';
import { plan, readsDown, type Blocks } from '../src/kit/balance';

const row = '<tr><td class="op"></td><th scope="row">A line</th><td class="num">1</td></tr>';
const paper = (...rows: number[]) => rows.map((n) => `<div class="sum"><h3>S</h3><table>${row.repeat(n)}</table></div>`).join('');
const part = (n: number) => ({ h: 'A part', body: ['x'.repeat(n)] });
const box = '<div class="field"><label for="f">A box</label><div class="box"></div><input type="range"><div class="chips" style="--cols:4"></div></div>';
const page = (b: Partial<Blocks>): Blocks => ({ answer: '<div class="split"></div>', boxes: [box, box, box], more: false, drawn: true, capsule: 'x'.repeat(280), working: paper(3), years: '<table><tr></tr>' + '<tr></tr>'.repeat(8) + '</table>', quick: '<h2>Q</h2><table><tr></tr>' + '<tr></tr>'.repeat(6) + '</table>', sections: [part(300), part(300)], rules: ['x', 'y'], sources: [], ...b });

describe('where the blocks of a page stand', () => {
  it('keeps every part of the words, beside the sums or in the two columns after them', () => {
    for (const n of [0, 1, 2, 5, 8]) {
      const p = plan(page({ sections: Array.from({ length: n }, (_, i) => part(200 + 150 * i)) }));
      expect(p.beside).toBeLessThanOrEqual(n);
      if (p.beside < n) { expect(p.split).toBeGreaterThan(0); expect(p.split).toBeLessThanOrEqual(n - p.beside); }
    }
  });
  it('moves words out from beside the sums when there are far more words than sums', () => {
    const p = plan(page({ sections: Array.from({ length: 8 }, () => part(900)) }));
    expect(p.beside).toBeLessThan(5);
  });
  it('fills the room beside tall boxes, on a page with no chart, with the working', () => {
    expect(plan(page({ drawn: false, years: '', boxes: Array(5).fill(box), working: paper(4, 4) })).working).toBe('top-right');
  });
  it('reads four unequal sums down, and four alike across', () => {
    expect(readsDown(paper(2, 9, 2, 9))).toBe(true);
    expect(readsDown(paper(4, 4, 4, 4))).toBe(false);
    expect(readsDown(paper(2, 9))).toBe(false);
  });
});
