# The plan: arthametic.com

(The site was planned under a working name; it took the name ArthaMetic on 26-12-2026.)

Written 22-12-2026. Read `01-fincalculator-teardown.md` first if you want the evidence; this file is what
we do about it. What only Rahul can do is in `03-owner-steps.md`.

## The short answer

**Can it be live before 28 December? Yes.** The site was built on 22 December: 49 calculators, 35
worked-case pages, the trust pages and an automatic check, all in this repo. Going live needs one thing that
only Rahul can do: buy the domain and connect it (about 20 minutes, steps in `03-owner-steps.md`).

Three things are worth knowing before the rest, because each one changes a decision.

1. **This repo held 5 deep tools, not all of fincalculator's 92.** They are a tax engine, a SIP and an SWP
   simulator that run thousands of market paths, an insurance policy analyser and an options pricer, plus
   58 long tax articles. They are better than anything fincalculator has. The everyday calculators (EMI,
   SIP, FD and the rest) did not exist here, so they were written new on 22 December, with tests.
2. **Tax is where fincalculator gets its visits, and the old tax engine was a year behind.** A new one for
   the tax year 2026-27 was written the same day, each slab read from the Finance Bill 2026, and tested to
   the rupee against the old engine over 5,000 cases. The tax and salary pages are built on it.
3. **Live is in our hands. Approved for ads and ranked above them is not.** Google decides when to approve
   AdSense and how fast a new domain ranks. A new site usually needs weeks to be indexed properly and
   months to rank for competitive terms (approximate, from general experience, not a promise). What we
   control is that Google finds nothing to object to and readers find something worth returning for.

## What "100 times better" means here

Not 100 times more pages. Fincalculator already has 709, most of them near copies. Better means a reader
gets the right answer sooner and trusts it more. Five promises, each one measured against them:

| Promise | Fincalculator today (measured 22-12-2026) | ArthaMetic |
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

## What is built (22 December, evening)

49 calculators and 35 worked-case pages, 97 pages in all. On 23 December four more calculators came: purchasing power (first in Money basics), insurance policy return, HRA and capital gains. That makes 53 calculators and 101 pages. The shared frame also took a seam for a second country (`src/kit/locale.ts`); no page for another country is built.
On 28 December nine more came, and the balance transfer page was rebuilt at a new address: gold loan, personal loan eligibility, car loan eligibility, loan against property, APR, DSCR, IRR and XIRR, net worth and daily interest. That makes 62 calculators and 110 pages.
On 30 December the loan offer comparison (2 to 4 quotes by true APR, total cost and break-even) and working capital with the cash conversion cycle came, each with a guide. That makes 64 calculators and 8 guides.
On 1 January 2027 two more guides came: the return on a life insurance policy, and saving tax on a salary. The home buying journey is now five steps, with prepayment and balance transfer apart. That makes 64 calculators and 10 guides.

- **Loans (12):** EMI, home loan EMI, home loan eligibility (from Finance_tools: the least of salary, RBI's
  limit and cash), personal, car and education loan EMI, prepayment, flat against reducing rate, loan
  amount for an EMI, balance transfer, prepay or invest, credit card interest.
- **Investing (10):** SIP, step-up SIP, SIP for a goal, lump sum, SWP, retirement, cost of delaying a SIP,
  SIP against lump sum, real return, rent against buy.
- **Deposits and schemes (12):** EPF, PPF, NSC, FD, RD, Sukanya Samriddhi, Senior Citizens' scheme, post
  office monthly income and time deposit, Kisan Vikas Patra, NPS, gratuity. Every rate read from India
  Post, the Labour Ministry, PFRDA or a press release, quoted in `engine/data/`.
- **Tax and salary (2, with 35 case pages):** income tax for the tax year 2026-27, both regimes; CTC to
  in-hand salary. Under them, a page for each common salary ("6 LPA in-hand salary", "income tax on ₹15
  lakh salary"), because those exact questions are what people type.
- **Money basics (13):** GST, percentage, discount, profit margin, salary hike, compound and simple
  interest, CAGR, inflation, effective annual rate, doubling time, present value, depreciation.
- A hub page for each family, an all-calculators page, `llms.txt`, the sitemap, About with the maker's
  credential, How we check, Privacy, Terms, Contact.
- A search across every calculator by name, short form (SWP, PPF, POMIS) or use, from the header, Ctrl K, the home page and
  the list of all calculators; "How we check" with each calculator's rules under its own name.
- Checks: 828 tests on the maths, on every page's printed sums and on the search, the sliders, the tables' frames and the short tables; a browser check that opens every page at
  three screen sizes and fails on an error, a request to another site, a broken link, a line wider than the
  screen, a broken figure, a misaligned table, an answer that is off the first phone screen, a part of the
  page that does not follow the boxes, a thin bar that wraps, a ready case that changes more than its own
  figure, an address a search engine could index from a preview, a search or light-or-dark switch that is off the screen, a
  first box below the first phone screen, a ready value alone on a row, a slider that does not move its box or whose
  ready values do not lie along it in order, a table of four columns that runs past a phone, or a wider one that does
  not say it scrolls.

**One engine module for each kind of sum** (the owner's call, 22 December): loans, growth and deposits,
schemes, income tax, salary, arithmetic, planning. A page is only its boxes and words. See `AGENTS.md`.

**Hosting is Cloudflare Workers** (the owner's call, 22 December, changed from Pages before anything was
live). For a site of plain files Pages and Workers serve at the same speed and price, but Cloudflare's own
Pages documentation now tells new sites to start with Workers, and moving later would mean moving the
domain too. The cost is one settings file, `wrangler.jsonc`.

**What the sources taught on the day.** The provident fund wage ceiling rose from ₹15,000 to ₹25,000 on
17 September 2026, and GST has had 5%, 18% and 40% as its main rates since September 2025. Both were
caught only because the source was read. A page built from memory would have been wrong on both.

**A known weakness, said plainly.** With their figures masked, two neighbouring case pages (6 LPA and 7
LPA) share 9 in 10 of their words, about what fincalculator's do. What differs is the figures, and the
passages that change with the salary: nil tax, the rebate, the stretch where a raise adds nothing, the
surcharge. They are kept to the 35 salaries people search for. If Search Console shows Google ignoring
them, fold them back into the tables on the two main pages.

## What is not built yet, and the order to build it

| Row | Size | Why |
|---|---|---|
| **Go live**: the owner's three steps in `03-owner-steps.md` (buy the domain, connect the repo to Cloudflare, set `PUBLIC_LIVE`) | S | Nothing else matters until this is done |
| **Search Console and the sitemap** | S | Tells Google the pages exist |
| **SIP with bad years** and **Will my money last** (the two simulators in `engine/deep/`, each with a new simple screen) | L | The depth nobody else has; the reason to come back |
| ~~**HRA**: the exempt part of house rent allowance~~ Built 23 December from rule 279 of the Income-tax Rules, 2026, read at its source | M | Asked with salary and tax |
| **Articles**: bring over the best 10 to 15 of the old tax articles after a read for accuracy | M | AdSense wants a site with something to read |
| **Checks in CI**: tests, build and the page check on every pull request | S | So a red figure cannot merge |
| Whole-site walk on a phone, fixes, the AdSense application | M | Before applying |
| Professional tax in the old regime: read section 19 of the Income-tax Act, 2025 and take it off taxable income if the Act says so | S | The one statutory point left open on the salary page |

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
- ~~What a policy really returns (the insurance analyser)~~ Built 23 December: the yearly return of an endowment or income plan against a term plan with the rest invested. A ULIP's charges are not yet worked
- XIRR for irregular investments

**Tax (the old site's articles already hold working sums for several)**
- Advance tax instalments and interest for paying late
- ~~Capital gains on shares, funds and property~~ Built 23 December, with gold and debt funds. The Cost Inflation Index is the owner's table and waits to be confirmed at its source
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
- About, Contact, Privacy and Terms pages (built). The privacy page says what Google's
  cookies do and how to turn personalised ads off, before the first ad as well as after.
- No ad placed where a reader might tap it by mistake: nothing above the answer or inside the inputs.
- Apply once the tax, salary and savings pages are live, not before. A thin first application can be
  refused and slows the next one.
- The switches are built (26-12-2026): `PUBLIC_ADSENSE_PUB_ID` writes `ads.txt` and the tag AdSense looks for;
  `PUBLIC_ADSENSE_ENABLED` puts the three boxes on calculator pages. See step 7 of `03-owner-steps.md`.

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
> "SIP with bad years": bring `engine/deep/utils/sipEngine.ts` to a page with the kit in `src/kit/`. The
> default path asks three things (monthly amount, years, expected return) and shows the plain result
> beside the same plan with a bad stretch of years early and late, so a reader sees what the order of
> returns does. Everything else under one closed "More options". Fix the type errors `tsc` reports in the
> files you bring over. Finish with `npm run verify` and a draft PR. Effort: high. Size: L.
