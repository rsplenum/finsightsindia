// Names every lender's figure whose last day has passed, by the lender's own paper (`validThrough` in src/data/indian-lenders.ts), and every page that shows it.
// It never fails a build of itself: `npm run rates` prints the list and ends well, and GitHub shows it as a warning on every run. Before a merge that puts the
// lender pages on the live site, `npm run rates -- --strict` ends in an error while anything on it is past its day. `--on=2027-01-05` asks about another day.
import { LENDERS, PAGED, peersOf, staleOn, type Lender } from '../src/data/indian-lenders.ts';

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const today = arg('on') ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()), github = process.env.GITHUB_ACTIONS === 'true';
if (!/^\d{4}-\d\d-\d\d$/.test(today)) throw new Error(`--on takes a day as yyyy-mm-dd, not "${today}"`);
const at = (l: Lender) => `${l.product}/${l.slug}`, days = (to: string) => Math.round((Date.parse(to) - Date.parse(today)) / 864e5);
/** The lender's own page, and those whose table of lenders it stands in. */
const seenOn = (l: Lender) => PAGED.filter((p) => p === l || peersOf(p).some((x) => x === l)).map(at).join(', ');

const stale = staleOn(today), ahead = LENDERS.filter((l) => l.validThrough && !stale.includes(l)).sort((a, b) => a.validThrough!.localeCompare(b.validThrough!));
if (stale.length) {
  console.log(`\n!!! STALE RATE: ${stale.length} on ${today} !!!`);
  for (const l of stale) {
    const says = `${l.shortName} ${l.product}: ${l.expires} ended on ${l.validThrough}. Read ${l.sourceUrl} again. Shown on: ${seenOn(l)}`;
    console.log(`  STALE RATE  ${says}`);
    if (github) console.log(`::warning file=src/data/indian-lenders.ts,title=STALE RATE::${says}`);
  }
} else console.log(`No lender's figure is past its last day on ${today}.`);
for (const l of ahead) console.log(`  ends in ${days(l.validThrough!)} day(s), on ${l.validThrough}: ${l.shortName} ${l.product}, ${l.expires}`);
if (stale.length && process.argv.includes('--strict')) process.exit(1);
