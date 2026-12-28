/** Light unless the reader chose dark on an earlier visit: a first visit is never dark. The boot line runs in <head> before
 * first paint; it also marks the page as having script (`js`), which the long tables use to open short. */
const KEY = 'am-theme';
/** The browser's own bar takes the colour of the page's header in each theme. */
export const THEME_COLOR = { light: '#f5f5f7', dark: '#08090b' };
const paint = `var m=document.querySelector('meta[name=theme-color]');if(m)m.content=d?'${THEME_COLOR.dark}':'${THEME_COLOR.light}'`;
/** The height of the window, known once, before the first paint, and never followed: `--wh`, and `data-short` on a laptop that leaves a page 700 px
 * or less. A browser's own bars coming and going would otherwise redraw a page under its reader (that was the calculator that "enlarged"). */
export const WINDOW_BOOT = `(function(e){e.style.setProperty('--wh',innerHeight+'px');if(innerWidth>=900&&innerHeight<=700)e.dataset.short=''})(document.documentElement)`;
export const THEME_BOOT = `(function(){var p,e=document.documentElement;try{p=localStorage.getItem('${KEY}')}catch(x){}var d=p==='dark';e.classList.add('js');e.classList.toggle('dark',d);${paint}})()`;
export const THEME_TOGGLE = `(function(){var b=document.querySelector('[data-theme]');if(b)b.setAttribute('aria-pressed',String(document.documentElement.classList.contains('dark')))})();document.addEventListener('click',function(e){var b=e.target.closest('[data-theme]');if(!b)return;var d=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',d);b.setAttribute('aria-pressed',String(d));${paint};try{localStorage.setItem('${KEY}',d?'dark':'light')}catch(x){}})`;
