/** The search across every calculator: plain matching of what was typed against each page's name, its other names and what
 * it is for. No library and no network beyond one small list from this site. The same function ranks the results in the
 * search box, on the home page, on the list of all calculators and on "How we check". */

/** One page as the search sees it. Kept short because the whole list is sent to the browser. */
export interface Entry {
  /** The page's address, without slashes. */
  s: string;
  /** Its heading, and its short name. */
  t: string; n: string;
  /** The family's name. */
  g: string;
  /** Other names for it, and what it is for, each a run of words. */
  a: string; k: string;
  /** Set on a worked case of another page (one salary of the in-hand sum): listed after the calculators themselves. */
  u?: 1;
}

const words = (s: string) => s.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9%.]+/).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean);
/** Words that say only "this is a calculator": they are on every page, so they tell the pages apart no better than nothing. */
const NOISE = new Set(['calculator', 'calculators', 'calc', 'calculate', 'online', 'india']);

/** One letter wrong, missing, extra or swapped: "gratuty", "sukanaya". Only for words long enough that a slip is likelier than a different word. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const rest = (x: number, y: number) => a.slice(i + x) === b.slice(i + y);
  return rest(1, 1) || rest(1, 0) || rest(0, 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(2, 2));
}

/** How well one typed word fits one page: its own name counts most, then its other names, then what it is for. */
function fit(token: string, e: { name: string[]; also: string[]; use: string[] }): number {
  const best = (list: string[], whole: number, start: number) => list.includes(token) ? whole : list.some((w) => w.startsWith(token)) ? start : 0;
  const exact = Math.max(best(e.name, 100, 60), best(e.also, 90, 50), best(e.use, 40, 25));
  if (exact) return exact;
  if (token.length >= 5 && [...e.name, ...e.also].some((w) => w.length >= 5 && near(token, w))) return 10;
  return 0;
}

/** The pages that fit everything typed, best first. Nothing typed gives nothing. */
export function find(index: Entry[], typed: string): Entry[] {
  const all = words(typed), tokens = all.filter((w) => !NOISE.has(w));
  if (!tokens.length) return all.length ? index.filter((e) => !e.u) : [];
  const phrase = tokens.join(' ');
  const scored: { e: Entry; score: number; at: number }[] = [];
  index.forEach((e, at) => {
    const name = [...words(e.n), ...words(e.t)].filter((w) => !NOISE.has(w)), also = words(e.a), use = [...words(e.k), ...words(e.g)];
    let score = 0;
    for (const t of tokens) { const f = fit(t, { name, also, use }); if (!f) return; score += f; }
    // What was typed is the page's whole name ("emi" is the EMI calculator before the home loan EMI), or one of its other names in full.
    if (words(e.n).join(' ') === phrase) score += 200;
    else if (e.a.toLowerCase().split('|').some((a) => words(a).join(' ') === phrase)) score += 120;
    if (e.u) score -= 30;
    scored.push({ e, score, at });
  });
  return scored.sort((x, y) => y.score - x.score || x.at - y.at).map((x) => x.e);
}
