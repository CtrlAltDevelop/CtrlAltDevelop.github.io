/* The exchange desk, as the page sees it. The market itself (my matching-engine package, its log and the account book) runs in desk-worker.js;
   this file starts that worker, asks the bots for a move a few times a second, and remembers what was confirmed, so that after a crash
   the recovered market can be compared with it. Money and units are decimal strings here. Everything on this desk is play money. */
const WORKER = new URL('./desk-worker.js?v=1', import.meta.url);
const BOTS = 4, PACE = 4, FASTEST = 20;      // traders, and how many times a second they move
const DYING = 4000;                          // ms the worker gets to tear its last write before it is killed anyway
const CLAIM = 1500;                          // ms to wait for the files: a page that was just left lets go of them a moment later
/* Why an order or a cancel was refused: code -> the words to show (English, the keys for t()). */
export const REASONS = {
  bad_price: 'The price must be a whole number of cents.', bad_quantity: 'The amount must be a whole number of units.', bad_order: 'Choose buy or sell, and limit or market.',
  not_enough_cash: 'There is not enough free cash for this order.', not_enough_units: 'There are not enough free units for this order.', too_many_open_orders: 'Too many open orders. Cancel one first.',
  unknown_order: 'That order is no longer open.', closed: 'The desk is not open.', unconfirmed: 'The desk went down before this was confirmed. It may be lost.'
};
/* One tab at a time has the market in the files, and it keeps it while the market is down: what it finds after a crash must be its own.
   true: this tab has it, or the browser has no such locks and the worker's lock file has to do */
let hold = null;
function claim() {
  if (!navigator.locks || !AbortSignal.timeout) return Promise.resolve(true);
  if (!hold) {
    let end; const until = new Promise((done) => { end = done; });
    const mine = new Promise((got) => { navigator.locks.request('exchange-desk', { signal: AbortSignal.timeout(CLAIM) }, () => { got(true); return until; }).catch((e) => got(e.name !== 'TimeoutError')); });
    hold = { mine, end };
  }
  return hold.mine;
}
function release() { if (hold) hold.end(); hold = null; }
const refuse = (code, orderId = null) => ({ ok: false, orderId, code, reason: REASONS[code] || 'The engine refused this order.' });

export function createDesk({ on = () => {} } = {}) {
  let worker = null, status = 'closed', opening = null, ref = 0, pace = PACE, timer = 0, moved = 0, dying = null, giveUp = null, asleep = false;
  let confirmed = null;                      // { seq, hash, cash, units, ids }: the last group commit the page was told about
  let where = null, files = new Map();       // 'file' or 'page'; with 'page' the bytes of the disk are here
  let doubt = [], seen = [];
  const waiting = new Map();                 // ref -> { done, m }
  const tell = (s, more = {}) => { status = s; on('status', { status: s, ...more }); };

  /* ---------- the worker's life ---------- */
  function kill() {
    if (worker) worker.terminate(); worker = null; status = 'closed'; clearTimeout(timer); timer = 0; seen = [];
    if (giveUp) giveUp(new Error('The desk was closed before it had opened')); giveUp = null;
    for (const { done, m } of waiting.values()) { if (m.t === 'order') doubt.push(m); done(m.t === 'measure' ? null : refuse('unconfirmed', m.orderId)); }
    waiting.clear();
  }
  function start(first, extra = {}) {
    if (opening) return opening;
    const from = performance.now(); tell(first);
    const w = worker = new Worker(WORKER, { type: 'module' });
    opening = new Promise((done, fail) => {
      giveUp = fail;
      const broke = (error) => {
        if (worker !== w) return;
        const early = status === 'loading' || status === 'recovering'; fail(new Error(error)); kill();
        tell(early ? 'failed' : 'down', { error }); if (dying) dying({ tornBytes: 0 });
      };
      w.onerror = (e) => { e.preventDefault(); broke(e.message || 'The desk could not be loaded'); };
      w.onmessageerror = () => broke('A message could not be read');
      w.onmessage = ({ data: m }) => {
        if (worker !== w) return;
        if (m.t === 'progress') on('progress', { loaded: m.loaded, total: m.total });
        else if (m.t === 'disk') keep(m);
        else if (m.t === 'commit') { answer(m.done); show(m.state); }
        else if (m.t === 'dying') { if (dying) dying(m); }
        else if (m.t === 'measured') settle(m.ref, m.result);
        else if (m.t === 'fatal') broke(m.error);
        else if (m.t === 'ready') {
          giveUp = null; where = m.disk; const report = m.recovered && compare(m.recovered, performance.now() - from);
          confirmed = { ids: m.recovered ? m.recovered.orders : [] }; doubt = [];
          tell('open', { disk: where, why: m.why, recovered: report }); show(m.state, true); moved = performance.now(); plan();
          done({ ms: Math.round(performance.now() - from), recovered: report, disk: where });
        }
      };
      const boot = (more) => w.postMessage({ t: 'boot', expect: confirmed && { seq: confirmed.seq }, files: where === 'page' ? [...files] : null, must: where === 'file', wait: where === 'file' ? 8000 : 1200, ...extra, ...more });
      if (where === 'page') { boot(); return; }
      claim().then((mine) => {
        if (worker !== w) return;
        // after a crash the log is known to be in the files, so a new worker may not quietly start without them
        if (mine) { boot(); return; }
        release(); where = confirmed = null; doubt = []; boot({ taken: true });      // another tab has that market now; here a new one begins
      });
    }).finally(() => { opening = null; });
    return opening;
  }
  /* without files of its own the worker hands its bytes over before it confirms anything */
  function keep({ op, name, at, bytes, size }) {
    if (op === 'remove') { files.delete(name); return; }
    const old = files.get(name) || new Uint8Array(0);
    if (op === 'truncate') { files.set(name, old.slice(0, size)); return; }
    const all = new Uint8Array(at + bytes.length); all.set(old.subarray(0, at)); all.set(bytes, at); files.set(name, all);
  }

  /* ---------- what the desk says ---------- */
  function show(s, reset = false) {
    confirmed = { seq: s.seq, hash: s.hash, cash: s.cash, units: s.units, ids: [...confirmed.ids, ...s.orders].filter((id) => id >= s.first) };      // ids are places in the log; older ones are in a snapshot
    const now = performance.now(); seen = [...seen, [now, s.seq]].filter(([t]) => now - t < 5000);
    const [t0, n0] = seen[0];
    if (s.candles.length) on('candles', { seconds: 5, list: s.candles, reset });      // reset: this is the whole list
    on('book', s.book); if (s.trades.length) on('trades', s.trades); on('account', s.account);
    on('stats', { commands: s.seq, perSecond: now - t0 > 500 ? Math.round((s.seq - n0) / (now - t0) * 1000) : 0, bots: BOTS, pace, disk: where, stored: s.stored });
  }
  const settle = (r, result) => { const w = waiting.get(r); waiting.delete(r); if (w) w.done(result); };
  function answer(done) {
    for (const { ref: r, ok, reason, orderId, filled, resting, stopped } of done) settle(r, ok ? { ok, orderId, reason: null, filled, resting, stopped } : refuse(reason, orderId));
  }
  /* The recovered market beside what the page had been told. `lost` must be empty: it lists confirmed orders the log does not have.
     An order that was never confirmed may be gone, or may have reached the disk just before the end; `unconfirmed` says which. */
  function compare(r, ms) {
    const ids = new Set(r.orders), known = confirmed && r.then ? confirmed : null, checked = known ? known.ids.filter((id) => id >= r.first) : [], late = [...r.late];
    const lost = checked.filter((id) => !ids.has(id));
    const unconfirmed = doubt.map(({ side, type, price, qty }) => {
      const i = late.findIndex((o) => o[0] === side && o[1] === type && +o[2] === +(price || 0) && +o[3] === +qty);
      if (i >= 0) late.splice(i, 1); return { side, type, price, qty, kept: i >= 0 };
    });
    const accountSame = known ? r.then.cash === known.cash && r.then.units === known.units : null;
    return {
      replayed: r.replayed, snapshotSeq: r.snapshotSeq, tornBytes: r.tornBytes, hashBefore: known ? known.hash : null, hashAfter: known ? r.hash : null,
      same: known ? r.hash === known.hash && !lost.length && accountSame : null, accountSame, confirmedBefore: known ? checked.length : null, confirmedAfter: known ? checked.length - lost.length : null,
      lost, extra: known ? Math.max(0, r.seq - known.seq) : 0, unconfirmed, replayMs: Math.round(r.replayMs * 10) / 10, ms: Math.round(ms)
    };
  }

  /* ---------- asking ---------- */
  const ask = (m) => new Promise((done) => { const r = ++ref; waiting.set(r, { done, m }); worker.postMessage({ ...m, ref: r }); });
  function plan() { clearTimeout(timer); timer = 0; if (status === 'open' && pace && !document.hidden) timer = setTimeout(move, 1000 / pace); }
  async function move() {
    const now = performance.now(), seconds = Math.min(1, (now - moved) / 1000); moved = now;
    await ask({ t: 'tick', seconds }); plan();
  }
  document.addEventListener('visibilitychange', plan);      // nobody looks: the bots wait
  /* a page kept for the Back button must not keep the files from the next one */
  addEventListener('pagehide', () => { asleep = status === 'open' || !!opening; if (asleep) { kill(); release(); tell('closed'); } });
  addEventListener('pageshow', (e) => { if (e.persisted && asleep) start('loading').catch(() => {}); });      // the status event has said what went wrong

  const PRICE = /^[0-9]{1,7}(\.[0-9]{1,8})?$/;
  return {
    get status() { return status; },
    open: () => (status === 'open' && !opening ? Promise.resolve({ ms: 0, recovered: null, disk: where }) : start('loading')),
    async order({ side, type, price, qty } = {}) {
      if (status !== 'open') return refuse('closed');
      if (!['buy', 'sell'].includes(side) || !['limit', 'market'].includes(type)) return refuse('bad_order');
      if (!PRICE.test(qty)) return refuse('bad_quantity');
      if (type === 'limit' && !PRICE.test(price)) return refuse('bad_price');
      return ask({ t: 'order', side, type, price: type === 'limit' ? String(price) : '0', qty: String(qty) });
    },
    async cancel(orderId) {
      if (status !== 'open') return refuse('closed', orderId);
      if (!Number.isSafeInteger(orderId) || orderId < 1) return refuse('unknown_order', orderId);
      return ask({ t: 'cancel', orderId });
    },
    /* Kill the worker for real. It is first told to write part of its next group commit, so the log ends in the middle of a record;
       with { now: true } it gets no warning at all and dies wherever it happens to be. */
    async crash({ now = false } = {}) {
      if (status !== 'open') throw new Error('Only an open desk can crash');
      status = 'crashing'; clearTimeout(timer);
      let tornBytes = 0;
      if (!now) {
        let late; const torn = new Promise((r) => { dying = r; late = setTimeout(r, DYING, { tornBytes: 0 }); worker.postMessage({ t: 'crash' }); });
        tornBytes = (await torn).tornBytes; clearTimeout(late); dying = null;
      }
      const told = status === 'down'; kill(); if (told) status = 'down'; else tell('down');
      return { tornBytes, confirmed: confirmed.ids.length };
    },
    async recover() {
      if (status !== 'down' && status !== 'failed') throw new Error('There is nothing to recover');
      return (await start('recovering')).recovered;
    },
    /* a new market and a new account; the files of the old one are removed */
    async reset() { kill(); await opening?.catch(() => {}); confirmed = null; doubt = []; files = new Map(); return start('loading', { wipe: true }); },
    /* everything confirmed is on the disk already, so closing is only letting go; open() goes on from there */
    close() { if (status !== 'recovering') release(); kill(); doubt = []; if (status !== 'closed') tell('closed'); },
    /* how often the bots move, 0 to 20 times a second */
    pace(n) { pace = Math.min(FASTEST, Math.max(0, +n || 0)); plan(); return pace; },
    /* commands per second on this device, on a separate log: { commands, ms, perSecond } */
    measure: (count = 20000) => (status === 'open' ? ask({ t: 'measure', count }) : Promise.resolve(null))
  };
}
