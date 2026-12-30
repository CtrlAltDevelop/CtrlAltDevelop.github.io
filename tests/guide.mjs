// The place an answer without one is about: node tests/guide.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window = {}; globalThis.document = { documentElement: { lang: 'en', dir: '' } };
const { findPlace } = await import('../assets/js/guide.js');
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const items = [...page.matchAll(/<article class="pkg pkg--mini"[^>]*data-kind="([^"]+)" data-slug="([^"]+)"(?: data-folder="([^"]+)")?[\s\S]*?class="pkg__name"[^>]*>([^<]+)/g)].map(([, kind, slug, folder, name]) => ({ slug, name: name.trim(), folder: folder || kind }));
assert.equal(items.length, 39);
const is = (question, reply, place) => assert.equal(findPlace(question, reply, items), place, question);

is('Tell me about the ledger service', 'It records transfers.', '#work/ledger-service');
is('What is verdict_bloc?', 'It builds on verdict.', '#work/verdict_bloc');
is('Do you draw charts?', 'Yes, with ohlcv_chart: https://ctrlaltdev.me/ohlcv_chart/.', '#work/ohlcv_chart');
is('Which one is for shops?', 'Business OS, and then the storefront-demo.', '#work/business-os');
is('What is your Flutter experience?', 'He built ohlcv_chart.', '#experience');
is('Tell me about DeltaFX CRM', 'A client portal.', '#experience');
is('Are you available for freelance work?', 'Yes.', '#contact');
is('Which packages?', 'verdict, dpop_client, socket_hub and sse_connect.', '#work/flutter');
is('What did you make?', 'verdict, dpop_client, socket_hub, summa and mdp-outbox.', '#work');
is('What is the weather?', "I don't know. Please email contact@ctrlaltdev.me.", '');
is('?'.repeat(500), 'a'.repeat(20000), '');
console.log('guide ok');
