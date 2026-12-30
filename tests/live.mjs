// What live.js lets in from the network, and that both ends count the same names and colours: node tests/live.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { NAMES as COUNT, TINTS, makeCode } from '../worker/city/rules.js';
// live.js is written for the browser: its two imports are cut out and stand-ins put in their place
const code = (await readFile(new URL('../assets/js/live.js', import.meta.url), 'utf8')).replace(/^import .*$/gm, '');
const { NAMES, person, isCode, pause } = await import('data:text/javascript,' + encodeURIComponent("const t = (s) => s, num = String, lang = 'en', season = () => ({});" + code));
assert.equal(NAMES.length, COUNT); assert.equal(new Set(NAMES).size, COUNT);
const ok = ['abcd1234', 0, TINTS - 1, 0.5, 0, 1, 1];
assert.deepEqual(person(ok), { id: 'abcd1234', name: NAMES[0], tint: 'violet', say: '', x: 0.5, riding: false, out: true, take: true });
for (const [i, bad] of [[0, '<img>'], [0, 7], [1, COUNT], [1, -1], [1, 0.5], [2, TINTS], [3, 1.01], [3, null], [3, '0.5'], [4, 2], [5, true], [6, undefined]]) assert.equal(person(ok.with(i, bad)), null, JSON.stringify([i, bad]));
assert.equal(person(null), null); assert.equal(person({}), null);
for (let i = 0; i < 200; i++) assert.ok(isCode(makeCode())); for (const bad of ['', '6ZMRKX', '62&x=1', '623456 ', 'javascript:', null]) assert.ok(!isCode(bad), String(bad));
assert.ok(pause(1, 0.5) === 1500 && pause(2, 0.5) === 3000 && pause(50, 1) <= 80_000);
console.log('live ok');
