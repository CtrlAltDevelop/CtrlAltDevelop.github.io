/* Optional, in a real browser: crash the exchange desk many times at random moments and check that nothing confirmed is ever lost.
   Not part of any build. It needs the site on a local server (python3 -m http.server 5280) and playwright-core, installed anywhere:
     PLAYWRIGHT=/path/to/node_modules/playwright-core/index.mjs node tests/exchange-crash.mjs [chrome|webkit|firefox] [rounds] [site] [page|busy]
   A last word "page" hides the file system from the desk, to test the mode that keeps the bytes in the page;
   "busy" takes a checkpoint every 100 commands instead of 2000, so that many crashes fall into one. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [kind = 'chrome', rounds = '40', site = 'http://localhost:5280', mode = 'file'] = process.argv.slice(2), disk = mode === 'page' ? 'page' : 'file';
const pw = await import(process.env.PLAYWRIGHT || 'playwright-core');
const profile = mkdtempSync(join(tmpdir(), 'exchange-crash-'));      // a real profile: private windows of WebKit have no files
const context = await (kind === 'chrome' ? pw.chromium : pw[kind]).launchPersistentContext(profile, kind === 'chrome' ? { channel: 'chrome' } : {}), page = await context.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(e.message));
const change = { page: (s) => 'Object.defineProperty(navigator, "storage", { value: undefined });\n' + s, busy: (s) => s.replace('CHECKPOINT = 2000', 'CHECKPOINT = 100') }[mode];
if (change) await context.route('**/desk-worker.js*', async (r) => { const got = await r.fetch(); await r.fulfill({ response: got, body: change(await got.text()) }); });
await page.goto(site + '/robots.txt');

/* everything below runs in the page */
async function inPage(rounds) {
  const { createDesk } = await import('/assets/js/exchange/desk.js?v=1');
  const rand = (n) => Math.floor(Math.random() * n), wait = (ms) => new Promise((r) => setTimeout(r, ms)), bad = [], check = (ok, what) => { if (!ok) bad.push(what); };
  let account, stats; const desk = createDesk({ on(type, d) { if (type === 'account') account = d; if (type === 'stats') stats = d; } });
  /* read the log straight from the files, without the package: which orders are whole on the disk, and does it end inside a record? */
  async function onDisk() {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('exchange-desk'), names = []; for await (const [n] of dir.entries()) names.push(n);
    const ids = new Set(); let torn = 0, snapshot = 0, size = 0; const logs = names.filter((n) => n.endsWith('.wal')).sort();
    for (const n of names) { size += (await (await dir.getFileHandle(n)).getFile()).size; if (n.endsWith('.snap')) snapshot = Math.max(snapshot, parseInt(n, 10)); }
    for (const n of logs) {
      const v = new DataView(await (await (await dir.getFileHandle(n)).getFile()).arrayBuffer()); let at = 8;
      while (at + 8 <= v.byteLength && at + 8 + v.getUint32(at, true) <= v.byteLength) { ids.add(Number(v.getBigUint64(at + 9, true))); at += 8 + v.getUint32(at, true); }
      if (n === logs[logs.length - 1]) torn = v.byteLength - at;
    }
    return { ids, torn, snapshot, size };
  }
  const first = await desk.open(), confirmed = new Set(), sum = { disk: first.disk, bootMs: first.ms, crashes: 0, orders: 0, refused: 0, unconfirmed: 0, unconfirmedKept: 0, tornTails: 0, extra: 0, snapshots: new Set(), recoverMs: [], replayMs: [], mostStored: 0 };
  for (let i = 0; i < rounds; i++) {
    desk.pace(rand(3) * 10); const count = 1 + rand(i % 4 ? 30 : 700), asked = [];
    for (let n = 0; n < count; n++) {
      const side = rand(2) ? 'buy' : 'sell', type = rand(3) ? 'market' : 'limit';
      asked.push(desk.order({ side, type, price: type === 'limit' ? (side === 'buy' ? 98 + rand(3) : 100 + rand(4)) + '.' + (10 + rand(90)) : undefined, qty: String(1 + rand(3)) }).then((r) => { if (r.ok) confirmed.add(r.orderId); return r; }));
      if (!rand(12)) await wait(rand(15));
    }
    if (account.orders.length > 8) account.orders.slice(0, 5).forEach((o) => desk.cancel(o.orderId));
    await wait(rand(count > 100 ? 400 : 40)); check(account.balanced, 'round ' + i + ': the book does not balance'); check(+account.freeCash >= 0 && +account.freeUnits >= 0, 'round ' + i + ': spent more than there is ' + JSON.stringify([account.freeCash, account.freeUnits]));
    const crash = await desk.crash({ now: !rand(3) }), held = new Set(confirmed), answers = await Promise.all(asked); let before = account;
    sum.crashes++; sum.orders += answers.filter((r) => r.ok).length; sum.refused += answers.filter((r) => !r.ok && r.code !== 'unconfirmed').length;
    const open = answers.filter((r) => r.code === 'unconfirmed').length; sum.unconfirmed += open; if (crash.tornBytes) sum.tornTails++;
    if (sum.disk === 'file') {
      await wait(50); const d = await onDisk(); sum.mostStored = Math.max(sum.mostStored, d.size);
      for (const id of held) check(d.ids.has(id) || id <= d.snapshot, 'round ' + i + ': confirmed order ' + id + ' is not on the disk');
      check(d.torn === crash.tornBytes || !crash.tornBytes, 'round ' + i + ': the tail is ' + d.torn + ' bytes, not ' + crash.tornBytes);
    }
    if (!rand(5)) { const half = desk.recover().catch(() => {}); await wait(rand(1200)); if (desk.status === 'open') before = account; desk.close(); await half; }      // and once more, in the middle of recovering
    const r = desk.status === 'closed' ? (await desk.open()).recovered : await desk.recover();
    check(r.same === true && r.hashBefore === r.hashAfter && r.hashAfter.length === 64, 'round ' + i + ': not the same state ' + JSON.stringify(r));
    check(!r.lost.length && r.confirmedBefore === r.confirmedAfter, 'round ' + i + ': lost ' + r.lost); check(r.accountSame, 'round ' + i + ': another account');
    if (!r.extra) check(before.cash === account.cash && before.units === account.units, 'round ' + i + ': the account changed');
    check(account.balanced, 'round ' + i + ': the rebuilt book does not balance');
    sum.unconfirmedKept += r.unconfirmed.filter((u) => u.kept).length; sum.extra += r.extra; sum.snapshots.add(r.snapshotSeq); sum.recoverMs.push(r.ms); sum.replayMs.push(r.replayMs); sum.mostStored = Math.max(sum.mostStored, stats.stored);
  }
  const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  sum.snapshots = sum.snapshots.size; sum.recoverMs = mid(sum.recoverMs); sum.replayMs = mid(sum.replayMs); sum.speed = await desk.measure(); sum.speedAgain = await desk.measure();
  const cash = account.cash, units = account.units; desk.pace(0); await wait(100); desk.close(); sum.end = [cash, units]; window.desk = desk;
  return { bad, sum };
}
const { bad, sum } = await page.evaluate(inPage, +rounds);
console.log(kind, context.browser()?.version() || '', JSON.stringify(sum));
assert.deepEqual(bad, []); assert.deepEqual(problems, []); assert.equal(sum.disk, disk); assert.ok(sum.mostStored < 1e6, 'the disk use is bounded');

if (disk === 'file') {      // the account outlives the tab, and a second tab gets a desk of its own
  await page.close(); const again = await context.newPage(), other = await context.newPage(); await again.goto(site + '/robots.txt'); await other.goto(site + '/robots.txt');
  const open = async () => { const { createDesk } = await import('/assets/js/exchange/desk.js?v=1'); let account, status; window.desk = createDesk({ on(t, d) { if (t === 'account') account ||= d; if (t === 'status') status = d; } }); const o = await window.desk.open(); return { o, account, status }; };
  const one = await again.evaluate(open), two = await other.evaluate(open);
  assert.equal(one.o.disk, 'file'); assert.ok(one.o.recovered); assert.equal(one.o.recovered.same, null);
  assert.equal(two.o.disk, 'page'); assert.equal(two.status.why, 'other-tab'); assert.equal(two.account.cash, '10000.00');
  if (sum.end[1] !== one.account.units) console.log('note: a bot traded with an open order before the tab closed', sum.end, one.account.units);
  console.log('second visit and second tab: ok');
}
await context.close(); rmSync(profile, { recursive: true, force: true }); console.log('exchange crash: ok');
