# Project Finsight: how to work in this repo

A site of money calculators for India at projectfinsight.com. Rahul is the owner. The aim: the answer
first, the working shown, every figure checked twice, and nothing that slows a phone. The why and the
order of work are in `docs/rebuild/02-plan.md`; start there.

## Lines that do not bend

1. Every figure a reader sees comes from code in `engine/` (pure TypeScript, no screen code). Never from an AI.
2. Every sum has a second, separate working in its test, and a public worked figure with its source and date where one exists.
3. Rates, slabs and limits set by law or government live in dated files under `engine/data/`, each value with its primary source. No tax or scheme page goes live on an unverified value.
4. A missing fact is never filled in silently. State the assumption on the page ("How this is worked").
5. Nothing from Rahul's office or employer, and no mention of any employer on the site. No PAN, no GSTIN. Secrets only in environment settings.
6. TypeScript only.
7. No ad above the answer or inside the inputs. Ad boxes keep a fixed size.
8. Nothing is indexed unless the build has `PUBLIC_LIVE=1`.

Everything else here is a lesson, not a law. Set one aside when it blocks a better result, and say so in one line.

## The shape

| Path | What it holds |
|---|---|
| `engine/` | The sums. `everyday.ts` (SIP, FD, RD and the basics), `loans.ts`, `schedule.ts` (repayment schedules) |
| `engine/deep/` | The old site's deep maths and its tests: tax, SIP and SWP simulators, insurance, options. Not yet on a page |
| `engine/data/` | Dated rules and rates |
| `src/calculators/` | One file per calculator: its boxes, its sum, its words. Adding a file adds a page |
| `src/kit/` | The shared parts: `render.ts` writes the HTML at build time and again in the browser; `client.ts` is the only script a page loads |
| `src/pages/` | `[slug].astro` is every calculator's page; the rest are the home and trust pages |
| `src/styles/global.css` | All colours, type and layout |
| `tests/`, `engine/deep/tests/` | The checks on the maths |
| `scripts/check.mjs` | Opens every built page at three screen sizes and fails on a fault a reader would meet |
| `docs/rebuild/` | The competitor study, the plan, the owner's steps |
| `legacy/` | The old site, whole. Read and copy from it; do not build on it |

## Commands

- `npm run dev`: the site at localhost:4321.
- `npm test`: the maths.
- `npm run verify`: tests, build, then the page check. Run it before every push.
- `npm run deploy`: build and publish to Cloudflare (needs a token that may edit Workers).

## Adding a calculator

1. Write the sum in `engine/` with its test: a second working, and a public figure with source and date.
2. Add `src/calculators/<slug>.ts` (copy the nearest one) and list it in `src/kit/registry.ts`.
3. Title, description and the opening capsule take their figures from the engine, never typed by hand.
4. `npm run verify`.

## The page, in order

Answer card, then "Your figures" (extra inputs under one closed "More options"), the short answer in
words, the working as a paper sum, the year-by-year chart and table, the table of common cases, the
explanation, how it is worked and who reviewed it, related tools. On a phone the answer is on the first
screen; the check enforces it.

## Words

Plain and short. Amounts as "₹50 lakh" and "₹1.28 crore". A unit once, in a table's heading. No "first
principles", no sales talk, no promise of returns. Explanations say "a borrower", "an investor"; invented
names live only in sample figures.

## Known gaps

- `tsc` reports 18 type errors, all in `engine/deep/` (the old code under stricter settings). The tests pass. Fix them in the row that brings each module to a page.
- The tax engine is for financial year 2025-26.
- The page check needs Playwright and runs locally, not yet in CI.
