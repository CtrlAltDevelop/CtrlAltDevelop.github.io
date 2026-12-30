/* The room in 3D. It draws the room and moves the camera; it knows nothing about single pages.
   app.js says which address is open, routes.js says where the camera goes for it, and the free part of the window is
   measured from whatever text that address shows. Same interface as scene.js, the flat room, which takes over
   when a device has no 3D or cannot keep up. A frame is drawn only while something moves. */
import * as THREE from './vendor/three.module.min.js';
import { t, paintFont } from './i18n.js?v=1';
import { ROOM, ROUTES, SPOTS, GLASS, find } from './routes.js?v=12';
import { createScreens, SCREEN_MS } from './screens.js?v=2';
import { createMe } from './me.js?v=13';
import { furnishDoor, furnishDesk } from './room-door.js?v=5';
import { furnishSill } from './room-season.js?v=2';
import { season, drawFall } from './season.js?v=1';
import { furnishGuitars, furnishGames } from './room-play.js?v=2';
import { furnishPapers } from './room-papers.js?v=2';
import { furnishScreens } from './room-desk.js?v=3';
import { furnishPast } from './room-time.js?v=1';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const txt = (n) => (n ? n.textContent.replace(/\s+/g, ' ').trim() : '');
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

/* ---------- the room itself, built for one theme ---------- */
function build(gl, light, { fav, folders, screens, wake }) {
  const scene = new THREE.Scene(), parts = { guitars: {}, toys: {} };
  scene.background = new THREE.Color(light ? '#C6C2DC' : '#14122A');
  /* the text on the walls is read from the page, so nothing is written twice */
  const jobs = $$('#hiring .cv li').map((li) => {
    const d = $('div', li), org = txt($('b', d)), text = txt($('p', d));
    return { when: txt($('span', li)), org, role: txt(d).replace(org, '').replace(text, '').trim(), text };
  });
  const papers = $$('li', $('.paper-list')).map((li) => ({ id: li.dataset.id, name: li.dataset.name, title: txt($('.paper__title', li)) }));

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
  /* a toy: something that moves when it is pressed. step gets the seconds since then, and leaves it at rest at the end */
  const toy = (id, g, name, secs, step) => { parts.toys[id] = { name, secs, step }; return tag(g, { toy: id }); };
  const soft = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const loose = (geometry, color, parent, x, y, z) => { const n = put(geometry, new THREE.MeshBasicMaterial({ color, transparent: true }), parent, x, y, z); n.userData.loose = true; n.visible = false; n.raycast = () => {}; return n; };      // steam, notes: they fade by themselves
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
  const back = wall(W, c('wall'), 0, BACK, 0), left = wall(D, shade, -W / 2, mid, Math.PI / 2), right = wall(D, shade, W / 2, mid, -Math.PI / 2); const exit = wall(W, c('wall'), 0, front, Math.PI);
  parts.walls = [[0, back], [-90, left], [90, right], [180, exit]];      // what stands at a wall, and the way the camera looks at it

  /* ---------- left wall: résumé, career log, papers ---------- */
  own = 'left';
  parts.known = jobs;      // the jobs that have begun: all of them, or those of a stop of the timeline (room-time.js)
  const cv = () => drawn(0.78, 1.08, (g, w, h) => {
    g.fillStyle = c('page'); g.fillRect(0, 0, w, h); g.fillStyle = c('page-ink'); g.font = `700 ${w * 0.085}px ${paintFont()}`; g.fillText(txt($('#hiring h2')), w * 0.1, h * 0.13, w * 0.8);
    bar(g, c('page-d'), w * 0.1, h * 0.17, w * 0.62, h * 0.018);
    parts.known.forEach((j, i) => { const y = h * (0.27 + i * 0.112); bar(g, i ? c('lav') : c('coral'), w * 0.1, y, w * 0.13, h * 0.018); bar(g, c('page-ink'), w * 0.3, y, w * (0.22 + (i * 7 % 5) * 0.03), h * 0.018); bar(g, c('page-d'), w * 0.3, y + h * 0.036, w * 0.58, h * 0.014); });
  }), sheet = tag(frame(left, 0, 1.5, 0.78, 1.08, cv()), { spot: 'hiring' }).children[1]; parts.cv = () => { sheet.material.map.dispose(); sheet.material.dispose(); sheet.material = cv(); };
  const LOG_W = 1.1, LOG_H = 1.02;
  parts.log = (job) => drawn(LOG_W, LOG_H, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('dim'); if (parts.known.length) g.fillRect(w * 0.115, h * 0.14, w * 0.012, h * 0.148 * (parts.known.length - 1));
    parts.known.forEach((j, i) => { const y = h * (0.14 + i * 0.148); g.fillStyle = i === job ? c('coral') : c('lav'); g.beginPath(); g.arc(w * 0.121, y, w * 0.026, 0, 7); g.fill(); g.fillStyle = i === job ? '#FFFFFF' : c('pale'); g.font = `700 ${w * 0.066}px ${paintFont()}`; g.fillText(j.org, w * 0.2, y + h * 0.01, w * 0.77); g.fillStyle = c('lav'); g.font = `500 ${w * 0.042}px ${paintFont()}`; g.fillText(j.when, w * 0.2, y + h * 0.066, w * 0.77); });
  });
  const log = tag(frame(left, 1.35, 1.5, LOG_W, LOG_H, parts.log(0)), { spot: 'experience' }); parts.logFace = log.children[1];
  let pots = 0; const plant = (parent, x, y, z, s) => { const g = group(parent, x, y, z, s), top = group(g, 0, 0.15, 0); put(rod(0.1, 0.075, 0.17), c('coral'), g, 0, 0.085, 0); const leaf = new THREE.SphereGeometry(1, 12, 8); for (const [a, b, r] of [[0, 0.33, 0], [-0.06, 0.28, 0.45], [0.06, 0.28, -0.45]]) { const n = put(leaf, c('cactus'), top, a, b - 0.15, 0); n.scale.set(0.045, 0.17, 0.045); n.rotation.z = r; } return toy('plant' + pots++, g, t('Plant'), 1.8, (t) => { top.rotation.z = t < 1.8 ? Math.sin(t * 13) * 0.24 * Math.exp(-t * 2.2) : 0; }); };
  for (const [x, w] of [[-1.3, 1.25], [1.35, 1.1]]) { put(box(w, 0.4, 0.3), c('furn'), left, x, 0.24, 0.17); put(box(w + 0.06, 0.03, 0.34), c('furn-l'), left, x, 0.455, 0.17); for (const k of [-1, 1]) { put(box(w / 2 - 0.05, 0.32, 0.01), c('furn-l'), left, x + k * w / 4, 0.24, 0.325); put(box(0.1, 0.014, 0.012), plain(c('black')), left, x + k * w / 4, 0.33, 0.336); } }
  plant(left, -1.72, 0.47, 0.17, 0.8); plant(left, 1.7, 0.47, 0.17, 0.8); ['coral', 'lav', 'honey'].forEach((n, i) => put(box(0.26 - i * 0.03, 0.035, 0.18), c(n), left, -0.95, 0.488 + i * 0.035, 0.17)); ['violet', 'pale'].forEach((n, i) => put(box(0.26 - i * 0.04, 0.035, 0.18), c(n), left, 1.02, 0.488 + i * 0.035, 0.17));
  /* a can satellite: it goes up, opens its parachute and comes down */
  const can = parts.can = group(left, 1.38, 0.47, 0.19), ship = group(can, 0, 0, 0); put(rod(0.045, 0.045, 0.15), c('pale'), ship, 0, 0.085, 0); put(rod(0.0465, 0.0465, 0.04), c('coral'), ship, 0, 0.1, 0); put(rod(0.004, 0.004, 0.09, 6), c('lav'), ship, 0.02, 0.2, 0); put(rod(0.055, 0.055, 0.012), c('black'), can, 0, 0.006, 0);
  const flame = put(new THREE.ConeGeometry(0.03, 0.13, 12).rotateX(Math.PI), plain(c('yellow')), ship, 0, -0.055, 0), chute = group(ship, 0, 0.42, 0); put(new THREE.SphereGeometry(0.17, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(c('coral'), true), chute); for (const x of [-0.15, 0.15]) { const n = put(rod(0.003, 0.003, 0.3, 4), c('pale'), chute, x / 2, -0.13, 0); n.rotation.z = -x * 3.4; } flame.visible = chute.visible = false;
  toy('cansat', can, t('CanSat, 3rd place in 2019'), 6.6, (t) => { const up = t < 1 ? soft(t) : 1 - soft((t - 1.1) / 5.3), air = Math.sin(Math.max(0, Math.min(1, (t - 1) / 5.4)) * Math.PI); ship.position.set(Math.sin((t - 1) * 1.9) * 0.1 * air, 1.22 * up, 0.12 * Math.min(1, up * 4)); ship.rotation.z = Math.sin((t - 1) * 1.9 + 0.7) * 0.16 * air; flame.visible = t < 0.85; flame.scale.y = 1 + Math.sin(t * 50) * 0.25; chute.visible = t > 0.95 && t < 6.5; chute.scale.setScalar(Math.max(0.01, soft((t - 0.95) / 0.35) * (1 - soft((t - 6.2) / 0.3)))); });
  /* five balls on strings */
  const cradle = group(left, -1.34, 0.47, 0.17), balls = []; put(box(0.34, 0.016, 0.16), c('black'), cradle, 0, 0.008, 0); for (const x of [-0.16, 0.16]) for (const z of [-0.06, 0.06]) put(rod(0.005, 0.005, 0.26, 6), c('lav'), cradle, x, 0.14, z); for (const z of [-0.06, 0.06]) put(box(0.33, 0.01, 0.01), c('lav'), cradle, 0, 0.27, z);
  for (let i = 0; i < 5; i++) { const b = group(cradle, (i - 2) * 0.05, 0.27, 0); put(new THREE.SphereGeometry(0.025, 16, 12), c('pale'), b, 0, -0.18, 0); for (const z of [-1, 1]) { const n = put(rod(0.0018, 0.0018, 0.19, 4), c('pale'), b, 0, -0.085, z * 0.03); n.rotation.x = z * 0.33; } balls.push(b); }
  toy('cradle', cradle, t('Newton’s cradle'), 9, (t) => { const a = 0.75 * Math.exp(-t * 0.22) * (1 - soft((t - 7) / 2)), k = t < 0.4 ? soft(t / 0.4) : Math.cos((t - 0.4) * 6); balls[0].rotation.z = -a * Math.max(0, k); balls[4].rotation.z = a * Math.max(0, -k); });

  /* ---------- back wall: window, desk, shelf ---------- */
  own = 'back';
  const win = frame(back, -1.78, 1.62, 0.82, 0.95, drawn(0.82, 0.95, (g, w, h) => {
    const air = g.createLinearGradient(0, 0, 0, h); season().sky[light ? 'light' : 'dark'].forEach((n, i) => air.addColorStop(i / 2, n)); g.fillStyle = air; g.fillRect(0, 0, w, h); g.fillStyle = light ? c('honey') : c('yellow'); g.beginPath(); g.arc(w * 0.72, h * 0.24, w * 0.085, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { const x = i * w / 7, t = h * (0.52 + (i * 29 % 11) / 40); g.fillStyle = light ? c('furn-l') : c('screen'); g.fillRect(x, t, w / 7 + 1, h); for (let a = 0; a < 2; a++) for (let b = 0; b < 7; b++) if ((a * 3 + b * 5 + i) % 4 < 1) { g.fillStyle = light ? c('page-d') : c('peach'); g.fillRect(x + w * (0.03 + a * 0.055), t + h * (0.04 + b * 0.065), w * 0.022, h * 0.028); } }
    drawFall(g, w, h, light);      // the weather out there: season.js
  }), 0.045, c('furn')); put(box(0.03, 0.95, 0.02), plain(c('furn')), win, 0, 0, 0.02); put(box(0.82, 0.03, 0.02), plain(c('furn')), win, 0, 0, 0.02); put(box(0.98, 0.05, 0.12), c('furn-l'), win, 0, -0.54, 0.05);
  tag(win, { spot: 'city' });
  /* a clock with the time where he lives */
  const clock = group(back, 0.37, 1.84, 0.03), hands = [[0.075, 0.012, 'pale'], [0.11, 0.008, 'pale'], [0.115, 0.004, 'coral']].map(([l, w, n], i) => { const h = group(clock, 0, 0, 0.012 + i * 0.002); put(new THREE.PlaneGeometry(w, l).translate(0, l / 2 - 0.012, 0), plain(c(n)), h); return h; }); put(rod(0.15, 0.15, 0.02, 40).rotateX(Math.PI / 2), plain(c('furn-l')), clock, 0, 0, -0.008); put(new THREE.CircleGeometry(0.132, 40), plain(c('screen')), clock, 0, 0, 0.004); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; put(new THREE.CircleGeometry(i % 3 ? 0.004 : 0.008, 10), plain(c('lav')), clock, Math.sin(a) * 0.113, Math.cos(a) * 0.113, 0.006); }
  const zone = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', second: '2-digit' }); let spin = 0, clockText = '';
  let second = ''; parts.time = () => { if (!spin && second === Math.floor(Date.now() / 1000)) return clockText; second = Math.floor(Date.now() / 1000); const [h, m, s] = zone.format(new Date()).split(':').map(Number); [(h % 12 + m / 60) / 12, (m + s / 60) / 60, s / 60].forEach((k, i) => { hands[i].rotation.z = -(k + spin * (i + 1)) * Math.PI * 2; }); return clockText = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }; parts.time();
  toy('clock', clock, () => t('{time} in Mashhad. Turn back the years', { time: parts.time() }), 1.6, (t) => { spin = t < 1.6 ? -soft(t / 1.6) : 0; second = ''; }); tag(clock, { toy: 'clock', spot: 'time' });      // the hands turn back, and the time machine opens

  const desk = group(back, -0.55, 0, 0.42);
  put(box(2, 0.045, 0.6), c('furn-l'), desk, 0, 0.62, 0); for (const x of [-0.93, 0.93]) put(box(0.05, 0.6, 0.5), c('furn-d'), desk, x, 0.3, 0);
  const cab = put(box(0.4, 0.42, 0.48), c('furn'), desk, 0.68, 0.385, 0); for (const y of [0.09, -0.09]) put(box(0.12, 0.014, 0.012), plain(c('black')), cab, 0, y, 0.246);
  const drawer = group(cab, 0, 0.09, 0.24); put(box(0.36, 0.17, 0.014), c('furn-l'), drawer, 0, 0, 0.004); put(box(0.12, 0.014, 0.012), plain(c('black')), drawer, 0, 0, 0.015); put(box(0.32, 0.1, 0.3), c('furn-d'), drawer, 0, -0.03, -0.15);
  const duck = group(drawer, -0.03, 0, -0.09, 0.9, 0.5); put(new THREE.SphereGeometry(0.055, 16, 12), c('yellow'), duck, 0, 0.04, 0).scale.set(1, 0.8, 1.25); put(new THREE.SphereGeometry(0.036, 16, 12), c('yellow'), duck, 0, 0.105, 0.03); put(new THREE.ConeGeometry(0.015, 0.035, 8).rotateX(Math.PI / 2), c('coral'), duck, 0, 0.1, 0.075); for (const x of [-0.016, 0.016]) put(new THREE.SphereGeometry(0.006, 8, 6), c('black'), duck, x, 0.117, 0.06);
  toy('drawer', cab, t('Drawer'), 4.2, (t) => { const o = soft(t / 0.5) * (1 - soft((t - 3.6) / 0.5)); drawer.position.z = 0.24 + o * 0.2; duck.position.y = -0.03 + 0.09 * soft((t - 0.35) / 0.3) * (1 - soft((t - 3.2) / 0.3)); duck.rotation.z = Math.sin(t * 9) * 0.14 * o; });
  const code = drawn(1, 0.625, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('glass'); g.fillRect(0, 0, w * 0.17, h); for (let i = 0; i < 6; i++) bar(g, i === 1 ? c('coral') : c('dim'), w * 0.04, h * (0.12 + i * 0.09), w * 0.08, h * 0.022);
    [[0, 'coral', 0.14, 'cyan', 0.12], [1, 'lav', 0.09, 'yellow', 0.2], [2, 'cyan', 0.17, 'lav', 0.1], [3, 'cyan', 0.1, 'coral', 0.07], [3, 'yellow', 0.15, 'lav', 0.08], [2, 'lav', 0.08, 'cyan', 0.14], [1, 'coral', 0.12, 'yellow', 0.09], [0, 'cyan', 0.1, 'lav', 0.05]].forEach(([d, a, u, b, v], i) => { const x = w * (0.22 + d * 0.035), y = h * (0.12 + i * 0.1); bar(g, c(a), x, y, w * u, h * 0.026); bar(g, c(b), x + w * (u + 0.02), y, w * v, h * 0.026); });
    g.fillStyle = c('glass'); g.beginPath(); g.roundRect(w * 0.68, h * 0.1, w * 0.26, h * 0.76, 10); g.fill(); [0.5, 0.42, 0.46, 0.34, 0.28, 0.2].forEach((y, i) => bar(g, i % 3 ? c('cyan') : c('coral'), w * (0.715 + i * 0.034), h * y, w * 0.013, h * 0.17));
  }, 1024);
  const TINT = { flutter: c('cyan'), python: c('lav'), project: c('violet'), product: c('coral'), personal: c('peach') };
  /* his gear is black and green: a mat, a lit keyboard, a mouse and a mug */
  const neon = plain(c('neon')), typing = parts.typing = group(desk, 0, 0, 0); put(box(0.72, 0.003, 0.185), neon, typing, 0.09, 0.6435, 0.175); put(box(0.71, 0.005, 0.175), c('black'), typing, 0.09, 0.644, 0.175); put(box(0.466, 0.006, 0.136), neon, typing, 0.0, 0.65, 0.175); put(box(0.46, 0.014, 0.13), c('black'), typing, 0.0, 0.657, 0.175);
  put(new THREE.PlaneGeometry(0.45, 0.12).rotateX(-Math.PI / 2), drawn(0.45, 0.12, (g, w, h) => { g.fillStyle = c('neon'); g.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) { let x = 0; const keys = r === 4 ? [1.4, 1.4, 6, 1.4, 1.4, 1, 1, 1] : [1 + r * 0.3, ...Array(12).fill(1), 1.6 - r * 0.3], k = w / keys.reduce((a, b) => a + b); for (const n of keys) { g.fillStyle = c('black'); g.beginPath(); g.roundRect(x + 2, r * h / 5 + 2, n * k - 4, h / 5 - 4, 5); g.fill(); x += n * k; } } }, 768), typing, 0.0, 0.6645, 0.175);
  const mouse = group(typing, 0.34, 0.648, 0.18), shell = put(new THREE.SphereGeometry(0.032, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), c('black'), mouse); shell.scale.set(0.9, 0.85, 1.4); put(box(0.007, 0.012, 0.02), neon, mouse, 0, 0.025, -0.018); put(new THREE.TorusGeometry(0.032, 0.0025, 6, 28).rotateX(Math.PI / 2), neon, mouse, 0, 0.002, 0).scale.set(0.92, 1, 1.42);
  put(rod(0.033, 0.03, 0.075), c('black'), desk, -0.31, 0.68, 0.2); put(rod(0.0335, 0.0325, 0.012), neon, desk, -0.31, 0.69, 0.2);
  const lamp = group(desk, -0.88, 0.642, -0.06); put(rod(0.07, 0.07, 0.014), c('black'), lamp, 0, 0.007, 0); put(rod(0.007, 0.007, 0.32, 8), c('black'), lamp, 0, 0.16, 0); put(rod(0.055, 0.1, 0.12), plain(c('yellow')), lamp, 0, 0.36, 0); tag(lamp, { spot: 'lamp' });
  const cell = group(desk, 0.48, 0.65, 0.14, 1, -0.2); put(box(0.08, 0.012, 0.15), c('black'), cell); put(new THREE.PlaneGeometry(0.068, 0.136).rotateX(-Math.PI / 2), plain(c('coral')), cell, 0, 0.0065, 0); tag(cell, { spot: 'contact' }); parts.cell = cell;
  const chair = parts.chair = group(back, 0, 0, 0, 0.8); let whirl = 0; parts.sit = (on) => { chair.position.set(on ? -0.55 : -1.8, 0, on ? 0.82 : 0.6); chair.rotation.y = on ? 0 : 0.6 + whirl; }; parts.sit(false); put(pad(0.49, 0.53, 0.045, 0.1), neon, chair, 0, 0.86, 0.22); put(pad(0.46, 0.5, 0.066, 0.09), c('black'), chair, 0, 0.86, 0.22); for (const x of [-0.12, 0.12]) put(box(0.022, 0.36, 0.076), neon, chair, x, 0.86, 0.22); put(box(0.46, 0.07, 0.44), c('black'), chair, 0, 0.47, 0); put(box(0.468, 0.014, 0.448), neon, chair, 0, 0.45, 0); put(rod(0.022, 0.022, 0.4, 10), c('black'), chair, 0, 0.24, 0); put(rod(0.22, 0.24, 0.03), c('black'), chair, 0, 0.03, 0); toy('chair', chair, t('Chair'), 2.6, (t) => { const k = 1 - Math.min(1, t / 2.6); whirl = t < 2.6 ? Math.PI * 6 * (1 - k * k * k) : 0; });
  /* the coffee machine: the water runs, the cup fills and steams, and he takes it */
  const maker = group(desk, 0.8, 0.6425, -0.04); put(box(0.2, 0.03, 0.24), c('black'), maker, 0, 0.015, 0); put(box(0.2, 0.3, 0.1), c('coral'), maker, 0, 0.15, -0.07); put(box(0.2, 0.1, 0.23), c('coral'), maker, 0, 0.27, -0.005); put(box(0.15, 0.012, 0.18), c('coral-d'), maker, 0, 0.326, -0.01); put(box(0.13, 0.012, 0.1), c('furn-l'), maker, 0, 0.034, 0.05); put(rod(0.032, 0.026, 0.04), c('black'), maker, 0, 0.2, 0.05); put(box(0.022, 0.016, 0.09), c('black'), maker, 0, 0.2, 0.11);
  const led = put(new THREE.CircleGeometry(0.011, 16), plain(c('coral-d')), maker, 0.065, 0.275, 0.1115), dim = new THREE.Color(c('coral-d')), lit = new THREE.Color(c('yellow')); put(new THREE.CircleGeometry(0.02, 20), plain(c('pale')), maker, -0.055, 0.275, 0.1115);
  const cup = group(maker, 0, 0.041, 0.05); put(rod(0.033, 0.025, 0.055), c('pale'), cup, 0, 0.0275, 0); const drink = put(new THREE.CircleGeometry(0.029, 20).rotateX(-Math.PI / 2), plain('#5B3A2E'), cup, 0, 0.0565, 0), flow = put(rod(0.004, 0.004, 0.09, 8), plain('#8A5A3C'), maker, 0, 0.14, 0.05); drink.visible = flow.visible = false;
  const steam = [0, 1, 2].map((i) => loose(new THREE.SphereGeometry(0.018, 10, 8), light ? '#FFFFFF' : c('pale'), maker, 0, 0.1, 0.06)); tag(maker, { spot: 'coffee' });
  parts.brew = (t) => {      // seconds since it was started; below zero it is off
    led.material.color.copy(t > 0.6 && t < 4 ? lit : dim); flow.visible = t > 1 && t < 3.4; drink.visible = t > 2 && t < 90; cup.visible = t < 0 || t < 4.4;
    steam.forEach((n, i) => { const k = ((t - 1.4) / 1.5 + i / 3) % 1; n.visible = t > 1.4 && t < 4.4; n.position.set(Math.sin(k * 5 + i * 2) * 0.014 + 0.05, 0.12 + k * 0.32, 0.12); n.scale.setScalar(0.5 + k); n.material.opacity = 0.5 * Math.sin(k * Math.PI); });
  };

  const shelf = group(back, 1.6, 0, 0.16);
  put(box(1.36, 1.6, 0.02), plain(c('furn-d')), shelf, 0, 0.8, -0.14); for (const x of [-0.68, 0.68]) put(box(0.03, 1.6, 0.28), c('furn'), shelf, x, 0.8, 0); for (const y of [0.05, 0.5, 0.95, 1.59]) put(box(1.36, 0.03, 0.28), c('furn-l'), shelf, 0, y, 0);
  parts.folders = folders.map(({ id, short }, i) => { const g = group(shelf, -0.5 + i * 0.25, 1.135, 0.02); put(box(0.17, 0.34, 0.2), TINT[id] || c('lav'), g); put(new THREE.PlaneGeometry(0.1, 0.22), drawn(0.1, 0.22, (d, w, h) => { d.fillStyle = c('page'); d.fillRect(0, 0, w, h); d.translate(w * 0.62, h / 2); d.rotate(-Math.PI / 2); d.fillStyle = c('page-ink'); d.textAlign = 'center'; d.font = `700 ${w * 0.36}px ${paintFont()}`; d.fillText(t(short), 0, 0, h * 0.9); }, 128), g, 0, 0.03, 0.101); return tag(g, { folder: id }); });
  ['lav', 'coral', 'pale', 'violet', 'honey'].forEach((n, i) => { put(box(0.055, 0.25 + i % 3 * 0.03, 0.17), c(n), shelf, -0.56 + i * 0.066, 0.64 + i % 3 * 0.015, 0).userData.tag = { spot: 'books' }; });
  plant(shelf, 0.42, 0.515, 0, 0.62); plant(shelf, -0.42, 1.605, 0, 0.9); put(box(0.52, 0.27, 0.2), c('furn-l'), shelf, -0.3, 0.2, 0.01); put(box(0.52, 0.27, 0.2), c('furn-l'), shelf, 0.3, 0.2, 0.01);

  const kit = { THREE, c, light, put, group, box, rod, pad, mat, plain, drawn, bar, frame, tag, toy, soft, loose, plant, parts };
  furnishScreens(desk, kit, { code, jobs, song: fav.jazz, wake, createShow: (first) => createScreens({ code: first, drawn, bar, c, job: jobs[0], list: screens, tint: TINT, wake }) }); furnishDesk(back, desk, kit); furnishSill(win, kit);
  { const was = own; own = 'left'; furnishPapers(left, kit, papers); own = was; }
  furnishPast(desk, kit, { jobs, folders });

  /* ---------- right wall: a place to rest ---------- */
  own = 'right';
  put(new THREE.CircleGeometry(0.8, 48).rotateX(-Math.PI / 2), plain(c('drape')), right, 0.5, 0.004, 1.25);
  const sofa = group(right, 0.5, 0, 0.42, 0.78); put(box(2.1, 0.2, 0.8), c('coral-d'), sofa, 0, 0.22, 0); put(pad(2.1, 0.62, 0.2, 0.1), c('coral-d'), sofa, 0, 0.55, -0.3); for (const x of [-0.98, 0.98]) put(pad(0.2, 0.46, 0.8, 0.08), c('coral-d'), sofa, x, 0.36, 0.01); for (const x of [-0.44, 0.44]) put(box(0.85, 0.13, 0.62), c('coral'), sofa, x, 0.385, 0.08); const pillow = put(pad(0.34, 0.34, 0.1, 0.07), c(season().pillow), sofa, -0.62, 0.62, -0.08); pillow.rotation.z = 0.2; toy('pillow', pillow, t('Pillow'), 0.9, (t) => { const k = Math.min(1, t / 0.9); pillow.position.y = 0.62 + Math.sin(k * Math.PI) * 0.42; pillow.rotation.z = 0.2 + (k < 1 ? k * Math.PI * 2 : 0); }); for (const x of [-0.9, 0.9]) for (const z of [-0.3, 0.3]) put(rod(0.02, 0.02, 0.12, 8), c('black'), sofa, x, 0.06, z);
  const table = group(right, 0.02, 0, 1.24, 0.72); put(rod(0.38, 0.38, 0.035, 40), c('furn-l'), table, 0, 0.36, 0); put(rod(0.03, 0.03, 0.34, 10), c('black'), table, 0, 0.17, 0); put(rod(0.18, 0.18, 0.02), c('black'), table, 0, 0.01, 0);
  ['coral', 'violet', 'cyan'].forEach((n, i) => { put(box(0.17, 0.018, 0.22), c(n), table, -0.13, 0.388 + i * 0.019, 0).rotation.y = 0.15 + i * 0.2; });
  const glow = plain(c('neon')), stick = group(table, 0.15, 0.4, 0.03, 1, -0.4); put(box(0.13, 0.03, 0.065), c('black'), stick); put(box(0.05, 0.032, 0.03), glow, stick, 0, 0, -0.008); for (const x of [-0.055, 0.055]) { put(box(0.036, 0.03, 0.07), c('black'), stick, x, 0, 0.045); put(box(0.038, 0.007, 0.072), glow, stick, x, 0, 0.045); } parts.pad = stick; tag(table, { spot: 'games' });
  fav.posters.slice(0, 3).forEach((p, i) => tag(frame(right, 0.5 + (i - 1) * 0.58, 1.75, 0.42, 0.6, drawn(0.42, 0.6, (g, w, h) => {
    const [a, b, d] = [[c('sky'), c('peach'), c('coral')], [c('coral-d'), c('black'), c('pale')], [c('yellow'), c('page-ink'), c('page-ink')]][i]; g.fillStyle = a; g.fillRect(0, 0, w, h);
    if (i === 0) { bar(g, d, w * 0.2, h * 0.32, w * 0.6, h * 0.16); bar(g, b, w * 0.12, h * 0.42, w * 0.76, h * 0.14); }
    if (i === 1) { g.fillStyle = b; g.beginPath(); g.arc(w / 2, h * 0.36, w * 0.22, Math.PI, 0); g.lineTo(w * 0.8, h * 0.6); g.lineTo(w * 0.2, h * 0.6); g.fill(); }
    if (i === 2) { g.fillStyle = b; g.beginPath(); g.arc(w / 2, h * 0.37, w * 0.24, 0, 7); g.fill(); bar(g, a, w * 0.34, h * 0.4, w * 0.32, h * 0.035); }
    g.fillStyle = d; g.textAlign = 'center'; g.font = `700 ${w * 0.115}px ${paintFont()}`; g.fillText(p.title, w / 2, h * 0.8, w * 0.86);
  }, 384), 0.022), { spot: 'films' }));
  furnishGuitars(right, kit, fav.guitars); furnishGames(right, kit, fav);
  const gram = group(right, -0.72, 0, 0.34, 0.8); put(box(0.42, 0.5, 0.38), c('furn'), gram, 0, 0.25, 0); put(box(0.32, 0.1, 0.3), c('honey'), gram, 0, 0.55, 0); put(rod(0.13, 0.13, 0.012, 36), plain(c('black')), gram, 0, 0.606, 0); put(rod(0.04, 0.04, 0.014), plain(c('coral')), gram, 0, 0.607, 0);
  put(new THREE.LatheGeometry([[0.012, 0], [0.018, 0.14], [0.06, 0.27], [0.19, 0.36]].map((p) => new THREE.Vector2(...p)), 28), mat(c('maple'), true), gram, 0, 0.64, -0.11).rotation.set(0.7, 0, 0.12); tag(gram, { spot: 'music' });
  const mark = put(new THREE.CircleGeometry(0.009, 10).rotateX(-Math.PI / 2), plain(c('pale')), gram, 0.024, 0.6145, 0), shine = put(new THREE.PlaneGeometry(0.075, 0.006).rotateX(-Math.PI / 2), plain(c('dim')), gram, 0, 0.6125, 0);
  const notes = [0, 1, 2].map((i) => { const s = new THREE.Shape(); s.absellipse(0, 0, 0.024, 0.017, 0, 7, false, 0.4); const n = loose(new THREE.ShapeGeometry(s), [c('coral'), c('yellow'), c('cyan')][i], gram, 0, 0, 0), stem = loose(new THREE.PlaneGeometry(0.006, 0.09), [c('coral'), c('yellow'), c('cyan')][i], n, 0.02, 0.045, 0), flag = loose(new THREE.PlaneGeometry(0.035, 0.012), [c('coral'), c('yellow'), c('cyan')][i], n, 0.035, 0.08, 0); flag.rotation.z = -0.5; return [n, stem, flag]; });
  parts.record = (t, on) => { const a = t * 3.4; mark.position.set(Math.cos(a) * 0.024, 0.6145, -Math.sin(a) * 0.024); shine.position.set(Math.cos(a) * 0.085, 0.6135, -Math.sin(a) * 0.085); shine.rotation.y = a; notes.forEach((set, i) => { const k = (t / 3 + i / 3) % 1; set[0].position.set(0.12 + k * 0.28 + Math.sin(k * 7 + i) * 0.05, 1.02 + k * 0.62, 0.12); set[0].rotation.z = Math.sin(k * 6 + i) * 0.25; for (const n of set) { n.visible = on; n.material.opacity = Math.min(1, k * 6, (1 - k) * 3); } }); }; parts.record(0, false);
  const tall = group(right, 1.68, 0, 0.35); put(rod(0.11, 0.11, 0.015), c('black'), tall, 0, 0.008, 0); put(rod(0.009, 0.009, 1.2, 8), c('black'), tall, 0, 0.6, 0); put(rod(0.09, 0.15, 0.19, 28), plain(c('yellow')), tall, 0, 1.24, 0); tag(tall, { spot: 'lamp' });

  own = 'exit'; furnishDoor(exit, kit);

  parts.fade = (g, a) => {
    if (g.userData.a === a) return; g.userData.a = a; g.visible = a > 0;
    g.traverse((n) => { if (n.userData.loose) return; if (n.isMesh && n.material.transparent !== a < 1) { n.material.transparent = a < 1; n.material.needsUpdate = true; } if (n.isMesh) n.material.opacity = a; });
  };
  scene.updateMatrixWorld(true);
  return { scene, parts };
}

/* ---------- the camera, the dots and the pointer ---------- */
export async function createRoom(svg, hooks, { fav, folders, screens, calm }) {
  if (navigator.deviceMemory && navigator.deviceMemory <= 1) throw new Error('Too little memory for 3D');
  const canvas = document.createElement('canvas'); canvas.id = 'room'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });      // throws when there is no WebGL
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
  gl.setPixelRatio(ratio); gl.toneMapping = THREE.NoToneMapping;      // the colours stay exactly those of home.css
  await Promise.all([`700 20px ${paintFont()}`, `400 20px ${paintFont('Inter')}`, `700 20px ${paintFont('Inter')}`].map((f) => document.fonts.load(f, 'Aa' + t('Go outside'))));
  svg.innerHTML = ''; svg.before(canvas);      // the empty svg stays on top and takes the pointer, as for the flat room

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 40), V = (a) => new THREE.Vector3(...a), rad = Math.PI / 180;
  const view = () => ({ t: V([0, 1.1, 0]), yaw: 0, pitch: 0, dist: 4, ox: 0, oy: 0 }), cam = view(), goal = view(), eye = V([0, 0, 0]), TURN = ['yaw', 'pitch', 'dist', 'ox', 'oy'];
  let room = null, me = null, key = 'welcome', vw = 1, vh = 1, raf = 0, last = 0, slow = 0, frames = 0, cur = 0, list = [], fresh = true, open = null, shown = null, job = 0, ringing = null, dead = false, playing = false, then = null, resting = false, reading = false, brewing = 0, prev = 0, touched = 0, doze = 0;
  const running = new Map(), tip = document.createElement('div'); tip.className = 'room-tip'; tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; svg.after(tip);

  const paperOf = (k) => (k.startsWith('papers/') ? k.slice(7) : '');
  function paint() {
    const light = document.documentElement.dataset.theme === 'light', old = room;
    room = build(gl, light, { fav, folders, screens, wake }); room.parts.turn(old ? old.parts.screens.at() : 0); room.parts.cover(shown); room.parts.paper(paperOf(key));
    const was = me; me = createMe({ calm, fav, small: phone, wake }); room.scene.add(me.root); if (was) { const p = was.state(); was.destroy(); me.at(p); } me.go(brewing ? SPOTS.coffee.me : find(key).me, key.split('/')[1], !was);
    if (old) { old.parts.screens.destroy(); old.scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } }); }
    running.delete('came'); room.parts.at(then); mark(); wake();
  }
  const mark = () => { const f = room.parts.logFace; f.material.map.dispose(); f.material.dispose(); f.material = room.parts.log(then ? 0 : job); };
  /* the room of a stop of the timeline: what is new drops into its place. Today comes back at once */
  const FALL = 0.45, HIGH = 0.4;
  function travel(stop) {
    if (running.has('came')) { room.parts.toys.came.step(FALL); running.delete('came'); }
    then = stop && stop.date ? stop : null; const came = room.parts.at(then).map((g) => [g, g.position.y]); mark();
    if (then && !calm && came.length) { room.parts.toys.came = { secs: FALL, step: (s) => came.forEach(([g, y]) => { g.position.y = y + HIGH * (1 - (s / FALL) ** 2); }) }; room.parts.toys.came.step(0); running.set('came', performance.now()); }
    aim();
  }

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
    goal.t.set(...s.at); goal.yaw = s.yaw * rad; goal.yaw += Math.round((cam.yaw - goal.yaw) / (2 * Math.PI)) * 2 * Math.PI; goal.pitch = s.pitch * rad; goal.dist = Math.max(s.see[1] / (2 * k * fh), s.see[0] / (2 * k * camera.aspect * fw));
    goal.ox = vw / 2 - (f.l + f.r) / 2; goal.oy = vh / 2 - (f.t + f.b) / 2;
    if (jump || calm) { cam.t.copy(goal.t); for (const n of TURN) cam[n] = goal[n]; }
    wake();
  }
  function wake() { if (!raf && !dead && !resting) { clearTimeout(doze); last = 0; raf = requestAnimationFrame(tick); } }

  const apart = (a, b) => Math.abs(((a - b + 180) % 360 + 360) % 360 - 180);      // the angle between two directions, the short way round
  const dot = V([0, 0, 0]);
  const place = (x, y, z) => { dot.set(x, y, z).project(camera); return [(dot.x + 1) / 2 * vw, (1 - dot.y) / 2 * vh, dot.z < 1]; };
  function tick(now) {
    raf = 0; if (!room) return;
    const gap = last ? now - last : 16, dt = Math.min(0.05, (now - prev) / 1000 || 0.016), e = calm ? 1 : 1 - Math.exp(-3.4 * dt), s = find(key); last = prev = now;
    /* the camera turns about the middle of the room: the angle moves, not the straight line between two points */
    let busy = cam.t.distanceTo(goal.t) > 0.002; if (busy) cam.t.lerp(goal.t, e); else cam.t.copy(goal.t);
    for (const n of TURN) { const d = goal[n] - cam[n]; if (Math.abs(d) > (n[0] === 'o' ? 0.4 : 0.001)) { cam[n] += d * e; busy = true; } else cam[n] = goal[n]; }
    eye.set(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch)).multiplyScalar(cam.dist).add(cam.t); camera.position.copy(eye); camera.lookAt(cam.t);
    for (const [deg, g] of room.parts.walls) { const x = Math.min(1, Math.max(0, (apart(cam.yaw / rad, deg) - 45) / 35)); room.parts.fade(g, 1 - x * x * (3 - 2 * x)); }      // only the wall in front keeps its things
    const alive = me.tick(now, dt, cam.yaw); if (alive === 2) busy = true;
    for (const [id, from] of running) { const q = room.parts.toys[id], t = (now - from) / 1000; q.step(Math.min(t, q.secs)); if (t >= q.secs) running.delete(id); busy = true; }
    const pour = brewing ? (now - brewing) / 1000 : -1; room.parts.brew(calm && brewing ? 5 : pour); if (brewing) { if (pour < 5) busy = true; else if (pour > 24) endBrew(); if (pour > 4.4 && !brewed) { brewed = true; me.go(SPOTS.coffee.then); busy = true; } }
    { const to = key === 'city' ? 1 : 0, d = to - ajar; if (Math.abs(d) > 0.002) { ajar += d * (calm ? 1 : Math.min(1, dt * 4)); busy = true; } else ajar = to; room.parts.door(ajar); } if (find(key).yaw === 180) room.parts.swim(calm ? 0 : now / 1000); if (find(key).yaw === 90) room.parts.match(calm ? 0 : now / 1000);
    room.parts.time(); if (playing || played) { room.parts.record(calm ? 0 : now / 1000, playing && !calm); room.parts.beat(now / 1000, playing && !calm); played = playing; }
    room.parts.sit(me.seated()); const holds = me.holds(); room.parts.cell.visible = holds !== 'phone'; room.parts.pad.visible = holds !== 'pad'; for (const id in room.parts.guitars) room.parts.guitars[id].visible = holds !== id;
    camera.setViewOffset(vw, vh, cam.ox, cam.oy, vw, vh); camera.updateMatrixWorld();

    room.parts.folders.forEach((g, i) => { const to = key === 'work/' + folders[i].id || key === 'work' && i === cur ? 0.09 : 0.02, d = to - g.position.z; g.position.z += d * (calm ? 1 : Math.min(1, dt * 12)); if (Math.abs(d) > 0.001) busy = true; });
    for (const id in room.parts.guitars) { const to = ringing === id && !calm ? Math.sin(now / 26) * 0.012 : 0, g = room.parts.guitars[id]; if (g.rotation.z !== to) g.rotation.z = to; if (ringing === id) busy = true; }

    gl.render(room.scene, camera);
    if (key.split('/')[0] === 'home') hooks.pins([...Object.entries(ROUTES), ...Object.entries(SPOTS)].filter(([, r]) => r.pin).map(([id, r]) => { const [x, y, ahead] = place(...r.pin); return [id, ahead && (r.pinYaw ?? r.yaw) === s.yaw ? x : -99, y]; }));
    if (s.glass && open) { const [X, Y, Z] = s.at, [x] = place(X - GLASS.half, Y, Z + GLASS.bow), [x2] = place(X + GLASS.half, Y, Z + GLASS.bow), [, y] = place(X, Y + GLASS.h / 2, Z), [, y2] = place(X, Y - GLASS.h / 2, Z); hooks.live({ x, y, w: x2 - x, h: y2 - y }); }

    /* a device that cannot keep up gets fewer pixels, then the flat room. Gaps of a background tab do not count */
    if (++frames > 20 && frames < 260 && gap > 66 && gap < 400 && ++slow === 25) { slow = 0; if (ratio > 1) { ratio = 1; gl.setPixelRatio(1); gl.setSize(vw, vh, false); } else { hooks.slow(); return; } }
    if (busy && !raf) raf = requestAnimationFrame(tick);
    else if (!raf && !document.hidden && (playing && !calm || (alive || brewing) && now - touched < 40000)) doze = setTimeout(wake, calm ? 500 : 45);      // breathing, blinking, a turning record: about 20 pictures a second, while someone is here
  }

  let brewed = false, played = false, ajar = 0;
  function endBrew() { if (!brewing) return; brewing = 0; brewed = false; room.parts.brew(-1); me.go(find(key).me, key.split('/')[1]); wake(); }
  function start(id) { if (calm || running.has(id) || id === 'chair' && me.seated()) return; running.set(id, performance.now()); wake(); }
  const alert = () => { touched = performance.now(); };
  /* the name of a thing beside the pointer, and his eyes follow it */
  function hint(h, x, y) {
    reading = !!(h && h.screen); const name = !h ? '' : h.paper ? h.name : h.screen ? t(h.screen.label) : h.toy ? room.parts.toys[h.toy].name : h.spot === 'coffee' ? t('Make a coffee') : h.spot === 'lamp' ? t('Lamp') : h.spot === 'city' || h.spot === 'door' ? t('Go outside') : ''; tip.hidden = !name; if (!name) return;
    tip.textContent = typeof name === 'function' ? name() : name; tip.style.transform = `translate(${Math.min(x + 14, vw - tip.offsetWidth - 8)}px,${y + 18}px)`;
  }

  /* ---------- pressing things: every object carries what it opens ---------- */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  const seen = (n) => !n || n.visible && seen(n.parent);
  function hit(x, y) {
    if (open || key.split('/')[0] === 'time') return null;      // what is seen there is a picture of its year
    at.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(at, camera);
    const h = ray.intersectObjects([me.root, ...room.parts.walls.filter(([d]) => d === find(key).yaw).map(([, g]) => g)], true).find((h) => seen(h.object)); return h && h.object.userData.tag || null;
  }
  const spotOf = (t) => (!t || t.toy && !t.spot ? null : t.folder ? { spot: 'work', folder: t.folder } : t.guitar ? { spot: 'guitars' } : t.paper ? { spot: 'papers' } : t.item ? { spot: 'work' } : t);
  const lost = () => hooks.slow(); canvas.addEventListener('webglcontextlost', lost);
  function resize() { vw = innerWidth; vh = innerHeight; camera.aspect = vw / vh; camera.updateProjectionMatrix(); gl.setSize(vw, vh, false); aim(true); }
  const watch = new ResizeObserver(resize);

  paint(); resize(); watch.observe(svg);
  /* the monitor takes turns while someone is here and nothing is open; it waits while it is being read */
  const turns = setInterval(() => { if (calm || resting || reading || open || document.hidden || !['home', 'welcome'].includes(key) || performance.now() - touched > 40000) return; room.parts.turn(); wake(); }, SCREEN_MS);
  let ring = 0;
  return {
    flat: false, wake, add() {}, deck() {}, play(on) { playing = !!on; me.music(playing); alert(); wake(); },
    umbrella(taken) { room.parts.umbrella.visible = !taken; wake(); },
    /* a pose for a moment, where he stands; then what this place has him do */
    gesture(pose) { const was = key, { at, pose: own } = find(key).me; if (brewing) return; me.go({ at, pose }); alert(); wake(); setTimeout(() => { if (!dead && key === was) { me.go({ at, pose: own }, key.split('/')[1]); wake(); } }, 3000); },
    brew() { if (brewing || find(key).yaw !== SPOTS.coffee.yaw) return; alert(); brewing = performance.now(); brewed = calm; me.go(calm ? SPOTS.coffee.then : SPOTS.coffee.me); wake(); }, cols: () => 1, scroll: () => null, hit, start,
    show(view, title, address) { const was = key; key = address || view; alert(); if (key !== was) { if (brewing) { brewing = 0; brewed = false; } tip.hidden = true; svg.style.cursor = ''; me.go(find(key).me, key.split('/')[1]); const p = paperOf(key); room.parts.paper(p); if (room.parts.toys['signal-' + p]) start('signal-' + p); } aim(); },
    note(i, address) { if (key !== address && document.documentElement.dataset.view === 'about') { key = address; me.go(find(key).me); aim(); } },
    folder(id, items) { list = items; fresh = true; $$('.pkg.is-cur').forEach((c) => c.classList.remove('is-cur')); wake(); },
    cursor(i) { cur = i; if (!fresh && list[i] && key.startsWith('work/')) { $$('.pkg.is-cur').forEach((c) => c.classList.remove('is-cur')); list[i].card.classList.add('is-cur'); list[i].card.scrollIntoView({ block: 'nearest' }); } fresh = false; wake(); },
    open(it) { open = it || null; const u = it && it.cover || null; if (u !== shown) { shown = u; room.parts.cover(u); wake(); } },
    at: travel, job(i) { job = i; mark(); wake(); }, guitar() {}, theme: paint,
    strum(id, notes, from, ctx) { clearTimeout(ring); ringing = notes ? id : null; me.strum(notes && ctx ? { hits: notes, start: from, ctx, i: 0 } : null); alert(); if (notes) ring = setTimeout(() => { ringing = null; me.strum(null); wake(); }, (notes[notes.length - 1][0] + 1) * 1000); wake(); },
    rest(on) { resting = on; if (on) { cancelAnimationFrame(raf); raf = 0; clearTimeout(doze); } else wake(); },      // nobody sees the room from the street
    pan() {},      // the camera is moved by addresses only
    pointer(x, y) { const t = hit(x, y), [mx] = place(me.root.position.x, 1.2, me.root.position.z); alert(); me.gaze((x - mx) / (vw * 0.35)); hint(t, x, y); wake(); svg.style.cursor = t ? 'pointer' : ''; hooks.hover(spotOf(t)); }, leave() { tip.hidden = true; reading = false; me.gaze(0); hooks.hover(null); },
    tap(x, y) { const t = hit(x, y); alert(); if (t && t.toy) start(t.toy); if (!t || !t.toy || t.spot) hooks.pick(t || { empty: true }); },
    destroy() { dead = true; clearInterval(turns); room.parts.screens.destroy(); cancelAnimationFrame(raf); clearTimeout(doze); tip.remove(); watch.disconnect(); me.destroy(); canvas.removeEventListener('webglcontextlost', lost); gl.dispose(); canvas.remove(); svg.style.cursor = ''; }
  };
}
