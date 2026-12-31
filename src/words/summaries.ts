/** The answer box of every calculator: the paragraph under "Summary". It answers the page's question in words that make whole sense
 * lifted off the page: what the answer is, what decides it, what to do about it. No step is skipped: a limit or a banking term has its cause or its
 * meaning in the same breath, and a list that is opened is closed. So it holds no figure of an example and never points at
 * another part of the page; the example stands in the answer card, the table and the working. The only figures here are limits and rates set
 * by law, a regulator or a scheme, read from the dated files, a lender's usual practice, said to be that, and the plain arithmetic of a rule (72 ÷ 6). `tests/summaries.test.ts` holds
 * all of it. A Summary that needs room is two or three short paragraphs, or a lead sentence and bullets (`src/kit/summary.ts`), never one long one. The standard is .claude/skills/plain-finance-copy/SKILL.md. These are read when a page is built and never sent as script. */
import DSCR from '../../engine/data/dscr-check.json';
import CG from '../../engine/data/capital-gains.json';
import GST from '../../engine/data/gst.json';
import HRA from '../../engine/data/hra.json';
import SAVINGS_TAX from '../../engine/data/savings-tax.json';
import TAX from '../../engine/data/income-tax.json';
import { LENDING } from '../../engine/borrowing';
import { BANDS } from '../../engine/gold-loan';
import { LTV } from '../../engine/home-loan';
import { nilUpTo } from '../../engine/income-tax';
import { EPF_DATA } from '../../engine/schemes/epf';
import { GRATUITY_DATA } from '../../engine/schemes/gratuity';
import { KVP } from '../../engine/schemes/kvp';
import { MIS } from '../../engine/schemes/monthly-income';
import { NPS_DATA } from '../../engine/schemes/nps';
import { NSC } from '../../engine/schemes/nsc';
import { PPF } from '../../engine/schemes/ppf';
import { QUARTER } from '../../engine/schemes/quarter';
import { SCSS } from '../../engine/schemes/scss';
import { SSA } from '../../engine/schemes/sukanya';
import { TD } from '../../engine/schemes/time-deposit';
import { an, pct, rs, short, span } from '../kit/format';

const FOIR = `${LENDING.foir.personal.min}% to ${LENDING.foir.personal.max}%`;
const NIL = short(Math.floor(nilUpTo('new') / 1000) * 1000), E = CG.listedEquity, FREE = NPS_DATA.sectors.other, STATE = NPS_DATA.sectors.government;
const [LOW, STANDARD, HIGH] = GST.rates.map((r) => r.pct) as [number, number, number];

export const SUMMARIES: Record<string, string> = {
  // Loans
  'emi-calculator': `An EMI (equated monthly instalment) is the fixed amount you pay every month to clear a loan and its interest by the end of the tenure.

Each EMI first pays the month's interest, which is charged on what you still owe. The rest repays the loan. You owe the most at the start, so interest takes its largest share then. As the balance falls, more of each EMI repays the loan.

A longer tenure lowers the EMI, but you owe the money for longer and pay more interest in total. Choose the shortest tenure whose EMI you can pay comfortably.`,
  'home-loan-emi-calculator': `Three things set your home loan EMI: how much you borrow, the interest rate and the tenure.

- Loan amount: A larger down payment means a smaller loan, which lowers the EMI and the total interest together.
- Interest rate: Most home loans have a floating rate, so the bank can change it during the loan. When it rises, RBI rules let you choose a higher EMI, a longer tenure or a mix of both.
- Tenure: More years bring the EMI down, but you pay interest in every one of them. On a long home loan, the total interest can be more than the amount you borrowed.

If your rate rises and your budget allows it, raise the EMI instead of the tenure. It costs less in total.`,
  'car-loan-emi-calculator': `A car loan EMI is worked out on the on-road price less your down payment. The on-road price is the showroom price plus registration, road tax and insurance. If you borrow for those charges, you pay interest on them too.

A car loses value quickly, while a long loan is repaid slowly. With a small down payment and a long tenure, you may owe more than the car would sell for. To sell it early, you would then have to pay the difference yourself.

A larger down payment helps in two ways. It lowers the EMI, and it makes it far less likely that you owe more than the car is worth.`,
  'personal-loan-emi-calculator': `A personal loan costs more than its interest rate suggests, because the lender also charges a processing fee.

The fee is usually deducted before the money reaches your account. So you receive less than you borrowed, but your EMIs still repay the full amount with interest.

The annual percentage rate (APR) puts the interest and the fee into one yearly rate, which shows what the loan really costs. RBI requires lenders to print it in the Key Facts Statement. Ask for that statement before you sign, and compare offers on the APR.`,
  'loan-amount-calculator': `The loan you can take depends on three things: the EMI you can afford, the interest rate and the tenure.

- EMI: The loan rises in step with it. Twice the EMI repays twice the loan.
- Interest rate: At a lower rate, less of each EMI goes to interest and more repays the loan. So the same EMI supports a larger loan.
- Tenure: More months mean more EMIs, so you can borrow more. Each extra year adds less than the one before, because a larger loan also needs more interest every month.

Decide the EMI first, after counting your other expenses, and then work out the loan.`,
  'loan-prepayment-calculator': `If you prepay part of a loan, keep the EMI unchanged to save the most interest.

The prepayment cuts what you owe on that day, so the next month's interest is lower. With the same EMI, more of every later payment then goes to the loan itself, and it closes earlier. If you ask for a lower EMI instead, your monthly burden falls, but the loan runs for its full tenure and you save less.

Banks cannot charge individuals for prepaying a floating-rate loan taken for personal use. A fixed-rate loan may carry a charge, so check your loan agreement first.`,
  'flat-vs-reducing-rate-calculator': `A flat rate makes a loan look cheaper than it is. It charges interest on the full loan amount for the whole tenure, even though you repay part of the loan every month.

A reducing rate charges interest only on what you still owe. As you repay, the interest falls. Bank home loans and most personal loans work this way.

So the same loan can be quoted at two very different rates. Over two to five years, a flat rate usually equals a reducing rate 1.7 to 1.9 times as high. Convert a flat quote to a reducing rate before you compare it with another loan.`,
  'education-loan-emi-calculator': `An education loan charges interest from the day the money is paid out, but EMIs usually start only after the course and a further repayment holiday, called the moratorium.

What happens to the interest in those years decides your EMI. If you pay nothing, the unpaid interest is added to the loan. You then begin your EMIs owing more than you borrowed, and pay interest on the larger amount.

If you or your parents pay the interest every month during the course, the loan stays at its original amount. The EMI is lower, and so is the total cost.`,
  'home-loan-balance-transfer-calculator': `Moving your home loan to another lender saves money only if the interest you save is more than the cost of moving.

- What you save: At a lower rate, less of every payment goes to interest. The saving is largest early in the loan, when you still owe most of it and many years remain.
- What you pay: The new lender charges a processing fee, plus legal and valuation charges. There may also be stamp duty on the new mortgage, which varies by state.

Check how many months of savings it takes to recover that cost, and move only if you will keep the loan longer than that. Before you do, ask your own bank to cut its rate. Many do so for a small fee, with no new mortgage or valuation.`,
  'credit-card-interest-calculator': `If you pay your credit card bill in full by the due date, your purchases cost no interest. If you pay less, interest is charged on the balance every month, and new purchases lose their interest-free days too.

Paying only the minimum due avoids a late fee, but most of it goes to that month's interest. The balance hardly falls, and it can take many years to clear.

Choose a fixed monthly amount well above the interest, and stop using the card until the balance is zero. Everything you pay beyond the interest comes straight off the debt, so it ends much sooner and costs far less.`,
  'prepay-or-invest-calculator': `To choose between prepaying a loan and investing, compare two rates: the interest rate on your loan, and the return you expect from the investment after tax.

Prepaying saves interest at the loan's own rate, and that saving is certain. Investing leaves you better off only if its return after tax is higher than the loan rate, and market returns are never certain.

So prepay if the loan rate is higher than the after-tax return you can realistically expect, and invest if it is lower. Build an emergency fund before you do either, because money put into a loan is hard to take back.`,
  'home-loan-eligibility-calculator': `Home loan eligibility is the lowest of three limits: your income, the property's value and your down payment.

- Income: Lenders usually let all your EMIs together, including the new one, take ${FOIR} of your in-hand salary, so that the rest is left for living expenses. This share is called FOIR. The less you already pay in EMIs, the larger the home loan you can get.
- Property value: RBI limits the loan to a share of what the home is worth, called loan-to-value or LTV, so that the home still covers the loan if prices fall. The limit is ${LTV.bands[0]!.pct}% for loans up to ${short(LTV.bands[0]!.upTo!)}, ${LTV.bands[1]!.pct}% up to ${short(LTV.bands[1]!.upTo!)} and ${LTV.bands[2]!.pct}% above that.
- Down payment: You pay the remaining ${100 - LTV.bands[0]!.pct}% to ${100 - LTV.bands[2]!.pct}% from your own money, plus stamp duty and registration. If your savings cannot cover this, you need a less expensive home, even if your salary could support the EMI.`,
  'personal-loan-eligibility-calculator': `You pledge nothing for a personal loan, so the lender looks mainly at your income and the EMIs you already pay.

Lenders usually let all your EMIs together take ${FOIR} of your in-hand salary, so that the rest is left for living expenses. Each lender sets its own share. Take away your existing EMIs, and what remains is the largest new EMI you can pay. Your loan is the amount that EMI can repay at the lender's rate and tenure.

You can raise it in two ways. Close a small loan that is nearly finished, so that the lender no longer deducts its EMI. Or choose a longer tenure, which gets you a larger loan but costs more interest.`,
  'car-loan-eligibility-calculator': `Car loan eligibility is the lower of two limits: what your income can repay, and how much of the car's price the lender will finance.

- Income: The lender allows a share of your salary for EMIs and deducts the ones you already pay. Your loan is what the remaining EMI can repay.
- Car price: Lenders often finance about ${LENDING.carLtv.pct}% of the on-road price, because a car loses value every year. You pay the rest yourself, however high your salary is.

Find out which limit is lower before you try to raise the loan. A longer tenure helps only when income is the limit. When the price is the limit, you need a larger down payment or a less expensive car.`,
  'loan-against-property-calculator': `A loan against property is the lower of two limits: a share of the property's market value, and the loan your income can repay.

- Property value: Each lender finances only a share of the value, so that a sale still covers the loan if prices fall. It sets its own share, usually higher for a home than for a shop.
- Income: The lender allows part of your income for EMIs, deducts what you already pay, and lends what the rest can repay.

If you own a valuable property but have a modest income on paper, income is the lower limit. A co-applicant or a longer tenure then raises the loan, and a costlier property does not. The property stays pledged until you repay, and the lender can sell it if you default.`,
  'gold-loan-calculator': `RBI limits a gold loan to a share of your gold's value. The larger the loan, the smaller the share:

- ${BANDS[0]!.pct}% of the value for loans up to ${short(BANDS[0]!.upTo!)}
- ${BANDS[1]!.pct}% for loans up to ${short(BANDS[1]!.upTo!)}
- ${BANDS[2]!.pct}% for larger loans

Only the gold itself is valued. Stones and making charges add nothing, and 22K gold gets a smaller loan per gram than 24K because it holds less pure gold.

How you repay matters too. If you pay everything in one go at the end, the limit has to cover the loan and all its interest, so you receive less money at the start.`,
  'apr-calculator': `APR, or annual percentage rate, is the yearly cost of a loan with the interest and the lender's charges counted together.

Charges such as the processing fee are usually taken out of the loan before you receive it. You get less money, but the EMI is still worked out on the full amount. You pay more for every rupee you actually received, so the APR is higher than the quoted interest rate.

The gap is wider on a short loan, because the same charges are spread over fewer months. RBI requires lenders to show the APR in the Key Facts Statement, so use it to compare offers.`,
  'loan-offer-comparison-calculator': `To find the cheaper loan offer, add the interest and the upfront charges on each one. The offer with the lower interest rate can still cost more.

- Interest: A lower rate reduces the interest every month, so the saving grows with time.
- Upfront charges: The processing fee, 18% GST on it, and legal, valuation and insurance charges are paid when the loan starts.

An offer with a low rate and high charges becomes cheaper only when the interest saved is more than the extra charges. If you close or transfer the loan before that, the offer with the higher rate and lower charges costs less.

To compare both costs in one figure, use the APR, which is the yearly cost of the loan including its charges. RBI requires lenders to state it in the Key Facts Statement, so ask each lender for that statement before you choose.`,
  'working-capital-calculator': `Working capital is the money a business has invested in stock and unpaid customer bills, less the amount it still owes suppliers. It depends on three periods.

- Inventory days: how long goods stay in stock before they are sold.
- Debtor days: how long customers take to pay after the sale.
- Creditor days: how long you take to pay suppliers.

Inventory days plus debtor days, less creditor days, is the cash conversion cycle. For this many days, the money must come from you or a bank. A longer cycle needs more money, even if every sale makes a profit. A negative cycle means customers pay you before you pay suppliers.

To reduce working capital, collect sooner, hold less stock or agree longer supplier credit. For small businesses, RBI's norm is a bank limit of at least 20% of projected yearly sales. It applies to limits of up to ₹5 crore.`,
  'dscr-calculator': `DSCR, the debt service coverage ratio, tells a bank whether a business earns enough cash in a year to pay that year's loan dues.

Start with profit after tax. Add back depreciation, because no cash leaves the business for it. Add back loan interest too, because it is counted in the loan dues. Then divide by the principal and interest due that year.

At 1.00, every rupee goes to the lender and nothing is left for a slow month. Banks usually look for ${DSCR.target.value.toFixed(2)} or more, so that a weaker year still covers the repayments. If yours is lower, a longer tenure cuts the yearly dues and raises the DSCR.`,
  // Investing
  'sip-calculator': `A SIP (systematic investment plan) puts a fixed amount into a mutual fund every month. The final value is your own instalments plus the returns they earn.

Each instalment earns returns, and those returns earn more returns in the years that follow. This is called compounding. Your first instalments get the most time to grow, so each of them adds far more to the final value than one of the last. That is why starting early matters as much as the amount.

Mutual funds do not grow at a steady rate, and some years end in a loss. Treat any projected value as an estimate, never as a promise.`,
  'step-up-sip-calculator': `A step-up SIP raises your monthly investment by a fixed percentage every year, usually in line with your salary.

It helps when a goal needs a larger SIP than you can afford today. You begin with a comfortable amount, and each yearly increase comes out of a higher income.

The final value is much higher than with a SIP that never changes, because you invest more and the extra money earns returns too. The money added in later years has less time to grow, though. So begin with as much as you can, and use the yearly increase to build on it.`,
  'sip-delay-calculator': `Delaying a SIP costs you far more than the instalments you miss.

The first instalments stay invested the longest, so they grow the most. If you start late but need the money on the same date, those are the ones you lose, along with all the returns they would have earned. The loss grows with every year you wait.

To reach the same amount after a late start, you must invest more every month until the goal. If money is tight, start now with a small SIP and raise it when your income grows.`,
  'sip-goal-calculator': `The monthly SIP you need for a goal depends on three things: the target, the years you have and the return you assume.

- Target: Use what the goal will cost on that future date, not its price today. College fees and homes cost more every year.
- Time: With more years, returns build a larger part of the target, so you invest much less each month.
- Return: Nobody can know this in advance. If you assume a high return, the SIP looks small, and you fall short when the market gives less. A moderate figure is safer.

Compare your balance with the plan once a year, and raise the SIP if you are behind.`,
  'sip-vs-lumpsum-calculator': `If the market grew at a steady rate, a lump sum would always end higher than a SIP of the same total. All of it is invested from the first day, while a SIP goes in month by month.

Real markets rise and fall. If prices drop after you invest a lump sum, the whole amount drops with them. A SIP keeps buying through the fall and gets more units for the same money, so it can end up ahead when prices recover.

Your choice usually depends on the money you have. From a monthly salary, a SIP is the practical way. If you have a large amount and a sudden fall would worry you, invest it in parts over several months.`,
  'lumpsum-calculator': `A lump sum is one investment left to grow. Each year's return is earned on the original amount and on all the returns before it, which is called compounding.

The growth is slow at first and faster later. The same rate on a larger balance adds more rupees every year, so the last few years add the most. If you withdraw early, those are the years you give up.

Equity returns rise and fall from year to year, and a single yearly rate hides that. Treat the rate as an assumption, and do not invest money in equity that you will need soon.`,
  'swp-calculator': `A systematic withdrawal plan (SWP) pays you a fixed amount every month from money that stays invested.

How long the money lasts depends on what it earns and what you take out. If the returns match your withdrawals, the balance does not fall. If you take out more, the balance shrinks, the smaller balance earns less, and it runs out faster every year.

Raising the withdrawal with inflation shortens its life further. So does a market fall in the first few years, because you must sell more units to get the same amount. Begin with a modest withdrawal, and raise it only if the balance is holding up.`,
  'retirement-calculator': `Your retirement savings must pay your expenses for the rest of your life, and those expenses keep rising with prices. The amount you need is found in three steps:

- Find what today's monthly expenses will cost in the year you retire. Prices rise while you are still working too.
- Find the savings that can pay that amount for as long as you expect to live, with a rise for inflation every year.
- Find the monthly SIP that builds those savings by the day you retire.

If your savings earn only a little more than inflation after you retire, you need a much larger amount to begin with. Starting the SIP early helps the most, because returns then build more of the total.`,
  'cagr-calculator': `CAGR, or compound annual growth rate, is the one steady yearly rate that would take your money from its starting value to its ending value. It assumes each year's growth stays invested and grows too.

Real investments rise in some years and fall in others. CAGR uses only the first value, the last value and the number of years, so it tells you how fast the money grew overall, but not how much it rose or fell in between.

It suits money invested once. In a SIP, the first instalment stays invested for years and the last one for only a few weeks, and CAGR has no way to count that. XIRR does: it works out one yearly return using the amount and date of every payment.`,
  'irr-calculator': `IRR, or internal rate of return, is the yearly return on an investment with several payments in or out. It is the one rate at which the money you pay in would grow to exactly what you get back.

The timing of each payment counts as well as the amount. Money that comes back early can be invested again, so the sooner you receive it, the higher the IRR.

IRR assumes that payments are exactly one year apart. If yours fall on other dates, as in a SIP, use XIRR, which finds the same yearly return from the actual date of every payment. Either one lets you compare an insurance policy, a SIP and a property on a single number.`,
  'rent-vs-buy-calculator': `Buying a home leaves you better off than renting only if you stay in it long enough.

In the first years, buying costs more. You pay stamp duty and registration at the start, and a large part of each EMI is interest, which adds nothing to your share of the home.

In later years, buying can cost less than renting. The home may rise in value, your EMIs repay more of the loan, and rent keeps going up while you no longer pay it.

Renting is better when the rent is low for a home of that price and you actually invest the money you save. If you may move within a few years, renting is usually the safer choice.`,
  'real-return-calculator': `Real return is what an investment earns after tax and inflation. It tells you whether your money can buy more than before, or less.

Tax comes off the interest first. Then compare what is left with the rise in prices. If prices rose faster, you can buy less than before, even though your balance is larger.

You pay tax on the whole interest, including the part that only makes up for rising prices. That is why a fixed deposit taxed at a high slab rate can lose buying power while its balance grows. For money you will not need for many years, compare options on the real return, not the advertised rate.`,
  'insurance-policy-return-calculator': `The return on an endowment, money-back or income policy is the one yearly rate at which your premiums would grow to exactly what the policy pays you. This rate is called the IRR.

The maturity amount alone can mislead you. It looks large, but you paid premiums for many years and waited longer still to get the money. Part of each premium also paid for life cover and the insurer's costs, so it earned nothing.

Compare the policy with a term plan, which gives life cover at a far lower premium, plus an investment of the money you save. Choose whichever leaves your family better protected and pays you more.`,
  // Savings and government schemes
  'fd-calculator': `A fixed deposit (FD) pays the rate fixed on the day you open it, for the whole tenure, even if bank rates change later.

Banks usually add the interest every three months. That interest then earns interest too, so you earn slightly more than the quoted rate. If you take the interest as a monthly or quarterly payout, you give up this extra growth.

The interest is taxed at your slab rate. Banks deduct tax at source (TDS) once it crosses ${rs(SAVINGS_TAX.tds.above)} per year, or ${short(SAVINGS_TAX.tds.aboveSenior)} for senior citizens. TDS is only an advance, so you settle the exact tax when you file your return.`,
  'rd-calculator': `A recurring deposit (RD) takes a fixed amount every month, at a rate fixed on the day you open it. It suits anyone who saves from a monthly salary.

An RD earns less than a fixed deposit of the same total at the same rate, because your money goes in slowly. The first instalment earns interest for the whole term, and the last one for only one month. Taken together, the interest is roughly half of what the fixed deposit would pay.

Banks usually add the interest every three months, and it is taxed at your slab rate.`,
  'ppf-calculator': `The Public Provident Fund (PPF) is a government savings account that runs for ${PPF.termYears} years. It accepts up to ${short(PPF.maxYear)} per year and pays ${pct(PPF.ratePct)} for ${QUARTER}. The Government reviews the rate every quarter, and a new rate applies to your whole balance.

The date of each deposit matters. Interest for each month is calculated on the lowest balance from the 5th to the end of the month, so money deposited after the 5th earns nothing for that month.

If you can, deposit the full year's amount by 5 April. It then earns interest for all twelve months.`,
  'sukanya-samriddhi-calculator': `Sukanya Samriddhi Yojana is a government savings account for a girl, opened by a parent or guardian before she turns ${SSA.maxAgeAtOpening}. It pays ${pct(SSA.ratePct)} for ${QUARTER}, and the Government reviews the rate every quarter.

You deposit up to ${short(SSA.maxYear)} per year for ${SSA.depositYears} years. The account matures ${SSA.termYears} years after opening. For the last ${SSA.termYears - SSA.depositYears} years you deposit nothing, but the whole balance keeps earning interest.

The years are counted from the day you open the account, not from her birthday. The earlier you open it, the younger she is when the money is paid.`,
  'nsc-calculator': `The National Savings Certificate (NSC) is ${an(NSC.termMonths / 12)}-year post office deposit that pays ${pct(NSC.ratePct)} for ${QUARTER}. The rate is fixed on the day you buy it and does not change later.

Interest is added every year but paid only at maturity, together with your deposit. So NSC suits a goal five years away. It does not suit anyone who needs regular income.

The tax benefit depends on your regime. In the old regime, the deposit qualifies for the section 80C tax deduction. In the new regime it saves no tax, so compare its return after tax with a bank deposit's.`,
  'kisan-vikas-patra-calculator': `Kisan Vikas Patra (KVP) doubles your deposit in ${KVP.termMonths} months (${span(KVP.termMonths)}) at the ${pct(KVP.ratePct)} rate for ${QUARTER}. That period is fixed on the day you buy it, even if rates change later.

Interest is added every year, and you receive all of it with your deposit at maturity. There is no upper limit on how much you can put in.

KVP gives no section 80C tax deduction, and the interest is taxable. So what you keep after tax is less than double your money.`,
  'scss-calculator': `The Senior Citizens' Savings Scheme (SCSS) pays ${pct(SCSS.ratePct)} for ${QUARTER} to people aged ${SCSS.minAge} or older, on deposits up to ${short(SCSS.max)}. The rate on the day you open the account stays fixed for ${SCSS.termMonths / 12} years.

Interest reaches you every quarter, so it can pay for regular expenses in retirement. Use or reinvest each payment, because interest you leave unclaimed earns nothing further.

The interest is taxed at your slab rate. When you plan a budget around it, count what is left after tax.`,
  'post-office-fd-calculator': `A post office time deposit works like a bank fixed deposit. You choose a term of ${TD.terms.map((t) => t.years).slice(0, -1).join(', ')} or ${TD.terms.at(-1)!.years} years. The rate is ${pct(TD.terms[0]!.ratePct)} to ${pct(TD.terms.at(-1)!.ratePct)} for ${QUARTER}, and yours stays fixed from the day you open it.

Interest is worked out every three months but paid to you once a year. Since it leaves the account, the deposit itself does not grow. If you do not need the income, invest each payment again.

Only the ${TD.terms.at(-1)!.years}-year deposit qualifies for the section 80C tax deduction, and only in the old tax regime.`,
  'post-office-monthly-income-scheme-calculator': `The Post Office Monthly Income Scheme (POMIS) turns a deposit into a fixed monthly income. It pays ${pct(MIS.ratePct)} per year for ${QUARTER}, in monthly payments for ${MIS.termMonths / 12} years, and then returns your deposit.

One person can deposit up to ${short(MIS.maxSingle)}, and a joint account can hold up to ${short(MIS.maxJoint)}.

Your monthly income is fixed on the day you open the account and never rises. Prices do rise, so the same payment buys a little less every year. POMIS suits money you want to live on now, not savings you want to grow.`,
  'epf-calculator': `Every month, ${EPF_DATA.employeePct.value}% of your basic pay and dearness allowance goes into the Employees' Provident Fund (EPF), and your employer adds the same.

Not all of your employer's share reaches your EPF balance. A part of it goes to the pension scheme: ${EPF_DATA.epsPctOfEmployer.value}% of your pay, counted on pay up to ${rs(EPF_DATA.wageCeilingMonth.value)} per month. Only the rest is added to your balance.

The interest rate is announced every year, most recently ${pct(EPF_DATA.interestPct.value)}. When you change jobs, transfer the balance to your new account instead of withdrawing it, so that it keeps earning interest on interest.`,
  'nps-calculator': `The National Pension System (NPS) invests your contributions in funds linked to the market until you leave it, usually at ${NPS_DATA.exit.orAtAge}. If you then have more than ${short(FREE.middleBandUpTo)}, the money is split in two:

- Cash: You can withdraw up to ${100 - FREE.minAnnuityPct}% at once.
- Pension: At least ${FREE.minAnnuityPct}% must buy an annuity, which pays you a regular pension for life. For government employees, it is at least ${STATE.minAnnuityPct}%.

Nobody can promise the pension in advance. It depends on how your funds perform and on the annuity rate on the day you retire.`,
  'gratuity-calculator': `Gratuity is a payment from your employer for long service. It equals ${GRATUITY_DATA.daysPerYear.value} days' pay for every year you worked there.

To find it, take your last monthly basic pay and dearness allowance. Divide by ${GRATUITY_DATA.daysInMonth.value} working days to get one day's pay, then multiply by ${GRATUITY_DATA.daysPerYear.value} and by your years of service.

It is usually payable after ${GRATUITY_DATA.minYears.value} years, and a part year of more than ${GRATUITY_DATA.partYearOverMonths.value} months counts as a full year. The statutory maximum is ${short(GRATUITY_DATA.ceiling.value)}, though some employers pay more.`,
  // Tax and salary
  'income-tax-calculator': `In FY ${TAX.taxYear}, a salary of up to ${NIL} pays zero income tax in the new regime, which applies unless you choose the old one. The ${rs(TAX.new.standardDeduction)} standard deduction brings it down to ${short(TAX.new.rebate.incomeUpTo)}, and a rebate cancels the tax on income up to that level.

On a higher salary, you pay tax slab by slab. Each rate applies only to the income inside its own slab, so moving into a higher slab does not raise the tax on what you earned before. ${an(TAX.cessPct, 'A')}% cess is then added to the tax.

The old regime has higher rates but lets you deduct section 80C investments, HRA and home loan interest. It costs less only when those deductions are large enough to outweigh its higher rates.`,
  'salary-calculator': `In-hand salary is lower than CTC because a part of your CTC never reaches your bank account.

- Not paid to you monthly: Your CTC includes your employer's PF contribution and gratuity. What remains is your gross salary.
- Deducted from your pay: Your own PF, professional tax and income tax come out of gross salary. The PF is still your money, saved for retirement.

In FY ${TAX.taxYear}, the new regime charges zero income tax on a gross salary of up to ${NIL}. The ${rs(TAX.new.standardDeduction)} standard deduction brings it to ${short(TAX.new.rebate.incomeUpTo)}, and a rebate cancels the tax on that. When you compare two offers, ask for the full breakup, because the same CTC can pay different amounts in hand.`,
  'hra-calculator': `House rent allowance (HRA) is tax-free up to the lowest of three amounts:

- The HRA your employer pays you
- Your rent, less ${HRA.rentAboveSalaryPct}% of your salary
- ${HRA.namedCitiesPct}% of your salary in eight metro cities, or ${HRA.otherPlacesPct}% elsewhere

Salary here means basic pay, plus dearness allowance if it counts for retirement benefits. Any HRA above the lowest amount is taxed. If your rent is less than a tenth of your salary, the second amount is zero, so all of your HRA is taxed.

The exemption applies only in the old tax regime. Compare your total tax in both regimes first, because HRA alone may not make the old one cheaper.`,
  'capital-gains-tax-calculator': `Capital gain is the sale price less the purchase price and selling costs. The tax on it depends on what you sold and how long you held it.

- Listed shares and equity funds: If you held them for over ${CG.holding.listedMonths} months, the tax is ${pct(E.longPct)} on yearly gains above ${short(E.longExemptAYear)}. If you sold earlier, the whole gain is taxed at ${pct(E.shortPct)}.
- Property and gold: If you held them for over ${CG.holding.otherMonths} months, the tax is ${pct(CG.other.longPct)}. If you sold earlier, the gain is added to your income and taxed at your slab rate.

Check the holding period before you sell. If you are only a few weeks short of it, waiting can lower the tax.`,
  'gst-calculator': `GST is a tax added to the price of goods and services. Most are taxed at ${LOW}% or ${STANDARD}%, and a few at ${HIGH}%.

- To add GST: Multiply the price by the rate and add the result. On a sale within one state, half goes to the centre (CGST) and half to the state (SGST). On a sale to another state, all of it is IGST.
- To remove GST: For ${STANDARD}% GST, divide the total by ${1 + STANDARD / 100}. A price of ₹100 becomes ₹${100 + STANDARD} with the tax, so dividing takes you back to the original price.

Do not remove GST by subtracting ${STANDARD}% from the total. The tax was charged on the smaller price before GST, so subtracting it from the larger total takes off too much.`,
  // Money basics
  'percentage-calculator': `A percentage is a number expressed as a part of 100. Most questions need one of three sums:

- A percentage of an amount: Multiply the two and divide by 100.
- One number as a percentage of another: Divide the first by the second and multiply by 100.
- An increase or decrease: Divide the change by the original value, not the new one, and multiply by 100.

The value you start from matters. A price that falls by half must double to recover, because the rise is measured on the lower price.`,
  'discount-calculator': `A discount is a percentage taken off the marked price, and you pay the rest.

Two discounts do not simply add up. A coupon or card offer applies to the price that is already reduced, so it takes off fewer rupees than it would on the full price. That is why two discounts always save less than their percentages added together.

Compare offers on the final price you pay, not on the size of the discount. A large discount on a high marked price can cost more than a small discount elsewhere.`,
  'profit-margin-calculator': `Profit margin is profit as a percentage of the selling price. Markup is the same profit as a percentage of the cost.

On a profitable sale, the cost is lower than the price. So the same rupees of profit are a larger share of the cost, and markup is always the higher figure.

Do not confuse the two when you set a price. For a 20% margin, the cost must be the other 80% of the price, so divide the cost by 0.80. If you add 20% to the cost instead, your margin is lower than you planned.`,
  'depreciation-calculator': `Depreciation spreads the cost of an asset over the years you use it, instead of counting the whole cost in the year you buy it. There are two common methods:

- Straight-line method (SLM): The charge is the same every year. It suits assets that wear out evenly, such as furniture.
- Written-down value method (WDV): The charge is a fixed percentage of the value that remains, so it is highest in the first year and falls after that. It suits assets that lose value early, such as vehicles and computers.

Company accounts and income tax returns follow their own depreciation rates, so the same asset can have a different value in each.`,
  'salary-hike-calculator': `A salary hike is the increase in pay divided by your current salary, shown as a percentage.

Compare CTC with CTC, or in-hand with in-hand. Part of a higher CTC may go to PF, or to variable pay that you do not receive every month, so your bank credit can rise by less than the hike you were offered.

Then compare the hike with inflation. If prices rise faster than your salary, you can buy less than before, even though you earn more.`,
  'net-worth-calculator': `Net worth is everything you own less everything you owe. It shows your real position better than income does, because a high salary with large loans can still leave you owning very little.

Value each asset at what it would sell for today, not at what you paid. Then subtract every loan, including credit card dues.

A home or a locked retirement account counts, but you cannot spend it quickly. So also check your liquid net worth, which leaves those out and shows the money you could use in an emergency. Repeat this once a year to see whether it is growing.`,
  'inflation-calculator': `Inflation raises the cost of the same goods every year, and it compounds: each rise applies to prices that have already gone up. Over a long period, even moderate inflation multiplies your expenses.

This matters most for goals that are years away. If you save for a child's college at today's fees, you will fall short, because you will pay the fees of that year.

Cash loses value for the same reason. For your savings to buy more in future than they do today, they must earn more than inflation after tax.`,
  'purchasing-power-calculator': `Purchasing power is what your money can actually buy. When prices rise, the same rupees buy fewer goods, even though the amount in your account has not changed.

The loss adds up year after year. Money that sits idle for a long time can lose a large part of its value without a single rupee being spent.

To hold its purchasing power, your money must grow at least as fast as prices, after tax. Keep enough cash for emergencies, and put the rest where it has a fair chance of doing that.`,
  'present-value-calculator': `Present value is what a future payment is worth today.

Money you have now can be invested and grow, so the same amount received later is worth less. The longer the wait, and the higher the return you could earn meanwhile, the lower its present value.

Use it to compare money received at different times, such as a lump sum today against a larger amount after some years. Convert the later amount to its present value, then choose the higher of the two. The return you assume decides the result, so use one you could really earn.`,
  'doubling-time-calculator': `To find how many years money takes to double, divide 72 by its yearly rate of return. At 6%, money doubles in about 12 years (72 ÷ 6). This shortcut is called the rule of 72.

Money doubles sooner than simple interest would suggest, because each year's return earns further returns. The rule works for prices and unpaid debt too, since both grow in the same way.

The shortcut is close for rates between 6% and 10%. Outside that range the error grows, so use the exact figure.`,
  'compound-interest-calculator': `Compound interest is earned on the principal and on the interest already added to it. Simple interest is earned on the principal alone.

With compounding, the balance is larger every year, so the same rate adds more rupees each time. The gap over simple interest widens with a higher rate, a longer tenure, and interest that is added more often.

When you save, the longer the money stays, the more of its growth is interest earned on earlier interest. On an unpaid loan or credit card, the same effect works against you.`,
  'simple-interest-calculator': `Simple interest is charged only on the original principal: principal × rate × years ÷ 100. Interest already due earns nothing further, so the interest is the same every year.

It is common in private and short-term loans. Before you agree to one, ask whether the rate is per month or per year. A rate of 2% per month is 24% per year.

Most bank deposits use compound interest instead. Each year's interest is added to the balance and earns interest too, so over several years they earn more at the same rate.`,
  'effective-annual-rate-calculator': `The effective annual rate is the yearly rate you actually earn or pay. It is higher than the quoted rate whenever interest is added more than once a year, because each addition earns interest for the rest of that year.

So two deposits with the same quoted rate can pay different amounts. One that adds interest every month pays slightly more than one that adds it every quarter, and both pay more than one that adds it once a year.

Convert each offer to its effective rate before you compare them. The same applies to loans, where more frequent interest costs you more.`,
  'daily-interest-calculator': `Interest per day is the amount you owe multiplied by the yearly rate and divided by 365.

You pay interest only for the days you owe the money. If you repay ten days early, you save exactly ten days' interest.

This matters most on an overdraft or cash credit account, where interest is calculated on each day's balance. Every deposit lowers the balance and cuts the interest from that day, so put customer payments into the account as soon as they arrive, even if you will need the money again next week.`,
};
