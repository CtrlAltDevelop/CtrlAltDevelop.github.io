/* Before the market is open: a card that says what runs here and how much it loads, the loading, and what to do when it fails. */
import { t, num } from '../i18n.js?v=1';
import { el, key } from './ui-kit.js?v=1';

export function createGate({ open, fresh }) {
  const box = el('section', 'ex-gate'), card = el('div', 'ex-card'), h = el('h2'), text = el('p', 'ex-lead'), more = el('p', 'ex-fine'), bar = el('div', 'ex-bar'), fill = el('i'), keys = el('div', 'actions'); h.tabIndex = -1; h.id = 'ex-gate-h'; box.setAttribute('aria-labelledby', h.id);
  bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-label', t('Loading')); bar.append(fill); card.append(h, text, bar, more, keys); box.append(card);
  const say = (title, words, small, ...k) => { box.hidden = false; h.textContent = title; text.textContent = words; more.textContent = small; keys.replaceChildren(...k); keys.hidden = !k.length; bar.hidden = true; };
  return {
    box,
    ask(known) {
      say(t('A small exchange, open to everyone'), t('My real matching engine runs here, inside your browser. You trade play money with four bots. And there is a red button that breaks it.'), (known ? t('You were here before: your account is still on this device.') + ' ' : '') + t('Loads about 10 MB. There is no server, so your orders stay on this device.'), key(t('Open the market'), open, 'key--go'));
    },
    loading() { say(t('Opening the market'), t('Python, the engine and the chart are on their way.'), ''); bar.hidden = false; this.progress(0); if (box.contains(document.activeElement) || document.activeElement === document.body) h.focus({ preventScroll: true }); },
    progress(k) { const p = Math.round(k * 100); fill.style.inlineSize = p + '%'; bar.setAttribute('aria-valuenow', String(p)); more.textContent = k < 1 ? t('Loaded {n}%', { n: num(p) }) : t('Everything is here. Python starts and reads the log.'); },
    failed(error, net) {
      say(t('The market did not open'), net ? t('A part of it did not load. Check your connection and try again.') : t('It could not start here.'), t('This is the reason: {error}', { error }), key(t('Try again'), open, 'key--go'), ...(net ? [] : [key(t('Delete it and start a new market'), fresh)])); h.focus({ preventScroll: true });
    },
    hide() { box.hidden = true; }
  };
}
