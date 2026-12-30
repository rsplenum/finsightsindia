/** A picture for each calculator, drawn to one rule: it stands on a ledger rule, as the A of the mark does, on the dark
 * surface of its family. The home page's six cards, made small.
 *
 * The sheet is 40 by 40. The rule lies at y 32 and everything stands at y 30. Three inks and no other: lit (`a` filled,
 * `l` a line), pale (`b`, `m`) and cut away to the surface (`k`, `n`); src/styles/frame.css holds their colours. The lit
 * part is what the calculator answers: the loan repaid, the years saved, the tax. A new calculator adds its drawing here;
 * `tests/icons.test.ts` fails while one has none, or shares another's. */
import type { Group } from './types';

export type Tone = 'forest' | 'ember' | 'violet' | 'amber' | 'navy' | 'clay';
const FAMILY: Record<Group, Tone> = { loans: 'forest', invest: 'amber', save: 'navy', tax: 'violet', basics: 'ember' };
/** Three calculators keep the surface of their card on the home page, so a tap on that card opens a page of the same colour. */
const OWN: Record<string, Tone> = { 'home-loan-eligibility-calculator': 'navy', 'swp-calculator': 'ember', 'hra-calculator': 'clay' };
export const toneOf = (s: { slug: string; group: Group; under?: string }): Tone => OWN[s.under ?? s.slug] ?? FAMILY[s.group];
export const familyTone = (g: Group): Tone => FAMILY[g];

const box = (c: string, x: number, y: number, w: number, h: number, r = 1.2) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const dot = (c: string, x: number, y: number, r: number) => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const p = (c: string, d: string) => `<path class="${c}" d="${d}"/>`;
const RUPEE = 'M16 14.6h8M16 18h8M16 14.6h2.6a3.4 3.4 0 0 1 0 6.8H16l5.6 4.6';

const DRAWN: Record<string, string> = {
  // ── Loans ──
  // Four EMIs of one height; more of each repays the loan.
  'emi-calculator': [24.5, 20.5, 16, 11.5].map((y, i) => box('b', 7 + i * 7, 9, 5, 21) + box('a', 7 + i * 7, y, 5, 30 - y)).join(''),
  'home-loan-emi-calculator': p('a', 'M20 8.2 33 18.6h-2.6V30H9.6V18.6H7z') + box('k', 17.2, 21, 5.6, 9, 1),
  // Three limits, and the line at the lowest.
  'home-loan-eligibility-calculator': box('a', 8, 20, 6, 10) + box('b', 17, 14, 6, 16) + box('b', 26, 9, 6, 21) + `<path class="l" stroke-dasharray="2.4 3.6" d="M7 17.6h26"/>`,
  'personal-loan-emi-calculator': dot('a', 20, 13.6, 5) + p('a', 'M8.8 30c0-5.8 4.6-9.4 11.2-9.4S31.2 24.2 31.2 30z'),
  'car-loan-emi-calculator': p('a', 'M7 26.6v-5.2c0-1 .6-1.7 1.6-1.9l3.2-.7 3.4-5.5c.4-.6 1-1 1.8-1h7.6c.7 0 1.3.3 1.7.8l4.3 5.3 1.3.4c.8.2 1.3.9 1.3 1.7v6.1z') + p('k', 'm15 18.6 2.3-3.7h2.4v3.7zM21.8 14.9h2.5l3 3.7h-5.5z') + dot('k', 13.4, 26.6, 4.2) + dot('k', 26.8, 26.6, 4.2) + dot('b', 13.4, 26.6, 3.2) + dot('b', 26.8, 26.6, 3.2),
  // The balance as it would have run, and the shorter run after the lump sum.
  'loan-prepayment-calculator': p('b', 'M8 9v21h25z') + p('a', 'M8 9v21h11.5z'),
  'education-loan-emi-calculator': p('b', 'M12 18.5v7.3c0 2.3 3.6 4.2 8 4.2s8-1.9 8-4.2v-7.3l-8 3.7z') + p('a', 'M20 8.5 34 15l-14 6.5L6 15z') + p('l', 'M32 16.5V25'),
  'credit-card-interest-calculator': box('a', 7, 12, 26, 18, 3) + box('k', 7, 16.2, 26, 4, 0) + box('k', 10.5, 24.2, 7, 2.2, 1),
  // A flat charge over a balance that steps down.
  'flat-vs-reducing-rate-calculator': p('b', 'M8 10h24v20H8z') + p('a', 'M8 12.5h8V18h8v5.5h8V30H8z'),
  'loan-amount-calculator': box('b', 10, 10.5, 20, 5, 1.5) + box('a', 7, 14, 26, 16, 2.5) + dot('k', 20, 22, 4.4) + dot('k', 11.2, 22, 1.2) + dot('k', 28.8, 22, 1.2),
  'home-loan-balance-transfer-calculator': box('b', 8, 15, 8, 15, 1.5) + box('a', 24, 20, 8, 10, 1.5) + p('l', 'M12 11.5c2-3.2 12.5-4.4 15.6 4M24.6 13.4l3.2 2.6 1.8-3.7'),
  // A ring on its scale-pan.
  'gold-loan-calculator': `<circle class="l" cx="20" cy="22" r="7.2"/>` + p('a', 'M20 6.5 24.6 10 20 15.2 15.4 10z') + p('m', 'M10 9.5 8 7.5M30 9.5l2-2'),
  // A person, and the most their pay supports.
  'personal-loan-eligibility-calculator': dot('b', 14, 15.6, 3.8) + p('b', 'M6.5 30c0-4.6 3-7.4 7.5-7.4s7.5 2.8 7.5 7.4z') + box('a', 25, 11, 7.5, 19, 1.5) + p('n', 'm26.8 18 1.6 1.7 2.6-3'),
  // The car's price: the part lent, and the part paid down.
  'car-loan-eligibility-calculator': p('b', 'M9 19.5v-3.8l1-.3 2.6-4.3c.3-.5.8-.8 1.4-.8h9c.5 0 1 .2 1.3.6l3.6 4.3 2.6.7c.6.2 1 .7 1 1.3v2.3z') + dot('b', 14, 19.6, 2.3) + dot('b', 26.5, 19.6, 2.3) + box('a', 7, 25, 18, 5, 1.2) + box('b', 26.5, 25, 6.5, 5, 1.2),
  // A house, and the share of it that is lent.
  'loan-against-property-calculator': p('b', 'M20 8 33 18.4h-2.6V30H9.6V18.4H7z') + p('a', 'M9.6 20h20.8v10H9.6z') + p('n', 'M17.5 25h5'),
  // The rate quoted, and what the fees put on top of it.
  'apr-calculator': box('b', 9, 17, 9, 13, 1.5) + box('b', 22, 17, 9, 13, 0) + box('a', 22, 9, 9, 7, 1.5),
  // Two quotes side by side, and the one that costs less.
  'loan-offer-comparison-calculator': box('b', 7.5, 9, 11.5, 21, 1.8) + p('n', 'M10.5 14h5.5M10.5 18h5.5M10.5 22h3') + box('a', 21, 14, 11.5, 16, 1.8) + p('n', 'm23.8 22 2.2 2.3 3.8-4.4'),
  // Money going round: out to stock, back from customers.
  'working-capital-calculator': p('m', 'M29.6 14.2A11 11 0 0 1 20 30.5') + p('m', 'M10.4 24.8A11 11 0 0 1 20 8.5') + p('l', 'M20 8.5a11 11 0 0 1 9 4.7') + p('l', 'M29.6 8.2v5.4h-5.4') + p('l', 'M20 30.5a11 11 0 0 1-9-4.7') + p('l', 'M10.4 30.8v-5.4h5.4') + dot('a', 20, 19.5, 4.6),
  // A gauge, past its mark.
  'dscr-calculator': p('m', 'M8 27a12 12 0 0 1 24 0') + p('l', 'M8 27a12 12 0 0 1 17.5-10.7') + p('l', 'M20 27l5-8') + dot('a', 20, 27, 2.8),
  // Two ways from one post.
  'prepay-or-invest-calculator': box('b', 18.9, 8, 2.2, 22, 1.1) + p('a', 'M21.1 9.5h8.4l3.5 3.5-3.5 3.5h-8.4z') + p('b', 'M18.9 18h-8.4L7 21.5l3.5 3.5h8.4z'),

  // ── Investing ──
  // Coins put by, a stack at a time.
  'sip-calculator': [2, 4, 6].map((n, i) => Array.from({ length: n }, (_, k) => box(k === n - 1 ? 'a' : i === 2 ? 'a' : 'b', 7.2 + i * 9, 27 - k * 3.7, 7.6, 3, 1.5)).join('')).join(''),
  'step-up-sip-calculator': p('a', 'M8 30v-5.5h6V19h6v-5.5h6V8h6v22z') + p('l', 'M8 16.5 14.5 10M9.8 9.6h5v5'),
  'lumpsum-calculator': dot('a', 20, 19.5, 10.5) + `<g transform="translate(-.4 -.6)">${p('n', RUPEE)}</g>`,
  // The money, down to nothing.
  'swp-calculator': p('b', 'M7 15.5C15 7.5 24 9.5 32 30H7z') + p('l', 'M7 15.5C15 7.5 24 9.5 31 28') + dot('a', 31.2, 28, 2.2),
  'sip-goal-calculator': p('b', 'M7 30c4-8 8-11 13-11s9 3 13 11z') + p('m', 'M19.5 19V8.5') + p('a', 'M19.5 7.5 31 11.5l-11.5 4z'),
  // The sun on the rule.
  'retirement-calculator': p('a', 'M11 30a9 9 0 0 1 18 0z') + p('m', 'M20 17v-6M10.8 20.8 6.9 16.9M29.2 20.8l3.9-3.9M15.3 18.3l-2-4.8M24.7 18.3l2-4.8'),
  'insurance-policy-return-calculator': p('a', 'M20 7.5 30.5 11.5v7.3c0 5.5-4.2 9.4-10.5 11.2C13.7 28.2 9.5 24.3 9.5 18.8v-7.3z') + p('n', 'm14.5 21 3.7-3.9 2.9 2.9 4.6-5.2'),
  // Money down, then money back.
  'irr-calculator': box('b', 8, 19, 24, 1.6, .8) + box('b', 8, 21.5, 5, 8.5, 1) + box('a', 14.5, 14, 5, 4.2, 1) + box('a', 21, 11.5, 5, 6.7, 1) + box('a', 27.5, 7.5, 5, 10.7, 1),
  // What it earned on paper, and what is left inside it.
  'real-return-calculator': `<circle class="m" cx="20" cy="19" r="11" stroke-dasharray="3 3.9"/>` + dot('a', 20, 23.7, 6.3),
  'rent-vs-buy-calculator': p('a', 'M19 9 7 18.6h2.6V30H19z') + p('b', 'M21 9l12 9.6h-2.6V30H21z') + box('k', 12.6, 20.5, 3.6, 3.6, .6) + box('k', 23.8, 20.5, 3.6, 3.6, .6),
  'sip-delay-calculator': dot('a', 20, 19, 11) + p('n', 'M20 12.5V19l4.6 3'),
  // One block at once, or the same in parts.
  'sip-vs-lumpsum-calculator': box('a', 7.5, 9, 10, 21, 2) + box('b', 20.5, 23.5, 3.4, 6.5, 1) + box('b', 24.9, 16.5, 3.4, 13.5, 1) + box('b', 29.3, 9.5, 3.4, 20.5, 1),

  // ── Deposits and schemes ──
  'epf-calculator': p('m', 'M15.5 14v-2.5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2V14') + box('a', 7, 14, 26, 16, 3) + p('n', 'M7 21.5h10.5M22.5 21.5H33') + box('k', 17.5, 19.5, 5, 4, 1),
  'ppf-calculator': p('m', 'M14 18v-3.5a6 6 0 0 1 12 0V18') + box('a', 10, 17, 20, 13, 3) + dot('k', 20, 22.3, 2) + box('k', 19.1, 22.5, 1.8, 4.3, .9),
  'nsc-calculator': box('b', 9, 8, 18, 22, 2) + p('n', 'M13 13.5h10M13 17.5h7') + p('a', 'm22.8 25-1.3 5 3.9-1.5 3.9 1.5-1.3-5z') + dot('a', 25.4, 21.3, 5),
  'fd-calculator': box('a', 8, 9, 24, 19, 3) + box('a', 10.5, 27, 4, 3, .5) + box('a', 25.5, 27, 4, 3, .5) + `<circle class="n" cx="20" cy="18.5" r="4.6"/>` + p('n', 'M20 10.9v3M20 23.1v3M12.4 18.5h3M24.6 18.5h3'),
  'rd-calculator': box('b', 8, 10, 24, 20, 3) + p('a', 'M11 10h18a3 3 0 0 1 3 3v3H8v-3a3 3 0 0 1 3-3z') + p('m', 'M14 7.5V11M26 7.5V11') + [[13.5, 20.5], [20, 20.5], [26.5, 20.5], [13.5, 25.5], [20, 25.5]].map(([x, y]) => dot('a', x!, y!, 1.7)).join(''),
  'sukanya-samriddhi-calculator': p('m', 'M15.4 14c-2.6.8-3.7 3-3.6 6.2M24.6 14c2.6.8 3.7 3 3.6 6.2') + dot('a', 20, 12.6, 5.2) + p('a', 'M20 19.2c2.7 0 4.3 1.4 5.1 3.5L28 30H12l2.9-7.3c.8-2.1 2.4-3.5 5.1-3.5z'),
  'scss-calculator': dot('a', 16.5, 13, 4.3) + p('a', 'M8.5 30c0-7 2.8-11 8-11s8 4 8 11z') + p('m', 'M31.5 30V20.5a2.6 2.6 0 0 0-5.2 0'),
  'gratuity-calculator': p('m', 'M20 13.5c-6.5-.5-7.5-6-3.5-6 2.5 0 3.5 3.5 3.5 6 0-2.5 1-6 3.5-6 4 0 3 5.5-3.5 6') + box('b', 7.5, 14, 25, 5, 1.2) + box('a', 9.5, 19, 21, 11, 1.5) + box('k', 18.7, 19, 2.6, 11, 0),
  'nps-calculator': p('m', 'M20 20v7.2a2.7 2.7 0 0 0 5.4 0') + p('a', 'M8 20a12 12 0 0 1 24 0c-1.3-1.4-2.7-2-4-2s-2.7.6-4 2c-1.3-1.4-2.7-2-4-2s-2.7.6-4 2c-1.3-1.4-2.7-2-4-2s-2.7.6-4 2z') + p('l', 'M20 8V6.8'),
  'kisan-vikas-patra-calculator': p('m', 'M20 30V13') + [[24.5, 0], [19.3, 0], [14.1, 0]].map(([y]) => p('a', `M20 ${y}c0-3.6 2.6-5.6 6.6-5.8 0 4-2.6 5.8-6.6 5.8zM20 ${y}c0-3.6-2.6-5.6-6.6-5.8 0 4 2.6 5.8 6.6 5.8z`)).join('') + p('a', 'M20 11.5c-1.9-1.7-1.9-3.7 0-5.5 1.9 1.8 1.9 3.8 0 5.5z'),
  // The pillar box.
  'post-office-fd-calculator': box('b', 11, 27, 18, 3, .8) + box('a', 13, 13, 14, 14, .8) + p('a', 'M10.5 14.2C10.5 9.8 14.7 7.2 20 7.2s9.5 2.6 9.5 7z') + box('k', 15.8, 16.8, 8.4, 2.2, 1.1) + box('k', 16.5, 21.3, 7, 3.4, .5),
  'post-office-monthly-income-scheme-calculator': box('a', 7, 12, 26, 18, 2.5) + p('n', 'm8.5 14.5 11.5 8.5 11.5-8.5'),

  // ── Tax and salary ──
  // Slab on slab, the last of them the narrowest.
  'income-tax-calculator': box('b', 7, 25, 26, 5) + box('b', 7, 19, 20, 5) + box('a', 7, 13, 14, 5) + box('a', 7, 7, 8, 5),
  'salary-calculator': p('b', 'M10 14 25.5 8.2c1-.4 2 .2 2.2 1.2L28.7 14z') + box('a', 7, 13, 26, 17, 3) + box('k', 24, 18.8, 9, 5.4, 2.7) + dot('a', 27.5, 21.5, 1.3),
  'hra-calculator': box('b', 22, 17, 10.5, 13) + box('a', 8.5, 8, 14, 22, 1.5) + [12, 17, 22].map((y) => box('k', 11.7, y, 2.7, 2.7, .4) + box('k', 16.6, y, 2.7, 2.7, .4)).join('') + box('k', 25.5, 21, 3.5, 2.7, .4),
  'capital-gains-tax-calculator': p('b', 'M7 25.5l8-7 5.5 4L31 12v18H7z') + p('l', 'm7 24 8-7 5.5 4L31 10.5M24.5 9.5h7.3v7.3'),

  // ── Money basics ──
  // The bag, and how full the same note now leaves it.
  'purchasing-power-calculator': p('m', 'M15 14.5V12.5a5 5 0 0 1 10 0v2') + p('b', 'M9.8 14h20.4L32 30H8z') + p('a', 'M8.7 23.5h22.6L32 30H8z'),
  'gst-calculator': p('a', 'M11 7.5h18V30l-3-2.4-3 2.4-3-2.4-3 2.4-3-2.4-3 2.4z') + p('n', 'M15 13h10M15 17.5h10M21 22h4'),
  'percentage-calculator': p('m', 'M27.5 9.5 12.5 29') + `<circle class="l" cx="13.5" cy="13.5" r="4.2"/><circle class="l" cx="26.5" cy="25" r="4.2"/>`,
  // The snowball.
  'compound-interest-calculator': dot('b', 9.2, 27.7, 2.3) + dot('b', 16, 25.8, 4.2) + dot('a', 27, 22.3, 7.7),
  // The real path, and the one steady rate between its two ends.
  'cagr-calculator': p('m', 'm9 27 4-8 4.5 5 5-12.5 4 6.5L31 11') + p('l', 'M9 27 31 11') + dot('a', 9, 27, 2.8) + dot('a', 31, 11, 2.8),
  'simple-interest-calculator': box('b', 8, 19.5, 24, 10.5, 1.5) + [8, 14.5, 21, 27.5].map((x) => box('a', x, 12.5, 4.5, 5)).join(''),
  'inflation-calculator': p('a', 'M20 7c5 0 8.7 3.7 8.7 8.5 0 4.6-3.8 8.9-8.7 9.5-4.9-.6-8.7-4.9-8.7-9.5C11.3 10.7 15 7 20 7z') + p('a', 'm20 24-2 3h4z') + p('m', 'M20 27v3') + p('n', 'M15.3 15.5c.2-2.3 1.6-3.9 3.7-4.3'),
  'depreciation-calculator': box('a', 7, 9, 5, 21) + box('b', 14, 15, 5, 15) + box('b', 21, 20.5, 5, 9.5) + box('b', 28, 25, 5, 5),
  'discount-calculator': p('m', 'M20 13V7.5') + p('a', 'M18.9 9.4a1.7 1.7 0 0 1 2.2 0l7 6c.6.5.9 1.2.900 2V28a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V17.4c0-.8.3-1.5.9-2z') + dot('k', 20, 14.3, 1.7) + p('n', 'm24 18.7-8 8') + dot('k', 16.3, 19.8, 1.5) + dot('k', 23.7, 25.6, 1.5),
  'doubling-time-calculator': box('b', 8, 20.5, 9.5, 9.5, 2) + box('a', 22.5, 20.5, 9.5, 9.5, 2) + box('a', 22.5, 9.5, 9.5, 9.5, 2),
  // One day of the month.
  'daily-interest-calculator': box('b', 8, 10.5, 24, 19.5, 2.5) + p('m', 'M14 7.5v5M26 7.5v5') + box('k', 11.5, 17, 4, 4, .8) + box('a', 18, 17, 4, 4, .8) + box('k', 24.5, 17, 4, 4, .8) + box('k', 11.5, 23.5, 4, 4, .8) + box('k', 18, 23.5, 4, 4, .8),
  // What is owned, less what is owed.
  'net-worth-calculator': box('a', 8, 9, 10.5, 14, 1.5) + box('b', 8, 24.2, 10.5, 5.8, 1.2) + box('a', 22, 16, 10.5, 14, 1.5),
  // Once round the year.
  'effective-annual-rate-calculator': p('l', 'M27.7 12.2A10.3 10.3 0 1 0 30.3 19') + p('l', 'M28.3 6.8v5.7h-5.7') + dot('b', 20, 19, 4.3),
  'present-value-calculator': box('b', 25, 9, 7, 21, 1.5) + box('a', 8, 19, 7, 11, 1.5) + p('m', 'M22.5 11.5c-5 0-9 1-11 4M11 11.7v4h4'),
  'profit-margin-calculator': box('b', 9, 17, 22, 13, 1) + p('a', 'M10 9h20l3 7.5c0 2-1.5 3.3-3.3 3.3s-3.2-1.3-3.2-3.1c0 1.8-1.5 3.1-3.3 3.1S20 18.5 20 16.7c0 1.8-1.4 3.1-3.2 3.1s-3.3-1.3-3.3-3.1c0 1.8-1.4 3.1-3.2 3.1S7 18.5 7 16.5z') + box('k', 21.5, 22, 5.5, 8, .6),
  'salary-hike-calculator': box('b', 8, 19, 7.5, 11, 1.5) + p('a', 'M25 7.5 33 16.5h-4V30h-8V16.5h-4z'),
};

/** The slugs that have a drawing, for the test that every calculator has one. */
export const DRAWINGS = DRAWN;
/** A calculator's picture; a worked case under a page takes its parent's. */
export function iconHtml(s: { slug: string; group: Group; under?: string }): string {
  const drawn = DRAWN[s.under ?? s.slug];
  if (!drawn) throw new Error(`icons: ${s.slug} has no drawing in src/kit/icons.ts`);
  return `<span class="ico" data-tone="${toneOf(s)}" aria-hidden="true"><svg viewBox="0 0 40 40">${drawn}<path class="r" d="M6.5 32.2h27"/></svg></span>`;
}
