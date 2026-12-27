/** Where a figure stands on a scale of equal steps, as a percent of the whole. */
export function place(x: number, stops: number[]): number {
  const n = stops.length - 1;
  for (let i = 0; i < n; i++) if (x <= stops[i + 1]! || i === n - 1) return ((i + Math.min(1, Math.max(0, (x - stops[i]!) / (stops[i + 1]! - stops[i]!)))) / n) * 100;
  return 100;
}
