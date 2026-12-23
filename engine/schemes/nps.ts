/** The National Pension System: it grows like a mutual fund, so it is `grow` from everyday.ts with the exit rule added. */
import NPS_DATA from '../data/nps.json';
import { grow, type Growth } from '../everyday';
import { rupee } from '../schemes';

export { NPS_DATA };

export type NpsSector = keyof typeof NPS_DATA.sectors;
export interface NpsExit {
  /** The share that must buy a pension by rule: 0 when the whole amount may be taken. */
  mustPct: number;
  /** The share used: the reader's choice, or the rule's share when that is higher. */
  usedPct: number;
  annuity: number;
  lumpSum: number;
  pensionMonth: number;
  /** True when the money is small enough for the rule to let all of it be taken at once. */
  wholeAllowed: boolean;
}

/** What the NPS exit rule does to the money at 60: the part that buys a pension, the part paid out, and the pension a month. */
export function npsExit(corpus: number, chosenPct: number, annuityRatePct: number, sector: NpsSector = 'other'): NpsExit {
  const rule = NPS_DATA.sectors[sector];
  const wholeAllowed = corpus <= rule.wholeLumpSumUpTo;
  const mustPct = wholeAllowed ? 0 : rule.minAnnuityPct;
  const usedPct = Math.min(100, Math.max(chosenPct, mustPct));
  const annuity = rupee((corpus * usedPct) / 100);
  return { mustPct, usedPct, annuity, lumpSum: rupee(corpus) - annuity, pensionMonth: rupee((annuity * annuityRatePct) / 1200), wholeAllowed };
}

/** NPS while it grows: a monthly contribution, rising each year, at one steady return. This is `grow`, unchanged. */
export function npsGrowth(monthly: number, annualPct: number, years: number, risePct = 0): Growth {
  return grow({ monthly, annualPct, years, stepUpPct: risePct });
}
