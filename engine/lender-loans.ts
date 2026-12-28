/** Three small sums the lender pages share: a lender's fee, which may be a share of the loan held between a least and a most, by loan size; the GST on it, worked as
 * the APR page works it; and the monthly income an EMI calls for. Pure, no screen code, and no lender's figure is written here. */

/** One step of a schedule of charges, for loans up to `upTo` (the last has none): a flat amount, or a share of the loan held between `min` and `max`. Before tax. */
export interface FeeBand { upTo?: number; pct?: number; flat?: number; min?: number; max?: number }
/** The fee on a loan, to the rupee; nothing where the schedule is empty. */
export function lenderFee(bands: FeeBand[], loan: number): number {
  const b = bands.find((x) => x.upTo === undefined || loan <= x.upTo);
  if (!b || !(loan > 0)) return 0;
  return Math.round(b.flat ?? Math.min(b.max ?? Infinity, Math.max(b.min ?? 0, (loan * (b.pct ?? 0)) / 100)));
}
/** GST on a lender's fee, per cent of the fee: a stated assumption on every page that uses it. The one place it is written. */
export const FEE_GST_PCT = 18;
/** A fee and the GST on it, each to the rupee. */
export const feeWithGst = (fee: number, gstPct: number) => { const gst = Math.round((fee * gstPct) / 100); return { fee, gst, total: fee + gst }; };
/** The least monthly income that keeps one EMI within `sharePct` of it, to the rupee above. */
export const incomeFor = (emi: number, sharePct: number) => Math.ceil((emi * 100) / sharePct - 1e-9);
