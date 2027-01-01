/** Flat and reducing rates, and the APR in RBI's Key Facts Statement. Every figure is asked of engine/apr.ts and engine/loan-cases.ts. */
import GST from '../../engine/data/gst.json';
import { aprOf } from '../../engine/apr';
import { flatLoan } from '../../engine/loan-cases';
import { emiLoan } from '../../engine/loans';
import { pct, rs, short } from '../kit/format';
import { showDate } from '../kit/site';
import { RULES, open, source, to } from './kit';
import type { Guide } from './types';

const K = RULES.kfs, LOAN = 500000, FLAT = 10, FEE = 2, GST_PCT = GST.rates.find((r) => r.name === 'standard rate')!.pct, REDUCING = 10.5, TERMS = [12, 24, 36, 60];
const two = (n: number) => `${n.toFixed(2)}%`, y = (m: number) => `${m / 12} year${m > 12 ? 's' : ''}`, plain = (n: number) => rs(n).slice(1);
const flat = (months: number) => flatLoan({ amount: LOAN, flatPct: FLAT, months })!;
const same = (months: number, ratePct = FLAT) => emiLoan({ amount: LOAN, ratePct, months })!;
const apr = (months: number, isFlat: boolean, feePct = FEE) => aprOf({ amount: LOAN, ratePct: isFlat ? FLAT : REDUCING, months, flat: isFlat, feePct, gstPct: GST_PCT, other: 0 })!;
const M = 36, f = flat(M), r = same(M), charges = apr(12, false).charges, short1 = apr(12, false), long5 = apr(60, false);
const I = K.illustration, ours = aprOf({ amount: I.amount, ratePct: I.ratePct, months: I.months, feePct: 0, fee: I.charges, gstPct: 0, other: 0 })!;
if (Math.abs(ours.aprPct - I.aprPct) > 0.01) throw new Error("RBI's own illustration no longer comes out of engine/apr.ts");
/** Two offers: the lower rate with the higher fee costs more over a year, and less over five. */
const A = { rate: 10.5, fee: 3 }, B = { rate: 12, fee: 1 };
const offer = (o: typeof A, months: number) => aprOf({ amount: LOAN, ratePct: o.rate, months, feePct: o.fee, gstPct: GST_PCT, other: 0 })!.aprPct;
if (!(offer(A, 12) > offer(B, 12) && offer(A, 60) < offer(B, 60))) throw new Error('The two offers no longer change places');

export const FLAT_REDUCING: Guide = {
  slug: 'flat-rate-vs-reducing-balance-apr',
  name: 'Flat vs reducing rate and APR',
  h1: 'Flat rate vs reducing balance, and the APR',
  title: 'Flat Rate vs Reducing Balance Loans: KFS and APR Explained',
  description: `A ${FLAT}% flat rate is about ${two(f.truePct)} on a reducing balance over ${M / 12} years. Conversion table, APR with fees and GST, and RBI’s Key Facts Statement rules.`,
  lede: 'Flat and reducing balance rates compared, with the APR after fees and GST.',
  summary: `A flat rate and a reducing rate cannot be compared directly, because each charges interest on a different amount.

- Flat rate: Interest is charged on the full loan until the last EMI, even though you have already repaid a part.
- Reducing rate: Interest is charged only on what you still owe, so it falls as you repay.

That is why the same EMI shows a much lower rate when it is quoted flat. To compare loans fairly, use the annual percentage rate (APR). It puts the interest, the fees and the GST on them into one yearly rate, and lenders must show it in the Key Facts Statement.`,
  sections: [
    { id: 'difference', jump: 'The difference', h2: 'Interest at the same rate, flat and reducing', blocks: [
      `Every EMI repays part of the loan, so you owe less each month. A reducing rate charges interest on that smaller balance. A flat rate ignores your repayments and charges interest on the original amount throughout.`,
      { table: { caption: `${short(LOAN)} for ${M / 12} years, both quoted at ${FLAT}%`, head: ['Item', 'Flat rate (₹)', 'Reducing rate (₹)'], rows: [['EMI', plain(f.instalment), plain(r.first)], ['Total interest', plain(f.interest), plain(r.interest)], ['Total repaid', plain(LOAN + f.interest), plain(LOAN + r.interest)]] } },
      { list: [`<b>Flat interest</b> = loan × rate × years`, `${rs(LOAN)} × ${FLAT}% × ${M / 12} = ${rs(f.interest)}`, `<b>EMI</b> = (${rs(LOAN)} + ${rs(f.interest)}) ÷ ${M} = ${rs(f.instalment)}`] },
      `The flat loan costs ${rs(f.interest - r.interest)} more, although both offers say ${FLAT}%. Flat rates are still quoted for some two-wheeler, consumer durable and personal loans, because the figure looks small.`,
    ] },
    { id: 'conversion', jump: 'Conversion', h2: 'Converting a flat rate to a reducing rate', blocks: [
      { table: { caption: `What ${FLAT}% flat equals on a reducing balance`, head: ['Loan term', 'Reducing rate', 'Extra interest over a 10% reducing loan (₹)'].map((h) => h.replace('10%', `${FLAT}%`)), rows: TERMS.map((m) => [y(m), two(flat(m).truePct), plain(flat(m).interest - same(m).interest)]), note: `On a loan of ${short(LOAN)}, before any fee.` } },
      `As a quick check, multiply a flat rate by about 1.8 for terms of one to three years. The exact multiple depends on the rate and the term, so use the ${open('flat-vs-reducing-rate-calculator', { amount: LOAN, flat: FLAT, years: M / 12 }, 'flat vs reducing rate calculator')} before you sign.`,
      `Early repayment also works differently. On a reducing loan, a part payment lowers all later interest. On a flat loan, the interest was fixed at the start, so ask how much of it the lender will waive if you close early.`,
    ] },
    { id: 'fees', jump: 'Fees and APR', h2: 'Effect of fees and GST on the APR', blocks: [
      `A processing fee is usually taken from the loan before you receive it, but you pay EMIs on the full amount. On ${short(LOAN)}, a ${FEE}% fee is ${rs(short1.fee)} and ${GST_PCT}% GST on it is ${rs(short1.gst)}. You receive ${rs(short1.net)} and repay ${short(LOAN)} with interest.`,
      `The annual percentage rate (APR) is the yearly rate at which your EMIs repay the money you actually received.`,
      { table: { caption: `APR with a ${FEE}% fee and ${GST_PCT}% GST`, head: ['Loan term', `${pct(REDUCING)} reducing`, `${FLAT}% flat`], rows: TERMS.map((m) => [y(m), two(apr(m, false).aprPct), two(apr(m, true).aprPct)]), note: `On ${short(LOAN)}, with charges of ${rs(charges)}.` } },
      `The same ${rs(charges)} adds ${(short1.aprPct - REDUCING).toFixed(2)} percentage points to a one-year loan but only ${(long5.aprPct - REDUCING).toFixed(2)} to a five-year loan, because a longer loan spreads the fee over more months. This does not make the longer loan cheaper. Its interest is ${rs(long5.interest)} against ${rs(short1.interest)}.`,
      `So the better offer can depend on the term:`,
      { table: { caption: 'Two offers, compared by APR', head: ['Loan term', `${pct(A.rate)} with a ${A.fee}% fee`, `${pct(B.rate)} with a ${B.fee}% fee`], rows: [12, 36, 60].map((m) => [y(m), two(offer(A, m)), two(offer(B, m))]) } },
      `On a short loan, a low fee matters more than a low rate. Test your offers in the ${open('apr-calculator', { amount: LOAN, rate: REDUCING, years: 1, fee: FEE }, 'APR calculator')}.`,
    ] },
    { id: 'kfs', jump: 'Key Facts Statement', h2: 'What RBI’s Key Facts Statement must show', blocks: [
      `Since ${showDate(K.from.value)}, banks, NBFCs and housing finance companies must give a Key Facts Statement (KFS) before you sign a new retail or MSME term loan. RBI defines the APR in it as:`,
      { quote: K.apr },
      { list: [
        '<b>APR and its calculation</b>, with the lender’s own charges and those it collects for others, such as insurance and legal fees.',
        '<b>The repayment schedule</b>, showing the principal and interest in each EMI.',
        `<b>Time to decide:</b> the offer must stay open for at least ${K.validWorkingDays.value} working days on a loan of seven days or longer.`,
        '<b>Every fee.</b> A charge missing from the KFS cannot be added later without your explicit consent.',
      ] },
      `RBI’s own example is a loan of ${rs(I.amount)} at ${I.ratePct}% for ${I.months} months, with ${rs(I.charges)} of charges. The EMI is ${rs(I.emi)} and the APR ${I.aprPct}%. Our calculator gives the same result.`,
      `RBI withdrew the 2024 circular on 28 November 2025, when it moved its rules into separate Directions for each type of lender. The Key Facts Statement is still required, because the same rules continue in the Directions for banks and for NBFCs.`,
      `A lender that quotes a flat rate must still give you the APR, so ask for the KFS and use that figure.`,
    ] },
    { id: 'checklist', jump: 'Before you sign', h2: 'Four checks before you sign', blocks: [
      { list: [
        'Ask whether the quoted rate is flat or reducing, and get the answer in writing.',
        'Compare the APRs of offers with the same amount and the same term.',
        'Check the insurance. The lender cannot insist on a policy from the insurer it works with, and a premium it collects raises the APR.',
        'Read the charges for early closure and late payment. They are not part of the APR, because they apply only in some cases.',
      ] },
      `Then check that the EMI fits your income. The ${to('personal-loan-eligibility-calculator', 'personal loan eligibility calculator')} shows the loan your pay supports, and the ${to('emi-calculator', 'EMI calculator')} shows how a different term changes the interest.`,
    ] },
  ],
  faqs: [
    { q: `Is a ${FLAT}% flat rate better than a ${15}% reducing rate?`, a: `No. Over ${M / 12} years, ${FLAT}% flat equals about ${two(f.truePct)} reducing. On ${short(LOAN)}, the flat loan charges ${rs(f.interest)} of interest, against ${rs(same(M, 15).interest)} at 15% reducing. The higher quoted rate is the cheaper loan.` },
    { q: 'Is GST charged on loan EMIs?', a: `No, there is no GST on the interest or the principal in your EMI. GST at ${GST_PCT}% applies to the lender’s fees, such as the processing fee. A ${FEE}% fee on ${short(LOAN)} therefore costs ${rs(charges)}, not ${rs(short1.fee)}.` },
    { q: 'Why is the APR higher than the interest rate?', a: `The APR counts fees as well as interest. The fee reduces the money you receive, while your EMI stays the same. At ${pct(REDUCING)} with a ${FEE}% fee and GST, a one-year loan has an APR of ${two(short1.aprPct)}. With no fees, the APR equals the reducing rate.` },
    { q: 'Can a lender add a charge that is not in the KFS?', a: 'Not without your explicit consent. RBI says fees and charges left out of the Key Facts Statement cannot be collected at any stage of the loan unless you agree. If one appears, ask the lender for the KFS entry, then complain to its grievance officer.' },
    { q: 'Does a longer loan term reduce the APR?', a: `Usually, when there is a fee, because the fee is spread over more months. With ${rs(charges)} of charges, the APR falls from ${two(short1.aprPct)} over one year to ${two(long5.aprPct)} over five. The total interest still rises, from ${rs(short1.interest)} to ${rs(long5.interest)}.` },
  ],
  related: ['apr-calculator', 'flat-vs-reducing-rate-calculator', 'personal-loan-eligibility-calculator', 'emi-calculator'],
  sources: [source('conduct'), source('nbfc'), source('kfs'), source('selling'), source('sellingNbfc'), { label: GST.sources[0]!.label, href: GST.sources[0]!.url, date: GST.read }],
  also: ['kfs', 'key fact statement', 'key facts statement', 'flat interest rate', 'effective interest rate loan', 'processing fee gst', 'convert flat rate to reducing'],
  published: '2026-12-28', checked: '2026-12-28', modified: '2027-01-01',
};
