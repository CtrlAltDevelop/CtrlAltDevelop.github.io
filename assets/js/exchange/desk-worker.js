/* The exchange desk's own thread: Python (Pyodide) with the real matching-engine package, its log in memory, and a disk under it.
   An order is confirmed only after the new bytes of the log are on that disk. desk.js starts this file, and kills it for a crash. */
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';
import { createLedger, affordable, addToCandles, cents } from './ledger.js?v=1';

const HOME = new URL('../vendor/pyodide/', import.meta.url).href, SCRIPT = new URL('./desk.py?v=1', import.meta.url).href;
const ROOT = '/desk/', FOLDER = 'exchange-desk';
const GATHER = 8;               // ms a group commit waits for company
const CHECKPOINT = 2000;        // commands between two snapshots: the disk never holds more than about three times as many
const HISTORY = 1200;           // seconds the bots trade before a new market opens, so that the chart is not empty
const MAX_OPEN = 20;            // orders a visitor may have open
const FILE = /^\d{20}\.(book|snap|wal)$/, DIR = { book: 'books/', snap: 'snapshots/', wal: 'wal/' };      // in the order they are written
const kind = (name) => name.split('.')[1], pathOf = (name) => ROOT + DIR[kind(name)] + name;
const post = (m, move) => self.postMessage(m, move || []);

let py, desk, disk, ledger, chart, first = 1, since = 0, at = 0, fresh = [], candleAt = 0;
const sizes = new Map();        // file -> bytes that are on the disk

/* ---------- the two disks ---------- */
/* a file can stay locked for a moment after the worker that held it was killed, so ask again until `wait` ms have passed */
const locked = (e) => e.name === 'NoModificationAllowedError' || e.name === 'InvalidStateError';      // Safari says the second
async function handle(dir, name, wait) {
  const file = await dir.getFileHandle(name, { create: true }), until = performance.now() + wait;
  for (;;) try { return await file.createSyncAccessHandle(); } catch (e) {
    if (!locked(e) || performance.now() > until) throw e;
    await new Promise((r) => setTimeout(r, 40));
  }
}
/* real files in the Origin Private File System. The lock file keeps a second tab away. */
async function fileDisk(wait) {
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(FOLDER, { create: true });
  const lock = await handle(dir, 'lock', wait), open = new Map();
  const get = async (name) => { if (!open.has(name)) open.set(name, await handle(dir, name, 3000)); return open.get(name); };
  return {
    kind: 'file', lock,
    async load() {
      const names = [], files = [];
      for await (const [name] of dir.entries()) if (FILE.test(name)) names.push(name);
      for (const name of names) { const h = await get(name), bytes = new Uint8Array(await h.getSize()); await h.read(bytes, { at: 0 }); files.push([name, bytes]); }
      return files;
    },
    async write(name, at, bytes) {
      const h = await get(name), n = await h.write(bytes, { at });
      if (n !== bytes.length) throw new Error('The disk took ' + n + ' of ' + bytes.length + ' bytes');
      await h.flush();
    },
    async truncate(name, size) { const h = await get(name); await h.truncate(size); await h.flush(); },
    async remove(name) { const h = open.get(name); if (h) await h.close(); open.delete(name); await dir.removeEntry(name); }
  };
}
/* no such files here: the page keeps the bytes. They outlive this worker, but not the tab. */
const pageDisk = (files) => ({
  kind: 'page', load: async () => files,
  async write(name, at, bytes) { const copy = bytes.slice(); post({ t: 'disk', op: 'write', name, at, bytes: copy }, [copy.buffer]); },
  async truncate(name, size) { post({ t: 'disk', op: 'truncate', name, size }); },
  async remove(name) { post({ t: 'disk', op: 'remove', name }); }
});
async function openDisk({ files, must, wait, taken }) {
  if (files) return [pageDisk(files), 'kept']; if (taken) return [pageDisk([]), 'other-tab'];
  if (!navigator.storage?.getDirectory || !self.FileSystemFileHandle?.prototype.createSyncAccessHandle) { if (must) throw new Error('This browser gives the page no files'); return [pageDisk([]), 'unsupported']; }
  try { return [await fileDisk(wait), null]; } catch (e) {
    if (must) throw e;      // the log is in those files: going on without them would lose it
    return [pageDisk([]), locked(e) ? 'other-tab' : 'unavailable'];
  }
}

/* ---------- Python's files in memory, and their copy on the disk ---------- */
function inMemory() {
  const found = [];
  for (const [k, dir] of Object.entries(DIR)) if (py.FS.analyzePath(ROOT + dir).exists) for (const name of py.FS.readdir(ROOT + dir).sort()) if (FILE.test(name) && kind(name) === k) found.push([name, py.FS.stat(ROOT + dir + name).size]);
  return found;
}
function bytesOf(name, from, to) {
  const s = py.FS.open(pathOf(name), 'r'), buf = new Uint8Array(to - from);
  try { py.FS.read(s, buf, 0, buf.length, from); } finally { py.FS.close(s); }
  return buf;
}
/* Bring the disk up to what Python has: a cut tail first shortened, then new bytes in the order book, snapshot, log, and what is no longer needed last. */
async function mirror() {
  const now = inMemory(), names = new Set(now.map(([n]) => n));
  for (const [name, size] of now) if (size < (sizes.get(name) || 0)) { await disk.truncate(name, size); sizes.set(name, size); }
  for (const [name, size] of now) { const had = sizes.get(name) || 0; if (size > had) { await disk.write(name, had, bytesOf(name, had, size)); sizes.set(name, size); } }
  for (const name of [...sizes.keys()]) if (!names.has(name)) { await disk.remove(name); sizes.delete(name); }
}

/* ---------- the account and the chart, from the trades ---------- */
const read = (json) => JSON.parse(json);
function take(rows) {
  for (const [id, ts, price, qty, side, mine] of rows) {
    if (mine) ledger.trade({ id, ts, side: mine, price, qty });
    chart = addToCandles(chart, { id, ts, price, qty });
    fresh.push({ id, price: cents(price), qty: String(qty), side, mine: mine || false, ts });
  }
}
async function checkpoint(seq) {
  if (!py.FS.analyzePath(ROOT + DIR.book).exists) py.FS.mkdir(ROOT + DIR.book);
  const name = String(seq).padStart(20, '0') + '.book';
  py.FS.writeFile(pathOf(name), JSON.stringify({ ledger: ledger.save(), chart }));
  first = desk.checkpoint(); since = 0;
  for (const [n] of inMemory()) if (kind(n) === 'book' && parseInt(n, 10) < first - 1) py.FS.unlink(pathOf(n));
  await mirror();
}
/* the newest book that can be read, not later than `seq`; the trades after it are posted again from the log */
function loadBook(seq, from) {
  const books = inMemory().map(([n]) => n).filter((n) => kind(n) === 'book').reverse();
  for (const n of books) {
    const at = parseInt(n, 10); if (at > seq || at < from - 1) continue;
    try { const b = read(new TextDecoder().decode(py.FS.readFile(pathOf(n)))); ledger = createLedger(b.ledger); chart = b.chart; return; } catch (e) { console.warn('Skipping an account book that cannot be read:', n, e.message); }
  }
  if (from > 1) throw new Error('The log is there, but no account book that goes with it');
  books.forEach((n) => py.FS.unlink(pathOf(n)));      // left over from a market that never opened
  ledger = createLedger(); chart = { last: 0, list: [] };
}

/* ---------- start ---------- */
/* count the bytes as they arrive, for the progress line; Pyodide waits forever for a file that never comes, so a failed one ends the start here */
function countFetches(total, fail) {
  const plain = self.fetch; let loaded = 0, told = 0;
  self.fetch = async (...a) => {
    let r; try { r = await plain.apply(self, a); } catch (e) { fail(e); throw e; }
    if (!r.ok) fail(new Error(r.status + ' for ' + new URL(r.url).pathname)); if (!r.ok || !r.body) return r;
    const seen = new TransformStream({ transform(part, out) { loaded += part.length; if (loaded - told > total / 60) { told = loaded; post({ t: 'progress', loaded: Math.min(loaded, total), total }); } out.enqueue(part); } });
    return new Response(r.body.pipeThrough(seen), { status: r.status, statusText: r.statusText, headers: r.headers });
  };
  return () => { self.fetch = plain; post({ t: 'progress', loaded: total, total }); };
}
const need = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' for ' + new URL(url).pathname); return r; };

/* expect: { seq } the last command the page saw confirmed, if there is one */
async function boot({ expect, wipe, ...where }) {
  const list = await (await need(HOME + 'sizes.json')).json(), engine = Object.keys(list).find((n) => n.startsWith('matching_engine'));
  let fail; const broken = new Promise((_, no) => { fail = no; }), done = countFetches(Object.values(list).reduce((a, b) => a + b, 0), fail);
  const [python, zip, source, [opened, why]] = await Promise.race([broken, Promise.all([
    loadPyodide({ indexURL: HOME, packages: ['msgspec', 'sortedcontainers'] }), need(HOME + engine).then((r) => r.arrayBuffer()), need(SCRIPT).then((r) => r.text()), openDisk(where)])]);
  done(); py = python; disk = opened;
  py.unpackArchive(zip, 'zip', { extractDir: py.runPython('import site; site.getsitepackages()[0]') });
  py.runPython(source, { filename: 'desk.py' });

  // the bytes go back to where Python looks for them, and the package recovers from them
  for (const [name, bytes] of await disk.load()) {
    sizes.set(name, bytes.length); if (wipe) continue;
    py.FS.mkdirTree(ROOT + DIR[kind(name)]); py.FS.writeFile(pathOf(name), bytes);
  }
  desk = py.globals.get('Desk')();
  const r = read(desk.recovered(expect ? expect.seq : 0)), known = expect && r.hash !== null;
  await mirror();      // the torn tail is cut off on the disk too, before anything is added
  loadBook(known ? Math.min(expect.seq, r.seq) : r.seq, r.first);
  take(r.trades); const then = known ? { cash: ledger.balance('cash'), units: ledger.balance('units') } : null;      // the account at the last confirmed command
  take(r.later);
  first = r.first; since = r.seq - Math.max(r.snapshotSeq, r.first - 1);
  const begun = read(desk.start(HISTORY)); take(begun.trades); fresh = fresh.slice(-60);
  const state = read(desk.commit()); at = state.seq;
  if (begun.new) await checkpoint(state.seq); else await mirror();
  const { trades, later, ...report } = r;
  post({ t: 'ready', state: view(state), disk: disk.kind, why, recovered: r.seq ? { ...report, then } : null });
}

/* ---------- group commit ---------- */
function order({ side, type, price, qty }) {
  const q = read(desk.quote(side, type, price, qty)), no = q.error || (type === 'limit' && q.open >= MAX_OPEN ? 'too_many_open_orders' : affordable(ledger, side, q));
  if (no) return { ok: false, orderId: null, reason: no };      // it never reaches the engine
  const { trades, ...answer } = read(desk.place(side, type, q.price, q.qty)); take(trades); return answer;
}
/* log it and match it, in memory */
function run(m) {
  if (m.t === 'tick') { take(read(desk.tick(m.seconds))); return { ref: m.ref, ok: true }; }
  if (m.t === 'order') return { ref: m.ref, ...order(m) };
  const { trades, ...answer } = read(desk.cancel(m.orderId)); return { ref: m.ref, ...answer };
}
/* what the page shows, and what it remembers as confirmed */
function view(c) {
  const cash = ledger.balance('cash'), units = ledger.balance('units'), held = c.mine.reduce((n, o) => n + o[4], 0), heldUnits = c.mine.reduce((n, o) => n + (o[1] === 'sell' ? +o[3] : 0), 0);
  const list = chart.list.filter((k) => k.t >= candleAt).map(({ t, o, h, l, c: close, v }) => ({ t, o: cents(o), h: cents(h), l: cents(l), c: cents(close), v: String(v) })), trades = fresh; fresh = [];
  if (list.length) candleAt = list[list.length - 1].t;
  const lines = (e) => e.lines.map((l) => ({ book: l.book, asset: l.asset, amount: l.asset === 'cash' ? cents(l.amount) : String(l.amount) }));
  return {
    seq: c.seq, hash: c.hash, first, orders: c.orders, cash, units, stored: [...sizes.values()].reduce((a, b) => a + b, 0), trades, candles: list,
    book: { seq: c.seq, last: cents(c.last), bids: c.bids, asks: c.asks },
    account: {
      cash: cents(cash), units: String(units), value: cents(cash + units * c.last), freeCash: cents(cash - held), freeUnits: String(units - heldUnits), balanced: ledger.balanced(),
      orders: c.mine.map(([orderId, side, price, qty]) => ({ orderId, side, price, qty })),
      entries: ledger.entries(20).map((e) => ({ id: e.id, ts: e.ts, kind: e.kind, ...(e.kind === 'trade' ? { side: e.side, price: cents(e.price), qty: String(e.qty) } : {}), lines: lines(e) }))
    }
  };
}
const queue = []; let timer = 0, dead = false;
async function commit() {
  timer = 0; if (dead || !queue.length) return;
  const done = queue.splice(0).map(run), c = read(desk.commit());
  await mirror();                                   // on the disk and flushed ...
  post({ t: 'commit', done, state: view(c) });      // ... and only now is anything confirmed
  since += c.seq - at; at = c.seq;
  if (since >= CHECKPOINT) await checkpoint(c.seq);
}
/* The power goes while a group commit is being written: whatever waits goes into the log with a few of the bots' orders,
   but only part of the bytes reach the disk, ending inside a record. Then this thread is killed from outside. */
async function crash() {
  queue.splice(0).forEach(run);
  const newest = () => inMemory().filter(([n]) => kind(n) === 'wal').pop(), had = sizes.get(newest()[0]);
  do { desk.tick(1); desk.commit(); } while (newest()[1] - had < 200);
  const [name, size] = newest(), bytes = bytesOf(name, had, size), frames = new DataView(bytes.buffer);
  let cut = 1 + Math.floor(Math.random() * (bytes.length - 1)), start = 0;
  for (let next; (next = start + 8 + frames.getUint32(start, true)) <= cut && next < bytes.length;) start = next;      // a record is its length, a checksum and that many bytes
  if (cut === start) cut += 3;
  dead = true; await disk.write(name, had, bytes.subarray(0, cut));
  post({ t: 'dying', tornBytes: cut - start });
}

/* ---------- messages, one at a time ---------- */
let line = Promise.resolve();
const next = (job) => { line = line.then(job).catch((e) => { dead = true; post({ t: 'fatal', error: String(e.message || e).trim().split('\n').pop() }); }); };
self.onmessage = ({ data: m }) => {
  if (dead) return;
  if (m.t === 'boot') next(() => boot(m));
  else if (m.t === 'crash') next(crash);
  else if (m.t === 'measure') next(() => post({ t: 'measured', ref: m.ref, result: read(py.globals.get('measure')(m.count)) }));
  else { queue.push(m); timer ||= setTimeout(() => next(commit), GATHER); }
};
