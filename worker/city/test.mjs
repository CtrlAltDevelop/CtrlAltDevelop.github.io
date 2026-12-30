// The rules and the street with fake sockets: `node worker/city/test.mjs` (no dependencies). The real thing: load.mjs.
import assert from 'node:assert/strict';
import { read, makeCode, spend, isAbuse, FULL, PEOPLE, IDLE_MS, SILENT_MS, INVITE_GAP_MS, WAVE_GAP_MS } from './rules.js';
import { parseCode } from '../../duoplay/room.js';
globalThis.WebSocketRequestResponsePair = class {};
const { default: worker, Street } = await import('./index.js');

// what may be said
assert.deepEqual(read('["m",0.12345,1,1,0]'), { kind: 'm', x: 0.123, riding: 1, out: 1, take: 0 });
assert.deepEqual(read('["g",3,""]'), { kind: 'g', gesture: 3, id: '' });
for (const bad of ['', '{}', 'null', '["m",2,0,1,0]', '["m",-0.1,0,1,0]', '["m","0",0,1,0]', '["m",null,0,1,0]', '["m",0.5,true,1,0]', '["m",0.5,0,1]', '["m",0.5,0,1,0,9]', '["g",4,""]', '["g",1.5,""]', '["g",0,"<b>"]', '["i",["abcdefgh"]]', '["i","short"]', '["x","abcdefgh"]', '["g",0,"' + 'a'.repeat(80) + '"]', new ArrayBuffer(4)]) assert.equal(read(bad), null, String(bad));

// the room code is one DuoPlay itself accepts: Four in a row, online
for (let i = 0; i < 500; i++) assert.deepEqual({ ...parseCode(makeCode()), code: 0 }, { code: 0, game: 4, local: false });

// the bucket: two and a half a second is fine for ever, a flood is not
let left = FULL; for (let i = 0; i < 1000; i++) left = spend(left, 400); assert.ok(left > 0);
let n = 0; for (left = FULL; !isAbuse(left); n++) left = spend(left, 1); assert.ok(n > 50 && n < 80, String(n));

const sockets = []; let pinged = new Date();
const ctx = { getWebSockets: () => sockets.filter((s) => s.readyState === 1), setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: () => pinged, storage: { getAlarm: async () => null, setAlarm: async () => {} } };
const socket = () => { const s = { readyState: 1, got: [], keep: null, code: 0, send(t) { if (s.readyState !== 1) throw new Error('closed'); s.got.push(JSON.parse(t)); }, close(c) { s.code = c; s.readyState = 3; }, serializeAttachment(v) { s.keep = structuredClone(v); }, deserializeAttachment() { return s.keep; }, last: (k) => s.got.filter((m) => m[0] === k).at(-1) }; sockets.push(s); return s; };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let street = new Street(ctx); const a = socket(), b = socket(), c = socket(), now = Date.now();
const say = (ws, ...m) => street.webSocketMessage(ws, JSON.stringify(m));
for (const ws of [a, b, c]) street.join(ws, now);
const [A, B] = [a, b].map((s) => s.last('hi')[1]);
assert.equal(c.last('hi')[4].length, 2); assert.equal(new Set([a, b, c].map((s) => s.last('hi')[2])).size, 3, 'names are different');

// many steps, one message
await wait(250); const before = b.got.length; say(a, 'm', 0.2, 0, 1, 0); say(a, 'm', 0.3, 1, 1, 0); say(b, 'm', 0.9, 0, 1, 0); await wait(30);
assert.equal(b.got.length, before + 1); assert.deepEqual(b.last('u')[2], [[A, 0.3, 1, 1, 0], [B, 0.9, 0, 1, 0]]);

// a sleep forgets the object, not the people
street = new Street(ctx); assert.equal(street.people.size, 3);

// a game needs a question and its own answer
say(b, 'a', A); assert.deepEqual(b.last('n'), ['n', A]); assert.equal(b.last('p'), undefined);
say(a, 'i', B); assert.deepEqual(b.last('i'), ['i', A]); say(c, 'a', A); assert.equal(c.last('p'), undefined, 'only the one who was asked');
say(b, 'a', A); const [, , code, host] = a.last('p'); assert.equal(host, 1); assert.deepEqual(b.last('p'), ['p', A, code, 0]); assert.equal(c.last('p'), undefined);
say(a, 'i', B); assert.deepEqual(a.last('n'), ['n', B], `not again within ${INVITE_GAP_MS} ms`);
street.keep(a, { ...street.people.get(a), asked: 0 }); say(a, 'i', B); say(b, 'd', A); assert.equal(street.people.get(a).ask, '');

// a question to someone who leaves is over, and gestures have a pace
{ const [f, g] = [socket(), socket()]; street.join(f, now); street.join(g, now); for (const s of [f, g]) say(s, 'm', 0.5, 0, 1, 0); const F = f.last('hi')[1], G = g.last('hi')[1];
  say(f, 'i', G); assert.equal(street.people.get(f).ask, G); street.webSocketClose(g); assert.equal(street.people.get(f).ask, '');
  street.news.gestures = []; say(f, 'g', 0, ''); say(f, 'g', 1, ''); assert.deepEqual(street.news.gestures, [[F, 0, '']], `not twice within ${WAVE_GAP_MS} ms`); street.webSocketClose(f); f.readyState = g.readyState = 3; }

// leaving, also when the close is what wakes the object
b.readyState = 3; street = new Street(ctx); street.webSocketClose(b); await wait(230); assert.deepEqual(a.last('u')[3], [B]);
street.webSocketMessage(c, 'hello'); assert.equal(c.code, 4002);
for (let i = 0; i < 100 && a.readyState === 1; i++) say(a, 'm', 0.5, 0, 1, 0); assert.equal(a.code, 4008);
const d = socket(), e = socket(); street.join(d, now); street.join(e, now); pinged = new Date(now + IDLE_MS); street.sweep(now + IDLE_MS + 1); assert.equal(d.code, 4001);
street.join(d, now); d.readyState = 1; pinged = null; street.sweep(now + SILENT_MS + 1); assert.equal(d.code, 4000); assert.equal(street.people.size, 0);

// the door
const ask = (headers, full) => worker.fetch(new Request('https://w.example/', { headers }), { STREET: { getByName: () => ({ fetch: async (url, init) => { assert.deepEqual(init.headers, { Upgrade: 'websocket' }); return new Response('', { status: full ? 409 : 200 }); } }) } });
const home = { Upgrade: 'websocket', Origin: 'https://ctrlaltdev.me', 'CF-Connecting-IP': '1.1.1.1' };
assert.equal((await ask({ ...home, Upgrade: 'h2c' })).status, 426); assert.equal((await ask({ ...home, Origin: 'https://evil.example' })).status, 403);
assert.equal((await ask(home)).status, 200); assert.equal((await ask(home, true)).status, 503);
let res; for (let i = 0; i < 20; i++) res = await ask(home); assert.equal(res.status, 429);
const six = (n) => ask({ ...home, 'CF-Connecting-IP': `2001:db8:1:2::${n}` }); for (let i = 0; i < 21; i++) res = await six(i); assert.equal(res.status, 429, 'a whole /64 is one visitor');
await wait(230); assert.equal(PEOPLE, 24); console.log('street ok');
