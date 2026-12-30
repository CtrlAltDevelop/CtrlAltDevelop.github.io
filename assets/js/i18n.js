/* Every word a newer script shows goes through t(). The site is in English, so t() gives back what it gets; the paths for another
   <html lang> are not used now. */
const root = document.documentElement;
export const lang = ['fa', 'de'].includes(root.lang) ? root.lang : 'en', rtl = root.dir === 'rtl';
let words = {};
if (lang !== 'en') try { const r = await fetch(`/assets/i18n/${lang}.json?v=1`); if (!r.ok) throw new Error(r.status); words = await r.json(); } catch (e) { console.warn('No words for', lang, e); }
/* t('{n} floors', { n: 3 }) */
export const t = (text, vars) => { const s = words[text] || text; return vars ? s.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? vars[k] : all)) : s; };
export const num = (n, more) => new Intl.NumberFormat(lang === 'en' ? 'en-US' : lang, more).format(n);
/* the family for words painted on a canvas: the site's own fonts have no Persian letters */
export const paintFont = (family = '"JetBrains Mono"') => (lang === 'fa' ? 'Vazirmatn, ' + family : family);
window.t = t;      // for the scripts that are not modules
