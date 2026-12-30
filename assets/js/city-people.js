/* The other visitors on the street. Each is a figure cut out of paper in one colour, with a white edge, so that nobody takes them for the
   owner. A figure is painted once for every colour and thing they carry; after that only its place changes. They stand behind the owner. */
import * as THREE from './vendor/three.module.min.js';
import { t, rtl, paintFont } from './i18n.js?v=1';

export const MOST = 24, SAY_MS = 4000;
const TINTS = ['coral', 'cyan', 'yellow', 'violet', 'lav', 'peach', 'cactus'], TAKES = ['umbrella', 'flowers', 'icecream', 'flask'];
const NAME = 24, WORDS = 90, ROWS = 4, LINES = 3;
const OVER = 1.78;                                         // where the first row of tags hangs: over the umbrellas
const EASE = 5, STILL = 0.03;                              // how quickly he follows what the server says (part of the way in a second), and what counts as standing
const SHEET = { w: 1.5, h: 2.1, ground: 0.06 }, TAG = { w: 360, h: 26, font: 13 }, BUBBLE = { w: 250, line: 18, pad: 9, font: 14, tail: 8 };      // metres; the others are in pixels of the screen, whatever the distance
const SHARP = 2;                                           // pixels of a painted tag for one on the screen

const hash = (s) => { let h = 0; for (const ch of s) h = Math.imul(h, 31) + ch.codePointAt(0) | 0; return Math.abs(h); };
const text = (v, most) => [...String(v ?? '').replace(/\s+/g, ' ').trim()].slice(0, most).join('');
/* words into lines that fit; measure(string) is its width. A word that is too long is cut, and so is what does not fit into the last line */
export function wrap(words, wide, measure, most = LINES) {
  const lines = []; let line = '';
  const cut = (s) => { let a = s; while (a && measure(a + '…') > wide) a = [...a].slice(0, -1).join(''); return a + '…'; };
  for (const word of words.split(' ')) { const next = line ? line + ' ' + word : word; if (measure(next) <= wide) { line = next; continue; } if (line) lines.push(line); line = measure(word) <= wide ? word : cut(word); if (lines.length === most) { lines[most - 1] = cut(lines[most - 1] + ' ' + line); return lines; } }
  if (line) lines.push(line); if (lines.length > most) { lines.length = most; lines[most - 1] = cut(lines[most - 1]); } return lines;
}
/* gives every tag a row in which it lies on no other one; people is sorted by x, ends is scratch room. -1: there is no room */
export function rowsOf(people, n, unit, ends) {
  ends.fill(-1e9); for (let i = 0; i < n; i++) { const p = people[i], half = p.wide * unit / 2; p.row = -1; for (let r = 0; r < ends.length; r++) if (ends[r] < p.x - half) { p.row = r; ends[r] = p.x + half + 4 * unit; break; } }
}
/* one entry of the list as it may be drawn, or null. It comes from the network */
export function clean(q) {
  if (!q || typeof q !== 'object' || q.id == null || !Number.isFinite(q.x)) return null; const id = String(q.id).slice(0, 64);
  return { id, x: Math.min(1, Math.max(0, q.x)), riding: !!q.riding, tint: TINTS.includes(q.tint) ? q.tint : TINTS[(Number.isInteger(q.tint) ? Math.abs(q.tint) : hash(id)) % TINTS.length], take: TAKES.includes(q.take) ? q.take : '', name: text(q.name, NAME) || t('Visitor'), say: text(q.say, WORDS) };
}

export function createPeople({ root, end, light, small, calm, wake }) {
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim();
  const group = new THREE.Group(), labels = new THREE.Group(); root.add(group, labels); group.name = 'people';
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), sheet = (from) => { const g = new THREE.PlaneGeometry(SHEET.w, SHEET.h).translate(0, SHEET.h / 2 - SHEET.ground, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) / 2); return g; };
  const onFoot = sheet(0), onWheels = sheet(0.5), looks = new Map(), all = new Map(), order = [], ends = new Float32Array(ROWS); let unit = 0.01, sorted = 0, timers = [];
  const texture = (canvas) => { const m = new THREE.CanvasTexture(canvas); m.colorSpace = THREE.SRGBColorSpace; m.generateMipmaps = false; m.minFilter = THREE.LinearFilter; return m; };

  /* ---------- a figure: on foot on the left half of the sheet, on the scooter on the right ---------- */
  function look(tint, take) {
    const key = tint + take; if (looks.has(key)) return looks.get(key); const px = small ? 110 : 180, n = document.createElement('canvas'), g = n.getContext('2d'); n.width = SHEET.w * 2 * px; n.height = SHEET.h * px;
    const body = c(tint), dark = c('page-ink'), white = '#FFFFFF', shade = '#' + new THREE.Color(body).lerp(new THREE.Color(dark), 0.3).getHexString(), face = '#' + new THREE.Color(body).lerp(new THREE.Color(white), 0.5).getHexString();
    const cut = (path, color) => { g.fillStyle = color; g.fill(path); }, line = (color, width, ...p) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
    const shape = (f) => { const p = new Path2D(); f(p); return p; }, circle = (x, y, r) => shape((p) => p.arc(x, y, r, 0, 7));
    const things = {      // in the hand at 0, 0; y goes up
      umbrella(edge) { const roof = shape((p) => { p.arc(-0.12, 0.62, 0.42, 0, Math.PI); p.closePath(); }); line(edge || white, edge ? 0.09 : 0.03, [0, -0.05], [-0.1, 0.62]); if (edge) { g.strokeStyle = edge; g.lineWidth = 0.08; g.stroke(roof); } else { cut(roof, body); cut(shape((p) => { p.moveTo(-0.26, 0.62); p.quadraticCurveTo(-0.24, 0.96, -0.12, 1.04); p.quadraticCurveTo(0, 0.96, 0.02, 0.62); p.closePath(); }), face); } },
      flowers(edge) { for (const [x, y, n2] of [[-0.09, 0.26, 'coral'], [0.09, 0.25, 'yellow'], [0, 0.35, 'pale']]) { line(edge || c('cactus'), edge ? 0.1 : 0.025, [0, -0.04], [x, y]); cut(circle(x, y, edge ? 0.12 : 0.075), edge || c(n2)); if (!edge) cut(circle(x, y, 0.028), c('honey')); } },
      icecream(edge) { const cone = shape((p) => { p.moveTo(-0.08, 0.1); p.lineTo(0.08, 0.1); p.lineTo(0, -0.12); p.closePath(); }); if (edge) { g.strokeStyle = edge; g.lineWidth = 0.08; g.stroke(cone); cut(circle(0, 0.17, 0.14), edge); } else { cut(cone, c('honey')); cut(circle(0, 0.17, 0.1), c('peach')); } },
      flask(edge) { const r = edge ? 0.04 : 0, p = shape((q) => q.roundRect(-0.065 - r, -0.12 - r, 0.13 + r * 2, 0.3 + r * 2, 0.03)); cut(p, edge || c('coral')); if (!edge) { g.fillStyle = c('pale'); g.fillRect(-0.065, 0.1, 0.13, 0.04); } }
    };
    for (const wheels of [0, 1]) {
      g.setTransform(px, 0, 0, -px, (wheels + 0.5) * SHEET.w * px, (SHEET.h - SHEET.ground) * px); g.lineCap = g.lineJoin = 'round'; const up = wheels ? 0.13 : 0;
      const coat = shape((p) => { p.moveTo(-0.24, up + 0.2); p.quadraticCurveTo(-0.24, up + 0.98, -0.02, up + 1.04); p.quadraticCurveTo(0.22, up + 0.98, 0.24, up + 0.2); p.quadraticCurveTo(0, up + 0.12, -0.24, up + 0.2); p.closePath(); }), head = circle(0.02, up + 1.17, 0.18);
      const feet = [[-0.1, up + 0.05], [0.1, up + 0.05]], scooter = (color, w) => { line(color, w, [-0.42, 0.1], [0.4, 0.1], [0.32, 0.92]); line(color, w, [0.22, 0.93], [0.4, 0.91]); }, hand = wheels ? [0.3, up + 0.72] : [0.25, up + 0.6];
      const held = (edge) => { if (!take || !things[take]) return; g.save(); g.translate(take === 'umbrella' ? 0.2 : hand[0] + 0.02, hand[1] + 0.04); things[take](edge); g.restore(); };
      /* the white edge of the paper first, then the colours on it */
      held(white); if (wheels) { scooter(white, 0.13); for (const x of [-0.42, 0.42]) cut(circle(x, 0.075, 0.115), white); }
      g.strokeStyle = white; g.lineWidth = 0.08; g.stroke(coat); g.stroke(head); for (const [x, y] of feet) line(white, 0.17, [x, y + 0.14], [x, y], [x + 0.06, y]);
      if (wheels) { scooter(shade, 0.055); for (const x of [-0.42, 0.42]) cut(circle(x, 0.075, 0.075), dark); }
      for (const [x, y] of feet) line(dark, 0.09, [x, y + 0.14], [x, y], [x + 0.06, y]); if (take === 'umbrella') held(''); cut(coat, body); cut(head, face); for (const x of [0.05, 0.14]) cut(circle(x, up + 1.19, 0.022), dark); if (take !== 'umbrella') held(''); line(shade, 0.07, [0.02, up + 0.78], hand);
    }
    const m = new THREE.MeshBasicMaterial({ map: texture(n), transparent: true, depthWrite: false }); looks.set(key, m); return m;
  }

  /* ---------- words: a tag with the name, and a bubble ---------- */
  const FONT = (size, bold) => `${bold ? 700 : 600} ${size}px ${paintFont('Inter, system-ui, sans-serif')}`;
  function board(w, h) { const canvas = document.createElement('canvas'); canvas.width = w * SHARP; canvas.height = h * SHARP; const m = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: texture(canvas), transparent: true, depthWrite: false, depthTest: false, fog: false })); m.visible = false; labels.add(m); return { m, canvas, w, h }; }
  function draw(b, f) { const g = b.canvas.getContext('2d'); g.setTransform(SHARP, 0, 0, SHARP, 0, 0); g.clearRect(0, 0, b.w, b.h); g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; f(g); b.m.material.map.needsUpdate = true; }
  function named(p) { draw(p.tag, (g) => { g.font = FONT(TAG.font, true); const w = Math.min(TAG.w, g.measureText(p.name).width + 18); p.wide = w; g.fillStyle = light ? '#F3F1FA' : '#1C1A34'; g.beginPath(); g.roundRect((TAG.w - w) / 2, 1, w, TAG.h - 2, 8); g.fill(); g.strokeStyle = c(p.tint); g.lineWidth = 2; g.stroke(); g.fillStyle = light ? '#1C1A34' : '#ECEAF7'; g.fillText(p.name, TAG.w / 2, TAG.h / 2 + 1, TAG.w - 14); }); }
  function says(p) {
    const { w, line, pad, font, tail } = BUBBLE; p.bubble ||= board(w, line * LINES + pad * 2 + tail + 2); p.bubble.m.renderOrder = 1.8; p.bubble.m.userData.peer = p.id;
    draw(p.bubble, (g) => { g.font = FONT(font); const lines = wrap(p.say, w - pad * 2 - 6, (s) => g.measureText(s).width), wide = Math.max(34, ...lines.map((s) => g.measureText(s).width)) + pad * 2 + 4, tall = lines.length * line + pad * 2, x = (w - wide) / 2, y = p.bubble.h - tail - tall; g.fillStyle = '#FFFFFF'; g.strokeStyle = '#1C1A34'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, wide, tall, 10); g.fill(); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 7, y + tall - 1); g.lineTo(w / 2, y + tall + tail - 1); g.lineTo(w / 2 + 7, y + tall - 1); g.fill(); g.stroke(); g.fillRect(w / 2 - 6, y + tall - 3, 12, 3); g.fillStyle = '#1C1A34'; lines.forEach((s, i) => g.fillText(s, w / 2, y + pad + line * (i + 0.5) + 1)); });
    p.until = performance.now() + SAY_MS; timers = timers.filter((q) => q.at > performance.now()); timers.push({ at: p.until, id: setTimeout(wake, SAY_MS + 60) });
  }
  const drop = (b) => { if (!b) return; labels.remove(b.m); b.m.material.map.dispose(); b.m.material.dispose(); };

  return {
    group, labels,
    /* the list as it came last. fresh: they do not say again what they said before the theme changed */
    set(list, fresh) {
      const here = new Set(); for (const raw of Array.isArray(list) ? list : []) {
        if (here.size >= MOST) break; const q = clean(raw); if (!q || here.has(q.id)) continue; here.add(q.id); let p = all.get(q.id); const isNew = !p;
        if (!p) { p = { id: q.id, x: q.x * end, to: 0, way: 1, row: 0, lift: 0, wide: 0, until: 0, lane: hash(q.id) % 5, beat: hash(q.id) % 63 / 10, mesh: new THREE.Mesh(onFoot), tag: board(TAG.w, TAG.h), bubble: null, name: '', tint: '', take: '', say: '' }; p.mesh.renderOrder = 1; p.mesh.position.z = -0.16 - p.lane * 0.1; p.mesh.userData.peer = p.tag.m.userData.peer = p.id; p.tag.m.renderOrder = 1.6; group.add(p.mesh); all.set(q.id, p); order.push(p); }
        p.to = q.x * end; if (calm || isNew) p.x = p.to; if (p.tint !== q.tint || p.take !== q.take) { p.mesh.material = look(q.tint, q.take); p.take = q.take; }
        if (p.name !== q.name || p.tint !== q.tint) { p.name = q.name; p.tint = q.tint; named(p); } p.mesh.geometry = q.riding ? onWheels : onFoot; p.riding = q.riding; if (p.say !== q.say) { p.say = q.say; if (q.say && !fresh) says(p); else p.until = 0; }
      }
      for (const p of all.values()) if (!here.has(p.id)) { group.remove(p.mesh); drop(p.tag); drop(p.bubble); all.delete(p.id); order.splice(order.indexOf(p), 1); }
      for (const [key, m] of looks) { let used = false; for (const p of all.values()) if (p.mesh.material === m) used = true; if (!used) { m.map.dispose(); m.dispose(); looks.delete(key); } }
      sorted = 0; wake();
    },
    /* now in ms, the seconds since the last picture, where the camera is, and how many metres one pixel of the screen is */
    step(now, dt, eye, scale, seen) {
      const n = order.length; if (!n) return false; unit = scale; const k = calm ? 1 : 1 - Math.exp(-EASE * dt), beat = calm ? 0 : now / 1000; let busy = false;
      if (now - sorted > 200) {      // the tags find a free row a few times in a second
        sorted = now; for (let i = 1; i < n; i++) { const p = order[i]; let j = i - 1; while (j >= 0 && order[j].x > p.x) { order[j + 1] = order[j]; j--; } order[j + 1] = p; } rowsOf(order, n, unit, ends);
      }
      for (let i = 0; i < n; i++) {
        const p = order[i], d = p.to - p.x, moves = Math.abs(d) > STILL, near = Math.abs(p.x - eye) < seen, mesh = p.mesh, talks = p.until > now; if (moves) { p.x += d * k; p.way = d > 0 ? 1 : -1; busy = true; } else p.x = p.to;
        mesh.visible = near; p.tag.m.visible = near && (p.row >= 0 || talks); if (p.bubble) p.bubble.m.visible = near && talks; if (!near) continue; const s = beat * (moves && !p.riding ? 11 : 1.8) + p.beat;
        mesh.position.x = p.x; mesh.scale.x = p.way; mesh.position.y = p.riding ? 0 : Math.abs(Math.sin(s)) * (moves ? 0.05 : 0.012); mesh.rotation.z = moves && !p.riding ? Math.sin(s) * 0.07 : 0;
        p.lift += (Math.max(0, p.row) - p.lift) * k; const top = OVER + p.lift * TAG.h * 1.08 * unit; p.tag.m.position.set(p.x, top, mesh.position.z); p.tag.m.scale.set(TAG.w * unit, TAG.h * unit, 1);
        if (talks) { const b = p.bubble; b.m.position.set(p.x, top + (TAG.h + 2) * unit, mesh.position.z); b.m.scale.set(b.w * unit, b.h * unit, 1); }
      }
      return busy;
    },
    destroy() { timers.forEach((q) => clearTimeout(q.id)); for (const p of all.values()) { drop(p.tag); drop(p.bubble); } for (const m of looks.values()) { m.map.dispose(); m.dispose(); } quad.dispose(); onFoot.dispose(); onWheels.dispose(); root.remove(group, labels); all.clear(); order.length = 0; }
  };
}
