/** One calculator is one Spec: what it asks, how it answers, and the words around it. The same Spec is run at build time
 * (so the page is complete before any script loads) and in the browser (so it answers as the reader types). */

export type Group = 'loans' | 'invest' | 'save' | 'tax' | 'basics';
export type Values = Record<string, number>;

export interface Field {
  id: string;
  label: string;
  kind: 'rupees' | 'percent' | 'years' | 'months' | 'number' | 'choice';
  /** `number` only: the word after the box ("years old", "days"). */
  unit?: string;
  value: number;
  min: number;
  max: number;
  /** One press of + or −. */
  step: number;
  /** Ready values one tap away. */
  chips?: number[];
  /** `choice` only. */
  options?: { value: number; label: string }[];
  /** One short line under the box, only where the label cannot carry it. */
  hint?: string;
  /** Kept under one closed "More options" until the reader opens it. */
  more?: boolean;
}

export interface Line { op?: '+' | '−' | '×' | '÷' | '='; label: string; value: string; note?: string }

export interface Result {
  /** The inputs said back in one line, so the answer is never a figure without its case. */
  caseLine: string;
  headline: { label: string; value: string; unit?: string };
  figures: { label: string; value: string; tone?: 'good' | 'bad' }[];
  /** Parts of one whole, drawn to scale. */
  split?: { label: string; value: number; shown: string }[];
  /** One plain sentence on what the figures mean for the decision. */
  insight?: string;
  /** The sum laid out as on paper: each block ends in the line it works out. */
  working: { title: string; lines: Line[] }[];
  /** Year by year, for the chart and the table. `parts` are stacked; their order matches `split` where both exist. */
  years?: { head: string[]; rows: { label: string; cells: string[]; parts: number[] }[]; partLabels: string[]; foot?: string[] };
  /** Said in place of an answer when the figures cannot make one. */
  problem?: string;
}

export interface QuickTable { caption: string; head: string[]; rows: { cells: string[]; set: Values }[]; note?: string }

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
  /** 40 to 60 plain words that answer the search, with the default case's figures. */
  capsule(r: Result, v: Values): string;
  /** A table of ready cases; a tap on a row sets the calculator to it. */
  quick?(): QuickTable;
  /** The explanation: cash first, the term last. HTML allowed in body strings (ours, never the reader's). */
  sections: { h: string; body: string[] }[];
  /** How the sum is worked, each choice stated. */
  conventions: string[];
  /** Law or rules this page leans on; empty when it is arithmetic alone. */
  sources?: { label: string; href: string; date: string }[];
  related: string[];
  /** The line on the home page card, from the default case. */
  card(r: Result): string;
  /** Set while a rate or rule on the page is not yet read from its primary source: says what is missing. A held page is
   * not built, so nothing unverified can go live. */
  hold?: string;
}

export const GROUPS: Record<Group, { name: string; blurb: string }> = {
  loans: { name: 'Loans', blurb: 'What a loan costs each month, in all, and what paying early saves.' },
  invest: { name: 'Investing', blurb: 'What regular investing can grow to, and what a goal needs each month.' },
  save: { name: 'Deposits and schemes', blurb: 'What a bank deposit, a post office scheme or a provident fund pays at the end.' },
  tax: { name: 'Tax and salary', blurb: 'What the tax comes to, and what reaches your account each month.' },
  basics: { name: 'Money basics', blurb: 'Growth rates, interest and rising prices, worked plainly.' },
};
