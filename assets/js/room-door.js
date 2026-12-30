/* The wall with the door, and the small things on and around the desk. room.js calls both with its own tools (kit), so the
   colours, the toys and the fading work as everywhere else in the room. On a wall x runs to the viewer's right, y up, z into the room. */

import { t, paintFont } from './i18n.js?v=1';
import { season, drawFall } from './season.js?v=1';
import { furnishWreath, furnishTake } from './room-season.js?v=2';
const BULBS = [['yellow'], ['coral', 'yellow', 'cyan', 'violet'], ['cyan', 'lav'], ['coral', 'peach'], ['coral', 'pale', 'cactus']];      // what the string lights change between

export function furnishDesk(back, desk, { THREE, c, put, group, box, rod, plain, tag, toy, soft, drawn, parts }) {
  /* string lights over the desk: each press is another set of colours */
  const string = group(back, 0, 0, 0.05), from = [-1.28, 2.24], to = [2.22, 2.24], bulbs = []; let set = season().bulbs, before = 9;
  const hang = (k) => [from[0] + (to[0] - from[0]) * k, 2.24 - 0.13 * Math.abs(Math.sin(k * Math.PI * 4))];
  const wire = new THREE.CatmullRomCurve3(Array.from({ length: 65 }, (_, i) => new THREE.Vector3(...hang(i / 64), 0))); put(new THREE.TubeGeometry(wire, 128, 0.004, 5), plain(c('black')), string);
  for (let i = 0; i < 25; i++) { const [x, y] = hang((i + 0.5) / 25); bulbs.push(put(new THREE.SphereGeometry(0.02, 12, 10), plain(c('yellow')), string, x, y - 0.026, 0)); }
  const touch = put(new THREE.PlaneGeometry(3.5, 0.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), string, 0.47, 2.18, 0.03); touch.userData.loose = true;
  const paint = () => bulbs.forEach((b, i) => { const s = BULBS[set]; b.material.color.set(c(s[i % s.length])); }); paint();
  toy('lights', string, t('String lights'), 1.4, (t) => { if (t < before) { set = (set + 1) % BULBS.length; paint(); } before = t >= 1.4 ? 9 : t; bulbs.forEach((b, i) => b.scale.setScalar(t < 1.4 ? 1 + 0.7 * Math.max(0, Math.sin(t * 9 - i * 0.45)) * (1 - t / 1.4) : 1)); });

  /* headphones over the corner of the monitor */
  const phones = parts.phones = group(desk, 0.4, 1.365, -0.13); put(new THREE.TorusGeometry(0.085, 0.012, 8, 24, Math.PI), c('black'), phones, 0, 0.0, 0); put(new THREE.TorusGeometry(0.0995, 0.0035, 8, 28, Math.PI), plain(c('neon')), phones, 0, 0, 0); for (const x of [-0.085, 0.085]) { put(rod(0.036, 0.036, 0.035).rotateZ(Math.PI / 2), c('black'), phones, x, -0.02, 0.02); put(rod(0.0385, 0.0385, 0.01).rotateZ(Math.PI / 2), plain(c('neon')), phones, x, -0.02, 0.02); }
  toy('headphones', phones, t('Headphones'), 2, (t) => { const k = t < 2 ? Math.sin(t * 12) * (1 - t / 2) : 0; phones.rotation.z = k * 0.14; phones.position.y = 1.365 + Math.abs(k) * 0.03; });

  /* a cube with three layers that turn */
  const cube = group(desk, 0.6, 0.675, 0.16, 1, 0.5), layers = [0, 1, 2].map((i) => group(cube, 0, (i - 1) * 0.022, 0)), side = ['coral', 'yellow', 'cyan', 'pale', 'cactus', 'violet'];
  layers.forEach((l, i) => { put(box(0.066, 0.021, 0.066), plain(c('black')), l); for (let f = 0; f < 4; f++) for (let k = -1; k <= 1; k++) { const n = put(new THREE.PlaneGeometry(0.018, 0.017), plain(c(side[(f + (i * 3 + k * 5 + 8) % 3) % 6])), l); n.rotation.y = f * Math.PI / 2; n.position.set(Math.sin(n.rotation.y) * 0.0336 + Math.cos(n.rotation.y) * k * 0.021, 0, Math.cos(n.rotation.y) * 0.0336 - Math.sin(n.rotation.y) * k * 0.021); } if (i === 2) for (let a = 0; a < 9; a++) put(new THREE.PlaneGeometry(0.018, 0.018).rotateX(-Math.PI / 2), plain(c(side[a * 2 % 5])), l, (a % 3 - 1) * 0.021, 0.0112, (Math.floor(a / 3) - 1) * 0.021); });
  toy('cube', cube, t('Magic cube'), 2.4, (t) => { const up = soft(t / 0.4) * (1 - soft((t - 2) / 0.4)); cube.position.y = 0.675 + up * 0.13; layers.forEach((l, i) => { l.rotation.y = t < 2.4 ? soft((t - 0.3 - i * 0.45) / 0.55) * Math.PI / 2 * (i === 1 ? -1 : 1) : 0; }); });

  /* notes on the wall beside the monitor: one of them is the way out */
  const note = (x, y, turn, paper, lines) => { const g = group(back, x, y, 0.012); g.rotation.z = turn; put(new THREE.PlaneGeometry(0.19, 0.19), drawn(0.19, 0.19, (q, w, h) => { q.fillStyle = c(paper); q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(20,18,42,.13)'; q.fillRect(0, 0, w, h * 0.17); q.fillStyle = '#1C1A34'; q.font = `700 ${w * 0.135}px ${paintFont()}`; lines.forEach((l, i) => q.fillText(l, w * 0.09, h * (0.4 + i * 0.19), w * 0.86)); }, 256), g); return g; };
  tag(note(-0.235, 1.71, 0.05, 'yellow', season().note.map((l) => t(l))), { spot: 'city' }); const loosely = note(-0.03, 1.73, -0.07, 'cyan', t('Tests first.').split(' ')); toy('note', loosely, t('Note'), 1.6, (t) => { loosely.rotation.z = -0.07 + (t < 1.6 ? Math.sin(t * 11) * 0.3 * Math.exp(-t * 2.4) : 0); });

  /* the robot leaves its dock under the desk, goes round the floor and finds its way back */
  put(box(0.24, 0.1, 0.05), c('black'), back, -0.2, 0.05, 0.12);
  const robot = group(back, -0.2, 0, 0.3), LAP = 8.5; put(rod(0.13, 0.135, 0.055, 32), c('pale'), robot, 0, 0.042, 0); put(rod(0.045, 0.045, 0.02, 20), c('black'), robot, 0, 0.078, 0); const eye = put(new THREE.SphereGeometry(0.012, 10, 8), plain(c('coral')), robot, 0, 0.075, 0.095);
  const path = new THREE.CatmullRomCurve3([[-0.2, 0.3], [-0.2, 0.8], [0.12, 1.25], [-0.5, 1.6], [-1.2, 1.35], [-0.9, 0.95], [-0.35, 1.15], [-0.2, 0.8], [-0.2, 0.3]].map(([x, z]) => new THREE.Vector3(x, 0, z))), here = new THREE.Vector3(), ahead = new THREE.Vector3();
  toy('robot', robot, t('Robot vacuum'), LAP, (t) => { const k = t >= LAP ? 0 : soft(t / LAP); path.getPointAt(k, here); path.getTangentAt(k, ahead); robot.position.x = here.x; robot.position.z = here.z; robot.rotation.y = k > 0.93 || k === 0 ? 0 : Math.atan2(ahead.x, ahead.z); eye.material.color.set(c(t < LAP && Math.sin(t * 14) > 0 ? 'cyan' : 'coral')); });
}

export function furnishDoor(wall, { THREE, c, light, put, group, box, rod, pad, mat, plain, drawn, bar, frame, tag, toy, soft, plant, parts }) {
  /* ---------- the door ---------- */
  const out = (g, w, h) => {      // the street seen through an opening
    const sky = g.createLinearGradient(0, 0, 0, h); season().sky[light ? 'light' : 'dark'].forEach((n, i) => sky.addColorStop(i / 2, n)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    [[0, 0.5, 'coral'], [0.24, 0.34, 'cyan'], [0.5, 0.56, 'lav'], [0.74, 0.42, 'peach']].forEach(([x, y, n], i) => { g.fillStyle = light ? c('furn-l') : c('screen'); g.fillRect(x * w, y * h, w * 0.25, h); g.fillStyle = c(n); g.fillRect((x + 0.03) * w, (y + 0.05) * h, w * 0.19, h * 0.022); for (let k = 0; k < 12; k++) if ((k * 5 + i) % 3) { g.fillStyle = light ? c('page') : c('yellow'); g.fillRect((x + 0.04 + k % 3 * 0.065) * w, (y + 0.11 + Math.floor(k / 3) * 0.07) * h, w * 0.035, h * 0.03); } });
    g.fillStyle = light ? '#8F89AE' : '#17142C'; g.fillRect(0, h * 0.88, w, h); drawFall(g, w, h, light, 80);
  };
  const door = group(wall, 0, 0, 0); put(new THREE.PlaneGeometry(0.92, 1.9), drawn(0.92, 1.9, out), door, 0, 0.95, 0.004);
  for (const x of [-0.5, 0.5]) put(box(0.08, 1.98, 0.08), c('furn-l'), door, x, 0.99, 0.04); put(box(1.08, 0.08, 0.08), c('furn-l'), door, 0, 1.94, 0.04);
  const leaf = group(door, -0.46, 0, 0.03); put(box(0.92, 1.9, 0.045), c('coral-d'), leaf, 0.46, 0.95, 0); for (const y of [0.32, 0.72]) put(box(0.7, 0.3, 0.012), c('coral'), leaf, 0.46, y, 0.026);
  put(box(0.7, 0.72, 0.014), c('furn-l'), leaf, 0.46, 1.4, 0.026); put(new THREE.PlaneGeometry(0.62, 0.64), drawn(0.62, 0.64, out, 384), leaf, 0.46, 1.4, 0.036); put(box(0.02, 0.64, 0.01), c('furn-l'), leaf, 0.46, 1.4, 0.04);
  put(new THREE.SphereGeometry(0.032, 16, 12), c('yellow'), leaf, 0.84, 0.92, 0.06); put(rod(0.012, 0.012, 0.05, 8).rotateX(Math.PI / 2), c('yellow'), leaf, 0.84, 0.92, 0.035);
  parts.door = (k) => { leaf.rotation.y = -soft(k) * 1.45; }; furnishWreath(leaf, { c, put, group, THREE }); tag(door, { spot: 'door' });
  const sign = frame(wall, 0, 2.13, 0.86, 0.19, drawn(0.86, 0.19, (g, w, h) => { g.fillStyle = c('black'); g.fillRect(0, 0, w, h); g.fillStyle = c('yellow'); g.font = `700 ${h * 0.5}px ${paintFont()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t('Go outside'), w / 2, h * 0.54, w * 0.92); }), 0.015, c('yellow')); tag(sign, { spot: 'door' });
  put(new THREE.PlaneGeometry(0.95, 0.5).rotateX(-Math.PI / 2), drawn(0.95, 0.5, (g, w, h) => { g.fillStyle = c('drape'); g.fillRect(0, 0, w, h); g.strokeStyle = c('lav'); g.lineWidth = h * 0.035; g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84); g.fillStyle = c('pale'); g.font = `700 ${h * 0.22}px ${paintFont()}`; g.textAlign = 'center'; g.fillText(t(season().mat), w / 2, h * 0.58, w * 0.84); }), wall, 0, 0.006, 0.36);

  /* ---------- umbrellas, coats and shoes ---------- */
  const stand = group(wall, 0.78, 0, 0.2); put(new THREE.CylinderGeometry(0.11, 0.09, 0.42, 24, 1, true), mat(c('furn-l'), true), stand, 0, 0.21, 0); put(rod(0.09, 0.09, 0.02), c('black'), stand, 0, 0.01, 0);
  const brolly = (color, x, lean) => { const g = group(stand, x, 0.08, 0); g.rotation.z = lean; put(rod(0.045, 0.012, 0.56, 12), c(color), g, 0, 0.36, 0); put(rod(0.007, 0.007, 0.2, 8), c('pale'), g, 0, 0.72, 0); put(new THREE.TorusGeometry(0.03, 0.009, 8, 14, Math.PI), c('honey'), g, 0.03, 0.82, 0); return g; };
  brolly('cyan', -0.035, 0.09); const red = brolly('coral', 0.03, -0.08); parts.umbrella = furnishTake(wall, { THREE, c, put, group, box, rod, plain }) || red;
  toy('stand', stand, t('Umbrellas'), 1.3, (t) => { stand.rotation.z = t < 1.3 ? Math.sin(t * 15) * 0.09 * Math.exp(-t * 3) : 0; });
  put(box(0.72, 0.07, 0.03), c('honey'), wall, 1.24, 1.72, 0.02); for (const x of [-0.27, 0, 0.27]) put(rod(0.012, 0.012, 0.07, 8).rotateX(Math.PI / 2), c('black'), wall, 1.24 + x, 1.71, 0.06);
  const coat = group(wall, 0.98, 1.7, 0.09); put(pad(0.3, 0.62, 0.08, 0.09), c('violet'), coat, 0, -0.33, 0); for (const k of [-1, 1]) { const n = put(pad(0.09, 0.52, 0.07, 0.04), c('violet'), coat, k * 0.17, -0.34, 0); n.rotation.z = k * 0.1; } put(box(0.008, 0.52, 0.01), c('black'), coat, 0, -0.36, 0.045); for (const y of [-0.24, -0.36, -0.48]) put(rod(0.011, 0.011, 0.01, 10).rotateX(Math.PI / 2), c('yellow'), coat, 0.03, y, 0.046);
  toy('coat', coat, t('Raincoat'), 1.6, (t) => { coat.rotation.z = t < 1.6 ? Math.sin(t * 8) * 0.16 * Math.exp(-t * 2) : 0; });
  const scarf = group(wall, 1.24, 1.7, 0.08); put(box(0.07, 0.6, 0.02), c('coral'), scarf, -0.035, -0.3, 0); put(box(0.07, 0.46, 0.02), c('coral-d'), scarf, 0.04, -0.23, 0.01); for (const y of [-0.12, -0.26, -0.4]) put(box(0.071, 0.03, 0.022), c('pale'), scarf, -0.035, y - 0.04, 0.001);
  const cap = group(wall, 1.51, 1.68, 0.1); put(new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), c('yellow'), cap, 0, -0.03, 0); put(rod(0.11, 0.11, 0.012, 24), c('honey'), cap, 0, -0.03, 0.04);
  put(box(0.62, 0.04, 0.26), c('honey'), wall, 1.26, 0.3, 0.16); for (const x of [0.99, 1.53]) put(box(0.04, 0.3, 0.24), c('honey'), wall, x, 0.15, 0.16); ['pale', 'coral', 'black'].forEach((n, i) => { for (const x of [-0.045, 0.045]) { put(pad(0.075, 0.07, 0.2, 0.03), c(n), wall, 1.08 + i * 0.18 + x, 0.045, 0.18); } });

  /* ---------- the scooter ---------- */
  const ride = group(wall, -0.98, 0, 0.42), wheels = []; put(box(0.5, 0.03, 0.12), c('coral'), ride, 0, 0.09, 0); put(box(0.4, 0.006, 0.1), c('black'), ride, -0.02, 0.108, 0); const stem = put(rod(0.016, 0.02, 0.78, 12), c('pale'), ride, 0.265, 0.47, 0); stem.rotation.z = 0.12; put(rod(0.016, 0.016, 0.34, 10).rotateX(Math.PI / 2), c('black'), ride, 0.218, 0.86, 0); put(new THREE.SphereGeometry(0.025, 14, 10), plain(c('yellow')), ride, 0.255, 0.76, 0);
  for (const x of [-0.27, 0.31]) { const n = group(ride, x, 0.055, 0); put(rod(0.055, 0.055, 0.035, 24).rotateX(Math.PI / 2), c('black'), n); put(rod(0.025, 0.025, 0.037, 12).rotateX(Math.PI / 2), c('lav'), n); put(box(0.07, 0.008, 0.038), c('pale'), n); wheels.push(n); }
  toy('scooter', ride, t('Scooter, for the long street'), 2.6, (t) => { const k = t < 2.6 ? Math.sin(soft(t / 2.6) * Math.PI) : 0; ride.position.x = -0.98 - k * 0.42; ride.rotation.z = Math.sin(t * 5) * 0.02 * k; wheels.forEach((w) => { w.rotation.z = k * 7.6; }); });

  /* ---------- the aquarium ---------- */
  const tank = group(wall, -1.72, 0, 0.24); put(box(0.94, 0.62, 0.36), c('furn'), tank, 0, 0.31, 0); for (const k of [-1, 1]) { put(box(0.42, 0.5, 0.01), c('furn-l'), tank, k * 0.225, 0.31, 0.182); put(box(0.014, 0.1, 0.012), plain(c('black')), tank, k * 0.05, 0.34, 0.19); }
  put(new THREE.PlaneGeometry(0.88, 0.5), drawn(0.88, 0.5, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, light ? '#BFE6F2' : '#3E86B8'); r.addColorStop(1, light ? '#7CC2DC' : '#1D3A6B'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; for (const x of [0.1, 0.42, 0.7]) { g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * (x + 0.09), 0); g.lineTo(w * (x + 0.02), h); g.lineTo(w * (x - 0.16), h); g.fill(); } g.fillStyle = c('honey'); g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.86); g.quadraticCurveTo(w * 0.3, h * 0.8, w * 0.55, h * 0.88); g.quadraticCurveTo(w * 0.8, h * 0.94, w, h * 0.84); g.lineTo(w, h); g.fill(); }), tank, 0, 0.88, -0.1);
  for (const y of [0.63, 1.14]) put(box(0.94, 0.03, 0.34), c('black'), tank, 0, y, 0); for (const x of [-0.455, 0.455]) put(box(0.02, 0.5, 0.32), c('black'), tank, x, 0.88, 0);
  const weeds = [-0.34, -0.27, 0.3].map((x, i) => { const g = group(tank, x, 0.66, -0.04); for (let k = 0; k < 4; k++) put(new THREE.SphereGeometry(0.03, 10, 8), c('cactus'), g, (k % 2 ? 0.012 : -0.012), 0.04 + k * (0.05 + i * 0.008), 0).scale.set(0.5, 1.3, 0.5); return g; });
  put(box(0.1, 0.09, 0.06), c('coral-d'), tank, 0.12, 0.7, -0.05); put(new THREE.ConeGeometry(0.07, 0.07, 4), c('coral'), tank, 0.12, 0.78, -0.05);
  const fish = [['coral', -0.2, 0.92, 0.5], ['yellow', 0.1, 0.82, -0.36], ['pale', 0.24, 1.0, 0.42], ['violet', -0.05, 0.75, 0.3]].map(([n, x, y, v], i) => { const g = group(tank, x, y, 0.03 + i * 0.015); put(new THREE.SphereGeometry(0.04, 14, 10), c(n), g).scale.set(1.2, 0.75, 0.4); const tail = put(new THREE.ConeGeometry(0.03, 0.045, 3).rotateZ(-Math.PI / 2), c(n), g, -0.06, 0, 0); tail.scale.z = 0.3; put(new THREE.SphereGeometry(0.007, 8, 6), plain(c('black')), g, 0.028, 0.008, 0.015); return { g, tail, x, y, v }; });
  const crumbs = [0, 1, 2, 3, 4].map((i) => { const n = put(new THREE.SphereGeometry(0.007, 8, 6), plain(c('peach')), tank, (i - 2) * 0.05, 1.1, 0.06); n.visible = false; return n; }); let meal = 9;
  parts.swim = (t) => {      // they cross the tank; for a few seconds after a press they come up for the crumbs
    const hungry = soft(meal / 0.8) * (1 - soft((meal - 3.4) / 1.4));
    fish.forEach((f, i) => { const a = t * f.v + i * 1.9, x = Math.sin(a) * 0.34, dir = Math.cos(a) * f.v; f.g.position.x = x + (Math.sin(t * 2 + i * 2) * 0.09 - x) * hungry; f.g.position.y = f.y + Math.sin(t * 1.3 + i) * 0.018 + (1.03 + i * 0.012 - f.y) * hungry; f.g.rotation.y = dir > 0 ? 0 : Math.PI; f.tail.rotation.y = Math.sin(t * 9 + i) * 0.5; });
    weeds.forEach((w, i) => { w.rotation.z = Math.sin(t * 0.9 + i) * 0.09; });
  };
  toy('aquarium', tank, t('Feed the fish'), 5, (t) => { meal = t >= 5 ? 9 : t; crumbs.forEach((n, i) => { const k = t - i * 0.12; n.visible = t < 5 && k > 0 && k < 2.4; n.position.y = 1.1 - Math.max(0, k) * 0.05; }); }); parts.swim(0);

  /* ---------- a map of the street: the colours of the four buildings ---------- */
  tag(frame(wall, -1.62, 1.66, 0.8, 0.5, drawn(0.8, 0.5, (g, w, h) => {
    g.fillStyle = c('page'); g.fillRect(0, 0, w, h); g.fillStyle = c('page-d'); g.fillRect(0, h * 0.74, w, h * 0.09); g.strokeStyle = c('page'); g.setLineDash([w * 0.03, w * 0.025]); g.lineWidth = h * 0.012; g.beginPath(); g.moveTo(0, h * 0.785); g.lineTo(w, h * 0.785); g.stroke();
    [['coral-d', 0.05, 0.16], ['coral', 0.2, 0.44], ['cyan', 0.38, 0.48], ['violet', 0.56, 0.24], ['peach', 0.72, 0.2]].forEach(([n, x, t]) => { g.fillStyle = c(n); g.fillRect(w * x, h * (0.74 - t), w * 0.12, h * t); }); g.fillStyle = c('coral'); g.fillRect(w * 0.9, h * 0.62, w * 0.035, h * 0.12);
    g.fillStyle = c('page-ink'); g.font = `700 ${h * 0.09}px ${paintFont()}`; g.fillText(t('The street'), w * 0.05, h * 0.15, w * 0.9);
  }), 0.022, c('furn-l')), { spot: 'door' });
}
