/* Cloudflare Worker with one Durable Object class: the other visitors in the street of ctrlaltdev.me/#city.
   - a visitor is a random id, the number of a made-up name, a tint and a place in the street. Nothing else is known or kept
   - no free text: every message is a number or an id from a fixed set (rules.js)
   - the sockets hibernate: while people stand still nothing runs and nothing is counted
   What the server says: ["hi", id, name, tint, [person...]]  ["u", [person...] joined, [[id, x, riding, outside, carries]...], [id...] left, [[from, gesture, to]...]]
   ["i", id] wants to play  ["n", id] no  ["x", id] took it back  ["p", id, code, host]; a person is [id, name, tint, x, riding, outside, carries]:
   carries is whether he took the thing of the season along */
import { PEOPLE, STREETS, FLUSH_MS, IDLE_MS, SILENT_MS, SWEEP_MS, INVITE_MS, INVITE_GAP_MS, WAVE_GAP_MS, NAMES, TINTS, FULL, makeId, makeCode, read, spend, isAbuse } from './rules.js';
import { visitor } from '../address.js';

const ALLOWED_ORIGINS = ['https://ctrlaltdev.me', 'http://localhost:5280'];
const KNOCKS = 20;                         // new connections a minute from one address
// Counted here per isolate, best effort; the DOOR binding of wrangler.toml counts for a whole Cloudflare location.
let knocks = new Map(), since = 0;         // addresses stay in memory, for a minute at most: never logged, never sent on

function tooMany(ip, most) {
  const now = Date.now(); if (now - since > 60_000) { knocks = new Map(); since = now; }
  const n = (knocks.get(ip) || 0) + 1; knocks.set(ip, n); return n > most;
}

export default {
  async fetch(request, env) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket only', { status: 426 });
    if (!ALLOWED_ORIGINS.includes(request.headers.get('Origin'))) return new Response('Origin not allowed', { status: 403 });
    const who = visitor(request.headers.get('CF-Connecting-IP')), most = Number(env.KNOCKS) || KNOCKS;
    if (tooMany(who, most) || env.DOOR && !env.KNOCKS && !(await env.DOOR.limit({ key: who })).success) return new Response('Too many connections', { status: 429 });      // KNOCKS is only set for load.mjs
    for (let i = 1; i <= STREETS; i++) {
      const res = await env.STREET.getByName(`street-${i}`).fetch('https://street/', { headers: { Upgrade: 'websocket' } });      // a new request: no address and no header of the visitor goes along
      if (res.status !== 409) return res;
    }
    return new Response('Every street is full', { status: 503 });
  },
};

const nothing = () => ({ joined: new Set(), moved: new Set(), left: [], gestures: [] });
const card = (p) => [p.id, p.name, p.tint, p.x, p.riding, p.out, p.take];

export class Street {
  constructor(ctx) {
    this.ctx = ctx; this.people = new Map(); this.news = nothing(); this.timer = null; this.sent = 0;
    for (const ws of ctx.getWebSockets()) { const p = ws.deserializeAttachment(); if (p && ws.readyState === 1) this.people.set(ws, p); }      // after a sleep
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));      // answered without waking up
  }

  async fetch() {
    this.sweep(Date.now());
    if (this.people.size >= PEOPLE) return new Response('Full', { status: 409 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server); this.join(server, Date.now());
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  join(ws, now) {
    const used = new Set([...this.people.values()].map((p) => p.name)), free = Array.from({ length: NAMES }, (_, i) => i).filter((i) => !used.has(i));
    const p = { id: makeId(), name: free[Math.floor(Math.random() * free.length)], tint: Math.floor(Math.random() * TINTS), x: 0, riding: 0, out: 0, take: 0, left: FULL, seen: now, ask: '', asked: 0, waved: 0 };
    this.tell(ws, ['hi', p.id, p.name, p.tint, [...this.people.values()].map(card)]);
    this.keep(ws, p); this.news.joined.add(p.id); this.later();
  }

  webSocketMessage(ws, raw) {
    const p = this.people.get(ws); if (!p) return;
    const now = Date.now(), act = read(raw), left = spend(p.left, now - p.seen);
    if (!act) return this.drop(ws, 4002, 'not understood');
    if (isAbuse(left)) return this.drop(ws, 4008, 'too fast');
    const me = { ...p, left, seen: now }; this.keep(ws, me);
    if (left < 0) return;
    if (act.kind === 'm') { this.keep(ws, { ...me, x: act.x, riding: act.riding, out: act.out, take: act.take }); this.news.moved.add(p.id); this.later(); }
    else if (act.kind === 'g') { if (p.out && now - p.waved >= WAVE_GAP_MS) { this.keep(ws, { ...me, waved: now }); this.news.gestures.push([p.id, act.gesture, act.id]); this.later(); } }
    else this.game(ws, me, act, now);
  }

  /* one question at a time; the answer must fit a question that was really asked */
  game(ws, me, { kind, id }, now) {
    const [to, you] = [...this.people].find(([, p]) => p.id === id) || [], waiting = you && you.ask === me.id && now - you.asked < INVITE_MS;
    if (kind === 'i') {
      if (!you || to === ws || !you.out || !me.out || me.ask || now - me.asked < INVITE_GAP_MS) return this.tell(ws, ['n', id]);
      this.keep(ws, { ...me, ask: id, asked: now }); this.tell(to, ['i', me.id]);
    } else if (kind === 'a') {
      if (!waiting) return this.tell(ws, ['n', id]);
      const code = makeCode(); this.keep(to, { ...you, ask: '' }); this.tell(to, ['p', me.id, code, 1]); this.tell(ws, ['p', id, code, 0]);
    } else if (me.ask === id) { this.keep(ws, { ...me, ask: '' }); if (to) this.tell(to, ['x', me.id]); }
    else if (waiting) { this.keep(to, { ...you, ask: '' }); this.tell(to, ['n', me.id]); }
  }

  webSocketClose(ws) { this.leave(ws); ws.close(); }      // answers the goodbye: without it the browser waits ten seconds and calls it a broken line
  webSocketError(ws) { this.leave(ws); }

  async alarm() { this.sweep(Date.now()); if (this.people.size) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS); }
  sweep(now) {
    for (const [ws, p] of [...this.people]) {
      const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws), alive = Math.max(p.seen, ping ? ping.getTime() : 0);
      if (now - alive > SILENT_MS) this.drop(ws, 4000, 'silent'); else if (now - p.seen > IDLE_MS) this.drop(ws, 4001, 'idle');
    }
  }

  keep(ws, p) { this.people.set(ws, p); ws.serializeAttachment(p); }      // the attachment lives as long as the socket, also while this object sleeps
  drop(ws, code, why) { this.leave(ws); ws.close(code, why); }
  leave(ws) {
    const p = this.people.get(ws) || ws.deserializeAttachment(); if (!p) return;      // a close can be what woke this object up
    this.people.delete(ws); ws.serializeAttachment(null); for (const [other, q] of this.people) if (q.ask === p.id) this.keep(other, { ...q, ask: '' });      // nobody is left to answer
    this.news.left.push(p.id); this.later();
  }
  tell(ws, message) { this.push(ws, JSON.stringify(message)); }
  push(ws, text) { try { ws.send(text); } catch (e) { this.leave(ws); } }      // it closed a moment ago; its close event may still be on the way

  /* everything that changed goes out in one message; the timer runs only while there is something to say, so the street can sleep */
  later() { this.timer ??= setTimeout(() => this.flush(), Math.max(0, this.sent + FLUSH_MS - Date.now())); }
  flush() {
    const { joined, moved, left, gestures } = this.news, all = [...this.people.values()]; this.news = nothing(); this.timer = null; this.sent = Date.now();
    const text = JSON.stringify(['u', all.filter((p) => joined.has(p.id)).map(card), all.filter((p) => moved.has(p.id) && !joined.has(p.id)).map((p) => [p.id, p.x, p.riding, p.out, p.take]), left, gestures]);
    for (const ws of [...this.people.keys()]) this.push(ws, text);
  }
}
