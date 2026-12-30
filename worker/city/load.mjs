// The real worker under load. In one terminal: npx wrangler dev --var KNOCKS:100000   In another: node load.mjs [seconds]
// It fills several streets, floods one line, lets a street fall asleep, and counts what ten people who never stop walking cost.
import assert from 'node:assert/strict';
const URL = process.env.STREET || 'ws://localhost:8788', SECONDS = Number(process.argv[2]) || 60, STEP_MS = 500;      // the page sends two places a second at most
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const open = (origin = 'http://localhost:5280') => new Promise((done, fail) => {
  const ws = new WebSocket(URL, { headers: { Origin: origin } }), s = { ws, frames: 0, bytes: 0, sent: 0, others: new Set(), left: [], code: 0, say(m) { s.sent++; ws.send(JSON.stringify(m)); } };
  ws.onmessage = ({ data }) => { if (data === 'pong') { s.pong = true; return; } const m = JSON.parse(data); s.frames++; s.bytes += data.length; if (m[0] === 'hi') { s.id = m[1]; m[4].forEach((p) => s.others.add(p[0])); done(s); } if (m[0] === 'u') { m[1].forEach((p) => p[0] !== s.id && s.others.add(p[0])); m[3].forEach((id) => { s.others.delete(id); s.left.push(id); }); } };
  ws.onclose = (e) => { s.code = e.code; fail(new Error('closed ' + e.code)); }; ws.onerror = () => fail(new Error('refused'));
});
const close = async (list) => { list.forEach((s) => s.ws.close()); await wait(800); };

await assert.rejects(open('https://evil.example')); console.log('another origin is refused');

const crowd = await Promise.all(Array.from({ length: 100 }, () => open())); await wait(600);
const sizes = {}; crowd.forEach((s) => { const key = [s.id, ...s.others].sort()[0]; sizes[key] = (sizes[key] || 0) + 1; });
console.log('100 people, streets of', Object.values(sizes).join(', ')); assert.ok(Object.values(sizes).every((n) => n <= 24)); assert.equal(Object.values(sizes).reduce((a, b) => a + b), 100);
const from = performance.now(); crowd.forEach((s) => { s.frames = 0; });
for (let i = 0; i < 20; i++) { crowd.forEach((s) => s.say(['m', Math.random(), 1, 1, 0])); await wait(STEP_MS); }
const took = (performance.now() - from) / 1000, rate = Math.max(...crowd.map((s) => s.frames)) / took;
console.log(`100 people walking for ${took.toFixed(0)} s: at most ${rate.toFixed(1)} broadcasts a second for one of them, ${crowd.filter((s) => s.ws.readyState !== 1).length} lost`);
assert.ok(rate <= 5.5); assert.ok(crowd.every((s) => s.ws.readyState === 1));
await close(crowd);

const [bad, good] = await Promise.all([open(), open()]); for (let i = 0; i < 200; i++) if (bad.ws.readyState === 1) bad.say(['m', 0.5, 0, 1, 0]);
await wait(600); assert.equal(bad.code, 4008); assert.equal(good.ws.readyState, 1); console.log('a flood is cut off, the others stay'); await close([good]);

const [a, b] = [await open(), await open()]; await wait(13_000); a.ws.send('ping'); await wait(300); assert.ok(a.pong); b.ws.close(); await wait(800);
assert.deepEqual(a.left, [b.id]); a.say(['m', 0.4, 0, 1, 0]); await wait(500); assert.equal(a.ws.readyState, 1); console.log('after 13 quiet seconds: ping answered, a goodbye passed on, the line still works'); await close([a]);

const ten = await Promise.all(Array.from({ length: 10 }, () => open())); await wait(500); ten.forEach((s) => { s.frames = s.bytes = s.sent = 0; });
for (let i = 0; i < SECONDS * 1000 / STEP_MS; i++) { ten.forEach((s) => s.say(['m', Math.random(), 0, 1, 0])); await wait(STEP_MS); }
const per = (k) => Math.round(ten.reduce((n, s) => n + s[k], 0) * 60 / SECONDS), into = per('sent'), requests = into / 20;
console.log(`ten people who never stop: ${into} messages in a minute, ${per('frames')} out (${Math.round(per('bytes') / 1024)} KB); ${requests} billed requests a minute, 100,000 last ${(100_000 / requests / 60).toFixed(1)} hours`);
await close(ten); process.exit(0);
