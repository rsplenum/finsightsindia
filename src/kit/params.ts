/** A calculator's figures as a link carries them, read and written in one place.
 *
 * Every box answers to its own name ("?corpus=5000000&monthly=30000"). The plain names below are read as well, on every
 * calculator, so a link can be written without knowing how a page names its boxes: `amount` is the page's first box of
 * money, `rate` its first rate, `years` its length of time in years, `months` the same in months, and the rest are the
 * other words people use for a box ("ctc" for a salary, "basic" for basic pay). A box's own name always wins, and a figure
 * outside what a box takes is held to its limits when it is set (src/kit/client.ts). */
import type { Field, Spec, Values } from './types';

const PLAIN: Record<string, (f: Field) => boolean> = {
  amount: (f) => f.kind === 'rupees',
  rate: (f) => f.kind === 'percent',
};
/** Other words for a box, the likeliest first. */
const ALSO: Record<string, string[]> = {
  amount: ['amount', 'corpus', 'total', 'owed', 'balance', 'price', 'monthly', 'yearly', 'spend', 'premium'],
  principal: ['amount', 'owed', 'balance'], loan: ['amount', 'owed'], deposit: ['amount', 'yearly', 'monthly'],
  rate: ['rate', 'old', 'flat', 'loanRate'], interest: ['rate', 'old', 'flat'],
  sip: ['monthly'], monthly: ['monthly', 'emi', 'pay'], emi: ['emi', 'pay'],
  salary: ['salary', 'ctc', 'wage', 'old'], ctc: ['ctc', 'salary'], basic: ['wage', 'salary'], income: ['salary', 'ctc'],
  price: ['price', 'value', 'cost'], down: ['down'], corpus: ['corpus', 'amount', 'saved'], target: ['target'],
};

/** What the address asks for, box by box. Nothing is guessed: a name the page cannot place is left out. */
export function readParams(search: string, spec: Pick<Spec, 'fields'>): Values {
  const q = new URLSearchParams(search), out: Values = {}, by = new Map(spec.fields.map((f) => [f.id, f]));
  const figure = (f: Field, raw: string): number => {
    const typed = raw.trim().toLowerCase();
    if (typed === '') return NaN;
    if (f.day) return f.day.read(typed);
    return f.words?.[typed] ?? Number(typed.replace(/,/g, ''));
  };
  const put = (f: Field | undefined, x: number) => { if (f && !(f.id in out) && Number.isFinite(x)) out[f.id] = x; };
  for (const f of spec.fields) if (q.has(f.id)) put(f, figure(f, q.get(f.id)!));
  // The boxes a reader sees first are asked before those under "More options".
  const inOrder = [...spec.fields.filter((f) => !f.more), ...spec.fields.filter((f) => f.more)];
  for (const [name, raw] of q) {
    if (by.has(name)) continue;
    if (name === 'years' || name === 'tenure' || name === 'months') {
      const x = Number(raw), inYears = name !== 'months';
      if (raw.trim() === '' || !Number.isFinite(x)) continue;
      const f = inOrder.find((o) => o.kind === (inYears ? 'years' : 'months')) ?? inOrder.find((o) => o.kind === (inYears ? 'months' : 'years'));
      if (f) put(f, f.kind === 'years' ? (inYears ? x : x / 12) : inYears ? x * 12 : x);
      continue;
    }
    const f = (ALSO[name] ?? []).map((id) => by.get(id)).find(Boolean) ?? (PLAIN[name] ? inOrder.find(PLAIN[name]!) : undefined);
    if (f) put(f, figure(f, raw));
  }
  return out;
}

/** The figures as a link writes them. The address bar carries only what differs from the opening case. A copied link and a
 * link to another calculator carry every main box as well: an opening rate moves when a new one is announced, and a case
 * sent today should still open as it was sent. */
export function writeParams(spec: Pick<Spec, 'fields'>, v: Values, whole = false): string {
  const q = new URLSearchParams();
  for (const f of spec.fields) if (v[f.id] !== f.value || (whole && !f.more && (!f.when || f.when(v)))) q.set(f.id, f.day ? f.day.write(v[f.id]!) : String(v[f.id]));
  return q.toString();
}
