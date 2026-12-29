/* The owner in the 3D room: the very drawing of the flat room (things.js), moved by a small skeleton.
   Head, body and props are painted once; arms and legs are strokes. They are put together on a canvas for every
   frame he moves in, and shown on a sheet that always faces the camera. Everything is measured from the hips. */
import * as THREE from './vendor/three.module.min.js';
import { me, guitar, FLOOR } from './things.js?v=20261229d';

const UNIT = 0.0031, ROOMY = { x: -190, y: 235, w: 380, h: 490 }, TALL = { x: -190, y: 130, w: 380, h: 595 };      // metres per drawing unit, and the part of the drawing that is shown
const STAND = 500, SIT = 568, SOFA = 608, REST = { l: [-53, 29], r: [53, 29] };      // height of the hips, and arms that just hang
const HOLD = [82, -84], DECK = 20;      // the hand that carries the umbrella, and the height of the scooter's deck
const POSES = {
  wave: { l: REST.l, r: [96, -186], look: 0.15, secs: 2.8, then: 'fold' },
  fold: { l: [36, -66], r: [-36, -74], look: 0.1, free: true },
  left: { l: [-118, -150], r: REST.r, look: -0.7 },
  right: { l: REST.l, r: [118, -150], look: 0.7 },
  mug: { l: REST.l, r: [30, -88], prop: ['mug', 'r'], look: -0.2, free: true, sip: true },
  brew: { l: [-120, -54], r: REST.r, look: -0.8, down: 3 },
  phone: { l: REST.l, r: [30, -72], prop: ['phone', 'r'], look: 0.45, down: 3 },
  call: { l: REST.l, r: [40, -172], prop: ['receiver', 'r'], look: -0.15, free: true },
  book: { l: [-38, -66], r: [38, -66], prop: ['book', 'm'], down: 7 },
  hold: { l: [-36, -31], r: [86, -59], hold: true, look: 0.35, down: 4 },      // both hands follow the guitar, see spot()
  sofa: { hip: SOFA, l: [-128, -128], r: [46, 4], look: -0.2, free: true },
  pad: { hip: SOFA, l: [-35, -30], r: [35, -30], prop: ['pad', 'm'], down: 6 },
  type: { hip: SIT, back: true, l: [-64, -72], r: [64, -72] }
};

/* Critically damped spring, stepped exactly, as in scene.js: it can be re-aimed in flight and never jerks. */
class Spring {
  constructor(v, w) { this.v = this.t = v; this.d = 0; this.w = w; }
  step(dt, jump) {
    const x = this.v - this.t, near = Math.abs(this.t) > 5 ? 0.05 : 0.002; if (jump || Math.abs(x) < near && Math.abs(this.d) < near * 8) { this.v = this.t; this.d = 0; return false; }
    const e = Math.exp(-this.w * dt), k = (this.d + this.w * x) * dt; this.d = (this.d - this.w * k) * e; this.v = this.t + (x + k) * e; return true;
  }
}
/* the guitar he holds: where the middle of its body is, how far its neck leans, and a point of its drawing (x across, y along) from his hips */
const BODY = [-26, -34], LEAN = 74 * Math.PI / 180, spot = (x, y) => [BODY[0] + x * Math.cos(LEAN) - y * Math.sin(LEAN), BODY[1] + x * Math.sin(LEAN) + y * Math.cos(LEAN)], atFret = (n) => 38 - 183 * 2 ** (-n / 12);
const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

/* pace: how much quicker than a stroll in the room he goes; the street is longer than a room. wheels: the same on the scooter.
   tall: leaves space above him for the umbrella. warm: a woollen hat and a scarf. take: what he carries outside, by the season */
export function createMe({ calm, fav, small, wake, pace = 1, wheels = 8, tall = false, warm = false, take = 'umbrella' }) {
  const BOX = tall ? TALL : ROOMY;
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim(), K = small ? 1.1 : 1.6;
  /* the canvas goes to the graphics card for every frame he moves in, so it is sent just as it is stored and shown just as it is painted:
     asking for a change of colour space on the way took three frames out of four on a busy computer */
  const canvas = document.createElement('canvas'); canvas.width = Math.round(BOX.w * K); canvas.height = Math.round(BOX.h * K); const g = canvas.getContext('2d', { willReadFrequently: true });
  const map = new THREE.CanvasTexture(canvas); map.premultiplyAlpha = true; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  const root = new THREE.Group(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(BOX.w * UNIT, BOX.h * UNIT).translate(0, (FLOOR - BOX.y - BOX.h / 2) * UNIT, 0), new THREE.ShaderMaterial({
    uniforms: { map: { value: map } }, transparent: true, premultipliedAlpha: true, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D map; varying vec2 at; void main() { gl_FragColor = texture2D(map, at); }'
  }));
  sheet.raycast = () => {}; sheet.renderOrder = 2; root.add(sheet);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.4, 0.1).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({ visible: false })); body.userData.tag = { spot: 'about' }; root.add(body);      // what a press hits

  /* ---------- the painted parts ---------- */
  let gone = false; const parts = {}, NS = 'http://www.w3.org/2000/svg';
  function part(name, html, [x, y, w, h]) {
    const img = new Image(); parts[name] = null;
    img.onload = () => { if (gone) return; const n = document.createElement('canvas'); n.width = Math.ceil(w * K * 1.25); n.height = Math.ceil(h * K * 1.25); n.getContext('2d').drawImage(img, 0, 0, n.width, n.height); parts[name] = { n, x, y, w, h }; wake(); };
    img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="${NS}" viewBox="${x} ${y} ${w} ${h}" width="${w * 3}" height="${h * 3}" font-family="monospace">${html}</svg>`.replace(/var\(--s-([\w-]+)\)/g, (_, n) => c(n)));
  }
  const doc = document.createElementNS(NS, 'svg'); doc.innerHTML = me; const pick = (id, off = []) => { const n = doc.querySelector(id).cloneNode(true); off.forEach((s) => n.querySelectorAll(s).forEach((m) => m.remove())); n.removeAttribute('transform'); return new XMLSerializer().serializeToString(n); };
  const TORSO = [-72, -152, 144, 176], HEAD = [-54, -66, 108, 158];
  part('front', pick('#me-torso', ['.on-back']), TORSO); part('back', pick('#me-torso', ['.on-front']), TORSO);
  part('head', pick('#me-head', ['.on-back', '#me-face']), HEAD); part('nape', pick('#me-head', ['.on-front']), HEAD); part('face', pick('#me-face', ['#me-eyes', '#me-shades']), HEAD); part('eyes', pick('#me-eyes'), HEAD);
  const sunny = document.documentElement.dataset.theme === 'light'; if (sunny) part('shades', pick('#me-shades'), HEAD);      // sunglasses by day
  doc.querySelectorAll('#me-prop > g').forEach((n) => part(n.dataset.prop, new XMLSerializer().serializeToString(n), [-46, -48, 92, 80]));
  part('receiver', `<path d="M-3 -34Q-17 -34 -17 -22Q-17 -14 -7 -14Q4 0 -7 14Q-17 14 -17 22Q-17 32 -3 32Q15 26 15 0Q15 -28 -3 -34Z" fill="${c('black')}" stroke="${c('edge')}" stroke-width="2"/>`, [-46, -48, 92, 80]);
  fav.guitars.forEach((x) => part('guitar-' + x.id, guitar(x), [-60, -190, 120, 270]));
  const SHOE = new Path2D('M-17 0Q-17 -15 0 -15Q17 -15 17 0Z'), TINT = { leg: c('jeans'), far: '#' + new THREE.Color(c('jeans')).lerp(new THREE.Color(c('black')), 0.28).getHexString(), edge: c('edge'), arm: c('jacket-m'), shine: c('shine'), hand: c('skin'), shoe: c('pale') };
  function stamp(name, x, y, turn = 0, sx = 1, sy = 1) { const p = parts[name]; if (!p) return; g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy); g.drawImage(p.n, p.x, p.y, p.w, p.h); g.restore(); }
  function stroke(points, color, width) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }
  /* two equal bones from a to b; bend -1..1 says to which side the joint goes, and how far */
  function bones([ax, ay], [bx, by], len, bend) {
    let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1; const most = 2 * len - 0.5; if (d > most) { dx *= most / d; dy *= most / d; d = most; }
    const t = Math.atan2(dy, dx) + bend * Math.acos(Math.min(1, d / (2 * len))); return [[ax, ay], [ax + Math.cos(t) * len, ay + Math.sin(t) * len], [ax + dx, ay + dy]];
  }

  /* ---------- state ---------- */
  const s = { hip: new Spring(STAND, 7), lx: new Spring(REST.l[0], 8), ly: new Spring(REST.l[1], 8), rx: new Spring(REST.r[0], 8), ry: new Spring(REST.r[1], 8), look: new Spring(0, 6), tilt: new Spring(0, 6), down: new Spring(0, 7), side: new Spring(0, 7), walk: new Spring(0, 6), back: new Spring(0, 9), prop: new Spring(0, 11), ride: new Spring(0, 9), brolly: new Spring(0, 9) };
  let path = [], pose = 'fold', item = '', since = 0, leave = null, speed = 0, top = 1, phase = 0, shown = null, gaze = 0, music = false, tune = null, pluck = 0, fret = 3, fresh = true, riding = false, carry = false, way = 1, roll = 0;
  const arrived = () => !path.length;

  /* ---------- what he takes along outside ---------- */
  const line = (color, width, ...p) => stroke(p, color, width);
  function umbrella(x, y, k, lean) {      // it opens from a closed stick; the hand is drawn over the handle later
    g.save(); g.translate(x, y); g.rotate(-0.19 + lean); line(c('pale'), 5, [0, 16], [0, -222]); g.strokeStyle = c('honey'); g.lineWidth = 7; g.beginPath(); g.arc(-8, 16, 8, 0, Math.PI); g.stroke();
    g.translate(0, -222); g.scale(mix(0.12, 1, k), mix(1.6, 1, k)); const R = 122, rim = 62;
    g.fillStyle = c('coral'); g.beginPath(); g.moveTo(-R, rim); g.bezierCurveTo(-R * 0.86, -26, R * 0.86, -26, R, rim); for (let i = 0; i < 4; i++) { const a = R - i * R / 2; g.quadraticCurveTo(a - R / 4, rim - 20, a - R / 2, rim); } g.fill();
    g.fillStyle = c('coral-d'); g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(-R * 0.42, 8, -R / 2, rim); g.quadraticCurveTo(-R / 4, rim - 20, 0, rim); g.fill(); g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(R * 0.72, 0, R, rim); g.quadraticCurveTo(R * 0.75, rim - 20, R / 2, rim); g.quadraticCurveTo(R * 0.42, 8, 0, -5); g.fill();
    line(c('pale'), 5, [0, -5], [0, -16]); g.restore();
  }
  /* the other things are held in front of him: each is drawn over his arm, and his hand over it */
  const blob = (color, x, y, r, r2 = r) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, r, r2, 0, 0, 7); g.fill(); }, shape = (color, ...p) => { g.fillStyle = color; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const THINGS = {
    flowers(x, y, k, lean) {
      g.save(); g.translate(x, y); g.rotate(0.14 + lean); g.scale(k, k); const at = [[-34, -84, 'coral'], [32, -88, 'yellow'], [0, -112, 'pale'], [-17, -62, 'lav'], [19, -64, 'coral'], [-46, -58, 'yellow'], [46, -60, 'lav']];
      for (const [a, b] of at) line(c('cactus'), 5, [0, 8], [a, b]); for (const [a, b] of [[-52, -78], [54, -80], [-18, -100], [20, -106]]) blob(c('cactus'), a, b, 7, 14);
      shape(c('peach'), [-9, 26], [-42, -46], [-16, -36], [0, -52], [18, -36], [42, -46], [9, 26]); shape(c('coral'), [-13, -4], [13, -4], [11, 8], [-11, 8]);
      for (const [a, b, n] of at) { for (let i = 0; i < 5; i++) blob(c(n), a + Math.cos(i * 1.257 + a) * 9, b + Math.sin(i * 1.257 + a) * 9, 8.5); blob(c(n === 'yellow' ? 'honey' : 'yellow'), a, b, 5.5); } g.restore();
    },
    icecream(x, y, k, lean) {
      g.save(); g.translate(x, y); g.rotate(0.1 + lean); g.scale(k, k); blob(c('coral'), -14, -62, 23); blob(c('pale'), 15, -62, 23); blob(c('peach'), 0, -90, 23); blob(c('coral'), 4, -116, 7); line(c('honey'), 6, [15, -92], [28, -124]);
      shape(c('honey'), [-33, -50], [33, -50], [0, 34]); g.strokeStyle = c('coral-d'); g.globalAlpha = 0.5; g.lineWidth = 3; g.beginPath(); for (const a of [-18, 0, 18]) { g.moveTo(a, -48); g.lineTo(a * 0.3 + 11, 2); g.moveTo(a, -48); g.lineTo(a * 0.3 - 11, 2); } g.stroke(); g.globalAlpha = 1; line(c('honey'), 9, [-33, -50], [33, -50]); g.restore();
    },
    flask(x, y, k, lean, t) {      // a flask with its cup on top; the tea steams
      g.save(); g.translate(x, y); g.rotate(0.06 + lean); g.scale(k, k); g.fillStyle = c('coral'); g.beginPath(); g.roundRect(-21, -62, 42, 92, 9); g.fill(); g.fillStyle = c('pale'); g.fillRect(-21, -46, 42, 9); g.fillRect(-21, 12, 42, 7); g.fillStyle = c('black'); g.fillRect(-15, -72, 30, 12);
      shape(c('pale'), [-19, -98], [19, -98], [14, -70], [-14, -70]); blob(c('honey'), 0, -98, 18, 4.5); g.lineCap = 'round'; g.strokeStyle = c('pale'); g.lineWidth = 5; for (const a of [-8, 8]) { g.globalAlpha = 0.65; g.beginPath(); for (let i = 0; i <= 8; i++) g[i ? 'lineTo' : 'moveTo'](a + Math.sin(i * 0.9 + a - (calm ? 0 : t * 2.4)) * 5, -108 - i * 5); g.stroke(); } g.globalAlpha = 1; g.restore();
    }
  };
  function scooter(k) {
    g.save(); g.translate(0, FLOOR); g.scale(way * k, k); const y = -DECK;
    line(c('coral-d'), 9, [58, y - 2], [84, y + 2]); line(c('coral'), 10, [-72, y + 2], [60, y + 2]); line(c('pale'), 8, [82, y + 2], [66, -238]); line(c('black'), 11, [54, -240], [82, -236]);
    g.fillStyle = c('yellow'); g.beginPath(); g.arc(78, -206, 7, 0, 7); g.fill();
    for (const x of [-76, 86]) { g.fillStyle = c('black'); g.beginPath(); g.arc(x, -13, 13, 0, 7); g.fill(); g.strokeStyle = c('lav'); g.lineWidth = 3; g.beginPath(); g.arc(x, -13, 6, roll, roll + 4.4); g.stroke(); }
    g.restore();
  }

  /* ---------- one picture ---------- */
  function paint(t) {
    const ride = s.ride.v, w = s.walk.v * (1 - ride), side = s.side.v * Math.max(w, ride), turn = Math.abs(side), away = s.back.v > 0.5, P = POSES[pose], still = calm ? 0 : 1, breath = still * Math.sin(t * 1.7) * (1 - w);
    const sit = clamp((s.hip.v - STAND) / (SOFA - STAND)), stride = strideOf(speed), hip = s.hip.v + w * (4 + 2 * Math.cos((phase - 0.05) * Math.PI * 4)), sway = w * (1 - turn) * Math.sin(phase * Math.PI * 2) * 4, lean = side * 0.045;
    g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, BOX.w, BOX.h); g.translate(-BOX.x, -BOX.y); g.scale(Math.max(0.12, Math.abs(1 - 2 * s.back.v)), 1); g.lineCap = g.lineJoin = 'round';      // turning round: he narrows, and widens again as his other side

    if (ride > 0.02) scooter(ride);
    g.save(); g.translate(0, -DECK * ride);
    if (s.brolly.v > 0.02 && take === 'umbrella') umbrella(sway + HOLD[0], hip + HOLD[1], s.brolly.v, side * 0.05);

    /* where a foot is (1 ahead, -1 behind), how high, and how far it is tipped on its toes. It stands for three fifths of a step, lifts
       its heel, and swings forward low, leaving and meeting the floor at the speed the floor has under him, so nothing jerks */
    const foot = (k) => { if (ride > 0.5) return [k * 0.5, 0, 0]; const p = (phase + (k > 0 ? 0.5 : 0)) % 1; if (p < 0.6) { const heel = soft((p - 0.38) / 0.22); return [1 - 2 * p / 0.6, heel * 0.55, heel * 0.7 - 0.3 * (1 - soft(p / 0.1))]; } const q = (p - 0.6) / 0.4; return [-1 + 2 * soft(q) - 4 / 3 * q * (1 - q) * (1 - 2 * q), 0.55 * (1 - soft(q / 0.8)) + 0.6 * Math.sin(Math.PI * q) ** 2, 0.7 - soft(q / 0.85)]; };
    const far = side > 0.25 ? 1 : side < -0.25 ? -1 : 0;
    const leg = (k) => {
      if (away && sit > 0.35) return;      // under the desk, behind the chair
      const [f, up, roll] = foot(k), hx = sway + k * mix(25, 13, turn), hy = hip + 8, fx = mix(k * mix(26, 35, sit), k * 7, turn) + side * f * stride, fy = FLOOR - 6 - w * up * mix(14, 15, turn) + w * (1 - turn) * f * 4 * (away ? -1 : 1);
      if (sit > 0.3 && !away) {      // seen from the front the thighs come towards us: short and wide, over the hem of the jacket, with the shins below
        const at = [k * mix(26, 45, sit), mix((hy + fy) / 2, hip + 24, sit)]; stroke([at, [k * mix(26, 40, sit), fy - 8]], TINT.far, 35); g.save(); g.translate(k * mix(26, 41, sit), fy + 6); g.rotate(k * 0.12); g.fillStyle = TINT.shoe; g.fill(SHOE); g.restore();
        stroke([[k * 27, hip + 2], at], TINT.leg, mix(37, 47, sit)); g.save(); g.globalAlpha = 0.35 * sit; g.strokeStyle = TINT.shine; g.lineWidth = 3; g.beginPath(); g.arc(...at, 17, k > 0 ? 0.2 : 1.6, k > 0 ? 1.5 : 2.9); g.stroke(); g.restore(); return;
      }
      const bent = bones([hx, hy], [fx, fy - 8], 99.5, side > 0 ? -1 : 1), front = [mix(hx, fx, 0.5) + k * 5 * sit, mix((hy + fy) / 2, hy + 14, sit) - w * up * 8], knee = [mix(front[0], bent[1][0], turn), mix(front[1], bent[1][1], turn)], end = turn > 0.5 ? bent[2] : [fx, fy - 8];
      stroke([[hx, hy], knee, end], k === far ? TINT.far : TINT.leg, 37); g.save(); g.translate(end[0] + side * 6, end[1] + 14); g.rotate(side * roll * 0.6); g.scale(1 + turn * 0.18, 1); g.fillStyle = TINT.shoe; g.fill(SHOE); g.restore();
    };
    const sw = 46 * (1 - 0.2 * turn), sy = hip - 114 - breath * 0.8, ends = {};
    const arm = (n) => {
      const k = n === 'l' ? -1 : 1, sx = sway + k * sw + lean * 114, swing = Math.cos(phase * Math.PI * 2) * k, ahead = Math.max(0, swing);
      /* walking: the arm hangs from the shoulder and swings against the leg of its side */
      const free = [sx + k * 7 * (1 - turn) - k * ahead * 9 * (1 - turn) + side * swing * 33, sy + 143 - ahead * 13 - Math.abs(swing) * 3], busy = k > 0 ? s.brolly.v : 0, a = w * (1 - busy);
      const at = [mix(sway + s[n + 'x'].v, free[0], a), mix(hip + s[n + 'y'].v - breath, free[1], a)];
      const d = Math.hypot(at[0] - sx, at[1] - sy), hang = clamp((at[1] - sy - 95) / 40), len = Math.min(78, mix(d * 0.58 + 14, d / 2 + 2.2, hang)), up = clamp((at[1] - sy + 14) / 22, -1, 1), line = bones([sx, sy], at, len, mix(-k * (up < 0 ? -1 : 1) * Math.abs(up), Math.sign(side) || 1, turn));
      stroke(line, TINT.edge, 37); stroke(line, TINT.arm, 32); g.save(); g.translate(k * 7, -4); g.setLineDash([len * 0.3, len * 0.55]); g.lineDashOffset = -len * 0.3; stroke(line, TINT.shine, 3.4); g.restore();
      g.fillStyle = TINT.hand; g.beginPath(); g.arc(...line[2], 11.5, 0, 7); g.fill(); ends[n] = line[2];
    };
    const legs = far < 0 ? [-1, 1] : [1, -1], sitting = sit > 0.3 && !away; if (!sitting) legs.forEach(leg);
    if (away) { arm('l'); arm('r'); } else if (far) arm(far > 0 ? 'r' : 'l');      // the arm on the far side goes behind him
    stamp(away ? 'back' : 'front', sway, hip, lean, 1 - 0.13 * turn, 1 + breath * 0.004);
    if (sitting) legs.forEach(leg);
    if (warm) {
      const x = sway + lean * 120, y = hip - 109, wind = still * (Math.sin(t * 2.3) * 3 + w * 8) * (side < 0 ? 1 : -1); g.lineCap = 'butt'; stroke([[x + 17, y], [x + 21 + wind * 0.4, y + 34], [x + 19 + wind, y + 66]], c('coral-d'), 21); stroke([[x + 20 + wind * 0.8, y + 48], [x + 19.5 + wind * 0.95, y + 55]], c('pale'), 21); g.lineCap = 'round';
      g.strokeStyle = c('coral'); g.lineWidth = 23; g.beginPath(); g.moveTo(x - 30, y - 7); g.quadraticCurveTo(x, y + 13, x + 30, y - 7); g.stroke();
    }
    const nod = music && !away && w < 0.1 ? Math.sin(t * 5.2) * 0.04 : 0, hx = sway + lean * 185 + side * 4, hy = hip - 185 + s.down.v - breath * 1.4 + Math.abs(nod) * 14, tilt = s.tilt.v + nod + lean * 0.4;
    stamp(away ? 'nape' : 'head', hx, hy, tilt);
    if (!away) { const x = hx + s.look.v * 5; stamp('face', x, hy, tilt); stamp('eyes', x + s.look.v, hy, tilt, 1, still && t % 4.3 < 0.13 ? 0.12 : 1); if (sunny) stamp('shades', x + s.look.v * 0.6, hy, tilt); }
    if (warm) {
      g.save(); g.translate(hx, hy); g.rotate(tilt); g.fillStyle = c('coral'); g.beginPath(); g.moveTo(-43, -26); g.bezierCurveTo(-46, -88, 46, -88, 43, -26); g.closePath(); g.fill(); g.strokeStyle = c('coral-d'); g.lineWidth = 3; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(k * 50, -34); g.quadraticCurveTo(k * 48, -60, k * 22, -70); g.stroke(); }
      g.fillStyle = c('coral-d'); g.beginPath(); g.roundRect(-47, -40, 94, 20, 9); g.fill(); g.fillStyle = c('pale'); g.beginPath(); g.arc(0, -77, 12, 0, 7); g.fill(); g.restore();
    }
    if (P.hold && s.prop.v > 0.02) {      // the strap, the arm behind the neck, the guitar, the fingers round the neck, and the arm that strikes the strings
      const k = s.prop.v, [ax, ay] = spot(-20, -26); stroke([[sway + ax, hip + ay], [sway + 37, hip - 122]], c('coral'), 10 * k); arm('r'); stamp('guitar-' + item, sway + BODY[0], hip + BODY[1] - breath, LEAN, k, k);
      g.save(); g.translate(...ends.r); g.rotate(LEAN); for (let i = 0; i < 4; i++) { stroke([[1, i * 7 - 10.5], [-14, i * 7 - 11.5]], TINT.edge, 7.6); stroke([[2, i * 7 - 10.5], [-14, i * 7 - 11.5]], TINT.hand, 6); } g.restore();
      arm('l'); g.save(); g.translate(...ends.l); g.rotate(-0.25); for (let i = 0; i < 3; i++) stroke([[2, i * 6 - 5], [15 - i * 2, i * 6 - 2]], TINT.hand, 6.5); g.fillStyle = c('yellow'); if (item !== 'classical') { g.beginPath(); g.moveTo(14, -7); g.lineTo(23, 0); g.lineTo(13, 3); g.closePath(); g.fill(); } g.restore();
    } else if (!away) { if (far) arm(far > 0 ? 'l' : 'r'); else { arm('l'); arm('r'); } }
    if (s.brolly.v > 0.02 && take !== 'umbrella') { const [x, y] = ends.r; THINGS[take](x + 6, y, s.brolly.v, side * 0.05, t); blob(TINT.hand, x, y, 11.5); }
    if (P.prop && s.prop.v > 0.02) { const q = P.prop[1], a = q === 'm' ? [(ends.l[0] + ends.r[0]) / 2, (ends.l[1] + ends.r[1]) / 2] : ends[q]; stamp(P.prop[0], ...a, s.tilt.v * (P.sip ? 3 : 1), s.prop.v, s.prop.v); if (P.prop[0] === 'pad') for (const [n, k] of [['l', 1], ['r', -1]]) { g.save(); g.translate(...ends[n]); g.rotate(k * 0.35); g.fillStyle = TINT.hand; g.beginPath(); g.roundRect(-6 + k * 5, -20, 12, 22, 6); g.fill(); g.restore(); } }      // the thumbs lie on the sticks
    g.restore();
    map.needsUpdate = true;
  }

  function set(name) { pose = name; since = 0; fret = 3; }
  return {
    root, seated: () => arrived() && pose === 'type' && s.hip.v > SIT - 30, state: () => ({ x: root.position.x, z: root.position.z, leave, music, tune }),
    holds: () => (s.prop.t < 0.5 ? null : POSES[pose].prop ? POSES[pose].prop[0] : POSES[pose].hold ? item : null),
    ride(on) { riding = on && !calm; }, riding: () => riding && path.length > 0, carry(on) { carry = on; },
    gaze(x) { gaze = clamp(x, -1, 1); }, music(on) { music = on; }, strum(x) { tune = x; },
    at(o) { root.position.set(o.x, 0, o.z); leave = o.leave; music = o.music; tune = o.tune; },
    go(to, what, jump) {
      const { x, z } = root.position, far = Math.hypot(to.at[0] - x, to.at[1] - z) > 0.02; item = to.pose === 'hold' ? what : '';
      const next = item !== '' && !fav.guitars.some((q) => q.id === item) ? 'left' : to.pose; set(next);
      path = !far ? [] : leave && to.via && leave.join() === to.via.join() ? [to.at] : [leave, to.via, to.at].filter(Boolean); leave = to.via || null;
      let long = 0, a = [x, z]; for (const q of path) { long += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } top = clamp(long / 3, 0.5, 0.7) * (riding ? wheels : pace);      // a stroll; a little quicker across the room
      if (jump || calm) { path = []; root.position.set(to.at[0], 0, to.at[1]); if (calm && POSES[pose].then) set(POSES[pose].then); fresh = true; }
    },
    /* one step in time. 2: he is on the move, 1: he only breathes and blinks, 0: at rest */
    tick(now, dt, yaw) {
      const t = now / 1000, up = s.hip.v < STAND + 22, p = root.position; root.rotation.y = -yaw;
      if (!path.length) riding = false; const quickness = riding ? wheels : pace; let left = 0, vx = 0, vz = 0; { let a = [p.x, p.z]; for (const q of path) { left += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; } }
      if (path.length && up) {      // he stands up first, starts slowly and slows down before he stops
        speed += clamp(Math.min(top, Math.sqrt(1.1 * quickness * left) + 0.05) - speed, -4 * quickness * dt, 1.3 * quickness * dt); let go = speed * dt; roll += go / (13 * UNIT) * way; phase = (phase + go / (stepOf(speed))) % 1;
        while (go > 0 && path.length) { const dx = path[0][0] - p.x, dz = path[0][1] - p.z, d = Math.hypot(dx, dz); if (d > 0) { vx = dx / d; vz = dz / d; } if (d <= go) { p.x = path[0][0]; p.z = path[0][1]; go -= d; path.shift(); } else { p.x += vx * go; p.z += vz * go; go = 0; } }
      } else if (!path.length) speed = 0;
      const walking = path.length > 0, P = POSES[pose], on = !walking && s.walk.v < 0.35; if (on) since ||= now; const age = on ? (now - since) / 1000 : 0;
      if (on && P.then && age > P.secs) { set(P.then); return 2; }
      const across = vx * Math.cos(yaw) + vz * Math.sin(yaw), depth = -vx * Math.sin(yaw) + vz * Math.cos(yaw);      // to the right, and towards the camera
      s.ride.t = riding && walking ? 1 : 0; s.brolly.t = carry ? 1 : 0; if (walking && Math.abs(across) > 0.3) way = Math.sign(across);
      s.walk.t = walking && up ? clamp(speed / 0.3) : 0; if (walking && up) { s.side.t = Math.abs(across) < 0.3 ? 0 : Math.sign(across) * clamp(Math.abs(across) * 1.3); s.back.t = depth < -0.8 ? 1 : 0; } else if (on) { s.side.t = 0; s.back.t = P.back ? 1 : 0; } else if (walking) s.back.t = 0;
      let l = on ? P.l : REST.l, r = on ? P.r : REST.r, tilt = 0, look = on ? P.look || 0 : s.side.t, quick = false;
      s.hip.t = on && P.hip || STAND; s.down.t = on ? P.down || 0 : 0; s.prop.t = on && (P.prop || P.hold) && (calm || age > 0.12) ? 1 : 0;
      if (on && !calm) {
        if (pose === 'wave') { r = [r[0] + Math.sin(t * 6.5) * 15, r[1] + Math.abs(Math.sin(t * 6.5)) * 4]; tilt = 0.05; quick = true; }
        if (P.sip) { const q = age % 7.5, k = soft((q - 2.6) / 0.8) * (1 - soft((q - 4.6) / 0.9)); r = [mix(r[0], 9, k), mix(r[1], -146, k)]; tilt = -0.07 * k; quick = q > 2.5 && q < 5.8; }
        if (pose === 'type') { l = [l[0], l[1] + Math.sin(t * 15) * 3 * (Math.sin(t * 1.9) > -0.5)]; r = [r[0] + Math.sin(t * 0.8) * 5, r[1] + Math.sin(t * 18 + 1) * 3 * (Math.sin(t * 1.4 + 1) > -0.5)]; }
        if (pose === 'pad') { l = [l[0], l[1] + Math.sin(t * 9) * 1.6]; r = [r[0], r[1] + Math.sin(t * 11) * 1.6]; tilt = Math.sin(t * 0.7) * 0.03; }
        if (pose === 'left' || pose === 'right') { const n = Math.sin(t * 2.2) * 4; if (pose === 'left') l = [l[0], l[1] + n]; else r = [r[0], r[1] + n]; look *= Math.sin(t * 0.8) > 0.55 ? 0.1 : 1; }
        if (pose === 'phone') r = [r[0], r[1] + Math.sin(t * 1.3) * 2];
        if (P.free) look += gaze * 0.8;
        if (P.hold && tune) {      // the hand strikes the string that is heard, and the other is at its fret
          const at = tune.ctx.currentTime - tune.start; while (tune.i < tune.hits.length && tune.hits[tune.i][0] <= at) { pluck = pluck > 0 ? -1 : 1; const f = tune.hits[tune.i][2]; if (f > 0) fret = Math.abs(f - fret) > 1.5 ? clamp(f, 1, 13) : fret; tune.i++; } l = spot(pluck * 6, 10); quick = true;
        }
      }
      if (on && P.hold) { if (!tune) l = spot(0, 10); r = spot(8, atFret(fret)); }
      if (riding && walking) { l = [way * 60, -50]; r = [way * 70, -50]; }
      if (carry) { if (pose === 'wave' && on) l = [-r[0], r[1]]; else if (pose === 'fold' && on) l = REST.l; r = HOLD; }
      s.lx.t = l[0]; s.ly.t = l[1]; s.rx.t = r[0]; s.ry.t = r[1]; s.tilt.t = tilt; s.look.t = clamp(look, -1, 1); for (const n of ['lx', 'ly', 'rx', 'ry']) s[n].w = tune ? 26 : pose === 'wave' || pose === 'type' ? 14 : 8;
      const jump = calm || fresh; fresh = false; let moves = false; for (const n in s) if (s[n].step(dt, jump) && n !== 'look') moves = true;
      paint(t); return walking || quick || moves && pose !== 'type' && pose !== 'pad' && pose !== 'left' && pose !== 'right' && pose !== 'phone' || moves && age < 1.5 ? 2 : calm ? 0 : 1;
    },
    destroy() { gone = true; map.dispose(); }
  };
}
const strideOf = (v) => 26 + 20 * clamp(v / 0.7, 0, 2), stepOf = (v) => 2 * strideOf(v) / 0.6 * UNIT;      // metres in one full cycle of both legs, so that the feet do not slide
