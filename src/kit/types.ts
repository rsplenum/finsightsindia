/** One calculator is one Spec: what it asks, how it answers, and the words around it. The same Spec is run at build time
 * (so the page is complete before any script loads) and in the browser (so it answers as the reader types). */

import type { LocaleConfig } from './locale';

export type Group = 'loans' | 'invest' | 'save' | 'tax' | 'basics';
export type Values = Record<string, number>;

export interface Field {
  id: string;
  label: string;
  kind: 'rupees' | 'percent' | 'years' | 'months' | 'number' | 'date' | 'choice';
  /** 'rupees' is a box of money, in whatever currency the page's locale writes; the name is from the first country built. */
  /** 'date' holds a day as a whole number, the days since 1 January 1970 (src/kit/day.ts): the browser's own date box, with no slider and no − or +. */
  /** `date` only: how a day is written in the box and in a link, and read back. It comes with the box, so only a page with a date carries it. */
  day?: { write: (v: number) => string; read: (typed: string) => number };
  /** `number` only: the word after the box ("years old", "days"). */
  unit?: string;
  value: number;
  min: number;
  max: number;
  /** One press of + or −. */
  step: number;
  /** Ready values one tap away, least first. */
  chips?: number[];
  /** The slider's own reach, least and most, where the one drawn from the ready values would not be a sensible one (a scheme's
   * legal limit, a figure with no ready values). The box still takes anything from `min` to `max`. See `track` in render.ts. */
  slide?: [number, number];
  /** `choice` only. */
  options?: { value: number; label: string }[];
  /** One short line under the box, only where the label cannot carry it. Where what it says turns on the other boxes, it is worked from them. */
  hint?: string | ((v: Values) => string);
  /** A line under the box that follows the figures: a legal limit, and whether it was applied. The box keeps what was typed. */
  says?: (v: Values) => { text: string; applied?: boolean };
  /** A few words after the hint that open "More options" on a longer way of answering this box: what they say, and the box they set. */
  opens?: { label: string; set: Values };
  /** On a desk this box shares its row with the next box so marked, so a page of four or more boxes still fits one laptop screen. */
  half?: boolean;
  /** On a desk, a box that is seldom used and stands on a page of many: no slider, and where it has a whole row its name and its box share one line. */
  slim?: boolean | 'list';
  /** What stands beside the box's name in place of the amount in words, where a figure needs its date ("IBJA, 24 Dec 2026"). `undefined` leaves the words. */
  stamp?: (v: number) => string | undefined;
  /** A short box of a small grid: boxes so marked that follow one another stand side by side, a line for each `row` under one line of headings (`col`), or a single line with
   * each box's own name over it where there is no `row`. No slider, no − or + and no ready values; `label` stays whole for a reader who listens. */
  cell?: { row?: string; col?: string };
  /** `number` only, straight after a grid: how many of its lines are in use, as buttons that bring out the next line and put the last away. A name for each line past `min`. */
  adds?: string[];
  /** Kept under one closed "More options" until the reader opens it. */
  more?: boolean;
  /** Shown only while this holds for the figures in the boxes, so a question the earlier answers do not call for is put away.
   * The box keeps its figure while it is away. */
  when?: (v: Values) => boolean;
  /** How a figure that is not an amount is read back beside the box's name and on its ready values: 2015 as "2015-16". */
  read?: (v: number) => string;
  /** `choice` only: words a link may carry in place of the number, in small letters ("pune" for the eight cities). */
  words?: Record<string, number>;
}

export interface Line { op?: '+' | '−' | '×' | '÷' | '='; label: string; value: string; note?: string }

export interface Result {
  /** The inputs said back in one line, so the answer is never a figure without its case. */
  caseLine: string;
  /** `brief` is the label again in three words or so, for the thin bar that follows the reader down a phone. */
  headline: { label: string; value: string; unit?: string; brief?: string };
  figures: { label: string; value: string; tone?: 'good' | 'bad' }[];
  /** Parts of one whole, drawn to scale. */
  split?: { label: string; value: number; shown: string }[];
  /** One plain sentence on what the figures mean for the decision: 98 characters at most, whatever the figures, so a phone shows it whole. */
  insight?: string;
  /** The sum laid out as on paper: each block ends in the line it works out. */
  working: { title: string; lines: Line[] }[];
  /** Year by year, for the chart and the table. `parts` are stacked; their order matches `split` where both exist. */
  years?: { head: string[]; rows: { label: string; cells: string[]; parts: number[] }[]; partLabels: string[]; foot?: string[];
    /** The chart's name where "Year by year" would leave something out: "Year by year, with the hike". */
    title?: string;
    /** How the table's money adds up, so a check can cast every row as it is printed: each year the `balance` column is the
     * year before's, plus the `plus` columns, less the `minus` columns. Columns count from the first figure column (0);
     * `open` is the balance before the first row. A table that only compares (two plans side by side) has none. */
    ledger?: { balance: number; plus?: number[]; minus?: number[]; open: string };
    /** One year the chart points out, with the words that say why: the year the money runs out. Left unset, a balance that
     * rises and then falls has its highest year pointed out. `row` counts from 0. */
    mark?: { row: number; note: string; tone?: 'bad' } };
  /** The chart of a page with no years in it: lengths side by side, in the chart's place. */
  bars?: { title: string; rows: { name: string; value: number; shown: string; lit?: boolean; /** How much of `value` is the second part of `key`, drawn at the bar's end. */ of?: number }[]; key?: [string, string]; scale?: Scale;
    /** A short ledger under the bars, so a page with two or three of them still says something of use in the room beside its answer. */
    ledger?: { title: string; rows: { name: string; shown: string; total?: boolean }[] } };
  /** Three or four short facts under the boxes: a scheme's fixed terms, or what the page has assumed for the reader. */
  facts?: { title: string; rows: [string, string][] };
  /** Said in place of an answer when the figures cannot make one. */
  problem?: string;
}

/** The reader's figure on a line up to the figure that would change the answer: deductions entered, and the deductions at which the old regime
 * becomes cheaper. With no `to.value` there is no such figure, and `to.shown` says so. */
/** `end` is where the line stops, for a gauge with a fixed reach (a DSCR from 0 to 2.5×); without it the line ends at the larger of the two. */
export interface Scale { title: string; end?: number; at: { name: string; value: number; shown: string }; to: { name: string; value?: number; shown: string } }

/** A table of ready cases, worked from the reader's own figures: each row changes one of them (`set` holds only what the
 * row changes) and leaves the rest as they stand, so the row and the answer it leads to always agree. With `href` a row's
 * first cell is a link to that case's own page instead, and the row is a fixed case that the reader's figures do not move.
 * `sets` is for a table that is two figures crossed (loan by tenure): what a tap on each figure cell sets, first figure first.
 * `bar` is the figure column drawn as a rail under its amounts, counted from 0 (the last where it is left out, none at -1). */
export interface QuickTable { caption: string; head: string[]; rows: { cells: string[]; set?: Values; sets?: (Values | undefined)[]; href?: string }[]; note?: string; bar?: number }

/** A document a page rests on, and the day it was last read. */
export interface Source { label: string; href: string; date: string }

export interface Spec {
  slug: string;
  group: Group;
  /** Short name for menus and cards: "EMI", "SIP". */
  name: string;
  h1: string;
  /** One line under the heading. */
  lede: string;
  fields: Field[];
  compute(v: Values): Result;
  /** Page title and description, written from the worked default case. */
  title(r: Result): string;
  description(r: Result): string;
  /** A table of ready cases around the figures in the boxes; a tap on a row sets the one figure that row changes. */
  quick?(v: Values): QuickTable;
  /** A block under the calculator for a case that falls short of what the reader asked, worked from the boxes; HTML of our own making, or nothing
   * where there is no gap to close. */
  gap?(v: Values): string;
  /** "Key assumptions": what the sum takes as given, one short line each. */
  conventions: string[];
  /** Law or rules this page leans on; empty when it is arithmetic alone. */
  sources?: Source[];
  /** The day this page's figures and words were checked, where it is later than the whole site's (`SITE.checked`). */
  checked?: string;
  related: string[];
  /** What else moves when the reader sets a box: a ready case that fills several boxes, and falls to "Own" once one of them is changed. */
  follow?: (v: Values, id: string, byHand?: boolean) => Values | undefined;
  /** One line under "Formula and calculation" for the reader who needs more than this page does, and where that is. */
  aside?: { says: string; does: string; href: string };
  /** The line on the home page's board and the family page, from the default case. It reads "case: answer" ("₹50 lakh at
   * 8.5% over 20 years: ₹43,392 a month"): the board parts it at the colon into two columns, so each half must stand alone
   * and fit one line of a 360 px phone. */
  card(r: Result): string;
  /** The slug of the page this one sits under: one worked case of the parent's sum, with its own words. It is listed on
   * its parent and in the site map, not on the home page or the family's hub. */
  under?: string;
  /** Order inside its family, most asked first (1, 2, 3); pages without one follow by name. */
  rank?: number;
  /** Set while a rate or rule on the page is not yet read from its primary source: says what is missing. A held page is
   * not built, so nothing unverified can go live. */
  hold?: string;
  /** The country whose money the page writes (its sign, commas, short forms and words). Left unset on every India page:
   * the shared frame then uses `IN_LOCALE` (src/kit/locale.ts). */
  locale?: LocaleConfig;
}

/** Each family has one hub page: its address, its heading, and what the family answers. */
export const GROUPS: Record<Group, { name: string; blurb: string; hub: string; h1: string; intro: string }> = {
  loans: { name: 'Loans', blurb: 'EMI, total interest, eligibility and prepayment savings.', hub: 'loan-calculators', h1: 'Loan calculators',
    intro: 'Calculate the EMI on any loan, the total interest you will pay, how much you can borrow, and how much you save by prepaying or switching lenders. Every calculator shows the year-by-year schedule and the formula behind it.' },
  invest: { name: 'Investing', blurb: 'SIP, lump sum, SWP and goal planning.', hub: 'investment-calculators', h1: 'Investment calculators',
    intro: 'Estimate the future value of a SIP or lump sum, the monthly investment needed for a goal, and how long a retirement corpus lasts. You choose the expected return. Market returns are not guaranteed, so test a lower rate as well.' },
  save: { name: 'Deposits and schemes', blurb: 'FD, RD, PPF, EPF, NPS and post office schemes.', hub: 'savings-scheme-calculators', h1: 'Deposit and savings scheme calculators',
    intro: 'Calculate the maturity value and interest on bank deposits, post office schemes, PPF, EPF and NPS. Each calculator follows the official rules of its scheme, starts from the current rate and links to the source.' },
  tax: { name: 'Tax and salary', blurb: 'Income tax, in-hand salary, HRA and capital gains.', hub: 'tax-calculators', h1: 'Income tax and salary calculators',
    intro: 'Calculate your income tax under both regimes, your monthly in-hand salary from CTC, your HRA exemption, and the tax on selling shares, property, gold or debt funds. Rates are for tax year 2026-27, taken from the Finance Bill and the Income Tax Department.' },
  basics: { name: 'Money basics', blurb: 'Interest, inflation, CAGR, GST and percentages.', hub: 'money-basics-calculators', h1: 'Money basics calculators',
    intro: 'Quick calculators for everyday money questions: simple and compound interest, CAGR, inflation, present value, GST, discounts, profit margin and percentages. Each one shows the formula and a step-by-step calculation.' },
};
