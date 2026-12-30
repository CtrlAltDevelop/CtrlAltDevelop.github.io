/* node tests/timeline.mjs: the time machine says nothing that index.html does not, and forgets no card. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIMELINE, SINCE, PAPERS_SINCE, lastDay, asOf } from '../assets/js/timeline.js';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const month = (text) => { const [m, y] = text.split(' '); return `${y}-${String(MONTHS.indexOf(m) + 1).padStart(2, '0')}`; };

/* every card has a real day, nothing else has one, and none is in the future */
const cards = [...page.matchAll(/<article class="pkg pkg--mini"[^>]*data-slug="([^"]+)"/g)].map((m) => m[1]);
assert.ok(cards.length > 30);
assert.deepEqual(Object.keys(SINCE).sort(), [...cards].sort());
const now = new Date().toISOString().slice(0, 10);
for (const [slug, day] of Object.entries(SINCE)) assert.ok(new Date(day).toISOString().slice(0, 10) === day && day <= now, `${slug}: ${day}`);

/* the stops go forward, end today, and have an address of their own and all their words */
assert.equal(new Set(TIMELINE.map((s) => s.id)).size, TIMELINE.length);
const days = TIMELINE.slice(0, -1).map((s) => lastDay(s.date));
assert.deepEqual(days, [...days].sort());
assert.equal(TIMELINE.at(-1).date, null);
for (const s of TIMELINE) { assert.match(s.id, /^[a-z-]+$/); assert.ok(s.title && s.text && s.source); assert.equal(s.text.match(/[.](?= |$)/g).length, 2, `${s.id}: two sentences`); }

/* the jobs: the same names and first months as the tabs of Experience, and as many as the résumé has */
const tabs = [...page.matchAll(/data-org="([^"]+)" data-date="([^"—]+) —/g)].map((m) => [m[1], month(m[2].trim())]).reverse();
assert.deepEqual(TIMELINE.filter((s) => s.org).map((s) => [s.org, s.date]), tabs);
const cv = page.slice(page.indexOf('<ol class="cv">')); assert.equal(cv.slice(0, cv.indexOf('</ol>')).match(/<li>/g).length, tabs.length);

/* the papers: '03 / 2018' is that month, '2016–17' the end of 2017 */
const list = page.slice(page.indexOf('<ol class="paper-list">')), papers = [...list.slice(0, list.indexOf('</ol>')).matchAll(/data-id="([^"]+)"[\s\S]*?paper__date">([^<]+)</g)];
assert.deepEqual(Object.fromEntries(papers.map(([, id, d]) => [id, d.includes('/') ? d.split(' / ').reverse().join('-') : '20' + d.slice(-2)])), PAPERS_SINCE);
assert.match(page, /CanSat small-satellite building competition <span>2019</);

/* what a stop shows */
const at = (id) => asOf(TIMELINE.find((s) => s.id === id));
assert.equal(lastDay('2024-02'), '2024-02-29');
assert.deepEqual([at('university').jobs, at('katana').jobs, at('deltafx').jobs], [0, 1, 6]);
assert.deepEqual([at('university').papers.length, at('first-code').papers.length, at('alzheimer').papers.length, at('cansat').papers.length], [0, 3, 4, 5]);
assert.ok(!cards.some(at('deltafx').released) && at('first-packages').released('django-ninja-starter') && !at('first-packages').released('ci-workflows') && !at('november').released('a-card-without-a-date'));
assert.ok(!at('november').released('taskforge') && asOf({ date: now }).released('taskforge'));      // private code stands at its last update
console.log(`timeline: ${TIMELINE.length} stops, ${cards.length} cards, ${tabs.length} jobs, ${papers.length} papers. All good.`);
