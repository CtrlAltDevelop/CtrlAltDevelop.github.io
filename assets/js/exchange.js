/* The hall of the exchange (#city/exchange): a small market that works, and a red button that breaks it. The market is exchange/desk.js
   (my matching-engine package in a worker), the chart is /exchange-chart/. This file puts the panels together and says what is going on.
   phase: gate (nothing is loaded), loading, open, breaking, down, back (recovering), failed, paused (he went out of the hall). */
import { createDesk } from './exchange/desk.js?v=1';
import { t } from './i18n.js?v=1';
import { el, seg, money, units, orders } from './exchange/ui-kit.js?v=1';
import { toCents } from './exchange/ui-sums.js?v=1';
import { createGate } from './exchange/ui-gate.js?v=1';
import { createHead, createBook } from './exchange/ui-market.js?v=1';
import { createChart } from './exchange/ui-chart.js?v=1';
import { createTicket } from './exchange/ui-ticket.js?v=1';
import { createLists } from './exchange/ui-lists.js?v=1';
import { createRed, createStory } from './exchange/ui-break.js?v=1';
import { createHow } from './exchange/ui-how.js?v=1';
const PAINT = 125;      // ms: the panels change at most eight times a second
const GATHER = 1500;    // ms: fills of a waiting order are told together
const SAID = 6000;
const LOW = matchMedia('(max-height: 560px)');      // a phone on its side: no room under the card for what the owner says, and the card says it too

/* is there a market from an earlier visit? desk-worker.js keeps its log in this folder */
async function knownHere() {
  try { const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('exchange-desk'); for await (const name of dir.keys()) if (name.endsWith('.wal')) return true; } catch (e) { /* no folder, or no files in this browser */ }
  return false;
}
const isNet = (error) => !navigator.onLine || /fetch|network|could not be loaded|^\d{3} for/i.test(error);

export function create(api) {
  const { say, calm } = api, box = el('div', 'ex'), deck = el('div', 'ex-deck'), grid = el('div', 'ex-grid');
  let phase = 'gate', on = false, light = () => {}, ticker = () => {}, replay = false, spent = 0, disk = '', now = {}, before = null, dirty = false, timer = 0, painted = 0;

  const desk = createDesk({ on: hear }), gate = createGate({ open: start, fresh }), head = createHead(), chart = createChart(), book = createBook(), red = createRed(smash);
  const ticket = createTicket({ async send(order) { spent = 0; const result = await desk.order(order); if (result.resting) lists.open('mine'); return { result, spent }; } });
  const lists = createLists({ cancel: (id) => desk.cancel(id) }), how = createHow({ measure: () => desk.measure(), reset: fresh });
  const story = createStory({ calm, back: recover, fresh, leave() { story.hide(); box.classList.remove('is-told'); deck.inert = false; red.button.focus({ preventScroll: true }); } });
  /* a phone shows one part at a time */
  const tabs = seg(t('Parts of the exchange'), [['market', t('Market')], ['trade', t('Trade')], ['break', t('Break it')]], (id) => { box.dataset.show = id; deck.scrollTop = 0; }, 'ex-nav');
  grid.append(head.box, tabs.box, chart.box, book.box, ticket.box, lists.box, red.box); deck.append(grid, how.box); box.append(gate.box, deck, story.box); tabs.set('market'); lists.open('trades'); deck.inert = true;
  const show = (p) => { phase = p; box.dataset.phase = p; };

  /* ---------- what the desk says ---------- */
  function hear(type, d) {
    if (type === 'progress') { if (phase === 'loading') gate.progress(d.total ? d.loaded / d.total : 0); return; }
    if (type === 'status') { status(d); return; }
    if (type === 'candles') { chart.candles(d); return; }
    if (type === 'trades') { lists.trades(d); if (!replay) d.forEach(filled); return; }
    now = { ...now, [type]: d }; if (type === 'stats') replay = false;      // the last word of every commit
    if (type === 'book') ticker(d.last); if (type === 'account') chart.orders(d.orders);
    dirty = true; timer ||= setTimeout(paint, Math.max(0, PAINT - (performance.now() - painted)));
  }
  function paint() {
    timer = 0; painted = performance.now(); if (!dirty || !now.account) return; dirty = false;
    head.price(now.book.last); head.account(now.account); book.show(now.book, now.account.orders); ticket.book(now.book); ticket.account(now.account); lists.account(now.account); how.stats(now.stats);
  }
  function status({ status: s, error, disk: where, why }) {
    if (s === 'open') { replay = true; lists.clear(); disk = how.disk(where, why); if (phase !== 'back') opened(); }
    else if (s === 'down' && error) { before = now.account; show('down'); dark(true); ticket.quiet(); say(''); story.down({ error }); }      // it broke without the red button
    else if (s === 'failed' && phase === 'loading') { show('failed'); chart.stop(); console.warn('The exchange did not open:', error); gate.failed(error, isNet(error)); }
    else if (s === 'loading' && phase === 'open') { show('loading'); }      // the page came back from the Back button's memory
  }

  /* the visitor's own trades: what an order takes at once belongs to its answer, what comes later is told by the owner */
  let got = null;
  function filled({ side, mine, price, qty }) {
    if (!mine) return; if (mine === side) { spent += toCents(price) * +qty; return; }
    if (!got) { got = { buy: 0, sell: 0 }; setTimeout(() => { const { buy, sell } = got; got = null; if (!on || phase !== 'open') return; say([buy && t('Someone took your order: you bought {units}.', { units: units(buy) }), sell && t('Someone took your order: you sold {units}.', { units: units(sell) })].filter(Boolean).join(' '), { ms: SAID }); }, GATHER); }
    got[mine] += +qty;
  }

  /* nothing under the card can be pressed; the focus waits on the hall until the card has its words */
  const rest = () => { if (deck.contains(document.activeElement) && box.parentElement) box.parentElement.focus({ preventScroll: true }); deck.inert = true; };

  /* ---------- opening ---------- */
  async function start() {
    show('loading'); gate.loading(); chart.start();
    try { await desk.open(); } catch (e) { if (phase === 'loading' && desk.status === 'closed') show('paused'); }      // the status event has said why
  }
  function opened() {
    const mine = box.parentElement && box.parentElement.contains(document.activeElement) || document.activeElement === document.body, first = !box.classList.contains('is-open');
    show('open'); gate.hide(); box.classList.add('is-open'); deck.inert = false; if (mine && first) head.h.focus({ preventScroll: true });
    if (first) setTimeout(() => { if (!on || phase !== 'open') return; const open = now.account ? now.account.orders.length : 0; say(open ? t('Welcome back. Your account was read from the log, with {orders} still open.', { orders: orders(open) }) : t('It is a real engine, so be rough. The red button is there to be pressed.'), { ms: SAID }); }, 700);
  }
  async function fresh() {
    story.hide(); dark(false); box.classList.remove('is-open', 'is-told'); rest(); chart.stop(); show('loading'); gate.loading(); chart.start();
    try { await desk.reset(); } catch (e) { console.warn('No new market.', e); }
  }

  /* ---------- the red button ---------- */
  const dark = (yes) => { box.classList.toggle('is-dark', yes); if (yes) { rest(); deck.scrollTop = 0; box.classList.add('is-told'); } if (on) light(yes); };
  async function smash() {
    if (phase !== 'open') return; show('breaking'); ticket.quiet(); say('');
    let crash; try { crash = await desk.crash(); } catch (e) { console.warn('It could not be broken.', e); if (phase === 'breaking') show(desk.status === 'open' ? 'open' : 'down'); return; }
    before = now.account; if (phase !== 'breaking') return; show('down'); dark(true); if (!calm) await new Promise((done) => setTimeout(done, 900));      // first the lights, then the words
    story.down({ ...crash, inPage: disk !== 'file' }); if (on && !LOW.matches) say(t('That was a real crash. Start it again, and compare.'), { ms: SAID });
  }
  async function recover() {
    if (phase !== 'down') return; show('back'); story.starting(); let report;
    try { report = desk.status === 'closed' ? (await desk.open()).recovered : await desk.recover(); } catch (e) { if (phase === 'back') { show('down'); console.warn('It did not come back.', e); story.failed(e.message, isNet(e.message)); } return; }
    if (phase !== 'back') return; show('open'); paint(); ticket.quiet();
    if (!await story.back(report, before)) return;
    dark(false); if (on && !LOW.matches) say(report.same === false ? t('That should not happen. Please tell me about it.') : t('Same fingerprint, same orders. That is why every order goes into the log first.'), { ms: SAID });
  }

  return {
    async show(place, { blackout, price } = {}) {
      on = true; light = blackout || light; ticker = price || ticker; if (box.parentElement !== place) place.append(box);
      if (phase === 'gate') { gate.ask(false); if (await knownHere() && phase === 'gate') gate.ask(true); return; }
      if (phase === 'paused') { box.classList.remove('is-open'); deck.inert = true; start(); return; }
      chart.start(); if (box.classList.contains('is-dark')) light(true);
    },
    /* he goes: the worker ends (everything confirmed is in the log already), and the frame with the chart too */
    hide() {
      on = false; say(''); chart.stop(); if (phase === 'gate' || phase === 'down' || phase === 'breaking') return;
      const told = box.classList.contains('is-told'), wasBack = phase === 'back'; desk.close();
      if (wasBack) { show('down'); story.down({ left: true }); return; }
      if (told) { story.hide(); dark(false); box.classList.remove('is-told'); } show('paused');
    }
  };
}
