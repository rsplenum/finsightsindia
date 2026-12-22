# What only Rahul can do

Written 22-12-2026. Seven steps, in order. The first three put the site live; they take about 20 minutes
together. Screen names in Cloudflare change now and then, so a label may differ slightly from what is
written here.

## To go live

**1. Buy projectfinsight.com.** On 22-12-2026 the name had no DNS record, which normally means nobody
owns it. Confirm on the registrar's search and buy it. Cloudflare sells domains at its own cost with no
markup (dashboard: Domain Registration, Register Domains); buying it there also puts it in the right
account with nothing more to set up.

**2. Connect this repo to Cloudflare.** I tried to deploy from the session and Cloudflare refused: the
token this session holds can read the account but may not create a site in it. The simplest fix needs no
token at all:

- Cloudflare dashboard: Workers & Pages, Create, Import a repository, choose `rsplenum/finsightsindia`.
- Build command: `npm run build`. Deploy command: `npx wrangler deploy`.
- Production branch: `main`. Leave builds for other branches on, so every pull request gets its own
  preview address.

From then on every merge to `main` publishes by itself. The other way is to give the session's token the
"Workers Scripts: Edit" permission; then a session can deploy directly.

**3. Attach the domain and switch indexing on.** In the new Worker's settings: Domains & Routes, add
`projectfinsight.com` and `www.projectfinsight.com`. Then, only when you want Google to see the site, add
a build variable `PUBLIC_LIVE` with the value `1` to the production build. Until that variable is set,
every page tells search engines to stay away. This is deliberate: set it on launch day, not before.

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

**7a. How you are named on tax pages.** The site says "Reviewed by Rahul Sharma" and links to About, which
today gives the name only. For tax pages Google and readers look for why this person can be trusted on
tax. Say what you want shown (a qualification, years of practice, nothing). Nothing about any employer
will be shown in any case.

**7b. The old articles.** 58 tax articles (about 115,000 words) sit in `legacy/`. They give the site
something to read, which helps the AdSense review. They were made by the old article pipeline, so my
recommendation is to bring over the best 10 to 15 after a read for accuracy, not all 58 at once. Say if
you would rather have all or none.

**7c. The name.** The site is built as "Project Finsight" at projectfinsight.com, as you asked. The old
site was FinSights India. If you want the old name's history kept, the old domain can forward to the new
one; say so and it goes on the list.
