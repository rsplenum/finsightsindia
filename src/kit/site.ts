/** Facts about the site itself, kept in one place. */
export const SITE = {
  name: 'ArthaMetic',
  url: 'https://arthametic.com',
  tagline: 'Money sums for India, answered first and worked in full.',
  reviewer: { name: 'Rahul Sharma', href: '/about/#rahul-sharma' },
  /** Who makes the site and why a reader can trust the sums, said in full on About alone. No employer is ever named. */
  maker: { name: 'Rahul Sharma', id: 'rahul-sharma', credential: 'NIBM certified Credit Management Professional', body: 'National Institute of Bank Management, Pune', bodyUrl: 'https://www.nibmindia.org/', years: '6+ years' },
  /** The maker's other site. */
  sister: { name: 'Arthaganit', url: 'https://arthaganit.com/', what: 'tools that prepare the documents a lender asks for before a loan' },
  /** A mailbox on the site's own domain. It must exist before launch (docs/rebuild/03-owner-steps.md). */
  email: 'support@arthametic.com',
  /** The day the pages' figures and words were last checked as a whole; each page may carry its own later date. */
  checked: '2026-12-22',
  /** The day the privacy page and the terms last changed. */
  policies: '2026-12-26',
};
export const showDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
