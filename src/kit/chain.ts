/** A link that opens another calculator on the reader's figures, kept in two parts: `href` is that page's clean address, and the figures wait beside it
 * in `data-chain-params`. A crawler that reads the page, or runs its script, meets one address for each calculator and never one for each case; it once
 * met hundreds, and Google listed some (Search Console, 31-12-2026). A reader loses nothing: the figures are put on the address at the first touch of the
 * link (`CHAIN_BOOT`), so a click, a new tab, a copied link address and the Enter key all carry them. */
export type Lead = readonly [to: string, figures: string];

/** "/emi-calculator/?amount=6000000" in its two parts. */
export const lead = (address: string): Lead => { const [to, figures = ''] = address.split('?'); return [to!, figures]; };
/** The link's attributes, for a page's HTML. */
export const chained = ([to, figures]: Lead) => ({ href: to, 'data-chain-params': figures || undefined });
/** The same, on a link already on the page. */
export function aim(a: HTMLAnchorElement, [to, figures]: Lead) {
  a.setAttribute('href', to);
  if (figures) a.dataset.chainParams = figures; else delete a.dataset.chainParams;
}
/** In the head of every page, so a link carries its figures before the page's own script is in. It acts only on what a reader does: a press (any button of a
 * mouse, a finger), a link reached by the Tab key, a menu asked for, a click made by a screen reader. */
export const CHAIN_BOOT = `(function(d){function f(e){var t=e.target,a=t.closest&&t.closest('a[data-chain-params]');if(a)a.href=a.pathname+'?'+a.dataset.chainParams}['pointerdown','focusin','contextmenu','click'].forEach(function(n){d.addEventListener(n,f,true)})})(document)`;
