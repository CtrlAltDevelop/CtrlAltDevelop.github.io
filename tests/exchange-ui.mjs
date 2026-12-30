/* node tests/exchange-ui.mjs : what a visitor types on the exchange, and what an order costs */
import assert from 'node:assert/strict';
import { readNumber, costOf, canBuy, share, shortHash } from '../assets/js/exchange/ui-sums.js';

for (const [typed, group, want] of [
  ['5', ',', '5'], [' 12 ', ',', '12'], ['100.25', ',', '100.25'], ['100,25', ',', '100.25'], ['1,000', ',', '1000'], ['1.000', '.', '1000'], ['1.000', ',', '1.000'], ['100.125', ',', '100.125'],
  ['1,234.50', ',', '1234.50'], ['1.234,50', '.', '1234.50'], ['1,234,567', ',', '1234567'], ['۱۲', '٬', '12'], ['۱۰۰٫۲۵', '٬', '100.25'], ['۱٬۰۰۰', '٬', '1000'], ['٣', ',', '3'],
  ['', ',', null], ['-5', ',', null], ['1e3', ',', null], ['abc', ',', null], ['.5', ',', null], ['5.', ',', null], ['12345678', ',', null], ['<b>1</b>', ',', null], ['Infinity', ',', null]
]) assert.equal(readNumber(typed, group), want, JSON.stringify(typed));

const asks = [['100.10', '3'], ['100.20', '10'], ['101.00', '5']];
assert.equal(costOf(3, asks), 30030); assert.equal(costOf(5, asks), 50070); assert.equal(costOf(19, asks), null); assert.equal(costOf(1, []), null);
assert.equal(canBuy(30029, asks), 2); assert.equal(canBuy(50070, asks), 5); assert.equal(canBuy(1e9, asks), 18); assert.equal(canBuy(0, asks), 0); assert.equal(canBuy(5000, []), 0);
for (let cash = 0; cash < 200000; cash += 777) { const n = canBuy(cash, asks); assert.ok(!n || costOf(n, asks) <= cash); const more = costOf(n + 1, asks); assert.ok(more === null || more > cash); }
assert.equal(share(10, 0.25), 2); assert.equal(share(1, 0.25), 1); assert.equal(share(0, 1), 0); assert.equal(share(7, 1), 7);
assert.equal(shortHash('a'.repeat(58) + 'bcdef0'), 'aaaaaaaaaaaa…bcdef0'); assert.equal(shortHash(null), '');
console.log('exchange-ui: ok');
