/** Light or dark, following the device unless the reader chose. The boot line runs in <head> before first paint. */
const KEY = 'pf-theme';
export const THEME_BOOT = `(function(){var p;try{p=localStorage.getItem('${KEY}')}catch(e){}var d=p==='dark'||(p!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)})()`;
export const THEME_TOGGLE = `document.addEventListener('click',function(e){var b=e.target.closest('[data-theme]');if(!b)return;var d=!document.documentElement.classList.contains('dark');document.documentElement.classList.toggle('dark',d);try{localStorage.setItem('${KEY}',d?'dark':'light')}catch(x){}})`;
