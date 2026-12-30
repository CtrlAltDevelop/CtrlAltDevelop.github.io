/* The one-minute tour, for someone hiring who has sixty seconds. The page goes from address to address and he explains in subtitles
   (say.js). Without the city the same facts are shown in the room or the list.
     on      the strip at the bottom of the window holds the subtitle and the keys; everything else moves up, so nothing is covered
     aside   the visitor touched the page: it is his again, and the strip only offers to continue
     end     the card with what to do next
   ?tour=record#tour hides the keys and the cursor, for recording the screen; scripts/record-tour.mjs does it by itself. */
import { t, num, rtl } from './i18n.js?v=1';
const $ = (s, el = document) => el.querySelector(s);
const TOTAL = 60;                     // seconds; the stops share them by their weight
const SEEN = 3;                       // a view that came late still stays this long
const GIVE_UP = 15000, POLL = 60;     // ms: how long a view may take to appear, how often it is looked for
const SETTLE = 80;                    // ms: a press reaches what it was meant for before the strip makes room
const RESUME = '/assets/Mohammad-Zarif-Resume.pdf';

const UPRIGHT = matchMedia('(max-width: 820px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 9/10)');      // same rule as in home.css
const press = (s) => { const n = $(s); if (n) n.click(); };
/* the result itself, where a small panel shows only the top of the page */
function job(name) { press(`[data-tabs="job"] [data-org="${name}"]`); const panel = $('#experience .panel'), now = $('#experience [role="tabpanel"]:not([hidden])'), bar = $('#experience .tabs'); if (!now) return; const down = now.getBoundingClientRect().top - panel.getBoundingClientRect().top; if (down > panel.clientHeight / 2) panel.scrollTop += down - bar.offsetHeight; }
/* the stops. hello: the whole room is too small on an upright screen, and not there in the list; the first page says his name instead.
   secs is a weight, near to the seconds it gets. act: once its view is there; the market is 9 MB, so only a recording opens it unasked. Every fact is in index.html */
export function stopsFor({ city, exchange, hello }) {
  const both = [
    { hash: hello ? '#welcome' : '#home', secs: 7.5, name: t('Who I am'), line: t('Hi, I’m Mohammad. I build trading apps in Flutter, and the Python services behind them. Nine years of writing software so far.') },
    { hash: '#experience', secs: 7.5, name: t('Seven days to two hours'), line: t('At Alpha Niro, one analytics job took seven days. I rebuilt the pipeline, and it finished in two hours.'), act: () => job('Alpha Niro') },
    { hash: '#work/btcb', secs: 7.5, name: t('BTCB Exchange'), line: t('This is BTCB Exchange. One Flutter app for spot, futures and OTC trading, shipped on Google Play in nine languages.') },
    { hash: '#developer', secs: 7, name: t('Published packages'), line: t('You can read my code: {n} packages, {dart} on pub.dev and {python} on PyPI, each with its own tests.', { n: num(22), dart: num(18), python: num(4) }) }
  ];
  const chart = { secs: 7, name: 'ohlcv_chart', line: t('This one is ohlcv_chart: trading charts drawn in pure Flutter, with {n} drawing tools.', { n: num(29) }) };
  const reach = { secs: 7, name: t('How to reach me'), line: t('I’m available for remote freelance and contract work. Send me a short brief with your goals and timeline.') };
  if (!city) return [...both,
    { ...chart, hash: '#work/ohlcv_chart' },
    { hash: '#approach', secs: 7.5, name: t('How I work'), line: t('I keep changes small, and tests run on every pull request. Reviewers get a build they can try.') },
    { hash: '#work/matching-engine', secs: 8, name: 'matching-engine', line: t('My matching engine writes every order to a log. After a restart it replays the log and gets the same order book back.') },
    { ...reach, hash: '#contact' }];
  return [...both,
    { hash: '#city', place: 'street', secs: 8, name: t('The street'), line: t('Outside, each tower is one kind of work, and each floor is one project.'), act: () => press('#map-road [data-stop="flutter"]') },
    { ...chart, hash: '#city/ohlcv_chart', place: 'floor' },
    ...(exchange ? [{ hash: '#city/exchange', place: 'exchange', secs: 8.5, name: t('The exchange'), line: t('This exchange runs my matching engine in your browser, with play money. You can crash it, and it recovers from its log.'), act: (record) => { if (record) press('#hall .key--go'); } }] : []),
    { ...reach, hash: '#city/phone', place: 'phone' }];
}
/* the seconds of each stop, so that any list of them takes the same minute */
export const share = (stops) => { const all = stops.reduce((sum, s) => sum + s.secs, 0); return stops.map((s) => ({ ...s, secs: s.secs * TOTAL / all })); };

const ICON = { back: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', play: 'M8 5.500v13l10.500-6.500z', pause: 'M8.500 6v12M15.500 6v12', close: 'M6 6l12 12M18 6L6 18' };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
function iconKey(icon, label, fn) {
  const b = el('button', 'key key--icon'), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = document.createElementNS(svg.namespaceURI, 'path'); b.type = 'button';
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.append(path); b.append(svg); b.addEventListener('click', fn);
  b.show = (i, text) => { path.setAttribute('d', ICON[i]); b.dataset.icon = i; b.setAttribute('aria-label', text); }; b.show(icon, label); return b;
}
const wordKey = (text, cls, fn) => { const b = el('button', 'key ' + cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };

export function create(api) {
  const { calm, root } = api, say = (line) => api.say(line, { lead: true }), record = new URLSearchParams(location.search).get('tour') === 'record', city = $('#city');
  let mode = 'off', list = [], cur = 0, at = 0, playing = false, ready = false, noCity = false, noHall = false, turn = 0, raf = 0, prev = 0, own = false, touched = false, opener = null, ears = null, card = null;

  /* ---------- the strip ---------- */
  const bar = el('section', 'tour'), keys = el('div', 'tour__keys'), road = el('ol', 'tour__road'), rest = el('div', 'tour__rest'); bar.setAttribute('aria-label', t('One-minute tour')); bar.hidden = true;
  const back = iconKey('back', t('Previous stop'), () => to(cur - 1)), play = iconKey('pause', t('Pause'), () => run(!playing)), next = iconKey('next', t('Next stop'), () => onward()), shut = iconKey('close', t('Close the tour'), () => close());
  const on = wordKey(t('Continue the tour'), 'key--go', () => resume()); shut.classList.add('tour__close'); play.hidden = calm; keys.append(back, play, next); rest.append(el('p', '', t('Look around. The tour waits for you.')), on); bar.append(road, keys, rest, shut); document.body.append(bar);
  const lead = () => (calm ? next : play);      // where the focus lives while he talks

  /* ---------- which stops there are: the city needs 3D, and its exchange may be missing ---------- */
  const hasCity = () => !noCity && !root.classList.contains('flat') && (!api.world || root.classList.contains('room3d'));
  function plan() {
    const fresh = share(stopsFor({ city: hasCity(), exchange: !noHall && !!$('#map-road [data-stop="exchange"]'), hello: UPRIGHT.matches || root.classList.contains('flat') })); if (fresh.length === list.length && fresh.every((s, i) => s.hash === list[i].hash)) return;
    list = fresh; road.replaceChildren(...list.map((s, i) => { const li = el('li'), b = el('button', 'tour__seg'); b.type = 'button'; b.setAttribute('aria-label', t('Stop {n}: {name}', { n: num(i + 1), name: s.name })); b.title = s.name; b.addEventListener('click', () => to(i)); li.append(b); return li; }));
  }
  const fill = (i, k) => road.children[i].firstChild.style.setProperty('--k', k);
  function paint() {
    [...road.children].forEach((li, i) => { fill(i, i < cur || calm && i === cur ? 1 : 0); if (i === cur) li.firstChild.setAttribute('aria-current', 'step'); else li.firstChild.removeAttribute('aria-current'); });
    back.disabled = cur === 0; bar.classList.toggle('is-late', !ready);
  }
  const look = (m) => { mode = m; root.classList.toggle('touring', m === 'on' || m === 'aside'); root.classList.toggle('tour-aside', m === 'aside'); root.classList.toggle('tour-record', record && m !== 'off'); root.classList.toggle('tour-end', m === 'end'); bar.hidden = m === 'off' || m === 'end'; };

  /* ---------- going from stop to stop ---------- */
  const place = () => city.classList.contains('is-ready') && city.dataset.place;
  const failed = (s) => s.place === 'exchange' && !!$('.hall__note button');      // it says that it did not load, and offers to try again
  const there = (s) => (s.place ? place() === s.place && (s.place !== 'exchange' || !!$('#hall > :not(.hall__note)')) : !!api.world || root.classList.contains('flat'));
  async function shown(s, mine) { for (let ms = 0; ms < GIVE_UP; ms += POLL) { if (mine !== turn || failed(s)) return false; if (there(s)) return true; await new Promise((done) => setTimeout(done, POLL)); } return false; }
  /* one entry in the history for the whole tour. go() without a push also skips the question at the door: here he is the one who leads */
  function address(hash, push) { own = true; history[push ? 'pushState' : 'replaceState'](null, '', hash); root.classList.remove('first'); api.go(hash, { push: false, focus: false }); own = false; }
  function hold() { const f = document.activeElement; if (record) f.blur(); else if (mode === 'on' && !bar.contains(f)) lead().focus({ preventScroll: true }); }
  async function to(i, push) {
    look('on'); plan(); cur = Math.max(0, Math.min(list.length - 1, i)); at = 0; ready = touched = false; const s = list[cur], mine = ++turn; paint();
    address(s.hash, push); say(s.line); hold(); if (cur >= 2) warm();
    if (!await shown(s, mine)) { if (mine === turn) lost(s); return; }
    ready = true; bar.classList.remove('is-late'); if (s.act) s.act(record); hold();
  }
  /* its view never came. Without the city the tour goes on indoors */
  function lost(s) { console.warn('The tour skips', s.hash); if (s.place === 'exchange') noHall = true; else if (s.place) noCity = true; else { onward(); return; } to(cur); }
  const onward = () => (cur < list.length - 1 ? to(cur + 1) : finish());
  /* the city takes a moment the first time, so it is built while he talks about something else */
  function warm() { if (!hasCity()) return; if (api.outside.warm) api.outside.warm(); if (list.some((s) => s.place === 'exchange')) api.feature('exchange').then((f) => { if (!f) noHall = true; }); }

  function run(on) { playing = on && !calm; play.show(playing ? 'pause' : 'play', playing ? t('Pause') : t('Play')); bar.classList.toggle('is-paused', !playing); cancelAnimationFrame(raf); prev = 0; if (playing) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (mode !== 'on' || !playing) return; const { secs } = list[cur], dt = prev ? (now - prev) / 1000 : 0; prev = now;
    at = ready ? at + dt : Math.min(at + dt, Math.max(at, secs - SEEN)); fill(cur, Math.min(1, at / secs)); raf = requestAnimationFrame(tick); if (at >= secs) onward();
  }

  /* ---------- the visitor ---------- */
  function aside() { if (mode !== 'on') return; turn++; run(false); say(''); look('aside'); dispatchEvent(new Event('resize')); }
  function resume() { const push = location.hash !== list[cur].hash; run(true); to(cur, push); lead().focus({ preventScroll: true }); }
  function key(e) {
    if (mode !== 'on') return; if (e.ctrlKey || e.metaKey || e.altKey) { if (/^Key[KD]$/.test(e.code)) aside(); return; }
    const control = e.target.closest('button, a, input, textarea, select, summary'), mine = bar.contains(e.target), ahead = rtl ? 'ArrowLeft' : 'ArrowRight';
    const act = { Escape: () => close(), [ahead]: onward, [rtl ? 'ArrowRight' : 'ArrowLeft']: () => to(cur - 1), ' ': control ? null : () => (calm ? onward() : run(!playing)) }[e.key];
    if (act) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) act(); } else if (!mine && !/^(Tab|Shift|Control|Alt|Meta|CapsLock|F\d+)$/.test(e.key)) aside();
  }
  function listen() {
    ears = new AbortController(); const on = (type, fn, more) => addEventListener(type, fn, { capture: true, signal: ears.signal, ...more }), outer = (e) => mode === 'on' && e.isTrusted && !bar.contains(e.target);
    on('keydown', key); document.addEventListener('visibilitychange', () => { prev = 0; }, { signal: ears.signal }); if (record) return;
    on('pointerdown', (e) => { if (outer(e)) { touched = true; run(false); } }); for (const type of ['pointerup', 'pointercancel']) on(type, (e) => { if (outer(e)) setTimeout(aside, SETTLE); }); on('wheel', (e) => { if (outer(e)) aside(); }, { passive: true });
  }
  /* another address that is not from here: the city failed, or the visitor went somewhere (the browser's own Back, a link) */
  api.onGo((view, item) => {
    if (own || mode !== 'on') return; const s = list[cur]; if ('#' + view + (item ? '/' + item : '') === s.hash) return;
    if (s.place && !ready && !touched && view === 'work') { turn++; noCity = true; setTimeout(() => to(cur)); } else aside();
  });

  /* ---------- the end ---------- */
  function stop() { turn++; run(false); say(''); if (ears) ears.abort(); ears = null; }
  /* the page has its whole window again, at the address where the tour stood */
  function settle(led) { if (led) address(location.hash, false); else dispatchEvent(new Event('resize')); }
  function refocus() {
    const from = opener; opener = null; if (from && from.isConnected && from !== document.body) from.focus({ preventScroll: true });
    if (document.activeElement !== from || from === document.body) { const h = [...document.querySelectorAll('.view.is-on [tabindex="-1"]')].find((n) => n.getClientRects().length) || $('#back'); h.focus({ preventScroll: true }); }
  }
  function close() { const led = mode === 'on'; stop(); look('off'); settle(led); refocus(); }
  function finish() { stop(); look('end'); settle(true); if (!card) document.body.append(card = build()); card.showModal(); if (record) document.activeElement.blur(); }
  function build() {
    const d = el('dialog', 'tour-card'), h = el('h2', '', record ? 'Mohammad Zarif' : t('That was the minute.')), acts = el('div', 'actions'), mail = $('a[href^="mailto:"]').getAttribute('href').split('?')[0]; h.id = 'tour-card-h'; d.setAttribute('aria-labelledby', h.id);
    if (record) { d.append(h, el('p', '', t('Senior Flutter, Dart and Python developer')), el('p', 'tour-card__site', location.hostname === 'localhost' ? 'ctrlaltdev.me' : location.hostname), el('p', '', mail.slice(7))); return d; }
    const link = (text, href, cls) => { const a = el('a', 'key ' + cls, text); a.href = href; return a; }, leave = (then) => () => { done = then; d.close(); }; let done = null;
    const cv = link(t('Download résumé'), RESUME, 'key--go'); cv.download = '';
    acts.append(cv, link(t('Email me'), mail, ''), wordKey(t('Look around'), '', leave(() => api.go('#home'))), wordKey(t('Watch again'), '', leave(start)));
    d.append(h, el('p', '', t('Take the résumé, write to me, or stay and look around.')), acts); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { const then = done; done = null; look('off'); if (then) then(); else refocus(); }); return d;
  }

  function start() {
    if (mode === 'on') return; if (mode === 'aside') { resume(); return; } opener ||= document.activeElement;
    listen(); run(true); to(0, location.hash !== '#tour');
  }
  return { start, close, get mode() { return mode; } };
}
