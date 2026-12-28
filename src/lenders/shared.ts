/** What the lender pages share. A lender page is its parent calculator's own sum, opened at what one lender publishes: its rate, its share of the gold, its
 * fee. A page's script holds no list of lenders: its own lender's few figures are written into its HTML (`Brief`), and the table of other lenders is in the
 * HTML too, where only the column of EMIs is worked again as the boxes change (`Spec.peers`). */
import type { Field, Spec, Values } from '../kit/types';
import { feeWithGst, lenderFee, type FeeBand } from '../../engine/lender-loans';
import { rs } from '../kit/format';

export interface Brief {
  slug: string; under: string; short: string;
  /** The page's opening figures, box by box, where they are the lender's own. */
  set: Values;
  /** How far a box may go at this lender (a longer tenure), and its ready values. */
  max?: Values; chips?: Record<string, number[]>;
  fees: FeeBand[];
  /** GST on the fee, per cent, and whether the published fee has it in it already. */
  gst: number; gstIn?: boolean;
  hints?: Record<string, string>;
  /** Gold: the lender's own limits by loan size; and what its rate and its limit become with each way of repaying. */
  bands?: { upTo?: number; pct: number }[]; ways?: Values[];
  /** The summary's two fixed ends. What stands between them is worked from the boxes. */
  before: string; after: string;
}
/** The parts of a page its script runs. The words around them are added when the site is built (src/lenders/pages.ts). */
export type Core = Pick<Spec, 'slug' | 'under' | 'group' | 'fields' | 'compute' | 'capsule' | 'quick' | 'follow' | 'peers'>;

export const opened = (fields: Field[], b: Brief): Field[] => fields.map((f) => ({ ...f, value: b.set[f.id] ?? f.value, max: b.max?.[f.id] ?? f.max, chips: b.chips?.[f.id] ?? f.chips, hint: b.hints?.[f.id] ?? f.hint, ...(f.id === 'fee' ? { label: `Processing fee, ${b.gstIn ? 'with' : 'before'} GST` } : {}) }));
/** What the lender takes, in rupees. The fee box opens at the lender's own charge, which goes by the size of the loan; once a reader sets another, theirs is used. */
export function chargeOf(b: Brief, loan: number, feePct: number) {
  const fee = feePct === (b.set.fee ?? 0) ? lenderFee(b.fees, loan) : Math.round((loan * feePct) / 100);
  return { ...feeWithGst(fee, b.gstIn ? 0 : b.gst), gstPct: b.gst, gstIn: b.gstIn };
}
export const NONE = 'Not offered';
export const plain = (n: number) => rs(n).slice(1);
