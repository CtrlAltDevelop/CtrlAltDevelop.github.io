/* node tests/tour.mjs: every stop of the tour leads somewhere, its numbers are on the page, and any list of stops takes one minute */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.document = { documentElement: { lang: 'en', dir: '' } }; globalThis.window = globalThis; globalThis.matchMedia = () => ({ matches: false });
const { stopsFor, share } = await import('../assets/js/tour.js');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

for (const kind of [{ city: true, exchange: true }, { city: true, exchange: false }, { city: false, exchange: false, hello: true }]) {
  const stops = share(stopsFor(kind)), total = stops.reduce((sum, s) => sum + s.secs, 0);
  assert.ok(stops.length >= 7 && Math.abs(total - 60) < 0.01, JSON.stringify(kind));
  assert.equal(new Set(stops.map((s) => s.hash)).size, stops.length);
  for (const s of stops) {
    const [view, item] = s.hash.slice(1).split('/');
    assert.match(page, new RegExp(`id="${view}"`), s.hash);
    if (item && !['exchange', 'phone'].includes(item)) assert.match(page, new RegExp(`(id="p-|data-slug=")${item}"`), s.hash);
    for (const n of s.line.match(/\d+/g) || []) assert.match(page, new RegExp(`\\b${n}\\b`), `${n} in ${s.hash}`);
    assert.ok(s.line.length <= 135, `${s.hash}: a subtitle of ${s.line.length} letters`);      // three lines on a phone
    assert.ok(s.line.split(' ').length / s.secs < 3.4, `${s.hash}: too many words to read`);
  }
}
assert.match(page, /data-org="Alpha Niro"/);
console.log('tour: ok');
