/**
 * The loan pages, pressed as a reader would press them: every page must give a clean answer, or say plainly why it cannot,
 * for any figures its boxes allow. Each page is run at its opening case, with every box at its least and at its most, each
 * box alone at its least and its most, and at 300 mixed cases from each of five seeds (every seed is run, not one).
 * A clean answer shows no NaN, undefined or Infinity and no negative rupee figure; its parts are never negative.
 */
import { describe, expect, it } from 'vitest';
import type { Field, Result, Spec, Values } from '../src/kit/types';
import eligibility from '../src/calculators/home-loan-eligibility-calculator';
import home from '../src/calculators/home-loan-emi-calculator';
import car from '../src/calculators/car-loan-emi-calculator';
import personal from '../src/calculators/personal-loan-emi-calculator';
import education from '../src/calculators/education-loan-emi-calculator';
import flat from '../src/calculators/flat-vs-reducing-rate-calculator';
import amount from '../src/calculators/loan-amount-calculator';
import transfer from '../src/calculators/loan-balance-transfer-calculator';
import prepay from '../src/calculators/prepay-or-invest-calculator';
import card from '../src/calculators/credit-card-interest-calculator';

const SPECS: Spec[] = [eligibility, home, car, personal, education, flat, amount, transfer, prepay, card];
const BAD = ['NaN', 'undefined', 'Infinity', '₹-', '−₹', '-₹', '[object', 'null'];

/** A small seeded generator (mulberry32), so a failing case can be found again. */
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const places = (step: number) => (String(step).split('.')[1] ?? '').length;
/** A value the box would hold: on a step from its least, as the + button gives, or a choice's own value. */
const pick = (f: Field, u: number): number => {
  if (f.kind === 'choice') return f.options![Math.floor(u * f.options!.length)]!.value;
  // Skewed to the low end, where most real cases are, but reaching the top.
  const x = f.min + (f.max - f.min) * Math.pow(u, 3);
  return Math.min(f.max, Math.max(f.min, +(Math.round(x / f.step) * f.step).toFixed(Math.max(places(f.step), 2))));
};
const text = (r: Result): string => JSON.stringify(r);
const faults = (s: Spec, v: Values): string[] => {
  const out: string[] = [], at = `${s.slug} ${JSON.stringify(v)}`;
  let r: Result;
  try { r = s.compute(v); } catch (e) { return [`${at}: threw ${String(e)}`]; }
  const t = text(r);
  for (const b of BAD) if (t.includes(b)) out.push(`${at}: shows "${b}"`);
  if (r.problem) { if (r.problem.length < 20) out.push(`${at}: a problem with no words`); return out; }
  if (!r.headline.value || !r.headline.label) out.push(`${at}: no headline`);
  if (r.figures.length < 2 || r.figures.length > 4) out.push(`${at}: ${r.figures.length} figures`);
  if (r.split?.some((p) => !(p.value >= 0))) out.push(`${at}: a negative part of the whole`);
  if (r.years?.rows.some((row) => row.parts.some((p) => !(p >= 0)))) out.push(`${at}: a negative part in a year`);
  if (r.years?.rows.some((row) => row.cells.length !== r.years!.head.length - 1)) out.push(`${at}: a year row that does not fit its heading`);
  if (!r.working.length || r.working.some((b) => !b.lines.length)) out.push(`${at}: no working`);
  return out;
};

describe('every loan page answers cleanly across its boxes', () => {
  for (const s of SPECS) {
    it(s.slug, () => {
      const open: Values = Object.fromEntries(s.fields.map((f) => [f.id, f.value]));
      const cases: Values[] = [open];
      const low = (f: Field) => (f.kind === 'choice' ? f.options![0]!.value : f.min), high = (f: Field) => (f.kind === 'choice' ? f.options!.at(-1)!.value : f.max);
      cases.push(Object.fromEntries(s.fields.map((f) => [f.id, low(f)])), Object.fromEntries(s.fields.map((f) => [f.id, high(f)])));
      for (const f of s.fields) cases.push({ ...open, [f.id]: low(f) }, { ...open, [f.id]: high(f) });
      for (const seed of [1, 2, 3, 4, 5]) {
        const next = rng(seed * 7919 + s.slug.length);
        for (let k = 0; k < 300; k++) cases.push(Object.fromEntries(s.fields.map((f) => [f.id, next() < 0.35 ? f.value : pick(f, next())])));
      }
      const bad = cases.flatMap((v) => faults(s, v));
      expect(bad.slice(0, 8)).toEqual([]);
    });
  }
});

describe('every loan page opens on a whole answer', () => {
  for (const s of SPECS) {
    it(s.slug, () => {
      const v: Values = Object.fromEntries(s.fields.map((f) => [f.id, f.value])), r = s.compute(v);
      expect(r.problem).toBeUndefined();
      const title = s.title(r), description = s.description(r), capsule = s.capsule(r, v), words = capsule.split(/\s+/).length;
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeLessThanOrEqual(155);
      expect(words).toBeGreaterThanOrEqual(40);
      expect(words).toBeLessThanOrEqual(60);
      for (const t of [title, description, capsule, s.card(r), JSON.stringify(s.sections), s.conventions.join(' ')]) for (const b of [...BAD, '—', '!']) expect(t.includes(b), `${s.slug}: "${b}" in "${t.slice(0, 60)}"`).toBe(false);
      expect(s.group).toBe('loans');
      expect(s.fields.filter((f) => !f.more).length).toBeLessThanOrEqual(4);
      const q = s.quick!(v);
      expect(q.rows.length).toBeGreaterThanOrEqual(4);
      expect(q.rows.length).toBeLessThanOrEqual(7);
      // A tapped row loads a case the page can answer, within its boxes.
      for (const row of q.rows) {
        for (const [id, val] of Object.entries(row.set ?? {})) {
          const f = s.fields.find((x) => x.id === id)!;
          expect(f, `${s.slug}: a row sets "${id}", which is no box`).toBeDefined();
          if (f.kind !== 'choice') expect(val >= f.min && val <= f.max, `${s.slug}: ${id}=${val} is outside its box`).toBe(true);
        }
        expect(s.compute({ ...v, ...row.set }).problem, `${s.slug}: row ${row.cells[0]}`).toBeUndefined();
        expect(row.cells.length).toBe(q.head.length);
      }
      // Every related page and every page linked in the words exists: one of these, or a page already on the site.
      const known = [...SPECS.map((x) => x.slug), 'emi-calculator', 'loan-prepayment-calculator', 'sip-calculator', 'step-up-sip-calculator', 'sip-goal-calculator', 'lumpsum-calculator', 'swp-calculator', 'fd-calculator', 'rd-calculator', 'cagr-calculator', 'compound-interest-calculator', 'simple-interest-calculator', 'inflation-calculator'];
      for (const slug of [...s.related, ...[...JSON.stringify(s.sections).matchAll(/href=\\"\/([a-z0-9-]+)\/\\"/g)].map((m) => m[1]!)]) expect(known, `${s.slug} links to ${slug}`).toContain(slug);
    });
  }
});
