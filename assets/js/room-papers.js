/* The papers on the left wall. A head with its brain signals hangs in the middle; a wire goes from it to one instrument for each paper:
   scans on a light box, an EEG screen, a lie detector, a phone and a drawing test. Pressing one opens #papers/<id>.
   Which papers there are, and their names, is read from the list under Education in index.html. x and y are those of the wall. */
import { t, paintFont } from './i18n.js?v=1';
export const PAPERS = {
  alzheimer: { at: [-1.85, 1.9], color: 'cyan', from: [-0.2, 0.2] },
  epilepsy: { at: [-0.7, 1.9], color: 'yellow', from: [0.17, 0.24] },
  'android-health': { at: [-1.85, 1.24], color: 'cactus', from: [-0.24, 0.03] },
  parkinson: { at: [-0.7, 1.24], color: 'coral', from: [0.215, 0.09] },
  'truth-in-speech': { at: [-1.27, 1.09], color: 'lav', from: [-0.03, 0.31] }
};
const HEAD = [-1.27, 1.72];

export function furnishPapers(wall, { THREE, c, light, put, group, box, rod, plain, drawn, bar, tag, toy, soft, loose, parts }, papers) {
  const root = group(wall, 0, 0, 0.012), black = () => plain(c('black')), V = (x, y, z = 0) => new THREE.Vector3(x, y, z), on = (g) => { g.lineJoin = g.lineCap = 'round'; return g; };
  const line = (g, color, width, n, at) => { on(g); g.strokeStyle = color; g.lineWidth = width; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); };
  const wires = {}, spark = {};

  /* ---------- the head: a neon outline, a brain with its folds, and an electrode for every paper ---------- */
  const head = group(root, HEAD[0], HEAD[1], 0), tube = (at, r, m, parent, closed) => { const q = new THREE.CatmullRomCurve3(at.map((p) => V(...p)), !!closed, 'centripetal'); put(new THREE.TubeGeometry(q, at.length * 8, r, 6, !!closed), m, parent); return q; };
  const face = [[-0.13, -0.33], [-0.135, -0.22], [-0.205, -0.11], [-0.25, 0.03], [-0.235, 0.17], [-0.15, 0.27], [-0.03, 0.31], [0.09, 0.295], [0.18, 0.225], [0.215, 0.12], [0.212, 0.05], [0.235, 0], [0.272, -0.06], [0.222, -0.078], [0.234, -0.112], [0.216, -0.13], [0.226, -0.155], [0.205, -0.21], [0.13, -0.225], [0.085, -0.25], [0.08, -0.33]];
  const smooth = new THREE.CatmullRomCurve3(face.map((p) => V(...p)), false, 'centripetal').getPoints(120); put(new THREE.ShapeGeometry(new THREE.Shape(smooth.map((p) => new THREE.Vector2(p.x, p.y)))), plain(c('furn-d')), head, 0, 0, 0.002); tube(face, 0.0065, plain(c('lav')), head);
  const lobe = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * Math.PI, r = 1 + 0.07 * Math.abs(Math.sin(a * 5.5)); return [-0.015 + Math.cos(a) * 0.178 * r, 0.112 + Math.sin(a) * (Math.sin(a) < 0 ? 0.105 : 0.143) * r, 0.006]; });
  put(new THREE.ShapeGeometry(new THREE.Shape(lobe.map(([x, y]) => new THREE.Vector2(x, y)))), plain(c('violet')), head, 0, 0, 0.005); tube(lobe, 0.0035, plain(c('lav')), head, true);
  [[[-0.15, 0.09], [-0.11, 0.14], [-0.13, 0.19], [-0.08, 0.215]], [[-0.07, 0.05], [-0.04, 0.1], [-0.08, 0.14], [-0.03, 0.18], [-0.04, 0.225]], [[0.02, 0.23], [0.04, 0.18], [0, 0.14], [0.04, 0.1], [0.1, 0.12]], [[0.1, 0.21], [0.09, 0.17], [0.13, 0.145]], [[-0.13, 0.055], [-0.06, 0.03], [0.02, 0.055], [0.1, 0.06]]].forEach((f) => tube(f.map(([x, y]) => [x, y, 0.008]), 0.0035, plain(c('lav')), head));
  put(box(0.3, 0.014, 0.03), black(), head, -0.025, -0.335, 0.012);

  /* ---------- the five instruments ---------- */
  const screen = (g, w, h, m, z, x = 0, y = 0) => put(new THREE.PlaneGeometry(w, h), m, g, x, y, z);
  const MAKE = {
    alzheimer(g) {      // four slices of a brain on a light box: the dark middle grows from one to the next
      put(box(0.38, 0.46, 0.04), c('furn-l'), g, 0, 0, 0.02); screen(g, 0.34, 0.42, drawn(0.34, 0.42, (q, w, h) => {
        q.fillStyle = '#0B1B2C'; q.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) {
          q.save(); q.translate(w * (0.27 + i % 2 * 0.46), h * (0.27 + (i >> 1) * 0.46)); const r = w * 0.19, k = 0.5 + i * 0.28;
          const oval = (x, y, a, b, color, turn = 0) => { q.fillStyle = color; q.beginPath(); q.ellipse(x, y, a, b, turn, 0, 7); q.fill(); };
          oval(0, 0, r, r * 1.2, '#DDF6FF'); oval(0, 0, r * 0.91, r * 1.11, '#12324A'); oval(0, 0, r * 0.84, r * 1.03, '#6FC7E6'); q.strokeStyle = '#2B6F93'; q.lineWidth = r * 0.07; on(q);
          for (let s = 0; s < 14; s++) { const a = s / 14 * 6.283; q.beginPath(); q.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 1.05); q.quadraticCurveTo(Math.cos(a + 0.16) * r * 0.7, Math.sin(a + 0.16) * r * 0.86, Math.cos(a) * r * (0.64 - i * 0.03), Math.sin(a) * r * (0.78 - i * 0.03)); q.stroke(); }
          for (const s of [-1, 1]) { oval(s * r * 0.17, -r * 0.2, r * 0.12 * k, r * 0.34 * k, '#0B1B2C', s * 0.35); oval(s * r * 0.24, r * 0.3, r * 0.1 * k, r * 0.26 * k, '#0B1B2C', -s * 0.5); } q.fillStyle = '#12324A'; q.fillRect(-r * 0.02, -r, r * 0.04, r * 2); q.restore();
        }
      }), 0.0415); for (const x of [-0.1, 0.1]) put(box(0.05, 0.022, 0.05), c('pale'), g, x, 0.222, 0.024);
    },
    epilepsy(g) {      // an EEG screen: six calm lines, and a seizure in the middle of them
      put(box(0.4, 0.46, 0.07), c('pale'), g, 0, 0, 0.035); screen(g, 0.35, 0.33, drawn(0.35, 0.33, (q, w, h) => {
        q.fillStyle = '#0D1A17'; q.fillRect(0, 0, w, h); q.fillStyle = '#1D3A32'; for (let i = 1; i < 10; i++) { q.fillRect(w * i / 10, 0, 2, h); q.fillRect(0, h * i / 10, w, 2); }
        for (let r = 0; r < 6; r++) { const y = h * (0.12 + r * 0.152); line(q, r % 2 ? '#8FE0B4' : '#F2E394', h * 0.013, 420, (t) => { const fit = Math.max(0, 1 - Math.abs(t - 0.56) / 0.22), p = t * 17 % 1; return [t * w, y + h * ((Math.sin(t * 71 + r * 2) + Math.sin(t * 113 + r * 5)) * 0.009 - (p < 0.16 ? 1 - Math.abs(p - 0.08) / 0.08 : -0.3 * Math.sin((p - 0.16) / 0.84 * Math.PI)) * 0.085 * Math.min(1, fit * 2.4))]; }); }
      }), 0.0715, 0, 0.045); ['coral', 'yellow', 'cactus'].forEach((n, i) => put(rod(0.017, 0.017, 0.018).rotateX(Math.PI / 2), c(n), g, -0.14 + i * 0.055, -0.175, 0.078)); for (let i = 0; i < 4; i++) put(box(0.008, 0.045, 0.004), black(), g, 0.08 + i * 0.022, -0.175, 0.072);
    },
    'truth-in-speech'(g) {      // a polygraph: paper runs out of it below three needles
      put(box(0.6, 0.27, 0.06), c('furn-l'), g, 0, 0, 0.03); screen(g, 0.45, 0.225, drawn(0.45, 0.225, (q, w, h) => {
        q.fillStyle = c('page'); q.fillRect(0, 0, w, h); q.fillStyle = c('page-d'); for (let i = 1; i < 16; i++) q.fillRect(w * i / 16, 0, 2, h); for (let i = 1; i < 8; i++) q.fillRect(0, h * i / 8, w, 2);
        line(q, '#D9485F', h * 0.022, 300, (t) => { const p = t * 11 % 1, a = t > 0.62 ? 0.5 : 1; return [t * w, h * (0.25 - a * 0.15 * Math.exp(-p * 4) * Math.min(1, p * 12) - a * 0.04 * Math.exp(-(((p - 0.5) * 9) ** 2)))]; });
        line(q, '#5A4BB0', h * 0.022, 300, (t) => [t * w, h * (0.58 - 0.17 * Math.exp(-(((t - 0.74) * 8) ** 2)) - 0.02 * Math.sin(t * 19))]); line(q, '#1C1A34', h * 0.022, 300, (t) => [t * w, h * (0.84 + 0.07 * Math.sin(t < 0.6 ? t * 38 : 22.8 + (t - 0.6) * 66))]);
      }), 0.0615, -0.055); [['coral', 0.06], ['violet', 0], ['pale', -0.06]].forEach(([n, y]) => { put(rod(0.016, 0.016, 0.02).rotateX(Math.PI / 2), c(n), g, 0.25, y, 0.07); const s = put(box(0.075, 0.005, 0.004), black(), g, 0.205, y, 0.078); s.rotation.z = -y * 1.6; });
      for (const y of [-0.12, 0.12]) put(rod(0.011, 0.011, 0.47, 12).rotateZ(Math.PI / 2), black(), g, -0.055, y, 0.066);
    },
    'android-health'(g) {      // a phone with a heart on it
      put(new THREE.ExtrudeGeometry(rounded(0.25, 0.46, 0.034), { depth: 0.026, bevelEnabled: false, curveSegments: 8 }), c('black'), g); screen(g, 0.222, 0.424, drawn(0.222, 0.424, (q, w, h) => {
        q.fillStyle = c('black'); q.fillRect(0, 0, w, h); q.beginPath(); q.roundRect(0, 0, w, h, w * 0.1); q.fillStyle = '#12352F'; q.fill(); bar(q, c('black'), w * 0.36, h * 0.022, w * 0.28, h * 0.022);
        q.save(); q.translate(w / 2, h * 0.3); q.scale(w * 0.3, w * 0.3); q.fillStyle = '#F0697B'; q.beginPath(); q.moveTo(0, 0.85); q.bezierCurveTo(-1.5, -0.1, -0.85, -1.15, 0, -0.42); q.bezierCurveTo(0.85, -1.15, 1.5, -0.1, 0, 0.85); q.fill(); q.restore();
        line(q, '#FFFFFF', w * 0.022, 200, (t) => { const p = t * 2 % 1, y = p > 0.36 && p < 0.42 ? 0.3 : p >= 0.42 && p < 0.52 ? -1 : p >= 0.52 && p < 0.58 ? 0.42 : 0; return [w * (0.08 + t * 0.84), h * (0.57 + y * 0.055)]; });
        [['#8FE0B4', 0.68], ['#F2E394', 0.8]].forEach(([n, y], i) => { q.fillStyle = '#1D4A41'; q.beginPath(); q.roundRect(w * 0.08, h * y, w * 0.84, h * 0.095, w * 0.05); q.fill(); q.fillStyle = n; q.beginPath(); q.arc(w * 0.2, h * (y + 0.0475), w * 0.055, 0, 7); q.fill(); bar(q, '#DFF5EA', w * 0.32, h * (y + 0.036), w * (0.46 - i * 0.14), h * 0.022); });
      }), 0.0275);
    },
    parkinson(g) {      // the spiral of a drawing test: steady at first, then the hand trembles
      put(box(0.36, 0.46, 0.022), c('honey'), g, 0, 0, 0.011); const sheet = group(g, 0, -0.015, 0.024); screen(sheet, 0.31, 0.39, drawn(0.31, 0.39, (q, w, h) => {
        q.fillStyle = c('page'); q.fillRect(0, 0, w, h); const X = w / 2, Y = h * 0.44; q.setLineDash([w * 0.02, w * 0.025]); line(q, '#B9B0DC', w * 0.012, 300, (t) => { const a = t * 6 * Math.PI, r = t * w * 0.41; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }); q.setLineDash([]);
        line(q, '#D9485F', w * 0.02, 900, (t) => { const a = t * 6 * Math.PI, r = t * w * 0.41 + Math.sin(t * t * 430) * w * 0.034 * Math.max(0, t - 0.3) * 1.4; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }); bar(q, '#B9B0DC', w * 0.1, h * 0.88, w * 0.5, h * 0.022); bar(q, '#B9B0DC', w * 0.1, h * 0.93, w * 0.34, h * 0.022);
      }), 0); put(box(0.13, 0.034, 0.03), c('pale'), g, 0, 0.212, 0.03); const pen = put(rod(0.008, 0.008, 0.24, 8), c('coral'), g, 0.125, -0.1, 0.045); pen.rotation.z = 0.32;
    }
  };
  function rounded(w, h, r) { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }

  const ink = (id) => (light && PAPERS[id].color === 'yellow' ? c('honey') : c(PAPERS[id].color)), rest = () => c(light ? 'furn' : 'dim');
  parts.hung = { head };      // what hangs here, for the room as it was (room-time.js)
  papers.forEach(({ id, name, title }) => {
    const p = PAPERS[id]; if (!p) return; const [x, y] = p.at, wide = id === 'truth-in-speech', side = Math.sign(x - HEAD[0]), set = parts.hung[id] = group(root, 0, 0, 0), g = group(set, x, y, 0); MAKE[id](g);
    /* the name below it, on a small plate in the colour of its wire */
    const pw = 0.38, ph = 0.062; put(new THREE.PlaneGeometry(pw, ph), drawn(pw, ph, (q, w, h) => { q.fillStyle = c('black'); q.fillRect(0, 0, w, h); q.fillStyle = c(p.color); q.fillRect(0, 0, w * 0.022, h); q.fillStyle = '#ECEAF7'; q.font = `700 ${h * 0.54}px ${paintFont()}`; q.textBaseline = 'middle'; q.fillText(name, w * 0.065, h * 0.54, w * 0.92); }, 512), g, 0, wide ? -0.18 : -0.275, 0.006);
    tag(g, { paper: id, name: title });
    const [a, b] = p.from, sx = HEAD[0] + a, sy = HEAD[1] + b, skin = plain(rest());
    /* the lie detector hangs below the head: its wire goes round the back of it */
    const way = wide ? [[sx, sy, 0.02], [sx - 0.17, sy - 0.01, 0.01], [HEAD[0] - 0.31, sy - 0.22, 0.01], [HEAD[0] - 0.29, sy - 0.5, 0.012], [HEAD[0] - 0.2, y + 0.25, 0.014], [x - 0.2, y + 0.135, 0.02]] : [[sx, sy, 0.02], [sx + side * 0.05, sy + (b > 0.15 ? 0.05 : -0.02), 0.014], [(sx + x - side * 0.2) / 2, (sy + y) / 2 + (b > 0.15 ? 0.05 : -0.06), 0.014], [x - side * (id === 'android-health' ? 0.12 : 0.18), y + (b > 0.15 ? 0.02 : 0.08), 0.02]];
    const curve = tube(way, 0.0055, skin, set), node = plain(c(p.color)); put(new THREE.SphereGeometry(0.017, 14, 10), node, set, sx, sy, 0.022);
    wires[id] = { curve, skin }; spark[id] = [0, 1, 2].map(() => loose(new THREE.SphereGeometry(0.014, 10, 8), ink(id), root, 0, 0, 0));
    const run = parts.toys['signal-' + id] = { name: title, secs: 3.4, step(t) { spark[id].forEach((s, i) => { const k = (t - i * 0.42) / 1.7; s.visible = t < 3.4 && k > 0 && k < 1; if (s.visible) curve.getPointAt(soft(k), s.position); }); } }; run.step(9);
  });
  /* pressing the head sends a signal to all of them */
  toy('brain', head, t('Brain signals'), 3.4, (t) => { for (const id in wires) parts.toys['signal-' + id].step(t); head.scale.setScalar(1 + (t < 3.4 ? 0.02 * Math.sin(t * 9) * Math.exp(-t) : 0)); });
  /* the wire of the open paper is lit */
  parts.paper = (open) => { for (const id in wires) wires[id].skin.color.set(id === open ? ink(id) : open ? rest() : ink(id)); }; parts.paper('');
}
