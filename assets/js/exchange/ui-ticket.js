/* The ticket: buy or sell, now or at a price, and how much. It says what an order will cost before it is sent, and what became of it after. */
import { t, num } from '../i18n.js?v=1';
import { el, put, panel, seg, money, units, GROUP } from './ui-kit.js?v=1';
import { readNumber, toCents, costOf, canBuy, share } from './ui-sums.js?v=1';
const PARTS = [0.25, 0.5, 1];
const cents = (n) => money(n / 100);

/* send(order) -> { result, spent }: what the desk answered, and the cents this order moved */
export function createTicket({ send }) {
  const { box, h } = panel('ticket', t('Your ticket'), 'trade'), form = el('form', 'ex-form'), said = el('p', 'ex-said'); said.id = 'ex-said'; said.setAttribute('role', 'status'); form.noValidate = true; h.classList.add('sr-only');
  let side = 'buy', type = 'market', book = null, account = null, busy = false, waits = 0;
  const right = (i) => { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); };
  const field = (text) => { const l = el('label', 'ex-field'), i = el('input'); i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.maxLength = 14; i.dir = 'ltr'; l.append(el('span', '', text), i); i.addEventListener('input', () => { right(i); sum(); }); return { l, i }; };
  const price = field(t('Price')), amount = field(t('Units')), fields = el('div', 'ex-fields'), parts = el('div', 'ex-parts'), total = el('p', 'ex-total'), go = el('button', 'key ex-go'); go.type = 'submit'; amount.i.value = '5'; amount.i.inputMode = 'numeric'; fields.append(amount.l, price.l);
  parts.setAttribute('role', 'group'); parts.setAttribute('aria-label', t('A part of what you can afford'));
  for (const part of PARTS) { const b = el('button', 'seg__b', part < 1 ? num(part, { style: 'percent' }) : t('All')); b.type = 'button'; b.addEventListener('click', () => { const most = share(can(), part); if (!most) { tell(side === 'buy' ? t('You have no free cash for this.') : t('You have no free units.'), true); return; } amount.i.value = String(most); right(amount.i); tell(''); sum(); }); parts.append(b); }

  const typed = (f) => readNumber(f.i.value, GROUP);
  /* the most units that can go into this order */
  function can() { if (!account || !book) return 0; if (side === 'sell') return +account.freeUnits; const cash = toCents(account.freeCash); if (type === 'market') return canBuy(cash, book.asks); const p = typed(price); return p && +p ? Math.floor(cash / toCents(p)) : 0; }
  function sum() {
    if (!book) return; const n = Number(typed(amount)), p = type === 'limit' ? typed(price) : null, good = n > 0 && Number.isInteger(n), cost = !good ? null : type === 'limit' ? (p ? n * toCents(p) : null) : costOf(n, side === 'buy' ? book.asks : book.bids);
    put(go, good ? (side === 'buy' ? t('Buy {units}', { units: units(n) }) : t('Sell {units}', { units: units(n) })) : side === 'buy' ? t('Buy') : t('Sell'));
    put(total, cost !== null ? (type === 'limit' ? t('{sum} when it fills.', { sum: cents(cost) }) : t('About {sum}, at the best prices.', { sum: cents(cost) })) : type === 'market' && good ? t('That is more than the book has.') : t('Whole units only.'));
  }
  const tell = (text, bad = false) => { waits = 0; said.textContent = text; said.classList.toggle('is-bad', bad); };
  const wrong = (f, text) => { f.i.setAttribute('aria-invalid', 'true'); f.i.setAttribute('aria-describedby', said.id); f.i.focus(); tell(text, true); };

  const sides = seg(t('Buy or sell'), [['buy', t('Buy')], ['sell', t('Sell')]], (v) => { side = v; form.dataset.side = v; if (type === 'limit' && book) best(); tell(''); sum(); }, 'ex-sides');
  const types = seg(t('Now or at a price'), [['market', t('Now')], ['limit', t('At a price')]], (v) => { type = v; price.l.hidden = v !== 'limit'; if (v === 'limit' && book) best(); tell(''); sum(); });
  function best() { const mine = (side === 'buy' ? book.bids : book.asks)[0]; price.i.value = mine ? mine[0] : book.last; right(price.i); }

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; const qty = typed(amount), p = type === 'limit' ? typed(price) : undefined;
    if (!qty || !+qty) { wrong(amount, t('Type how many units, for example 5.')); return; } if (!Number.isInteger(+qty)) { wrong(amount, t('The amount must be a whole number of units.')); return; }
    if (type === 'limit' && (!p || !+p)) { wrong(price, t('Type a price, for example 100.25.')); return; }
    const order = { side, type, price: p, qty }; busy = true; go.setAttribute('aria-busy', 'true');
    try { const { result, spent } = await send(order); report(order, result, spent); } catch (err) { console.warn('The order was not sent.', err); tell(t('The order was not sent. Try again.'), true); } finally { busy = false; go.removeAttribute('aria-busy'); }
  });
  function report({ side: s, qty }, r, spent) {
    if (!r.ok) { if (r.code === 'bad_price') wrong(price, t(r.reason)); else if (r.code === 'bad_quantity') wrong(amount, t(r.reason)); else tell(t(r.reason), true); return; }
    const got = +r.filled, vars = { units: units(got), sum: cents(spent) }, done = !got ? '' : s === 'buy' ? t('You bought {units} for {sum}.', vars) : t('You sold {units} for {sum}.', vars);
    const rest = r.resting ? (got ? t('The rest waits in the book.') : t('Your order waits in the book.')) : r.stopped === 'self_trade' ? t('It met your own order, so the rest was cancelled.') : r.stopped ? (got ? t('Nobody offered the rest, so it was cancelled.') : t('Nobody is on the other side now, so it was cancelled.')) : '';
    tell([done, rest].filter(Boolean).join(' '), !got && !r.resting); if (r.resting) waits = r.orderId;
  }

  form.append(sides.box, types.box, fields, parts, total, go, said); box.append(form); sides.set('buy'); types.set('market');
  return { box, book(b) { const first = !book; book = b; if (first && type === 'limit') best(); sum(); }, account(a) { account = a; if (waits && !a.orders.some((o) => o.orderId === waits)) tell(''); }, quiet: () => tell('') };
}
