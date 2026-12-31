#!/usr/bin/env node
/**
 * The rules of Indian credit English that a machine can hold (docs/copy/indian-credit-language-reference.md, sections 1,
 * 2 and 5). Each takes one finished string and returns what is wrong with it and what to write. They read words only:
 * what they are read over is `scripts/copy-hygiene.mjs` here, or your own list of files where this is a plugin.
 *
 * Usage: node copy-rules.mjs <text files …>       every line of each file is read as one string
 *
 * Nothing here belongs to one site; the plugin `finished-copy` carries the same file.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Words that make "a month" the ordinary noun: a length or a point of time, never a rate. */
const LEADS = 'in|for|such|so|carries|within|after|before|over|of|once|twice|times|than|by|about|with|from|to|is|be|at|when|as|if|and|or|but|until|till|into|during|through|half|only|just|even|per|every|near|under|on|takes?|taking|took|need|needs|leave|leaves|pick|choose|choosing|tap|add|adds|adding|enter|entering|remove|open|gives?|covers?|covering|spans?|has|have|having|makes?|end|ends|start|starts|begins?|count|counts|missed|miss|misses|skip|skips|lose|loses|losing|wait|waits|save|saves|show|shows|change|copy|use|uses|call|called|write|means|how|where|across|between|say|lasts?|last|allows?|gets?|buys?|works?|drop|drops|not|without|closes|which';
/** What after it makes it the noun: a year’s profit, a month later. */
const TAILS = /^(?:[’']s\b|-|,? ?(?:ago|later|earlier|early|late|long|whose|in which|at a time|or two|or more)\b| before\b)/;
const UNIT = /\ba (month|year)\b/g;
/** An amount or a rate put as "a month": default is a fault, and only the ordinary noun passes. */
export function unitHits(s) {
  const out = [];
  for (const m of s.matchAll(UNIT)) {
    const before = s.slice(0, m.index).trimEnd(), after = s.slice(m.index + m[0].length);
    const last = before.match(/([^\s]+)$/)?.[1] ?? '';
    // A piece that opens with " a month" follows a figure that stood in a slot before it.
    if (!last && !/^\s/.test(s)) continue;
    // A unit set off by commas is still a unit: "The pension, a month, before tax".
    const aside = /,$/.test(last) && /^,/.test(after);
    if (TAILS.test(after)) continue;
    if (new RegExp(`^[(“"'‘]?(?:${LEADS})$`, 'i').test(last) || (!aside && /[.:;,!?(—–-]$/.test(last))) continue;
    out.push(`"${`${last} ${m[0]}`.trim()}": say per ${m[1]} (/${m[1] === 'month' ? 'mo' : 'yr'} in a chip)`);
  }
  return out;
}

/** The kinds of loan that may stand before a number: "Personal loan 1", "Term loan 2", "Existing loan 1". */
export const namedLoanHits = (s) => [...s.matchAll(/(?<=(?:^|[^\p{L}\s-]\s*|\b(?:close|closing|repay|repaying|prepay|your|the|of|for|on|to|and|or|if|with|from|in|is)\s))\bLoan (?:\d{1,2}\b(?![.,]?\d| ?(?:%|lakh|crore|L\b|Cr\b|m\b|years?|months?|per)))/giu)].filter((m) => m[0][0] === 'L')
  .map((m) => `"${m[0]}": name the loan by its kind, as in "Personal loan 1" or "Existing loan 1"`);
/** The same in code, where the number is a slot: `Loan ${i + 1}`. */
export const namedLoanCode = (code) => [...code.matchAll(/(?<![\p{L}-]\s)\bLoan \$\{\s*(?:i|n|k|j|no|idx|index)\b(?:\s*\+\s*1)?\s*\}/gu)]
  .map((m) => `"${m[0]}": name the loan by its kind, as in "Existing loan ${m[0].slice(5)}"`);

/** Section 2's two "Ban" columns: bank-circular English, and the words of code or of another country's lending. */
export const CIRCULAR = [
  [/\bobtention\b/i, 'say getting, obtaining'], [/\bextant\b/i, 'say current, now in force'], [/\bavailment\b/i, 'say taking the loan'],
  [/\bhereinabove|hereinbelow|hereinafter\b/i, 'say above, below, or name the thing'], [/\bper mensem\b/i, 'say per month'],
  [/\brequisite margin\b/i, 'say the margin (down payment)'], [/\bin vogue\b/i, 'say now in force'], [/\bborrowal\b/i, 'say loan'],
  [/\bper annum basis\b/i, 'say p.a.'], [/\bpermissible quantum\b/i, 'say maximum eligible loan'], [/\bquantum of (?:the )?(?:loan|advance|finance)\b/i, 'say loan amount'],
  [/\bbunched receipts\b/i, 'say one-time or ad-hoc payments'], [/\belongation of ten(?:or|ure)\b/i, 'say extending the tenure'],
  [/\bDTI\b|\bdebt[- ]to[- ]income\b/i, 'say FOIR'], [/\bloan sizing\b/i, 'say eligible loan amount'], [/\bborrowing ceiling\b|\bmax borrow\b/i, 'say maximum eligible loan'],
  [/\bequity injection\b|\bskin in (?:the )?game\b/i, 'say margin (down payment) from own sources'], [/\bpaychecks?\b/i, 'say monthly salary'],
  [/\bappraisal guess\b|\bassessed worth\b/i, 'say market value'], [/\bgrace window\b|\bpayment pause\b/i, 'say moratorium'],
  [/\bwork-life cutoff\b/i, 'say exit age'], [/\brefinance swap\b|\bloan switch\b/i, 'say loan takeover (balance transfer)'],
  [/(?:₹ ?[\d,.]+(?: (?:lakh|crore))?|\b(?:EMI|rent|salary|income|pension)),? p\.m\.?(?=\W|$)/i, 'say per month (/mo in a chip)'],
  [/\bcash outlay\b/i, 'say margin (down payment) from own sources'], [/\bhome price\b/i, 'say market value, or the price of the home'],
  [/(?<!obligations? to )\bincome ratio\b|\bdebt load\b/i, 'say FOIR'], [/\bowner(?:[’']s)? profit\b/i, 'say cash profit (PAT + depreciation)'],
  [/\bextra pay\b|\bpay spike\b/i, 'say one-time or ad-hoc payments'], [/\b(?:graduated|declining) pay(?:ment)?s?\b|\bnegotiated repayment\b/i, 'say step-up EMI, equal principal'],
  [/\brate shock\b|\bbuffer room\b/i, 'say headroom for rate hikes'], [/\bhouse inspection\b|\btitle check\b/i, 'say valuation report, Legal Scrutiny Report'],
  [/\bcut-backs?\b|\bNTHP stipulation\b/i, 'say net take-home pay'], [/\bnet of tax before deducting\b/i, 'say cash profit (PAT + depreciation)'],
  [/\bdebt item\b/i, 'name the loan by its kind'], [/\bfree earnings\b/i, 'say cash profit (PAT + depreciation)'],
];
export const circularHits = (s) => CIRCULAR.flatMap(([re, say]) => { const m = s.match(re); return m ? [`"${m[0]}": ${say}`] : []; });

/** An internal sanctioning committee's acronym, whichever bank it is. */
export const committeeHits = (s) => [...s.matchAll(/\b[A-Z]{1,6}(?:LCC|CAC)\b/g)].map((m) => `"${m[0]}": a bank's internal committee is never named`);

export const copyHits = (s) => [...unitHits(s), ...namedLoanHits(s), ...circularHits(s), ...committeeHits(s)];

/**
 * The three parts every callout and warning needs, in this order: the rule and its reason, the reader's own figures, the
 * action. Returns the parts a finished callout lacks. It finds a part that is missing; it cannot say that one is good.
 *
 * The rule and its reason are asked for apart. "You must pay 40% yourself (the bank's margin)" names a rule and leaves out
 * why, which is the fault the standard opens with; and "so your loan is ₹36 lakh" gives a result, never a reason.
 */
const RULE = /\b(?:banks?|RBI|NBFC|benchmarks?|usually|typically|scheme|rule|guidelines?|must|has to|have to|cannot|should|allows?|requires?|(?:turnover|second) method)\b/i;
const WHY = new RegExp([
  '\\b(?:because|since|so that|otherwise|which leaves)\\b', // the cause, or what the rule is for
  '\\bto (?:allow for|avoid|protect|cover|keep|make sure)\\b',
  ', so (?:(?:the|a|many|most|some) )?(?:banks?|RBI|benchmark|scheme|(?:turnover|second) method)\\b', // the fact first, then the rule it leads to
].join('|'), 'i');
const DO = 'add|ask|attach|borrow|bring|check|choose|clear|close|collect|confirm|correct|cut|draw|enter|explain|extend|find|get|give|increase|join|keep|leave|lower|make|move|pay|plan|prepare|put|raise|reduce|repay|review|show|shorten|spread|submit|take|tell|use|wait|write';
const ACTION = new RegExp(`\\?["’”)]*\\s*$|(?:^|[.;:] )(?:Either )?(?:${DO})\\b|\\b(?:can|could|may|to|please|so|and|or) (?:also |still |either )?(?:${DO})\\b|\\b(?:${DO.split('|').map((v) => `${v.replace(/e$/, '')}ing`).join('|')}|putting|cutting|getting) (?!cash|balance|stock|date)`, 'i');
export function calloutGaps(text) {
  const gaps = [];
  if (!RULE.test(text)) gaps.push('the rule (what banks check)');
  if (!WHY.test(text)) gaps.push('the reason for the rule');
  if (!/\d/.test(text)) gaps.push('the reader’s figures');
  if (!ACTION.test(text)) gaps.push('the action');
  return gaps;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const hits = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').split('\n').flatMap((l, i) => copyHits(l).map((h) => `${f}:${i + 1}: ${h}`)));
  console.log(hits.length ? hits.join('\n') : `copy-rules: ${process.argv.length - 2} file(s) read, no fault`);
  process.exit(hits.length ? 1 : 0);
}
