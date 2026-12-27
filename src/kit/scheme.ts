/** Small parts the government-scheme pages share: the line that names the notified rate, the sources, and an empty answer. */
import type { Result, Spec } from './types';
import { QUARTER, SAVINGS } from '../../engine/schemes/quarter';
import { pct } from './format';

/** "Notified rate for October to December 2026: 7.1%." The rate comes from the data file, never from the page. */
export const notified = (ratePct: number) => `Notified rate for ${QUARTER}: ${pct(ratePct)}.`;

/** Said in place of an answer when the figures cannot make one. */
export const noAnswer = (caseLine: string, problem: string): Result => ({ caseLine, problem, headline: { label: '', value: '' }, figures: [], working: [] });

/** The two things every small-savings page leans on: the rate table with the order that carries it forward, and the scheme's own rules. */
export function postOfficeSources(rules: { name: string; rulesUrl: string }, rulesLabel: string): NonNullable<Spec['sources']> {
  const [table, order] = SAVINGS.quarter.sources;
  return [
    { label: `India Post: interest rates on small savings schemes`, href: table!.url, date: table!.readOn },
    { label: `Department of Posts, SB Order 12/2026: the same rates continue for ${QUARTER} (in Hindi)`, href: order!.url, date: order!.readOn },
    { label: rulesLabel, href: rules.rulesUrl, date: SAVINGS.readOn },
  ];
}

/** One line for "Key assumptions" on every page whose rate is reset each quarter. */
export const oneRate = (scheme: string) =>
  `The Government reviews the ${scheme} rate every quarter. The calculation uses one rate for the full period.`;
