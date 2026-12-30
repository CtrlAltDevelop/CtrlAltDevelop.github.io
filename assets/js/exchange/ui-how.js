/* "How this works", closed until it is opened: which parts are my published packages, which are small stand-ins, and where everything is kept. */
import { t, num } from '../i18n.js?v=1';
import { el, put, key } from './ui-kit.js?v=1';

export function createHow({ measure, reset }) {
  const box = el('details', 'ex-how ex-box'), cols = el('div', 'ex-how__cols'), disk = el('p'), size = el('p', 'ex-fine'), speed = el('p', 'ex-fine'); box.dataset.tab = 'break'; box.append(el('summary', '', t('How this works')), cols); speed.setAttribute('role', 'status');
  const part = (title, ...more) => { const n = el('section'); n.append(el('h3', 'ex-h', title), ...more); cols.append(n); return n; };
  const item = (name, slug, text) => { const p = el('p'); if (slug) { const a = el('a', '', name); a.href = '#city/' + slug; p.append(a); } else p.append(el('b', '', name)); p.append(' ', text); return p; };
  part(t('My real packages'), item('matching-engine', 'matching-engine', t('is the published package, unchanged. It matches the orders, writes the log and the snapshots, and recovers from them.')), item('ohlcv_chart', 'ohlcv_chart', t('draws the candles. It is a small Flutter app in a frame.')));
  part(t('Small stand-ins, written for this page'), item(t('The candles'), '', t('are made from the trades by a few lines of code here.')), item('mdp-outbox', 'mdp-outbox', t('is my package for that, on Redis Streams.')), item(t('The ledger'), '', t('is a small double-entry book.')), item('ledger-service', 'ledger-service', t('is my service for that, over HTTP.')), item(t('The bots'), '', t('invent their prices. Nothing here follows a real market.')));
  const test = key(t('How fast is it here?'), async () => { test.disabled = true; speed.textContent = t('Measuring...'); try { const m = await measure(); speed.textContent = m ? t('{n} commands in {ms} ms: {k} a second in your browser, written to a log in memory.', { n: num(m.commands), ms: num(Math.round(m.ms)), k: num(m.perSecond) }) : t('The desk is not open.'); } finally { test.disabled = false; if (document.activeElement === document.body) test.focus({ preventScroll: true }); } }, 'ex-small');
  let sure = 0; const again = key(t('Start over'), () => { if (sure) { clearTimeout(sure); sure = 0; put(again, t('Start over')); reset(); return; } put(again, t('Delete my account here?')); sure = setTimeout(() => { sure = 0; put(again, t('Start over')); }, 4000); }, 'ex-small'), row = el('div', 'actions'); row.append(test, again);
  part(t('Where it runs'), el('p', '', t('All of it is in this browser: Python in WebAssembly, in a worker of its own. An order is confirmed only when its record is written and flushed. The crash is real too: the worker is killed.')), disk, size, row, speed);
  const WHY = { 'other-tab': t('The exchange is open in another tab. This tab has a market of its own, and it ends with the tab.'), file: t('The log is a real file in the storage of this browser. Close the tab and come back: your orders are still here.'), page: t('This browser gives the page no files here, so the log lives only as long as this tab.') }; let kept = '';
  return {
    box,
    disk(where, why) { if (why !== 'kept') kept = where === 'file' ? 'file' : why === 'other-tab' ? why : 'page'; put(disk, WHY[kept] || WHY.page); return kept; },
    stats(s) { put(size, t('{n} commands so far, {k} KB of log and snapshots.', { n: num(s.commands), k: num(Math.round(s.stored / 1024)) })); }
  };
}
