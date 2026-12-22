/** Facts about the site itself, kept in one place. */
export const SITE = {
  name: 'Project Finsight',
  url: 'https://projectfinsight.com',
  tagline: 'Money sums for India, answered first and worked in full.',
  reviewer: { name: 'Rahul Sharma', href: '/about/' },
  /** A mailbox on the site's own domain. It must exist before launch (docs/rebuild/03-owner-steps.md). */
  email: 'hello@projectfinsight.com',
  /** The day the pages' figures and words were last checked as a whole; each page may carry its own later date. */
  checked: '2026-12-22',
};
export const showDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
