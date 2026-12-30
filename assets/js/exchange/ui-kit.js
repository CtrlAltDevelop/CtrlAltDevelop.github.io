/* What every panel of the exchange uses: elements, keys, switches, and numbers as this language writes them. */
import { t, num, lang } from '../i18n.js?v=1';
export const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
export const put = (n, text) => { if (n.textContent !== text) n.textContent = text; };      // the same words again would only cost work
export const key = (text, press, cls = '') => { const b = el('button', ('key ' + cls).trim(), text); b.type = 'button'; b.addEventListener('click', press); return b; };
export const money = (s) => num(+s, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const units = (n) => (+n === 1 ? t('1 unit') : t('{n} units', { n: num(+n) }));
export const orders = (n) => (n === 1 ? t('1 order') : t('{n} orders', { n: num(n) }));
export const GROUP = new Intl.NumberFormat(lang).formatToParts(123456).find((p) => p.type === 'group')?.value || ',';

/* a few choices side by side, one of them on. options: [[id, text]] */
export function seg(label, options, pick, cls = '') {
  const box = el('div', ('seg ' + cls).trim()), keys = new Map(); box.setAttribute('role', 'group'); box.setAttribute('aria-label', label);
  const set = (id) => { keys.forEach((b, k) => b.setAttribute('aria-pressed', String(k === id))); box.dataset.on = id; pick(id); };
  for (const [id, text] of options) { const b = el('button', 'seg__b', text); b.type = 'button'; b.dataset.id = id; b.addEventListener('click', () => set(id)); keys.set(id, b); box.append(b); }
  return { box, set, keys };
}
/* a panel with its heading */
export function panel(cls, title, tab) {
  const box = el('section', 'ex-box ' + cls), h = el('h3', 'ex-h', title); box.dataset.tab = tab; h.id = 'ex-' + cls; h.tabIndex = -1; box.setAttribute('aria-labelledby', h.id); box.append(h);
  return { box, h };
}
