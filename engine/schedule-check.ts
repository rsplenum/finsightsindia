/**
 * The repayment schedule worked a second way (rule 15, money-maths-checks): closed forms for each kind, worked from the
 * plan alone and never from the schedule's rows, then the schedule's own sums held to them; and the identities every
 * schedule keeps (all paid and prepaid = the loan + all interest; the balance ends at nothing). Rounded figures are held
 * to the exact ones within what rounding can move. Pure, no DOM.
 */
import { count, isSchedule, rateAt, repaymentSchedule, tierBasis, tierTyped, type Plan, type Run, type Schedule, type Tier } from './schedule';

/** a(m): the present value of 1 a period for m periods at q (closed form). */
const ann = (q: number, m: number) => (q === 0 ? m : (1 - Math.pow(1 + q, -m)) / q);

/**
 * A tiered plan's tiers as blocks (UX-19.2), read from the plan alone: which are set (every one but the last, the first
 * or the last), and the worked ones' EMIs as k × surplus, k (the share of the surplus) solved from the blocks' present
 * values: Σ set EMI × v^c × a(q, n) + k × Σ surplus × v^c × a(q, n) + the lump at the end × v^N = the base. With only the
 * last tier worked, k is its EMI. `pv(pay)`: the present value of each tier paying `pay`, and the lump.
 */
export function tierBlocks(p: Plan, base: number, q: number) {
  const tiers = p.tiers as Tier[], T = tiers.length, set = p.tierSet ?? 'every', v = 1 / (1 + q), N = tiers.reduce((a, x) => a + x.count, 0);
  // Which tiers are set, and what a worked one follows, are the plan's reading (engine/schedule.ts), not its maths.
  const isSet = (i: number) => tierTyped(set, i, T, tiers[i]);
  const per = (i: number) => tierBasis(p, i);
  let c = 0;
  const pvOne = tiers.map((x) => { const f = Math.pow(v, c) * ann(q, x.count); c += x.count; return f; });
  const E = (p.endLump ?? 0) * Math.pow(v, N);
  const fixed = tiers.reduce((a, x, i) => a + (isSet(i) ? (x.instalment as number) * pvOne[i] : 0), 0);
  const weights = tiers.reduce((a, _, i) => a + (isSet(i) ? 0 : per(i) * pvOne[i]), 0);
  const k = (base - fixed - E) / weights;
  return { k, isSet, emis: tiers.map((x, i) => (isSet(i) ? (x.instalment as number) : k * per(i))), pv: (pay: number[]) => pay.reduce((a, e, i) => a + e * pvOne[i], 0) + E };
}

/** Closed forms for a plan with no prepayment and no rate change, exact: the base, the level kinds' first instalment, and
 * the interest over the whole loan; for a tiered plan, its k and each tier's EMI. */
export function closedForm(p: Plan): { base: number; first?: number; interest: number; tierK?: number; tierEmis?: number[] } {
  const r = (p.ratePct as number) / 1200, H = p.holidayMonths as number, every = p.every as number, n = count(p), q = r * every;
  const amount = p.amount as number, added = p.holidayInterest === 'added';
  // Each draw a_j from month k_j bears interest for H − k_j + 1 holiday months: compounded when added, simple when paid or
  // owed to the holiday's end (`lump`). Drawn whole, that is amount × (1 + r)^H and amount × r × H.
  const later = (p.draws ?? []).map((d) => ({ k: d.k, a: (amount * d.pct) / 100 }));
  const all = [{ k: 1, a: amount - later.reduce((s, d) => s + d.a, 0) }, ...later];
  const base = added ? all.reduce((s, d) => s + d.a * Math.pow(1 + r, H - d.k + 1), 0) : amount;
  const holiday = added ? base - amount : r * all.reduce((s, d) => s + d.a * (H - d.k + 1), 0);
  const v = 1 / (1 + q);
  // A bullet at the loan's end (ELIG7): paid with the last instalment, its present value off what the instalments repay.
  const E = p.endLump ?? 0;
  // Σ of the balance at the start of each period, for the principal kinds: a run of m equal principals d from B.
  const runSum = (B: number, m: number, d: number) => m * B - (d * m * (m - 1)) / 2;
  switch (p.kind) {
    case 'emi': { const owe = base - E * Math.pow(v, n), L = q === 0 ? owe / n : (owe * q) / (1 - Math.pow(v, n)); return { base, first: L, interest: holiday + n * L + E - base }; }
    case 'balloon': { const B = p.balloon as number, L = (base - B * Math.pow(v, n)) / ann(q, n); return { base, first: L, interest: holiday + n * L + B - base }; }
    case 'step': {
      const m = 12 / every, Y = Math.floor(n / m), rem = n - Y * m, g = 1 + (p.stepPct as number) / 100, x = g * Math.pow(v, m);
      const geo = x === 1 ? Y : (1 - Math.pow(x, Y)) / (1 - x);
      const pv = ann(q, m) * geo + Math.pow(g, Y) * Math.pow(v, Y * m) * ann(q, rem);
      const L = (base - E * Math.pow(v, n)) / pv;
      const paid = L * (m * (g === 1 ? Y : (Math.pow(g, Y) - 1) / (g - 1)) + rem * Math.pow(g, Y));
      return { base, first: L, interest: holiday + paid + E - base };
    }
    case 'tiered': {
      // Each tier a block of level instalments: a set tier's at its EMI, a worked tier's at k × its surplus (or k alone when
      // only the last is worked); k from the blocks' present values, an annuity each, discounted to the loan's start.
      const { k, emis } = tierBlocks(p, base, q);
      const paid = emis.reduce((a, e, i) => a + e * (p.tiers as Tier[])[i].count, 0);
      return { base, first: emis[0], interest: holiday + paid + E - base, tierK: k, tierEmis: emis };
    }
    case 'equal-principal': return { base, interest: holiday + (q * base * (n + 1)) / 2 };
    case 'bullet': return { base, interest: holiday + q * base * n };
    case 'staggered': {
      const m = 12 / every, s = p.shares as number[];
      let B = base, sum = 0;
      s.forEach((share, y) => { const k = Math.min(m, n - y * m), d = (base * share) / 100 / k; sum += runSum(B, k, d); B -= d * k; });
      return { base, interest: holiday + q * sum };
    }
    case 'negotiated': {
      const runs = p.runs as Run[];
      let B = base, sum = 0;
      runs.forEach((x, t) => { const d = t === runs.length - 1 ? B / x.count : (x.principal as number); sum += runSum(B, x.count, d); B -= d * x.count; });
      return { base, interest: holiday + q * sum };
    }
  }
  return { base, interest: NaN };
}

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

/** What disagrees between the schedule and its second computation; empty when they agree. */
export function checkSchedule(p: Plan, s: Schedule): string[] {
  const out: string[] = [];
  const amount = p.amount as number, exactTol = Math.max(1e-6, amount * 1e-9);
  const tol = p.exact ? exactTol : 0.5;
  const sum = (f: (r: Schedule['rows'][number]) => number) => s.rows.reduce((a, r) => a + f(r), 0);
  // The identities: everything paid and prepaid is the loan and its interest; principal repaid is the loan and the added
  // interest; the balance ends at nothing; each row's closing follows from its opening.
  if (!near(s.paid + s.prepaid, amount + s.interest, tol * (s.rows.length + 1))) out.push('paid and prepaid differ from the loan and its interest');
  if (!near(sum((r) => r.principal) + s.prepaid, amount + s.added, tol * (s.rows.length + 1))) out.push('principal repaid differs from the loan and the interest added');
  if (!near(s.rows[s.rows.length - 1].closing, 0, tol)) out.push('the loan does not end at nothing');
  for (const r of s.rows) if (!near(r.opening + (r.added ?? 0) - r.principal - (r.prepaid ?? 0), r.closing, tol)) { out.push(`month ${r.k} does not add up`); break; }
  for (let i = 1; i < s.rows.length; i++) if (!near(s.rows[i].opening, s.rows[i - 1].closing + (s.rows[i].drawn ?? 0), tol)) { out.push(`month ${s.rows[i].k} opens on another balance`); break; }
  const years = s.years.reduce((a, y) => a + y.interest, 0);
  if (!near(years, s.interest, tol * (s.rows.length + 1))) out.push('the years do not add to the whole');
  // Closed forms, when nothing moves the loan midway and it runs to its end.
  const plain = !(p.prepay ?? []).length && !(p.rates ?? []).length && s.count === s.planned;
  if (plain) {
    const c = closedForm(p);
    const exact = p.exact ? s : repaymentSchedule({ ...p, exact: true });
    if (!isSchedule(exact)) return [...out, 'the exact schedule cannot be worked'];
    if (!near(exact.base, c.base, exactTol * 10)) out.push('the balance after the moratorium differs from its closed form');
    if (!near(exact.interest, c.interest, exactTol * 100 + 1e-4)) out.push(`the interest ${exact.interest} differs from its closed form ${c.interest}`);
    if (c.first !== undefined && p.kind !== 'tiered' && !p.interestMonthly) {
      const firstInst = exact.rows.find((r) => r.instalment);
      if (firstInst && !near(firstInst.paid, c.first, exactTol * 10 + 1e-6)) out.push('the first instalment differs from its closed form');
    }
    if (!p.exact) {
      // Rounding moves each month's interest by half a rupee at most, and an instalment rounded up repays a rupee early.
      const n = s.planned, q = (rateAt(p, 1) * (p.every as number)) / 1200;
      const room = (s.rows.length * 0.5 + n * n * q + 1) * Math.pow(1 + (p.ratePct as number) / 1200, s.rows.length);
      if (!near(s.interest, exact.interest, room)) out.push(`the rounded interest ${s.interest} is too far from the exact ${exact.interest}`);
    }
    if (p.kind === 'tiered') out.push(...checkTiers(p, s, c));
  }
  return out;
}

/**
 * A tiered loan's tiers and shortfall held to the closed forms (UX-19.2): each tier's EMI to its block's (the set one as
 * typed, a worked one k × its surplus, within the rupees rounding up can add), each "above its surplus" to the closed
 * form's, and the shortfall's balance left and largest loan to a future value and a present value of the blocks.
 */
function checkTiers(p: Plan, s: Schedule, c: ReturnType<typeof closedForm>): string[] {
  const out: string[] = [], tiers = p.tiers as Tier[], lines = s.tiers ?? [], emis = c.tierEmis as number[];
  if (lines.length !== tiers.length) return ['the tiers are not all worked'];
  const q = ((p.ratePct as number) * (p.every as number)) / 1200, n = s.planned;
  // Rounding up: the level by a rupee, then each worked tier its weight × that rupee and a rupee more; interest rounded to
  // the rupee moves the balance the instalments repay by up to half a rupee a month, grown at the rate.
  const room = (w: number) => (p.exact ? 1e-4 : 2 + w * 2 + (s.rows.length * 0.5 * Math.pow(1 + q, n)) / Math.max(1, n));
  const ref = tiers.findIndex((_, i) => !tierBlocks(p, c.base, q).isSet(i));
  lines.forEach((t, i) => {
    const w = ref >= 0 ? tierBasis(p, i) / tierBasis(p, ref) : 1;
    if (!near(t.instalment, emis[i], t.set ? 1e-9 : room(w))) out.push(`tier ${i + 1}'s EMI ${t.instalment} differs from its closed form ${emis[i]}`);
    const s0 = tiers[i].surplus;
    if (s0 !== undefined) {
      const over = emis[i] - s0;
      if (t.over === undefined && over > room(w)) out.push(`tier ${i + 1} is above its surplus by its closed form, not by the schedule`);
      if (t.over !== undefined && over < -room(w)) out.push(`tier ${i + 1} is above its surplus by the schedule, not by its closed form`);
    }
  });
  const f = s.shortfall;
  if (!f) return out;
  const blocks = tierBlocks(p, c.base, q), pay = lines.map((t, i) => (blocks.isSet(i) ? emis[i] : (tiers[i].surplus as number)));
  // The balance left: the base grown to the end, less each payment grown from its instalment to the end, less the lump.
  let j = 0, grown = 0;
  tiers.forEach((x, i) => { for (let m = 0; m < x.count; m++) { j++; grown += pay[i] * Math.pow(1 + q, n - j); } });
  const left = Math.max(0, c.base * Math.pow(1 + q, n) - grown - (p.endLump ?? 0));
  const leftRoom = p.exact ? Math.max(1e-4, left * 1e-9) : (s.rows.length * 0.5 + 1) * Math.pow(1 + q, n);
  if (!near(f.left, left, leftRoom)) out.push(`the balance the surplus leaves, ${f.left}, differs from its closed form ${left}`);
  if (f.largest !== undefined) {
    // The largest loan: the payments' present value, brought back through the holiday (interest added grows the base).
    const perRupee = c.base / (p.amount as number), largest = blocks.pv(pay) / perRupee;
    const bigRoom = p.exact ? 0.02 + largest * 1e-9 : 2 + (p.holidayMonths ?? 0) * 0.5 * Math.pow(1 + (p.ratePct as number) / 1200, p.holidayMonths ?? 0) + room(1);
    if (!near(f.largest, largest, bigRoom)) out.push(`the largest loan the surplus repays, ${f.largest}, differs from its closed form ${largest}`);
  }
  return out;
}

/**
 * The largest loan a tiered plan's payments repay (`tierLargest`, UX-20.13), worked a second way: the payments' present
 * value at the rate, brought back through the holiday (interest added grows the base). Empty when it agrees.
 */
export function checkLargest(p: Plan, amount: number, pay: number[]): string[] {
  if (!(amount > 0)) return [];
  const c = closedForm(p), q = ((p.ratePct as number) * (p.every as number)) / 1200;
  const largest = tierBlocks(p, c.base, q).pv(pay) / (c.base / amount);
  // Interest rounded to the rupee each month moves what the payments repay by up to half a rupee a month.
  const room = p.exact ? 0.02 + largest * 1e-9 : 2 + (p.tenureMonths as number) * 0.5;
  return near(amount, largest, room) ? [] : [`the largest loan the tiers repay, ${amount}, differs from its closed form ${largest}`];
}
