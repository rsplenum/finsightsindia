/**
 * The copy deck: every sentence a program can say, finished with its figures, in one file a person can read and a check
 * can hold. A sentence written as a template (`${a} is ${b} short`) is never seen whole by the one who writes
 * it, so it can leave out the figure that makes it true, or say "your loan can come down to ₹0". Here each is printed:
 *
 *   1. `sweep` bends a case one field at a time (nil, a quarter, half, half as much again, three times), so the
 *      extremes nobody thought of are said as well as the ordinary case;
 *   2. `faults` works each sentence's own arithmetic from the words alone: a shortfall must be the difference of two
 *      amounts the reader can see, nothing "comes down to ₹0", nothing is undefined, one is singular;
 *   3. `deckOf` keeps one example of each kind of sentence in a committed file, so a change to any sentence shows in the
 *      pull request as the whole sentence, before and after.
 *
 *   node scripts/copy-deck.mjs <cases module> <deck file>            check: exits 1 on a fault or a stale deck
 *   node scripts/copy-deck.mjs <cases module> <deck file> --write    write the deck
 *
 * The cases module exports `cases`: () => { [part]: { [case]: string[] } }, each line "[id] sentence", or
 * "[id] heading ¦ sentence" where a heading may hold an equation; and, if wanted, `swept`: the same for bent cases.
 * No dependency: `vite` is used to load the module where the project has it, else Node's own import.
 */

const UNIT = { lakh: 1e5, l: 1e5, crore: 1e7, cr: 1e7, k: 1e3, thousand: 1e3, million: 1e6, m: 1e6, billion: 1e9, bn: 1e9 };
const AMOUNT = /([−-])?\s?([₹$€£])\s?(\d[\d,]*(?:\.\d+)?)(?:\s?(lakh|crore|thousand|million|billion|bn|Cr|L|k|m)\b)?/g;
/** Each amount in a text: its value, and the size of its last printed place, which is all a rounded figure promises. */
export const amountsOf = (t) => [...t.matchAll(AMOUNT)].map((m) => {
  const unit = UNIT[(m[4] ?? '').toLowerCase()] ?? 1, dot = m[3].split('.')[1]?.length ?? 0, n = parseFloat(m[3].replace(/,/g, '')) * unit;
  // "₹2 lakh" is ₹2.00 lakh with its zeros dropped, so a figure in units is held to two places.
  return { value: m[1] ? -n : n, step: unit * 10 ** -(unit > 1 ? Math.max(dot, 2) : dot), text: m[0].trim(), at: m.index, end: m.index + m[0].length };
});
const TIMES = /(\d+(?:\.\d+)?) times/g;

/** Whether an amount is what lies between two others the text states (or between one and a stated multiple of another). */
export function closes(t, gap) {
  const all = amountsOf(t).filter((a) => a.at !== gap.at && Math.abs(Math.abs(a.value) - Math.abs(gap.value)) > gap.step / 2 || a.at !== gap.at), times = [...t.matchAll(TIMES)].map((m) => Number(m[1]));
  const near = (x, tol) => Math.abs(Math.abs(x) - Math.abs(gap.value)) <= tol * 1.01;
  const nil = { value: 0, step: 0 };
  return all.some((a, i) => [...all.slice(i + 1), ...(/\bno (cash|profit|income|limit|loan)\b|nothing/i.test(t) ? [nil] : [])].some((b) => {
    const tol = Math.max(a.step + b.step + gap.step, 1);
    return near(a.value - b.value, tol) || near(a.value + b.value, tol) || times.some((x) => near(a.value * x - b.value, tol * x) || near(b.value * x - a.value, tol * x));
  }));
}

/** What is wrong with a finished sentence, from its words alone; none when nothing is. */
export function faults(line, { shortWords = 'short', extra = [] } = {}) {
  const { head, says } = partsOf(line), whole = head ? `${head}. ${says}` : says, out = [];
  if (/undefined|NaN|Infinity|\[object |\$\{|\bnull\b/.test(whole)) out.push('a value is missing');
  for (const a of amountsOf(whole)) if (new RegExp(`^ (?:${shortWords})\\b`).test(whole.slice(a.end)) && !closes(whole, a)) out.push(`${a.text} short: the two amounts it lies between are not both said`);
  if (/[₹$€£]0(?![\d.,]*[1-9])(?!\.\d)/.test(says)) out.push('an amount of nil: say there is none, or say nothing');
  if (/(^|\s)-\s?[₹$€£\d]/.test(whole)) out.push('a hyphen for a minus sign');
  if (/[₹$€£][-−]\d/.test(whole)) out.push('the minus sign goes before the currency sign');
  if (/(?<![\d.,])(\d[\d.,]*) to \1(?![\d]|[.,]\d)/.test(whole)) out.push('a range from a number to itself');
  if (/\s[<>≤≥→]\s/.test(says)) out.push('a symbol in a sentence: say it in words');
  if (/(?<![\d.,₹–-])(?<!(?:to|and|or) )\b1 (?:\w+ )?(years|months|days|EMIs|loans|instalments|applicants|incomes)\b/.test(whole)) out.push('one, with a plural');
  if (/\b(\w+) \1\b/i.test(says.replace(/\b(that that|had had)\b/gi, ''))) out.push('a word said twice');
  if (/ [,.;:](\s|$)|\s{2,}|\.\.|,\./.test(says)) out.push('broken punctuation');
  if (/[.?!] [a-z]/.test(says.replace(/\b(p\.a|p\.m|e\.g|i\.e|etc|vs|no|Rs)\. /gi, ''))) out.push('a sentence that starts in lower case');
  const said = says.split(/(?<=[.?!]) /).map((s) => s.trim()).filter((s) => s.split(' ').length > 3);
  if (new Set(said).size < said.length) out.push('a sentence said twice');
  // Two amounts set against each other must differ: "falls every month from ₹27,000 to ₹27,000".
  for (const s of says.split(/(?<=[.?!]) /)) {
    const xs = amountsOf(s), turns = /\b(falls?|falling|rises?|rising|drops?|dropping|increases?|reduces?|grows?|goes up|comes down)\b/i.test(s);
    xs.forEach((b, i) => { const a = xs[i - 1]; if (!a || a.text !== b.text) return;
      const between = s.slice(a.end, b.at);
      // Above or below counts only as a claim ("is above"): two bands of one rule share an edge ("up to ₹30 lakh, 80% for a loan above ₹30 lakh").
      if (/\b(out of|not|instead of|than|(?:is|are|was) (?:above|below))\s*$/.test(between) || (turns && /\bto\s*$/.test(between))) out.push(`${a.text} is set against the same amount`); });
  }
  for (const [re, why] of extra) if (re.test(whole)) out.push(why);
  return out;
}

export function partsOf(line) {
  const [, id = '', rest] = /^\[([^\]]*)\] ([\s\S]*)$/.exec(line) ?? [null, '', line], cut = rest.indexOf(' ¦ ');
  return cut < 0 ? { id, says: rest } : { id, head: rest.slice(0, cut), says: rest.slice(cut + 3) };
}
/** The kind of a sentence: its words with the figures, the years and the months taken out. */
export const shapeOf = (line) => line.replace(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4}|\d{2})/g, '#').replace(/[−-]?[₹$€£]?\d(?:[\d,.–/-]*\d)?( (lakh|crore)\b)?/g, '#').replace(/#(?:[ ,]*(?:and )?#)+/g, '#').replace(/\s+/g, ' ');

/** A case bent one field at a time, every number in it and every number typed as text. `skip` names fields to leave. */
export function* sweep(base, { by = [0, 0.25, 0.5, 1.5, 3], skip = /$^/ } = {}) {
  const TYPED = /^\d[\d,]*(\.\d+)?$/;
  function* leaves(o, path) {
    for (const [k, v] of Object.entries(o ?? {})) {
      const at = [...path, k];
      if (skip.test(at.join('.'))) continue;
      if (typeof v === 'number' || (typeof v === 'string' && TYPED.test(v))) yield [at, v];
      else if (v && typeof v === 'object') yield* leaves(v, at);
    }
  }
  for (const [at, v] of leaves(base, [])) {
    const n = typeof v === 'number' ? v : Number(v.replace(/,/g, ''));
    for (const f of n === 0 ? [1] : by) {
      const c = structuredClone(base), last = at[at.length - 1], to = n === 0 ? f : Number.isInteger(n) ? Math.round(n * f) : +(n * f).toFixed(4);
      if (to === n) continue;
      at.slice(0, -1).reduce((o, k) => o[k], c)[last] = typeof v === 'number' ? to : to.toLocaleString('en-IN');
      yield [`${at.join('.')} ${to}`, c];
    }
  }
}

/** The deck: under each part, one finished example of each kind of sentence, the ordinary cases before the bent ones. */
export function deckOf(cases, swept = {}, title = 'Every sentence, finished with its figures') {
  const out = [`# ${title}`, '# Written by the copy deck: never edit it by hand. Read the changed lines aloud before you merge.'];
  for (const part of new Set([...Object.keys(cases), ...Object.keys(swept)])) {
    const seen = new Map();
    for (const lines of [...Object.values(cases[part] ?? {}), ...Object.values(swept[part] ?? {})]) for (const l of lines) { const s = shapeOf(l); if (!seen.has(s)) seen.set(s, l); }
    const by = new Map(); for (const l of seen.values()) { const { id } = partsOf(l); by.set(id, [...(by.get(id) ?? []), l.replace(/^\[[^\]]*\] /, '')]); }
    out.push('', `## ${part}`);
    for (const [id, ls] of [...by].sort(([a], [b]) => (a < b ? -1 : 1))) out.push('', id || '(no id)', ...ls.map((l) => `  ${l}`));
  }
  return `${out.join('\n')}\n`;
}

/** Every fault in every sentence, one row a kind of sentence and fault, with how often it is said. */
export function faultsIn(all, options) {
  const found = new Map();
  for (const [part, cases] of Object.entries(all)) for (const [name, lines] of Object.entries(cases)) for (const l of lines) for (const f of faults(l, options)) {
    const key = `${part}|${shapeOf(l)}|${f.replace(/^\S+ (lakh|crore)?/, '')}`, was = found.get(key);
    if (was) was.times++; else found.set(key, { part, case: name, fault: f, line: l, times: 1 });
  }
  return [...found.values()];
}

// Loaded through vite by the cases module, the file has `import.meta.env`: only the run from the shell is the command.
// A function, not a top-level await: the cases module may import `sweep` from here, and would wait for this file for ever.
if (!import.meta.env && process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) void run();
async function run() {
  const { readFileSync, writeFileSync, existsSync, mkdirSync } = await import('node:fs'), { resolve, dirname } = await import('node:path');
  const [from, to, flag] = process.argv.slice(2);
  if (!from || !to) { console.error('copy-deck <cases module> <deck file> [--write]'); process.exit(2); }
  let vite, m;
  try { vite = await (await import('vite')).createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } }); } catch { /* no vite: Node's own import */ }
  try { m = vite ? await vite.ssrLoadModule(resolve(from)) : await import(new URL(`file://${resolve(from)}`).href); 
    const cases = m.cases(), swept = m.swept?.() ?? {}, deck = deckOf(cases, swept, m.title), was = existsSync(to) ? readFileSync(to, 'utf8') : '';
    const bad = [...faultsIn(cases, m.options), ...faultsIn(swept, m.options)];
    for (const b of bad) console.log(`${b.part} · ${b.case}${b.times > 1 ? ` (${b.times} times)` : ''}\n  ${b.fault}\n  ${b.line}`);
    const n = (o) => Object.values(o).reduce((s, c) => s + Object.values(c).reduce((x, l) => x + l.length, 0), 0);
    console.log(`copy deck: ${n(cases) + n(swept)} sentences read, ${deck.split('\n').filter((l) => l.startsWith('  ')).length} kinds, ${bad.length} at fault`);
    if (flag === '--write') { mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, deck); console.log(`${deck === was ? 'unchanged' : 'written'}: ${to}`); }
    else if (deck !== was) console.log(`stale: ${to} (write it again and read what changed)`);
    process.exitCode = bad.length || (flag !== '--write' && deck !== was) ? 1 : 0;
  } finally { await vite?.close(); }
}
