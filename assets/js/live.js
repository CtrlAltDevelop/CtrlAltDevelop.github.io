/* The other visitors in the street: who is here, small gestures and a game of DuoPlay together. The server is worker/city.
   Only numbers and ids travel: where you stand, which gesture, and which of the names below you got. There is no free text.
   The line is open while the visitor is in the city and looks at the page, and it can be switched off for good. */
import { t, num, lang } from './i18n.js?v=1';
import { season } from './season.js?v=1';
const KEY = 'city-line', SEND_MS = 500, SAY_MS = 4000, LINE_MS = 6000, PING_MS = 45_000, ASK_MS = 45_000, AWAY_MS = 60_000, STABLE_MS = 10_000, RETRY = { first: 1500, most: 60_000 }, MOST = 24;
const IDLE = 4001, REFUSED = [4002, 4008];      // what the server says when it closes the line (worker/city/index.js)

/* the server sends a number from 0 to 47; keep the length the same as NAMES in worker/city/rules.js */
export const NAMES = [t('Quiet Kite'), t('Warm Teapot'), t('Little Lantern'), t('Brave Button'), t('Sleepy Comet'), t('Happy Pebble'), t('Curious Compass'), t('Gentle Drum'), t('Bright Marble'), t('Calm Canoe'), t('Merry Mitten'), t('Swift Feather'),
  t('Clever Pencil'), t('Shiny Whistle'), t('Kind Acorn'), t('Jolly Balloon'), t('Silver Spoon'), t('Tiny Tractor'), t('Golden Pear'), t('Velvet Cushion'), t('Lucky Domino'), t('Early Muffin'), t('Paper Boat'), t('Wooden Whale'),
  t('Round Pumpkin'), t('Soft Slipper'), t('Blue Bicycle'), t('Red Umbrella'), t('Green Bottle'), t('Striped Sock'), t('Snowy Pine'), t('Sunny Window'), t('Misty Island'), t('Windy Harbour'), t('Mellow Cello'), t('Humble Hammer'),
  t('Dancing Kettle'), t('Singing Radio'), t('Flying Carpet'), t('Rolling Pin'), t('Wandering Suitcase'), t('Patient Turtle'), t('Honest Clock'), t('Cosy Blanket'), t('Crisp Apple'), t('Fancy Teacup'), t('Magic Marker'), t('Polite Penguin')];
const TINTS = ['lav', 'coral', 'cyan', 'peach', 'yellow', 'cactus', 'violet'];      // the --s-* colours a figure can have (city-people.js); as many as TINTS in rules.js
/* the second gesture is whatever the season leaves lying around */
const THROW = {
  winter: { key: t('Snowball'), say: t('Snowball!'), to: (name) => t('{name} throws a snowball at you.', { name }) }, autumn: { key: t('Leaves'), say: t('Leaves!'), to: (name) => t('{name} throws leaves at you.', { name }) },
  spring: { key: t('Petals'), say: t('Petals!'), to: (name) => t('{name} throws petals at you.', { name }) }, summer: { key: t('Water balloon'), say: t('Splash!'), to: (name) => t('{name} throws a water balloon at you.', { name }) }
};
const gestures = () => [
  { key: t('Wave'), say: t('Hello!'), to: (name) => t('{name} waves at you.', { name }) }, THROW[season().id] || THROW.winter,
  { key: t('Coffee'), say: t('Coffee?'), to: (name) => t('{name} brings you a coffee.', { name }) }, { key: t('Music'), say: t('La la la'), to: (name) => t('{name} hums you a tune.', { name }) }
];

const WAVE_GAP_MS = 2000, TOLD_GAP_MS = 10_000, QUIET_MS = 5 * 60_000;      // nobody can pester: gestures, news of the same person, and questions after a no

/* ---------- what may come in ---------- */
const ID = /^[a-z0-9]{8}$/, CODE = /^6[2-9A-G][2-9A-HJKMNP-Z]{4}$/;      // a DuoPlay room for Four in a row, online (duoplay/room.js)
const isId = (v) => typeof v === 'string' && ID.test(v), below = (v, n) => Number.isInteger(v) && v >= 0 && v < n, isX = (v) => typeof v === 'number' && v >= 0 && v <= 1, list = (v) => (Array.isArray(v) ? v.slice(0, 2 * MOST) : []);
const spot = ([x, riding, out, take]) => (isX(x) && below(riding, 2) && below(out, 2) && below(take, 2) ? { x, riding: !!riding, out: !!out, take: !!take } : null);
/* a person as the server writes him down, or null */
export function person(p) { if (!Array.isArray(p) || !isId(p[0]) || !below(p[1], NAMES.length) || !below(p[2], TINTS.length)) return null; const at = spot(p.slice(3)); return at && { id: p[0], name: NAMES[p[1]], tint: TINTS[p[2]], say: '', ...at }; }
export const isCode = (v) => typeof v === 'string' && CODE.test(v);
export const pause = (tries, luck = Math.random()) => Math.min(RETRY.most, RETRY.first * 2 ** Math.max(0, tries - 1)) * (0.7 + luck * 0.6);

const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const key = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };

export function create(api) {
  const meta = document.querySelector('meta[name="city-endpoint"]'), url = (meta && meta.content.trim()) || (api.local ? 'ws://localhost:8788' : ''), host = document.querySelector('#city'), street = host && host.querySelector('.on-street'), bag = document.querySelector('#city-umbrella');
  if (!url || !street) return {};
  const people = new Map(), refused = new Set(); let waved = 0, quietTill = 0; const me = { id: '', name: '', x: 0, riding: false }; let wanted = true, away = false, resting = false, ws = null, up = false, opened = 0, tries = 0, retry = 0, ping = 0, heard = true, told = '', telling = 0, awayTimer = 0, ask = null, askTimer = 0, lineTimer = 0, back = null;
  try { wanted = localStorage.getItem(KEY) !== 'off'; } catch (e) { /* private mode: it stays on */ }
  const outside = () => api.outside || {}, onStreet = () => host.dataset.place === 'street', playing = () => !!document.querySelector('#runner.is-full'), near = () => [...people.values()].filter((p) => p.out);

  /* ---------- the box in the street ---------- */
  const box = el('section', 'crowd'), head = key('', 'crowd__head', () => { untouched = false; fold(!box.classList.contains('is-open')); }), dot = el('i', 'crowd__dot'), count = el('span'), body = el('div', 'crowd__body'), note = el('p', 'crowd__note'), who = el('ul', 'crowd__who'), row = el('div', 'crowd__row'), power = key('', 'crowd__key', () => turn(!wanted)), card = el('div', 'crowd__card'), line = el('p', 'crowd__line');
  box.setAttribute('aria-label', t('Other visitors')); body.id = 'crowd-body'; head.setAttribute('aria-controls', body.id); dot.setAttribute('aria-hidden', 'true'); who.setAttribute('aria-label', t('Who is in the street')); row.setAttribute('role', 'group'); row.setAttribute('aria-label', t('Gestures')); line.setAttribute('role', 'status'); card.hidden = true; card.setAttribute('role', 'group'); card.tabIndex = -1;
  head.append(dot, count); body.append(note, who, row, power); box.append(head, card, line, body); street.append(box);
  function fold(open) { box.classList.toggle('is-open', open); head.setAttribute('aria-expanded', String(open)); body.hidden = !open; }
  let untouched = !api.small.matches; fold(untouched);      // open to be read, and out of the way at his first steps, unless the visitor pressed it himself
  function tellMe(text) { clearTimeout(lineTimer); line.textContent = text; if (text) lineTimer = setTimeout(() => { line.textContent = ''; }, LINE_MS); }
  function status() {
    const n = near().length, inside = people.size - n;
    if (!wanted) return [t('Other visitors are off'), t('Nobody sees you here and you see nobody.')];
    if (resting) return [t('The line is resting'), t('You stood still for a while. Walk on and it comes back.')];
    if (!up) return tries > 1 ? [t('No line to the others'), t('The street works without them. It tries again by itself.')] : [t('Looking who is here'), ''];
    const you = t('Others see only where you stand and a made-up name. You are {name}.', { name: me.name });
    if (n) return [n === 1 ? t('1 other here') : t('{n} others here', { n: num(n) }), you];
    return inside ? [inside === 1 ? t('1 other is in a building') : t('{n} others are in the buildings', { n: num(inside) }), you] : [t('You have the street to yourself'), t('Stay a while, somebody may walk by.') + ' ' + you];
  }
  let shown = null;
  function paint() {
    const [title, text] = status(), here = near(), names = here.map((p) => p.id).join(); count.textContent = title; note.textContent = text; box.dataset.line = !wanted ? 'off' : up && !resting ? 'on' : 'wait';
    const alone = !up || !here.length; if (alone && row.contains(document.activeElement)) head.focus({ preventScroll: true }); row.hidden = alone; power.textContent = wanted ? t('Switch other visitors off') : t('Switch other visitors on');
    if (names !== shown) {      // only when somebody comes or goes, so that the focus stays on a name
      const had = document.activeElement && document.activeElement.dataset.peer; shown = names;
      who.replaceChildren(...here.map((p) => { const li = el('li'), b = key(p.name, 'crowd__name', () => meet(p.id)); b.dataset.peer = p.id; b.style.setProperty('--tint', `var(--s-${p.tint})`); li.append(b); return li; })); who.hidden = !here.length;
      if (had && document.activeElement === document.body) (who.querySelector(`[data-peer="${had}"]`) || head).focus({ preventScroll: true });
    }
    if (outside().peers) outside().peers(up ? here.map(({ id, x, riding, tint, take, name, say }) => ({ id, x, riding, tint, take: take ? season().take : '', name, say })) : []);
  }
  function hands() { row.replaceChildren(...gestures().map((g, i) => key(g.key, 'crowd__key', () => gesture(i, '')))); }
  hands(); new MutationObserver(hands).observe(api.root, { attributes: true, attributeFilter: ['data-season'] });
  function gesture(i, to) { if (Date.now() - waved < WAVE_GAP_MS || !send(['g', i, to])) return; waved = Date.now();      // the server drops a faster one
    const p = people.get(to); tellMe(p ? t('For {name}: {what}', { name: p.name, what: gestures()[i].say }) : t('You: {what}', { what: gestures()[i].say })); }

  /* ---------- the card: somebody was pressed, or somebody asks. One at a time ---------- */
  function shut(text = '') { clearTimeout(askTimer); const inside = card.contains(document.activeElement); ask = null; card.hidden = true; card.replaceChildren(); if (inside) (back && back.isConnected ? back : head).focus({ preventScroll: true }); back = null; if (text) tellMe(text); }
  function show(kind, p, text, keys, focus) {
    if (!back && focus) back = document.activeElement; clearTimeout(askTimer); ask = { kind, id: p.id }; const h = el('p', 'crowd__title', p.name), acts = el('div', 'crowd__row'); acts.append(...keys); card.setAttribute('aria-label', p.name);
    card.replaceChildren(h, ...(text ? [el('p', 'crowd__note', text)] : []), acts); card.hidden = false; if (focus) keys[0].focus({ preventScroll: true });
  }
  const LINKS = t('DuoPlay links your two browsers directly, so each can learn the network address of the other.');
  function meet(id) {
    const p = people.get(id); if (!p || !up || (ask && ask.kind !== 'meet')) return;
    show('meet', p, '', [key(t('Wave'), 'key', () => { shut(); gesture(0, id); }), key(t('Play a game'), 'key key--go', () => invite(id)), key(t('Close'), 'key', () => shut())], true);
  }
  function invite(id) {
    const p = people.get(id); if (!p) return shut(t('They have left.')); if (!send(['i', id])) return shut();
    show('asked', p, t('Asked for a round of Four in a row. Waiting for an answer.') + ' ' + LINKS, [key(t('Take it back'), 'key', () => { send(['d', id]); shut(); })], true);
    askTimer = setTimeout(() => { send(['d', id]); shut(t('No answer from {name}.', { name: p.name })); }, ASK_MS);
  }
  function invited(id) {
    const p = people.get(id); if (!p || ask && ask.kind !== 'meet' || !onStreet() || playing() || refused.has(id) || Date.now() < quietTill) { send(['d', id]); return; }
    const no = () => { refused.add(id); quietTill = Date.now() + QUIET_MS; send(['d', id]); shut(); }; shut();      // a no is a no: the same person does not ask again, and for a while nobody does
    show('invited', p, t('Wants to play Four in a row with you.') + ' ' + LINKS, [key(t('Play'), 'key key--go', () => { if (send(['a', id])) ask = { kind: 'accepted', id }; else shut(); }), key(t('No, thanks'), 'key', no)], false);
    const aloud = document.querySelector('#city-say'); if (aloud) aloud.textContent = t('{name} wants to play a game with you.', { name: p.name });      // read out; the focus stays where it is
    askTimer = setTimeout(() => { send(['d', id]); shut(); }, ASK_MS);
  }
  /* the one who asked keeps the room open, the other joins it: the two addresses DuoPlay itself uses */
  function play(id, code, isHost) {
    if (!ask || ask.id !== id || ask.kind !== (isHost ? 'asked' : 'accepted') || !isCode(code)) { console.warn('A game nobody asked for.'); return; }
    try { if (lang !== 'fa' && !localStorage.getItem('lang')) localStorage.setItem('lang', 'en'); } catch (e) { /* DuoPlay then opens in Persian, with a key for English */ }
    shut(); api.run('DuoPlay', location.origin + '/duoplay/' + (isHost ? `#host=${code}&game=four` : `?room=${code}`));
  }
  card.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; e.stopPropagation(); card.querySelector('button:last-child').click(); });

  /* ---------- the line ---------- */
  function send(m) { if (!up || ws.readyState !== WebSocket.OPEN) { if (m[0] !== 'd' && m[0] !== 'm') tellMe(t('No line to the others')); return false; } ws.send(JSON.stringify(m)); return true; }
  /* where he stands: at once, then at most twice a second, and nothing at all while nobody could see it */
  function tell() {
    if (!up || !people.size || telling) return; const m = ['m', Math.round(me.x * 1000) / 1000, me.riding ? 1 : 0, onStreet() ? 1 : 0, bag && bag.getAttribute('aria-pressed') === 'true' ? 1 : 0], text = m.join(); if (text === told || !send(m)) return;
    told = text; telling = setTimeout(() => { telling = 0; tell(); }, SEND_MS);
  }
  const TAKES = {
    hi([id, name, , others]) { if (!isId(id) || !below(name, NAMES.length)) throw new Error('hi'); up = true; me.id = id; me.name = NAMES[name]; told = ''; people.clear(); list(others).map(person).filter(Boolean).forEach((p) => people.set(p.id, p)); },
    u([joined, moved, left, said]) {
      list(joined).map(person).forEach((p) => { if (p && p.id !== me.id && people.size < MOST) people.set(p.id, p); });
      list(moved).forEach((m) => { const p = Array.isArray(m) && people.get(m[0]), at = p && spot(m.slice(1)); if (at) people.set(p.id, { ...p, ...at }); });
      list(left).forEach((id) => { people.delete(id); if (ask && ask.id === id) shut(t('They have left.')); });
      list(said).forEach((g) => { if (Array.isArray(g) && below(g[1], 4)) heardOf(g[0], g[1], g[2]); });
    },
    i([id]) { if (isId(id)) invited(id); }, p([id, code, isHost]) { play(id, code, isHost === 1); },
    n([id]) { if (ask && ask.id === id && (ask.kind === 'asked' || ask.kind === 'accepted')) shut(t('Not now. Maybe later.')); }, x([id]) { if (ask && ask.id === id && ask.kind !== 'meet') shut(t('They took the question back.')); }
  };
  function heardOf(id, i, to) {
    const p = people.get(id); if (!p) return; const g = gestures()[i], mark = {}; people.set(id, { ...p, say: g.say, mark }); if (to === me.id && !(Date.now() - p.told < TOLD_GAP_MS)) { people.set(id, { ...people.get(id), told: Date.now() }); tellMe(g.to(p.name)); }
    setTimeout(() => { const q = people.get(id); if (q && q.mark === mark) { people.set(id, { ...q, say: '', mark: null }); paint(); } }, SAY_MS);
  }
  function hear({ data }) {
    heard = true; if (data === 'pong') return;
    try { const [kind, ...rest] = JSON.parse(data); if (!Object.hasOwn(TAKES, kind)) throw new Error(String(kind)); TAKES[kind](rest); } catch (e) { console.warn('The street said something I do not understand.', e); return; }
    paint(); tell();
  }
  function connect() {
    clearTimeout(retry); retry = 0; let line; try { line = new WebSocket(url); } catch (e) { console.warn('The street has a wrong address.', e); tries = 9; paint(); return; }
    ws = line; opened = 0; line.onopen = () => { opened = Date.now(); heard = true; }; line.onmessage = (e) => { if (ws === line) hear(e); };
    const ended = (code) => { if (ws !== line) return; lost(); if (code === IDLE) { resting = true; tries = 0; } else { tries = REFUSED.includes(code) ? 9 : opened && Date.now() - opened > STABLE_MS ? 1 : tries + 1; if (want()) retry = setTimeout(refresh, pause(tries)); } paint(); };
    line.onclose = (e) => ended(e.code);
    clearInterval(ping); ping = setInterval(() => { if (!up) return; if (!heard) { line.close(); ended(0); return; } heard = false; line.send('ping'); }, PING_MS);      // no answer to the last one: the line is dead, and its close event may take long
  }
  function lost() { clearInterval(ping); clearTimeout(telling); telling = 0; ws = null; up = false; people.clear(); if (ask) shut(); }
  function hangUp() { clearTimeout(retry); retry = 0; const line = ws; if (line) { lost(); line.close(1000); } tries = 0; }
  const want = () => wanted && !away && !resting && api.state.view === 'city';
  function refresh() { if (!want()) hangUp(); else if (!ws) connect(); paint(); }
  function turn(on) { wanted = on; resting = false; try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'off'); } catch (e) { /* private mode: until the page is closed */ } refresh(); }
  const wake = () => { if (resting) { resting = false; refresh(); } };

  const road = document.querySelector('#map-me'), first = Math.min(1, Math.max(0, parseFloat(road && road.style.left) / 100 || 0)); me.x = first;      // where he stood before this file was loaded
  if (outside().onMove) outside().onMove(({ x, riding }) => { if (Number.isFinite(x)) me.x = Math.min(1, Math.max(0, x)); if (untouched && Math.abs(me.x - first) > 0.004 && !box.matches(':hover, :focus-within')) { untouched = false; fold(false); } me.riding = !!riding; wake(); tell(); });
  if (outside().onPeer) outside().onPeer(meet);
  new MutationObserver(() => { if (!onStreet() && ask) { if (ask.kind !== 'meet') send(['d', ask.id]); shut(); } wake(); tell(); }).observe(host, { attributes: true, attributeFilter: ['data-place'] });
  if (bag) new MutationObserver(tell).observe(bag, { attributes: true, attributeFilter: ['aria-pressed'] });
  api.onGo(() => refresh());
  document.addEventListener('visibilitychange', () => { clearTimeout(awayTimer); if (document.hidden) awayTimer = setTimeout(() => { away = true; refresh(); }, AWAY_MS); else { away = false; wake(); refresh(); } });
  addEventListener('pagehide', hangUp); addEventListener('pageshow', (e) => { if (e.persisted) refresh(); });
  refresh();
  return { people };
}
