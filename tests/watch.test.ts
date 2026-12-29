// The page check's own time limit (scripts/watch.mjs): a page that never answers is named, its pages are closed and the others are still read.
import { describe, expect, it } from 'vitest';
// @ts-expect-error a plain script, without types
import { Stalled, endsWithin, watcher } from '../scripts/watch.mjs';

/** A page that answers nothing until it is closed, as a browser's does. */
const context = () => {
  const pages: { closed: boolean }[] = [];
  return { pages, newPage: async () => {
    let end = (_: Error) => {};
    const silent = new Promise((_, no) => { end = no; }); silent.catch(() => {});
    const page = { closed: false, evaluate: () => silent, close: async () => { page.closed = true; end(Object.assign(new Error('closed'), { stack: 'Error: closed\n    at visit (file:///x/scripts/check.mjs:372:18)' })); } };
    pages.push(page); return page;
  } };
};

describe('a job of the page check', () => {
  it('that ends in time gives nothing back, and its pages are left alone', async () => {
    const w = watcher({ limit: 1000 }), ctx = context();
    await w.run('/a/ [phone]', ctx, async (own: any) => { await own.newPage(); });
    expect(ctx.pages.map((p) => p.closed)).toEqual([false]); expect(w.say(4)).toBe('1 of 4 jobs done; open now: none');
  });
  it('that fails by itself keeps its own error', async () => {
    const own = new Error('no such box');
    await expect(watcher({ limit: 1000 }).run('/a/', context(), async () => { throw own; })).rejects.toBe(own);
  });
  it('that never answers is stopped, says the line it waited at, and every page it opened is closed', async () => {
    const w = watcher({ limit: 30 }), ctx = context();
    const e = await w.run('/a/ [phone]', ctx, async (own: any) => { const page = await own.newPage(); await page.beside(); await page.evaluate(); }).catch((x: Error) => x);
    expect(e).toBeInstanceOf(Stalled); expect(e.message).toMatch(/^stalled: not done after \d+ s, waiting at check\.mjs line 372$/);
    expect(ctx.pages.map((p) => p.closed)).toEqual([true, true]);
  });
  it('that never gets its page, or whose page will not close, is stopped all the same', async () => {
    const w = watcher({ limit: 30, grace: 30 }), never = new Promise(() => {});
    await expect(w.run('/a/', { newPage: () => never }, (own: any) => own.newPage())).rejects.toThrow('before its page opened');
    await expect(w.run('/a/', { newPage: async () => ({ close: () => never }) }, async (own: any) => { await own.newPage(); await never; })).rejects.toThrow('its page would not close');
  });
  it('is named with its time while it is open', async () => {
    const w = watcher({ limit: 60 }), running = w.run('/slow/ [desktop]', context(), () => new Promise(() => {})).catch(() => {});
    expect(w.say(2)).toBe('0 of 2 jobs done; open now: /slow/ [desktop] 0 s'); await running;
    expect(w.longest.name).toBe('/slow/ [desktop]');
  }, 15000);
});

it('a wait has an end, whether the work ends well, badly or never', async () => {
  expect(await endsWithin(500, Promise.resolve())).toBe(true); expect(await endsWithin(500, Promise.reject(new Error('x')))).toBe(true);
  expect(await endsWithin(20, new Promise(() => {}))).toBe(false);
});
