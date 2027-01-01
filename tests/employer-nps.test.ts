/** What an employer's NPS contribution saves, against sums done on paper from the slabs of FY 2026-27: 30% above ₹24 lakh in the new regime, 30% above ₹10 lakh in the old,
 * 4% cess, and 10% surcharge between ₹50 lakh and ₹1 crore of taxable income. The limits are section 124 (10%, or 14%) and section 17(1)(h) (₹7,50,000) of the Income-tax Act, 2025. */
import { describe, expect, it } from 'vitest';
import { employerNps, nilWithNps, npsPct } from '../engine/employer-nps';

describe('an employer\'s NPS contribution', () => {
  it('is deducted up to 14% of basic pay in the new regime for everyone, and in the old up to 10%, or 14% for government staff', () => {
    expect([npsPct('new'), npsPct('new', 'government'), npsPct('old'), npsPct('old', 'government')]).toEqual([14, 14, 10, 14]);
  });
  it('₹30 lakh, basic at half: ₹2.1 lakh at 31.2% in the new regime, ₹1.5 lakh at 31.2% in the old', () => {
    const a = employerNps({ salary: 3e6, basicPct: 50, regime: 'new' }), b = employerNps({ salary: 3e6, basicPct: 50, regime: 'old' });
    expect([a.basic, a.nps, a.saved, a.lessInHand, a.excess]).toEqual([1500000, 210000, 65520, 144480, 0]); expect([b.nps, b.saved]).toEqual([150000, 46800]);
  });
  it('₹1 crore: the surcharge is saved too, ₹7 lakh × 30% × 1.10 × 1.04', () => { expect(employerNps({ salary: 1e7, basicPct: 50, regime: 'new' }).saved).toBe(240240); });
  it('above ₹7.5 lakh from the employer, only what is left of the deduction saves tax', () => {
    // ₹6 lakh of provident fund and ₹7 lakh of NPS is ₹5.5 lakh over, so ₹1.5 lakh of the ₹7 lakh still reduces the salary taxed: ₹1.5 lakh × 34.32%.
    const x = employerNps({ salary: 1e7, basicPct: 50, regime: 'new', otherFunds: 600000 }); expect([x.excess, x.saved]).toEqual([550000, 51480]);
    // Funds of ₹8 lakh are over the limit by themselves, so the NPS adds as much to the salary taxed as it takes off.
    const y = employerNps({ salary: 6e6, basicPct: 50, regime: 'new', otherFunds: 800000 }); expect([y.excess, y.saved]).toEqual([470000, 0]);
  });
  it('saves nothing where there is no tax, and brings the tax to nil up to ₹12.75 lakh ÷ (1 − 14% of the basic share)', () => {
    expect(employerNps({ salary: 1.2e6, basicPct: 50, regime: 'new' }).saved).toBe(0);
    for (const basic of [40, 50]) expect(nilWithNps(basic)).toBe(Math.floor(1275000 / (1 - 0.14 * (basic / 100)) / 1000) * 1000);
  });
});
