// Smallest useful check: run with `node worker/test.mjs` (no dependencies, Gemini is mocked).
import assert from 'node:assert/strict';
import worker, { cleanMessages } from './index.js';

assert.equal(cleanMessages([]), null);
assert.equal(cleanMessages([{ role: 'model', text: 'hi' }]), null);
assert.deepEqual(cleanMessages([{ role: 'model', text: 'x' }, { role: 'user', text: ' hello ' }]), [{ role: 'user', text: 'hello' }]);
assert.equal(cleanMessages([{ role: 'user', text: 'a'.repeat(900) }])[0].text.length, 600);

const realFetch = globalThis.fetch;
let sent;
globalThis.fetch = async (url, init) => {
  if (String(url).endsWith('knowledge.txt')) return new Response('Mohammad builds Flutter apps.');
  sent = { url: String(url), init };
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: 'He builds Flutter apps.' }] } }] }));
};
const call = (origin, body) => worker.fetch(new Request('https://w.example/', {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.1' }, body: JSON.stringify(body),
}), { GEMINI_API_KEY: 'k' });

let r = await call('https://ctrlaltdevelop.github.io', { messages: [{ role: 'user', text: 'What does he build?' }] });
assert.equal(r.status, 200);
assert.equal((await r.json()).reply, 'He builds Flutter apps.');
assert.equal(sent.init.headers['x-goog-api-key'], 'k');
assert.match(JSON.parse(sent.init.body).systemInstruction.parts[0].text, /Mohammad builds Flutter apps\./);

r = await call('https://evil.example', { messages: [{ role: 'user', text: 'hi' }] });
assert.equal(r.status, 403);
r = await call('https://ctrlaltdevelop.github.io', { messages: 'nope' });
assert.equal(r.status, 400);
for (let i = 0; i < 10; i++) r = await call('https://ctrlaltdevelop.github.io', { messages: [{ role: 'user', text: 'x' }] });
assert.equal(r.status, 429);

globalThis.fetch = realFetch;
console.log('worker ok');
