/* The candles: my ohlcv_chart package, a Flutter app in a frame (/exchange-chart/, source in tools/exchange-chart/). It only draws;
   this file sends it the candles, the open orders and the colours of the page. */
import { t } from '../i18n.js?v=1';
import { el, panel } from './ui-kit.js?v=1';
const KEPT = 400;

export function createChart() {
  const { box } = panel('chart', t('Price'), 'market'), room = el('div', 'ex-chart'), note = el('p', 'ex-chart__note'), probe = el('i'), pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.hidden = true; box.append(room, el('p', 'ex-fine', t('One candle is 5 seconds. Before you came the bots traded alone: that history is simulated.')), probe);
  let frame = null, ready = false, candles = [], seconds = 5, orders = [];
  const send = (m) => { if (ready) frame.contentWindow.postMessage(m, location.origin); };
  /* the chart wants #RRGGBB, whatever the stylesheet says */
  const hex = (name) => { probe.style.color = `var(${name})`; pen.fillStyle = getComputedStyle(probe).color; pen.fillRect(0, 0, 1, 1); return '#' + [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join(''); };
  const theme = () => { if (ready) send({ type: 'theme', dark: document.documentElement.dataset.theme !== 'light', up: hex('--ex-up'), down: hex('--ex-down'), bg: hex('--panel'), ink: hex('--ink'), line: hex('--line') }); };
  const mine = () => send({ type: 'orders', list: orders });
  const say = (text) => { note.textContent = text; note.hidden = !text; };
  function hear(e) {
    if (!frame || e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.type === 'failed') { frame.classList.remove('is-ready'); say(t('The chart cannot start in this browser. Everything else works.')); return; }
    if (e.data?.type !== 'ready') return;
    ready = true; frame.classList.add('is-ready'); say(''); theme(); send({ type: 'lang', code: document.documentElement.lang }); if (candles.length) send({ type: 'candles', seconds, list: candles, reset: true }); mine();
  }
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-season'] });
  return {
    box,
    start() {
      if (frame) return; frame = el('iframe'); frame.title = t('Candle chart'); say(t('The chart is loading...')); addEventListener('message', hear);      // first the ear, then the address
      frame.addEventListener('load', async () => { try { if (!(await fetch(frame.src, { method: 'HEAD' })).ok) throw 0; } catch (e) { if (!ready) say(t('The chart did not load. Everything else works.')); } });
      frame.src = '/exchange-chart/'; room.replaceChildren(frame, note);
    },
    stop() { removeEventListener('message', hear); if (frame) frame.remove(); frame = null; ready = false; },
    candles({ seconds: s, list, reset }) { seconds = s; candles = (reset ? list : [...candles.filter((c) => c.t < list[0].t), ...list]).slice(-KEPT); send({ type: 'candles', seconds, list, reset }); },
    orders(list) { const next = list.map(({ price, side }) => ({ price, side })); if (JSON.stringify(next) === JSON.stringify(orders)) return; orders = next; mine(); }
  };
}
