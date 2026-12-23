/** Light unless the reader chose dark on an earlier visit: a first visit is never dark. The boot line runs in <head> before
 * first paint; it also marks the page as having script (`js`), which the long tables use to open short. */
const KEY = 'pf-theme';
/** The browser's own bar takes the colour of the page's header in each theme. */
export const THEME_COLOR = { light: '#ffffff', dark: '#131b2e' };
const paint = `var m=document.querySelector('meta[name=theme-color]');if(m)m.content=d?'${THEME_COLOR.dark}':'${THEME_COLOR.light}'`;
export const THEME_BOOT = `(function(){var p,e=document.documentElement;try{p=localStorage.getItem('${KEY}')}catch(x){}var d=p==='dark';e.classList.add('js');e.classList.toggle('dark',d);${paint}})()`;
export const THEME_TOGGLE = `(function(){var b=document.querySelector('[data-theme]');if(b)b.setAttribute('aria-pressed',String(document.documentElement.classList.contains('dark')))})();document.addEventListener('click',function(e){var b=e.target.closest('[data-theme]');if(!b)return;var d=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',d);b.setAttribute('aria-pressed',String(d));${paint};try{localStorage.setItem('${KEY}',d?'dark':'light')}catch(x){}})`;
