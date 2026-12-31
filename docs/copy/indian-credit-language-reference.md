# Indian Credit Language & Underwriting Reference

**Purpose:** how this site writes about Indian retail and business loans: labels, callouts, calculators and guides. It turns Indian banking practice into **plain, accurate English**, and keeps out both clipped machine copy and bank-circular English.

**How it is used.** This is the owner's standard of 30-12-2026, written first for the sister site ArthaGanit and brought here on 31-12-2026 to correct the copy across the whole site. The skill `plain-finance-copy` teaches it and `npm run hygiene` holds every page to it. Section 3 is how banks usually work, for writing explanations. It is not a source of figures: a number on a page comes from `engine/data/`, with its source and date, and lender practice is said to be that.

**What differs here from ArthaGanit** (the owner, 31-12-2026):

- **Banks may be named and compared on this site.** The rule that no bank is named belongs to ArthaGanit, which prepares papers for any bank. Here a bank's product may be named with the bank's own page and date as its source, and never so that a reader thinks the site is connected with that bank. A bank's internal committees, form numbers and circular numbers are not named on either site.
- **`/month`, not `/mo`,** where the room is short: "₹31,143/month".
- **No issued papers.** This site has pages only, so every sentence speaks to the reader: "you", active verbs.

---

## 1. The Three Voices of Finance Copy (Root-Cause Rule)

LLMs fail at Indian finance copy in two opposite ways:
1. **Telegraphic AI Slop:** Translating code variables literally into broken English (*"Expected rent a month is counted at ₹40,000 of ₹66,667 a month"*, *"₹61,42,000 − ₹56,29,000 = ₹5,13,000 less"*). It omits the *why*, sounds robotic, and confuses borrowers and credit officers alike.
2. **Bureaucratic Circular-ese:** Copying passive bank-circular legalese (*"obtention of LSR"*, *"extant guidelines in vogue"*, *"requisite margin to be ensured"*, *"availment of facility"*). It is accurate but alienating.
3. **Our voice, the credit officer across the desk:** Uses **exact Indian banking nouns and underwriting logic**, explained in **plain, active, cause-and-effect English**—as if a calm, experienced credit officer were walking an applicant or CA through their file across a desk.

### The Mandatory 3-Part Structure for Every Callout & Warning
Whenever the app explains a limit, haircut, shortfall, or bank check, follow this exact sequence:
1. **State the rule and its reason (the *why*):** What banks check, and what goes wrong without it. A result is not a reason: "You must pay 40% yourself, so the bank lends at most 60%" leaves the reader asking why.
2. **Apply it to the user's exact numbers:** Show the impact clearly in rupees/months.
3. **State the practical action:** What the applicant can do to improve or satisfy it.

> **Bad (AI Slop):** `₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. An income that stops during the loan reduces eligibility by ₹5,13,000.`  
> **Good (our voice):** `Because your loan must be repaid before retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure.`

---

## 2. Master Indian Banking Lexicon (Adopt vs. Ban)

| Concept | Ban: AI Slop / US-isms | Ban: Bureaucratic Circular-ese | Use | Meaning, and why it exists |
|---|---|---|---|---|
| **Time & rate units** | `a month`, `a year`, `per annum basis` | `p.m.`, `per mensem`, `extant ROI` | **`per month`** (or `/month` where room is short), **`per year`**, **`p.a.`** | Indian borrowers and CAs read `₹50,000 per month` and `8.45% p.a.` naturally; `a month` reads like machine-translated text. |
| **Loan sizing** | `loan sizing`, `borrowing ceiling`, `max borrow` | `permissible quantum of advance` | **`Eligible loan amount`** / **`maximum eligible loan`** | Always the **lowest** of what income supports, what property LTV allows, and what the borrower actually needs. |
| **Income-to-EMI test** | `DTI`, `debt load`, `income ratio` | `cut-backs / NTHP stipulation` | **`FOIR`** (share of monthly income going to EMIs) and **`Net Take Home Pay (NTHP)`** | Banks cap total EMIs (existing + proposed) so the household still has enough cash left every month to live on without defaulting. |
| **Own contribution** | `equity injection`, `cash outlay`, `skin in game` | `borrower's margin money brought in upfront` | **`Margin (down payment)`** from **`own sources`** (paid upfront or **`pro rata`**) | Banks never fund 100% of an asset; the borrower's own money absorbs initial price drops and prevents walking away. |
| **Property value** | `home price`, `appraisal guess`, `assessed worth` | `EVR RSV as per approved valuer` | **`Market value`** / **`Realizable Sale Value (RSV)`** and **`Loan-to-Value (LTV) ratio`** | Banks lend against what the property can actually fetch in a sale (valued by a panel engineer), not just what the seller asks. |
| **Self-employed income** | `owner profit`, `free earnings`, `net take` | `gross income net of tax before deducting depreciation as per ABS/ITAO` | **`Cash profit (PAT + Depreciation)`** averaged over the last 2–3 years' ITRs | Depreciation is a book tax deduction, not cash leaving the bank account—so banks add it back to Net Profit to measure real repayment cash. |
| **Salaried stability** | `paycheck spike`, `extra pay` | `abnormal increase / bunched receipts` | **`Regular monthly salary`** (excluding **`one-time or ad-hoc payments`**) | Banks verify the last 6 months' salary credits to ensure a single bonus or arrear does not inflate permanent repayment capacity. |
| **Moratorium** | `grace window`, `payment pause` | `holiday period with notional EMI` | **`Moratorium (holiday period)`**, **`pre-EMI interest`**, **`notional EMI`** | During construction, principal repayment pauses. If interest is not paid monthly, it adds to principal and raises the EMI over the remaining months. |
| **Age horizon** | `work-life cutoff`, `age limit` | `superannuation exit-age ceiling` | **`Entry age`** and **`Exit age`** (the age by which the loan must be fully repaid) | A loan cannot outlast the borrower's reliable earning years unless steady post-retirement income or a younger co-applicant backs it. |
| **Repayment modes** | `graduated pay`, `declining pay` | `PMI / negotiated repayment / ballooning` | **`Standard EMI`**, **`Equal principal`**, **`Step-up EMI`**, **`Overdraft (reducing drawing power)`** | Plain names that immediately tell the borrower how their monthly cash outflow behaves from Month 1 to the final month. |
| **Rate-hike cushion** | `rate shock margin`, `buffer room` | `adequate headroom for elongation of tenor` | **`Headroom for rate hikes`** (floating **`Repo-linked`** rate) | Floating home-loan rates move with RBI's Repo Rate; banks check whether income and remaining tenure can absorb a rate rise. |
| **Refinancing** | `refinance swap`, `loan switch` | `takeover of standard borrowal account` | **`Loan takeover (balance transfer)`** of a **`Standard`** (regular, no-overdue) loan | Banks only take over loans with clean repayment history (typically 6–12 EMIs paid) and zero overdues. |
| **Running obligations** | `Loan 1`, `Loan 2`, `debt item 1` | `existing borrowal liabilities` | **Named/typed loans:** `Personal loan 1 (₹10,956/month)`, `Vehicle loan 1` | Borrowers think in terms of *their* car loan or personal loan—never abstract database indices like `Loan 1`. |
| **Property & legal checks** | `house inspection`, `title check` | `obtention of LSR / EVR / EC / CERSAI / EM` | **`Legal Scrutiny Report (LSR)`**, **`Valuation Report (EVR)`**, **`Encumbrance Certificate (EC)`**, **`Equitable Mortgage (EM)`**, **`residual building life`** | Standard Indian legal and technical due diligence proving the borrower owns clear, marketable title and the building will outlast the loan. |

---

## 3. How Indian banks work out a retail or MSME loan

Use these verified underwriting rules to write accurate explanations, document checklists, and credit-officer notes across tools.

### 3.1 The "Lowest of Three Walls" Principle
Every secured loan amount in Indian banking is the **lowest of three independent ceilings**:
1. **Income / Repayment Capacity Wall:** Maximum loan whose EMI fits inside the borrower's allowed **FOIR / NTHP** (retail) or **DSCR ≥ 1.25** (business/corporate).
2. **Property / LTV Wall:** Maximum loan allowed after deducting mandatory **margin** from the lower of Agreement/Sale Value or Valuer's Market Value (under RBI LTV tiers).
3. **Need Wall:** Actual loan applied for (`Project Cost − Own Down Payment`).

*Copy principle:* Always tell the user **which wall is currently binding** (e.g., *"Your income limits the loan to ₹47.14 lakh, even though your property can support up to ₹1.50 crore"*). Adding more down payment cannot raise an income-capped loan; adding more income cannot raise an LTV-capped loan.

### 3.2 FOIR & Net Take Home Pay (NTHP)
* **Why:** A household needs a minimum rupee floor to pay for food, utilities, school fees, and emergencies. That is why Indian banks test **both** a percentage ceiling (FOIR, typically 50%–60% of monthly income) **and** a minimum **Net Take Home Pay (NTHP)** left over after all deductions and EMIs.
* **Practical pattern:** For lower/mid incomes (e.g., gross annual income up to ₹15 lakh), banks typically require at least **40% NTHP** (meaning total deductions + EMIs cannot exceed 60%). For higher incomes (above ₹15 lakh), banks often relax the percentage as long as an absolute rupee cushion (e.g., **₹50,000 per month** net take-home) remains.

### 3.3 Income Assessment: Salaried vs. Business / Self-Employed
* **Salaried applicants:**
  * Based on **regular monthly salary** verified against the **last 6 months' salary slips and bank statements**.
  * **One-time or ad-hoc payments** (arrears, joining bonuses, reimbursements) are stripped out so they don't overstate permanent monthly capacity.
  * **Annual performance bonus / variable pay:** Where regular over 2–3 years, banks typically average it and apply a conservative haircut (commonly **50%** ÷ 12 months) rather than counting 100%.
* **Business / Self-employed / Professionals:**
  * Based on **last 2–3 years' Income Tax Returns (ITRs)** and audited financials (where applicable).
  * **Cash Profit = Profit After Tax (PAT) + Depreciation.** Depreciation is a non-cash accounting expense and is added back to measure real cash available for EMIs.
  * **Avoiding double-deduction of interest:** If a business's Profit & Loss statement already deducts interest paid on existing term/vehicle/business loans to arrive at PAT, and the bank *also* deducts the full monthly EMIs of those running loans in FOIR, interest gets deducted twice. Credit officers add back the P&L interest on those existing loans when full EMIs are counted.
  * **Non-recurring gains excluded:** One-time windfalls—such as profit from selling land, shares, or machinery—are removed because they will not repeat next year.
  * **Partnership firms:** Depreciation and turnover are counted strictly in proportion to the applicant's **profit-sharing ratio**.
  * **Turnover / Digital Surrogates (micro & informal borrowers):** Where formal ITRs are thin, banks sometimes assess annual income as a conservative percentage of verified sales or bank credits (e.g., **5%–8% of GST/audited turnover**, or **20% of regular UPI/POS digital credits** after removing one-off non-business transfers).

### 3.4 Age, Tenure & Co-Applicant Horizon
* **Entry & Exit Age:** Minimum entry age is typically **18–21 years**; maximum **exit age** (when the final EMI is paid) is typically **60 years / retirement** for salaried borrowers and **70 years** for self-employed/pensioners (occasionally up to 75 with strong risk mitigation).
* **The Retirement Cliff:** If tenure extends past retirement, banks verify steady post-retirement income (pension, rental income) or stipulate that **50% of the balance outstanding at retirement** be paid down from terminal benefits.
* **Split-Tenure Joint Borrowing:** When two co-applicants of different ages apply (e.g., age 54 and age 40), the older applicant's income is counted only until their exit age (e.g., 16 years to age 70), while the younger co-applicant's income supports the full 30-year tenure.
* **Co-owners as Co-borrowers:** Anyone who jointly owns the mortgaged property must join as a co-borrower, even if their income is not counted for eligibility.

### 3.5 Running EMIs & Foreclosure
* **Why:** Every ₹1,000 per month that is no longer deducted for a short-term running loan (e.g., 3–7 years left) can service a much larger amount of a 20–30 year home loan because the home loan stretches repayment over a longer tenure at a lower interest rate.
* **Foreclosure cost-benefit math:**
  * `Increase in the home loan` = present value of the closed loan's EMI at home-loan rate & tenure (capped by the **RBI LTV ceiling**—never promise extra loan above what the property allows!).
  * `More for the purchase` = `Increase in the home loan − Outstanding balance paid to close the running loan`.
  * When `More for the purchase > 0`, closing the running loan actually **reduces the total own cash** the borrower needs to buy the home.
* **Short-remaining-tenure rule:** Indian banks commonly exclude running EMIs that have **12 months or fewer remaining** from FOIR without requiring foreclosure.

### 3.6 Property, Margin, LTV & Valuation Rules
* **RBI Home Loan LTV & Margin Tiers:**
  * Loan up to **₹30 lakh:** Max **90% LTV** (10% minimum margin)
  * Loan above **₹30 lakh up to ₹75 lakh:** Max **80% LTV** (20% minimum margin)
  * Loan above **₹75 lakh:** Max **75% LTV** (25% minimum margin)
  * Standalone **Repairs & Renovation:** Typically **30% margin** (70% LTV), max 10-year tenure.
* **What counts in Project Cost:**
  * **Stamp duty & registration charges** are excluded from project cost for loans where the house cost exceeds **₹10 lakh** (included only for affordable units ≤₹10 lakh).
  * **GST** on fresh under-construction flats from a builder can be included in project cost, subject to LTV and repayment capacity.
  * **Already-owned plot:** For self-construction on an owned plot, the market value of the plot (certified by a panel valuer) counts toward the borrower's margin.
* **Residual Building Life:** For resale properties, the building's remaining structural life must typically be at least **10 years longer than the loan tenure** (relaxable to 5 years in select cases).
* **High-Value Loans (₹1 Crore and Above):** Banks typically require **two independent valuation reports** (if they differ by ≤15%, the lower/average is taken; if >15%, a third valuer is appointed) and a **second Legal Scrutiny Report (LSR)**.
* **Commercial Real Estate (CRE) Rule:** Up to **2 residential units** per family qualify for standard Home Loan rates; a **3rd to 5th unit** is classified as **Commercial Real Estate (CRE)** with higher interest rates and shorter tenure caps.

### 3.7 Repayment Structures & Moratorium
* **Standard EMI (Equated Monthly Instalment):** Fixed monthly payment throughout the tenure (assuming constant interest rate). Early EMIs are mostly interest; later EMIs are mostly principal.
* **Equal Principal:** The borrower repays the **exact same principal every month**, plus interest on the shrinking balance. Month 1's payment is the highest, and every subsequent month's payment drops. **Why it lowers eligible loan:** Banks test **Month 1's higher payment** against FOIR, even though total interest paid over the loan is much lower.
* **Step-Up / Step-Down EMI (Progressive Monthly Instalment):** Starts lower (always at least covering monthly interest) and rises annually as income grows—or starts higher and steps down before retirement.
* **Home Loan Overdraft (Flexi / Reducing Drawing Power):** Borrower can park surplus cash in the linked OD account to cut daily interest, and withdraw it up to the **Drawing Power (DP)**—which reduces every month by the principal portion of the standard EMI.
* **Moratorium (Holiday Period):** Construction/possession pause (up to 18–36 months). If the borrower pays **pre-EMI interest** monthly, the principal stays unchanged. If moratorium interest is **capitalized (added to principal)**, banks test eligibility using the **notional EMI** on `(Loan + Accrued Holiday Interest)` over `(Total Tenure − Moratorium Months)`.

### 3.8 Rental Income & Lease Rental Discounting (LRD)
* **Future / Expected Rent on a Home Loan:** Banks typically count **60% of expected monthly rent** (applying a 40% haircut for vacancy, maintenance, and municipal taxes), subject to local market verification or a panel valuer's rent estimate.
* **Lease Rental Discounting (LRD / Loan Against Rent Receivables):**
  * Eligible loan = **lower of** `(NPV of Net Monthly Rent after TDS, minus 10%–20% margin)` and `(Realizable Sale Value of property, minus 20%–40% margin)`.
  * **Advance rent / security deposit** is not deducted from the loan; instead, the **repayment tenure is shortened by those many months** so EMIs finish before the tenant adjusts the advance at the end of the lease.
  * Surplus monthly rent above the EMI must be sufficient to cover annual property taxes.

---

## 4. Twelve Before/After Calibration Pairs (Train-by-Example)

| # | Scenario | Ban (AI Slop / Circular-ese) | Use |
|---|---|---|---|
| 1 | **Expected rent haircut** | `Expected rent a month is counted at ₹40,000 of ₹66,667 a month.` | `Banks typically count 60% of expected rent (₹40,000 per month out of ₹66,667 per month) to allow for vacancy and upkeep, subject to a valuer's rent estimate.` |
| 2 | **Retirement tenure cap** | `₹61,42,000 − ₹56,29,000 = ₹5,13,000 less. An income that stops during the loan reduces eligibility.` | `Because the loan must end by retirement at age 60 (22 years left instead of 30), your maximum eligible loan drops by ₹5.13 lakh (from ₹61.42 lakh to ₹56.29 lakh). Adding a younger earning co-applicant can extend the tenure.` |
| 3 | **Running EMI impact** | `Loan 1: ₹10,956 a month. Closing ₹30,696 a month in existing EMIs adds ₹52,86,000.` | `If you close Personal loan 1 (₹10,956 per month) and Vehicle loan 1 (₹11,152 per month), banks no longer deduct ₹22,108 per month from your repayment capacity, so your home loan can be up to ₹25.56 lakh larger, subject to the property's LTV limit.` |
| 4 | **Foreclosure gain** | `Loan closure net benefit positive.` | `If you pay ₹7.00 lakh to close Personal loan 1 (₹15,000 per month), its EMI is no longer deducted and your home loan can be ₹17.35 lakh larger over 20 years. After paying the ₹7.00 lakh, you have ₹10.35 lakh more for the purchase, which lowers your down payment.` |
| 5 | **Short-tenure EMI** | `Loan 2 ends in 9 months.` | `Vehicle loan 1 (₹8,500 per month) has only 9 EMIs left. Most banks exclude EMIs ending within 12 months from FOIR, so you may not need to close it before applying.` |
| 6 | **Salaried bonus** | `Bonus averaged at 50% a year.` | `Your average annual bonus over the entered years is ₹2,40,000. Banks typically count 50% of a regular annual bonus, which adds ₹10,000 per month to your eligible income.` |
| 7 | **Business cash profit** | `Gross income net of tax before depreciation reckoned.` | `We add back annual depreciation (₹3.50 lakh) to your net profit because it is a non-cash expense, raising your cash profit available for EMIs.` |
| 8 | **P&L interest add-back** | `Interest added back to avoid double count.` | `Because your business P&L already deducts ₹1.80 lakh per year in loan interest, we add that interest back before deducting your full running EMIs in FOIR, so the interest is not counted twice.` |
| 9 | **Equal principal** | `Equal principal: ₹39,101 → ₹13,808/month (−₹10.79 L).` | `Starts at ₹39,101 per month in Month 1 and drops every month to ₹13,808 in the final month (fixed principal each month, shrinking interest). Saves ₹22.71 lakh in total interest, but reduces eligible loan by ₹10.79 lakh because banks test Month 1's higher payment against FOIR.` |
| 10 | **Zero headroom stress** | `Interest rate rise: +0.0% Very low.` | `At maximum eligibility, your FOIR is already at its ceiling. Any rise in interest rate or dip in income reduces the eligible loan as shown in the stress table below.` |
| 11 | **Moratorium notional EMI** | `Holiday period interest added to principal.` | `Adding 12 months of moratorium interest to the loan raises the starting balance and shortens repayment to the remaining months, so banks test eligibility on the higher notional EMI.` |
| 12 | **Stamp duty rule** | `Left out. A loan above ₹10 lakh does not cover them.` | `Stamp duty and registration charges are paid from your own funds; RBI guidelines allow adding them to project cost only when the house cost is ₹10 lakh or less.` |

---

## 5. What the check holds

`npm run hygiene` (`scripts/copy-hygiene.mjs`, tested in `tests/copy-hygiene.test.ts`) runs in CI over the text of `src/`, the finished sentences of `docs/copy-deck.txt` and every built page.

1. **Rates and periods:** "a month" and "a year" fail unless the words around them make them the ordinary noun ("once a year", "within a month"). Write `per month` / `per year`, or `/month` where room is short. `tests/copy.test.ts` holds the same on every page's words.
2. **Loans by their kind:** a bare `Loan 1` fails, in a string and in a template that would print one. Write the type: `Personal loan 1`, `Existing loan 1`.
3. **Circular English and foreign terms:** `obtention`, `extant`, `availment`, `per mensem`, `requisite margin`, `in vogue`, and the words of section 2's two "Ban" columns.
4. **The article before a figure:** "an 8.5% rate", "an ₹80 lakh loan", "a ₹5 lakh loan". In the source it is `an()` of `src/kit/format.ts`, because the figure is the reader's own.
5. **The parts of a callout:** every gap and every "no loan" message of the loan pages is read with its figures in, on ordinary cases and on bent ones, and must state the rule, its reason, the reader's figures and the action (`calloutGaps`).
6. **The examples add up:** the worked figures in section 4 are computed again by the annuity formula at 8.45% p.a.

It does not look for banks' names: see "What differs here".

`scripts/copy-rules.mjs` is the same file as ArthaGanit's. Change both together. The check stops an old mistake; it cannot say that a new sentence is good. For that, run `npm run copy` and read the lines the deck's diff shows.
