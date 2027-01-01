# ArthaMetic: how to work in this repo

A site of money calculators for India at arthametic.com. The name joins artha, money, and arithmetic, and is written with both capitals so both are read. Rahul is the owner. The aim: the answer
first, the working shown, every figure checked twice, and nothing that slows a phone. The why and the
order of work are in `docs/rebuild/02-plan.md`; start there.

## Lines that do not bend

1. Every figure a reader sees comes from code in `engine/` (pure TypeScript, no screen code). Never from an AI.
2. Every sum has a second, separate working in its test, and a public worked figure with its source and date where one exists.
3. Rates, slabs and limits set by law or government live in dated files under `engine/data/`, each value with its primary source. No tax or scheme page goes live on an unverified value.
4. A missing fact is never filled in silently. State the assumption on the page ("Key assumptions").
5. Nothing from Rahul's office or employer, and no mention of any employer on the site. No PAN, no GSTIN. Secrets only in environment settings.
6. TypeScript only.
7. No ad above the answer or inside the inputs. Ad boxes keep a fixed size. Three places, no more (see "Advertisements").
8. Nothing is indexed unless the build has `PUBLIC_LIVE=1` and is of `main`.

## RBI first (the owner, 01-01-2027)

RBI is the most important primary source of this site. Before a page about a loan is written or changed, find the rule as it stands at RBI today, not as a page of ours last said it.

- **Cite the Directions in force, not the circular that first made the rule.** On 28 November 2025 RBI moved its rules "as is" into 244 Master Directions, one set for each of 11 kinds of lender, and withdrew 9,445 circulars (DOR.RRC.REC.302/33-01-010/2025-26; press release 2025-2026/1588). A withdrawn circular is often not a cancelled rule: the Key Facts Statement
  circular (RBI/2024-25/18) is stamped Withdrawn, and its rules go on in paragraph 348 of the banks' Responsible Business Conduct Directions, 2025, and paragraph 29 of the NBFCs'. Find where a rule went before saying it has ended. An old circular may be cited for its words or its example, and is then said to be the first wording.
- **Name the lender.** Banks, small finance banks, co-operative banks and NBFCs each have their own Directions, and paragraph numbers differ. A paragraph read in the banks' Directions is cited for banks. A housing finance company is an NBFC here. The ban on charges for prepaying a floating-rate personal loan is paragraph 353 for banks and 34 for NBFCs.
- **A draft is not a rule.** Its date and words can change before it is final. State nothing from a draft as law.
- **An amendment is law from its own date**, often before the Directions show it. The rule on insurance sold with a loan (RBI/2026-27/115, in force from 1 January 2027) was in no consolidated Direction on that day. Before quoting a paragraph, look for an amendment after it.
- **Where to look:** `npm run rbi` prints what RBI has changed since our last look, and downloads any paper. RBI's mobile site answers a phone and sends a desktop browser to its home page (the owner, 01-01-2027), so the script opens it as a phone. Run it before a loan page is written or changed, and at the start of each month. If RBI still refuses, ask the owner for the PDF and never use a copy from another site. The papers our pages lean on are in `docs/rbi/` as text, listed in its `README.md` with what each is worth today.

Everything else here is a lesson, not a law. Set one aside when it blocks a better result, and say so in one line.

## The shape

| Path | What it holds |
|---|---|
| `engine/` | The sums, one module for each kind of sum (see "One engine module for each kind of sum") |
| `engine/deep/` | The old site's deep maths and its tests: tax, SIP and SWP simulators, insurance, options. Not yet on a page |
| `engine/data/` | Dated rules and rates |
| `src/calculators/` | One file per calculator: its boxes, its sum, its words. Adding a file adds a page. A file may also export `variants`: worked cases of the same sum, each its own page under the main one (the per-salary pages) |
| `src/kit/` | The shared parts: `locale.ts` holds what changes from one country to another (the currency, how a figure is grouped, shortened and said, the line over a table of money), India's being the default; `render.ts` writes the HTML at build time and again in the browser; `client.ts` is a calculator page's script; `shell.ts` is the script every page loads (the search, the header's row of families); `search.ts` ranks the search and `search-words.ts` holds the other names people type |
| `src/words/` | The words a calculator's script never needs, read only when the page is built: the formula, its symbols, the opening case put into it, one rule drawn (`visuals.ts`), and the questions. Every figure in them is asked of the page's own `compute` or of `engine/`. The answer boxes are `summaries.ts` (one for each calculator) and `pay-cases.ts` (one for each salary page) |
| `src/guides/` | The reference guides at `/guides/`: one file for each, its words and tables drawn by `kit.ts`, listed in `index.ts` (see "The guides"). Their look is `src/styles/guides.css` |
| `src/data/next-steps.ts` | "Continue with these figures": the three calculators each page leads to and the boxes each opens with. The figure on a card is that page's own answer. A route's three pages never change with the figures, only their questions and boxes |
| `src/kit/summary.ts` | A Summary's words parted into short paragraphs and bullets, and the most words one of them may take |
| `src/data/journeys.ts` | The four decisions that take several calculators, in order (home buying, salary and tax, investing and retirement, business loan). A page on one says "Step 2 of 5" over its cards, and its cards lead first to the steps after it. A stop may stand for two pages (SIP and step-up SIP). One with an empty `at` is a place kept for a page not built yet |
| `src/components/Share.astro`, `src/kit/share.ts` | "Copy summary", "Print / PDF" and "Copy link". The summary is plain text and its address never holds a figure; the link does, and says so once copied |
| `src/styles/print.css` | The page on paper: one sheet in black on white (see "On paper") |
| `src/kit/bars.ts`, `src/kit/params-read.ts`, `src/kit/finder.ts` | Parts of the script fetched only where they are used: the bars of a page with no years, an address with figures in it, the search box |
| `src/kit/params.ts`, `src/kit/params-read.ts` | The figures in an address, written and read. A box answers to its own name; `amount`, `rate`, `years`, `months`, `ctc`, `salary`, `basic` and the like work on every page |
| `src/kit/chain.ts` | A link that opens another calculator on the reader's figures: the clean address in `href`, the figures beside it in `data-chain-params`, put together at the first touch of the link (see "One address for each page") |
| `scripts/rbi.mjs`, `docs/rbi/` | `npm run rbi`: RBI's Directions and notifications read as a phone, compared with `docs/rbi/index.json`; the papers our pages lean on, as text |
| `scripts/links.mjs` | `npm run links`: the live build as plain files in Cloudflare's own runtime |
| `src/kit/next.ts`, `src/kit/place.ts` | The three cards in the browser, fetched when a box is first touched; where a figure stands on a drawn scale |
| `src/pages/` | `[slug].astro` is every calculator's page; one hub page for each family (`src/components/Hub.astro`), `all-calculators`, `llms.txt`; the rest are the home and trust pages |
| `src/styles/frame.css` | What every page shares, the home page too: the type, the colours, the header, the footer, the six dark surfaces and the pictures' inks. Light is what a first visit gets; dark is the reader's choice (`src/kit/theme.ts`) |
| `src/styles/global.css` | The look of every page but the home page, on top of `frame.css` |
| `src/styles/reference.css` | The look of what stands under a calculator: the strip, the summary, the comparison, the cards, the formula, the drawings, the questions |
| `src/components/Head.astro` | The head of every page, the home page's too: canonical, country tags, shared-link tags, data for search engines, theme |
| `src/kit/schema.ts` | Everything a search engine reads as data (JSON-LD), made in one place. It says only what the page shows |
| `src/kit/hreflang.ts` | Which page of one country answers for another. A `/us/` page is paired by one line in `US_PAIRS`; both sides then name each other |
| `src/kit/strip.ts` | "On this page": which part of the page the strip marks as it is read, for calculators and guides alike |
| `src/components/AdTags.astro` | The advertisement tags in a page's head, for calculators and guides alike; nothing while advertisements are off |
| `src/kit/sources.ts` | Every official document the calculators and guides cite, for "How we check". A new source on a calculator needs its line here; the test says so |
| `src/kit/build.ts`, `src/ads.json` | What the build is told: live or not, advertisements on or not, the ad units' numbers |
| `src/kit/icons.ts` | The calculators' pictures: one drawing each, and the surface each family stands on |
| `src/kit/balance.ts` | What a calculator's layout needs to know before it is painted, worked when the page is built: how many rows its main boxes take (so whether hints show and whether the boxes stand closer), the height its output keeps over all its cases (`deskOf`), whether the opening "More options" figures are listed under the boxes, and whether the calculation reads down or across |
| `tests/`, `engine/deep/tests/` | The checks on the maths |
| `scripts/check.mjs` | Opens every built page at three screen sizes and fails on a fault a reader would meet |
| `scripts/watch.mjs` | The page check's time limit. A page that takes over 120 s at one size (`CHECK_LIMIT`) is named with the line it waited at and fails the run; after three the rest are not begun. A line each minute says what is open |
| `scripts/audit-aio.mjs` | Reads every calculator's page as built, with no script run, and fails where a crawler would find less than it should |
| `scripts/copy-deck.mjs`, `tests/copy-cases.ts`, `docs/copy-deck.txt` | The copy deck (from the owner's `finished-copy` plugin, 30-12-2026): every sentence printed with its figures, each box also at its least and its most, and checked against its own arithmetic. After changing a sentence run `npm run copy` and read the lines the deck's diff shows; the test fails on a fault or an old deck. Fix the sentence, never the deck |
| `docs/copy/indian-credit-language-reference.md` | The owner's standard for writing about loans: the banking terms, why each bank rule exists, twelve before-and-after pairs. The skill `plain-finance-copy` teaches it |
| `scripts/copy-hygiene.mjs`, `copy-rules.mjs` | The copy check: rates and periods, loans named by their kind, circular English, "an 8.5% rate". It reads the source, the deck and every built page. `copy-rules.mjs` is the same file as ArthaGanit's: change both together |
| `docs/rebuild/` | The competitor study, the plan, the owner's steps |
| `legacy/` | The old site, whole. Read and copy from it; do not build on it |
| `src/home/` | The home page's own stylesheet (on top of `frame.css`), script and data, used by `src/pages/index.astro` alone. `data.ts` works every figure at build time from the engine; `home.ts` runs a calculator's own `compute` when a reader types a figure in the hero or the search; `view.ts` reads a `Result` the same way in both |
| `/_preview/` | An address kept for prototypes: `scripts/check.mjs` holds a page there only to opening clean, never being indexed and staying inside the screen, and lets no live page link to one. None is there now; the old home page prototype's address leads to `/` (`public/_redirects`) |

## One engine module for each kind of sum

Many pages, few sums. A page is only its own boxes and words; the sum comes from the module for its kind, so one fix or one
new rate reaches every page that uses it. Never copy a formula into a page or into a second module. Never one master
engine either: tax law and loan arithmetic share nothing, and tying them together would make each harder to check.

| Module | The sum | Pages that draw on it |
|---|---|---|
| `engine/loans.ts`, `schedule.ts` | An instalment, its interest, the month-by-month balance | Every loan page |
| `engine/loan-cases.ts` | The other loan sums on that schedule: a prepayment, a rate that changes, a study loan, a card, a flat rate, a fee | The loan pages that ask one of them; a page that needs only an EMI does not carry these |
| `engine/everyday.ts` | Growth of a lump sum or a regular amount; deposits; growth rates; what money buys after prices rise | SIP, lump sum, SWP, FD, RD, CAGR, interest, inflation, purchasing power |
| `engine/income-tax.ts` | Income tax for a tax year, both regimes, from `data/income-tax.json` | Income tax, in-hand salary, every per-salary page |
| `engine/deductions.ts` | Old-regime deductions by section, each held to its limit in the Act (80C, NPS, health insurance by age, home loan interest), with what was entered kept beside what is allowed. From `data/old-regime-deductions.json` | Income tax |
| `engine/employer-nps.ts` | What an employer's NPS contribution saves in tax: 14% of basic pay for every employer in the new regime, 10% for a private one in the old, and the ₹7.5 lakh ceiling on all an employer puts away. From `data/employer-nps.json` | Its guide, how to save tax on salary |
| `engine/salary.ts` | CTC to in-hand pay; draws its tax from `income-tax.ts` | In-hand salary and the per-salary pages |
| `engine/hra.ts` | The part of house rent allowance that is not taxed: the least of three limits, from `data/hra.json` | HRA |
| `engine/capital-gains.ts` | Tax on one capital gain: the term, the rate, the two ways for property bought before 23 July 2024; from `data/capital-gains.json` and `data/cost-inflation-index.json` | Capital gains |
| `engine/loan-transfer.ts`, `pay-down.ts`, `loan-rate.ts` | A loan moved to another lender and the month its cost comes back; a balance paid down by a fixed amount; the rate behind an instalment. Apart from `loan-cases.ts` so that a page carries only the one it asks | Balance transfer; credit card; APR |
| `engine/gold-loan.ts` | A loan on gold under RBI's three LTV bands, worked so that more gold never means a smaller loan; the bullet loan's limit is on what is paid at maturity. From `data/gold-loan.json` | Gold loan |
| `engine/borrowing.ts` | How much a lender gives: the income limit (FOIR), the value limit (LTV), the shortfall and what fills it. From `data/lending.json` | Personal loan and car loan eligibility, loan against property |
| `engine/irr.ts` | The yearly return of any payments in and out, yearly (IRR) or dated (XIRR): Newton's steps held inside a bracket. It says when there is no rate, never NaN | IRR and XIRR |
| `engine/apr.ts` | A loan's yearly cost with its fees, as RBI's Key Facts Statement works it | APR |
| `engine/loan-offers.ts` | Two to four quotes for one loan: each through `apr.ts`, so an offer and the APR page always agree; the cost by the end of each month; the month from which the cheapest over the whole tenure is also the cheapest so far | Loan offer comparison, its guide |
| `engine/working-capital.ts` | The cash in stock and receivables less supplier credit, and the days of the cycle. `cycleOf` is arithmetic; `bankView` is lending convention (a margin, and the turnover norm from `data/working-capital.json`). Never mix the two | Working capital, its guide |
| `engine/dscr.ts` | One year's cash against one year's loan payments, and the largest loan at a target. Bands in `data/dscr-check.json`. Many years, a moratorium and a bank's statement are ArthaGanit's job, never this page's | DSCR |
| `engine/net-worth.ts`, `day-interest.ts` | What is owned less what is owed; interest by the day | Net worth; daily interest |
| `engine/policy.ts` | The yearly return of a set of payments in and out (IRR), and a term plan with the rest invested | Insurance policy return |
| `engine/schemes.ts` | One plan of deposits, month by month: what goes in, one rate, how often interest is added, whether it is paid out | Every scheme page, through its own thin module |
| `engine/schemes/<scheme>.ts` | One scheme each: it reads that scheme's own data file (`engine/data/small-savings/ppf.json`, `epf.json`, `nps.json`, `gratuity.json`) and builds the plan | PPF, Sukanya, NSC, KVP, SCSS, monthly income, post office FD, EPF, NPS, gratuity |
| `engine/deep/` | The old site's simulators, insurance and options maths | Not yet on a page |

A new law or scheme is a new dated file in `engine/data/`, not new code, wherever the sum itself is unchanged.

A page's script carries only the modules its calculator imports, so data shared by many pages must not sit in one file: a scheme's
rules live in a file of their own, read by a module of their own. Never import one scheme's module, or a file of every scheme's
rules, into `engine/schemes.ts` or `src/kit/`: every scheme page would then carry all of them again.

## Commands

- `npm run dev`: the site at localhost:4321.
- `npm test`: the maths.
- `npm run check:ads`: the same page check on a build with the advertisement boxes.
- `npm run audit`: what a crawler reads on every calculator: the short answer, the table of cases, the formula, the questions against their data, the strip, the cards, titles, descriptions, canonical addresses.
- `npm run hygiene`: the copy check, on the built site.
- `npm run rbi`: what RBI has changed since our last look (see "RBI first"). It writes nothing without `-- --save`.
- `npm run links`: a live build (to `dist-live/`) served by `wrangler dev`: that clean addresses are open to search, where old addresses lead, and that a link's figures arrive (about half a minute).
- `npm run verify`: tests, build, the copy check, the audit, the link check, then the page check. Run it before every push. GitHub runs the same six on every pull
  request to `main` and on `main` (`.github/workflows/ci.yml`): the tests in one job, the build, the copy check, the audit, the link check and the page check in others, the pages parted between two machines (`CHECK_PART=1/2`, `2/2`).
- `npm run deploy`: build and upload to Cloudflare Workers by hand (needs a token with "Workers Scripts: Edit"). The usual way is Cloudflare's own build on each push, set by `wrangler.jsonc`; see `docs/rebuild/03-owner-steps.md`.
- `npm run build && npm run indexnow`, on `main` after its deploy: sends the sitemap's addresses to IndexNow (Bing and its partners; Google does not read it). `-- --dry-run` sends nothing. Its key is the one 32-character `.txt` in `public/`, public by design.

## Adding a calculator

1. Write the sum in `engine/` with its test: a second working, and a public figure with source and date.
2. Add `src/calculators/<slug>.ts` (copy the nearest one); the registry finds it. Give it its other names in `src/kit/search-words.ts`: only names the page truly answers.
3. Title and description take their figures from the engine, never typed by hand. Its answer box goes in `src/words/summaries.ts`, and the figures it may hold in `tests/summaries.test.ts`.
4. Add its words to `src/words/` (formula, rule, four or five questions) and its three next steps to `src/data/next-steps.ts`.
5. `npm run verify`.

## The page, in order

Below 1024 px: one card with the answer and its chart (see "The answer card"), "Your figures" (extra inputs under one closed "More
options"); then the strip "On this page", with the answer at its right end from 1024 px, and the parts it leads to, which a crawler reads without script: the summary
(`#summary`), the comparison (`#comparison-table`), the formula with its step-by-step calculation, its drawn rule and its sources (`#formula`), and the
questions (`#faq`), with "Continue with these figures" after the comparison, and the year-by-year schedule and "Key assumptions"
before the questions. Related tools end the page. There is no prose between: a point is made once, in the summary, an assumption or a question (the owner, 27-12-2026). On a phone the answer, its breakdown and the name of the first box are on the first screen of 390 by 844; the check enforces it.

On a desk the calculator has room before it has a limit (the owner, 28-12-2026, who lifted the old caps: 72 px for the title, 625 px for the whole, one row of
ready values). The owner's Safari leaves a page 1440 by about 690, so look there as well as at 800:

- **The title breathes.** The crumbs, the picture with the name, and the line under the name each on a line of their own, never side by side, with 16 to 24 px over and under them.
- **The boxes have room.** They take 41% of the width, 400 px at least from 1160 px. A box is 44 px tall, 42 where three rows or more share the card (`.tight`). A rupee box always has the whole of that column, so `₹ 1,00,00,000` reads
  whole, with its ready values in one row. Short boxes that are not money (a rate, years, an age) stand two in a row (`Field.half`), always in pairs (`tests/balance.test.ts`), four ready values two by two under each: every ready value is then about 100 by 40 px, never a long strip.
  Every pair has four, but on the one page with no room for them (loan prepayment). A seldom used box on a page of many is `Field.slim`: on a desk it has no slider, and in a row of its own its name stands beside it.
- **The two cards end level and fill the screen.** One dark panel (`.out` in `src/pages/[slug].astro`) holds the answer and its chart, side by side from 1160 px and one above the other from 1024 px. Both cards are held to one height, `--desk-h`: what the taller needs over all its cases
  (`deskOf` in `src/kit/balance.ts`), or the height that fills this window, 504 to 580 px, whichever is more.
  A page of few boxes, or whose answer has no bar under it, stops sooner (`most` in `deskOf`): a card grows only as far as its own parts can fill it. Four boxes and more take up to 630 px, and end by the foot of an 800 px screen. What is over goes to the chart, the figures' rows, the sliders, the ready values and the parts under the bar, never to a hole. **No rule follows the window's height as it changes**: it is known
  once, before the first paint (`--wh`, `WINDOW_BOOT` in `src/kit/theme.ts`), and "More options" is opened before the first paint when the link sets one.
- **"More options" is the foot of the boxes' own card** (`.inputs`), as wide as that card and never under the answer (the owner, 27-12-2026). Opening it lengthens that card alone: the main boxes stay where they are, and the output keeps its height and
  stays beside the reader (`position: sticky`). It says no figure of its own. A page with room under its boxes lists there what "More options" is set to ("Assumed, change under More options").
- **A page keeps its parts.** A figure that no longer applies is said ("Never cheaper", "₹0"), not taken away: the tax page has two bars, the scale and five lines at every income.
- **A page with bars and no yearly chart fills its half with something of use.** Under the bars (`Result.bars`: the three HRA limits, tax by regime) stand a
  scale (`bars.scale`: where a figure stands on the way to the one that changes the answer, or that there is none), a short ledger (`bars.ledger`: the tax, its highest slab apart, in five lines), or both.

"Copy summary", "Print / PDF" and "Copy link with my numbers" (`src/components/Share.astro`) stand at the right of the title's row from 1024 px. Below that they are one button, "Share", at the head of the answer card, whose three actions open over the card and move nothing (the owner, 30-12-2026). Nothing shares a line with the chart's title. The header is 56 px on a desk. "More options" opens shut, unless the address sets a box in it to something other than its opening figure; a link of our own never names one
that is at its opening figure. A
hint shows only where there are two rows of boxes or fewer; elsewhere it is behind the "i". A page with two short boxes says the scheme's rules under them
(`Result.facts`: NSC, KVP).
**What the card says, the chart says.** `Result.years.title` names a chart that is not the plain case ("Year by year, with the hike"), and its rows, its foot and its mark are that same case.

`scripts/check.mjs` holds all of this on every calculator. `quality` runs at 360, 390, 1280, 1366 and 1440 px: no figure cut in its box, as the page opens and with
one crore typed; a chart title on one line, clear of all else; and no more than 48 px of nothing between two things in the answer or in a card of the formula.
`laptop` holds the proportions, that "More options" is inside the boxes' card shut and open and changes the output by 10 px at most, that the whole output stays in view as it is worked where the screen can hold it, that the title's lines stand one under the other with air round them, and that no chart is squashed; `steady` that the output keeps its height
(32 px at most as a salary goes from ₹10 lakh to ₹2 crore, nothing at all as the window's height changes, and as first painted when opened from a link) and that the two cards end within 4 px; `oneFigure` that a phone never shows two live answers; `curves` that the home page's lines are drawn whole; `homeLaptop` that each card of the home
page opens its calculator from its head, "More options" shut.

Where a case falls short, `Spec.gap` prints a block straight under the calculator, empty when there is no gap: home loan eligibility says the loan required, the
shortfall and four ways to bridge it.

## The shared frame

Fix these in the shared part, never on one page; every page takes them from `src/styles/frame.css`, and every calculator
from `src/kit/render.ts` and `src/styles/global.css`.

- **The surfaces.** The answer and its chart stand on a dark sheet in the family's own surface (`data-tone`): forest for
  loans, amber for investing, navy for deposits, violet for tax, ember for money basics, clay for HRA. Everything else is ink on white
  or grey. Colour is for the answer, its chart and the picture, never for a button. A calculator that has a card on the home
  page takes that card's surface (`toneOf`).
- **The pictures.** Each calculator has one, on a 40 by 40 sheet: it stands on the ledger rule, as the A of the mark does, and is
  drawn in three inks (lit, pale, cut away), the lit part being what the page answers. A new calculator needs its own in
  `src/kit/icons.ts`; `tests/icons.test.ts` fails without it. A worked page takes its calculator's.
- **Digits.** Figures in boxes, answers and tables are of one width, so nothing shakes as an answer changes. Running words
  and headings are not: one-width digits widen the hyphen too, and "in-hand" reads "in - hand".
- **The logo.** An A crossed by an equals sign, the two lines a set of accounts draws under a final total, then "Artha" in bold ink
  and "Metic" in regular teal (the owner's design, 26-12-2026). One drawing, `src/components/ArthaMeticLogo.astro`, in outlines, so it
  waits for no font; its level edges stand on even whole numbers of a 16 by 16 sheet, so draw it at 16, 24 or 32 px. Its two
  colours are `--logo-ink` and `--logo-teal` in `frame.css` and are used nowhere else. `node scripts/brand.mjs` makes the rest from it:
  `public/favicon.svg` (the mark alone, which turns light where the browser is set to dark), `public/apple-touch-icon.png` and
  `public/share.png` (it holds no figure, so it cannot go stale). Run it when the logo, the address or the type changes.
- **Room to spare.** Words that must hold one line (a name over a figure, a line of a paper sum, the crumbs) need room
  over, not a pixel: no two devices draw a line to the same width. The crumbs name a family as the header's row does
  ("Tax and salary"), the list a search engine reads (`BreadcrumbList`) is drawn from the same trail, and on a 360 px phone a card's sides draw in to 12 px. `CHECK_WIDER=4 npm run check` draws every
  word 4% wider; run it when words, type or spacing change.
- **Header.** On a desk one bar that stays: the name, the families, "Guides", "How we check", the search and the light-or-dark switch, all seven names whole from 900 px (`look` in `scripts/check.mjs`). Each family opens a menu of its calculators, by mouse, click or keys (`src/data/menus.ts` the lists, `src/kit/menus.ts` the script);
  a new calculator needs its line there, and `tests/shell.test.ts` says so. On a phone the
  families are a row of their own under it, which scrolls sideways, fades at an end only while more lies beyond it, and goes
  away with the page. The home page has the same header (`src/components/Header.astro`).
- **Footer.** Three columns on a desk. On a phone the guides are one row that opens, which keeps the footer near 480 px: at 787 px it pushed the strip "On this page" up under the bar that says the answer, on every calculator (28-12-2026).
- **Search.** One matcher (`find` in `src/kit/search.ts`) for the box over any page (Ctrl K), the home page,
  the list of all calculators and "How we check". It never offers a sum the site does not have.
- **A box.** Its name with the amount read back in words, the box with − and +, a slider under it (main
  figures only) on a track of its own, so the thumb says where the figure stands: a fixed reach set by the ready values
  (`track` in `src/kit/render.ts`; `Field.slide` sets it by hand), in equal stops of 1, 2, 5 for rupees and a straight
  line otherwise. A figure typed past the track is kept, and the thumb waits at that end. Under it, ready values
  in equal columns with none alone on a last row (`chipCols`). Everything that takes a tap is 44 px tall on a phone. A box may be shown only
  while an earlier answer calls for it (`Field.when`: the capital gains page asks the year bought only for property), and a figure
  that is not an amount may be read back in its own words (`Field.read`: 2015 as "2015-16").
- **The chart.** A scale of three round figures, one year read out in words under the bars (a tap, a
  pointer or the arrow keys move it), and one year pointed out: `years.mark` from the page, or the highest
  year of a balance that rises and falls.
- **An example says so.** A drawn rule worked from the opening case carries "Example case" (`ofExample` in `src/words/index.ts` draws it again with other figures and sees whether it changes); one a law sets, or one
  that moves with the reader, does not.
- **A table.** Its rupees are said once (`rupeesSaid` in `src/kit/render.ts`). Where every column of figures is in rupees, the
  line over it says so ("All amounts in ₹") and no heading does. Where rupees stand beside a rate, a time or a count (SWP's
  ready cases), there is no such line: each rupee column says "(₹)" in its own heading, as the others say "(%)" or "(months)".
  A page writes "(₹)" at the end of every rupee heading and the shared part decides which of the two is shown.
- **A ready case's name.** The first column of a table of ready cases is the row's name and what a tap sets, so it is said
  whole, with its unit: "₹30,000", "₹10 lakh", "8%", "10 years". Never a bare figure under a heading that holds the unit.
  `tests/shell.test.ts` holds both rules for every table; `scripts/check.mjs` holds them in a browser at 360, 390 and 1440 px.
- **A table's width.** Up to four columns
  fit a phone with nothing cut. With more, it scrolls in its frame: the first column stays, the right edge fades while
  more lies beyond, and the line over it says to swipe (`tableHtml` in `src/kit/render.ts`, `tableEdges` in `shell.ts`).
  A table of up to four columns that would still run past a phone's frame (wider letters, or a reader's longer figures)
  draws in before it scrolls: `tableFit` in `shell.ts` marks it `data-tight`. A table that fits is never marked.
- **The answer card, below 1024 px.** One card over the boxes holds the answer and its chart, and nothing coloured stands under the boxes (the owner, 27-12-2026).
  At its head, always: the headline's name, its figure and "Share" (the picture alone where the name is long). Under them two buttons, "Breakdown | Chart": the figures as lines, one bar with its
  key and the sentence; or the chart, with the year read out in one line over it. The two are laid in the same cells and one is hidden (`data-view` on `.out`), so **the card is as tall as the taller of
  them whichever is shown and nothing moves when they change places**: about 400 to 450 px on a phone. It was once held to 290, so that the whole first box stood on the first screen too; that squashed it, and the owner had it lifted (28-12-2026).
  A line is 38 px, the figure up to 40 px, the chart 125 px and more, and the bars take the height that is left. A bar of a comparison has the card's whole width, its name and figure over it. The sentence keeps room for the most lines it takes on that page (`say` in `deskOf`). The case line is there for a reader who listens; the boxes say it to
  the eye. A page with neither chart nor bars has no buttons. A page's ledger under its bars, and its scale where there are four bars or more, are on a desk only. `oneCard` in `scripts/check.mjs` holds
  all of it on every calculator at 360, 390, 820 and 1023 px. The sentence is 98 characters at most at every figure a page allows (`tests/copy.test.ts`), so nothing is ever cut.
- **One live figure on a phone.** The bar at the head of the screen, from the moment the figure at the head of the answer card has gone up off it, so that the figure and the card's chart are both in sight over the lower boxes; the strip has none below 1024 px.
- **A paper sum's names.** A line's name fits one line of a 360 px phone beside its amount; the rate and what it is taken on
  go in the note under it. Where a name or a note must wrap it is parted evenly (`text-wrap: balance`), never one word alone.
- **A drawn line is whole from the first paint.** The home page's curves are not uncovered as they come into view: a phone that stopped part way left a plan of 25 years ending at year 8.
- **The home page.** Straight over the list of every calculator stands "Start with a decision": four cards of four links each (`decisions` in `src/home/data.ts`), one row on a desk (the owner, 30-12-2026). On a desk the hero, with its worked sum and the six questions, ends on the first screen at every tab, even at 1366 by 625, and the sum
  keeps one height as the tabs change; the six cards are upright, all of one size, three to a row, and each stands whole between the header and the foot of that screen, its way on an arrow in its corner; the tax card draws where the two taxes meet
  (`homeLaptop` in `scripts/check.mjs`; the owner, 27-12-2026). Its own parts are in `src/home/`; its type, colours, header and footer are the shared ones. Under the hero's
  search stand six questions, each with its case and answer worked at build time (`asked`), so the left column ends on the
  line the card ends on. The hero shows one block of a calculator's working under its case, on a figure the reader can type, drag
  or tap; that block starts at the case's first figure (the salary one at the CTC), so every rupee is in it, and the button
  opens that calculator on the same figure. Six cards test one decision each, among cases worked at build time. A board row
  is a calculator's `card`, which reads "case: answer" and is parted at the colon. Only the calculator on show is fetched
  before a touch, so the page stays inside the script budget. `scripts/check.mjs` holds each of these but the look.
- **A long table** (over 10 years) opens at its milestones: years 1 to 5, every fifth, the year pointed out
  and the last. Every row is in the HTML; without script all of them show.

## On paper

"Print / PDF" is the browser's own print and `src/styles/print.css`; no library. The sheet holds the site's name, the calculator, when it was checked, its address without a figure in it, every box in use (`inputsHtml`), the answer, one table (the schedule
of years, or the ready cases where there is none) and the key assumptions. What prints alone has the class `paper`. The address is cleaned before the browser prints it at the sheet's edge and given back after (`beforeprint` in `src/kit/client.ts`). A new part of the page is off the sheet
unless `print.css` lets it on; `paper` in `scripts/check.mjs` holds all of this on every calculator.

## Advertisements

Off until AdSense approves the site, and then a page holds no trace of them. `PUBLIC_ADSENSE_PUB_ID` alone writes `ads.txt` and the
tag that proves the site is ours; `PUBLIC_ADSENSE_ENABLED=true` puts three boxes (`src/components/AdSlot.astro`) on calculator pages and guides
and nowhere else (a guide's stand under its summary, between two parts, and in the rail). On a calculator: `result-anchor` under the whole calculator and above the short answer (straight under the answer card it would part a
phone's reader from the first box), `mid-content` after the formula and its sources, and `desktop-rail`, 300 by 600, from 1200 px. With the rail, what is
under the calculator runs in one column. Never put an `AdSlot` inside a `Fragment`: Astro reads `slot` there as its own word and prints nothing. Heights are fixed, so nothing moves when an ad arrives; never ask for a "responsive" unit.
A live build with a number missing stops. `npm run check:ads` builds the site with the boxes (to `dist-ads/`) and checks every page.

## The guides

Ten reference guides, and `/guides/` which lists them. A calculator answers "how much"; a guide answers "what is the rule", and sends the reader to the calculator for the sum.

- **Figures.** As on a calculator: every one is asked of `engine/` or a dated file when the page is built, never typed. A rule only a guide needs is in `engine/data/guide-rules.json`, with the
  document, its paragraph and the words quoted. `tests/guides.test.ts` works each figure a second time and holds every quotation to that file. A guide whose worked case no longer shows what its words say stops the build.
- **Order.** Title, with its reviewer and the day it was updated; summary with "Verified against primary sources" and its date; "On this page"; the parts, with two tables or more; four questions or more; related calculators; sources. No limit on the words of the whole: only 75 to a paragraph, bullet or step (`tests/guides.test.ts`).
- **Said by whom.** Policy is said to be policy: RBI fixes the LTV, and no FOIR; the share of rent counted is the lender's own. What could not be read at a primary source is left out.
- **Links both ways.** Each calculator in a guide's `related` links back to it under its short answer (`guidesFor`). A guide is in the search, and never stands before the calculator someone asked for.
- **Adding one.** Its file, its line in `src/guides/index.ts`, its documents in `guide-rules.json`, its second working in the tests, and the count of guides in `scripts/audit-aio.mjs`. The hub, the sitemap, `llms.txt` and the search find it. The footer names the first six and the hub, and never grows (the owner, 30-12-2026).
- **What ages.** The small savings rates are those of January to March 2027 (`engine/data/small-savings.json`: the quarter, its memorandum and `readOn`, which every scheme page, RD and the guide draw on): read them again by 1 April 2027. The guide keeps its address, 2026 and all. The gold price is the gold loan calculator's.

## Questions, and what search engines are told

The questions are the `faqs` of a page's words (`src/words/`), printed under "Questions people ask", and `schema.ts` puts exactly those in
the page's `FAQPage`. Every page has four or more, each answered in its first sentence and whole in one paragraph of 30 to 75 words, and no two
calculators ask the same one (`tests/words.test.ts`). A heading of the explanation is never in that data. Nothing is ever said to a search engine that the page does not show; `scripts/check.mjs` compares the two in a browser.

## One address for each page

A crawler must meet one address for each page, never one for each case. On 31-12-2026 Search Console listed 44 addresses with figures in them as left out, and two more as found in Google. All came from this site's own pages.

- **No address with figures in the HTML.** Not in a link, not in the data a script reads (the home page's JSON gave Google one of the two), not in a button. Write a link with `chained(lead(…))` in a page and `aim(…)` in a script
  (`src/kit/chain.ts`); the inline script in `Head.astro` adds the figures when a reader touches it. `npm run audit` reads every built file for this.
- **A page never rewrites its own address as it opens.** The address changes only when a reader changes a box. It used to be written again on arrival without the figures at their opening value, and Google took that for a redirect: of those 44, the 15 filed under "Page with redirect" were exactly the ones that rewrote themselves. (The other three there, http:// and www, are redirects we want.)
- **An address with a query is kept out of search by a rule at Cloudflare, not by code here.** The Response Header Transform Rule "Noindex query string pages" sends `X-Robots-Tag: noindex, follow` (its expression and its two `curl -I` checks are in
  `docs/rebuild/03-owner-steps.md`). The site stays plain files: a Worker before the pages would count every view towards a daily limit. `robots.txt` must go on allowing these addresses: a crawler that may not open the page never reads the header.
- **No `SearchAction`.** Google ended the feature in November 2024 and crawled its `{search_term_string}` as a page. `/all-calculators/?q=` itself still works.
- A page moved: a 301 in `public/_redirects` for the old address with and without its last "/", and no link of ours to the old one.

## One state, and sums that add up as printed

- **One state.** The boxes are the only state. One `compute(v)` gives one `Result`, and every part that shows a figure is
  drawn from it by the same code at build time and in the browser: the answer card, the thin bar (a phone only, while the boxes are in use), the strip's right end,
  the copied link, the three cards, the working, the chart, the year table and the ready cases (`quick(v)`). A part with a figure typed
  into it, or drawn from a second sum, will fall out of step.
- **Ready cases.** `quick(v)` is worked from the reader's own boxes. A row's `set` holds only the figure the table
  varies, so a tap changes that one box, and the row's figures are the answer the tap gives. A table of links to worked
  pages uses `href` and no `set`.
- **Two figures crossed.** A loan's table is amount by tenure: `sets` gives each figure cell the two boxes it stands for, and the figure
  is the answer the tap gives. A rail under a figure is its size beside the largest in the table.
- **A ledger adds up to the rupee.** A year table with a balance says how it adds up (`years.ledger`). The balance is the
  true balance to the rupee; money in and out each year is the rounded running total less last year's rounded running
  total; growth is what makes the row add up. So opening + growth − withdrawals = closing, exactly, and the foot is the
  column's own sum. Never round each year alone and then add.
- **A paper sum adds up as printed.** Build one with `paperSum()` (`src/kit/parts.ts`). Where a rule rounds a figure
  (income tax, to the nearest ₹10), the rounding is a line of its own.
- `tests/pages-add-up.test.ts` reads every page as its reader does and holds all of this, with no knowledge of any
  page's sum. `scripts/check.mjs` holds the same in a browser, with the thin bar on one line at 360 px, and holds the
  shared frame above. `tests/shell.test.ts` holds the search, the slider and the short table.

## Words

**Before writing or changing any word a reader sees** (a heading, an answer box, a question, a label, a table, a title, an error), load the skill `plain-finance-copy` (`.claude/skills/plain-finance-copy/SKILL.md`).
With `docs/copy/indian-credit-language-reference.md`, which it links, it is the one authority on voice in this repo; where anything else here, or a skill under `.agents/skills/` (written for the old site's articles), says otherwise about wording, it wins. Do not add a second.
What it asks of this site, and what holds it:

- **An answer box** (what stands under "Summary" on a calculator, a salary page or a guide) answers the question first, then says what decides it and what to do about it, whole when lifted off the page. **There is no limit on its words, and no test may add one** (the owner, 29-12-2026): what is held is the paragraph,
  75 words at most. One that needs room is two or three short paragraphs, or a lead sentence and bullets: in the source a blank line parts paragraphs and "- " opens a bullet (`src/kit/summary.ts`). The audit notes a Summary past 160 words and passes it.
  **Bridge or cut**: a figure in it is a headline (a limit, a rate, the answer) or has its plain arithmetic beside it; one that takes three or four steps to prove is left out and proved in a section of its own, in rupees forward (the ₹8 lakh in the tax regime guide). On a general page the only figures are limits and rates set by law, a
  regulator or a scheme, read from `engine/data/`, what follows from them (₹12.75 lakh), and a lender's usual practice, said to be that. So it never moves with the boxes. `tests/summaries.test.ts` lists by hand the figures each may hold and the bridge some must say; `scripts/audit-aio.mjs` and `scripts/check.mjs` read it as built.
- **A salary page** (`income-tax-on-15-lakh-salary`, `15-lpa-in-hand-salary`) has its salary as its question, so its answer is in the first sentence, with what was deducted and assumed. What follows explains the one rule that makes that salary different (a slab's edge, the rebate, the cap on tax just above it, the surcharge, the
  PF ceiling), and no two pages may give the same reason. The cap is worked in full, with the slab tax it replaces, in a question of the 13 lakh, 14 LPA and 15 LPA pages (`variantFaqs` in `src/words/tax.ts`). It is about its own numbers: a neighbour's exception gets one sentence of contrast at most (15 LPA against 14). A yearly tax stands with its cess beside the monthly one, so that the first ÷ 12 gives the second (`tests/summaries.test.ts`). A pattern for many pages is written on 3 to 5 unlike ones first and **waits for the owner's yes** before the rest; the owner gave it on 29-12-2026, and every salary page is now written whole, from its first word. A new salary needs its own line in `src/words/pay-cases.ts`; the build stops without it.
- **A loan's callout gives its reason** (the owner, 31-12-2026): the rule and why it exists, the reader's figures, what to do, and which limit decides the loan. The rule's words are shared (`incomeRule` and `noRoom` in `src/kit/lending.ts`); `tests/copy-hygiene.test.ts` reads every gap and "no loan" message on ordinary and bent cases.
- **A figure in a slot takes `an()`** (`src/kit/format.ts`), so "an 8.5% rate" and "an ₹80 lakh loan" are right at every figure.
- **Banks may be named and compared.** The no-bank-names rule is ArthaGanit's, not this site's (the owner, 31-12-2026).
- **No invented person or firm**, in sample figures either: "a salaried borrower", "a ₹40 lakh home loan" (`tests/copy.test.ts`).

Labels are those of a bank's own papers: Summary, Sources, Key assumptions, Step-by-step calculation, Year-by-year schedule, Income limit (FOIR), RBI LTV limit,
Eligible loan amount. Phrases taken off the site for good are listed in `scripts/audit-aio.mjs` (every built page) and `tests/copy.test.ts` (every page's words).
The maker is described on About alone, and named on each guide as its reviewer, under the title: "Reviewed by … · Updated …", linked to About (the owner, 01-01-2027). No calculator names them. Give a guide its `modified` date whenever its words change. Every calculator says one of two things with its date, linked to "How we check": "Verified against
primary sources" where the page cites a law, a scheme's rules or a regulator (33 of them), "Formula verified" where it is arithmetic alone (31). Which one follows from the
sources the page cites (`src/components/Rules.astro`), and `scripts/audit-aio.mjs` holds the two together.

**Rates and periods.** A rate is "p.a." or "per year"; a label says "Monthly in-hand salary" or "Annual fee"; everywhere else "per month" and "per year". Never "8.5% a year" or "EMI a month"; "once a year" is fine. `tests/copy.test.ts` reads every page for it.

Plain and short. Amounts as "₹50 lakh" and "₹1.28 crore". A unit once, in a table's heading; rupees once, over the table. No "first
principles", no sales talk, no promise of returns. Explanations say "a borrower", "an investor".

## Boxes and parts used by a few pages

- **A date** (`date()` in `src/kit/day.ts`): the browser's own date box, held as days since 1970, written as yyyy-mm-dd in a link. Daily interest and XIRR.
- **A ready case that fills several boxes** (`Spec.follow`): the IRR page's "Start from". It falls to "Own" once one of its boxes is changed.
- **A list of amounts** (`Field.slim: 'list'`): the amount in words stands under the box's name on a desk. No hint in a slim box: there is no room for its "i".
- **A figure that ages** (`Field.stamp`): its date beside the box's name (the gold price), gone once the reader types their own.
- **One line under the formula** (`Spec.aside`): the DSCR and working capital pages have it, to arthaganit.com. Those two lines, one question on the DSCR page and one sentence in the working capital guide are the only links there; none in the header or the footer.
- **A small grid of boxes** (`Field.cell`, `Field.adds`; `tilesOf` and `traysHtml` in `src/kit/balance.ts`): short boxes in one tile, a line for each `row` under one line of headings (the loan offers), or one line with their own names over them (the three day counts). No slider, no ready values. `adds` is the button that
  brings out the next line and puts the last away. A rupee box in it is narrow on purpose, so keep its most below one crore.
- **A bar in two parts** (`rows[].of`, `bars.key`): interest and fees in one bar. The row pointed out is lit; the others are grey wherever one is lit.
- **A gauge** (`Scale.end`): a scale with a fixed reach (DSCR, 0 to 2.5×).

- **A line that follows the figures** (`Field.says`): a legal limit and whether it was applied. The figure typed stays in its box; only the sum is cut. A `hint` may be worked from the boxes too, and `Field.opens` puts a few words after it that open "More options" on a longer way of answering.
- **Deductions by section** (the income tax page): the main box is one total, never capped, until the reader asks for the sections. It then shows what they come to after each limit. A total typed there puts them away (`follow`, whose last argument says whether a reader made the change).

## Known gaps

- The section numbers and limits of `data/old-regime-deductions.json` were read on 30-12-2026 in the Income-tax Act, 2025 as passed by both Houses, at sansad.in, and in the Finance Bill, 2026: incometaxindia.gov.in refuses this machine.
- `tsc` reports 18 type errors, all in `engine/deep/` (the old code under stricter settings). The tests pass. Fix them in the row that brings each module to a page.
- `engine/income-tax.ts` is for the tax year 2026-27. The old `engine/deep/utils/tax.ts` stays as its second working in the tests.
- Laws move after any model's memory ends: the provident fund wage ceiling went from ₹15,000 to ₹25,000 on 17-09-2026 and was caught only because the source was read. Read the source for every statutory figure, every time.
- Section 19 of the Income-tax Act, 2025 (professional tax as a deduction from salary) could not be read from a primary source on 22-12-2026, so the salary page does not take professional tax off taxable income; it says so.
- The page check needs Playwright, pinned in `package.json` to one exact version so that this machine, GitHub and the
  Chromium build each keeps all agree; change the pin and the browser together. It opens six pages at a time (about five and a half minutes on four cores, as it reads every page in both themes and measures the contrast of its words).
  It runs Chromium with font hinting off (`--font-render-hinting=none`), as a phone draws: with the hinting of GitHub's
  Linux runner, words came out wider and three layouts that fit a phone with 1 to 2.5 px to spare wrapped there (the first
  CI run, 23-12-2026). `CHECK_HINTING=full` brings that drawing back and `CHECK_WIDER=4` draws every word 4% wider.
  `CHECK_BROWSER=webkit` runs it in Safari's engine, which is installed apart; there run `CHECK_WORKERS=1`, as with
  several pages at once a tap is sometimes lost. `CHECK_ONLY=/sip-calculator/,/` opens only the pages named.
- Two browsers do not agree on the last place of a power (`Math.pow`). A figure standing on the edge between two rupees
  then prints a rupee apart in Safari and in Chrome. Never seek a break-even on rounded figures: `prepayOrInvest` did,
  and the WebKit run caught it on 23-12-2026.
- Nothing moves as a page loads: a layout shift of 0 on every calculator at four sizes, with the font held back (27-12-2026). Inter is taken at the first
  paint or not at all for that visit (`font-display: optional`, both files preloaded), so a slow first visit reads in the device's own letters. A row of a name and a figure is centred, not set on a baseline, so it is as tall in any letters (`anyLetters` in the check). Behind it stand
  the device's own letters drawn to Inter's widths and heights (`Inter Fallback` in `frame.css`; regular and bold sized apart), so a line breaks where Inter's would. The check fails a page that moves by more than 0.02 and prints any that stirs at all. It counts
  only the page as built: `lettered()` turns `optional` into `swap` so that a layout is read in Inter, and a move counted after that is the check's own (it failed four CI runs of 27-12-2026).
- A slow machine draws a page before it has read all of it, and the output panel of a calculator then moved when the
  chart came. The first paint now waits for the part after the calculator (`waitFor` in `src/components/Head.astro`).
- The heaviest page (home loan eligibility) loads 59 KB of script before compression as it opens (measured 30-12-2026). The check's budget is 60 KB on every page (the owner, 30-12-2026). The three cards' own calculators come in only once a box is touched, and are not in that count. The list of every
  calculator's file is 6 KB, so it stands in `src/kit/specs.ts` and comes in at the first touch of a box; a built page names its own calculator in `data-src` (`astro.config.mjs`).
  In a data file the figures stand at the top and where each was read under `sources`, which only `conventions` and `sources` of a page may import, so the script never carries it. A calculator's page names its own files in its head (`nameFiles` in `astro.config.mjs`), so they are
  asked for together; the script that fetches a calculator holds no list of what the others need.
  The words quoted from each source sit in a file beside the data (`income-tax.words.json`, `schedule.words.json` and the rest),
  which only the tests read, so no page sends them to its reader. A new data file does the same. What a page prints and its script never
  reads (`conventions`, `sources`, `related`) is taken out of the script when the site is built (`astro.config.mjs`).
- The Cost Inflation Index (`engine/data/cost-inflation-index.json`, 384 for 2026-27) is the owner's table: on 23-12-2026 neither the
  notification nor the department's table could be opened from here. The file and the capital gains page say so. Confirm it at the source.
- The provident fund's 8.25% is the rate recommended for 2025-26 on 2 March 2026; none for 2026-27 had been found on 27-12-2026. That
  POMIS interest bears no TDS, and whether KVP's interest is taxed year by year or at the end, could not be read at a primary source; the pages say neither, only that the interest is taxable.
  The share of rent a lender counts (60%, usually 50% to 75%) is the owner's brief of 27-12-2026, said on the page as indicative lender policy. Home loan eligibility opens at half of in-hand pay (the owner's brief, 27-12-2026); no rule fixes that share.
- Read at the RBI's site on 28-12-2026: the gold loan rules in force are in the bank Directions that took in the circular of June 2025, and accept "coins made of gold or silver" up to 50 g without saying
  bank-minted, so the page says "Gold coins, up to 50 g". The gold price is the IBJA close of 24-12-2026; change it in `data/gold-loan.json`.
- The 25% margin the working capital page opens at is the owner's example (30-12-2026): no RBI rule sets one. The day counts in its table are examples of each trade, not published averages, and the page says so. RBI's MSME Direction does not print the 20% of the turnover norm; its FAQ (question 7) and its Directions for urban co-operative banks (paragraphs 206 to 210) do.
- Insurance sold with a loan: the final rules (RBI/2026-27/115 for banks, 123 for NBFCs, 124 for housing finance companies) were read on 01-01-2027 and are on the loan offers guide and calculator. What they leave open: "any TPPS Provider" may mean only the insurers a lender works with, so the pages quote RBI's words beside ours.
- Lender policy, not law, and said so on each page (the owner's brief, 28-12-2026): 50% of income for EMIs, 85% of a car's price, 65%, 55% and 70% of a home, a shop and a plot, and the DSCR readings. GST at 18% on a loan's fee is a stated assumption.
- No page is built for another country yet. `Spec.locale` and `src/kit/locale.ts` are the seam for it; `tests/locale.test.ts` holds that
  the shared renderer writes no rupee sign or lakh of its own. A page's own words and figures still call India's formatters (`format.ts`).
  A scheme page loads about 50 KB (19 KB gzipped): it was 83 KB while the rules of every scheme travelled in one file.
