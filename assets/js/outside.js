/* The words and keys around the city (city.js): the question about the umbrella, the card and the map of the street, the buttons of
   a lift and the wall of a floor. The city is loaded the first time someone goes out, and rests while nobody is there.
   Addresses: #city the street, #city/phone the phone box, #city/exchange the hall of the exchange, #city/<building> its lift,
   #city/<project> the floor of that project.
   The street and its map run from left to right in every language, like a map of a real street: the arrow keys, the dot and the buildings
   always agree. On a page that is read from right to left only the panels change sides. */
import { towersOf, asOf, rowOf, findPlace, BOOTH, HALL } from './towers.js?v=3';
import { hang } from './floor.js?v=2';
import { season } from './season.js?v=1';
import { t, num } from './i18n.js?v=1';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const SHEET = '/assets/css/city.css?v=1', TELL_MS = 200;             // how often others hear where he is
const OUT_MS = 1700;                                             // the room is still seen this long, while he goes through the door
const LIFT = { doors: 420, least: 260, floor: 55, most: 900 };      // ms: the doors, and the way between floors

export function createOutside({ api, all, fav, calm, go, run, rest, fail, room }) {
  const host = $('#city'), next = $('#city-next'), prev = $('#city-prev'), open = $('#city-open'), hear = $('#city-rain'), brolly = $('#city-umbrella'), map = $('#map-road'), dot = $('#map-me'), keys = $('#lift-keys'), doors = $('#lift-doors'), count = $('#lift-count'), wall = $('#floor'), ask = $('#umbrella');
  const LABEL = { home: t('Go inside'), phone: t('Make a call'), tower: t('Go in'), hall: t('Go in') }; let today = towersOf(all), towers = today, day = null, since = {}, city = null, loading = null, on = false, want, at = null, sound = null, raining = false, resting = 0, taken = false, trip = 0;
  const places = [{ id: 'home', name: t('Home') }, ...rowOf(towers), { id: BOOTH.id, name: BOOTH.name }], floorsOf = (q) => (q.floors.length === 1 ? t('1 floor') : t('{n} floors', { n: num(q.floors.length) })), isTower = (q) => TOWER_IDS.has(q.id), TOWER_IDS = new Set(towers.map((q) => q.id));

  /* new cards may have come since the last time */
  function find(id) { today = towersOf(all); towers = asOf(today, day, since); return findPlace(id, towers, today); }

  /* ---------- who wants to know: other visitors pressed, and where he is (never more often than TELL_MS) ---------- */
  const onMove = [], onPeer = [], here = { x: 0, riding: false }, told = { x: -1, riding: false, place: '' }; let telling = 0, toldAt = 0, spot = '';
  function tell() { clearTimeout(telling); telling = 0; toldAt = performance.now(); told.x = here.x; told.riding = here.riding; told.place = spot; for (const f of onMove) f({ ...told }); }
  const moved = () => { if (telling || !onMove.length || Math.abs(here.x - told.x) < 0.0005 && here.riding === told.riding) return; telling = setTimeout(tell, Math.max(0, TELL_MS - (performance.now() - toldAt))); };
  const goneTo = (place) => { if (place !== spot) { spot = place; tell(); } };

  const hooks = {
    near(stop, i, n) {
      const lot = stop.kind === 'tower' && !stop.floors.length; $('#city-n').textContent = lot ? t('Empty lot') : stop.kind === 'tower' ? floorsOf(stop) : stop.kind === 'hall' ? t('Play money') : i ? t('End of the street') : t('Start of the street');
      $('#city-name').textContent = stop.name; $('#city-desc').textContent = lot ? t('No project here has a date this early.') : stop.desc; open.textContent = lot ? t('Not built yet') : LABEL[stop.kind]; open.disabled = lot;
      prev.disabled = i === 0; next.disabled = i === n - 1; $$('.map__b', map).forEach((b) => { if (b.dataset.stop === stop.id) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
    },
    stopped(stop) { $('#city-say').textContent = `${stop.name}. ${$('#city-desc').textContent}`; },      // read out when he stands still, not for every building he passes
    moved(k, riding) { dot.style.left = k * 100 + '%'; dot.classList.toggle('is-riding', riding); here.x = k; here.riding = riding; moved(); },
    peer(id) { for (const f of onPeer) f(id); },
    enter(stop) { go(stop.href); },
    lost() { drop(); fail(); }
  };
  function drop() { city = loading = null; $$('.city__canvas', host).forEach((n) => n.remove()); host.classList.remove('is-ready'); }
  async function load() {
    const ready = $(`link[href="${SHEET}"]`) || new Promise((done, fail) => { const n = document.createElement('link'); n.rel = 'stylesheet'; n.href = SHEET; n.onload = done; n.onerror = () => { n.remove(); fail(new Error('The styles of the city did not load')); }; document.head.append(n); });
    const [{ createCity }, front] = await Promise.all([import('./city.js?v=7'), import('./city-exchange.js?v=1'), ready]); price = front.setPrice; const made = await createCity(host, hooks, { calm, fav, towers: today }); if (day) made.setFloors(towers); if (crowd.length) made.peers(crowd); if (api && api.local) window.__city = made; return made;
  }

  /* ---------- the map: every building at its place on the road; pressing one sends him there ---------- */
  map.dir = 'ltr'; places.forEach((p, i) => {
    const b = document.createElement('button'), pic = document.createElement('i'), name = document.createElement('span'); b.type = 'button'; b.className = 'map__b'; b.dataset.stop = p.id; b.title = t('Key {n}', { n: num(i + 1) }); b.style.setProperty('--tint', `var(--s-${p.tint || 'coral-d'})`); pic.className = 'map__pic'; pic.dataset.look = p.look || p.id; name.textContent = p.name; name.dir = 'auto';
    b.append(pic, name); b.addEventListener('click', () => { if (city) city.visit(i, 'fold'); }); map.append(b);
  });
  function drawMap() {
    places.forEach((p, i) => { const b = $$('.map__b', map)[i], q = isTower(p) ? towers.find((v) => v.id === p.id) : null, lot = q && !q.floors.length; b.style.setProperty('--tall', q ? (lot ? 0.34 : 0.3 + Math.min(18, q.floors.length) / 26) : p === HALL ? 0.44 : 0.36); $('.map__pic', b).dataset.look = lot ? 'lot' : p.look || p.id; b.setAttribute('aria-label', q ? `${p.name}, ${lot ? t('Not built yet') : floorsOf(q)}` : p.name); });
  } drawMap();
  const lay = () => { if (city) $$('.map__b', map).forEach((b, i) => { b.style.left = city.stops[i].x / city.end * 100 + '%'; }); };

  /* ---------- the lift ---------- */
  function panel({ tower, soon }) {
    host.dataset.look = tower.look; host.style.setProperty('--tint', `var(--s-${tower.tint})`); $('#lift-name').textContent = tower.name; $('#lift-desc').textContent = `${soon ? t('{name} is not built yet.', { name: soon }) + ' ' : ''}${floorsOf(tower)}. ${tower.desc}`; const of = [tower.id, ...tower.floors.map((f) => f.slug)].join(); if (keys.dataset.of === of) return; keys.dataset.of = of;
    keys.replaceChildren(...tower.floors.map((f, i) => { const li = document.createElement('li'), a = document.createElement('a'), n = document.createElement('b'), name = document.createElement('span'); a.href = '#city/' + f.slug; a.className = 'lift__key'; n.textContent = num(i + 1); name.textContent = f.name; a.append(n, name); li.append(a); return li; }).reverse());      // the top floor is on top
  }
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  /* the doors close, the numbers run, the doors open on the other side */
  async function travel(from, to, change) {
    const mine = ++trip; if (calm) { change(); return; } const show = (n) => { count.textContent = n < 0 ? 'G' : num(n + 1); }; show(from); doors.classList.add('is-shut'); if (city) city.press(); await wait(LIFT.doors); if (mine !== trip) return;
    const ms = Math.min(LIFT.most, LIFT.least + Math.abs(to - from) * LIFT.floor), began = performance.now(); doors.dataset.way = to > from ? 'up' : 'down'; doors.classList.add('is-moving');
    change(); while (performance.now() - began < ms) { show(Math.round(from + (to - from) * Math.min(1, (performance.now() - began) / ms))); await wait(40); if (mine !== trip) return; }
    show(to); doors.classList.remove('is-moving', 'is-shut');
  }
  /* the phone box: the words of the contact page, so that they are written only once */
  function call() {
    host.dataset.look = BOOTH.look; host.style.setProperty('--tint', `var(--s-${BOOTH.tint})`); const box = $('#booth'); if (box.children.length) return;
    const n = $('#contact .contact').cloneNode(true), old = $('h2', n), h = document.createElement('h3'); $$('.footer, .panel__back', n).forEach((q) => q.remove()); h.tabIndex = -1; h.id = 'booth-name'; h.textContent = old.textContent; old.replaceWith(h); box.append(n);
  }
  /* ---------- the hall of the exchange: this file makes the empty article, exchange.js fills it ---------- */
  const hall = document.createElement('article'); hall.className = 'hall'; hall.id = 'hall'; hall.tabIndex = -1; hall.setAttribute('aria-label', t('Exchange')); doors.before(hall); let desk = null, price = () => {};
  function note(text, retry) { const box = document.createElement('div'), p = document.createElement('p'); box.className = 'hall__note'; p.setAttribute('role', 'status'); p.textContent = text; box.append(p); if (retry) { const b = document.createElement('button'); b.type = 'button'; b.className = 'key key--go'; b.textContent = t('Try again'); b.addEventListener('click', trade); box.append(b); } hall.replaceChildren(box); }
  async function trade() {
    const here = () => on && at && at.tower === HALL; if (!desk) note(t('Opening the exchange...'));
    try {
      const f = desk || await api.feature('exchange'); if (!f) throw new Error('exchange.js did not load'); if (!desk) hall.replaceChildren(); desk = f; if (!here()) return;
      await f.show(hall, { blackout: (yes) => { if (city && here()) city.blackout(!!yes); }, price });
    } catch (e) { console.warn('The exchange did not open.', e); desk = null; note(t('The exchange did not load. Check your connection and try again.'), true); }
  }
  /* he goes: the lights are on again, whatever happened in there */
  function leaveHall() { if (desk) try { desk.hide(); } catch (e) { console.warn('The exchange did not close.', e); } if (city) city.blackout(false, !on); }
  const still = () => { trip++; doors.classList.remove('is-moving', 'is-shut'); };

  function place(p) {
    const inHall = at && at.tower === HALL, out = inHall && (!p || p.tower !== HALL), lot = p && p.lot; if (lot) p = null;      // nothing to go into: he stands in front of it
    host.dataset.place = !p ? 'street' : p.tower === BOOTH ? 'phone' : p.tower === HALL ? 'exchange' : p.floor < 0 ? 'lift' : 'floor'; at = p; if (!p) { city.show(); lay(); if (lot) city.visit(places.findIndex((q) => q.id === want || today.some((v) => v.id === q.id && v.floors.some((f) => f.slug === want)))); }
    if (out) leaveHall(); goneTo(host.dataset.place); if (!p) return;
    if (p.tower === BOOTH) { call(); city.inside(BOOTH.id, -1); return; }
    if (p.tower === HALL) { host.dataset.look = HALL.look; host.style.setProperty('--tint', `var(--s-${HALL.tint})`); city.inside(HALL.id, -1); if (!inHall) trade(); return; }
    panel(p); $$('.lift__key', keys).forEach((a) => a.classList.remove('is-lit')); if (p.floor >= 0) {
      const { tower, floor } = p, f = (i) => tower.floors[i]; $('#floor-n').textContent = num(floor + 1, { minimumIntegerDigits: 2 }); hang(wall, f(floor), run); $('#floor-lift').href = '#city/' + tower.id;
      for (const [id, i, word] of [['#floor-up', floor + 1, t('Floor above')], ['#floor-down', floor - 1, t('Floor below')]]) { const a = $(id); a.hidden = !f(i); if (f(i)) { a.href = '#city/' + f(i).slug; a.setAttribute('aria-label', `${word}: ${f(i).name}`); a.title = f(i).name; } }
    }
    city.inside(p.tower.id, p.floor);
  }
  /* where the keyboard goes in the street: to the date of the time machine, or to the key of this building */
  const curb = () => $('.time-chip:not([hidden]) a', host) || (open.disabled ? prev.disabled ? next : prev : open);
  const lost = () => { const n = document.activeElement; return n === document.body || !n.getClientRects().length; };      // what had the focus is gone
  async function show(id) {
    want = id; on = true; clearTimeout(resting); const fresh = !host.classList.contains('is-ready');
    if (!city) { try { city = await (loading ||= load()); } catch (e) { console.warn('The city is unavailable, showing the list.', e); drop(); if (on) fail(); return; } if (!on) return; }
    city.umbrella(taken); const p = find(want), was = at; host.classList.add('is-ready');
    if (!fresh && p && was && p.tower.id === was.tower.id && p.floor !== was.floor) { const a = $(`.lift__key[href="#city/${want}"]`, keys); if (a) a.classList.add('is-lit'); await travel(was.floor, p.floor, () => { if (on && want === id) { place(p); (p.floor >= 0 ? $('.floor__name', wall) : $('#lift-name')).focus({ preventScroll: true }); } }); }
    else { still(); place(p); if (p && !fresh || lost() && !document.documentElement.classList.contains('first')) (at !== p || !p ? curb() : $(p.tower === BOOTH ? '#booth-name' : p.tower === HALL ? '#hall' : p.floor < 0 ? '#lift-name' : '.floor__name')).focus({ preventScroll: true }); }
    clearTimeout(resting); resting = setTimeout(() => rest(true), calm ? 0 : OUT_MS);
  }
  function hide() { if (!on) return; on = false; if (at && at.tower === HALL) leaveHall(); at = null; goneTo(''); still(); clearTimeout(resting); rest(false); hush(); if (city) city.hide(); host.classList.remove('is-ready'); }
  function hush() { raining = false; hear.setAttribute('aria-pressed', 'false'); if (sound) sound.stop(); }

  function words() { const s = season(); $('#umbrella-q').textContent = t(s.ask); $('[data-umbrella="yes"]', ask).textContent = t(s.yes); brolly.textContent = t(s.key); $('[data-umbrella="no"]', ask).textContent = t(s.no); hear.textContent = t(s.hear); } words();

  /* ---------- the question at the door ---------- */
  let answer = null, crowd = []; const carry = (yes) => { taken = yes; brolly.setAttribute('aria-pressed', String(yes)); room.umbrella(yes); if (city) city.umbrella(yes); };
  $$('[data-umbrella]', ask).forEach((b) => b.addEventListener('click', () => { const then = answer; answer = null; ask.close(); carry(b.dataset.umbrella === 'yes'); if (then) then(true); }));
  ask.addEventListener('close', () => { const then = answer; answer = null; if (then) then(false); });      // Escape: he stays at home
  ask.addEventListener('click', (e) => { if (e.target === ask) ask.close(); });
  brolly.addEventListener('click', () => carry(!taken));

  prev.addEventListener('click', () => city && city.step(-1)); next.addEventListener('click', () => city && city.step(1)); open.addEventListener('click', () => city && city.enter());
  hear.addEventListener('click', async () => { if (raining) return hush(); raining = true; hear.setAttribute('aria-pressed', 'true'); sound ||= await import('./rain.js?v=2'); if (raining) sound.start(season().sound); });
  addEventListener('keyup', (e) => { if (city) city.key(e.key, false); });
  return {
    gesture(pose) { if (city) city.gesture(pose); },
    /* builds the city before anyone goes out; the tour calls it while he talks about something else */
    warm() { if (!city) (loading ||= load()).catch(() => { loading = null; }); },
    show, hide, theme() { if (city) city.theme(); }, season() { hush(); words(); if (city) city.theme(); }, step(dir) { if (city && !at) { city.step(dir); return true; } return false; },
    /* the other visitors (city-people.js), and who wants to hear that one was pressed */
    peers(list) { crowd = list; if (city) city.peers(list); }, onPeer(f) { onPeer.push(f); },
    /* f({ x, riding, place }): x from 0 to 1; place is street, lift, floor, phone or exchange, or empty when he is not in the city */
    onMove(f) { onMove.push(f); },
    /* the street on another day, 'YYYY-MM-DD', and since when there is each project, by its slug. at(null) is today */
    at(date, days) {
      if (date && !/^\d{4}-\d\d-\d\d$/.test(date)) { console.warn('Not a day:', date); return; } day = date || null; since = day ? { ...days } : {}; const p = find(want); drawMap(); if (!city) return; city.setFloors(towers);
      if (on && at && isTower(at.tower)) { still(); place(p); }
    },
    /* asks about the umbrella; done(true) when he goes, done(false) when he stays */
    question(done) { answer = done; ask.showModal(); }, home() { carry(false); },
    /* one step out: from a floor to its lift, from the lift to the street */
    back(id) { const p = find(id); return !p ? null : p.floor < 0 ? '#city' : '#city/' + p.tower.id; },
    /* true when the key was for the city */
    key(e) {
      if (!city) return false; const press = e.target.closest('button, a');
      if (at) { const a = at.floor >= 0 && { ArrowRight: '#floor-up', ArrowLeft: '#floor-down' }[e.key]; if (a && !$(a).hidden) { go($(a).getAttribute('href')); return true; } return false; }
      if (e.key === 'Enter' && !press) { city.enter(); return true; } if (/^[1-9]$/.test(e.key) && +e.key <= places.length) { city.visit(+e.key - 1); return true; } return city.key(e.key, true);
    }
  };
}
