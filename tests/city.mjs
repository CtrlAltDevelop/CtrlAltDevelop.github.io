// node tests/city.mjs : the places of the street on any day, and the words over the other visitors
import assert from 'node:assert/strict';
globalThis.window = globalThis; globalThis.document = { documentElement: { lang: 'en', dir: '' } };
const { towersOf, asOf, rowOf, findPlace, HALL, BOOTH } = await import('../assets/js/towers.js');
const { wrap, rowsOf, clean } = await import('../assets/js/city-people.js');

const cards = [['a', 'project'], ['b', 'product'], ['c', 'flutter'], ['d', 'flutter'], ['e', 'python']].map(([slug, folder]) => ({ slug, folder, name: slug.toUpperCase() }));
const today = towersOf(cards), since = { a: '2024-01-01', b: '2025-06-01', c: '2025-01-01', e: '2026-01-01' }, slugs = (list) => list.map((q) => q.floors.map((f) => f.slug).join(''));
assert.deepEqual(slugs(today), ['ab', 'cd', 'e'], 'a building without projects is not on the street');
assert.equal(asOf(today, null, since), today, 'no date is today');
assert.deepEqual(slugs(asOf(today, '2025-06-01', since)), ['ab', 'c', ''], 'the day itself counts, a project without a day does not');
assert.deepEqual(slugs(today), ['ab', 'cd', 'e'], 'today is not changed by looking back');
assert.deepEqual(rowOf(today).map((q) => q.id), ['projects', 'exchange', 'flutter', 'python']);

const then = asOf(today, '2025-01-01', since), at = (id) => findPlace(id, then, today);
assert.equal(at(undefined), null); assert.equal(at('nothing'), null); assert.equal(at('exchange').tower, HALL); assert.equal(at('phone').tower, BOOTH);
assert.deepEqual([at('a').floor, at('projects').floor, at('b').floor, at('b').tower.id, at('b').soon], [0, -1, -1, 'projects', 'B'], 'a floor that is not there yet leads to the lift');
assert.equal(at('e').lot, true); assert.equal(at('a').lot, false);

const long = (s) => s.length;
assert.deepEqual(wrap('one two three', 7, long), ['one two', 'three']);
assert.deepEqual(wrap('aaaaaaaaaaaa', 5, long), ['aaaa…']);
{ const lines = wrap('one two three four five six seven', 9, long, 2); assert.equal(lines.length, 2); assert.ok(lines.every((s) => s.length <= 9) && lines[1].endsWith('…')); }
assert.deepEqual(wrap('', 9, long), []);

const people = [0, 0.1, 0.2, 0.3, 5].map((x) => ({ x, wide: 100, row: 0 })); rowsOf(people, 5, 0.01, new Float32Array(3));
assert.deepEqual(people.map((q) => q.row), [0, 1, 2, -1, 0], 'tags never lie on each other');

for (const bad of [null, 7, {}, { id: 'x' }, { id: 'x', x: 'NaN' }, { id: 'x', x: Infinity }, { x: 0.5 }]) assert.equal(clean(bad), null);
{ const q = clean({ id: 5, x: 9, tint: 'red;', take: 'gun', name: '  a\n\nb ' + 'c'.repeat(99), say: 'x'.repeat(999) }); assert.equal(q.x, 1); assert.equal(q.take, ''); assert.equal([...q.name].length, 24); assert.equal(q.say.length, 90); assert.ok(q.name.startsWith('a b')); }
console.log('city: ok');
