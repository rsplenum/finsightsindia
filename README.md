# Arthametic

Money calculators for India: the answer first, then the working. Built to be served as plain files from
Cloudflare, at arthametic.com. The name joins artha, money, and arithmetic.

- The plan and the reasons: [`docs/rebuild/02-plan.md`](docs/rebuild/02-plan.md)
- The study of fincalculator.in: [`docs/rebuild/01-fincalculator-teardown.md`](docs/rebuild/01-fincalculator-teardown.md)
- What the owner needs to do to go live: [`docs/rebuild/03-owner-steps.md`](docs/rebuild/03-owner-steps.md)
- How to work in the repo: [`AGENTS.md`](AGENTS.md)

```
npm install
npm run dev      # localhost:4321
npm run verify   # tests, build, page check
```

Astro (static), TypeScript, hand-written CSS on Tailwind's reset, Vitest. Node 22. The old FinSights India site is
kept whole in `legacy/`.
