/* The account book and the candles of the exchange desk. Run: node tests/exchange-ledger.mjs */
import assert from 'node:assert/strict';
import { createLedger, affordable, addToCandles, cents, CANDLES } from '../assets/js/exchange/ledger.js';

/* trades with a small seeded generator, so a failure can be repeated */
let seed = 42; const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
const trades = Array.from({ length: 900 }, (_, i) => ({ id: i + 1, ts: 1e12 + i * 700, side: rand(2) ? 'buy' : 'sell', price: 9900 + rand(200), qty: 1 + rand(9) }));

const book = createLedger();
assert.equal(book.balance('cash'), 1000000); assert.equal(book.balance('units'), 100);
let cash = 1000000, units = 100;
for (const t of trades) { assert.equal(book.trade(t), true); const d = t.side === 'buy' ? 1 : -1; cash -= d * t.price * t.qty; units += d * t.qty; }
assert.equal(book.balance('cash'), cash); assert.equal(book.balance('units'), units); assert.ok(book.balanced());

// posting the same trades again changes nothing
for (const t of trades) assert.equal(book.trade(t), false);
assert.equal(book.balance('cash'), cash); assert.equal(book.entries(5000).length, trades.length + 1);

// saved at a checkpoint and rebuilt from an earlier point of the log: the same account, and a bounded file
const half = createLedger(); trades.slice(0, 500).forEach(half.trade);
const saved = JSON.parse(JSON.stringify(half.save(50))), again = createLedger(saved);
assert.equal(saved.entries.length, 50);
trades.slice(300).forEach(again.trade);
assert.equal(again.balance('cash'), cash); assert.equal(again.balance('units'), units); assert.ok(again.balanced());
const third = createLedger(JSON.parse(JSON.stringify(again.save(10)))); trades.forEach(third.trade);
assert.equal(third.balance('cash'), cash); assert.ok(third.balanced());
const same = createLedger(JSON.parse(JSON.stringify(createLedger(saved).save(200)))); trades.slice(300).forEach(same.trade); assert.equal(same.balance('cash'), cash);

// a transaction that is not whole or does not sum to zero is refused and leaves no trace
const line = (book, amount, asset = 'cash') => ({ book, asset, amount });
for (const lines of [[line('you', 5), line('market', -4)], [line('you', .5), line('market', -.5)], [line('you', 5), line('market', -5, 'units')], []]) assert.throws(() => book.post({ id: 5000, lines }));
assert.throws(() => book.post({ id: 1.5, lines: [line('you', 5), line('market', -5)] }));
assert.equal(book.balance('cash'), cash); assert.ok(book.balanced());
assert.throws(() => { book.entries(1)[0].lines[0].amount = 1; }, TypeError);

// only what is not held by open orders can be spent
const rich = createLedger(), q = { heldCash: 0, heldUnits: 0 };
assert.equal(affordable(rich, 'buy', { ...q, cost: 1000000, qty: 1 }), null);
assert.equal(affordable(rich, 'buy', { ...q, heldCash: 1, cost: 1000000, qty: 1 }), 'not_enough_cash');
assert.equal(affordable(rich, 'sell', { ...q, heldUnits: 60, qty: 40, cost: 0 }), null);
assert.equal(affordable(rich, 'sell', { ...q, heldUnits: 60, qty: 41, cost: 0 }), 'not_enough_units');

// candles: five seconds each, the same trade twice counts once, only the newest are kept
let c = { last: 0, list: [] };
c = [[1, 0, 10, 1], [2, 4999, 12, 2], [2, 4999, 12, 2], [3, 5000, 9, 1], [4, 9000, 8, 1]].reduce((k, [id, ts, price, qty]) => addToCandles(k, { id, ts, price, qty }), c);
assert.deepEqual(c.list, [{ t: 0, o: 10, h: 12, l: 10, c: 12, v: 3 }, { t: 5000, o: 9, h: 9, l: 8, c: 8, v: 2 }]);
for (let i = 5; i < 1000; i++) c = addToCandles(c, { id: i, ts: i * 5000, price: 1, qty: 1 });
assert.equal(c.list.length, CANDLES);

assert.deepEqual([0, 5, -5, 10125, -123456].map(cents), ['0.00', '0.05', '-0.05', '101.25', '-1234.56']);
console.log('exchange ledger: ok');
