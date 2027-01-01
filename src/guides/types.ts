/** One guide is one Guide: its words, its tables and its questions, all made when the site is built. No script of a guide is ever sent to a reader. */
import type { Source } from '../kit/types';

/** `head` ends a rupee heading in "(₹)", as every table on the site does; the renderer decides where the sign is printed (`rupeesSaid`). */
export interface GuideTable { caption: string; head: string[]; rows: string[][]; note?: string }
/** The words of a rule as its source prints them, with where they stand (engine/data/guide-rules.json). */
export interface Quoted { words: string; where: string; doc: string; /** The day these words were read, where that is later than the document's. */ read?: string }
/** A plain string is a paragraph, and may hold links made with `to` and `open` (src/guides/kit.ts). */
export type Block = string | { list: string[] } | { /** Steps in order, numbered. */ steps: string[] } | { table: GuideTable } | { quote: Quoted };
export interface Section { id: string; /** Its name in the strip "On this page". */ jump: string; h2: string; blocks: Block[] }

export interface Guide {
  slug: string;
  /** Its short name: the crumbs, the search and the link on a calculator's page. */
  name: string;
  h1: string;
  title: string;
  description: string;
  /** The line under the heading, and the line on its card on the hub. */
  lede: string;
  /** The answer: one paragraph, or two or three short ones, or a lead and bullets (src/kit/summary.ts). */
  summary: string;
  sections: Section[];
  faqs: { q: string; a: string }[];
  /** The calculators it leads to, each of which leads back to it. */
  related: string[];
  sources: Source[];
  /** Other names people type for it. */
  also: string[];
  /** The day it was first published, and the day its rules were last read against their sources. */
  published: string;
  checked: string;
  /** The day its words last changed, where that is later than `checked`: the "Updated" date beside the reviewer, and what a search engine is told. */
  modified?: string;
}
