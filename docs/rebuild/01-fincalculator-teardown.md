# fincalculator.in: the good, the bad and the ugly

Studied on 22 December 2026. Every number below was measured that day by loading the live site
(26 pages fetched, 9 pages driven in a real browser on a phone and a desktop profile), not recalled.
The scripts are in the session scratchpad; the method is repeated at the end so anyone can re-run it.

## The one-paragraph verdict

fincalculator.in is a **well-built site by one engineer**, not a weak target. Its maths is honest,
its trust signals are better than most Indian finance sites, and it has 709 indexed URLs. It can be
beaten, but not by having "more calculators". It can be beaten in four places where it is
structurally weak: **the phone screen shows an ad before the answer**, **the page ships about 20 times
more code than the job needs**, **the maths stops at the textbook formula**, and **half of its 709
pages are the same page with one number changed**. Those four are where the new site puts its effort.

## What it is

| Fact | Measured |
|---|---|
| Owner | Ankit Bansal, a software engineer (ex-GoJek lending). Reviewer: Shweta Bansal, tax consultant (CA Intermediate). Both named on `/about`, with LinkedIn. |
| Stack | Next.js (Turbopack build) pre-rendered pages, served through Cloudflare. Images on Cloudflare R2. |
| Money | Google AdSense (`ads.txt` present, publisher id live). Auto ads and link units ("Discover more"). |
| Size | 709 URLs in one sitemap: 296 Hindi (`/hi/…`), 81 API-doc pages, about 100 calculators, 26 blog posts, 28 kids/youth/comic pages, the rest programmatic. |
| Calculators | 92 by its own count, in five groups: tax and salary, investment, loans, government schemes, business. |
| Languages | English and Hindi, linked by `hreflang`. |

## The good (learn from these)

1. **It shows the working.** Every calculator has "formula, with your numbers": the formula, then the
   same formula with the user's figures substituted, then the result. Excel `PMT`/`IPMT` equivalents
   are printed under it. This is its best idea and the reason it reads as trustworthy.
2. **Real trust signals (E-E-A-T).** A named builder, a named reviewer with a stated qualification, a
   `/sources` page listing the law behind every number (1,340 words of gazette and regulator links),
   "Updated 13 Oct 2026" on each page, and an honest "what this site is not" paragraph. Google's
   quality raters look for exactly this on money pages.
3. **Programmatic pages that answer the query in the title.** `12 LPA In-Hand Salary: ₹85,395/Month`
   puts the answer in the title and the meta description. Families: salary by package (32 pages),
   EMI by loan size and city (39), goal SIP (19), FD by amount (10), SIP by amount (9), FIRE (7).
4. **Scenario links that follow a real decision.** The ₹50 lakh EMI page links to "salary needed",
   "prepay or invest", "balance transfer" and "tax deduction". That is good internal linking because
   it follows what the reader does next.
5. **A link-earning machine.** Free embeddable widgets (`/embed`, `/widgets`) and a free public REST
   API with 81 documentation pages. Each embed on someone's blog is a backlink. Each API page ranks
   for "free SIP calculator API". This is how a solo site earns links without outreach.
6. **Ready for AI search.** `llms.txt`, `llms-full.txt`, markdown on request, and a robots file that
   welcomes every AI crawler. Being quoted by AI answers is treated as a traffic source.
7. **Odd tools with their own demand.** Signature resizer for SSC/IBPS/UPSC exam forms (8 pages),
   rent receipt generator, GST invoice generator, export declaration form, 8th Pay Commission salary.
   These are not finance calculators; they are high-volume utility queries with weak competition.
8. **Layout is stable.** Cumulative layout shift was 0.00 on three of four pages measured.
9. **Share and export.** Share link, "Share as Meme", Excel download and "Copy to Google Sheets" on
   the tax page. Each one is a reason to return or to send the page to someone.

## The bad (beatable with work)

1. **On a phone, the ad comes before the calculator and the answer is below the fold.** Measured on a
   360 × 640 phone, `/emi`: the first ad sits at 360 px, the first input at 526 px, and the EMI
   result at 963 px. The reader must scroll one and a half screens past an ad to see the number they
   came for. On the SIP page: ad 349 px, input 490 px, result 927 px.
2. **Heavy for what it does.** A calculator page sends 340 to 451 KB of compressed JavaScript and
   makes 57 to 76 requests on a phone (286 to 297 on a desktop, because Next.js prefetches every
   link). On a mid-range phone with a slowed processor the page blocked the main thread for 470 to
   590 ms, and one slider step took 290 to 408 ms on the EMI pages to show the new answer. The sum
   being done is one line of arithmetic.
3. **The maths stops at the textbook.** SIP is `FV = P × ((1+r)^n − 1) ÷ r × (1+r)` at one fixed
   return, forever. No bad years, no order-of-returns risk, no fund fee, no exit tax. SWP is a fixed
   return minus a rising withdrawal. Retirement is a fixed safe-withdrawal rate the user must choose.
   Home-loan eligibility asks the user to type the FOIR percentage, which is the thing they came to
   find out. These answers are correct for the formula and misleading for the decision.
4. **Sliders for big rupee amounts.** A ₹1 lakh to ₹5 crore slider on a 300 px track moves about
   ₹1.6 lakh per pixel. Nobody can land on their own figure. The number box beside it shows
   `8000000` with no commas, so the reader counts zeros.
5. **The repayment table is cut off on a phone.** The fourth column ("Total Payment") runs off the
   screen edge on `/emi`.
6. **Charts are empty at first.** The chart area rendered blank in full-page captures on `/emi` and
   on the tax page: charts load late, so a reader who scrolls fast sees grey boxes.
7. **A footer of 160 links on every page.** Each page carries 161 to 174 internal links, most of them
   the same site-wide footer directory. It dilutes what each page says about itself.
8. **Everything is titled "2026".** `EMI Calculator 2026`, `SIP Calculator 2026`. It works until every
   competitor does it, and it needs a site-wide retitle each January.

## The ugly (the real openings)

1. **Half the site is near-duplicate.** Measured by five-word overlap of the main text:
   the ₹50 lakh and ₹60 lakh EMI pages are **50% identical**; the 12 LPA and 15 LPA salary pages are
   **57% identical**. The unique part is one paragraph and one row of numbers on top of the full
   generic calculator. Google's "scaled content" policy targets exactly this pattern. It has not been
   penalised yet; it is exposed.
2. **The Hindi half doubles the count, not the value.** 296 of 709 URLs are Hindi mirrors, including
   mirrors of every programmatic page. If the translation is machine-made (the mixed
   "एसआईपी कैलकुलेटर 2026 (SIP Return Calculator)" titles suggest it), that is a second scaled-content
   exposure.
3. **One date for the whole site.** 696 of 709 sitemap entries carry the same `lastmod`
   (13 October 2026). A sitemap where everything changed on one day tells Google the date means
   nothing, so it stops trusting it.
4. **Ads styled like navigation.** The "Discover more" link units (`Compare Loan Rates`,
   `Get Cash Advances`) sit above the inputs and look like the site's own tabs. They earn clicks from
   confusion. That is a short-term earner and a long-term trust cost, and it sits close to the line
   of AdSense's own rule against ads that mimic navigation.
5. **No memory and no "what should I do".** Every tool answers one sum and forgets the reader.
   Nothing connects salary to tax to the loan they can afford to the SIP that is left. The reader
   retypes the same income on five pages.

## What its visitors actually come for

This section was added after the first draft, from figures Rahul gathered on 16 and 17-12-2026
(Semrush free account, India, desktop; Google Ads Keyword Planner, India, 1 Dec 2025 to 30 Nov 2026).
Semrush figures are estimates, so read them as sizes, not counts.

| Measure | fincalculator.in |
|---|---|
| Visits a month from Google (estimate) | 63,300 |
| Search terms in the top 100 | 2,900 |
| Value of that traffic if bought as ads | ₹4,09,200 a month |
| Terms where Google's AI Overview cites it | 578 |
| Visits from people searching its own name | 0 |
| Trend | Flat until mid-2025, then a steep climb |

Where the visits land: income tax for one financial year 16%, NSC 8.3%, in-hand salary 7.3%, EPF 6.3%,
salary 6.3%. Its top terms (position, searches a month): "income tax calculator fy 2024-25" (6, 201,000),
"pf calculator" (5, 33,100), "nsc calculator" (2, 22,200), "6 lpa in hand salary" (AI Overview, 12,100),
"3 lpa in hand salary" (1, 9,900).

Three things follow, and they change the plan:

1. **It wins on tax, salary and small savings, not on SIP and EMI.** "SIP calculator" and "EMI calculator"
   are each searched between 10 lakh and 1 crore times a month, yet neither page is among the five that
   bring its visits. So the first pages to build after the
   foundation are income tax by financial year, in-hand salary, EPF and NSC.
2. **The prize is real but modest.** All of its Google traffic is about 63,300 visits a month. Taking all
   of it would not make a large business from ads alone; the larger prize is the head terms it does not
   hold.
3. **Nobody searches for it by name.** Its readers arrive, take a figure and leave. A site people come
   back to by name would have something it does not.

A second measure of its thin pages: with every figure masked, sibling programmatic pages were 97%
identical (Rahul's study, 17-12-2026). The 50 to 57% in "The ugly" above is the same pages with the
figures left in.

## Its SEO strategy, in plain words

| Layer | What it does | Verdict |
|---|---|---|
| Head terms | One page per calculator, title `X Calculator 2026`, FAQ schema, breadcrumb schema. | Standard. It will not outrank Groww or ClearTax here, and neither will a new site at first. |
| Long tail | Programmatic pages with the answer in the title (`12 LPA in hand salary`). | Its traffic engine. Thin underneath. |
| Hubs | Five category hubs plus `/all-calculators` (4,524 words of links). | Sound. |
| Links | Embeds, public API, API docs, Product Hunt style launches. | Smart, cheap, compounding. |
| Language | Hindi mirror with `hreflang`. | Right idea, mass-produced execution. |
| Trust | Author, reviewer, sources page, tests mentioned, dated pages. | The strongest part. Must be matched, not skipped. |
| AI search | `llms.txt`, markdown responses, open robots. | Ahead of most. Cheap to match. |
| Schema | `WebPage`, `BreadcrumbList`, `FAQPage`. No `SoftwareApplication`/`WebApplication`, no `HowTo`. | Room to do better. |

## How to re-run this study

1. Fetch `/sitemap.xml`, count `<loc>` entries, group by first path segment.
2. Load pages in Chromium on a phone profile; record requests, bytes by type, link count, word count.
3. Throttle to a mid-range phone (4× slower processor, 1.6 Mbps, 150 ms latency); record first paint,
   layout shift, long tasks, and the pixel offset of the first ad, the first input and the result.
4. Strip two sibling pages to their main text and compare five-word shingles (Jaccard).
