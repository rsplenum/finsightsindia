---
name: plain-finance-copy
description: Mandatory writing standard for all user-facing copy on ArthaGanit, Arthametic, and any Indian finance website or calculator. Enforces simple causal explanations with no skipped step, natural Indian banking English, zero fictional personas, and self-contained AI-Overview Answer Boxes. Must be loaded before writing or editing any page, heading, Answer Box, FAQ, or calculator text.
---

# Plain Finance Copy (Mandatory Standard)

Every word on a finance website has one job: help an Indian borrower, salaried earner or business owner understand a rule and act on it. Write the way a calm, sharp Indian credit officer explains a rule across a desk. Never like a textbook, a brochure, or a CA's shorthand.

Settled by the owner on 29-12-2026. Rules 1 to 6 bind every page. This file is the only copy standard; change it here, not in a second file.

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

### Calibrate before a batch

When one pattern will be repeated over many pages:

1. Write 3 to 5 pages that differ most, and read each as printed, with its real figures.
2. Show the owner before and after. **Wait for the owner's yes.**
3. Only then carry the pattern to the rest, writing each page fresh, and read every one as printed.

If the owner flags one page of a batch, the pattern failed: go back to step 1.

## 10. Calibrated examples from this site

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
