/**
 * The yearly rate, charged monthly on what is still owed, at which `payment` a month for `months` repays `amount`: found by
 * halving between 0 and 100% a month until the present value of the payments is the amount. Undefined when the payments
 * add up to less than the amount, or no rate in that range fits.
 */
export function rateFromPayment(x: { amount: number; payment: number; months: number }): number | undefined {
  const { amount: P, payment: A, months: n } = x;
  if (![P, A, n].every(Number.isFinite) || !(P > 0) || !(A > 0) || !(n >= 1) || A * n < P - 1e-6) return undefined;
  const pv = (i: number) => (i === 0 ? A * n : (A * (1 - Math.pow(1 + i, -n))) / i);
  let lo = 0, hi = 1;
  if (pv(hi) > P) return undefined;
  for (let k = 0; k < 200 && hi - lo > 1e-15; k++) { const mid = (lo + hi) / 2; if (pv(mid) > P) lo = mid; else hi = mid; }
  return ((lo + hi) / 2) * 1200;
}
