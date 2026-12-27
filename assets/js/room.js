/* The room in 3D. It draws the room and moves the camera; it knows nothing about single pages.
   app.js says which address is open, routes.js says where the camera goes for it, and the free part of the window is
   measured from whatever text that address shows. Same interface as scene.js, the flat room, which takes over
   when a device has no 3D or cannot keep up. A frame is drawn only while something moves. */
import * as THREE from './vendor/three.module.min.js';
import { ROOM, ROUTES, find } from './routes.js?v=6';
import { createMe } from './me.js?v=3';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const txt = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

/* ---------- the room itself, built for one theme ---------- */
function build(gl, light, { fav, folders, wake }) {
  const scene = new THREE.Scene(), parts = { guitars: {} };
  scene.background = new THREE.Color(light ? '#C6C2DC' : '#14122A');
  /* the text on the walls is read from the page, so nothing is written twice */
  const jobs = $$('#hiring .cv li').map((li) => {
    const d = $('div', li), org = txt($('b', d)), text = txt($('p', d));
    return { when: txt($('span', li)), org, role: txt(d).replace(org, '').replace(text, '').trim(), text };
  });
  const papers = $$('li', $('.paper-list')).map((li) => ({ title: txt($('.paper__title', li)) }));

  /* the flat room's own colours, from home.css. No lights and no shadows: every face has one plain tone */
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim();
  const TONES = new THREE.DataTexture(new Uint8Array([176, 176, 212, 255]), 4, 1, THREE.RedFormat); TONES.minFilter = TONES.magFilter = THREE.NearestFilter; TONES.needsUpdate = true;
  scene.add(new THREE.AmbientLight('#FFFFFF', 0.35)); const sun = new THREE.DirectionalLight('#FFFFFF', 2.75); sun.position.set(-0.35, 1, 0.8); scene.add(sun);
  const mats = new Map(); let own = '';      // each wall has its own materials, so that it can fade alone
  const mat = (color, both) => { const k = own + color + !!both; if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color, gradientMap: TONES, side: both ? THREE.DoubleSide : THREE.FrontSide })); return mats.get(k); };
  const plain = (color) => new THREE.MeshBasicMaterial({ color });
  const put = (geometry, m, parent, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geometry, typeof m === 'string' ? mat(m) : m); n.position.set(x, y, z); parent.add(n); return n; };
  const group = (parent, x, y, z, size = 1, turn = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(size); g.rotation.y = turn; parent.add(g); return g; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
  const tag = (g, t) => { g.traverse((n) => { if (n.isMesh) n.userData.tag = t; }); return g; };
  function pad(w, h, d, r) {      // a cushion: a rounded shape with a depth
    const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -d / 2);
  }
  function drawn(w, h, draw, px = 512) {
    const n = document.createElement('canvas'); n.width = px; n.height = Math.round(px * h / w); draw(n.getContext('2d'), n.width, n.height);
    const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t });
  }
  const loader = new THREE.TextureLoader();
  const bar = (g, color, x, y, w, h) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  const frame = (parent, x, y, w, h, face, edge = 0.03, color = c('black')) => { const g = group(parent, x, y, 0.02); put(box(w + edge * 2, h + edge * 2, 0.03), plain(color), g); put(new THREE.PlaneGeometry(w, h), face, g, 0, 0, 0.016); return g; };

  /* ---------- the shell ---------- */
  const { w: W, h: H, back: BACK, front } = ROOM, D = front - BACK, mid = (front + BACK) / 2;
  put(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), plain(c('floor')), scene, 0, 0, mid);
  const wall = (len, color, x, z, turn) => { const g = group(scene, x, 0, z, 1, turn); put(new THREE.PlaneGeometry(len, H), plain(color), g, 0, H / 2, 0); put(new THREE.PlaneGeometry(len, 0.07), plain(c('furn-d')), g, 0, 0.035, 0.006); return group(g, 0, 0, 0); };
  const shade = new THREE.Color(c('wall')).lerp(new THREE.Color(c('black')), light ? 0.09 : 0.36);
  put(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), plain(shade), scene, 0, H, mid);
  /* each wall is a group: x runs to the viewer's right along it, y up, z out into the room */
  const back = wall(W, c('wall'), 0, BACK, 0), left = wall(D, shade, -W / 2, mid, Math.PI / 2), right = wall(D, shade, W / 2, mid, -Math.PI / 2); wall(W, c('wall'), 0, front, Math.PI);
  parts.walls = [[0, back], [-90, left], [90, right]];      // what stands at a wall, and the way the camera looks at it

  /* ---------- left wall: résumé, career log, papers ---------- */
  own = 'left';
  tag(frame(left, 0, 1.5, 0.78, 1.08, drawn(0.78, 1.08, (g, w, h) => {
    g.fillStyle = c('page'); g.fillRect(0, 0, w, h); g.fillStyle = c('page-ink'); g.font = `700 ${w * 0.085}px "JetBrains Mono"`; g.fillText(txt($('#hiring h2')), w * 0.1, h * 0.13);
    bar(g, c('page-d'), w * 0.1, h * 0.17, w * 0.62, h * 0.018);
    jobs.forEach((j, i) => { const y = h * (0.27 + i * 0.112); bar(g, i ? c('lav') : c('coral'), w * 0.1, y, w * 0.13, h * 0.018); bar(g, c('page-ink'), w * 0.3, y, w * (0.22 + (i * 7 % 5) * 0.03), h * 0.018); bar(g, c('page-d'), w * 0.3, y + h * 0.036, w * 0.58, h * 0.014); });
  })), { spot: 'hiring' });
  const LOG_W = 1.1, LOG_H = 1.02;
  parts.log = (job) => drawn(LOG_W, LOG_H, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('dim'); g.fillRect(w * 0.115, h * 0.14, w * 0.012, h * 0.74);
    jobs.forEach((j, i) => { const y = h * (0.14 + i * 0.148); g.fillStyle = i === job ? c('coral') : c('lav'); g.beginPath(); g.arc(w * 0.121, y, w * 0.026, 0, 7); g.fill(); g.fillStyle = i === job ? '#FFFFFF' : c('pale'); g.font = `700 ${w * 0.066}px "JetBrains Mono"`; g.fillText(j.org, w * 0.2, y + h * 0.01); g.fillStyle = c('lav'); g.font = `500 ${w * 0.042}px "JetBrains Mono"`; g.fillText(j.when, w * 0.2, y + h * 0.066); });
  });
  const log = tag(frame(left, 1.35, 1.5, LOG_W, LOG_H, parts.log(0)), { spot: 'experience' }); parts.logFace = log.children[1];
  papers.slice(0, 5).forEach((p, i) => { const top = i < 3; tag(frame(left, -1.3 + (top ? i - 1 : i - 3.5) * 0.46, top ? 1.78 : 1.18, 0.33, 0.45, drawn(0.33, 0.45, (g, w, h) => {
    g.fillStyle = c('page'); g.fillRect(0, 0, w, h); bar(g, i ? c('violet') : c('coral'), w * 0.12, h * 0.12, w * 0.6, h * 0.04); bar(g, i ? c('violet') : c('coral'), w * 0.12, h * 0.19, w * 0.4, h * 0.04); for (let k = 0; k < 8; k++) bar(g, c('page-d'), w * 0.12, h * (0.32 + k * 0.072), w * (0.76 - k * 5 % 4 * 0.07), h * 0.022);
  }, 256), 0.018, c('furn-l')), { spot: 'academic' }); });
  const plant = (parent, x, y, z, s) => { const g = group(parent, x, y, z, s); put(rod(0.1, 0.075, 0.17), c('coral'), g, 0, 0.085, 0); const leaf = new THREE.SphereGeometry(1, 12, 8); for (const [a, b, r] of [[0, 0.33, 0], [-0.06, 0.28, 0.45], [0.06, 0.28, -0.45]]) { const n = put(leaf, c('cactus'), g, a, b, 0); n.scale.set(0.045, 0.17, 0.045); n.rotation.z = r; } return g; };
  for (const [x, w] of [[-1.3, 1.25], [1.35, 1.1]]) { put(box(w, 0.4, 0.3), c('furn'), left, x, 0.24, 0.17); put(box(w + 0.06, 0.03, 0.34), c('furn-l'), left, x, 0.455, 0.17); for (const k of [-1, 1]) { put(box(w / 2 - 0.05, 0.32, 0.01), c('furn-l'), left, x + k * w / 4, 0.24, 0.325); put(box(0.1, 0.014, 0.012), plain(c('black')), left, x + k * w / 4, 0.33, 0.336); } }
  plant(left, -1.72, 0.47, 0.17, 0.8); plant(left, 1.7, 0.47, 0.17, 0.8); ['coral', 'lav', 'honey'].forEach((n, i) => put(box(0.26 - i * 0.03, 0.035, 0.18), c(n), left, -0.95, 0.488 + i * 0.035, 0.17)); ['violet', 'pale'].forEach((n, i) => put(box(0.26 - i * 0.04, 0.035, 0.18), c(n), left, 1.1, 0.488 + i * 0.035, 0.17));

  /* ---------- back wall: window, desk, shelf ---------- */
  own = 'back';
  const win = frame(back, -1.78, 1.62, 0.82, 0.95, drawn(0.82, 0.95, (g, w, h) => {
    g.fillStyle = c('sky'); g.fillRect(0, 0, w, h); g.fillStyle = light ? c('honey') : c('yellow'); g.beginPath(); g.arc(w * 0.72, h * 0.24, w * 0.085, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { const x = i * w / 7, t = h * (0.52 + (i * 29 % 11) / 40); g.fillStyle = light ? c('furn-l') : c('screen'); g.fillRect(x, t, w / 7 + 1, h); for (let a = 0; a < 2; a++) for (let b = 0; b < 7; b++) if ((a * 3 + b * 5 + i) % 4 < 1) { g.fillStyle = light ? c('page-d') : c('peach'); g.fillRect(x + w * (0.03 + a * 0.055), t + h * (0.04 + b * 0.065), w * 0.022, h * 0.028); } }
  }), 0.045, c('furn')); put(box(0.03, 0.95, 0.02), plain(c('furn')), win, 0, 0, 0.02); put(box(0.82, 0.03, 0.02), plain(c('furn')), win, 0, 0, 0.02); put(box(0.98, 0.05, 0.12), c('furn-l'), win, 0, -0.54, 0.05);

  const desk = group(back, -0.55, 0, 0.42);
  put(box(2, 0.045, 0.6), c('furn-l'), desk, 0, 0.62, 0); for (const x of [-0.93, 0.93]) put(box(0.05, 0.6, 0.5), c('furn-d'), desk, x, 0.3, 0);
  const cab = put(box(0.4, 0.42, 0.48), c('furn'), desk, 0.68, 0.385, 0); for (const y of [0.09, -0.09]) put(box(0.12, 0.014, 0.012), plain(c('black')), cab, 0, y, 0.246);
  put(box(0.05, 0.16, 0.03), c('black'), desk, 0, 0.72, -0.18); put(box(0.3, 0.014, 0.16), c('black'), desk, 0, 0.65, -0.16);
  put(box(1.06, 0.68, 0.03), plain(c('black')), desk, 0, 1.08, -0.18);
  const code = drawn(1, 0.625, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('glass'); g.fillRect(0, 0, w * 0.17, h); for (let i = 0; i < 6; i++) bar(g, i === 1 ? c('coral') : c('dim'), w * 0.04, h * (0.12 + i * 0.09), w * 0.08, h * 0.022);
    [[0, 'coral', 0.14, 'cyan', 0.12], [1, 'lav', 0.09, 'yellow', 0.2], [2, 'cyan', 0.17, 'lav', 0.1], [3, 'cyan', 0.1, 'coral', 0.07], [3, 'yellow', 0.15, 'lav', 0.08], [2, 'lav', 0.08, 'cyan', 0.14], [1, 'coral', 0.12, 'yellow', 0.09], [0, 'cyan', 0.1, 'lav', 0.05]].forEach(([d, a, u, b, v], i) => { const x = w * (0.22 + d * 0.035), y = h * (0.12 + i * 0.1); bar(g, c(a), x, y, w * u, h * 0.026); bar(g, c(b), x + w * (u + 0.02), y, w * v, h * 0.026); });
    g.fillStyle = c('glass'); g.beginPath(); g.roundRect(w * 0.68, h * 0.1, w * 0.26, h * 0.76, 10); g.fill(); [0.5, 0.42, 0.46, 0.34, 0.28, 0.2].forEach((y, i) => bar(g, i % 3 ? c('cyan') : c('coral'), w * (0.715 + i * 0.034), h * y, w * 0.013, h * 0.17));
  }, 1024);
  const glass = parts.glass = put(new THREE.PlaneGeometry(1, 0.625), code, desk, 0, 1.08, -0.163); glass.userData.tag = { spot: 'code' };
  /* the desk's screen shows a project's picture, or code when nothing is open */
  let covered = null; parts.cover = (url) => { if (covered) { covered.map.dispose(); covered.dispose(); covered = null; } if (!url) { glass.material = code; return; } const t = loader.load(url, wake); t.colorSpace = THREE.SRGBColorSpace; glass.material = covered = new THREE.MeshBasicMaterial({ map: t }); };
  put(box(0.46, 0.014, 0.13), c('lav'), desk, -0.02, 0.65, 0.13); put(box(0.055, 0.016, 0.085), c('lav'), desk, 0.32, 0.65, 0.13);
  put(rod(0.033, 0.03, 0.075), c('coral'), desk, -0.46, 0.68, 0.13);
  const lamp = group(desk, -0.8, 0.642, -0.06); put(rod(0.07, 0.07, 0.014), c('black'), lamp, 0, 0.007, 0); put(rod(0.007, 0.007, 0.32, 8), c('black'), lamp, 0, 0.16, 0); put(rod(0.055, 0.1, 0.12), plain(c('yellow')), lamp, 0, 0.36, 0); tag(lamp, { spot: 'lamp' });
  const cell = group(desk, 0.62, 0.65, 0.12, 1, -0.2); put(box(0.08, 0.012, 0.15), c('black'), cell); put(new THREE.PlaneGeometry(0.068, 0.136).rotateX(-Math.PI / 2), plain(c('coral')), cell, 0, 0.0065, 0); tag(cell, { spot: 'contact' }); parts.cell = cell;
  const chair = parts.chair = group(back, 0, 0, 0, 0.8); parts.sit = (on) => { chair.position.set(on ? -0.55 : -1.8, 0, on ? 0.82 : 0.6); chair.rotation.y = on ? 0 : 0.6; }; parts.sit(false); put(pad(0.46, 0.5, 0.06, 0.09), c('violet'), chair, 0, 0.86, 0.22); put(box(0.46, 0.07, 0.44), c('violet'), chair, 0, 0.47, 0); put(rod(0.022, 0.022, 0.4, 10), c('black'), chair, 0, 0.24, 0); put(rod(0.22, 0.24, 0.03), c('black'), chair, 0, 0.03, 0);

  const shelf = group(back, 1.6, 0, 0.16);
  put(box(1.36, 1.6, 0.02), plain(c('furn-d')), shelf, 0, 0.8, -0.14); for (const x of [-0.68, 0.68]) put(box(0.03, 1.6, 0.28), c('furn'), shelf, x, 0.8, 0); for (const y of [0.05, 0.5, 0.95, 1.59]) put(box(1.36, 0.03, 0.28), c('furn-l'), shelf, 0, y, 0);
  const TINT = { flutter: c('cyan'), python: c('lav'), project: c('violet'), product: c('coral'), personal: c('peach') };
  parts.folders = folders.map(({ id, short }, i) => { const g = group(shelf, -0.5 + i * 0.25, 1.135, 0.02); put(box(0.17, 0.34, 0.2), TINT[id] || c('lav'), g); put(new THREE.PlaneGeometry(0.1, 0.22), drawn(0.1, 0.22, (d, w, h) => { d.fillStyle = c('page'); d.fillRect(0, 0, w, h); d.translate(w * 0.62, h / 2); d.rotate(-Math.PI / 2); d.fillStyle = c('page-ink'); d.textAlign = 'center'; d.font = `700 ${w * 0.36}px "JetBrains Mono"`; d.fillText(short, 0, 0, h * 0.9); }, 128), g, 0, 0.03, 0.101); return tag(g, { folder: id }); });
  ['lav', 'coral', 'pale', 'violet', 'honey'].forEach((n, i) => { put(box(0.055, 0.25 + i % 3 * 0.03, 0.17), c(n), shelf, -0.56 + i * 0.066, 0.64 + i % 3 * 0.015, 0).userData.tag = { spot: 'books' }; });
  plant(shelf, 0.42, 0.515, 0, 0.62); plant(shelf, -0.42, 1.605, 0, 0.9); put(box(0.52, 0.27, 0.2), c('furn-l'), shelf, -0.3, 0.2, 0.01); put(box(0.52, 0.27, 0.2), c('furn-l'), shelf, 0.3, 0.2, 0.01);

  /* ---------- right wall: a place to rest ---------- */
  own = 'right';
  put(new THREE.CircleGeometry(0.8, 48).rotateX(-Math.PI / 2), plain(c('drape')), right, 0.5, 0.004, 1.25);
  const sofa = group(right, 0.5, 0, 0.42, 0.78); put(box(2.1, 0.2, 0.8), c('coral-d'), sofa, 0, 0.22, 0); put(pad(2.1, 0.62, 0.2, 0.1), c('coral-d'), sofa, 0, 0.55, -0.3); for (const x of [-0.98, 0.98]) put(pad(0.2, 0.46, 0.8, 0.08), c('coral-d'), sofa, x, 0.36, 0.01); for (const x of [-0.44, 0.44]) put(box(0.85, 0.13, 0.62), c('coral'), sofa, x, 0.385, 0.08); const pillow = put(pad(0.34, 0.34, 0.1, 0.07), c('yellow'), sofa, -0.62, 0.62, -0.08); pillow.rotation.z = 0.2; for (const x of [-0.9, 0.9]) for (const z of [-0.3, 0.3]) put(rod(0.02, 0.02, 0.12, 8), c('black'), sofa, x, 0.06, z);
  const table = group(right, 0.5, 0, 1.3, 0.72); put(rod(0.38, 0.38, 0.035, 40), c('furn-l'), table, 0, 0.36, 0); put(rod(0.03, 0.03, 0.34, 10), c('black'), table, 0, 0.17, 0); put(rod(0.18, 0.18, 0.02), c('black'), table, 0, 0.01, 0);
  ['coral', 'violet', 'cyan'].forEach((n, i) => { put(box(0.17, 0.018, 0.22), c(n), table, -0.13, 0.388 + i * 0.019, 0).rotation.y = 0.15 + i * 0.2; });
  const stick = group(table, 0.15, 0.4, 0.03, 1, -0.4); put(box(0.13, 0.03, 0.065), c('pale'), stick); for (const x of [-0.055, 0.055]) put(box(0.036, 0.03, 0.07), c('pale'), stick, x, 0, 0.045); tag(table, { spot: 'games' });
  fav.posters.slice(0, 3).forEach((p, i) => tag(frame(right, 0.5 + (i - 1) * 0.58, 1.75, 0.42, 0.6, drawn(0.42, 0.6, (g, w, h) => {
    const [a, b, d] = [[c('sky'), c('peach'), c('coral')], [c('coral-d'), c('black'), c('pale')], [c('yellow'), c('page-ink'), c('page-ink')]][i]; g.fillStyle = a; g.fillRect(0, 0, w, h);
    if (i === 0) { bar(g, d, w * 0.2, h * 0.32, w * 0.6, h * 0.16); bar(g, b, w * 0.12, h * 0.42, w * 0.76, h * 0.14); }
    if (i === 1) { g.fillStyle = b; g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.22, Math.PI, 0); g.lineTo(w * 0.8, h * 0.6); g.lineTo(w * 0.2, h * 0.6); g.fill(); }
    if (i === 2) { g.fillStyle = b; g.beginPath(); g.arc(w / 2, h * 0.37, w * 0.24, 0, 7); g.fill(); bar(g, a, w * 0.34, h * 0.4, w * 0.32, h * 0.035); }
    g.fillStyle = d; g.textAlign = 'center'; g.font = `700 ${w * 0.115}px "JetBrains Mono"`; g.fillText(p.title, w / 2, h * 0.8, w * 0.86);
  }, 384), 0.022), { spot: 'films' }));
  function guitar(body, trim, electric) {
    const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, -0.24); s.bezierCurveTo(0.24, -0.25, 0.22, 0, 0.115, 0.03); s.bezierCurveTo(0.09, 0.05, 0.17, 0.1, 0.14, 0.18);
    if (electric) { s.bezierCurveTo(0.12, 0.22, 0.07, 0.19, 0.045, 0.13); s.lineTo(-0.045, 0.13); s.bezierCurveTo(-0.06, 0.2, -0.11, 0.24, -0.14, 0.18); } else { s.bezierCurveTo(0.12, 0.23, 0.04, 0.24, 0, 0.235); s.bezierCurveTo(-0.04, 0.24, -0.12, 0.23, -0.14, 0.18); }
    s.bezierCurveTo(-0.17, 0.1, -0.09, 0.05, -0.115, 0.03); s.bezierCurveTo(-0.22, 0, -0.24, -0.25, 0, -0.24);
    put(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 14 }), plain(body), g); if (electric) for (const y of [-0.06, 0.05]) put(box(0.09, 0.024, 0.008), plain(trim), g, 0, y, 0.044); else put(new THREE.CircleGeometry(0.045, 24), plain(trim), g, 0, 0.05, 0.042);
    put(box(0.11, 0.018, 0.008), plain(trim), g, 0, -0.13, 0.044); put(box(0.045, 0.6, 0.016), plain(c('honey')), g, 0, 0.44, 0.045); put(box(0.07, 0.13, 0.016), plain(body), g, 0, 0.79, 0.045); return g;
  }
  [[c('black'), c('pale'), true], [c('honey'), c('black'), true], [c('pale'), c('black'), false], [c('black'), c('honey'), false]].forEach(([a, b, e], i) => { const { id } = fav.guitars[i], up = i < 2, g = parts.guitars[id] = guitar(a, b, e); right.add(g); g.position.set(-1.82 + i % 2 * 0.44, up ? 1.52 : 0.5, 0.02); g.scale.setScalar(0.85); tag(g, { guitar: id }); });
  const gram = group(right, -0.72, 0, 0.34, 0.8); put(box(0.42, 0.5, 0.38), c('furn'), gram, 0, 0.25, 0); put(box(0.32, 0.1, 0.3), c('honey'), gram, 0, 0.55, 0); put(rod(0.13, 0.13, 0.012, 36), plain(c('black')), gram, 0, 0.606, 0); put(rod(0.04, 0.04, 0.014), plain(c('coral')), gram, 0, 0.607, 0);
  put(new THREE.LatheGeometry([[0.012, 0], [0.018, 0.14], [0.06, 0.27], [0.19, 0.36]].map((p) => new THREE.Vector2(...p)), 28), mat(c('maple'), true), gram, 0, 0.64, -0.11).rotation.set(0.7, 0, 0.12); tag(gram, { spot: 'music' });
  const tall = group(right, 1.68, 0, 0.35); put(rod(0.11, 0.11, 0.015), c('black'), tall, 0, 0.008, 0); put(rod(0.009, 0.009, 1.2, 8), c('black'), tall, 0, 0.6, 0); put(rod(0.09, 0.15, 0.19, 28), plain(c('yellow')), tall, 0, 1.24, 0); tag(tall, { spot: 'lamp' });

  parts.fade = (g, a) => {
    if (g.userData.a === a) return; g.userData.a = a; g.visible = a > 0;
    g.traverse((n) => { if (n.isMesh && n.material.transparent !== a < 1) { n.material.transparent = a < 1; n.material.needsUpdate = true; } if (n.isMesh) n.material.opacity = a; });
  };
  scene.updateMatrixWorld(true);
  return { scene, parts };
}

/* ---------- the camera, the dots and the pointer ---------- */
export async function createRoom(svg, hooks, { fav, folders, calm }) {
  if (navigator.deviceMemory && navigator.deviceMemory <= 1) throw new Error('Too little memory for 3D');
  const canvas = document.createElement('canvas'); canvas.id = 'room'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });      // throws when there is no WebGL
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
  gl.setPixelRatio(ratio); gl.toneMapping = THREE.NoToneMapping;      // the colours stay exactly those of home.css
  await Promise.all(['700 20px "JetBrains Mono"', '400 20px Inter', '700 20px Inter'].map((f) => document.fonts.load(f)));
  svg.innerHTML = ''; svg.before(canvas);      // the empty svg stays on top and takes the pointer, as for the flat room

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40), V = (a) => new THREE.Vector3(...a), rad = Math.PI / 180;
  const view = () => ({ t: V([0, 1.1, 0]), yaw: 0, pitch: 0, dist: 4, ox: 0, oy: 0 }), cam = view(), goal = view(), eye = V([0, 0, 0]), TURN = ['yaw', 'pitch', 'dist', 'ox', 'oy'];
  let room = null, me = null, key = 'welcome', vw = 1, vh = 1, raf = 0, last = 0, slow = 0, frames = 0, cur = 0, list = [], fresh = true, open = null, shown = null, job = 0, ringing = null, dead = false;

  function paint() {
    const light = document.documentElement.dataset.theme === 'light', old = room;
    room = build(gl, light, { fav, folders, wake }); room.parts.cover(shown);
    const was = me; me = createMe({ calm, fav, small: phone, wake }); room.scene.add(me.root); if (was) { const p = was.state(); was.destroy(); me.at(p.x, p.z, p.leave); } me.go(find(key).me, key.split('/')[1], !was);
    if (old) { old.scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } }); }
    mark(); wake();
  }
  const mark = () => { const f = room.parts.logFace; f.material.map.dispose(); f.material.dispose(); f.material = room.parts.log(job); };

  /* what the open page leaves free: a box as wide as the window pushes from below, any other from its own side */
  const upright = () => innerWidth <= 820 && innerWidth / innerHeight <= 1.5 || innerWidth / innerHeight <= 0.9;      // same rule as the portrait block in home.css
  function free() {
    const f = { l: 16, r: vw - 16, t: 72, b: vh - 16 }, nav = $('.bar__nav').getBoundingClientRect(), bar = $('.bar').getBoundingClientRect();
    f.t = bar.bottom + 8; if (nav.width && nav.top > vh / 2) f.b = nav.top - 8;
    for (const n of $$('.view.is-on :is(.panel, .sheet, .contact, .detail, .catalog, .hud--now, .home)')) {
      const b = n.getBoundingClientRect(); if (!b.width || !b.height) continue;
      if (b.width > vw * 0.7) f.b = Math.min(f.b, b.top - 8); else if (b.left + b.width / 2 > vw / 2) f.r = Math.min(f.r, b.left - 20); else f.l = Math.max(f.l, b.right + 20);
    }
    return f;
  }
  function aim(jump) {
    const row = find(key), s = upright() && row.phone ? { ...row, ...row.phone } : row, f = free(), k = Math.tan(camera.fov * rad / 2);
    const fw = Math.max(120, f.r - f.l) / vw, fh = Math.max(110, f.b - f.t) / vh;
    goal.t.set(...s.at); goal.yaw = s.yaw * rad; goal.pitch = s.pitch * rad; goal.dist = Math.max(s.see[1] / (2 * k * fh), s.see[0] / (2 * k * camera.aspect * fw));
    goal.ox = vw / 2 - (f.l + f.r) / 2; goal.oy = vh / 2 - (f.t + f.b) / 2;
    if (jump || calm) { cam.t.copy(goal.t); for (const n of TURN) cam[n] = goal[n]; }
    wake();
  }
  function wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } }

  const dot = V([0, 0, 0]);
  const place = (x, y, z) => { dot.set(x, y, z).project(camera); return [(dot.x + 1) / 2 * vw, (1 - dot.y) / 2 * vh, dot.z < 1]; };
  function tick(now) {
    raf = 0; if (!room) return;
    const gap = last ? now - last : 16, dt = Math.min(0.05, gap / 1000), e = calm ? 1 : 1 - Math.exp(-3.4 * dt), s = find(key); last = now;
    /* the camera turns about the middle of the room: the angle moves, not the straight line between two points */
    let busy = cam.t.distanceTo(goal.t) > 0.002; if (busy) cam.t.lerp(goal.t, e); else cam.t.copy(goal.t);
    for (const n of TURN) { const d = goal[n] - cam[n]; if (Math.abs(d) > (n[0] === 'o' ? 0.4 : 0.001)) { cam[n] += d * e; busy = true; } else cam[n] = goal[n]; }
    eye.set(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist).add(cam.t); camera.position.copy(eye); camera.lookAt(cam.t);
    for (const [deg, g] of room.parts.walls) { const x = Math.min(1, Math.max(0, (Math.abs(cam.yaw / rad - deg) - 45) / 35)); room.parts.fade(g, 1 - x * x * (3 - 2 * x)); }      // only the wall in front keeps its things
    if (me.tick(now, dt, cam.yaw)) busy = true; room.parts.sit(me.seated()); const holds = me.holds(); room.parts.cell.visible = holds !== 'phone'; for (const id in room.parts.guitars) room.parts.guitars[id].visible = holds !== id;
    camera.setViewOffset(vw, vh, cam.ox, cam.oy, vw, vh); camera.updateMatrixWorld();

    room.parts.folders.forEach((g, i) => { const to = key === 'work/' + folders[i].id || key === 'work' && i === cur ? 0.09 : 0.02, d = to - g.position.z; g.position.z += d * (calm ? 1 : Math.min(1, dt * 12)); if (Math.abs(d) > 0.001) busy = true; });
    for (const id in room.parts.guitars) { const to = ringing === id && !calm ? Math.sin(now / 26) * 0.012 : 0, g = room.parts.guitars[id]; if (g.rotation.z !== to) g.rotation.z = to; if (ringing === id) busy = true; }

    gl.render(room.scene, camera);
    if (key.split('/')[0] === 'home') hooks.pins(Object.entries(ROUTES).filter(([, r]) => r.pin).map(([id, r]) => { const [x, y, ahead] = place(...r.pin); return [id, ahead && r.yaw === s.yaw ? x : -99, y]; }));
    if (s.glass && open) { const [x, y] = place(s.at[0] - 0.5, s.at[1] + 0.3125, s.at[2]), [x2, y2] = place(s.at[0] + 0.5, s.at[1] - 0.3125, s.at[2]); hooks.live({ x, y, w: x2 - x, h: y2 - y }); }

    /* a device that cannot keep up gets fewer pixels, then the flat room. Gaps of a background tab do not count */
    if (++frames > 20 && frames < 260 && gap > 48 && gap < 400 && ++slow === 25) { slow = 0; if (ratio > 1) { ratio = 1; gl.setPixelRatio(1); gl.setSize(vw, vh, false); } else { hooks.slow(); return; } }
    if (busy && !raf) raf = requestAnimationFrame(tick);
  }

  /* ---------- pressing things: every object carries what it opens ---------- */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  function hit(x, y) {
    if (open) return null;
    at.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(at, camera);
    const h = ray.intersectObjects([me.root, ...room.parts.walls.filter(([d]) => d === find(key).yaw).map(([, g]) => g)], true)[0]; return h && h.object.userData.tag || null;
  }
  const spotOf = (t) => (!t ? null : t.folder ? { spot: 'work', folder: t.folder } : t.guitar ? { spot: 'guitars' } : t.item ? { spot: 'work' } : t);
  const lost = () => hooks.slow(); canvas.addEventListener('webglcontextlost', lost);
  function resize() { vw = innerWidth; vh = innerHeight; camera.aspect = vw / vh; camera.updateProjectionMatrix(); gl.setSize(vw, vh, false); aim(true); }
  const watch = new ResizeObserver(resize);

  paint(); resize(); watch.observe(svg);
  let ring = 0;
  return {
    flat: false, wake, add() {}, deck() {}, play() {}, brew() {}, cols: () => 1, scroll: () => null, hit,
    show(view, title, address) { const was = key; key = address || view; if (key !== was) { svg.style.cursor = ''; me.go(find(key).me, key.split('/')[1]); } aim(); },
    note(i, address) { if (key !== address && document.documentElement.dataset.view === 'about') { key = address; me.go(find(key).me); aim(); } },
    folder(id, items) { list = items; fresh = true; $$('.pkg.is-cur').forEach((c) => c.classList.remove('is-cur')); wake(); },
    cursor(i) { cur = i; if (!fresh && list[i] && key.startsWith('work/')) { $$('.pkg.is-cur').forEach((c) => c.classList.remove('is-cur')); list[i].card.classList.add('is-cur'); list[i].card.scrollIntoView({ block: 'nearest' }); } fresh = false; wake(); },
    open(it) { open = it || null; const u = it && it.cover || null; if (u !== shown) { shown = u; room.parts.cover(u); wake(); } },
    job(i) { job = i; mark(); wake(); }, guitar() {}, theme: paint,
    strum(id, notes) { clearTimeout(ring); ringing = notes ? id : null; if (notes) ring = setTimeout(() => { ringing = null; wake(); }, (notes[notes.length - 1][0] + 1) * 1000); wake(); },
    pan() {},      // the camera is moved by addresses only
    pointer(x, y) { const t = hit(x, y); svg.style.cursor = t ? 'pointer' : ''; hooks.hover(spotOf(t)); }, leave() { hooks.hover(null); },
    tap(x, y) { hooks.pick(hit(x, y) || { empty: true }); },
    destroy() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); me.destroy(); canvas.removeEventListener('webglcontextlost', lost); gl.dispose(); canvas.remove(); svg.style.cursor = ''; }
  };
}
