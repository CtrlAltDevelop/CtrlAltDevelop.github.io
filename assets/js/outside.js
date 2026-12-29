/* The words and keys around the city (city.js): the card of the building he stands at, the districts, the sound of the rain.
   The city is loaded the first time someone goes out, and rests while nobody is there. */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ORDER = ['product', 'project', 'python', 'flutter', 'personal'];
const OUT_MS = 1700;      // the room is still seen this long, while the camera goes through the window

export function createOutside({ all, folders, fav, calm, go, rest, fail }) {
  const host = $('#city'), next = $('#city-next'), prev = $('#city-prev'), open = $('#city-open'), hear = $('#city-rain'), streets = ORDER.map((id) => folders.find((f) => f.id === id)).filter(Boolean);
  const LABEL = { home: 'Go inside', phone: 'Make a call', shop: 'Go in' }; let city = null, loading = null, on = false, want, sound = null, raining = false, resting = 0;

  const hooks = {
    near(stop, i, n) {
      const f = folders.find((x) => x.id === stop.folder); $('#city-n').textContent = f ? f.name : i ? 'End of the street' : 'Start of the street'; $('#city-name').textContent = stop.name; $('#city-desc').textContent = stop.desc; open.textContent = LABEL[stop.kind];
      prev.disabled = i === 0; next.disabled = i === n - 1; $$('[data-district]', host).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.district === stop.folder)));
    },
    stopped(stop) { $('#city-say').textContent = `${stop.name}. ${stop.desc}`; },      // read out when he stands still, not for every building he passes
    enter(stop) { go(stop.href); },
    lost() { drop(); fail(); }
  };
  function drop() { city = loading = null; $$('.city__canvas', host).forEach((n) => n.remove()); host.classList.remove('is-ready'); }
  async function load() {
    const { createCity } = await import('./city.js?v=1');
    return createCity(host, hooks, { calm, fav, folders: streets, items: all.map(({ slug, name, desc, folder, cover }) => ({ slug, name, desc, folder, cover })) });
  }
  async function show(id) {
    want = id; on = true; clearTimeout(resting);
    if (!city) { try { city = await (loading ||= load()); } catch (e) { console.warn('The city is unavailable, showing the list.', e); drop(); if (on) fail(); return; } if (!on) return; }
    host.classList.add('is-ready'); city.show(want); resting = setTimeout(() => rest(true), calm ? 0 : OUT_MS);
  }
  function hide() { if (!on) return; on = false; clearTimeout(resting); rest(false); hush(); if (city) city.hide(); }
  function hush() { raining = false; hear.setAttribute('aria-pressed', 'false'); if (sound) sound.stop(); }

  streets.forEach((f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'seg__b'; b.dataset.district = f.id; b.textContent = f.short; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => city && city.jump(f.id)); $('#city-streets').append(b); });
  prev.addEventListener('click', () => city && city.step(-1)); next.addEventListener('click', () => city && city.step(1)); open.addEventListener('click', () => city && city.enter());
  hear.addEventListener('click', async () => { if (raining) return hush(); raining = true; hear.setAttribute('aria-pressed', 'true'); sound ||= await import('./rain.js?v=1'); if (raining) sound.start(); });
  addEventListener('keyup', (e) => { if (city) city.key(e.key, false); });
  return {
    show, hide, theme() { if (city) city.theme(); }, step(dir) { if (city) city.step(dir); return true; },
    /* true when the key was for the city */
    key(e) { if (!city) return false; if (e.key === 'Enter' && !e.target.closest('button, a')) { city.enter(); return true; } return city.key(e.key, true); }
  };
}
