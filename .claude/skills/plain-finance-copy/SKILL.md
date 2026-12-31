---
name: plain-finance-copy
description: Mandatory writing standard for all user-facing copy on ArthaGanit, Arthametic, and any Indian finance website or calculator. Enforces simple causal explanations with no skipped step, natural Indian banking English, zero fictional personas, and self-contained AI-Overview Answer Boxes. Must be loaded before writing or editing any page, heading, Answer Box, FAQ, or calculator text.
---

# Plain Finance Copy (Mandatory Standard)

Every word on a finance website has one job: help an Indian borrower, salaried earner or business owner understand a rule and act on it. Write the way a calm, sharp Indian credit officer explains a rule across a desk. Never like a textbook, a brochure, or a CA's shorthand.

Settled by the owner on 29-12-2026, and joined on 31-12-2026 to their **[Indian credit language reference](../../../docs/copy/indian-credit-language-reference.md)**, the authority on banking terms, on why each bank rule exists and on how banks work out a limit. Read its section 3 for the topic you are writing on. This file is how to write; where the two differ on a word, this file wins. Rules 1 to 6 bind every page.

## The voice: a credit officer across the desk

Copy goes wrong in two opposite ways. The third voice is ours.

1. **Clipped machine copy:** "Expected rent a month is counted at ₹40,000 of ₹66,667 a month." It is code turned into words, and it leaves out why.
2. **Bank-circular English:** "requisite margin to be ensured", "extant guidelines". It is accurate, and nobody speaks it.
3. **The credit officer across the desk:** the exact banking term in a plain, active sentence that gives the cause, said calmly to an applicant with their file open.

Answer aloud first: *who does what? why? what can I do about it?* Then write those answers, in that order. Start with who (banks, you, RBI), never with a noun pile. Longer and clear beats short and clever: never drop "because", "so", "your" or "the" to save a line.

### Every callout has three parts, in this order

A shortfall, a warning, a limit or a "no loan" message says:

1. **The rule, and its reason:** what banks check, and what goes wrong without it.
2. **The reader's own figures** put into it.
3. **What they can do** about it.

> *(rule)* Banks let all your EMIs together take only a share of your income (50% here, called FOIR), *(reason)* so that the rest is left for living expenses. *(figures)* This limits your loan to ₹32.66 lakh, although RBI's limit would allow ₹48 lakh on this home. *(action)* You need a ₹48 lakh loan to buy this ₹60 lakh home, so choose one option or combine them.

**A result is not a reason.** "You must pay 20% yourself, so the bank lends at most 80%" says one thing twice and still leaves the reader asking why. `tests/copy-hygiene.test.ts` reads the gaps and "no loan" messages of the loan pages with their figures in, and fails on one with a part missing. The one line under an answer (`insight`, 98 characters) has no room for all three: it says the figures and the action, and the block under the calculator says the rest.

### Say which limit decides the loan, and give the one that does not

A secured loan is the lowest of what the income supports, what may be lent on the property, and what the buyer needs. Each has its own cure. More savings cannot raise a loan that income limits, and more income cannot raise a loan that the property limits. So never write only "Not needed": write "Your income already supports ₹70.79 lakh, so more income would not raise the loan. The property's value sets the limit here."

### Why each bank rule exists

Take the reason from here, in words that fit the sentence. A rule that is not in this table needs its reason found (the reference, section 3) before it is written about. Never guess one.

| The rule | Its reason |
|---|---|
| FOIR, the share of income allowed for all EMIs | so that the rest is left for living expenses |
| Running EMIs are deducted | your income already pays them |
| An EMI ending within 12 months is not deducted | it stops soon after the new loan starts |
| Margin (down payment); RBI's LTV limit | so that the property still covers the loan if prices fall |
| The full price is arranged before the loan is released | so that the sale is completed |
| An income is counted only up to retirement or exit age | the EMI is paid from income, so an income counts only while it lasts |
| Only a part of bonus or variable pay | it can change every year |
| Only a part of expected rent | to allow for vacancy and upkeep |
| Business income as the filed ITRs show it, over 2 to 3 years | it changes from year to year |
| Depreciation is added back | it is not paid out in cash |
| Interest in the accounts is added back | the full EMI is deducted too, so it would be counted twice |
| Equal principal gives a smaller loan | the first instalment is the highest, and it must be within your repayment capacity |
| A floating rate is tested 1 point higher | the rate can rise during the loan |
| DSCR above 1 | it leaves a cushion for a bad year |
| Existing loans are counted in the DSCR | the cash that repays the new loan pays them too |
| Drawings are deducted before the DSCR | living expenses are paid from the same cash |
| A short moratorium | so that repayment starts soon after the project begins to earn |
| A working-capital limit is worked out from sales (turnover method) | the stock and debtors a business needs grow with its sales |
| … or from current assets (second method) | so that it pays only for stock and debtors |
| Long-term funds pay for a part of the current assets | so that the business does not run only on short-term borrowing |
| Promoters' loans count as capital only if they stay | money the promoters can take back is still a debt |
| Security worth more than the loan | assets sell for less when sold in a hurry |

### The banking term, not a foreign or a circular one

| Write | Not (code or US English) | Not (circular English) |
|---|---|---|
| maximum eligible loan, eligible loan amount | loan sizing, borrowing ceiling | permissible quantum |
| FOIR; net take-home pay | DTI, income ratio | NTHP stipulation |
| margin (down payment), from own sources | equity injection, skin in the game | requisite margin |
| market value; loan-to-value (LTV) | home price, appraisal guess | EVR RSV |
| cash profit (PAT + depreciation) | free earnings, net take | net of tax before depreciation |
| regular monthly salary; one-time payments | paycheck spike, extra pay | bunched receipts |
| moratorium; pre-EMI interest; notional EMI | grace window, payment pause | holiday period reckoned |
| entry age, exit age | work-life cutoff | superannuation ceiling |
| standard EMI, equal principal, step-up EMI | graduated pay, declining pay | negotiated repayment |
| loan takeover (balance transfer) | refinance swap, loan switch | takeover of borrowal account |
| Personal loan 1 (₹10,956/month), Existing loan 1 | Loan 1, debt item | existing borrowal liabilities |
| Legal Scrutiny Report, valuation report, Encumbrance Certificate | house inspection, title check | obtention of LSR, EC |

- **Write** "deduct from", "your income supports", "limits the loan to", "per month". **Not** "comes off", "carries", "caps out at", "room for the EMI", "a month".
- **"Banks" only where it is true.** Home loan pages follow RBI's rule for banks, so they say "banks". For a personal, car or property loan write "banks and NBFCs". Say "the lender" or "your lender" for the one the reader chooses. Never change such a word by machine.
- **The article follows the figure as it is said:** "an 8.5% rate", "an ₹80 lakh loan", "a ₹5 lakh loan". Where the figure is a slot, use `an()` (`src/kit/format.ts`).
- **A bank may be named here.** This site compares banks' products (the owner, 31-12-2026). Take the figure from the bank's own page with its date, and never suggest a connection with the bank. The rule against naming banks is ArthaGanit's.

## 1. Length: guard the paragraph, never the total

- **There is no word limit on a Summary, a guide or a page, and no test may add one.** Hard limits made us cut the middle step out of explanations and delete useful questions.
- **One paragraph or bullet is 75 words at most** (aim for 60), so that it never becomes a wall on a phone. An answer to a question is one paragraph, so the same limit holds there.
- When a Summary needs more room, use **two or three short paragraphs**, or **one lead sentence and two or three bullets**. Never one dense block.
- Past about 160 words the audit prints a note. It is a nudge to reread, not a failure. No limit is not a licence: cut any sentence the reader would not miss.

## 2. Simple language, and no skipped step

- The reader is an intelligent everyday earner who understands rupees and percentages. They are not a tax practitioner. Write `pays zero income tax`, never `bears no income tax`.
- **Go A → B → C.** Never jump from A to D. Each sentence should answer the question the one before it raises.
- **Say what a term does, then name it.** *Marginal relief, FOIR, XIRR, LTV, surcharge, moratorium* never stand alone: "RBI limits the loan to a share of what the home is worth, called loan-to-value or LTV."
- **Close every list you open.** If sentence 1 names three limits, explain all three.
- Use the words real borrowers and bankers use: *variable cost, principal, existing EMI, margin money, moratorium, sanction, lakh, crore*. Never invent a riddle to avoid a normal term ("the costs that rise with sales").

**The test:** put a finger on each number and each term. Can the reader say where it came from, using only the words around it?

## 3. Bridge or cut: do not cram the Summary

A Summary answers the reader's main question, honestly, with no riddles. It does not have to hold every edge case or a four-step proof. Every number in it must be one of two things:

1. **A headline rule or answer:** the ₹75,000 standard deduction, the ₹12 lakh rebate limit, RBI's 90%/80%/75%, ₹1,00,309 per month in hand.
2. **A figure with its plain arithmetic right beside it:** "you are just ₹7,350 above ₹12 lakh, so your base tax for the year is ₹7,350, which becomes ₹7,640 with 4% cess".

If a figure takes three or four steps to prove, **leave it out of the Summary** and prove it in a numbered section of its own (the ₹8 lakh of deductions in the tax regime guide). If you take a figure out, check that the page really proves it further down.

- **Never open with a vague pronoun:** "That is ₹X", "It comes to ₹X". Name the thing: "Income tax is ₹6,486 per month".
- **Compare like with like:** monthly tax with monthly tax, never monthly tax with taxable income.
- **Never say what the tax "would have been"** in a Summary. That sum belongs in the working or a question.
- **Make the monthly and yearly tax agree.** Whenever a base annual tax (before 4% cess) becomes a monthly tax (with cess), print the annual figure with cess beside it, so that annual ÷ 12 = monthly on a calculator: "your base tax for the year is ₹7,350, which becomes ₹7,640 with 4% cess, or ₹637 per month". `tests/summaries.test.ts` holds this on every salary page.

## 4. Rupees forward, never algebra backward

Explain a ratio the way a person would work it out with money in hand.

- **Forward:** "Without extra deductions, the old regime starts ₹2.40 lakh behind. At a 30% tax rate, every ₹1 lakh of deductions saves ₹30,000 in tax. So it takes ₹8 lakh of deductions (8 × ₹30,000 = ₹2.40 lakh) just to catch up. Say "₹8 lakh", never "8 lots of ₹1 lakh"."
- **Backward (never):** "Dividing ₹2.40 lakh by 30% gives ₹8 lakh."

A proof of this kind stands in short numbered steps. Each step opens with its conclusion in bold, then shows the money.

## 5. Written fresh for its own page

- **No template cadence.** Sibling pages (14 LPA and 15 LPA) share facts, never sentences. Read two siblings side by side: if only the numbers differ, rewrite one.
- **General topic page** (no amount in the search): the universal rule, why it works, and the official thresholds. Never a rupee figure from the page's demo case.
- **Specific-amount page** (`15-lpa-in-hand-salary`, `40-lakh-home-loan`): the first sentence gives the calculated answer for that amount, with its assumptions in the same breath. Then the one rule that drives it.
- **Stay on the page's own topic.** On a specific-amount page, explain that amount's own numbers first: its taxable income, its annual tax, its monthly tax. A neighbouring bracket's exception gets one sentence of contrast at most, never half the Summary. The full comparison goes in a question.
- **No made-up person or business,** on a page, in a table or in a sample: *a salaried borrower, a dairy farm, a 25-room hotel*. The one exception is a downloadable specimen bank paper, whose sample borrower stays as issued.
- **A Summary stands alone** when a search engine lifts it: no "below", "above" or "calculator" pointing at the page.
- **No hype or throat-clearing:** *delve, foster, leverage, utilize, facilitate, empower, streamline, robust, seamless, unlock, navigate, comprehensive, game changer, realm, paramount, "in today's", "when it comes to"*. Never print the phrase "first principles".
- Never compare with, or belittle, CAs, accountants or consultants.

## 5a. Subtitles, headings and turns of phrase (the owner, 30-12-2026)

A phrase list does not catch this kind of slop: every word is ordinary, and the sentence is still a slogan. So read each line and ask, *would a credit officer say this to a customer across the desk?*

- **A line under a title names what the page holds, in plain nouns.** Never a teaser of "why …, how …, and what …".
  - Bad: "Why profit is not cash, how banks size a limit, and what frees money."
  - Good: "Cash conversion cycle, bank assessment methods and ways to reduce working capital."
- **A heading names its section:** "How the APR is calculated", never "How charges become part of the yearly rate" or "The charges people miss".
- **Money, rates and offers do not act.** Cash is not *freed*, does not *sit*, *wait* or *come back*. An offer does not *win*, *start behind*, *catch up* or *turn around*. Say who pays, receives or saves: "Collecting 10 days sooner reduces receivables by ₹5.48 lakh"; "Offer A is cheaper after 5 years 6 months".
- **No clever one-liner:** "Growth takes cash before it gives any", "This money comes back, but it does not stay", "Small changes add up".
- **No announcing:** "asks one question:", "But look at the APRs", "Two costs decide it". Say the thing itself.
- **Use the bank's own verb:** a bank *fixes*, *assesses* or *sanctions* a limit. It does not *size* one.

## 6. Rates and periods, the Indian way

- Interest rates: `p.a.` or `per year`. Never `10.25% a year`.
- Labels and headings: an adjective (`Monthly in-hand salary`, `Annual fee`), or `per month` / `/month`. Never `In-hand salary a month`.
- Prose: `per month`, `per year`. "Once a year" and "in a year" are plain speech and stay.
- Never mix *per* and *a* in one label: `Monthly rent per sq ft`.

## 7. Two-Voice Boundary (Website vs. Issued Bank Papers)

- **Website (ArthaGanit & Arthametic):** Direct, calm, modern Indian plain English. Speaks to "you" where natural. Uses standard Indian credit/tax terms without fluff or fictional personas.
- **Issued Bank Papers (PDF, Word, Excel on ArthaGanit):** Third-person institutional Indian banking and CA English (*Promoter's contribution, Term loan sought, Cash available for debt service, Debt service*). Never alter issued paper baselines during website copy cleanups.

## 8. Sources

- Cite only originating authorities: Acts, Ministries, the Gazette, CBIC, RBI, SEBI, IRDAI, PFRDA, NABARD, SIDBI, CGTMSE, FSSAI, and a bank's own circular for its own product.
- Where no regulator fixes a norm (FOIR, a sector's DSCR), say that lenders set their own.

## 9. Before every PR: read it aloud

1. **First-time earner:** would someone with no CA follow every line? Is any middle step missing?
2. **Every number:** headline, or bridged beside it? If neither, cut it.
3. **Every term:** said in plain words before it is named?
4. **Every list:** closed?
5. **Every ratio:** told forward in rupees?
6. **Every paragraph:** 75 words or fewer?
7. **On a calculator:** does each annual figure ÷ 12 give the monthly one beside it?
8. **On an amount's page:** is this mostly about its own numbers, and not its neighbour's?
9. **Lifted off the page:** still whole, with nothing pointing "above" or "below"?
10. **Beside its sibling:** different sentences, or only different numbers?
11. **Out loud:** would a person actually say this?
12. **Rates and labels:** `p.a.`, `per month`, `Monthly …`?
13. **Subtitles and headings:** does each one name what is there, or does it tease? Read them alone, one after another.
14. **Finished, on extreme cases:** run `npm run copy` and read the changed lines of `docs/copy-deck.txt`. A shortfall says all three amounts (what there is, what is needed, the gap). A figure of nil gets a sentence of its own: "You have entered none", never "You entered ₹0".
15. **A cold reader:** for a new page, give the finished text to a reader who has not seen your reasons, named as one person ("a shop owner who sells on credit"), and rewrite what they had to read twice.

16. **`npm run hygiene`** after the build. It holds rates and periods, loans named by their kind, circular English and the article before a figure, over the source, the deck and every built page.

### Calibrate before a batch

When one pattern will be repeated over many pages:

1. Write 3 to 5 pages that differ most, and read each as printed, with its real figures.
2. Show the owner before and after. **Wait for the owner's yes.**
3. Only then carry the pattern to the rest, writing each page fresh, and read every one as printed.

If the owner flags one page of a batch, the pattern failed: go back to step 1.

## 10. Calibrated examples

**1. A proof crammed into a Summary** (new vs old tax regime)

- **Bad:** "Above ₹12.75 lakh, the old regime costs less only with large extra deductions: usually over ₹8 lakh once salary crosses ₹24.75 lakh, where both regimes tax extra income at 30%."
- **Why it fails:** ₹8 lakh and ₹24.75 lakh come from nowhere, and the reason given for them is a riddle.
- **Good:** "Above ₹12.75 lakh, the same salary starts with a higher tax bill in the old regime. Switching to it saves money only when your deductions cut enough tax to wipe out that difference." The ₹8 lakh is proved in four steps in its own section.

**2. The cause left out** (15 LPA in-hand salary)

- **Bad:** "There, taxable income sits just above the ₹12 lakh tax-free limit, so tax is capped to protect your extra pay. At 15 LPA, full slab rates apply."
- **Why it fails:** capped at what? How does a ₹14 lakh CTC come to sit just above ₹12 lakh? And why does the cap stop at 15 LPA?
- **Better, and still wrong:** two of the three paragraphs explained the rule at 14 LPA, and 15 LPA's own taxable income was missing.
- **Good:** "After employer PF, gratuity and the ₹75,000 standard deduction, your taxable income is ₹12,98,940. Because the ₹98,940 above the ₹12 lakh tax-free limit is higher than the normal slab tax (₹74,841), full slab rates apply. They bring annual tax to ₹77,830 with 4% cess, or ₹6,486 per month." Then one sentence of contrast with 14 LPA. The side-by-side sum is in a question.

**3. A list packed into one block** (home loan eligibility)

- **Bad:** one paragraph with "The first is … The second is … The third is …" and seven percentages.
- **Good:** a lead sentence naming income, property value and down payment, then one bullet for each, saying what it limits and what the reader can do about it.

**4. A term used to explain a term** (CAGR)

- **Bad:** "For several payments, such as a SIP, use XIRR, a yearly return that counts the date of each payment."
- **Why it fails:** it says what to use, not why CAGR cannot do it.
- **Good:** "In a SIP, the first instalment stays invested for years and the last one for only a few weeks, and CAGR has no way to count that. XIRR does: it works out one yearly return using the amount and date of every payment."

### Twelve pairs on loans

The figures are the reference's examples. Never copy one onto a page: figures come from the engine, and a rule's number from `engine/data/` with its source.

| About | Not this | This |
|---|---|---|
| Expected rent | Expected rent a month is counted at ₹40,000 of ₹66,667 a month. | Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, subject to a valuer's rent estimate. |
| Retirement | ₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. | Because the loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure. |
| Running EMIs | Loan 1: ₹10,956 a month. Closing it adds ₹52,86,000. | If you close Personal loan 1 (₹10,956 per month) and Vehicle loan 1 (₹11,152 per month), banks no longer deduct ₹22,108 per month from your repayment capacity, so your home loan can be up to ₹25.56 lakh larger, subject to the property's LTV limit. |
| Closing a loan | Loan closure net benefit positive. | If you pay ₹7 lakh to close Personal loan 1, its EMI is no longer deducted and your home loan can be ₹17.35 lakh larger over 20 years. After paying the ₹7 lakh, you have ₹10.35 lakh more for the purchase. |
| An EMI about to end | Loan 2 ends in 9 months. | Vehicle loan 1 (₹8,500 per month) has only 9 EMIs left. Most banks do not deduct an EMI that ends within 12 months, so you may not need to close it before applying. |
| Bonus | Bonus averaged at 50% a year. | Your average annual bonus is ₹2,40,000. Banks typically count 50% of a regular bonus, which adds ₹10,000 per month to your eligible income. |
| Depreciation | Net of tax before depreciation reckoned. | We add back annual depreciation (₹3.5 lakh) to your net profit because it is not paid out in cash, so your cash profit available for EMIs is higher. |
| Interest in the accounts | Interest added back to avoid double count. | Your profit is already after ₹1.8 lakh per year of loan interest. We add that interest back before deducting your full EMIs, so it is not counted twice. |
| Equal principal | ₹39,101 → ₹13,808/month (−₹10.79 L). | Starts at ₹39,101 per month and drops every month to ₹13,808. Saves ₹22.71 lakh in interest, but reduces your eligible loan by ₹10.79 lakh because banks test the first and highest payment against FOIR. |
| No headroom | Interest rate rise: +0.0% Very low. | At the maximum eligible loan, your FOIR is already at its limit. Any rise in the interest rate or fall in income reduces the eligible loan. |
| Moratorium | Holiday period interest added to principal. | Adding 12 months of moratorium interest to the loan raises the balance and leaves fewer months to repay it, so banks test eligibility on the higher EMI. |
| Stamp duty | Left out. A loan above ₹10 lakh does not cover them. | You pay stamp duty and registration charges from your own funds. RBI allows banks to add them to the project cost only when the house costs ₹10 lakh or less. |
