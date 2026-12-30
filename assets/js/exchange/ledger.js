/* What the visitor's trades add up to: a small double-entry book, and the candles of the market. Pure functions of the trades,
   so the same log always gives the same account. Money is whole cents and whole units, never a fraction. */
const START = { cash: 1000000, units: 100 };      // play money: 10,000.00 and 100 units, given by "the house"
export const YOU = 'you', MARKET = 'market', HOUSE = 'house';
export const cents = (n) => (n < 0 ? '-' : '') + Math.floor(Math.abs(n) / 100) + '.' + String(Math.abs(n) % 100).padStart(2, '0');

/* Append-only. Each transaction has a whole number for an id, higher than the one before: the engine's trade id, or 0 for the opening gift.
   That is the idempotency key: posting a trade again (replay does it all the time) changes nothing. */
export function createLedger(saved = null) {
  let entries = [], last = saved ? saved.last : -1;
  const opening = saved ? saved.opening : {}, sums = new Map(Object.entries(opening));      // 'you:cash' -> cents
  const add = (map, l) => { const k = l.book + ':' + l.asset, n = (map.get(k) || 0) + l.amount; if (!Number.isSafeInteger(n)) throw new Error('Ledger overflow in ' + k); map.set(k, n); };
  function check({ id, lines }) {
    if (!Number.isSafeInteger(id) || id < 0) throw new Error('A transaction needs a whole number as its id');
    const total = {};
    for (const l of lines) { if (!Number.isSafeInteger(l.amount) || !l.amount) throw new Error('A posting must be a whole amount'); total[l.asset] = (total[l.asset] || 0) + l.amount; }
    if (lines.length < 2 || Object.values(total).some((n) => n)) throw new Error('Transaction ' + id + ' does not sum to zero');
  }
  function post(tx) {
    check(tx);
    if (tx.id <= last) return false;
    const next = new Map(sums); tx.lines.forEach((l) => add(next, l));      // all of it or none of it
    next.forEach((n, k) => sums.set(k, n));
    entries.push(Object.freeze({ ...tx, lines: tx.lines.map((l) => Object.freeze({ ...l })) })); last = tx.id;
    return true;
  }
  const move = (asset, amount, from, to) => [{ book: from, asset, amount: -amount }, { book: to, asset, amount }];
  const book = {
    post,
    /* one of the visitor's trades: units one way, cash the other */
    trade({ id, ts, side, price, qty }) {
      const buy = side === 'buy', pay = move('cash', price * qty, buy ? YOU : MARKET, buy ? MARKET : YOU), get = move('units', qty, buy ? MARKET : YOU, buy ? YOU : MARKET);
      return post({ id, ts, kind: 'trade', side, price, qty, lines: [...pay, ...get] });
    },
    balance: (asset, who = YOU) => sums.get(who + ':' + asset) || 0,
    entries: (n = 20) => entries.slice(-n).reverse(),
    /* added up again from the postings, not from the running sums: they must agree, and every asset must come to zero */
    balanced() {
      const again = new Map(Object.entries(opening)), total = {}; entries.forEach((e) => e.lines.forEach((l) => add(again, l)));
      again.forEach((n, k) => { const a = k.split(':')[1]; total[a] = (total[a] || 0) + n; });
      return Object.values(total).every((n) => !n) && again.size === sums.size && [...again].every(([k, n]) => sums.get(k) === n);
    },
    /* for a checkpoint: the newest postings as they are, the older ones brought forward as one balance, so the file stays small */
    save(keep = 200) {
      const old = entries.slice(0, -keep), sum = new Map(Object.entries(opening)); old.forEach((e) => e.lines.forEach((l) => add(sum, l)));
      return { last: old.length ? old[old.length - 1].id : saved ? saved.last : -1, opening: Object.fromEntries(sum), entries: entries.slice(-keep) };
    }
  };
  if (saved) saved.entries.forEach(post);
  else post({ id: 0, ts: 0, kind: 'opening', lines: [...move('cash', START.cash, HOUSE, YOU), ...move('units', START.units, HOUSE, YOU)] });
  return book;
}

/* May this order go to the engine? Open buy orders hold cash and open sell orders hold units; what is left has to cover the new one. */
export const affordable = (ledger, side, q) => (side === 'buy'
  ? ledger.balance('cash') - q.heldCash >= q.cost ? null : 'not_enough_cash'
  : ledger.balance('units') - q.heldUnits >= q.qty ? null : 'not_enough_units');

export const CANDLE = 5, CANDLES = 400;      // seconds in one, and how many are kept
/* Add a trade { id, ts, price, qty } to { last, list }. The id is the key here too: a trade that is already in changes nothing. */
export function addToCandles(chart, { id, ts, price, qty }) {
  if (id <= chart.last) return chart;
  const t = Math.floor(ts / 1000 / CANDLE) * CANDLE * 1000, c = chart.list[chart.list.length - 1];
  const list = c && c.t >= t
    ? [...chart.list.slice(0, -1), { ...c, h: Math.max(c.h, price), l: Math.min(c.l, price), c: price, v: c.v + qty }]
    : [...chart.list, { t, o: price, h: price, l: price, c: price, v: qty }].slice(-CANDLES);
  return { last: id, list };
}
