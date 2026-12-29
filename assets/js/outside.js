/* The words and keys around the city (city.js): the question about the umbrella, the card and the map of the street, the buttons of
   a lift and the wall of a floor. The city is loaded the first time someone goes out, and rests while nobody is there.
   Addresses: #city the street, #city/phone the phone box, #city/<building> its lift, #city/<project> the floor of that project. */
import { towersOf, BOOTH } from './towers.js?v=2';
import { hang } from './floor.js?v=1';
import { season } from './season.js?v=1';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const OUT_MS = 1700;                                             // the room is still seen this long, while he goes through the door
const LIFT = { doors: 420, least: 260, floor: 55, most: 900 };      // ms: the doors, and the way between floors

export function createOutside({ all, fav, calm, go, run, rest, fail, room }) {
  const host = $('#city'), next = $('#city-next'), prev = $('#city-prev'), open = $('#city-open'), hear = $('#city-rain'), brolly = $('#city-umbrella'), map = $('#map-road'), dot = $('#map-me'), keys = $('#lift-keys'), doors = $('#lift-doors'), count = $('#lift-count'), wall = $('#floor'), ask = $('#umbrella');
  const LABEL = { home: 'Go inside', phone: 'Make a call', tower: 'Go in' }; let towers = towersOf(all), city = null, loading = null, on = false, want, at = null, sound = null, raining = false, resting = 0, taken = false, trip = 0;
  const places = [{ id: 'home', name: 'Home' }, ...towers, { id: 'phone', name: 'Phone box' }], floorsOf = (t) => `${t.floors.length} floors`;

  /* where an address is: { tower, floor }, floor -1 for the lift; null for the street */
  function find(id) { towers = towersOf(all); if (id === BOOTH.id) return { tower: BOOTH, floor: -1 }; for (const tower of towers) { if (tower.id === id) return { tower, floor: -1 }; const floor = tower.floors.findIndex((f) => f.slug === id); if (floor >= 0) return { tower, floor }; } return null; }

  const hooks = {
    near(stop, i, n) {
      $('#city-n').textContent = stop.kind === 'tower' ? floorsOf(stop) : i ? 'End of the street' : 'Start of the street'; $('#city-name').textContent = stop.name; $('#city-desc').textContent = stop.desc; open.textContent = LABEL[stop.kind];
      prev.disabled = i === 0; next.disabled = i === n - 1; $$('.map__b', map).forEach((b) => { if (b.dataset.stop === stop.id) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); });
    },
    stopped(stop) { $('#city-say').textContent = `${stop.name}. ${stop.desc}`; },      // read out when he stands still, not for every building he passes
    moved(k, riding) { dot.style.left = k * 100 + '%'; dot.classList.toggle('is-riding', riding); },
    enter(stop) { go(stop.href); },
    lost() { drop(); fail(); }
  };
  function drop() { city = loading = null; $$('.city__canvas', host).forEach((n) => n.remove()); host.classList.remove('is-ready'); }
  async function load() { const { createCity } = await import('./city.js?v=5'); return createCity(host, hooks, { calm, fav, towers }); }

  /* ---------- the map: every building at its place on the road; pressing one sends him there ---------- */
  places.forEach((p, i) => {
    const b = document.createElement('button'), pic = document.createElement('i'), name = document.createElement('span'); b.type = 'button'; b.className = 'map__b'; b.dataset.stop = p.id; b.title = `Key ${i + 1}`; b.style.setProperty('--tint', `var(--s-${p.tint || 'coral-d'})`); b.style.setProperty('--tall', p.floors ? 0.3 + Math.min(18, p.floors.length) / 26 : 0.36); pic.className = 'map__pic'; pic.dataset.look = p.look || p.id; name.textContent = p.name;
    b.append(pic, name); b.setAttribute('aria-label', p.floors ? `${p.name}, ${floorsOf(p)}` : p.name); b.addEventListener('click', () => { if (city) city.visit(i, 'fold'); }); map.append(b);
  });
  const lay = () => { if (city) $$('.map__b', map).forEach((b, i) => { b.style.left = city.stops[i].x / city.end * 100 + '%'; }); };

  /* ---------- the lift ---------- */
  function panel({ tower }) {
    host.dataset.look = tower.look; host.style.setProperty('--tint', `var(--s-${tower.tint})`); if (keys.dataset.of === tower.id && keys.children.length === tower.floors.length) return; keys.dataset.of = tower.id;
    $('#lift-name').textContent = tower.name; $('#lift-desc').textContent = `${floorsOf(tower)}. ${tower.desc}`;
    keys.replaceChildren(...tower.floors.map((f, i) => { const li = document.createElement('li'), a = document.createElement('a'), n = document.createElement('b'), t = document.createElement('span'); a.href = '#city/' + f.slug; a.className = 'lift__key'; n.textContent = i + 1; t.textContent = f.name; a.append(n, t); li.append(a); return li; }).reverse());      // the top floor is on top
  }
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  /* the doors close, the numbers run, the doors open on the other side */
  async function travel(from, to, change) {
    const mine = ++trip; if (calm) { change(); return; } const show = (n) => { count.textContent = n < 0 ? 'G' : n + 1; }; show(from); doors.classList.add('is-shut'); if (city) city.press(); await wait(LIFT.doors); if (mine !== trip) return;
    const ms = Math.min(LIFT.most, LIFT.least + Math.abs(to - from) * LIFT.floor), began = performance.now(); doors.dataset.way = to > from ? 'up' : 'down'; doors.classList.add('is-moving');
    change(); while (performance.now() - began < ms) { show(Math.round(from + (to - from) * Math.min(1, (performance.now() - began) / ms))); await wait(40); if (mine !== trip) return; }
    show(to); doors.classList.remove('is-moving', 'is-shut');
  }
  /* the phone box: the words of the contact page, so that they are written only once */
  function call() {
    host.dataset.look = BOOTH.look; host.style.setProperty('--tint', `var(--s-${BOOTH.tint})`); const box = $('#booth'); if (box.children.length) return;
    const n = $('#contact .contact').cloneNode(true), old = $('h2', n), h = document.createElement('h3'); $$('.footer, .panel__back', n).forEach((q) => q.remove()); h.tabIndex = -1; h.id = 'booth-name'; h.textContent = old.textContent; old.replaceWith(h); box.append(n);
  }
  const still = () => { trip++; doors.classList.remove('is-moving', 'is-shut'); };

  function place(p) {
    host.dataset.place = !p ? 'street' : p.tower === BOOTH ? 'phone' : p.floor < 0 ? 'lift' : 'floor'; at = p; if (!p) { city.show(); lay(); return; }
    if (p.tower === BOOTH) { call(); city.inside(BOOTH.id, -1); return; }
    panel(p); $$('.lift__key', keys).forEach((a) => a.classList.remove('is-lit')); if (p.floor >= 0) {
      const { tower, floor } = p, f = (i) => tower.floors[i]; $('#floor-n').textContent = String(floor + 1).padStart(2, '0'); hang(wall, f(floor), run); $('#floor-lift').href = '#city/' + tower.id;
      for (const [id, i, word] of [['#floor-up', floor + 1, 'Floor above'], ['#floor-down', floor - 1, 'Floor below']]) { const a = $(id); a.hidden = !f(i); if (f(i)) { a.href = '#city/' + f(i).slug; a.setAttribute('aria-label', `${word}: ${f(i).name}`); a.title = f(i).name; } }
    }
    city.inside(p.tower.id, p.floor);
  }
  async function show(id) {
    want = id; on = true; clearTimeout(resting); const fresh = !host.classList.contains('is-ready');
    if (!city) { try { city = await (loading ||= load()); } catch (e) { console.warn('The city is unavailable, showing the list.', e); drop(); if (on) fail(); return; } if (!on) return; }
    city.umbrella(taken); const p = find(want), was = at; host.classList.add('is-ready');
    if (!fresh && p && was && p.tower.id === was.tower.id && p.floor !== was.floor) { const a = $(`.lift__key[href="#city/${want}"]`, keys); if (a) a.classList.add('is-lit'); await travel(was.floor, p.floor, () => { if (on && want === id) { place(p); if (p.floor >= 0) $('.floor__name', wall).focus({ preventScroll: true }); } }); }
    else { still(); place(p); if (p && !fresh) $(p.tower === BOOTH ? '#booth-name' : p.floor < 0 ? '#lift-name' : '.floor__name').focus({ preventScroll: true }); }
    clearTimeout(resting); resting = setTimeout(() => rest(true), calm ? 0 : OUT_MS);
  }
  function hide() { if (!on) return; on = false; at = null; still(); clearTimeout(resting); rest(false); hush(); if (city) city.hide(); host.classList.remove('is-ready'); }
  function hush() { raining = false; hear.setAttribute('aria-pressed', 'false'); if (sound) sound.stop(); }

  function words() { const s = season(); $('#umbrella-q').textContent = s.ask; $('[data-umbrella="yes"]', ask).textContent = s.yes; brolly.textContent = s.key; $('[data-umbrella="no"]', ask).textContent = s.no; hear.textContent = s.hear; } words();

  /* ---------- the question at the door ---------- */
  let answer = null; const carry = (yes) => { taken = yes; brolly.setAttribute('aria-pressed', String(yes)); room.umbrella(yes); if (city) city.umbrella(yes); };
  $$('[data-umbrella]', ask).forEach((b) => b.addEventListener('click', () => { const then = answer; answer = null; ask.close(); carry(b.dataset.umbrella === 'yes'); if (then) then(true); }));
  ask.addEventListener('close', () => { const then = answer; answer = null; if (then) then(false); });      // Escape: he stays at home
  ask.addEventListener('click', (e) => { if (e.target === ask) ask.close(); });
  brolly.addEventListener('click', () => carry(!taken));

  prev.addEventListener('click', () => city && city.step(-1)); next.addEventListener('click', () => city && city.step(1)); open.addEventListener('click', () => city && city.enter());
  hear.addEventListener('click', async () => { if (raining) return hush(); raining = true; hear.setAttribute('aria-pressed', 'true'); sound ||= await import('./rain.js?v=2'); if (raining) sound.start(season().sound); });
  addEventListener('keyup', (e) => { if (city) city.key(e.key, false); });
  return {
    show, hide, theme() { if (city) city.theme(); }, season() { hush(); words(); if (city) city.theme(); }, step(dir) { if (city && !at) { city.step(dir); return true; } return false; },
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
