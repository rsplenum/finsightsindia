/** What the pages on a loan and its limit share: the answer that is not one, a loan's years as a table and a chart, and one way to close a gap. */
import type { Result } from './types';
import type { Schedule } from '../../engine/schedule';
import { rs } from './format';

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
/** "How to bridge this gap": the same list under every page whose answer falls short of what was asked. Words and figures are our own. */
export const bridge = (gap: string, says: string, ways: [name: string, figure: string, says: string][]) =>
  `<h2>How to bridge this ${gap} gap</h2><p>${says}</p><ol>${ways.map(([name, figure, text], i) => `<li><small>${i + 1}. ${name}</small><b>${figure}</b><span>${text}</span></li>`).join('')}</ol>`;
