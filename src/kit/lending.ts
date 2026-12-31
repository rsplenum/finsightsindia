/** What the pages on a loan and its limit share: the answer that is not one, a loan's years as a table and a chart, and one way to close a gap. */
import type { Result } from './types';
import type { Schedule } from '../../engine/schedule';
import { pct, rs } from './format';

export const none = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });
/** A cell of a table whose heading holds the rupee sign: "1,02,349", "−500". */
export const plain = (n: number) => rs(n).replace('₹', '');
export const loanYears = (amount: number, s: Schedule): NonNullable<Result['years']> => ({
  head: ['Year', 'Principal repaid (₹)', 'Interest paid (₹)', 'Outstanding (₹)'],
  partLabels: ['Principal repaid', 'Interest paid'],
  ledger: { balance: 2, minus: [0], open: plain(amount) },
  rows: s.years.map((y, i) => ({ label: String(i + 1), cells: [plain(y.principal), plain(y.interest), plain(y.closing)], parts: [y.principal, y.interest] })),
  foot: ['All years', plain(amount), plain(s.interest), '0'],
});
/** Why an income limits a loan, said one way on every loan page: the rule, its reason, and what comes off first. The sentence goes on with the loan it leaves. */
export const incomeRule = (who: string, foirPct: number, otherEmi: number) =>
  `${who} let all your EMIs together take only a share of your income (${pct(foirPct)} here, called FOIR), so that the rest is left for living expenses. ${otherEmi > 0 ? `After your existing EMIs of ${rs(otherEmi)} per month, this` : 'This'} limits your loan to`;
/** The same rule where the EMIs already paid leave nothing, or too little, for a new loan. */
export const noRoom = (who: string, foirPct: number, share: number, otherEmi: number) =>
  `${who} let all your EMIs take at most ${pct(foirPct)} of your income, so that the rest is left for living expenses. That is ${rs(share)} per month for you, and your existing EMIs already come to ${rs(otherEmi)}. Close a loan or add an earning co-applicant to qualify.`;
export const CHOOSE = 'so choose one option or combine them.';
/** "How to bridge this gap": the same list under every page whose answer falls short of what was asked. Words and figures are our own. */
export const bridge = (gap: string, says: string, ways: [name: string, figure: string, says: string][]) =>
  `<h2>How to bridge this ${gap} gap</h2><p>${says}</p><ol>${ways.map(([name, figure, text], i) => `<li><small>${i + 1}. ${name}</small><b>${figure}</b><span>${text}</span></li>`).join('')}</ol>`;
