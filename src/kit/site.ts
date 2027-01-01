/** Facts about the site itself, kept in one place. */
export const SITE = {
  name: 'ArthaMetic',
  url: 'https://arthametic.com',
  tagline: 'Loan, tax, SIP and salary calculators for India.',
  /** Who makes the site and why a reader can trust the sums, said in full on About alone; a guide gives the name as its reviewer. No employer is ever named. */
  maker: { name: 'Rahul Sharma', id: 'rahul-sharma', credential: 'NIBM certified Credit Management Professional', body: 'National Institute of Bank Management, Pune', bodyUrl: 'https://www.nibmindia.org/', years: '6+ years' },
  /** The maker's other site. */
  sister: { name: 'Arthaganit', url: 'https://arthaganit.com/', what: 'tools that prepare the documents a lender asks for before a loan' },
  /** A mailbox on the site's own domain. It must exist before launch (docs/rebuild/03-owner-steps.md). */
  email: 'support@arthametic.com',
  /** The day the pages' figures and words were last checked as a whole; each page may carry its own later date. */
  checked: '2026-12-27',
  /** The day the privacy page and the terms last changed. */
  policies: '2026-12-26',
};
/** What a calculator may say of how it was checked: against documents where it cites any, else that its formula was. It follows from what the page cites, never from a list. */
export const stampOf = (cited: boolean) => (cited ? 'Verified against primary sources' : 'Formula verified');
export const showDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
