/** The post office schemes side by side. Every rate, limit and payout is asked of engine/schemes/ and engine/data/small-savings/. */
import { KVP, kisanVikasPatra } from '../../engine/schemes/kvp';
import { MIS, monthlyIncome } from '../../engine/schemes/monthly-income';
import { NSC, nsc } from '../../engine/schemes/nsc';
import { PPF, ppf } from '../../engine/schemes/ppf';
import { QUARTER, SAVINGS } from '../../engine/schemes/quarter';
import { SCSS, scss } from '../../engine/schemes/scss';
import { SSA, sukanya } from '../../engine/schemes/sukanya';
import { TD, timeDeposit } from '../../engine/schemes/time-deposit';
import TAX from '../../engine/data/savings-tax.json';
import { pct, rs, short, span } from '../kit/format';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

const R = RULES.savings, LAKH = 100000, CAP = short(TAX.deduction.max);
const td5 = TD.terms.find((t) => t.years === 5), y = (months: number) => `${months / 12} years`;
const each = (p: { eachPayout: number }, how: string) => `${rs(p.eachPayout)} ${how}`;
const wait = { nsc: nsc(LAKH, NSC.ratePct), kvp: kisanVikasPatra(LAKH, KVP.ratePct, KVP.termMonths) };
const paid = { scss: scss(LAKH, SCSS.ratePct), mis: monthlyIncome(LAKH, MIS.ratePct), td: timeDeposit(LAKH, td5!.ratePct, td5!.years) };
const ppfFull = ppf(PPF.maxYear, PPF.ratePct, PPF.termYears), ssaFull = sukanya(SSA.maxYear, SSA.ratePct);
const couple = scss(SCSS.max, SCSS.ratePct), joint = monthlyIncome(MIS.maxJoint, MIS.ratePct);
const rulesDoc = (label: string, href: string) => ({ label, href, date: SAVINGS.rulesReadOn });
const { name: Q, before: BEFORE } = SAVINGS.quarter;

export const SMALL_SAVINGS: Guide = {
  slug: 'post-office-small-savings-rates-2026',
  name: 'Post office savings rates',
  h1: `Post office small savings rates, ${QUARTER}`,
  title: 'Post Office Interest Rates Jan–Mar 2027: PPF, NSC, SCSS, SSY',
  description: `Post office rates for ${QUARTER} (${Q}), all unchanged: SCSS and SSY ${pct(SCSS.ratePct)}, NSC ${pct(NSC.ratePct)}, KVP ${pct(KVP.ratePct)}, POMIS ${pct(MIS.ratePct)}, PPF ${pct(PPF.ratePct)}. Limits, lock-in, tax.`,
  lede: `Rates for ${Q}, unchanged from ${BEFORE}, with limits, lock-in and tax for each scheme.`,
  summary: `Post office rates for ${QUARTER} (${Q}) are the same as for ${BEFORE}. The Finance Ministry kept every rate unchanged in its memorandum of 31 December 2026.

The highest rate is ${pct(SCSS.ratePct)}, paid by the Senior Citizens’ Savings Scheme (SCSS) and Sukanya Samriddhi. The right scheme depends on how you want your money back:

- Regular income: SCSS pays every quarter, and the Monthly Income Scheme pays ${pct(MIS.ratePct)} in monthly payments.
- One payment at the end: National Savings Certificates (NSC) pay ${pct(NSC.ratePct)} and Kisan Vikas Patra ${pct(KVP.ratePct)}.
- Yearly saving for many years: Sukanya Samriddhi is for a daughter, and PPF, at ${pct(PPF.ratePct)}, is open to everyone.

The Government reviews the rates every quarter. A new rate applies to money already in PPF and Sukanya Samriddhi. In the other schemes, including time deposits, your rate stays fixed for the term.`,
  sections: [
    { id: 'rates', jump: 'Rates and limits', h2: 'Interest rates, terms and limits', blocks: [
      { table: { caption: `Post office schemes, ${QUARTER} (${Q})`, head: ['Scheme', 'Rate', 'Term', 'Interest', 'Minimum', 'Maximum'], rows: [
        ['Senior Citizens’ (SCSS)', pct(SCSS.ratePct), y(SCSS.termMonths), 'Paid quarterly', rs(SCSS.min), short(SCSS.max)],
        ['Sukanya Samriddhi (SSY)', pct(SSA.ratePct), `${SSA.termYears} years`, 'Added yearly', `${rs(SSA.minYear)} per year`, `${short(SSA.maxYear)} per year`],
        ['NSC', pct(NSC.ratePct), y(NSC.termMonths), 'Added yearly', rs(NSC.min), 'No limit'],
        ['KVP', pct(KVP.ratePct), span(KVP.termMonths), 'Added yearly', rs(KVP.min), 'No limit'],
        ['5-year time deposit', pct(td5!.ratePct), `${td5!.years} years`, 'Paid yearly', rs(TD.min), 'No limit'],
        ['Monthly Income (POMIS)', pct(MIS.ratePct), y(MIS.termMonths), 'Paid monthly', rs(MIS.min), `${short(MIS.maxSingle)}, joint ${short(MIS.maxJoint)}`],
        ['PPF', pct(PPF.ratePct), `${PPF.termYears} years`, 'Added yearly', `${rs(PPF.minYear)} per year`, `${short(PPF.maxYear)} per year`]],
        note: `The 1, 2 and 3-year time deposits pay ${TD.terms.slice(0, 3).map((t) => pct(t.ratePct)).join(', ').replace(/, ([^,]*)$/, ' and $1')}. The savings account pays ${pct(SAVINGS.schemes.savings.ratePct)} and the 5-year recurring deposit ${pct(SAVINGS.schemes.rd.ratePct)}.` } },
      `The Finance Ministry’s Department of Economic Affairs confirmed these rates in <a href="${RULES.documents.memo.url}" rel="noopener">Office Memorandum F. No. 1/4/2019-NS</a> of 31 December 2026. It covers 1 January to 31 March 2027 and leaves every rate unchanged from ${BEFORE}. The next review is for the quarter starting 1 April 2027.`,
      `A review affects the schemes differently. A certificate or deposit bought today keeps its rate to maturity. A PPF or Sukanya account earns whatever rate is notified for each quarter, on the whole balance.`,
    ] },
    { id: 'returns', jump: 'Returns', h2: `What ${short(LAKH)} earns`, blocks: [
      { table: { caption: `One deposit of ${short(LAKH)} at ${QUARTER} rates`, head: ['Scheme', 'You receive', 'At maturity (₹)', 'Total interest (₹)'], rows: [
        ['NSC', 'Nothing until maturity', rs(wait.nsc.maturity).slice(1), rs(wait.nsc.interest).slice(1)],
        ['KVP', 'Nothing until maturity', rs(wait.kvp.maturity).slice(1), rs(wait.kvp.interest).slice(1)],
        ['SCSS', each(paid.scss, 'per quarter'), rs(paid.scss.maturity).slice(1), rs(paid.scss.interest).slice(1)],
        ['5-year time deposit', each(paid.td, 'per year'), rs(paid.td.maturity).slice(1), rs(paid.td.interest).slice(1)],
        ['POMIS', each(paid.mis, 'per month'), rs(paid.mis.maturity).slice(1), rs(paid.mis.interest).slice(1)]],
        note: `Before tax. KVP runs for ${span(KVP.termMonths)}, the others for 5 years.` } },
      `The totals are not a ranking. NSC ends higher than SCSS because its interest stays invested, while SCSS pays you every quarter. Interest you do not collect from SCSS or POMIS earns nothing more, so move it to another deposit if you do not need it.`,
      `The two long-term accounts take yearly deposits. The full ${short(PPF.maxYear)} per year in ${open('ppf-calculator', { yearly: PPF.maxYear }, 'PPF')} grows to about ${short(ppfFull.maturity)} in ${PPF.termYears} years if the rate stays at ${pct(PPF.ratePct)}. In a ${open('sukanya-samriddhi-calculator', { yearly: SSA.maxYear }, 'Sukanya Samriddhi account')}, it grows to about ${short(ssaFull.maturity)}: you deposit for ${SSA.depositYears} years and the account matures after ${SSA.termYears}. For both, deposit by the 5th of the month to earn interest for that month.`,
    ] },
    { id: 'lock-in', jump: 'Lock-in', h2: 'When you can take money out early', blocks: [
      { table: { caption: 'Early withdrawal rules', head: ['Scheme', 'Earliest exit', 'Cost or condition'], rows: [
        ['Time deposit', `After ${R.td.closeAfterMonths} months`, 'Savings account rate in the first year, a reduced rate after it'],
        ['POMIS', `After ${MIS.earlyClosure.notBeforeYears} year`, `${MIS.earlyClosure.cutPctBeforeYears3}% of the deposit up to 3 years, then ${MIS.earlyClosure.cutPctAfter}%`],
        ['SCSS', 'Any time', `Interest recovered in year 1, then ${pct(R.scss.cutPct)} of the deposit up to 2 years and ${R.scss.laterCutPct}% later`],
        ['KVP', `After ${span(R.kvp.closeAfterMonths)}`, 'A lower value fixed by the scheme'],
        ['PPF', `Part withdrawal after ${R.ppf.withdrawAfterYears} full years`, `Up to ${R.ppf.withdrawPct}% of an earlier balance, once a year`],
        ['Sukanya Samriddhi', `Girl aged ${R.ssa.educationAge}, or past class 10`, `Up to ${R.ssa.educationPct}% for education; closure for her marriage`],
        ['NSC', 'At maturity', 'Earlier only on death, a court order or forfeiture of a pledge']] } },
      `PPF counts its years from the end of the financial year in which you open the account. An account opened in June 2026 therefore allows the first withdrawal from April 2032. In the scheme’s words:`,
      { quote: { ...R.ppf, where: 'paragraph 10(1)' } },
      `Before that, you can borrow up to ${R.ppf.loanPct}% of an earlier PPF balance.`,
    ] },
    { id: 'tax', jump: 'Tax', h2: 'Tax on deposits and interest', blocks: [
      { table: { caption: 'Tax treatment, FY 2026-27', head: ['Scheme', 'Deposit deductible, old regime', 'Interest'], rows: [
        ['PPF', 'Yes', 'Exempt'], ['Sukanya Samriddhi', 'Yes', 'Exempt'], ['NSC', 'Yes', 'Taxable, no TDS'], ['SCSS', 'Yes', 'Taxable, TDS above the limit'], ['5-year time deposit', 'Yes', 'Taxable'], ['KVP', 'No', 'Taxable, no TDS'], ['POMIS', 'No', 'Taxable']],
        note: `The deduction is up to ${CAP} per year for all eligible investments together, under section 123 of the Income-tax Act, 2025, earlier section 80C.` } },
      `The new regime gives no deduction for any of these deposits, but PPF and Sukanya interest remains exempt in it. For someone taxed at 30%, NSC’s ${pct(NSC.ratePct)} is worth about ${pct(NSC.ratePct * (1 - 0.3 * 1.04), 1)} after tax and cess, below PPF’s ${pct(PPF.ratePct)}.`,
      `NSC interest is taxed each year as it builds up. In the old regime, the interest of the first ${TAX.nscInterest.creditedYears} years is treated as reinvested and also qualifies for the deduction. TDS is deducted from SCSS interest above ${rs(TAX.tds.aboveSenior)} per year for a senior citizen and ${rs(TAX.tds.above)} for others. No TDS does not mean no tax: report the interest in your return.`,
    ] },
    { id: 'choosing', jump: 'Choosing', h2: 'Which scheme suits which need', blocks: [
      { list: [
        `<b>Regular income after 60:</b> ${to('scss-calculator', 'SCSS')} first. The full ${short(SCSS.max)} pays ${rs(couple.eachPayout)} per quarter. A retired person of 55 to 60 can also join within one month of receiving retirement benefits.`,
        `<b>Monthly income at any age:</b> ${open('post-office-monthly-income-scheme-calculator', { amount: MIS.maxJoint, joint: 1 }, 'POMIS')}. A joint account at the ${short(MIS.maxJoint)} limit pays ${rs(joint.eachPayout)} per month.`,
        `<b>A sum needed in five years:</b> ${to('nsc-calculator', 'NSC')} if it can stay locked, or a ${to('post-office-fd-calculator', 'post office time deposit')} if you may need it earlier.`,
        `<b>A daughter below ${SSA.maxAgeAtOpening}:</b> Sukanya Samriddhi pays more than PPF, but the money is hers and is tied to her education and marriage.`,
        `<b>Long-term savings free of tax:</b> PPF. It can be extended in blocks of ${PPF.extendBlockYears} years.`,
        `<b>No deposit limit and no need of a deduction:</b> ${to('kisan-vikas-patra-calculator', 'KVP')}, which doubles in ${span(KVP.termMonths)}.`,
      ] },
    ] },
  ],
  faqs: [
    { q: `Which post office scheme gives the highest interest for ${QUARTER}?`, a: `SCSS and Sukanya Samriddhi, both at ${pct(SCSS.ratePct)}, unchanged from ${BEFORE}. SCSS is for people aged 60 or above, with some retired people admitted earlier. Sukanya is for a girl below ${SSA.maxAgeAtOpening} when the account is opened. Among schemes open to every adult, NSC pays the most, ${pct(NSC.ratePct)}.` },
    { q: 'Did post office interest rates change in January 2027?', a: `No. The Finance Ministry’s memorandum of 31 December 2026 keeps every rate for ${QUARTER} the same as for ${BEFORE}. The next review is for the quarter starting 1 April 2027. If a rate changes then, it applies to new certificates and deposits. In PPF and Sukanya Samriddhi, it applies to your existing balance too.` },
    { q: 'Are post office schemes safer than bank deposits?', a: 'These schemes are run by the Government of India, so repayment does not depend on a bank. Bank deposits are insured by DICGC only up to a limit for each depositor in each bank. The post office is stronger on safety, while a bank deposit is usually easier to close early.' },
    { q: 'Can I hold PPF, NSC and SCSS together?', a: `Yes. Each scheme has its own limit, so you can invest up to ${short(PPF.maxYear)} per year in PPF, up to ${short(SCSS.max)} in SCSS if you meet its age rule, and any amount in NSC. The tax deduction is shared: ${CAP} per year across all of them, in the old regime.` },
    { q: 'Which post office schemes have tax-free interest?', a: `Only PPF and Sukanya Samriddhi, among the schemes on this page. Their interest is exempt in both tax regimes. Interest from NSC, KVP, SCSS, POMIS and time deposits is added to your income and taxed at your slab rate, even when no TDS is deducted.` },
  ],
  related: ['nsc-calculator', 'kisan-vikas-patra-calculator', 'post-office-monthly-income-scheme-calculator', 'ppf-calculator', 'scss-calculator', 'sukanya-samriddhi-calculator', 'post-office-fd-calculator'],
  sources: [source('memo'), source('rates'), source('order'), rulesDoc('Public Provident Fund Scheme, 2019', PPF.rulesUrl), rulesDoc('National Savings Certificates (VIII Issue) Scheme, 2019', NSC.rulesUrl), rulesDoc('Kisan Vikas Patra Scheme, 2019', KVP.rulesUrl),
    rulesDoc('National Savings (Monthly Income Account) Scheme, 2019', MIS.rulesUrl), rulesDoc('Senior Citizens’ Savings Scheme, 2019', SCSS.rulesUrl), rulesDoc('Sukanya Samriddhi Account Scheme, 2019', SSA.rulesUrl), rulesDoc('National Savings Time Deposit Scheme, 2019', TD.rulesUrl),
    source('act'), { label: 'Income Tax Department: interest on which no TDS is deducted', href: TAX.noTds.url, date: TAX.read }],
  also: ['small savings interest rate', 'post office interest rate', 'post office schemes', 'nsc ppf scss comparison', 'small savings schemes january 2027', 'post office interest rate january 2027', 'ssy interest rate', 'ppf withdrawal rules'],
  published: '2026-12-28', checked: SAVINGS.readOn,
};
