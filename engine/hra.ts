/**
 * House rent allowance: the part of it that is not taxed, for one tax year.
 * Every percentage and the list of cities is read from `data/hra.json`, where each has its source; nothing here is typed in.
 *
 * The rule (rule 279 of the Income-tax Rules, 2026): the part not taxed is the least of three amounts,
 *   1. the allowance received;
 *   2. the rent paid, less one-tenth of salary;
 *   3. 50% of salary where the job is in one of eight named cities, 40% anywhere else.
 * "Salary" is basic pay with dearness allowance where the terms of employment provide for it, and no other allowance.
 * What is left of the allowance is taxed as salary.
 *
 * Whole rupees: each figure typed is taken to the rupee and each limit is worked to the rupee, so the exempt part and the
 * taxed part add to the allowance exactly. The year is worked as one period: the same salary, allowance, rent and city
 * for all of it. Pure, no DOM.
 */
import DATA from './data/hra.json';

export interface HraIn { /** Basic pay and the dearness allowance that counts, for the year. */ salary: number; received: number; rent: number; namedCity: boolean }
export type HraLimit = 'received' | 'rent' | 'city';
export interface HraOut {
  salary: number; received: number; rent: number;
  /** One-tenth of salary, and the rent above it (nothing where the rent is not above it). */
  tenth: number; rentOver: number;
  cityPct: number; cityLimit: number;
  exempt: number; taxable: number;
  /** The limit that sets the exempt part: the lowest of the three; where two are level, the first in the rule's order. */
  limit: HraLimit;
  /** Every limit that stands at the lowest figure. */
  lowest: HraLimit[];
}

const rupee = (x: number) => Math.max(0, Math.round(x + 1e-9));
export const HRA_CITIES: string[] = DATA.namedCities;
export const cityPct = (namedCity: boolean) => (namedCity ? DATA.namedCitiesPct : DATA.otherPlacesPct);

export function hraExemption(x: HraIn): HraOut {
  const salary = rupee(x.salary), received = rupee(x.received), rent = rupee(x.rent);
  const tenth = rupee((salary * DATA.rentAboveSalaryPct) / 100), rentOver = Math.max(0, rent - tenth);
  const pct = cityPct(x.namedCity), cityLimit = rupee((salary * pct) / 100);
  const exempt = Math.min(received, rentOver, cityLimit);
  const all: [HraLimit, number][] = [['received', received], ['rent', rentOver], ['city', cityLimit]];
  const lowest = all.filter(([, n]) => n === exempt).map(([k]) => k);
  return { salary, received, rent, tenth, rentOver, cityPct: pct, cityLimit, exempt, taxable: received - exempt, limit: lowest[0]!, lowest };
}

/** The least rent at which the whole of what the other two limits allow is exempt: more rent than this lifts nothing. */
export const rentThatFillsIt = (x: Omit<HraIn, 'rent'>): number => {
  const y = hraExemption({ ...x, rent: 0 });
  return Math.min(y.received, y.cityLimit) + y.tenth;
};
