/* What stands on the desk to work with: a wide curved screen, a small one above it, a tall one beside it, the dock below them and the
   MacBook they all hang on. room.js calls it with its own tools (kit). x, y and z are those of the desk. */
import { GLASS } from './routes.js?v=10';

const BOW = 1.1;                                   // the radius of the curved screen, in metres
const WIDE = { x: -0.08, y: 1.07, z: -0.2 };       // the middle of it; its size is GLASS in routes.js
const TOP = { x: -0.08, y: 1.565, w: 0.56, h: 0.315 }, TALL = { x: 0.8, y: 1.31, w: 0.33, h: 0.6 };
const DOCK = { x: -0.08, y: 0.668, z: -0.02 }, MAC = { x: -0.56, z: 0.12, w: 0.31, d: 0.21, open: -0.3, turn: 0.22 };

export function furnishScreens(desk, { THREE, c, put, group, box, rod, plain, drawn, bar, tag, toy, soft, loose, parts }, { code, jobs, song, createShow, wake }) {
  const { w: W, h: H } = GLASS, dark = () => plain(c('black'));
  /* bends a flat shape round the visitor: its sides come forward */
  const bend = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / BOW, r = BOW - p.getZ(i); p.setX(i, Math.sin(a) * r); p.setZ(i, BOW - Math.cos(a) * r); } g.computeVertexNormals(); return g; };
  const pane = (w, x, m, z) => put(bend(new THREE.PlaneGeometry(w, H, 28, 1).translate(x, 0, z)), m, wide);

  /* ---------- the wide one: what takes turns on the left, a terminal on the right; an open project gets all of it ---------- */
  put(box(0.34, 0.014, 0.18), c('black'), desk, WIDE.x, 0.65, -0.18); put(box(0.06, 0.24, 0.03), c('black'), desk, WIDE.x, 0.76, WIDE.z - 0.03);
  const wide = group(desk, WIDE.x, WIDE.y, WIDE.z); put(bend(new THREE.BoxGeometry(W + 0.035, H + 0.035, 0.028, 36, 1, 1)), dark(), wide);
  const part = H * 1.6, rest = W - part, face = pane(part, (part - W) / 2, code, 0.0155), side = pane(rest, (W - rest) / 2, drawn(rest, H, (g, w, h) => {
    g.fillStyle = c('glass'); g.fillRect(0, 0, w, h); g.fillStyle = c('screen'); g.fillRect(w * 0.03, 0, w, h); ['coral', 'yellow', 'cactus'].forEach((n, i) => { g.fillStyle = c(n); g.beginPath(); g.arc(w * (0.12 + i * 0.07), h * 0.07, w * 0.019, 0, 7); g.fill(); });
    [['cyan', 0.12, 'pale', 0.34], ['cactus', 0.05, 'lav', 0.48], ['cactus', 0.05, 'lav', 0.36], ['cactus', 0.05, 'lav', 0.56], ['cyan', 0.12, 'pale', 0.2], ['yellow', 0.05, 'dim', 0.6], ['yellow', 0.05, 'dim', 0.42], ['cactus', 0.05, 'lav', 0.5], ['cyan', 0.12, 'coral', 0.07]].forEach(([a, u, b, v], i) => { const y = h * (0.17 + i * 0.088); bar(g, c(a), w * 0.1, y, w * u, h * 0.024); bar(g, c(b), w * (0.14 + u), y, w * v, h * 0.024); });
  }, 512), 0.0155); side.userData.tag = { screen: { href: '#work', label: 'All projects' } };
  const all = pane(W, 0, dark(), 0.0165); all.visible = false;
  const show = parts.screens = createShow(code); parts.turn = (n) => { if (n === undefined) show.next(); else show.to(n); face.userData.tag = { screen: show.tag() }; face.material = show.face(); };
  /* the picture of an open project, in the middle: the screen is wider than it */
  parts.cover = (url) => {
    all.visible = !!url; if (!url) return; if (all.material.map) all.material.map.dispose(); all.material.dispose();
    const m = all.material = drawn(W, H, (g, w, h) => { g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); }, 1536), img = new Image();
    img.onload = () => { const n = m.map.image, k = n.height * img.width / img.height; n.getContext('2d').drawImage(img, (n.width - k) / 2, 0, k, n.height); m.map.needsUpdate = true; wake(); }; img.src = url;
  };

  /* ---------- the small one above it: the music, with bars that move while it plays ---------- */
  put(box(0.035, 0.5, 0.02), c('black'), desk, TOP.x, 1.35, WIDE.z - 0.05);
  const flat = (o, m) => { const g = group(desk, o.x, o.y, WIDE.z + 0.02); put(box(o.w + 0.03, o.h + 0.03, 0.025), dark(), g); put(new THREE.PlaneGeometry(o.w, o.h), m, g, 0, 0, 0.0135); return g; };
  const top = flat(TOP, drawn(TOP.w, TOP.h, (g, w, h) => { g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = c('pale'); g.font = `700 ${w * 0.062}px "JetBrains Mono"`; g.fillText(song.title, w / 2, h * 0.78, w * 0.88); g.fillStyle = c('lav'); g.font = `500 ${w * 0.045}px "JetBrains Mono"`; g.fillText(song.artist, w / 2, h * 0.9, w * 0.88); }, 768));
  const N = 21, bars = Array.from({ length: N }, (_, i) => put(box(0.012, 0.1, 0.001), plain(c(['violet', 'coral', 'cyan'][i % 3])), top, (i - (N - 1) / 2) * 0.021, 0.045, 0.015));
  const REST = (i) => 0.18 + 0.12 * Math.abs(Math.sin(i * 1.7)); parts.beat = (t, on) => bars.forEach((b, i) => { b.scale.y = on ? 0.25 + 1.1 * Math.abs(Math.sin(t * (2.1 + i % 5 * 0.55) + i * 1.3)) : REST(i); }); parts.beat(0, false); tag(top, { spot: 'music' });

  /* ---------- the tall one on its arm: the jobs, as a log ---------- */
  put(rod(0.016, 0.016, 1, 12), c('black'), desk, TALL.x + 0.02, 1.14, WIDE.z - 0.06); put(box(0.1, 0.05, 0.05), c('black'), desk, TALL.x + 0.02, TALL.y, WIDE.z - 0.02);
  tag(flat(TALL, drawn(TALL.w, TALL.h, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('lav'); g.font = `500 ${w * 0.056}px "JetBrains Mono"`; g.fillText('$ git log --graph', w * 0.08, h * 0.065);
    const step = 0.86 / jobs.length; g.fillStyle = c('violet'); g.fillRect(w * 0.115, h * 0.13, w * 0.012, h * step * (jobs.length - 1));
    jobs.forEach((j, i) => { const y = h * (0.13 + i * step); g.fillStyle = c(i ? 'lav' : 'coral'); g.beginPath(); g.arc(w * 0.121, y, w * 0.026, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.font = `700 ${w * 0.064}px "JetBrains Mono"`; g.fillText(j.org, w * 0.21, y + w * 0.01, w * 0.74); g.fillStyle = c('lav'); g.font = `400 ${w * 0.046}px "JetBrains Mono"`; g.fillText(j.when, w * 0.21, y + w * 0.085, w * 0.74); });
  }, 512)), { spot: 'experience' });

  /* ---------- the MacBook ---------- */
  const mac = group(desk, MAC.x, 0.643, MAC.z, 1, MAC.turn), lid = group(mac, 0, 0.013, -MAC.d / 2); put(box(MAC.w, 0.012, MAC.d), c('pale'), mac, 0, 0.006, 0);
  put(new THREE.PlaneGeometry(MAC.w * 0.86, MAC.d * 0.45).rotateX(-Math.PI / 2), dark(), mac, 0, 0.0125, -0.035); put(new THREE.PlaneGeometry(MAC.w * 0.36, MAC.d * 0.3).rotateX(-Math.PI / 2), plain(c('lav')), mac, 0, 0.0125, 0.062);
  put(box(MAC.w, 0.2, 0.007), c('pale'), lid, 0, 0.1, 0); put(new THREE.PlaneGeometry(MAC.w * 0.965, 0.188), drawn(MAC.w * 0.965, 0.188, (g, w, h) => {
    const r = g.createLinearGradient(0, 0, w, h); ['violet', 'coral', 'peach'].forEach((n, i) => r.addColorStop(i / 2, c(n))); g.fillStyle = c('black'); g.fillRect(0, 0, w, h); g.beginPath(); g.roundRect(w * 0.015, h * 0.025, w * 0.97, h * 0.95, w * 0.02); g.fillStyle = r; g.fill();
    g.fillStyle = 'rgba(16,14,32,.55)'; g.fillRect(w * 0.015, h * 0.025, w * 0.97, h * 0.06); g.fillStyle = c('black'); g.beginPath(); g.roundRect(w * 0.44, 0, w * 0.12, h * 0.075, w * 0.01); g.fill();
    g.fillStyle = c('screen'); g.beginPath(); g.roundRect(w * 0.2, h * 0.2, w * 0.6, h * 0.5, w * 0.015); g.fill(); [['cyan', 0.16], ['yellow', 0.3], ['lav', 0.24], ['coral', 0.12]].forEach(([n, l], i) => bar(g, c(n), w * (0.25 + i % 2 * 0.04), h * (0.28 + i * 0.1), w * l, h * 0.03));
    g.fillStyle = 'rgba(236,232,248,.45)'; g.beginPath(); g.roundRect(w * 0.26, h * 0.8, w * 0.48, h * 0.13, w * 0.02); g.fill(); ['cyan', 'violet', 'yellow', 'coral', 'cactus', 'pale'].forEach((n, i) => { g.fillStyle = c(n); g.beginPath(); g.roundRect(w * (0.285 + i * 0.074), h * 0.825, w * 0.056, h * 0.08, w * 0.012); g.fill(); });
  }, 640), lid, 0, 0.1, 0.0042);
  lid.rotation.x = MAC.open; toy('mac', mac, 'MacBook', 2.6, (t) => { const k = soft(t / 0.6) * (1 - soft((t - 1.7) / 0.7)); lid.rotation.x = MAC.open + (Math.PI / 2 - 0.02 - MAC.open) * k; });

  /* ---------- the dock and its cables. Pressing it sends a light from the MacBook to every screen ---------- */
  const dock = group(desk, DOCK.x, DOCK.y, DOCK.z); put(box(0.3, 0.046, 0.1), c('pale'), dock); [[-0.11, 0.022], [-0.07, 0.022], [-0.025, 0.03], [0.025, 0.03]].forEach(([x, w]) => put(box(w, 0.011, 0.002), dark(), dock, x, 0, 0.0505)); const led = put(new THREE.CircleGeometry(0.006, 12), plain(c('cactus')), dock, 0.12, 0, 0.0515);
  const cable = (color, ...at) => { const line = new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p))); tag(put(new THREE.TubeGeometry(line, 40, 0.0055, 6), plain(c(color)), desk), { toy: 'dock' }); return line; };
  const { x: X, z: Z } = DOCK, first = cable('coral', [MAC.x + 0.145, 0.652, MAC.z - 0.07], [MAC.x + 0.22, 0.65, MAC.z - 0.05], [X - 0.2, 0.65, Z + 0.04], [X - 0.14, 0.664, Z]);
  const lines = [cable('lav', [X + 0.02, 0.68, Z - 0.05], [X + 0.03, 0.72, Z - 0.1], [X + 0.02, 0.84, WIDE.z + 0.01]), cable('cyan', [X - 0.05, 0.68, Z - 0.05], [X - 0.07, 0.74, Z - 0.11], [X - 0.04, 0.9, WIDE.z - 0.05], [X - 0.03, 1.42, WIDE.z - 0.05]), cable('yellow', [X + 0.14, 0.664, Z], [X + 0.3, 0.65, Z - 0.02], [0.55, 0.65, -0.13], [0.72, 0.68, -0.2], [TALL.x, 0.86, WIDE.z - 0.02], [TALL.x, 1.04, WIDE.z])];
  const spark = [first, ...lines].map(() => loose(new THREE.SphereGeometry(0.013, 10, 8), c('yellow'), desk, 0, 0, 0));
  toy('dock', dock, 'Dock: one cable to the MacBook', 2.4, (t) => { [first, ...lines].forEach((l, i) => { const k = i ? (t - 0.75) / 1.3 : t / 0.75; spark[i].visible = t < 2.4 && k > 0 && k < 1; if (spark[i].visible) l.getPointAt(k, spark[i].position); }); led.material.color.set(c(t < 2.4 && Math.sin(t * 16) > 0 ? 'yellow' : 'cactus')); });
}
