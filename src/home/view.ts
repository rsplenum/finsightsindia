/** How the home page reads a calculator's own `Result`: the hero's worked sum, the address that carries a case
 * to its calculator, and a card line parted into its case and its answer. The build and the browser both run this file, so
 * the page as built and the page after a figure is typed are drawn from the same code. It works no sum of its own. */
import type { Lead } from '../kit/chain';
import type { Line, Result, Spec, Values } from '../kit/types';

const round2 = (x: number) => Math.round(x * 100) / 100;

export interface View {
  caseLine: string; head: string; value: string; unit: string;
  /** Said in place of an answer when the figures cannot make one. */
  problem?: string;
  /** The parts of the whole, each with its share of the bar. */
  mix: { label: string; shown: string; share: number }[];
  /** The part of the working that ends in the headline's own figure. */
  lines: Line[];
}

/** The part of the working that ends in the headline's own figure; failing that, the first part. */
const block = (r: Result) => r.working.find((b) => b.lines.some((l) => l.op === '=' && l.label === r.headline.label)) ?? r.working[0];

export function view(r: Result): View {
  const whole = (r.split ?? []).reduce((a, p) => a + p.value, 0);
  return {
    caseLine: r.caseLine, head: r.headline.label, value: r.headline.value, unit: r.headline.unit ?? '', problem: r.problem,
    mix: (r.split ?? []).map((p) => ({ label: p.label.replace(/^Set aside for you: /, ''), shown: p.shown, share: round2((p.value / whole) * 100) })),
    lines: block(r)?.lines ?? [],
  };
}

export const defaultsOf = (s: Spec): Values => Object.fromEntries(s.fields.map((f) => [f.id, f.value]));

/** The calculator's address, and beside it the figures that differ from its opening case, as the calculator's own link carries them. */
export function link(s: Spec, v: Values): Lead {
  const q = new URLSearchParams();
  for (const f of s.fields) if (v[f.id] !== undefined && v[f.id] !== f.value) q.set(f.id, String(v[f.id]));
  return [`/${s.slug}/`, q.toString()];
}

/** A calculator's card line, "case: answer", as its two halves. */
export function parted(line: string): { eg: string; answer: string } {
  const at = line.indexOf(': ');
  if (at < 1) return { eg: '', answer: line };
  return { eg: line.slice(0, at), answer: line.charAt(at + 2).toUpperCase() + line.slice(at + 3) };
}
