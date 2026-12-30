/* The street outside the window. Every kind of work is a building with its own face, and every project is a floor of it, with its
   name between the windows (towers.js). Nothing is written here twice: names and pictures come from the cards of the page.
   city.js moves through it; city-weather.js makes it wet; inside.js is what waits behind the doors.
   A building can be raised again while the street stands: that is how the street of another day is shown (setFloors). */
import * as THREE from './vendor/three.module.min.js';
import { createWeather, createStreet, createGlow } from './city-weather.js?v=2';
import { dressStreet } from './city-season.js?v=2';
import { createPower } from './city-power.js?v=1';
import { exchangeFront } from './city-exchange.js?v=1';
import { buildLot, LOT } from './city-lot.js?v=1';
import { rowOf, HALL } from './towers.js?v=3';
import { season } from './season.js?v=1';
import { t, num, paintFont } from './i18n.js?v=1';

const FRONT = -1.3, DEPTH = 2.6, ALLEY = 2.4, SEEN = 17;      // where the walls stand, the gap between two buildings, and how far to each side things are drawn
const BOX_GAP = 3.6;                                             // from the last building to the phone box, so that they do not touch on the map of a phone
const BASE = 3.75, STOREY = 0.44;                                // the entrance with its screen, and one floor above it
const PICTURE = { near: 9, w: 480, h: 300, secs: 4 };            // the screen over a door changes pictures while he is this near
const RISE = { least: 0.5, k: 2.6 };                              // a building that grows: metres per second at least, and the part of the way in a second
const UMBRELLAS = ['coral', 'cyan', 'yellow', 'violet', 'lav', 'peach', 'cactus', 'coral'];

/* the same name always gives the same building */
function dice(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

const tallOf = (n) => (n ? BASE + n * STOREY + 0.2 : LOT);
/* where everything stands: home, the buildings one after another, the phone box. The places are those of today, whatever day is shown */
export function plan(towers) {
  const stops = [{ id: 'home', kind: 'home', name: t('Home'), desc: t('The warm room, one floor up.'), href: '#home', tint: 'coral-d', x: 0, w: 3.4, h: 5.6 }]; let x = 1.7;
  for (const q of rowOf(towers)) { const hall = q === HALL; x += ALLEY; stops.push({ ...q, kind: hall ? 'hall' : 'tower', href: '#city/' + q.id, x: x + q.w / 2, h: hall ? 5 : tallOf(q.floors.length) }); x += q.w; }
  stops.push({ id: 'phone', kind: 'phone', name: t('Phone box'), desc: t('It is dry in there, and it calls me directly.'), href: '#city/phone', tint: 'coral', x: x + BOX_GAP, w: 1.3, h: 2.4 });
  return { stops, end: x + BOX_GAP };
}

export function buildCity({ light, stops, end, small, wake }) {
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim();
  const now = season(), AIR = now.air[light ? 'light' : 'dark'], scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);      // root is what the street mirrors
  scene.fog = new THREE.Fog(AIR, 11, 34); scene.background = new THREE.Color(AIR);
  const tones = new THREE.DataTexture(new Uint8Array([150, 176, 212, 255]), 4, 1, THREE.RedFormat); tones.minFilter = tones.magFilter = THREE.NearestFilter; tones.needsUpdate = true;
  scene.add(new THREE.AmbientLight('#FFFFFF', light ? 0.9 : 0.45)); const sun = new THREE.DirectionalLight('#FFFFFF', light ? 2.4 : 2.1); sun.position.set(-0.5, 0.9, 1); scene.add(sun);

  const kept = new Set(), keep = (m) => { kept.add(m); return m; };      // materials that several buildings share
  const mats = new Map(), mat = (color) => { if (!mats.has(color)) mats.set(color, keep(new THREE.MeshToonMaterial({ color, gradientMap: tones }))); return mats.get(color); };
  const plains = new Map(), plain = (color) => { if (!plains.has(color)) plains.set(color, keep(new THREE.MeshBasicMaterial({ color }))); return plains.get(color); };
  const put = (geometry, m, parent, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geometry, typeof m === 'string' ? mat(m) : m); n.position.set(x, y, z); parent.add(n); return n; };
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), ball = (r) => new THREE.SphereGeometry(r, 14, 10);
  const glow = createGlow(), shine = (parent, color, size, x, y, z, strength = 0.5) => { if (light) return null; const s = glow(color, size, strength); keep(s.material); s.position.set(x, y, z); parent.add(s); return s; };
  function drawn(w, h, draw, px) { const n = document.createElement('canvas'); n.width = px; n.height = Math.round(px * h / w); draw(n.getContext('2d'), n.width, n.height); const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const mixed = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const near = [];      // [x, reach, object]: only what is beside him is drawn
  const local = (g, x, reach = 0) => { near.push([x, reach, g]); return g; };
  const power = createPower({ light, edges: stops.slice(1).map((s) => (s.kind === 'phone' ? s.x - 1.6 : s.x - s.w / 2 - ALLEY / 2)) });

  /* a sign: the name as large as it fits */
  const sign = (text, w, h, ink, paper) => drawn(w, h, (g, W, H) => { g.fillStyle = paper; g.fillRect(0, 0, W, H); let size = H * 0.56; g.font = `700 ${size}px ${paintFont()}`; const long = g.measureText(text).width, most = W * 0.88; if (long > most) { size *= most / long; g.font = `700 ${size}px ${paintFont()}`; } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * 0.53); }, 512);
  const stripes = (color) => drawn(1, 0.3, (g, W, H) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? c('pale') : color; g.fillRect(i * W / 9, 0, W / 9 + 1, H); } }, 256);
  const awnings = {}, awning = (n) => (awnings[n] ||= keep(new THREE.MeshBasicMaterial({ map: stripes(c(n)), userData: { power: 'wall' } })));
  const LIT = light ? [c('page'), c('pale'), c('sky')] : [c('yellow'), c('peach'), c('honey')], DARK = light ? mixed(c('furn-d'), c('cyan'), 0.35) : c('screen');
  const warm = keep(new THREE.MeshBasicMaterial({ map: drawn(1, 1, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, light ? c('page') : c('yellow')); r.addColorStop(1, light ? c('page-d') : c('peach')); g.fillStyle = r; g.fillRect(0, 0, W, H); g.fillStyle = light ? c('furn') : '#8A5A5E'; for (let i = 0; i < 5; i++) { const h = H * (0.16 + (i * 7 % 4) * 0.06); g.fillRect(W * (0.08 + i * 0.18), H - h, W * 0.12, h); } g.fillRect(0, H * 0.52, W, H * 0.025); for (let i = 0; i < 6; i++) g.fillRect(W * (0.06 + i * 0.155), H * (0.38 + i % 2 * 0.05), W * 0.08, H * (0.14 - i % 2 * 0.05)); }, 128) }));
  const pane = new THREE.PlaneGeometry(0.3, 0.42), hue = new THREE.Color(), spot = new THREE.Matrix4();
  function windows(parent, spots, roll) {
    if (!spots.length) return; const m = new THREE.InstancedMesh(pane, new THREE.MeshBasicMaterial(), spots.length);
    spots.forEach(([x, y, z], i) => { m.setMatrixAt(i, spot.makeTranslation(x, y, z)); m.setColorAt(i, hue.set(roll() < (light ? 0.25 : 0.42) ? LIT[Math.floor(roll() * LIT.length)] : DARK)); }); parent.add(m);
  }

  /* ---------- home: the window he looked out of, with the lamp still on ---------- */
  function home(stop, g) {
    const roll = dice(stop.id), { w, h } = stop, tint = c('yellow'), wall = c('coral-d'), trim = mixed(wall, light ? '#FFFFFF' : c('lav'), 0.22), deep = mixed(wall, c('black'), light ? 0.25 : 0.45), z = FRONT; stop.door = 0;
    put(box(w, h, DEPTH), wall, g, 0, h / 2, z - DEPTH / 2); put(box(w, 1.72, 0.04), deep, g, 0, 0.86, z + 0.01); put(box(w + 0.08, 0.12, DEPTH + 0.12), trim, g, 0, h, z - DEPTH / 2); put(box(w + 0.02, 0.06, 0.1), trim, g, 0, 1.76, z + 0.03);
    put(box(0.66, 1.42, 0.05), tint, g, 0, 0.71, z + 0.05); put(new THREE.PlaneGeometry(0.4, 0.62), warm, g, 0, 0.98, z + 0.08); put(box(0.9, 0.05, 0.3), trim, g, 0, 0.025, z + 0.16);
    for (const x of [-1.1, 1.1]) { put(box(0.74, 0.94, 0.04), trim, g, x, 1, z + 0.03); put(new THREE.PlaneGeometry(0.64, 0.84), warm, g, x, 1, z + 0.056); }
    canopy(g, w - 0.1, 0, 1.6, z, 'yellow'); board(g, stop.name, w - 0.4, 2.06, z, c('yellow'));
    put(box(1.16, 1.3, 0.06), c('furn'), g, 0, 3.2, z + 0.02); put(new THREE.PlaneGeometry(1, 1.14), warm, g, 0, 3.2, z + 0.06); put(box(0.04, 1.14, 0.02), plain(c('furn')), g, 0, 3.2, z + 0.07); put(box(1, 0.04, 0.02), plain(c('furn')), g, 0, 3.2, z + 0.07); put(box(1.3, 0.07, 0.2), c('furn-l'), g, 0, 2.55, z + 0.1); shine(g, c('yellow'), 3, 0, 3.2, z + 0.4, 0.16);
    const spots = []; for (let y = 4.36; y < h - 0.3; y += 0.66) for (let i = 0; i < 5; i++) spots.push([(i - 2) * 0.58, y, z + 0.012]); windows(g, spots, roll);
    put(rod(0.34, 0.34, 0.6), c('honey'), g, 0.8, h + 0.66, z - 0.9); put(new THREE.ConeGeometry(0.4, 0.28, 12), c('furn-d'), g, 0.8, h + 1.1, z - 0.9); dress.roof(stop, g, g);
  }
  function canopy(g, w, x, y, z, tint) { const m = awning(tint), t = mat(c(tint)), roof = put(box(w, 0.035, 0.62), [t, t, m, t, m, t], g, x, y, z + 0.3); roof.rotation.x = 0.36; }
  function board(g, text, w, y, z, ink) { put(box(w + 0.06, 0.46, 0.07), c('black'), g, 0, y, z + 0.05); put(new THREE.PlaneGeometry(w, 0.4), new THREE.MeshBasicMaterial({ map: sign(text, w, 0.4, light ? c('page-ink') : ink, light ? c('page') : c('black')) }), g, 0, y, z + 0.09); shine(g, ink, 3, 0, y, z + 0.35, 0.2); }

  /* ---------- a building: the same entrance, then a floor for every project, then its own shape ---------- */
  const moving = [];      // (time) => ... : lights, smoke and dishes; each building takes its own (raise)
  const dress = dressStreet(now.id, { THREE, c, light, put, group, local, root, box, rod, ball, plain, mixed, shine, end, small, moving, FRONT, DEPTH });
  const LOOK = {
    /* a slim phone of glass; a paper plane turns on the roof */
    glass: { wall: () => mixed(c(light ? 'furn-l' : 'furn'), c('cyan'), 0.22), lit: ['cyan', 'pale', 'sky'],
      top(g, { w, h }, z) {
        const tall = h - 2.5, y = 2.5 + tall / 2; for (const x of [-w / 2 - 0.02, w / 2 + 0.02]) put(rod(0.12, 0.12, tall, 14), c('black'), g, x, y, z + 0.02); put(rod(0.12, 0.12, w, 14).rotateZ(Math.PI / 2), c('black'), g, 0, h, z + 0.02); for (const x of [-w / 2, w / 2]) put(ball(0.125), c('black'), g, x, h, z + 0.02); put(box(1, 0.16, 0.08), c('black'), g, 0, h - 0.16, z + 0.06); put(ball(0.035), plain(c('cyan')), g, 0.3, h - 0.16, z + 0.11);
        put(rod(0.02, 0.03, 0.9, 8), c('pale'), g, 0, h + 0.5, z - 0.7); const plane = group(g, 0, h + 1.15, z - 0.7), wing = (p, col) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); put(q, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }), plane); };
        wing([0.7, 0, 0, -0.55, 0.14, 0.42, -0.42, 0.06, 0], c('pale')); wing([0.7, 0, 0, -0.55, 0.14, -0.42, -0.42, 0.06, 0], c('cyan')); wing([0.7, 0, 0, -0.42, 0.06, 0, -0.38, -0.2, 0], c('lav')); moving.push((t) => { plane.rotation.y = t * 0.5; plane.position.y = h + 1.15 + Math.sin(t * 1.6) * 0.06; });
      } },
    /* a server cabinet: lamps that blink on every unit, a dish that searches the sky */
    racks: { wall: () => mixed(c(light ? 'furn' : 'furn-d'), c('coral'), 0.1), lit: ['yellow', 'peach', 'honey'],
      top(g, { w, h, floors }, z) {
        for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) put(box(0.2, h - 2.5, 0.12), c('black'), g, x, 2.5 + (h - 2.5) / 2, z + 0.03);
        const n = floors.length * 5, leds = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.055, 0.055), new THREE.MeshBasicMaterial(), n), tones2 = ['cyan', 'yellow', 'coral', 'cactus'].map((k) => new THREE.Color(c(k))), off = new THREE.Color(c('black')); for (let i = 0; i < n; i++) { leds.setMatrixAt(i, spot.makeTranslation(w / 2 - 0.86 + i % 5 * 0.12, BASE + (Math.floor(i / 5) + 0.5) * STOREY, z + 0.03)); leds.setColorAt(i, off); } g.add(leds);
        let beat = -1; moving.push((t) => { const b = Math.floor(t * 4); if (b === beat) return; beat = b; for (let i = 0; i < n; i++) leds.setColorAt(i, (i * 7 + b * (i % 3 + 1)) % 5 < 3 ? tones2[i % 4] : off); leds.instanceColor.needsUpdate = true; });
        const dish = group(g, -1.1, h + 0.75, z - 0.9); put(rod(0.04, 0.06, 0.8, 8), c('black'), g, -1.1, h + 0.4, z - 0.9); const cup = put(new THREE.SphereGeometry(0.6, 20, 8, 0, Math.PI * 2, 0, 0.95), new THREE.MeshToonMaterial({ color: c('pale'), gradientMap: tones, side: THREE.DoubleSide }), dish, 0, 0.1, 0); cup.rotation.x = 2.1; put(ball(0.05), plain(c('coral')), dish, 0, 0.05, 0.42); moving.push((t) => { dish.rotation.y = Math.sin(t * 0.3) * 0.9; });
        put(rod(0.015, 0.03, 1.7, 6), c('black'), g, 1.3, h + 0.85, z - 0.8); const tip = put(ball(0.06), plain(c('coral')), g, 1.3, h + 1.72, z - 0.8); moving.push((t) => { tip.visible = t % 1.6 < 0.9; });
      } },
    /* a brick workshop: a long pipe winds up its face, the chimneys smoke */
    works: { wall: () => mixed(c('coral-d'), c('violet'), light ? 0.35 : 0.55), lit: ['yellow', 'peach', 'honey'], brick: true,
      top(g, { w, h }, z) {
        const r = w / 2, pts = [[-r - 0.35, 0.1], [-r - 0.35, 3.5], [-r + 0.2, 3.72], [r - 0.2, 3.72], [r + 0.32, 3.95], [r + 0.32, h - 0.2], [r + 0.1, h + 0.35], [0.6, h + 0.4], [0.35, h + 0.8]].map(([x, y]) => new THREE.Vector3(x, y, z + 0.16)); put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12), 120, 0.1, 10), c('lav'), g);
        for (const [x, y] of [[-r - 0.35, 1.3], [r + 0.32, 4.6]]) { put(rod(0.14, 0.14, 0.12, 14), c('yellow'), g, x, y, z + 0.16); const wheel = put(new THREE.TorusGeometry(0.15, 0.025, 8, 18), c('coral'), g, x, y, z + 0.34); moving.push((t) => { wheel.rotation.z = t * 0.6; }); }
        const puffs = []; for (const [x, tall] of [[-1.3, 1.5], [-0.65, 1.1]]) { put(rod(0.17, 0.23, tall, 14), c('coral-d'), g, x, h + tall / 2, z - 0.8); put(rod(0.2, 0.2, 0.12, 14), c('pale'), g, x, h + tall, z - 0.8); for (let i = 0; i < 3; i++) { const n = put(ball(0.2), new THREE.MeshBasicMaterial({ color: light ? '#FFFFFF' : c('lav'), transparent: true, depthWrite: false, userData: { power: 'wall' } }), g, x, h + tall, z - 0.8); puffs.push([n, x, h + tall, i / 3 + x]); } }
        moving.push((t) => { for (const [n, x, y, from] of puffs) { const k = ((t * 0.22 + from) % 1 + 1) % 1; n.position.set(x + k * 0.7, y + 0.1 + k * 1.5, z - 0.8); n.scale.setScalar(0.5 + k * 1.3); n.material.opacity = 0.45 * (1 - k) * Math.min(1, k * 6); } });
      } },
    /* a small house with a pitched roof, flower boxes and a tree full of lights */
    house: { wall: () => mixed(c('peach'), c('furn'), light ? 0.25 : 0.6), lit: ['yellow', 'peach', 'honey'],
      top(g, { w, h }, z, foot) {      // what stands on the ground stays there while the house grows
        const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.3, 0); s.lineTo(0, 1.7); s.lineTo(w / 2 + 0.3, 0); s.lineTo(-w / 2 - 0.3, 0); put(new THREE.ExtrudeGeometry(s, { depth: DEPTH + 0.3, bevelEnabled: false }), c('coral-d'), g, 0, h, z - DEPTH - 0.12); put(new THREE.CircleGeometry(0.36, 28), plain(c('furn')), g, 0, h + 0.62, z + 0.2); put(new THREE.CircleGeometry(0.29, 28), warm, g, 0, h + 0.62, z + 0.21); put(box(0.4, 0.9, 0.4), c('coral'), g, 1.1, h + 1.1, z - 0.9);
        const tree = group(foot, w / 2 + 0.75, 0, z + 0.5); put(rod(0.08, 0.13, 2, 10), c('honey'), tree, 0, 1, 0); dress.big(tree); const lamps = [[-0.5, 2.1, 'yellow'], [-0.1, 2.5, 'coral'], [0.35, 2.2, 'cyan'], [0.1, 3, 'yellow'], [0.5, 2.7, 'peach'], [-0.4, 2.8, 'violet']].map(([a, b, n]) => put(ball(0.05), plain(c(n)), tree, a, b, now.id === 'winter' ? (3.5 - b) * 0.42 : 0.62)); moving.push((t) => lamps.forEach((n, i) => { n.scale.setScalar(0.8 + 0.4 * Math.sin(t * 2 + i * 1.7)); }));
        for (const x of [-1.15, 1.15]) { put(box(0.9, 0.16, 0.2), c('honey'), foot, x, 0.42, z + 0.14); dress.snow(foot, 0.9, 0.2, x, 0.52, z + 0.14); ['coral', 'yellow', 'violet', 'coral'].forEach((n, i) => put(ball(0.075), c(n), foot, x - 0.3 + i * 0.2, 0.55, z + 0.15)); }
      } }
  };
  function tower(stop, g) {
    if (!stop.floors.length) { stop.face = stop.leaves = null; buildLot(g, stop, kit); return; }
    const { w, h, floors } = stop, look = LOOK[stop.look], tint = c(stop.tint), ink = tint, roll = dice(stop.id), crown = group(g), wall = look.wall(), trim = mixed(wall, light ? '#FFFFFF' : c('lav'), 0.25), z = FRONT; stop.door = 0;
    const body = put(box(w, h, DEPTH), wall, g, 0, h / 2, z - DEPTH / 2); put(box(w + 0.1, 0.12, DEPTH + 0.12), trim, crown, 0, h, z - DEPTH / 2); put(box(w + 0.06, 0.08, 0.12), trim, g, 0, BASE - 0.02, z + 0.03);
    /* the floors: a number, windows and the name of the project, all in one picture */
    const up = floors.length * STOREY, rows = put(new THREE.PlaneGeometry(w - 0.3, up), new THREE.MeshBasicMaterial({ map: drawn(w - 0.3, up, (q, W, H) => {
      const row = H / floors.length; q.fillStyle = wall; q.fillRect(0, 0, W, H); if (look.brick) { q.fillStyle = mixed(wall, c('black'), 0.22); for (let y = 0, i = 0; y < H; y += row / 5, i++) { q.fillRect(0, y, W, 2); for (let x = i % 2 * 26; x < W; x += 52) q.fillRect(x, y, 2, row / 5); } }
      floors.forEach((it, i) => { const y = H - (i + 1) * row, m = row * 0.14; q.fillStyle = mixed(wall, c('black'), 0.3); q.fillRect(0, y + row - 3, W, 3); q.fillStyle = c('black'); q.beginPath(); q.roundRect(W * 0.02, y + m, W * 0.6, row - m * 2, 8); q.fill(); q.fillStyle = tint; q.textBaseline = 'middle'; q.textAlign = 'left'; q.font = `700 ${row * 0.36}px ${paintFont()}`; q.fillText(num(i + 1, { minimumIntegerDigits: 2 }), W * 0.04, y + row * 0.53); q.fillStyle = c('pale'); q.fillText(it.name, W * 0.12, y + row * 0.53, W * 0.48); const n = stop.look === 'racks' ? 2 : 4; for (let k = 0; k < n; k++) { q.fillStyle = roll() < (light ? 0.35 : 0.6) ? c(look.lit[Math.floor(roll() * 3)]) : DARK; q.beginPath(); q.roundRect(W * (0.65 + k * 0.088), y + m, W * 0.072, row - m * 2, look.brick ? [row * 0.3, row * 0.3, 0, 0] : 4); q.fill(); } });
    }, 1024) }), g, 0, BASE + up / 2, z + 0.02);
    /* the entrance: glass doors that slide, a canopy, the name, and a screen that shows what is upstairs */
    put(box(w - 0.24, 1.66, 0.05), mixed(wall, c('black'), light ? 0.25 : 0.45), g, 0, 0.83, z + 0.01); for (const x of [-1, 1]) { put(box(w / 2 - 0.98, 1.1, 0.04), trim, g, x * (w / 4 + 0.36), 0.95, z + 0.04); put(new THREE.PlaneGeometry(w / 2 - 1.08, 1), warm, g, x * (w / 4 + 0.36), 0.95, z + 0.066); }
    put(box(1.24, 1.56, 0.05), c('black'), g, 0, 0.78, z + 0.035); put(new THREE.PlaneGeometry(1.12, 1.46), warm, g, 0, 0.75, z + 0.065); stop.leaves = [-1, 1].map((x) => { const m = put(box(0.55, 1.46, 0.02), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.55 }), g, x * 0.28, 0.75, z + 0.085); put(box(0.02, 0.4, 0.02), plain(c('pale')), m, -x * 0.22, 0, 0.02); return m; }); shine(g, c('peach'), 3, 0, 0.8, z + 0.5, 0.3);
    canopy(g, 1.7, 0, 1.72, z, stop.tint); board(g, stop.name, Math.min(w - 0.5, 3.4), 2.1, z, ink);
    stop.face = new THREE.MeshBasicMaterial({ color: light ? c('page-d') : c('dim') }); put(box(1.94, 1.24, 0.08), c('black'), g, 0, 3.02, z + 0.05); put(new THREE.PlaneGeometry(1.84, 1.15), stop.face, g, 0, 3.02, z + 0.1); shine(g, tint, 3.6, 0, 3, z + 0.4, 0.18);
    look.top(crown, stop, z, g); dress.roof(stop, g, crown);
    /* how much of it stands: below the first floor it comes out of the ground, then the floors appear one after another under the roof */
    stop.grow = (tall) => { const top = Math.max(BASE + 0.2, tall), k = Math.max(0.001, (top - 0.2 - BASE) / up); g.position.y = Math.min(0, tall - BASE - 0.2); body.scale.y = top / h; body.position.y = top / 2; crown.position.y = top - h; rows.scale.y = rows.material.map.repeat.y = k; rows.position.y = BASE + up * k / 2; };
  }

  function phoneBox(stop, g) {
    g.position.z = -0.75; stop.door = 0;
    put(box(0.95, 0.1, 0.95), c('coral-d'), g, 0, 0.05, 0); put(box(0.95, 0.34, 0.95), c('coral'), g, 0, 2.2, 0); put(box(0.84, 0.1, 0.84), c('coral-d'), g, 0, 2.42, 0); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) put(box(0.1, 2, 0.1), c('coral'), g, x, 1.05, z);
    put(new THREE.PlaneGeometry(0.76, 1.94), plain(light ? c('page-d') : c('peach')), g, 0, 1.06, -0.4); put(box(0.3, 0.42, 0.12), c('black'), g, 0.06, 1.25, -0.32); put(box(0.07, 0.3, 0.07), c('pale'), g, -0.13, 1.27, -0.3); for (const y of [0.45, 0.95, 1.45]) put(box(0.76, 0.03, 0.03), c('coral'), g, 0, y, 0.42); put(box(0.03, 1.9, 0.03), c('coral'), g, 0, 1.05, 0.42);
    put(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: sign(t('TELEPHONE'), 0.8, 0.2, c('page-ink'), c('page')) }), g, 0, 2.21, 0.481); shine(g, c('yellow'), 3.6, 0, 1.4, 0.3, 0.5); dress.roof(stop, g, g);
  }
  const kit = { THREE, c, light, mat, put, group, box, rod, ball, plain, mixed, shine, drawn, sign, warm, dress, moving, FRONT, DEPTH }, BUILD = { phone: phoneBox, tower, home, hall: (stop, g) => exchangeFront(g, stop, kit) };
  /* builds one stop, again when its floors are others now. from: how tall it was, when it may grow */
  function raise(stop, from) {
    if (stop.g) { root.remove(stop.g); near.splice(near.findIndex((q) => q[2] === stop.g), 1); clear(stop.g); }
    const others = moving.splice(0), g = stop.g = local(group(root, stop.x), stop.x, stop.w); stop.grow = null; stop.next = 0; stop.turn = -1; BUILD[stop.kind](stop, g); stop.acts = moving.splice(0); moving.push(...others);
    g.traverse((n) => { n.userData.stop = stop; }); power.wire(g); stop.tall = stop.h; if (stop.grow && from < stop.h) { stop.tall = from; stop.grow(from); }
  }
  function clear(g) { g.traverse((n) => { if (n.geometry && n.geometry !== pane) n.geometry.dispose(); if (n.isInstancedMesh) n.dispose(); for (const m of [n.material].flat()) if (m && !kept.has(m)) { if (m.map) m.map.dispose(); m.dispose(); } }); }
  for (const s of stops) { s.g = null; raise(s, s.h); }

  /* ---------- the pavement: lamps, trees, benches, and a cat that will not go out in this. The season dresses it ---------- */
  const gaps = stops.slice(1).map((s) => s.x - s.w / 2 - ALLEY / 2), between = gaps.map((x) => x + 0.75);
  for (const x of [-4.6, ...between, end + 2.4]) {
    const g = local(group(root, x, 0, 1.02), x); put(rod(0.03, 0.045, 3.1, 8), c('black'), g, 0, 1.55, 0); put(box(0.05, 0.05, 0.6), c('black'), g, 0, 3.1, -0.26); put(rod(0.05, 0.15, 0.14), c('black'), g, 0, 3.05, -0.55); put(ball(0.09), plain(c('yellow')), g, 0, 2.97, -0.55); shine(g, c('yellow'), 2.6, 0, 2.95, -0.5, 0.75);
    if (!light) { const beam = put(new THREE.ConeGeometry(0.95, 2.9, 20, 1, true), new THREE.MeshBasicMaterial({ color: c('yellow'), transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), g, 0, 1.5, -0.55); beam.raycast = () => {}; }
  }
  gaps.forEach((x, i) => {
    const g = local(group(root, x - 0.35, 0, -0.95), x, 2);
    if (i % 2 === 0) { put(box(0.5, 0.34, 0.46), c('furn-d'), g, 0, 0.17, 0); put(rod(0.05, 0.07, 1.1, 8), c('honey'), g, 0, 0.8, 0); dress.tree(g, i); }
    else { for (const y of [0.42, 0.62, 0.78]) put(box(1.3, 0.09, 0.05), c('honey'), g, 0, y, -0.12); put(box(1.3, 0.05, 0.36), c('honey'), g, 0, 0.36, 0.05); for (const a of [-0.55, 0.55]) put(box(0.05, 0.36, 0.34), c('black'), g, a, 0.18, 0.04); dress.snow(g, 1.28, 0.34, 0, 0.41, 0.05); dress.snow(g, 1.3, 0.09, 0, 0.85, -0.12); }
    if (i === 1) { put(rod(0.13, 0.15, 0.5, 14), c('coral'), g, 1.02, 0.25, 0.5); put(ball(0.14), c('coral'), g, 1.02, 0.5, 0.5); }
    if (i === 3) { put(box(0.34, 0.5, 0.3), c('cyan'), g, 1.05, 0.72, 0.2); put(rod(0.17, 0.17, 0.3, 16).rotateX(Math.PI / 2), c('cyan'), g, 1.05, 0.97, 0.2); put(box(0.05, 0.5, 0.05), c('black'), g, 1.05, 0.25, 0.2); dress.snow(g, 0.34, 0.3, 1.05, 1.15, 0.2); }
  });
  dress.place(-2.75, -0.72); dress.place(end + 1.75, -0.8);
  const cat = local(group(root, 1.18, 0.05, FRONT + 0.36), 1.18); { const body = put(ball(0.12), c('black'), cat, 0, 0.1, 0); body.scale.set(0.85, 1.1, 1); put(ball(0.085), c('black'), cat, 0, 0.27, 0.05); for (const x of [-0.045, 0.045]) { put(new THREE.ConeGeometry(0.03, 0.07, 6), c('black'), cat, x, 0.36, 0.05); put(ball(0.014), plain(c('yellow')), cat, x * 0.8, 0.28, 0.128); } }
  const tail = group(cat, 0.08, 0.04, 0); put(rod(0.02, 0.025, 0.26, 6), c('black'), tail, 0.1, 0.02, 0).rotation.z = Math.PI / 2; cat.traverse((n) => { n.raycast = () => {}; });

  /* ---------- far away ---------- */
  const far = group(root), own = (m) => { m.userData.power = 'own'; return m; };      // the sky needs no power
  const heaven = put(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ fog: false, map: drawn(1, 1, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); now.sky[light ? 'light' : 'dark'].forEach((v, i) => r.addColorStop(i * 0.5, v)); g.fillStyle = r; g.fillRect(0, 0, W, H); }, 128) }), far, 0, 14, -34);
  heaven.raycast = () => {};
  put(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: light ? c('honey') : c('yellow'), fog: false }), far, 7, 13, -32); { const halo = glow(light ? '#FFD9A0' : c('yellow'), 11, light ? 0.5 : 0.35); halo.position.set(7, 13, -31.5); far.add(halo); }
  if (light && now.id === 'spring') ['coral', 'peach', 'yellow', 'cactus', 'cyan', 'violet'].forEach((n, i) => { const m = new THREE.MeshBasicMaterial({ color: c(n), transparent: true, opacity: 0.3, depthWrite: false, fog: false }); put(new THREE.RingGeometry(13.4 - i * 0.42, 13.82 - i * 0.42, 64, 1, 0, Math.PI), m, far, -5, 0, -30); });      // sun and rain at once
  const skyline = (z, tall, color, lit) => { const w = 24, map = drawn(w, 9, (g, W, H) => { const roll = dice('sky' + z); for (let x = 0; x < W;) { const bw = W * (0.035 + roll() * 0.055), bh = H * (0.3 + roll() * 0.6) * tall; g.fillStyle = color; g.fillRect(x, H - bh, Math.min(bw, W - x), bh); for (let a = x + 7; a < Math.min(x + bw, W) - 8; a += 13) for (let y = H - bh + 9; y < H; y += 16) if (roll() < 0.22) { g.fillStyle = lit; g.fillRect(a, y, 5, 7); } x += bw; } }, 1024); map.wrapS = THREE.RepeatWrapping; const wide = end + 100; map.repeat.x = wide / w; put(new THREE.PlaneGeometry(wide, 9), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, userData: { power: light ? 'wall' : 'lamp' } }), root, end / 2, 4.5, z).raycast = () => {}; };
  skyline(-20, 1, light ? '#BDB5D6' : '#2A2650', light ? '#D9D2EA' : '#8A6E78'); skyline(-12, 0.72, light ? '#A29ABF' : '#1C1938', light ? '#CFC7E4' : '#E0B08C');

  if (!light && !now.rain) { const spots = new Float32Array(260 * 3).map((_, i) => [((i / 3 | 0) * 0.618 % 1 - 0.5) * 80, 5 + ((i / 3 | 0) * 0.7549 % 1) * 24, -33][i % 3]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(spots, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: c('pale'), size: 2.2, sizeAttenuation: false, transparent: true, opacity: now.id === 'summer' ? 0.8 : 0.35, fog: false })); m.raycast = () => {}; far.add(m); }      // a dry night has stars

  /* ---------- everyone else brought what the weather asks for: an umbrella, a sun hat, or a woollen hat and a scarf; they pass behind him, so he is never hidden ---------- */
  const people = UMBRELLAS.map((n, i) => {
    const g = group(root, 0, 0, i % 2 ? -0.75 : -0.4), coat = c(['furn-l', 'violet', 'coral-d', 'jeans'][i % 4]), legs = [-0.06, 0.06].map((x) => { const l = group(g, x, 0.5, 0); put(rod(0.04, 0.035, 0.48, 8), c('black'), l, 0, -0.24, 0); return l; });
    put(rod(0.1, 0.2, 0.62, 12), coat, g, 0, 0.78, 0); put(ball(0.11), c('skin'), g, 0, 1.2, 0); put(new THREE.SphereGeometry(0.118, 14, 8, 0, 7, 0, 1.5), c('hair'), g, 0, 1.21, -0.01); if (dress.people === 'hat') { put(rod(0.2, 0.2, 0.02, 20), c('honey'), g, 0, 1.28, 0); put(rod(0.1, 0.12, 0.1, 16), c('honey'), g, 0, 1.33, 0); put(rod(0.122, 0.122, 0.03, 16), c(n), g, 0, 1.3, 0); }
    else if (dress.people === 'warm') { put(new THREE.SphereGeometry(0.13, 14, 8, 0, 7, 0, 1.6), c(n), g, 0, 1.22, 0); put(ball(0.045), c('pale'), g, 0, 1.37, 0); put(new THREE.TorusGeometry(0.1, 0.035, 8, 18).rotateX(Math.PI / 2), c(n), g, 0, 1.09, 0); }
    else { const top = put(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, 1.15), new THREE.MeshToonMaterial({ color: c(n), gradientMap: tones, side: THREE.DoubleSide }), g, 0.1, 1.2, 0.05); top.scale.y = 0.85; put(rod(0.01, 0.01, 0.8, 6), c('pale'), g, 0.14, 1.2, 0.08); }
    g.traverse((m) => { m.raycast = () => {}; }); g.scale.setScalar(0.92 + (i * 5 % 4) * 0.05); return { g, legs, from: i * 3.7 + 1, way: i % 3 ? 1 : -1, pace: 0.55 + (i * 3 % 5) * 0.09 };
  });
  const cars = ['coral', 'cyan'].map((n, i) => { const g = group(root, -99, 0, 1.95 + i * 1.1), way = i ? -1 : 1; put(box(1.9, 0.36, 0.8), c(n), g, 0, 0.36, 0); put(box(1.05, 0.32, 0.7), c('screen'), g, -0.1 * way, 0.68, 0); put(box(0.95, 0.04, 0.68), c(n), g, -0.1 * way, 0.85, 0); for (const x of [-0.6, 0.6]) put(rod(0.17, 0.17, 0.84, 16), c('black'), g, x, 0.17, 0).rotation.x = Math.PI / 2; const lamps = put(box(0.04, 0.1, 0.6), new THREE.MeshBasicMaterial({ color: c('yellow') }), g, 0.95 * way, 0.4, 0); for (const n2 of [shine(g, c('yellow'), 2.2, 1.15 * way, 0.4, 0.2, 0.7), shine(g, c('coral'), 1.2, -1 * way, 0.4, 0.2, 0.7), lamps]) if (n2) n2.material.userData.power = 'own'; g.traverse((m) => { m.raycast = () => {}; }); return { g, way, every: 13 + i * 6 }; });

  const rain = createWeather(now, { light, small }), dry = now.id === 'summer';
  const street = createStreet({ width: end + 60, road: light ? '#8F89AE' : '#17142C', walk: light ? '#B7B1CD' : '#2A2649', line: c('pale'), fog: AIR, near: 11, far: 34, shine: (light ? 0.62 : 0.95) * (dry ? 0.12 : 1), drops: now.rain ? 1 : 0, cover: light ? '#F7F8FF' : '#9AA2CC', covered: now.id === 'winter' ? 1 : 0 }); scene.add(street.mesh, rain.mesh);

  far.traverse((n) => { if (n.material) own(n.material); }); power.wire(root);

  /* ---------- the screen over a door shows the projects of its floors, one after another ---------- */
  const loader = new THREE.ImageLoader(); let gone = false;
  function picture(stop, t) {
    if (!stop.face || stop.busy || t < (stop.next || 0)) return; const covers = stop.floors.map((f) => f.cover).filter(Boolean); if (!covers.length) return; stop.turn = ((stop.turn ?? -1) + 1) % covers.length; stop.busy = true;
    loader.load(covers[stop.turn], (img) => { stop.busy = false; stop.next = t + PICTURE.secs; if (gone || !stop.face) return; const m = drawn(PICTURE.w, PICTURE.h, (g, W, H) => g.drawImage(img, 0, 0, W, H), PICTURE.w); if (stop.face.map) stop.face.map.dispose(); stop.face.map = m; stop.face.color.set('#FFFFFF'); stop.face.needsUpdate = true; wake(); }, undefined, () => { stop.busy = false; stop.next = t + PICTURE.secs; });
  }
  const wrap = (v, w) => ((v % w) + w) % w;
  return {
    scene, root, street, rain, power,
    /* the floors of the buildings on another day: [{ id, floors }]. Grown buildings rise, everything else is simply there */
    setFloors(list, instant) {
      for (const { id, floors } of list) {
        const s = stops.find((q) => q.id === id); if (!s || s.floors.length === floors.length && s.floors.every((f, i) => f === floors[i])) continue;
        const from = s.floors.length ? s.tall : 0; s.floors = floors; s.h = tallOf(floors.length); s.open = 0; raise(s, instant ? s.h : from);
      }
    },
    /* time in seconds, where the camera is, whether the window is wide (on a narrow one a passing car would hide him), and the seconds since the last picture */
    step(t, x, wide, dt) {
      far.position.x = x; for (const [at, reach, g] of near) g.visible = Math.abs(at - x) - reach < SEEN;
      for (const s of stops) if (Math.abs(s.x - x) < PICTURE.near) picture(s, t);
      for (const s of stops) if (s.tall < s.h) { s.tall = Math.min(s.h, s.tall + Math.max(RISE.least, (s.h - s.tall) * RISE.k) * dt); s.grow(s.tall); }
      for (const f of moving) f(t); for (const s of stops) for (const f of s.acts) f(t); for (const s of stops) if (s.leaves) s.leaves.forEach((n, i) => { n.position.x = (i ? 1 : -1) * (0.28 + 0.5 * (s.open || 0)); });
      for (const p of people) { const at = x - 15 + wrap(p.from * 3 + t * p.pace * p.way - x, 30), k = Math.sin(t * p.pace * 9 + p.from); p.g.position.x = at; p.g.position.y = Math.abs(k) * 0.02; p.legs[0].rotation.z = k * 0.42; p.legs[1].rotation.z = -k * 0.42; p.g.rotation.y = p.way > 0 ? 0 : Math.PI; }
      for (const q of cars) { const k = wrap(t, q.every) / 5; q.g.visible = wide && k < 1; q.g.position.x = x + (k * 2 - 1) * 17 * q.way; }
      tail.rotation.y = Math.sin(t * 1.4) * 0.5; rain.step(t, x); street.uniforms.time.value = t;
    },
    destroy() {
      gone = true; stops.forEach((s) => { s.busy = false; s.g = s.grow = s.face = s.leaves = s.acts = null; });
      scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.isInstancedMesh) n.dispose(); for (const m of [n.material].flat()) if (m) { if (m.map) m.map.dispose(); m.dispose(); } }); tones.dispose(); for (const m of kept) { if (m.map) m.map.dispose(); m.dispose(); }
    }
  };
}
