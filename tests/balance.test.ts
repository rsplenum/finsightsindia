// The two choices a page makes for a desk (src/kit/balance.ts): where the working stands, and where the words part.
import { describe, expect, it } from 'vitest';
import { plan, readsDown, type Blocks } from '../src/kit/balance';

const row = '<tr><td class="op"></td><th scope="row">A line</th><td class="num">1</td></tr>';
const paper = (...rows: number[]) => rows.map((n) => `<div class="sum"><h3>S</h3><table>${row.repeat(n)}</table></div>`).join('');
const part = (n: number) => ({ h: 'A part', body: ['x'.repeat(n)] });
const box = '<div class="field"><label for="f">A box</label><div class="box"></div><input type="range"><div class="chips" style="--cols:4"></div></div>';
const page = (b: Partial<Blocks>): Blocks => ({ answer: '<div class="split"></div>', boxes: [box, box, box], more: false, drawn: true, working: paper(3), sections: [part(300), part(300)], ...b });

describe('where the blocks of a page stand', () => {
  it('keeps every part of the words, in the two columns or in one', () => {
    for (const n of [0, 1, 2, 5, 8]) {
      const p = plan(page({ sections: Array.from({ length: n }, (_, i) => part(200 + 150 * i)) }));
      expect(p.columns.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(p.columns).toHaveLength(Math.min(2, n));
      for (const col of p.columns) expect(col.length).toBeGreaterThan(0);
    }
  });
  it('parts the words where the two columns end nearest to level', () => {
    expect(plan(page({ sections: [part(1500), part(300), part(300), part(300)] })).columns).toEqual([[0], [1, 2, 3]]);
    expect(plan(page({ sections: Array.from({ length: 8 }, () => part(900)) })).columns).toEqual([[0, 1, 2, 3], [4, 5, 6, 7]]);
  });
  it('moves a later part up under the first where the order kept would leave a hole', () => {
    expect(plan(page({ sections: [part(700), part(1100), part(500)] })).columns).toEqual([[0, 2], [1]]);
  });
  it('stands the working beside tall boxes only on a page with no chart and no advertisement over it', () => {
    const tall = { drawn: false, boxes: Array(5).fill(box), working: paper(4, 4) };
    expect(plan(page(tall)).working).toBe('beside');
    expect(plan(page({ ...tall, drawn: true })).working).toBe('under');
    expect(plan(page({ ...tall, ads: true })).working).toBe('under');
  });
  it('stands the working below two short boxes that would stretch hollow beside a chart', () => {
    const short = { boxes: [box, box], working: paper(6) };
    expect(plan(page(short)).working).toBe('below');
    expect(plan(page({ ...short, boxes: Array(5).fill(box) })).working).toBe('under');
    expect(plan(page({ ...short, working: paper(12, 12) })).working).toBe('under');
    expect(plan(page({ ...short, ads: true })).working).toBe('under');
  });
  it('reads four unequal sums down, and four alike across', () => {
    expect(readsDown(paper(2, 9, 2, 9))).toBe(true);
    expect(readsDown(paper(4, 4, 4, 4))).toBe(false);
    expect(readsDown(paper(2, 9))).toBe(false);
  });
});
