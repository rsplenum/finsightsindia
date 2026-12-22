# What only Rahul can do

Written 22-12-2026. Seven steps, in order. The first three put the site live; they take about 20 minutes
together. Screen names in Cloudflare change now and then, so a label may differ slightly from what is
written here.

## To go live

**1. Buy projectfinsight.com.** On 22-12-2026 the name had no DNS record, which normally means nobody
owns it. Confirm on the registrar's search and buy it. Cloudflare sells domains at its own cost with no
markup (dashboard: Domain Registration, Register Domains); buying it there also puts it in the right
account with nothing more to set up.

**2. Connect this repo to Cloudflare.** A session cannot do this: its token can read the account but
may not create a site in it. In the dashboard it takes five minutes and no token:

- Cloudflare dashboard: Workers & Pages, Create (or Create application), Import a repository, GitHub.
  When GitHub asks, choose "Only select repositories" and tick `rsplenum/finsightsindia`.
- Project name: `finsightsindia` (it must match `name` in `wrangler.jsonc`). Production branch: `main`.
- Build command: `npm run build`. Deploy command: `npx wrangler deploy` (the default; leave it).
- Leave builds for other branches on, with their command as it is (`npx wrangler preview`), so each
  branch gets its own preview address.

From then on every merge to `main` publishes by itself. The site is on Workers, not Pages (see
`02-plan.md`). What Cloudflare needs to know is in `wrangler.jsonc`, so the form above is all there is to
fill.

**3. Attach the domain and switch indexing on.** In the project: Settings, Domains & Routes, Add, Custom
domain; add `projectfinsight.com` and then `www.projectfinsight.com`. The domain must use Cloudflare's
nameservers, which it does if it was bought there in step 1. Then, only when you want Google to see the
site: Settings, Build, Variables and secrets, add `PUBLIC_LIVE` with the value `1`, and deploy again.
Until that variable is set every page tells search engines to stay away. Preview addresses always will,
even after it is set: the build also checks that it is building `main`. Set it on launch day, not before.

## To be trusted and paid

**4. Make the mailbox.** The site shows `hello@projectfinsight.com` on its Contact, About and Privacy
pages. In Cloudflare: Email, Email Routing, forward that address to an inbox you read. AdSense reviewers
and readers both use it.

**5. Search Console.** Add `projectfinsight.com` as a domain property at search.google.com/search-console
(it asks for one DNS record, which goes in Cloudflare's DNS page), then submit
`https://projectfinsight.com/sitemap.xml`.

**6. AdSense.** Apply at adsense.google.com once the tax, salary and savings pages are live (planned for
26 or 27 December), not before: a thin first application can be refused. When Google gives you a
publisher number (it starts `pub-`), send it to a session. It is public, not a secret; it goes in
`src/ads.json` and the ads and the privacy wording switch on together.

## Three decisions that are yours

**7a. How you are named.** About now carries what arthaganit.com's About carries: your name, the NIBM
credit-management credential and 6+ years of experience, with no employer named, and each calculator's
"Reviewed by" line links to it. A tax reader may look for a tax qualification, which this is not; the
pages lean on their sources and their two workings instead. Say if you want the wording changed.

**7b. The old articles.** 58 tax articles (about 115,000 words) sit in `legacy/`. They give the site
something to read, which helps the AdSense review. They were made by the old article pipeline, so my
recommendation is to bring over the best 10 to 15 after a read for accuracy, not all 58 at once. Say if
you would rather have all or none.

**7c. The name.** The site is built as "Project Finsight" at projectfinsight.com, as you asked. The old
site was FinSights India. If you want the old name's history kept, the old domain can forward to the new
one; say so and it goes on the list.
