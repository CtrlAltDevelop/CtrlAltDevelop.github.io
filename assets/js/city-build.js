/* The street outside the window. Every project is a building: its name on the sign, its picture on the wall, its folder's
   colour on the awning. Nothing is written here twice: names, pictures and folders come from the cards of the page (outside.js).
   city.js walks through it; city-weather.js makes it wet. */
import * as THREE from './vendor/three.module.min.js';
import { createRain, createStreet, createGlow } from './city-weather.js?v=1';

export const TINT = { flutter: 'cyan', python: 'lav', project: 'violet', product: 'coral', personal: 'peach' };
const SIZE = { product: { w: 3.5, h: 7.4 }, project: { w: 3, h: 6 }, python: { w: 2.7, h: 5 }, flutter: { w: 2.5, h: 4.7 }, personal: { w: 2.8, h: 4.9 } };
const FRONT = -1.3, DEPTH = 2.2, ALLEY = 2.6, SEEN = 15;      // where the walls stand, the gap between two districts, and how far to each side things are drawn
const PICTURE = { near: 13, w: 480, h: 300 };                    // a picture is loaded when he comes this near
const UMBRELLAS = ['coral', 'cyan', 'yellow', 'violet', 'lav', 'peach', 'cactus', 'coral'];

/* the same name always gives the same building */
function dice(name) { let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

/* where everything stands: home, the districts one after another, the phone box */
export function plan(folders, items) {
  const stops = [{ id: 'home', kind: 'home', name: 'Home', desc: 'The warm room, one floor up.', href: '#home', x: 0, w: 3.4, h: 5.6 }], districts = []; let x = 1.7;
  for (const f of folders) {
    const mine = items.filter((it) => it.folder === f.id); if (!mine.length) continue;
    x += ALLEY; districts.push({ id: f.id, name: f.name, sign: x - ALLEY / 2, first: stops.length });
    for (const it of mine) { const s = SIZE[f.id] || SIZE.project, roll = dice(it.slug), w = s.w + roll() * 0.3; stops.push({ id: it.slug, kind: 'shop', folder: f.id, name: it.name, desc: it.desc, cover: it.cover, href: '#work/' + it.slug, x: x + w / 2, w, h: s.h + (roll() - 0.4) * 1.3 }); x += w + 0.06; }
  }
  stops.push({ id: 'phone', kind: 'phone', name: 'Phone box', desc: 'It is dry in there, and it calls me directly.', href: '#contact', x: x + 2.2, w: 1.3, h: 2.4 });
  return { stops, districts, end: x + 2.2 };
}

export function buildCity({ light, stops, districts, end, small, wake }) {
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim();
  const AIR = light ? '#DAD4E6' : '#25224A', scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root);      // root is what the street mirrors
  scene.fog = new THREE.Fog(AIR, 11, 34); scene.background = new THREE.Color(AIR);
  const tones = new THREE.DataTexture(new Uint8Array([150, 176, 212, 255]), 4, 1, THREE.RedFormat); tones.minFilter = tones.magFilter = THREE.NearestFilter; tones.needsUpdate = true;
  scene.add(new THREE.AmbientLight('#FFFFFF', light ? 0.9 : 0.45)); const sun = new THREE.DirectionalLight('#FFFFFF', light ? 2.4 : 2.1); sun.position.set(-0.5, 0.9, 1); scene.add(sun);

  const mats = new Map(), mat = (color) => { if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: tones })); return mats.get(color); };
  const plains = new Map(), plain = (color) => { if (!plains.has(color)) plains.set(color, new THREE.MeshBasicMaterial({ color })); return plains.get(color); };
  const put = (geometry, m, parent, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geometry, typeof m === 'string' ? mat(m) : m); n.position.set(x, y, z); parent.add(n); return n; };
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n), ball = (r) => new THREE.SphereGeometry(r, 14, 10);
  const glow = createGlow(), shine = (parent, color, size, x, y, z, strength = 0.5) => { if (light) return null; const s = glow(color, size, strength); s.position.set(x, y, z); parent.add(s); return s; };
  function drawn(w, h, draw, px) { const n = document.createElement('canvas'); n.width = px; n.height = Math.round(px * h / w); draw(n.getContext('2d'), n.width, n.height); const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const mixed = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const neon = (id) => (id === 'project' ? mixed(c('violet'), '#FFFFFF', 0.45) : c(TINT[id] || 'yellow'));      // violet alone is too dark to read
  const near = [];      // [x, reach, object]: only what is beside him is drawn
  const local = (g, x, reach = 0) => { near.push([x, reach, g]); return g; };

  /* a sign: the name as large as it fits */
  const sign = (text, w, h, ink, paper) => drawn(w, h, (g, W, H) => { g.fillStyle = paper; g.fillRect(0, 0, W, H); let size = H * 0.56; g.font = `700 ${size}px "JetBrains Mono"`; const long = g.measureText(text).width, most = W * 0.88; if (long > most) { size *= most / long; g.font = `700 ${size}px "JetBrains Mono"`; } g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * 0.53); }, 512);
  const stripes = (color) => drawn(1, 0.3, (g, W, H) => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? c('pale') : color; g.fillRect(i * W / 9, 0, W / 9 + 1, H); } }, 256);
  const awnings = Object.fromEntries([...Object.values(TINT), 'yellow'].map((n) => [n, new THREE.MeshBasicMaterial({ map: stripes(c(n)) })]));
  const LIT = light ? [c('page'), c('pale'), c('sky')] : [c('yellow'), c('peach'), c('honey')], DARK = light ? mixed(c('furn-d'), c('cyan'), 0.35) : c('screen');
  const warm = new THREE.MeshBasicMaterial({ map: drawn(1, 1, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, light ? c('page') : c('yellow')); r.addColorStop(1, light ? c('page-d') : c('peach')); g.fillStyle = r; g.fillRect(0, 0, W, H); g.fillStyle = light ? c('furn') : '#8A5A5E'; for (let i = 0; i < 5; i++) { const h = H * (0.16 + (i * 7 % 4) * 0.06); g.fillRect(W * (0.08 + i * 0.18), H - h, W * 0.12, h); } g.fillRect(0, H * 0.52, W, H * 0.025); for (let i = 0; i < 6; i++) g.fillRect(W * (0.06 + i * 0.155), H * (0.38 + i % 2 * 0.05), W * 0.08, H * (0.14 - i % 2 * 0.05)); }, 128) });
  const pane = new THREE.PlaneGeometry(0.3, 0.42), hue = new THREE.Color(), spot = new THREE.Matrix4();
  function windows(parent, spots, roll) {
    if (!spots.length) return; const m = new THREE.InstancedMesh(pane, new THREE.MeshBasicMaterial(), spots.length);
    spots.forEach(([x, y, z], i) => { m.setMatrixAt(i, spot.makeTranslation(x, y, z)); m.setColorAt(i, hue.set(roll() < (light ? 0.25 : 0.42) ? LIT[Math.floor(roll() * LIT.length)] : DARK)); }); parent.add(m);
  }

  /* ---------- one building ---------- */
  function shop(stop) {
    const roll = dice(stop.id), { w, h } = stop, tint = c(TINT[stop.folder] || 'yellow'), home = stop.kind === 'home', g = local(group(root, stop.x, 0, 0), stop.x, w);
    const wall = home ? c('coral-d') : mixed(light ? c('furn-l') : c('furn'), tint, 0.1 + roll() * 0.16), trim = mixed(wall, light ? '#FFFFFF' : c('lav'), 0.22), deep = mixed(wall, c('black'), light ? 0.25 : 0.45), z = FRONT;
    put(box(w, h, DEPTH), wall, g, 0, h / 2, z - DEPTH / 2); put(box(w, 1.72, 0.04), deep, g, 0, 0.86, z + 0.01); put(box(w + 0.08, 0.12, DEPTH + 0.12), trim, g, 0, h, z - DEPTH / 2); put(box(w + 0.02, 0.06, 0.1), trim, g, 0, 1.76, z + 0.03);
    const flip = roll() < 0.5 ? -1 : 1, door = stop.door = home ? 0 : flip * (w / 2 - 0.52);
    const leaf = put(box(0.66, 1.42, 0.05), tint, g, door, 0.71, z + 0.05); put(new THREE.PlaneGeometry(0.4, 0.62), warm, g, door, 0.98, z + 0.08); put(ball(0.03), c('yellow'), g, door + flip * 0.24, 0.66, z + 0.1);
    put(box(0.9, 0.05, 0.3), trim, g, door, 0.025, z + 0.16);
    if (!home) { const sw = w - 1.36, sx = -flip * 0.42; put(box(sw + 0.1, 1.1, 0.04), trim, g, sx, 0.9, z + 0.03); put(new THREE.PlaneGeometry(sw, 1), warm, g, sx, 0.9, z + 0.056); shine(g, c('peach'), 2.8, sx, 0.8, z + 0.5, 0.26); }
    else for (const x of [-1.1, 1.1]) { put(box(0.74, 0.94, 0.04), trim, g, x, 1, z + 0.03); put(new THREE.PlaneGeometry(0.64, 0.84), warm, g, x, 1, z + 0.056); }
    const roof = put(box(w - 0.1, 0.035, 0.62), [mat(tint), mat(tint), awnings[TINT[stop.folder] || 'yellow'], mat(tint), awnings[TINT[stop.folder] || 'yellow'], mat(tint)], g, 0, 1.6, z + 0.3); roof.rotation.x = 0.36;
    const board = new THREE.MeshBasicMaterial({ map: sign(stop.name, w - 0.4, 0.36, light ? c('page-ink') : neon(stop.folder), light ? c('page') : c('black')) }); put(box(w - 0.34, 0.42, 0.07), c('black'), g, 0, 2.06, z + 0.05); put(new THREE.PlaneGeometry(w - 0.4, 0.36), board, g, 0, 2.06, z + 0.09); shine(g, tint, 2.6, 0, 2.1, z + 0.35, 0.2);

    let top = 2.4;
    if (stop.cover) {      // the project's own picture, on a screen across the wall
      const sw = Math.min(w - 0.44, 2.7), sh = sw / 1.6, y = top + 0.12 + sh / 2; top = y + sh / 2 + 0.14;
      stop.face = new THREE.MeshBasicMaterial({ color: light ? c('page-d') : c('dim') }); stop.screen = put(new THREE.PlaneGeometry(sw, sh), stop.face, g, 0, y, z + 0.1); put(box(sw + 0.1, sh + 0.1, 0.08), c('black'), g, 0, y, z + 0.05); shine(g, tint, 3.6, 0, y, z + 0.4, 0.16);
    }
    if (home) {      // the window he looked out of, with the lamp still on
      put(box(1.16, 1.3, 0.06), c('furn'), g, 0, 3.2, z + 0.02); put(new THREE.PlaneGeometry(1, 1.14), warm, g, 0, 3.2, z + 0.06); put(box(0.04, 1.14, 0.02), plain(c('furn')), g, 0, 3.2, z + 0.07); put(box(1, 0.04, 0.02), plain(c('furn')), g, 0, 3.2, z + 0.07); put(box(1.3, 0.07, 0.2), c('furn-l'), g, 0, 2.55, z + 0.1); shine(g, c('yellow'), 3, 0, 3.2, z + 0.4, 0.16); top = 4;
    }
    const spots = [], cols = Math.max(2, Math.floor((w - 0.3) / 0.56)); for (let y = top + 0.36; y < h - 0.3; y += 0.66) for (let i = 0; i < cols; i++) spots.push([(i - (cols - 1) / 2) * (w - 0.5) / cols, y, z + 0.012]); windows(g, spots, roll);

    const pick = Math.floor(roll() * 4), rx = (roll() - 0.5) * (w - 1.2);      // something on the roof
    if (pick === 0) { put(rod(0.34, 0.34, 0.6), c('honey'), g, rx, h + 0.66, z - 0.9); put(new THREE.ConeGeometry(0.4, 0.28, 12), c('furn-d'), g, rx, h + 1.1, z - 0.9); for (const x of [-0.2, 0.2]) put(rod(0.02, 0.02, 0.4, 6), c('black'), g, rx + x, h + 0.2, z - 0.75); }
    if (pick === 1) { put(rod(0.015, 0.02, 1.3, 6), c('black'), g, rx, h + 0.65, z - 0.8); for (const y of [0.7, 0.95]) put(box(0.5 - y * 0.2, 0.02, 0.02), c('black'), g, rx, h + y, z - 0.8); put(ball(0.04), plain(c('coral')), g, rx, h + 1.32, z - 0.8); shine(g, c('coral'), 0.8, rx, h + 1.32, z - 0.7, 0.7); }
    if (pick === 2) for (const x of [-0.3, 0.3]) { put(box(0.42, 0.24, 0.3), c('furn-d'), g, x, h + 0.18, z - 0.35); const n = put(ball(0.26), c('cactus'), g, x, h + 0.42, z - 0.35); n.scale.y = 0.8; }
    if (pick === 3) { put(box(0.7, 0.44, 0.6), trim, g, rx, h + 0.28, z - 0.8); put(new THREE.CircleGeometry(0.15, 16), plain(c('black')), g, rx, h + 0.28, z - 0.49); }
    g.traverse((n) => { n.userData.stop = stop; }); stop.leaf = leaf;
  }

  function phoneBox(stop) {
    const g = local(group(root, stop.x, 0, -0.75), stop.x, 1); stop.door = 0;
    put(box(0.95, 0.1, 0.95), c('coral-d'), g, 0, 0.05, 0); put(box(0.95, 0.34, 0.95), c('coral'), g, 0, 2.2, 0); put(box(0.84, 0.1, 0.84), c('coral-d'), g, 0, 2.42, 0); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) put(box(0.1, 2, 0.1), c('coral'), g, x, 1.05, z);
    put(new THREE.PlaneGeometry(0.76, 1.94), plain(light ? c('page-d') : c('peach')), g, 0, 1.06, -0.4); put(box(0.3, 0.42, 0.12), c('black'), g, 0.06, 1.25, -0.32); put(box(0.07, 0.3, 0.07), c('pale'), g, -0.13, 1.27, -0.3); for (const y of [0.45, 0.95, 1.45]) put(box(0.76, 0.03, 0.03), c('coral'), g, 0, y, 0.42); put(box(0.03, 1.9, 0.03), c('coral'), g, 0, 1.05, 0.42);
    put(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: sign('TELEPHONE', 0.8, 0.2, c('page-ink'), c('page')) }), g, 0, 2.21, 0.481); shine(g, c('yellow'), 3.6, 0, 1.4, 0.3, 0.5); g.traverse((n) => { n.userData.stop = stop; });
  }
  for (const s of stops) if (s.kind === 'phone') phoneBox(s); else shop(s);

  /* ---------- the pavement: lamps, trees, district gates, and a cat that will not go out in this ---------- */
  const between = stops.filter((s, i) => s.kind !== 'phone' && i % 2 === 0).map((s) => s.x + s.w / 2 + 0.03);      // a lamp stands between two buildings, never before a door
  for (const x of [-4.6, ...between, end + 2.4]) {
    const g = local(group(root, x, 0, 1.02), x); put(rod(0.03, 0.045, 3.1, 8), c('black'), g, 0, 1.55, 0); put(box(0.05, 0.05, 0.6), c('black'), g, 0, 3.1, -0.26); put(rod(0.05, 0.15, 0.14), c('black'), g, 0, 3.05, -0.55); put(ball(0.09), plain(c('yellow')), g, 0, 2.97, -0.55); shine(g, c('yellow'), 2.6, 0, 2.95, -0.5, 0.75);
    if (!light) { const beam = put(new THREE.ConeGeometry(0.95, 2.9, 20, 1, true), new THREE.MeshBasicMaterial({ color: c('yellow'), transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), g, 0, 1.5, -0.55); beam.raycast = () => {}; }
  }
  for (const d of districts) {
    const g = local(group(root, d.sign, 0, -0.95), d.sign, 2), tint = c(TINT[d.id] || 'yellow');
    for (const x of [-1.02, 1.02]) put(rod(0.045, 0.06, 3.3, 10), c('black'), g, x, 1.65, 0); put(box(2.3, 0.56, 0.1), c('black'), g, 0, 3.1, 0); put(new THREE.PlaneGeometry(2.2, 0.46), new THREE.MeshBasicMaterial({ map: sign(d.name, 2.2, 0.46, c('page-ink'), neon(d.id)) }), g, 0, 3.1, 0.056); shine(g, tint, 3.4, 0, 3.1, 0.3, 0.3);
    for (const x of [-0.62, 0.62]) { put(box(0.46, 0.34, 0.46), c('furn-d'), g, x, 0.17, -0.35); put(rod(0.04, 0.05, 0.6, 8), c('honey'), g, x, 0.6, -0.35); for (const [a, b, r] of [[0, 1.2, 0.4], [-0.2, 1, 0.28], [0.22, 1.05, 0.3]]) put(ball(r), c('cactus'), g, x + a, b, -0.35); }
  }
  const cat = local(group(root, 1.18, 0.05, FRONT + 0.36), 1.18); { const body = put(ball(0.12), c('black'), cat, 0, 0.1, 0); body.scale.set(0.85, 1.1, 1); put(ball(0.085), c('black'), cat, 0, 0.27, 0.05); for (const x of [-0.045, 0.045]) { put(new THREE.ConeGeometry(0.03, 0.07, 6), c('black'), cat, x, 0.36, 0.05); put(ball(0.014), plain(c('yellow')), cat, x * 0.8, 0.28, 0.128); } }
  const tail = group(cat, 0.08, 0.04, 0); put(rod(0.02, 0.025, 0.26, 6), c('black'), tail, 0.1, 0.02, 0).rotation.z = Math.PI / 2; cat.traverse((n) => { n.raycast = () => {}; });

  /* ---------- far away ---------- */
  const far = group(scene, 0, 0, 0); root.add(far);
  const heaven = put(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ fog: false, map: drawn(1, 1, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); (light ? [[0, '#A9B8DE'], [0.6, '#D9D3E8'], [1, '#F6E6D2']] : [[0, '#0D0B1F'], [0.55, '#1E1B40'], [1, '#3A3163']]).forEach(([k, v]) => r.addColorStop(k, v)); g.fillStyle = r; g.fillRect(0, 0, W, H); }, 128) }), far, 0, 14, -34);
  heaven.raycast = () => {};
  put(new THREE.CircleGeometry(1.5, 40), new THREE.MeshBasicMaterial({ color: light ? c('honey') : c('yellow'), fog: false }), far, 7, 13, -32); { const halo = glow(light ? '#FFD9A0' : c('yellow'), 11, light ? 0.5 : 0.35); halo.position.set(7, 13, -31.5); far.add(halo); }
  if (light) ['coral', 'peach', 'yellow', 'cactus', 'cyan', 'violet'].forEach((n, i) => { const m = new THREE.MeshBasicMaterial({ color: c(n), transparent: true, opacity: 0.3, depthWrite: false, fog: false }); put(new THREE.RingGeometry(13.4 - i * 0.42, 13.82 - i * 0.42, 64, 1, 0, Math.PI), m, far, -5, 0, -30); });      // sun and rain at once
  const skyline = (z, tall, color, lit) => { const w = 24, map = drawn(w, 9, (g, W, H) => { const roll = dice('sky' + z); for (let x = 0; x < W;) { const bw = W * (0.035 + roll() * 0.055), bh = H * (0.3 + roll() * 0.6) * tall; g.fillStyle = color; g.fillRect(x, H - bh, Math.min(bw, W - x), bh); for (let a = x + 7; a < Math.min(x + bw, W) - 8; a += 13) for (let y = H - bh + 9; y < H; y += 16) if (roll() < 0.22) { g.fillStyle = lit; g.fillRect(a, y, 5, 7); } x += bw; } }, 1024); map.wrapS = THREE.RepeatWrapping; const wide = end + 100; map.repeat.x = wide / w; put(new THREE.PlaneGeometry(wide, 9), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }), root, end / 2, 4.5, z).raycast = () => {}; };
  skyline(-20, 1, light ? '#BDB5D6' : '#2A2650', light ? '#D9D2EA' : '#8A6E78'); skyline(-12, 0.72, light ? '#A29ABF' : '#1C1938', light ? '#CFC7E4' : '#E0B08C');

  /* ---------- everyone else brought an umbrella; they pass behind him, so he is never hidden ---------- */
  const people = UMBRELLAS.map((n, i) => {
    const g = group(root, 0, 0, i % 2 ? -0.75 : -0.4), coat = c(['furn-l', 'violet', 'coral-d', 'jeans'][i % 4]), legs = [-0.06, 0.06].map((x) => { const l = group(g, x, 0.5, 0); put(rod(0.04, 0.035, 0.48, 8), c('black'), l, 0, -0.24, 0); return l; });
    put(rod(0.1, 0.2, 0.62, 12), coat, g, 0, 0.78, 0); put(ball(0.11), c('skin'), g, 0, 1.2, 0); put(new THREE.SphereGeometry(0.118, 14, 8, 0, 7, 0, 1.5), c('hair'), g, 0, 1.21, -0.01); put(rod(0.01, 0.01, 0.8, 6), c('pale'), g, 0.14, 1.2, 0.08); const top = put(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, 1.15), new THREE.MeshToonMaterial({ color: c(n), gradientMap: tones, side: THREE.DoubleSide }), g, 0.1, 1.2, 0.05); top.scale.y = 0.85;
    g.traverse((m) => { m.raycast = () => {}; }); g.scale.setScalar(0.92 + (i * 5 % 4) * 0.05); return { g, legs, from: i * 3.7 + 1, way: i % 3 ? 1 : -1, pace: 0.55 + (i * 3 % 5) * 0.09 };
  });
  const cars = ['coral', 'cyan'].map((n, i) => { const g = group(root, -99, 0, 2.75 + i * 1.75), way = i ? -1 : 1; put(box(1.9, 0.36, 0.8), c(n), g, 0, 0.36, 0); put(box(1.05, 0.32, 0.7), c('screen'), g, -0.1 * way, 0.68, 0); put(box(0.95, 0.04, 0.68), c(n), g, -0.1 * way, 0.85, 0); for (const x of [-0.6, 0.6]) put(rod(0.17, 0.17, 0.84, 16), c('black'), g, x, 0.17, 0).rotation.x = Math.PI / 2; put(box(0.04, 0.1, 0.6), plain(c('yellow')), g, 0.95 * way, 0.4, 0); shine(g, c('yellow'), 2.2, 1.15 * way, 0.4, 0.2, 0.7); shine(g, c('coral'), 1.2, -1 * way, 0.4, 0.2, 0.7); g.traverse((m) => { m.raycast = () => {}; }); return { g, way, every: 13 + i * 6 }; });

  const rain = createRain({ color: light ? '#FFFFFF' : '#C9C4F0', alpha: light ? 0.55 : 0.42, small });
  const street = createStreet({ width: end + 60, road: light ? '#8F89AE' : '#17142C', walk: light ? '#B7B1CD' : '#2A2649', line: c('pale'), fog: AIR, near: 11, far: 34, shine: light ? 0.62 : 0.95 }); scene.add(street.mesh, rain.mesh);

  /* ---------- pictures come and go with him ---------- */
  const loader = new THREE.ImageLoader(); let gone = false;
  function picture(stop) {
    if (stop.asked || !stop.cover) return; stop.asked = true;
    loader.load(stop.cover, (img) => { if (gone) return; const t = drawn(PICTURE.w, PICTURE.h, (g, W, H) => g.drawImage(img, 0, 0, W, H), PICTURE.w); stop.face.map = t; stop.face.color.set(stop.lit ? '#FFFFFF' : '#A8A4BC'); stop.face.needsUpdate = true; wake(); }, undefined, () => { stop.asked = false; });
  }
  const wrap = (v, w) => ((v % w) + w) % w;
  return {
    scene, root, street, rain,
    /* time in seconds, where the camera is, and whether the window is wide: on a narrow one a passing car would hide him */
    step(t, x, wide) {
      far.position.x = x; for (const [at, reach, g] of near) g.visible = Math.abs(at - x) - reach < SEEN;
      for (const s of stops) if (Math.abs(s.x - x) < PICTURE.near) picture(s);
      for (const p of people) { const at = x - 15 + wrap(p.from * 3 + t * p.pace * p.way - x, 30), k = Math.sin(t * p.pace * 9 + p.from); p.g.position.x = at; p.g.position.y = Math.abs(k) * 0.02; p.legs[0].rotation.z = k * 0.42; p.legs[1].rotation.z = -k * 0.42; p.g.rotation.y = p.way > 0 ? 0 : Math.PI; }
      for (const q of cars) { const k = wrap(t, q.every) / 5; q.g.visible = wide && k < 1; q.g.position.x = x + (k * 2 - 1) * 17 * q.way; }
      tail.rotation.y = Math.sin(t * 1.4) * 0.5; rain.step(t, x); street.uniforms.time.value = t;
    },
    light(stop, on) { stop.lit = on; if (stop.face && stop.face.map) stop.face.color.set(on ? '#FFFFFF' : '#A8A4BC'); },
    destroy() {
      gone = true; stops.forEach((s) => { s.asked = false; });
      scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); for (const m of [n.material].flat()) if (m) { if (m.map) m.map.dispose(); m.dispose(); } }); tones.dispose();
    }
  };
}
