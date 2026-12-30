// A time limit for each job of the page check, and a word now and then on where it stands. A browser asked to run something in a page
// (`page.evaluate`) waits for the answer for ever: one page that stopped drawing once held a whole run, silent, until GitHub
// ended it at 20 minutes (29-12-2026). A job over its limit is given up by name, its pages closed, and the run fails.

/** Thrown for a job over its limit. The message says how long it was given and, where it can be told, the line it was waiting at. */
export class Stalled extends Error {}

const wait = (ms) => { let t; const over = new Promise((ok) => { t = setTimeout(ok, ms, 'over'); }); return { over, stop: () => clearTimeout(t) }; };
/** Whether `work` ends (well or badly) inside `ms`. */
export async function endsWithin(ms, work) { const w = wait(ms), got = await Promise.race([Promise.resolve(work).then(() => 'ended', () => 'ended'), w.over]); w.stop(); return got === 'ended'; }

/** `limit`: the most one job may take, in ms. `grace`: how long a closed page is given to say where it was. `file`: the script whose line is named. */
export function watcher({ limit, grace = 5000, file = 'check.mjs' }) {
  const open = new Map(), longest = { name: '', ms: 0 }; let done = 0;
  /** Runs `work(ctx)`. The context is shared by many jobs, so it is never closed here: only the pages this job opened in it. */
  async function run(name, ctx, work, most = limit) {
    const key = Symbol(name), began = Date.now(), mine = [], w = wait(most);
    open.set(key, { name, began });
    const own = { newPage: async () => {
      const page = await ctx.newPage(); mine.push(page);
      // A page opened from this one (the card a reader follows) belongs to the job too.
      page.beside = async () => { const next = await ctx.newPage(); mine.push(next); return next; };
      return page;
    } };
    let failed; const job = Promise.resolve().then(() => work(own)), ended = job.then(() => {}, (e) => { failed = e; });
    try {
      if ((await Promise.race([ended, w.over])) !== 'over') { if (failed) throw failed; return; }
      // Whether the page itself still answers tells a page that hangs from a browser that lost one reply.
      const heard = mine.length > 0 && typeof mine.at(-1).evaluate === 'function' && await endsWithin(Math.min(grace, 2000), mine.at(-1).evaluate('1'));
      // Closing the pages ends whatever was being waited for, and its error names the line that waited.
      const shut = await endsWithin(grace, Promise.all(mine.map((p) => p.close())));
      await endsWithin(grace, ended);
      const line = new RegExp(`${file.replace('.', '\\.')}:(\\d+)`).exec(failed?.stack ?? '')?.[1];
      throw Object.assign(new Stalled(`stalled: not done after ${Math.round(most / 1000)} s, ${line ? `waiting at ${file} line ${line}` : mine.length ? 'and it does not say where' : 'before its page opened'}${shut ? '' : '; its page would not close'}`), { heard });
    } finally {
      w.stop(); open.delete(key); done++;
      const ms = Date.now() - began; if (ms > longest.ms) Object.assign(longest, { name, ms });
    }
  }
  /** One line on where the check stands: how many are done, and what is open now, the longest first. */
  const say = (all) => `${done}${all ? ` of ${all}` : ''} jobs done; open now: ${[...open.values()].sort((a, b) => a.began - b.began).map((j) => `${j.name} ${Math.round((Date.now() - j.began) / 1000)} s`).join(', ') || 'none'}`;
  return { run, say, longest };
}
