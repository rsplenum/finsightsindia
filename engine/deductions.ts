/**
 * Old-regime deductions, section by section, each held to its limit in the Income-tax Act, 2025 (engine/data/old-regime-deductions.json).
 * What was entered is always kept beside what the law allows, so a page can say that a limit was applied and never drop a figure unseen.
 * Health insurance has two limits, one for the taxpayer's own family and one for parents, and each rises where a person insured in it is 60 or
 * more; room left in one is never lent to the other. What has no limit here (exempt HRA, a donation) passes whole. Pure, no screen code.
 */
import { health as HEALTH, homeInterest as HOME, nps as NPS, savings as SAVINGS } from './data/old-regime-deductions.json';

export const LIMITS = { savings: SAVINGS, nps: NPS, health: HEALTH.below60, healthSenior: HEALTH.senior, homeInterest: HOME };
export type Section = 'savings' | 'nps' | 'health' | 'parents' | 'homeInterest' | 'rest';
export interface Claims extends Record<Section, number> {
  /** The taxpayer or the spouse is 60 or more; a parent is 60 or more. */
  selfSenior: boolean; parentsSenior: boolean;
}
export interface Claim { section: Section; entered: number; /** None where no limit is applied here. */ limit?: number; allowed: number }

export const limitOf = (s: Section, x: Pick<Claims, 'selfSenior' | 'parentsSenior'>): number | undefined =>
  s === 'savings' ? SAVINGS : s === 'nps' ? NPS : s === 'homeInterest' ? HOME : s === 'rest' ? undefined : (s === 'health' ? x.selfSenior : x.parentsSenior) ? HEALTH.senior : HEALTH.below60;
export const SECTIONS: Section[] = ['savings', 'nps', 'health', 'parents', 'homeInterest', 'rest'];
export function claimsOf(x: Claims): { claims: Claim[]; entered: number; allowed: number } {
  const claims = SECTIONS.map((section) => { const entered = Math.max(0, x[section]), limit = limitOf(section, x); return { section, entered, limit, allowed: Math.min(entered, limit ?? Infinity) }; });
  return { claims, entered: claims.reduce((a, c) => a + c.entered, 0), allowed: claims.reduce((a, c) => a + c.allowed, 0) };
}
