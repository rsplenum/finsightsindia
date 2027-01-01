/** The yearly return of a life insurance policy that pays money back: a lump sum, a payment every few years, or the premiums themselves. Every figure is asked of
 * engine/policy.ts and engine/irr.ts; the policies are examples and no insurer's quote. The calculator (insurance-policy-return-calculator) works a reader's own policy. */
import PPF from '../../engine/data/small-savings/ppf.json';
import TD from '../../engine/data/small-savings/td.json';
import { rules, slabsOf, CESS_PCT } from '../../engine/income-tax';
import { rateOf } from '../../engine/irr';
import { policyReturn, type PolicyIn } from '../../engine/policy';
import { an, pct, rs, short } from '../kit/format';
import { showDate } from '../kit/site';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

const LIFE = RULES.life, two = (n: number) => `${n.toFixed(2)}%`, plain = (n: number) => rs(n).slice(1);
const policy = (x: Partial<PolicyIn> & Pick<PolicyIn, 'premium' | 'payYears' | 'term' | 'maturity'>) => policyReturn({ income: 0, incomeFrom: x.term, termPremium: 0, elsewherePct: 0, ...x });
/** ₹10 lakh in and ₹20 lakh out after 20 years, by how the ₹10 lakh is paid. */
const IN = 1000000, TERM = 20, WAYS = [1, 5, 10, 20].map((n) => ({ n, r: policy({ premium: IN / n, payYears: n, term: TERM, maturity: 2 * IN }).yieldPct! })), once = WAYS[0]!.r;
if (Math.abs((1 + once / 100) ** TERM - 2) > 1e-9) throw new Error('A sum that doubles no longer doubles');
/** The five-year deposit adds interest four times a year, so a year earns a little more than its rate. */
const ppf = PPF.ratePct, td = TD.terms.find((x) => x.years === 5)!.ratePct, tdYear = ((1 + td / 100 / TD.addedPerYear) ** TD.addedPerYear - 1) * 100, topPct = slabsOf('new', 0).at(-1)![1]!, topTax = topPct * (1 + CESS_PCT / 100), tdAfter = tdYear * (1 - topTax / 100);

/** A 20-year endowment policy, its bonus on every ₹1,000 of cover for each year. */
const ENDOW = { premium: 50000, cover: 1000000, bonus: 42, term: TERM, cheap: 3000 }, bonusAll = (ENDOW.cover / 1000) * ENDOW.bonus * TERM, matures = ENDOW.cover + bonusAll;
const endow = (elsewherePct: number) => policy({ premium: ENDOW.premium, payYears: TERM, term: TERM, maturity: matures, termPremium: ENDOW.cheap, elsewherePct }), e = endow(ppf), eTd = endow(tdAfter);
if (!(e.other.ahead > 0 && eTd.other.ahead < 0)) throw new Error('The endowment policy no longer stands between PPF and a taxed deposit');

/** A 20-year money-back policy: a fifth of the cover at years 5, 10 and 15, the rest and the bonus at the end. */
const BACK = { premium: 65000, cover: 1000000, bonus: 38, share: 20, at: [5, 10, 15] }, paidBack = (BACK.cover * BACK.share) / 100, lastPay = BACK.cover - BACK.at.length * paidBack + (BACK.cover / 1000) * BACK.bonus * TERM;
const flow = Array.from({ length: TERM + 1 }, (_, t) => ({ t, amount: (t < TERM ? -BACK.premium : 0) + (BACK.at.includes(t) ? paidBack : 0) + (t === TERM ? lastPay : 0) }));
const back = rateOf(flow)!.ratePct, gets = BACK.at.length * paidBack + lastPay, atEnd = policy({ premium: BACK.premium, payYears: TERM, term: TERM, maturity: gets }).yieldPct!;
const blocks = [0, 5, 10, 15].map((from) => { const got = from === 15 ? lastPay : paidBack; return [`Years ${from + 1} to ${from + 5}`, plain(BACK.premium * 5), plain(got), `End of year ${from + 5}`]; });

/** Return of premium against a term plan of the same cover. */
const TROP = { cover: 10000000, term: 30, pure: 12000, full: 25000 }, more = TROP.full - TROP.pure, refund = TROP.full * TROP.term;
const trop = (elsewherePct: number) => policy({ premium: TROP.full, payYears: TROP.term, term: TROP.term, maturity: refund, termPremium: TROP.pure, elsewherePct }), t = trop(ppf), tTd = trop(tdAfter), extra = t.other.matchPct!;

/** A single-premium policy that fails the 10% test: the sum doubles, and the gain is taxed. */
const FAIL = { premium: 500000, cover: 625000, gets: 1000000 }, gain = FAIL.gets - FAIL.premium, gainTax = (gain * topTax) / 100, kept = FAIL.gets - gainTax, afterTax = policy({ premium: FAIL.premium, payYears: 1, term: TERM, maturity: kept }).yieldPct!;
const share = (FAIL.premium / FAIL.cover) * 100, TDS = LIFE.tds, [w03, w12, w13, w23] = LIFE.exempt.issued as { from: string; to?: string; premiumPct: number; specialPct?: number; yearlyUpTo?: number }[], UL = LIFE.exempt.unitLinked;
if (share <= w23!.premiumPct || w12!.premiumPct !== w13!.premiumPct || rules('new').surcharge[0]![0]! < gain) throw new Error('The taxed example no longer fails the test it is about');

export const INSURANCE_RETURN: Guide = {
  slug: 'how-to-calculate-life-insurance-policy-return-irr',
  name: 'How to calculate a life insurance policy’s return',
  h1: 'How to calculate life insurance policy returns: IRR, money-back and return of premium',
  title: 'How to Calculate Life Insurance Policy Returns (IRR & TROP)',
  description: `Work out the yearly return (IRR) of endowment, money-back and return of premium policies. Doubling a single premium in ${TERM} years is only ${two(once)} per year.`,
  lede: 'IRR steps, three worked policies, a comparison with PPF and FD, and tax on the maturity amount.',
  summary: `To find the return on a life insurance policy, list every premium and every payout with its year, and work out the internal rate of return (IRR). This is the one yearly rate at which your premiums would grow into the amounts the policy pays.

- Do not compare totals: Money paid in the first year stays with the insurer far longer than money paid in the last year. The total paid and the total received leave this out.
- Do not use the bonus rate: A bonus is declared on the sum assured, not on the premiums you have paid.
- Compare it fairly: A part of the premium pays for life cover. Set the policy beside a term plan for the same cover, with the rest of the premium invested.

An IRR is reliable only for guaranteed amounts. Bonuses that are not yet declared can turn out lower than the illustration shows.`,
  sections: [
    { id: 'double', jump: 'Doubling', h2: `What “double your money in ${TERM} years” means per year`, blocks: [
      `A single payment that doubles in ${TERM} years has grown by ${two(once)} per year. ₹1 lakh growing at that rate becomes ₹2 lakh, because each year’s growth is added to the amount and earns more growth the next year. It is not 5% per year, which is what you get by dividing 100% by ${TERM}.`,
      `When the same total is paid in yearly premiums, the later ones are invested for a shorter time. The policy still pays back twice what you paid, so its yearly return is higher:`,
      { table: { caption: `${short(IN)} paid and ${short(2 * IN)} received at the end of year ${TERM}`, head: ['How it is paid', 'Each premium (₹)', 'Return per year (IRR)'], rows: WAYS.map(({ n, r }) => [n === 1 ? 'One single premium' : `${n} yearly premiums`, plain(IN / n), two(r)]), note: 'Each premium is paid at the start of the policy year.' } },
      `So “double” tells you nothing until you know when the premiums are paid. For one payment and one receipt, the ${to('cagr-calculator', 'CAGR calculator')} gives the same rate as an IRR. For several premiums, you need the IRR.`,
    ] },
    { id: 'steps', jump: 'IRR steps', h2: 'How to calculate the IRR of a policy', blocks: [
      { steps: [
        '<b>List the premiums.</b> Take the full amount you pay each year, with any rider and tax, and the number of years you pay it.',
        '<b>List what the policy pays.</b> Use the guaranteed amounts and the bonuses already declared. Keep future bonuses in a separate column, as they may change.',
        `<b>Enter one net figure for each year in a spreadsheet.</b> Premiums are negative and receipts are positive. A premium at the start of year 1 is in the first row, and a maturity amount at the end of year ${TERM} is in row ${TERM + 1}.`,
        `<b>Apply the IRR function.</b> For ${TERM + 1} rows in column B, type =IRR(B1:B${TERM + 1}). The answer is the return per year.`,
        '<b>Check the answer.</b> Grow each premium at this rate up to the end of the policy. The total should equal the maturity amount.',
      ] },
      `The ${to('insurance-policy-return-calculator', 'insurance policy return calculator')} does this for a policy with a lump sum or a yearly income. For uneven payouts, use the ${to('irr-calculator', 'IRR and XIRR calculator')}.`,
    ] },
    { id: 'endowment', jump: 'Endowment', h2: `Example: a ${TERM}-year endowment policy`, blocks: [
      `A policyholder pays ${rs(ENDOW.premium)} per year for ${TERM} years, ${short(e.paid)} in all, for a sum assured of ${short(ENDOW.cover)}. Assume a bonus of ${rs(ENDOW.bonus)} per year on every ₹1,000 of sum assured. That is ${rs((ENDOW.cover / 1000) * ENDOW.bonus)} per year, or ${short(bonusAll)} over the term, so the policy pays ${short(matures)} at maturity.`,
      `The IRR is <b>${two(e.yieldPct!)} per year</b>. The maturity amount is tax-free here, because the premium is only ${pct((ENDOW.premium / ENDOW.cover) * 100)} of the sum assured. Now take a term plan with the same ${short(ENDOW.cover)} cover at an assumed ${rs(ENDOW.cheap)} per year, and invest the other ${rs(e.other.investYearly)}:`,
      { table: { caption: `${rs(ENDOW.premium)} per year for ${TERM} years`, head: ['Choice', 'Yearly rate', `Amount after ${TERM} years (₹)`], rows: [
        ['Endowment policy', two(e.yieldPct!), plain(matures)],
        ['Term plan + PPF', two(ppf), plain(e.other.ends)],
        [`Term plan + 5-year deposit, taxed at ${pct(topTax)}`, two(tdAfter), plain(eTd.other.ends)],
      ], note: `PPF (${pct(ppf)}) and the post office 5-year deposit (${pct(td)}, compounded quarterly, or ${two(tdYear)} per year) are at their January to March 2027 rates, assumed to stay the same. ${pct(topTax)} is the ${topPct}% slab rate with ${CESS_PCT}% cess. PPF runs for 15 years and is extended once by 5 years.` } },
      `PPF gives ${rs(e.other.ahead)} more, because its interest is tax-free and its rate is higher. The deposit, with its interest taxed at ${pct(topTax)}, gives ${rs(-eTd.other.ahead)} less than the policy. The other route pays more only if the investment earns above ${two(e.other.matchPct!)} per year after tax. Check your own rate in the ${open('fd-calculator', { rate: td }, 'FD calculator')} or the ${to('ppf-calculator', 'PPF calculator')}.`,
    ] },
    { id: 'money-back', jump: 'Money-back', h2: `Example: a ${TERM}-year money-back policy`, blocks: [
      `A money-back policy pays a part of the sum assured during the term. Take a premium of ${rs(BACK.premium)} per year and a sum assured of ${short(BACK.cover)}. It pays ${BACK.share}% of the sum assured (${short(paidBack)}) after years 5, 10 and 15. At the end of year ${TERM}, it pays the remaining ${100 - BACK.at.length * BACK.share}% and an assumed bonus of ${rs(BACK.bonus)} per ₹1,000 per year.`,
      { table: { caption: 'Premiums and payouts of the money-back policy', head: ['Policy years', 'Premiums paid (₹)', 'Money received (₹)', 'Received at'], rows: [...blocks, ['Total', plain(BACK.premium * TERM), plain(gets), `Over ${TERM} years`]] } },
      `The IRR is <b>${two(back)} per year</b>. If the same ${short(gets)} were paid only at the end, the IRR would be ${two(atEnd)}. The early payouts raise the return because you have that money sooner. You lose that advantage if the money then stays idle, so decide in advance where each payout will be invested.`,
    ] },
    { id: 'trop', jump: 'Return of premium', h2: 'Term plan with return of premium (TROP)', blocks: [
      `A term plan pays only if the insured person dies during the term. A return of premium plan also refunds the premiums if they survive, and charges more for it. Compare two plans for ${short(TROP.cover)} of cover over ${TROP.term} years, at assumed premiums:`,
      { table: { caption: `Term plan and return of premium plan, ${short(TROP.cover)} cover`, head: ['Item', 'Term plan', 'Return of premium'], rows: [
        ['Yearly premium', rs(TROP.pure), rs(TROP.full)], [`Paid over ${TROP.term} years`, rs(TROP.pure * TROP.term), rs(refund)], ['Paid if the person dies', short(TROP.cover), short(TROP.cover)], ['Paid if the person survives', 'Nothing', rs(refund)],
      ] } },
      `The refund equals the premiums paid, so the return on the whole premium is 0%. But ${rs(TROP.pure)} of it pays for the cover. The refund is what you get for the extra ${rs(more)} per year, and on that amount the return is <b>${two(extra)} per year</b>.`,
      { table: { caption: `The extra ${rs(more)} per year after ${TROP.term} years`, head: ['Where it goes', 'Return per year', 'Amount received (₹)'], rows: [
        ['Return of premium plan', two(extra), plain(refund)], [`5-year deposit, taxed at ${pct(topTax)}`, two(tdAfter), plain(tTd.other.ends)], ['PPF, extended in 5-year blocks', two(ppf), plain(t.other.ends)],
      ] } },
      `If the person dies during the term, the family gets the same ${short(TROP.cover)} from either plan. With the cheaper term plan, it also keeps whatever has been invested. The return of premium plan suits only someone who would not otherwise save the difference.`,
    ] },
    { id: 'tax', jump: 'Tax', h2: 'Tax on the maturity amount in tax year 2026-27', blocks: [
      `Section 11 and Schedule II (Table: Sl. No. 2) of the Income-tax Act, 2025 replaced section 10(10D). A maturity amount is tax-free only if the premium is within limits, which depend on when the policy was issued. A payout on death is tax-free without these limits, except from a keyman policy.`,
      { table: { caption: 'Premium limits for a tax-free maturity amount', head: ['Policy issued', 'Yearly premium, share of sum assured', 'Total yearly premium, all such policies'], rows: [
        [`${showDate(w03!.from)} to ${showDate(w03!.to!)}`, `Up to ${w03!.premiumPct}%`, 'No limit'],
        [`${showDate(w12!.from)} to ${showDate(w13!.to!)}`, `Up to ${w12!.premiumPct}%`, 'No limit'],
        [`From ${showDate(w23!.from)}, not unit-linked`, `Up to ${w23!.premiumPct}%`, `Up to ${short(w23!.yearlyUpTo!)}`],
        [`Unit-linked (ULIP), from ${showDate(UL.from)}`, `Up to ${w23!.premiumPct}%`, `Up to ${short(UL.yearlyUpTo)}`],
      ], note: `The share is ${w13!.specialPct}% for a policy issued from ${showDate(w13!.from)} on a person with a specified disability or illness. A ULIP issued before ${showDate(UL.from)} follows the first two rows. The total must stay within the limit in every year of the term.` } },
      `If a policy fails a test, only the gain is taxed. For a policy that is not unit-linked, section 92(2)(l) adds this to your income:`,
      { quote: LIFE.taxed },
      `The gain on a taxable ULIP is taxed as a ${to('capital-gains-tax-calculator', 'capital gain')} under ${LIFE.taxedUnitLinked.where}. If a taxable payout is above ${short(TDS.above)}, the insurer deducts TDS at ${TDS.pct}% of the gain under section 393(1) [Table: Sl. No. 8(i)], earlier section 194DA. You pay the rest of the tax with your return.`,
      `Take a single premium of ${short(FAIL.premium)} with a sum assured of ${short(FAIL.cover)} that pays ${short(FAIL.gets)} after ${TERM} years. The premium is ${pct(share)} of the sum assured, far above ${w23!.premiumPct}%, so the ${short(gain)} gain is taxable. The insurer deducts ${rs((gain * TDS.pct) / 100)}. If all of it falls in the ${topPct}% slab, the total tax with cess is ${rs(gainTax)}, and the return falls from ${two(once)} to <b>${two(afterTax)} per year</b>.`,
    ] },
    { id: 'checks', jump: 'Before you buy', h2: 'What to check before you buy or surrender', blocks: [
      { list: [
        '<b>Guaranteed amount:</b> work out the IRR on guaranteed amounts alone, and then with bonuses.',
        '<b>Life cover:</b> check whether the sum assured is enough for your family. Savings policies usually give much less cover for the premium than a term plan.',
        `<b>Tax:</b> check that the premium is within ${w23!.premiumPct}% of the sum assured, and add up the premiums on all your policies.`,
        '<b>A policy you already hold:</b> earlier premiums are already spent. Compare the surrender value today with the remaining premiums and payouts, and arrange other cover before you stop paying.',
      ] },
    ] },
  ],
  faqs: [
    { q: 'What is the simplest way to calculate the return on life insurance?', a: `Put each year’s premium in a spreadsheet as a negative figure and each payout as a positive figure, then apply the IRR function. A policy that takes ${rs(ENDOW.premium)} per year for ${TERM} years and pays ${short(matures)} at the end returns ${two(e.yieldPct!)} per year.` },
    { q: `Is a bonus of ${rs(ENDOW.bonus)} per ₹1,000 ${an(pct(ENDOW.bonus / 10))} return?`, a: `No. The bonus is worked out on the sum assured, not on your premiums. It also earns no interest until the policy pays, so it does not compound. The return depends on the premium you pay for that sum assured. Two people with the same bonus rate and different premiums get different returns, so work out the IRR.` },
    { q: 'Does a term insurance plan give any return?', a: `A plain term plan pays nothing if you survive the term, so it has no return in that case. The premium pays for the risk of an early death, as it does in vehicle insurance. This is why the same cover costs much less, and the difference can be invested where you choose.` },
    { q: 'Is the maturity benefit of a return of premium plan taxable?', a: `Usually not. The premium is normally far below ${w23!.premiumPct}% of the sum assured, so the refund is tax-free if your total yearly premiums are within ${short(w23!.yearlyUpTo!)}. Even if a policy fails a test, only the amount above the premiums paid is taxed, and a plan that refunds just the premiums has no such gain.` },
    { q: 'How much TDS is deducted on a life insurance maturity amount?', a: `The insurer deducts ${TDS.pct}% of the gain, and only when the payout is taxable and is above ${short(TDS.above)}. Nothing is deducted from a tax-free payout. TDS is an advance payment: you report the gain in your return, and pay the balance or claim a refund according to your tax slab.` },
  ],
  related: ['insurance-policy-return-calculator', 'irr-calculator', 'cagr-calculator', 'ppf-calculator', 'fd-calculator'],
  sources: [source('act', '2027-01-01'), source('rates')],
  also: ['life insurance return', 'return on life insurance', 'trop return', 'return of premium', 'endowment policy return', 'money back policy return', 'lic policy irr', '10(10d)', 'tds on insurance maturity', '194da'],
  published: '2027-01-01', checked: '2027-01-01',
};
