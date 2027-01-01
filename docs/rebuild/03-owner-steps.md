# What only Rahul can do

Written 22-12-2026, brought up to date 26-12-2026 for the name ArthaMetic. Screen names in Cloudflare change now
and then, so a label may differ slightly from what is written here.

Done: arthametic.com is bought, at Cloudflare (26-12-2026, to 26-12-2027; keep auto-renew on), and this repo is connected
to the Cloudflare project `finsightsindia`, so every merge to `main` publishes by itself. The project keeps its old
name: no reader sees it, and changing it would break the connection.

## To go live, in this order

**1. Merge the change of name.** Done on 26-12-2026.

**2. Attach the address.** Cloudflare dashboard: Workers & Pages, `finsightsindia`, Settings, Domains & Routes, Add,
Custom Domain: `arthametic.com`, Add Custom Domain. Cloudflare makes the DNS record and the certificate itself. The site
then opens at arthametic.com, still hidden from Google.

**3. Lead www to the plain address.** Two parts, both under the domain arthametic.com. DNS, Records, Add record: type `A`, name
`www`, address `192.0.2.0` (a placeholder Cloudflare's guide gives; nothing is there), proxy on. Then Rules, Redirect Rules,
a new rule: request URL `https://www.*`, target URL `https://${1}`, status 301, keep the query string.

**4. Make the mailbox.** The site shows `support@arthametic.com` on its Contact, About, Privacy and Terms pages. Dashboard: Compute,
Email Service, Email Routing, Onboard Domain, arthametic.com. Under Destination Addresses add an inbox you read and press the
link in the mail Cloudflare sends. Under Routing Rules, Create routing rule: `support`, Send to an email, that inbox. Then
write to it from another address, to see it arrive.

**5. Look at it, then let Google in.** When the site at arthametic.com looks right to you: Workers & Pages, `finsightsindia`,
Settings, Build, Build variables and secrets, add `PUBLIC_LIVE` with the value `1` (a build variable, not one of the Worker's own).
Then run the latest build of `main` again. Until then every page tells search engines to stay away. Previews and the
workers.dev address always will.

**6. Search Console.** Add `arthametic.com` as a domain property at search.google.com/search-console (it asks for one DNS
record, which goes in Cloudflare's DNS page), then submit `https://arthametic.com/sitemap.xml`.

## The rule that keeps addresses with figures out of Google

Live since 31-12-2026, set by hand in Cloudflare and not in this repo: the `arthametic.com` zone, Rules, Transform Rules, a Response Header Transform Rule. It is
free, runs no code of ours and has no daily limit. If the domain is ever moved to another zone or account, make it again.

- **Name:** `Noindex query string pages`
- **Custom filter expression:** `(http.host eq "arthametic.com" and http.request.uri.query ne "" and not http.request.uri.path contains ".")`
- **Action:** set static response header `X-Robots-Tag` to `noindex, follow`

An address with a query is a reader's own case of a page, so Google is asked to leave it out and still follow its links. A clean address must never carry the
header, or the page itself would leave Google. The path without a "." leaves files alone (pictures, scripts, `robots.txt`). Check both after any change to the rule:

```
curl -I "https://arthametic.com/home-loan-eligibility-calculator/?salary=100000&value=8000000"   # x-robots-tag: noindex, follow
curl -I "https://arthametic.com/home-loan-eligibility-calculator/"                               # no x-robots-tag
```

## To be paid

**7. AdSense.** Apply at adsense.google.com once arthametic.com is open to Google (step 5), not before: a thin or hidden
site can be refused. Everything below is a build variable, in the same place as `PUBLIC_LIVE`, followed by a new build of `main`.
None of it is secret.

1. *To apply:* `PUBLIC_ADSENSE_PUB_ID`, the number Google gives you (`pub-` and 16 digits). It writes `ads.txt` and the tag
   Google reads to know the site is yours. No ad and no empty box appears.
2. *Once approved:* in AdSense make three display units of a fixed size, named `result-anchor`, `desktop-rail` (300 by 600) and
   `mid-content`, and send their numbers to a session: they go in `src/ads.json`.
3. In AdSense, Privacy & messaging, publish the message for European visitors: the privacy page says they are asked first.
4. *To switch on:* `PUBLIC_ADSENSE_ENABLED` with the value `true`. If the publisher or a unit is missing, the live build stops and
   says which, so an empty box is never published. To switch off, delete it.

## Three decisions that are yours

**8a. How you are named.** About now carries what arthaganit.com's About carries: your name, the NIBM
credit-management credential and 6+ years of experience, with no employer named, and each guide's
"Reviewed by" line links to it (no calculator has one, 01-01-2027). A tax reader may look for a tax qualification, which this is not; the
pages lean on their sources and their two workings instead. Say if you want the wording changed.

**8b. The old articles.** 58 tax articles (about 115,000 words) sit in `legacy/`. They give the site
something to read, which helps the AdSense review. They were made by the old article pipeline, so my
recommendation is to bring over the best 10 to 15 after a read for accuracy, not all 58 at once. Say if
you would rather have all or none.

**8c. The name.** Settled on 26-12-2026: ArthaMetic, at arthametic.com. Still open: a search of India's trademark register in
classes 36 (finance) and 42 (software), with "Arthmetic" and other near spellings in it.
