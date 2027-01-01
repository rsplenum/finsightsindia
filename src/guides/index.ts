/** Every guide, in the order the hub lists them. Adding one here adds its page, its place in the sitemap, the search and the hub. */
import { FLAT_REDUCING } from './flat-vs-reducing';
import { GOLD_RULES } from './gold-loan-rules';
import { HOME_RULES } from './home-loan-rules';
import { HRA_RULES } from './hra-rules';
import { LOAN_OFFERS } from './loan-offers';
import { INSURANCE_RETURN } from './insurance-return';
import { SAVE_TAX } from './save-tax-salary';
import { SMALL_SAVINGS } from './small-savings';
import { TAX_REGIMES } from './tax-regimes';
import { WORKING_CAPITAL } from './working-capital';
import type { Guide } from './types';

export type { Guide, GuideTable } from './types';
export const GUIDES: Guide[] = [TAX_REGIMES, GOLD_RULES, HOME_RULES, HRA_RULES, SMALL_SAVINGS, FLAT_REDUCING, LOAN_OFFERS, WORKING_CAPITAL, INSURANCE_RETURN, SAVE_TAX];
/** The guides that lead to a calculator, for the link back from its page. A worked page takes its calculator's. */
export const guidesFor = (slug: string) => GUIDES.filter((g) => g.related.includes(slug));
