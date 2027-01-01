/** RBI's rules for a loan against gold. Every figure is asked of engine/gold-loan.ts or read from engine/data. */
import { BANDS, GOLD, goldCeiling, goldLoan, goldValue, type GoldRepay } from '../../engine/gold-loan';
import { pct, rs, short } from '../kit/format';
import { showDate } from '../kit/site';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

const R = RULES.gold, [low, mid, high] = BANDS as [{ upTo: number; pct: number }, { upTo: number; pct: number }, { pct: number }];
const D = { grams: 50, karat: 22, pricePerGram: GOLD.price.perGram, ratePct: 9.5, months: GOLD.bullet.months };
const loan = (repay: GoldRepay) => goldLoan({ ...D, repay } as Parameters<typeof goldLoan>[0])!;
const emi = loan('emi'), interest = loan('interest'), bullet = loan('bullet'), value = goldValue(D.grams, D.karat, D.pricePerGram);
const stuck = 650000, held = goldCeiling(stuck), late = 10;
if (!held.held) throw new Error('The example of a loan held at the top of a band no longer holds');
const no = (x: { monthly: number; atEnd: number }, k: 'monthly' | 'atEnd') => (x[k] ? rs(x[k]).slice(1) : '0');
const kg = (g: number) => `${g / 1000} kg`;

export const GOLD_RULES: Guide = {
  slug: 'rbi-gold-loan-rules-2026',
  name: 'RBI gold loan rules',
  h1: 'RBI gold loan rules, 2026',
  title: 'RBI Gold Loan Rules 2026: LTV, Weight Limits, Gold Return',
  description: `RBI gold loan rules for 2026: LTV of ${low.pct}%, ${mid.pct}% and ${high.pct}%, the bullet loan limit, 1 kg and 50 g weight caps, and ${rs(R.delayADay.value)} per day for late return of gold.`,
  lede: 'LTV limits, weight limits, valuation, and rules on return and auction of gold.',
  summary: `RBI’s gold loan rules set how much you can borrow, how much gold you can pledge and how quickly you must get it back.

- Loan amount: The limit is ${low.pct}% of the gold’s value for loans up to ${short(low.upTo)}, ${mid.pct}% up to ${short(mid.upTo)} and ${high.pct}% above that.
- Gold you can pledge: Across all loans, one borrower can pledge at most ${kg(GOLD.weight.ornaments)} of gold ornaments and ${GOLD.weight.coins} g of gold coins.
- Return of your gold: Once you repay in full, the lender must return it within seven working days. If the lender causes a delay, it must pay you ${rs(R.delayADay.value)} for each day.`,
  sections: [
    { id: 'ltv', jump: 'LTV limits', h2: 'How much you can borrow against gold', blocks: [
      `Loan to value (LTV) is the loan as a share of the gold’s value. The limit depends on the total of your consumption loans against gold, not on each loan separately.`,
      { table: { caption: 'RBI’s LTV limits for consumption loans', head: ['Total gold loans', 'Maximum LTV', 'Loan on ₹1 lakh of gold (₹)'], rows: [
        [`Up to ${short(low.upTo)}`, pct(low.pct), rs(low.pct * 1000).slice(1)], [`Above ${short(low.upTo)}, up to ${short(mid.upTo)}`, pct(mid.pct), rs(mid.pct * 1000).slice(1)], [`Above ${short(mid.upTo)}`, pct(high.pct), rs(high.pct * 1000).slice(1)]],
        note: 'The last column shows the percentage in rupees. A lender may set a lower limit of its own.' } },
      `Just above each limit, more gold may not increase the loan. Gold worth ${short(stuck)} would support ${short((stuck * mid.pct) / 100)} at ${mid.pct}%, but that is above ${short(mid.upTo)}, where the limit falls to ${high.pct}%. The most you can borrow is therefore ${short(held.owed)}.`,
      `The limit applies throughout the loan, not only on the first day. If the gold price falls or unpaid interest builds up, the lender may ask you to repay part of the loan. Above ${short(GOLD.assessment.above)}, it must also assess your income and ability to repay.`,
    ] },
    { id: 'bullet', jump: 'Bullet loans', h2: 'Why a bullet loan is smaller', blocks: [
      `In a bullet loan, you pay the principal and interest together at the end. RBI applies the limit to that final amount:`,
      { quote: R.bullet },
      `So the loan and its interest together must stay within the limit:`,
      { list: [`<b>Largest bullet loan</b> = gold value × LTV limit ÷ (1 + yearly rate × months ÷ 12)`, `${rs(value)} × ${mid.pct}% ÷ (1 + ${pct(D.ratePct)} × ${D.months} ÷ 12) = ${rs(bullet.loan)}`] },
      { table: { caption: `${D.grams} g of ${D.karat}K gold at ${pct(D.ratePct)} for ${D.months} months`, head: ['Repayment', 'Largest loan (₹)', 'Monthly payment (₹)', 'Paid at the end (₹)'], rows: [
        ['Monthly EMI', rs(emi.loan).slice(1), no(emi, 'monthly'), no(emi, 'atEnd')], ['Interest monthly', rs(interest.loan).slice(1), no(interest, 'monthly'), no(interest, 'atEnd')], ['Bullet, all at the end', rs(bullet.loan).slice(1), no(bullet, 'monthly'), no(bullet, 'atEnd')]],
        note: `24K gold at ${rs(GOLD.price.perGram)} per gram, the IBJA price of ${showDate(GOLD.price.on)}. The rate is an example.` } },
      `A bullet consumption loan can run for ${GOLD.bullet.months} months at most. It can be renewed if you ask, the loan is regular, the accrued interest is paid and the LTV limit is met. Compare the three methods in the ${open('gold-loan-calculator', { grams: D.grams, repay: 2 }, 'gold loan calculator')}.`,
    ] },
    { id: 'pledge', jump: 'What you can pledge', h2: 'Weight limits and gold that is not accepted', blocks: [
      { table: { caption: 'What one borrower can pledge, across all loans', head: ['Item', 'Limit'], rows: [['Gold ornaments', kg(GOLD.weight.ornaments)], ['Gold coins', `${GOLD.weight.coins} g`], ['Silver ornaments', `${R.silver.ornamentsKg} kg`], ['Silver coins', `${R.silver.coinsGrams} g`], ['Gold bars and bullion', 'Not accepted'], ['Gold ETFs and gold mutual funds', 'Not accepted']] } },
      `The rules do not permit a loan to buy gold in any form. You must also declare that you own what you pledge, and the lender may not pledge your gold again to borrow for itself.`,
    ] },
    { id: 'valuation', jump: 'Valuation', h2: 'How your gold is tested and valued', blocks: [
      `Gold is valued at its actual purity, so 22K gold is not paid for as 24K. The lender must use the lower of two prices for that purity: the average of the last ${R.averageDays.value} days’ closing prices, and the previous day’s closing price. Prices come from the India Bullion and Jewellers Association (IBJA) or a commodity exchange regulated by SEBI. Stones, gems and beads add nothing.`,
      `You have the right to watch the test. The directions say:`,
      { quote: R.present },
      `The lender must explain every deduction and give you a signed copy of the assay certificate. Before you accept it, check:`,
      { list: ['purity in carats, gross weight and net weight', 'deductions for stones, lac and fastenings', 'any damage noted, and the image of your ornaments', 'the value given to the gold'] },
      `The loan agreement must state the auction procedure, the notice period, the time for returning the gold and all charges. The charges must also appear in the Key Facts Statement, with the ${to('apr-calculator', 'APR')}.`,
    ] },
    { id: 'return', jump: 'Return and auction', h2: 'Return of gold, delay and auction', blocks: [
      { quote: R.releaseWorkingDays },
      { table: { caption: 'What the lender must do, and by when', head: ['Event', 'Rule', 'Time or amount'], rows: [
        ['Loan repaid in full', 'Return the gold', `Same day, ${R.releaseWorkingDays.value} working days at most`], ['Return delayed by the lender', 'Pay compensation', `${rs(R.delayADay.value)} for each day`], ['Gold damaged', 'Bear the repair cost', 'In full'], ['Auction', 'Set a reserve price', `${R.reservePct.value}% of current value, ${R.reservePct.afterTwoFailed}% after two failed auctions`], ['Money left after auction', 'Refund the surplus', `${R.surplusWorkingDays.value} working days`]] } },
      `Compensation starts after the seventh working day and applies only if the lender caused the delay. A delay of ${late} days beyond the limit is worth ${rs(late * R.delayADay.value)}.`,
      `Before an auction, the lender must give you adequate notice and advertise in at least two newspapers, one of them in the regional language. If you plan to close the loan early, the ${to('daily-interest-calculator', 'daily interest calculator')} shows the interest due up to that day.`,
    ] },
  ],
  faqs: [
    { q: 'How much gold loan can I get per gram of 22K gold?', a: `About ${rs(emi.perGram)} per gram on ${D.grams} g repaid by EMI, at the IBJA price of ${showDate(GOLD.price.on)}. That is ${mid.pct}% of its value. A bullet loan for ${D.months} months at ${pct(D.ratePct)} gives about ${rs(bullet.perGram)} per gram. Smaller loans can reach ${low.pct}%.` },
    { q: 'What if the bank does not return my gold after repayment?', a: `Ask for the reason in writing. The gold must be returned within ${R.releaseWorkingDays.value} working days of full repayment. If the bank caused the delay, it must pay you ${rs(R.delayADay.value)} for each day beyond that. Other legal remedies remain open to you.` },
    { q: 'Can I take a loan against gold coins or gold bars?', a: `Coins, yes, up to ${GOLD.weight.coins} g in total across all your loans. Gold bars and bullion are not accepted, nor are units of gold ETFs or gold mutual funds. Ornaments are accepted up to ${kg(GOLD.weight.ornaments)}.` },
    { q: 'Do these gold loan rules apply to NBFCs?', a: `Yes. RBI’s Lending Against Gold and Silver Collateral Directions, 2025 apply to every regulated lender, including NBFCs, and had to be followed from ${showDate(R.from.value)} at the latest. Loans sanctioned before the lender adopted them continue under the earlier rules.` },
    { q: 'Can the lender auction my gold without telling me?', a: `No. It must first give you adequate notice to repay, and advertise the auction in at least two newspapers. The reserve price cannot be below ${R.reservePct.value}% of the gold’s current value, or ${R.reservePct.afterTwoFailed}% after two failed auctions. Any surplus is yours.` },
  ],
  related: ['gold-loan-calculator', 'daily-interest-calculator', 'apr-calculator'],
  sources: [source('credit'), source('conduct'), source('goldAll')],
  also: ['gold loan ltv', 'gold loan rbi guidelines', 'gold loan penalty', 'gold auction rules', 'bullet gold loan', 'jewel loan rules', 'gold return 7 days'],
  published: '2026-12-28', checked: '2026-12-28', modified: '2026-12-31',
};
