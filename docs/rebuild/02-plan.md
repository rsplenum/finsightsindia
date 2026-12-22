# The plan: projectfinsight.com

Written 22-12-2026. Read `01-fincalculator-teardown.md` first if you want the evidence; this file is what
we do about it. What only Rahul can do is in `03-owner-steps.md`.

## The short answer

**Can it be live before 28 December? Yes.** The foundation was built on 22 December: a new site, 13
calculators, the trust pages and an automatic check, all in this repo. Going live needs one thing that
only Rahul can do: buy the domain and connect it (about 20 minutes, steps in `03-owner-steps.md`).

Three things are worth knowing before the rest, because each one changes a decision.

1. **This repo held 5 deep tools, not all of fincalculator's 92.** They are a tax engine, a SIP and an SWP
   simulator that run thousands of market paths, an insurance policy analyser and an options pricer, plus
   58 long tax articles. They are better than anything fincalculator has. The everyday calculators (EMI,
   SIP, FD and the rest) did not exist here, so they were written new on 22 December, with tests.
2. **The tax engine is built for financial year 2025-26.** Tax is where fincalculator gets its visits. The
   engine must be moved to 2026-27 and each slab checked against the Finance Act before a tax page goes
   live. That is the first job of the next session.
3. **Live is in our hands. Approved for ads and ranked above them is not.** Google decides when to approve
   AdSense and how fast a new domain ranks. A new site usually needs weeks to be indexed properly and
   months to rank for competitive terms (approximate, from general experience, not a promise). What we
   control is that Google finds nothing to object to and readers find something worth returning for.

## What "100 times better" means here

Not 100 times more pages. Fincalculator already has 709, most of them near copies. Better means a reader
gets the right answer sooner and trusts it more. Five promises, each one measured against them:

| Promise | Fincalculator today (measured 22-12-2026) | Project Finsight |
|---|---|---|
| The answer is on the first screen of a phone | An ad comes first; the result starts 963 px down a 640 px screen | Answer card first, inputs under it. Checked on every build |
| The page is light | 340 to 451 KB of script, 57 to 76 requests on a phone | At most 29 KB of script before compression, about 6 requests |
| The reader sees how the figure was reached | One number and a chart | "The working": the sum laid out line by line, as on paper |
| Each figure is checked twice | Says it is tested; shows nothing | Every sum has a second method and a public worked figure in the tests; the "How we check" page is generated from them |
| Ads never push the answer down | Ad above the inputs, link units inside the tool | Ads only after the working and after the words, in a box whose size is fixed |

The second kind of better is depth, which they cannot copy quickly: the simulators and the tax engine
answer questions no simple calculator can ("what if the first five years are bad?", "which regime, and by
how much?").

## What was decided, each from its reason

**Pages are plain files made ahead of time (Astro, TypeScript).** A calculator page is the same for every
visitor until they type. So the page is built once, with a worked answer already in it, and served as a
file. Google reads the full answer without running any script, and a phone shows it at once. Each
calculator is one short description file (its boxes, its sum, its words); one shared set of functions
writes the page at build time and redraws the answer in the browser. No React, no framework in the
browser: the script a page loads is 11 KB of shared code plus its own sum.

**Hosting and CDN: Cloudflare.** The site is files, so the only questions are who serves them fastest in
India, at what price, and under what terms. Cloudflare has data centres in Indian cities, its free plan
allows a site that earns money, serving static files is not metered, and the account is already
connected. Vercel's free plan is for non-commercial use, so a site with ads would need its paid plan from
the first day. (This is my reading of both companies' published terms; check the two pricing pages before
relying on it.) The fonts are served from our own domain. Nothing loads from another company until ads
are switched on.

**The maths lives apart from the pages (`engine/`).** Pure functions with no screen code, so the same sum
feeds the page, the title, the tables and the tests, and none of them can drift apart. No figure a reader
sees comes from an AI.

**One strong page per question, not a thousand thin ones.** Fincalculator makes a page for every salary
figure and every FD bank; with the figures masked they are 97% the same, which is the kind of page Google
has been removing. Here one page answers the family of questions, and a table on it carries the common
cases ("₹10,000 a month for 15 years"), each row a link that loads those figures. A separate page for a
figure is made only where the answer really differs, and a check will refuse pages that are too alike.

**Nothing is indexed until launch.** Every build tells search engines to stay away unless it is the
production build for the real domain, so a preview can never compete with the real site.

**Kept from the old site, set aside from the old site.** Kept: all the maths, its tests (462 pass), the
market data, the articles. Set aside into `legacy/`: the old pages, the old rules files and the article
factory. Nothing was deleted; anything in `legacy/` can be brought back.

## What is built (22 December)

- 13 calculators: EMI, loan prepayment, SIP, step-up SIP, SIP for a goal, lump sum, SWP, FD, RD, CAGR,
  compound interest, simple interest, inflation.
- Home, About, How we check, Privacy, Terms, Contact, a not-found page, the sitemap and robots file.
- Light and dark colours; a phone layout and a desktop layout; typed amounts with Indian commas, read back
  in words ("fifty lakh rupees"); links that carry the reader's figures.
- Checks: 487 tests on the maths; a browser check that opens every page at three screen sizes and fails
  on an error, a request to another site, a line wider than the screen, a broken figure, or an answer
  that is off the first phone screen.

## What is not built yet, and the order to build it

The order follows what people search for, not what is easiest. Sizes: S about an hour, M half a day, L a
day.

| Day | Row | Size | Why now |
|---|---|---|---|
| 23 Dec | **Income tax 2026-27**: move the tax engine to this year, check every slab, rebate and surcharge against the Finance Act and the department's own calculator, then the page (old regime, new regime, which is lower and by how much) | L | 16% of fincalculator's visits; "income tax calculator" by year is searched 201,000 times a month |
| 23 Dec | **In-hand salary**: from CTC to the amount credited each month, using the same tax engine | M | 13.6% of its visits across two pages |
| 24 Dec | **EPF, PPF, NSC, Sukanya Samriddhi, Senior Citizens' scheme**: one dated file of government rates with their notifications, five pages | L | NSC 8.3% and EPF 6.3% of its visits |
| 24 Dec | **HRA, gratuity, GST** | M | Asked with salary and tax; small sums, clear rules |
| 25 Dec | **Home-loan eligibility** (copied from Finance_tools) and **home, car and personal loan EMI** as views of the EMI page | M | "home loan emi calculator" 5 lakh searches a month |
| 25 Dec | **SIP with bad years** and **Will my money last** (the two simulators, with a new simple screen) | L | The depth nobody else has; the reason to come back |
| 26 Dec | **Articles**: bring over the best tax articles after a read; fix the reviewer line; hub page per group | M | AdSense wants a site with something to read |
| 26 Dec | **Go live** on the domain; Search Console; sitemap submitted | S | Needs Rahul's steps first |
| 27 Dec | Whole-site walk on a phone, fixes, AdSense application | M | Buffer day |

After launch, in order of likely return: the policy analyser and the options pricer with new screens;
figure pages where the answer truly differs; an Excel download and an embed for each calculator (the way
fincalculator earns its links); Hindi, written by a person, never machine-made in bulk.

## Other tools worth adding

Grouped by why a reader would want them. The first group has search figures behind it; the rest are
marked honestly as not yet measured.

**Searched in large numbers (measured)**
- Income tax by financial year, with an archive page for each past year
- In-hand salary, and its mirror: what CTC gives a wanted in-hand figure
- EPF, NSC, PPF, home-loan EMI

**Questions the simple calculators cannot answer (our edge; demand not yet measured)**
- Prepay the loan or invest the money: which leaves more, at your rate and tax slab
- Balance transfer: is a lower rate worth the fees
- EMI when the rate changes: longer loan or bigger EMI
- Offer comparison: two job offers, in hand, side by side
- Salary hike: what a rise is worth after tax
- Rent or buy, for a given city, rent and stay
- SIP with bad years; SWP survival odds
- What a policy really returns (the insurance analyser): the yield on an endowment or ULIP against a term plan plus an investment
- XIRR for irregular investments

**Tax (the old site's articles already hold working sums for several)**
- Advance tax instalments and interest for paying late
- Capital gains on shares, funds and property
- Tax on sale of property and TDS on purchase
- Old or new regime: the break-even deduction for a given salary
- Penalty and interest estimators, each tied to its section

**Government schemes and retirement**
- NPS, Atal Pension, Monthly Income Scheme, Kisan Vikas Patra, Mahila Samman
- Gratuity, leave encashment, pension commutation
- Pay Commission salary and dearness allowance

**Everyday**
- Credit-card interest and the true cost of "no-cost EMI"
- Gold loan, loan against deposits
- Stamp duty and registration by state (needs a dated state table)
- Discount, percentage, margin and GST-inclusive price

**Documents (people search these and they earn links; none needs a server)**
- Rent receipts, salary slip, simple invoice

**Later, larger: a money map.** The reader gives income once; tax, in-hand salary, the loan they can
carry and the SIP that is left follow from each other across pages, kept only in their own browser. This
answers the fifth weakness in the teardown ("every tool forgets the reader").

## How we win searches

1. **Start where they are weak and we are deep**: tax by year, salary, small savings. Leave "SIP
   calculator" and "EMI calculator" as good pages that earn over time; a new domain will not take those
   from the largest sites in its first months.
2. **Answer in the first lines**, in words and figures Google can lift into its own answer box. Each page
   opens with a 40 to 60 word capsule whose figures come from the engine.
3. **Put the worked figure in the title and description** ("₹50 lakh at 8.5% for 20 years: EMI ₹43,392").
4. **Show who checked it and how.** A named reviewer, a dated page, the method stated, and a "How we
   check" page that lists every convention. For money pages this matters more than word count.
5. **Earn links the way they do, better**: an embed and an Excel file for each calculator.
6. **Never fake freshness.** No blanket "updated today" on 700 pages. A page's date changes when its
   content does.
7. **Measure from the first day**: Search Console, and Cloudflare's own visitor counts (no cookie needed).

## How we get AdSense approved

Google does not publish a pass mark. Its programme policies ask for a site that is original, easy to move
around, and honest about who runs it. So:

- A real domain that we own, live, with every page reachable from the menu.
- Original pages with words on them, not only tools: each calculator carries its explanation and its
  method; the articles add reading.
- About, Contact, Privacy and Terms pages (built). The privacy page already changes its wording by
  itself on the day ads are switched on.
- No ad placed where a reader might tap it by mistake: nothing above the answer or inside the inputs.
- Apply once the tax, salary and savings pages are live, not before. A thin first application can be
  refused and slows the next one.
- When approved: put the publisher number in `src/ads.json`, add `ads.txt`, rebuild. Nothing else changes.

## What could go wrong

| Risk | What we do |
|---|---|
| A tax figure is wrong on launch day | No tax page goes live until its slabs are tied to a dated primary source and tested against the department's own calculator |
| The domain is not bought in time | The site still goes live on a Cloudflare address; the name is attached when it exists |
| AdSense refuses the first application | Read the reason given, fix, apply again; meanwhile the site loses nothing |
| Google is slow to index a new domain | Submit the sitemap on day one; links from the embeds and Excel files; patience measured in weeks |
| Six days is too short for the whole list | The table above is in order of value; whatever is not done by the 27th follows after launch, and nothing half-built is published |

## Start prompt for the next session

> Repo finsightsindia, branch from main. Read `AGENTS.md` and `docs/rebuild/02-plan.md`. Build the row
> "Income tax 2026-27": move `engine/deep/utils/tax.ts` to financial year 2026-27 (tax year 2026-27 under
> the Income-tax Act 2025), with every slab, rebate, surcharge and cess in a dated file under
> `engine/data/` citing the Finance Act and incometax.gov.in; test against the department's calculator
> for at least six incomes in each regime; then add the `income-tax-calculator` page with the kit in
> `src/kit/`. Finish with `npm run verify` and a draft PR. Effort: high. Size: L.
