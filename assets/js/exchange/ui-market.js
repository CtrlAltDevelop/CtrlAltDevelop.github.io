/* What the market looks like now: the line on top with the price and the visitor's balance, and the order book with its depth. */
import { t, num } from '../i18n.js?v=1';
import { el, put, panel, money } from './ui-kit.js?v=1';
const ROWS = 7;      // on each side of the price

export function createHead() {
  const box = el('header', 'ex-head ex-box'), name = el('div', 'ex-name'), h = el('h2', '', 'RAIN-PLAY'), price = el('p', 'ex-price'), last = el('b'), way = el('i'), mine = el('dl', 'ex-mine'); h.tabIndex = -1; way.setAttribute('aria-hidden', 'true');
  name.append(h, el('p', 'ex-fine', t('An invented market. Play money, you and four bots.'))); price.append(el('span', 'sr-only', t('Last price')), last, way); box.append(name, price, mine);
  const fields = Object.fromEntries([['cash', t('Play cash')], ['units', t('Your units')], ['value', t('Total value')]].map(([id, text]) => { const d = el('div'), v = el('dd'); d.append(el('dt', '', text), v); mine.append(d); return [id, v]; })); let was = 0;
  return {
    box, h,
    price(p) { if (+p !== was && was) { way.dataset.way = +p > was ? 'up' : 'down'; } was = +p; put(last, money(p)); },
    account(a) { put(fields.cash, money(a.cash)); put(fields.units, num(+a.units)); put(fields.value, money(a.value)); }
  };
}

export function createBook() {
  const { box } = panel('book', t('Order book'), 'market'), table = el('div', 'ex-table'), mid = el('div', 'ex-mid'); table.setAttribute('role', 'table'); table.setAttribute('aria-label', t('Order book'));
  const row = (side) => { const n = el('div', 'ex-level'), bar = el('i'), price = el('span'), qty = el('span'), own = el('em', '', t('you')); n.dataset.side = side; n.setAttribute('role', 'row'); price.setAttribute('role', 'cell'); qty.setAttribute('role', 'cell'); own.hidden = true; const words = el('span', 'ex-level__p'); words.setAttribute('role', 'cell'); price.removeAttribute('role'); words.append(price, own); n.append(bar, words, qty); return { n, bar, price, qty, own }; };
  const head = el('div', 'ex-level ex-level--head'); head.setAttribute('role', 'row'); for (const text of [t('Price'), t('Units')]) { const c = el('span', '', text); c.setAttribute('role', 'columnheader'); head.append(c); }
  const asks = Array.from({ length: ROWS }, () => row('sell')), bids = Array.from({ length: ROWS }, () => row('buy')); mid.setAttribute('role', 'row'); const gap = el('span'); gap.setAttribute('role', 'cell'); mid.append(gap);
  table.append(head, ...asks.map((r) => r.n).reverse(), mid, ...bids.map((r) => r.n)); box.append(table);
  return {
    box,
    show(book, orders) {
      const most = Math.max(1, ...[...book.asks.slice(0, ROWS), ...book.bids.slice(0, ROWS)].map(([, q]) => +q)), scale = 2 ** Math.ceil(Math.log2(most)), own = new Set(orders.map((o) => o.side + (+o.price)));      // the scale moves in steps, so the bars do not breathe
      for (const [rows, levels, side] of [[asks, book.asks, 'sell'], [bids, book.bids, 'buy']]) rows.forEach((r, i) => {
        const [price, qty] = levels[i] || []; r.n.classList.toggle('is-empty', !price); put(r.price, price ? money(price) : ''); put(r.qty, price ? num(+qty) : ''); r.bar.style.inlineSize = price ? Math.min(100, +qty / scale * 100) + '%' : '0'; r.own.hidden = !price || !own.has(side + (+price));
      });
      const a = book.asks[0], b = book.bids[0]; put(gap, a && b ? t('{n} between them', { n: money(+a[0] - +b[0]) }) : t('One side is empty'));
    }
  };
}
