/* Building blocks for world.js: springs, rounded boxes, keycaps and canvas labels.
   Everything is generated here, so there are no model files to download. */
import * as THREE from 'three';

export const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

/* Critically damped spring, stepped exactly, so it is stable at any frame rate and can be
   re-aimed mid-flight without a jump. */
export class Spring {
  constructor(v = 0, w = 9) { this.v = this.t = v; this.d = 0; this.w = w; }
  snap(v = this.t) { this.v = this.t = v; this.d = 0; }
  step(dt) {
    const x = this.v - this.t;
    if (Math.abs(x) < 1e-4 && Math.abs(this.d) < 1e-3) { this.v = this.t; this.d = 0; return false; }
    const e = Math.exp(-this.w * dt), k = (this.d + this.w * x) * dt;
    this.d = (this.d - this.w * k) * e;
    this.v = this.t + (x + k) * e;
    return true;
  }
}

/* A named bundle of springs. */
export class Pose {
  constructor(init, w) { this.k = Object.keys(init); for (const k of this.k) this[k] = new Spring(init[k], w); }
  to(o) { for (const k in o) this[k].t = o[k]; }
  speed(w) { for (const k of this.k) this[k].w = w; }
  snap() { for (const k of this.k) this[k].snap(); }
  step(dt) { let on = false; for (const k of this.k) if (this[k].step(dt)) on = true; return on; }
}

/* Box whose vertices are packed into the rounded edges, so few segments still look smooth. */
export function roundedBox(w, h, d, r, bevel = 4, mid = 1) {
  const n = bevel * 2 + mid, g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
  const p = g.attributes.position, nm = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], c = [0, 0, 0], v = [0, 0, 0];
  const place = (u, H) => {
    const i = Math.round((u + 1) / 2 * n), in_ = H - r;
    if (i <= bevel) return -in_ - r * Math.tan((1 - i / bevel) * Math.PI / 4);
    if (i >= n - bevel) return in_ + r * Math.tan((1 - (n - i) / bevel) * Math.PI / 4);
    return -in_ + 2 * in_ * (i - bevel) / mid;
  };
  for (let i = 0; i < p.count; i++) {
    v[0] = place(p.getX(i), half[0]); v[1] = place(p.getY(i), half[1]); v[2] = place(p.getZ(i), half[2]);
    let len = 0;
    for (let a = 0; a < 3; a++) {
      const lim = half[a] - r;
      c[a] = Math.max(-lim, Math.min(lim, v[a])); v[a] -= c[a]; len += v[a] * v[a];
    }
    len = Math.sqrt(len) || 1;
    p.setXYZ(i, c[0] + v[0] / len * r, c[1] + v[1] / len * r, c[2] + v[2] / len * r);
    nm.setXYZ(i, v[0] / len, v[1] / len, v[2] / len);
  }
  return g;
}

/* ---------- keycaps ---------- */
const INSET = 0.13, DISH = 0.045;
const capCache = new Map();

function dish(x, w) { const u = x / (w / 2 - INSET); return -DISH * Math.max(0, 1 - u * u); }

export function keycapGeometry(w, d, h) {
  const id = `${w.toFixed(2)}|${d.toFixed(2)}|${h}`;
  if (capCache.has(id)) return capCache.get(id);
  const g = roundedBox(w, h, d, 0.085, 4, 8), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5;                                   // 0 at the skirt, 1 on top
    const x = p.getX(i) * (1 - 2 * INSET / w * t), z = p.getZ(i) * (1 - 2 * INSET / d * t);
    const top = Math.max(0, n.getY(i));
    p.setXYZ(i, x, p.getY(i) + h / 2 + (t > 0.5 ? dish(x, w) * top : 0), z);
    const side = Math.hypot(n.getX(i), n.getZ(i)), hw = w / 2 - INSET;
    let nx = n.getX(i), ny = n.getY(i) + side * INSET / h, nz = n.getZ(i);
    if (ny > 0) nx -= 2 * DISH * x / (hw * hw) * top;
    const l = Math.hypot(nx, ny, nz) || 1;
    n.setXYZ(i, nx / l, ny / l, nz / l);
  }
  // legend: a sheet that follows the dish, a hair above it
  const lw = w - 2 * INSET - 0.12, ld = d - 2 * INSET - 0.12;
  const s = new THREE.PlaneGeometry(lw, ld, 12, 1).rotateX(-Math.PI / 2), q = s.attributes.position;
  for (let i = 0; i < q.count; i++) q.setY(i, h + dish(q.getX(i), w) + 0.006);
  const out = { cap: g, legend: s, lw, ld };
  capCache.set(id, out);
  return out;
}

/* ---------- canvas textures ---------- */
export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.redraw = (fn) => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); fn(x, w, h); t.needsUpdate = true; };
  t.redraw(draw);
  return t;
}

export function fitFont(x, text, max, size, weight = 700) {
  do { x.font = `${weight} ${size}px ${MONO}`; size -= 2; } while (size > 12 && x.measureText(text).width > max);
}

export function legendTexture(lw, ld, main, sub, ink, size = 0.34) {
  const k = 200, W = Math.round(lw * k), H = Math.round(ld * k);
  return canvasTexture(W, H, (x) => {
    x.fillStyle = ink; x.textBaseline = 'alphabetic';
    fitFont(x, main, W * 0.94, Math.round(size * k));
    x.fillText(main, W * 0.03, H * 0.1 + size * k * 0.8);
    if (sub) {
      fitFont(x, sub, W * 0.94, Math.round(size * k * 0.46), 500);
      x.fillText(sub, W * 0.03, H * 0.94);
    }
  });
}

export function makeKey(mats, { w = 1, d = 1, h = 0.62, label, sub, tone = 'light', size }) {
  const g = keycapGeometry(w, d, h), key = new THREE.Group();
  const cap = new THREE.Mesh(g.cap, mats[tone]);
  cap.castShadow = cap.receiveShadow = true;
  key.add(cap);
  if (label) {
    const legend = new THREE.Mesh(g.legend, new THREE.MeshBasicMaterial({
      map: legendTexture(g.lw, g.ld, label, sub, tone === 'mod' ? '#EAF0E8' : '#0E2D2F', size), transparent: true, depthWrite: false
    }));
    key.add(legend);
  }
  key.userData.cap = cap;
  key.userData.y = new Spring(0, 26);
  return key;
}
