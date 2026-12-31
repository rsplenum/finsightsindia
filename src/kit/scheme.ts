/** Small parts the government-scheme pages share: the line that names the notified rate, the sources, and an empty answer. */
import type { Result, Spec } from './types';
import { QUARTER, SAVINGS } from '../../engine/schemes/quarter';
import { pct } from './format';

/** "Notified rate for January to March 2027: 7.1%." The rate comes from the data file, never from the page. */
export const notified = (ratePct: number) => `Notified rate for ${QUARTER}: ${pct(ratePct)}.`;

/** Said in place of an answer when the figures cannot make one. */
export const noAnswer = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });

/** Where a small-savings rate was read: the Finance Ministry's memorandum for the quarter, and India Post's table of the rates it keeps. */
export function rateSources(): NonNullable<Spec['sources']> {
  const [memo, table] = SAVINGS.quarter.sources;
  return [
    { label: `${memo!.what}: rates for ${SAVINGS.quarter.full}`, href: memo!.url, date: memo!.readOn },
    { label: 'India Post: interest rates on small savings schemes', href: table!.url, date: table!.readOn },
  ];
}
/** The two things every scheme page leans on: the notified rate, and the scheme's own rules. */
export const postOfficeSources = (rules: { name: string; rulesUrl: string }, rulesLabel: string): NonNullable<Spec['sources']> =>
  [...rateSources(), { label: rulesLabel, href: rules.rulesUrl, date: SAVINGS.rulesReadOn }];
/** The day the rates were last read, for the "Checked" line of every page that opens at one. */
export const RATES_READ: string = SAVINGS.readOn;

/** One line for "Key assumptions" on every page whose rate is reset each quarter. */
export const oneRate = (scheme: string) =>
  `The Government reviews the ${scheme} rate every quarter. The calculation uses one rate for the full period.`;
