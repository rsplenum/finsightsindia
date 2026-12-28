/** Months and financial years counted on from a month, for a schedule that has dates. Apart from engine/loan.ts, so that a page whose schedule needs only these
 * does not carry the rest of that file. */
/** Financial year of a calendar month: 2026-04 → '2026-27', 2026-03 → '2025-26'. */
export function fyOf(year: number, month: number): string {
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** Calendar month `k` months after 'YYYY-MM'. */
export function monthAfter(ym: string, k: number): { year: number; month: number } {
  const t = monthIndex(ym) + k;
  return { year: Math.floor(t / 12), month: (t % 12) + 1 };
}

// The names of months, kept once made (PROVE4): a search for the largest loan works the report some hundreds of times,
// and each run named every month of every schedule afresh, a third of its time. Pure: a month's name never changes.
const INDEX = new Map<string, number>(), YM = new Map<number, string>(), FY = new Map<number, string>();
const kept = <K, V>(m: Map<K, V>, k: K, make: () => V) => { let v = m.get(k); if (v === undefined) { if (m.size > 50000) m.clear(); v = make(); m.set(k, v); } return v; };
/** 'YYYY-MM' as months from January of year 0. */
const monthIndex = (ym: string) => kept(INDEX, ym, () => { const [y, m] = ym.split('-').map(Number); return y * 12 + (m - 1); });
/** The month `k` months after 'YYYY-MM', as 'YYYY-MM'. */
export const monthNameAfter = (ym: string, k: number): string => kept(YM, monthIndex(ym) + k, () => { const m = monthAfter(ym, k); return `${m.year}-${String(m.month).padStart(2, '0')}`; });
/** The financial year of the month `k` months after 'YYYY-MM'. */
export const fyAfter = (ym: string, k: number): string => kept(FY, monthIndex(ym) + k, () => { const m = monthAfter(ym, k); return fyOf(m.year, m.month); });
