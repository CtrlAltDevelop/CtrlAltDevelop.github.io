/* The lists under the chart: the visitor's open orders, the last trades, and the last postings of the ledger. */
import { t, num, lang } from '../i18n.js?v=1';
import { el, put, panel, seg, key, money, units } from './ui-kit.js?v=1';
const TRADES = 40, clock = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const when = (ts) => clock.format(new Date(ts));

export function createLists({ cancel }) {
  const { box, h } = panel('lists', t('Orders, trades and ledger'), 'trade'), room = el('div', 'ex-lists__room'), mine = el('div', 'ex-part'), trades = el('ol', 'ex-part ex-trades'), book = el('div', 'ex-part'); h.className = 'sr-only'; room.tabIndex = 0; room.setAttribute('role', 'region');
  const parts = { trades, mine, book }, tabs = seg(t('What to show'), [['trades', t('Trades')], ['mine', t('Orders')], ['book', t('Ledger')]], (id) => { for (const k in parts) parts[k].hidden = k !== id; room.scrollTop = 0; room.setAttribute('aria-label', tabs ? tabs.keys.get(id).textContent : ''); });
  room.append(trades, mine, book); box.append(tabs.box, room);

  /* ---------- open orders: a row stays the same element while its order is open, so that its key keeps the focus ---------- */
  const none = el('p', 'ex-fine', t('No open orders. One with a price waits here until someone takes it.')), list = el('ul', 'ex-orders'), sorry = el('p', 'ex-said is-bad'), rows = new Map(); sorry.setAttribute('role', 'status'); mine.append(none, list, sorry);
  function orders(open) {
    const now = new Set(open.map((o) => o.orderId)); let lost = false;
    for (const [id, r] of rows) if (!now.has(id)) { lost ||= r.n.contains(document.activeElement); r.n.remove(); rows.delete(id); }
    for (const o of open) {
      let r = rows.get(o.orderId);
      if (!r) {
        const n = el('li'), text = el('span'), b = key(t('Cancel'), async () => { if (b.ariaBusy) return; b.ariaBusy = 'true'; sorry.textContent = ''; const done = await cancel(o.orderId); b.ariaBusy = null; if (!done.ok) sorry.textContent = t(done.reason); }, 'ex-small'); n.dataset.side = o.side; b.setAttribute('aria-label', o.side === 'buy' ? t('Cancel: buy at {price}', { price: money(o.price) }) : t('Cancel: sell at {price}', { price: money(o.price) }));
        n.append(text, b); r = { n, text }; rows.set(o.orderId, r); list.append(n);
      }
      put(r.text, o.side === 'buy' ? t('Buy {units} at {price}', { units: units(o.qty), price: money(o.price) }) : t('Sell {units} at {price}', { units: units(o.qty), price: money(o.price) }));
    }
    none.hidden = open.length > 0; put(tabs.keys.get('mine'), open.length ? t('Orders ({n})', { n: num(open.length) }) : t('Orders')); if (lost) h.focus({ preventScroll: true });
  }

  /* ---------- the ledger ---------- */
  const NAMES = { you: t('You'), market: t('The market'), house: t('The house') }, WHAT = { cash: t('cash'), units: t('units') }, sum = el('p', 'ex-sum'), pages = el('ol', 'ex-entries'); book.append(sum, pages); let newest = null;
  const signed = (l) => (l.asset === 'cash' ? num(+l.amount, { minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: 'always' }) : num(+l.amount, { signDisplay: 'always' }));
  function entry(e) {
    const n = el('li'), head = el('p', 'ex-entry'), lines = el('ul'), vars = e.kind === 'trade' && { units: units(e.qty), price: money(e.price) };
    head.append(el('b', '', !vars ? t('Your opening balance, a gift') : e.side === 'buy' ? t('Bought {units} at {price}', vars) : t('Sold {units} at {price}', vars)), el('time', '', e.ts ? when(e.ts) : ''));
    const order = (l) => (l.asset === 'units') * 2 + (l.book !== 'you'); for (const l of [...e.lines].sort((a, b) => order(a) - order(b))) { const q = el('li'); q.append(el('span', '', NAMES[l.book]), el('b', '', signed(l)), el('span', '', WHAT[l.asset])); lines.append(q); } n.append(head, lines); return n;
  }

  return {
    box, open: (id) => tabs.set(id),
    trades(got) { trades.prepend(...got.slice(-TRADES).reverse().map((d) => { const n = el('li'); n.dataset.side = d.side; n.classList.toggle('is-mine', !!d.mine); n.append(el('b', '', money(d.price)), el('span', '', units(d.qty)), el('em', '', d.mine ? (d.mine === 'buy' ? t('you bought') : t('you sold')) : ''), el('time', '', when(d.ts))); return n; })); while (trades.children.length > TRADES) trades.lastChild.remove(); },
    clear() { trades.replaceChildren(); newest = null; },
    account(a) {
      orders(a.orders); sum.classList.toggle('is-bad', !a.balanced); put(sum, a.balanced ? t('Every entry sums to zero, and so does the whole ledger.') : t('Something is wrong: the ledger does not sum to zero.'));
      const id = a.entries.length ? a.entries[0].id : null; if (id !== newest) { newest = id; pages.replaceChildren(...a.entries.map(entry)); }
    }
  };
}
