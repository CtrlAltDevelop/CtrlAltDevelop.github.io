/* The owner in the 3D room. It is the very drawing of the flat room (things.js): each pose is painted once
   and shown on a sheet that always faces the camera. The poses are measured from the hips, as in scene.js. */
import * as THREE from './vendor/three.module.min.js';
import { me, guitar, FLOOR } from './things.js?v=20261226u';

const UNIT = 0.0031, BOX = { x: -190, y: 235, w: 380, h: 490 };      // metres per drawing unit, and the part of the drawing that is painted
const STAND = 500, SIT = 568, SOFA = 608, DOWN = [[-60, 18], [60, 18]], STEPS = 8;
const POSES = {
  wave: { l: [-56, -2], r: [96, -186], look: 0.15, moves: [[0, 0], [13, 0], [0, 0], [-13, 0]], times: 9, then: 'fold' },
  fold: { l: [36, -66], r: [-36, -74], look: 0.15 },
  left: { l: [-118, -150], r: DOWN[1], look: -0.7 },
  right: { l: DOWN[0], r: [118, -150], look: 0.7 },
  mug: { l: [-56, 10], r: [26, -92], prop: ['mug', 'r'], look: -0.5 },
  phone: { l: [-58, 14], r: [30, -72], prop: ['phone', 'r'], look: 0.45, down: 3 },
  book: { l: [-38, -66], r: [38, -66], prop: ['book', 'm'], down: 7 },
  hold: { l: [-34, -20], r: [66, -72], hold: true, look: 0.25, down: 3 },
  sofa: { hip: SOFA, l: [-13, -30], r: [13, -34], look: -0.2 },
  pad: { hip: SOFA, l: [-18, -48], r: [22, -48], prop: ['pad', 'm'], down: 4 },
  type: { hip: SIT, back: true, l: [-64, -72], r: [64, -72], moves: [[0, 0], [3, 3], [-2, -1], [1, 2]] }
};

export function createMe({ calm, fav, small, wake }) {
  const css = getComputedStyle(document.documentElement), colour = (s) => s.replace(/var\((--s-[\w-]+)\)/g, (_, n) => css.getPropertyValue(n).trim());
  const root = new THREE.Group(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(BOX.w * UNIT, BOX.h * UNIT).translate(0, (FLOOR - BOX.y - BOX.h / 2) * UNIT, 0), new THREE.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, visible: false }));
  sheet.raycast = () => {}; sheet.renderOrder = 2; root.add(sheet);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.4, 0.1).translate(0, 0.7, 0), new THREE.MeshBasicMaterial({ visible: false })); body.userData.tag = { spot: 'about' }; root.add(body);      // what a press hits

  /* ---------- painting one pose ---------- */
  function limb(p, sx, sy, hx, hy, a, bend) {
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1; const max = 2 * a - 0.5; if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const t = Math.atan2(dy, dx) + bend * Math.acos(Math.min(1, d / (2 * a)));
    p.setAttribute('d', `M${sx} ${sy}L${sx + Math.cos(t) * a} ${sy + Math.sin(t) * a}L${sx + dx} ${sy + dy}`); return [sx + dx, sy + dy];
  }
  function draw(pose, step, move, item) {
    const g = POSES[pose] || POSES.fold, walk = pose === 'walk', a = step / STEPS * Math.PI * 2, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), $ = (id) => svg.querySelector('#' + id);
    svg.innerHTML = me; $('me-shade').remove();
    const put = (n, x, y, r = 0) => n.setAttribute('transform', `translate(${x} ${y}) rotate(${r})`), hip = walk ? STAND - Math.abs(Math.cos(a)) * 5 : g.hip || STAND, look = walk ? 1 : g.look || 0;
    svg.querySelectorAll(g.back ? '.on-front' : '.on-back').forEach((n) => n.remove()); if (g.back) $('me-body').before($('me-arms'));
    put($('me-body'), 0, hip); put($('me-head'), 0, -185 + (walk ? 0 : g.down || 0), walk ? 3 : 0); if (!g.back) put($('me-face'), look * 4, 0);
    for (const [s, k] of [['l', -1], ['r', 1]]) {
      const leg = $('leg-' + s), shoe = $('shoe-' + s);
      if (hip === SIT) { leg.remove(); shoe.remove(); } else if (hip === SOFA) { leg.setAttribute('d', `M${k * 24} ${hip}L${k * 33} ${hip + 20}L${k * 35} ${FLOOR - 16}`); put(shoe, k * 35, FLOOR); }
      else { const b = a + (k > 0 ? Math.PI : 0), x = walk ? k * 10 + Math.sin(b) * 36 : k * 26, y = FLOOR - 6 - (walk ? Math.max(0, Math.cos(b)) * 16 : 0); limb(leg, k * 25, hip + 8, x, y - 8, 104, walk ? -1 : -k * 0.2); put(shoe, x + (walk ? 5 : 0), y + 6); }
    }
    let l = walk ? DOWN[0] : g.l, r = walk ? DOWN[1] : g.r, shift = (g.moves || [[0, 0]])[move];
    l = [l[0] + (walk ? -Math.sin(a) * 24 : 0), hip + l[1] + (pose === 'type' ? shift[0] : 0)]; r = [r[0] + (walk ? Math.sin(a) * 24 : pose === 'wave' ? shift[0] : 0), hip + r[1] + shift[1]];
    const arm = (s, sx, h, out) => {      // an arm reaching towards the viewer looks shorter, and a raised one hangs from the hand
      const sy = hip - 114, d = Math.hypot(h[0] - sx, h[1] - sy), a = Math.min(78, d * 0.58 + 14), up = Math.max(-1, Math.min(1, (h[1] - sy + 14) / 22)), end = limb($('arm-' + s), sx, sy, h[0], h[1], a, out * (up < 0 ? -1 : 1) * Math.abs(up)), line = $('arm-' + s).getAttribute('d'), shine = $('shine-' + s);
      $('edge-' + s).setAttribute('d', line); shine.setAttribute('d', line); shine.setAttribute('stroke-dasharray', `${a * 0.3} ${a * 0.55}`); shine.setAttribute('stroke-dashoffset', -a * 0.3); put($('hand-' + s), ...end); return end;
    };
    l = arm('l', -46, l, 1); r = arm('r', 46, r, -1);
    for (const n of [...$('me-prop').children]) { if (!g.prop || n.dataset.prop !== g.prop[0]) n.remove(); else { const q = g.prop[1], at = q === 'l' ? l : q === 'r' ? r : [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]; put(n, ...at); } }
    const held = g.hold && fav.guitars.find((x) => x.id === item); if (held) { $('me-hold').innerHTML = guitar(held); put($('me-hold'), -30, hip - 22, 62); }
    const k = small ? 1.1 : 1.6; svg.setAttribute('viewBox', `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`); svg.setAttribute('width', BOX.w * k); svg.setAttribute('height', BOX.h * k); svg.setAttribute('font-family', 'monospace');
    return colour(new XMLSerializer().serializeToString(svg));
  }
  const made = new Map(); let want = '', gone = false;
  function texture(pose, step = 0, move = 0, item = '') {
    const id = [pose, step, move, item].join(); if (made.has(id)) return id;
    const it = { map: null }; made.set(id, it);
    const img = new Image(); img.onload = () => {
      if (gone) return; const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; it.map = t; if (want === id) { show(id); wake(); }
    };
    img.src = 'data:image/svg+xml,' + encodeURIComponent(draw(pose, step, move, item)); return id;
  }
  function show(id) {      // until a pose is painted, the last one stays
    want = id; const { map } = made.get(id); if (!map || sheet.material.map === map) return;
    if (!sheet.material.map) sheet.material.needsUpdate = true; sheet.material.map = map; sheet.material.visible = true;
  }

  /* ---------- walking and moving ---------- */
  let path = [], pose = 'fold', item = '', since = 0, walked = 0, timer = 0, leave = null;
  for (let i = 0; i < STEPS; i++) texture('walk', i);
  return {
    root, seated: () => !path.length && pose === 'type', holds: () => (path.length ? null : POSES[pose].prop ? POSES[pose].prop[0] : pose === 'hold' ? item : null),
    state: () => ({ x: root.position.x, z: root.position.z, leave }),
    go(to, what, jump) {
      const { x, z } = root.position, [tx, tz] = to.at, far = Math.hypot(tx - x, tz - z) > 0.02; pose = what && to.pose === 'hold' && !fav.guitars.some((g) => g.id === what) ? 'left' : to.pose; item = pose === 'hold' ? what : ''; since = 0;
      path = far ? [leave, to.via, to.at].filter(Boolean) : []; if (leave && to.via && leave.join() === to.via.join()) path = far ? [to.at] : [];
      leave = to.via || null; if (jump || calm) { path = []; root.position.set(tx, 0, tz); if (calm && POSES[pose].then) pose = POSES[pose].then; }
      (POSES[pose].moves || [0]).forEach((_, i) => texture(pose, 0, i, item)); if (POSES[pose].then) texture(POSES[pose].then);
    },
    /* one step in time; true while he walks */
    tick(now, dt, yaw) {
      root.rotation.y = -yaw; clearTimeout(timer);
      if (path.length) {
        const p = root.position; let left = 0, a = [p.x, p.z]; for (const q of path) { left += Math.hypot(q[0] - a[0], q[1] - a[1]); a = q; }
        let go = Math.min(3.2, Math.max(0.6, left * 4)) * dt; walked += go; const side = (path[0][0] - p.x) * Math.cos(yaw) + (path[0][1] - p.z) * Math.sin(yaw);
        while (go > 0 && path.length) { const dx = path[0][0] - p.x, dz = path[0][1] - p.z, d = Math.hypot(dx, dz); if (d <= go) { p.x = path[0][0]; p.z = path[0][1]; go -= d; path.shift(); } else { p.x += dx / d * go; p.z += dz / d * go; go = 0; } }
        if (Math.abs(side) > 0.02) sheet.scale.x = Math.sign(side);
        show(texture('walk', Math.floor(walked / 0.11) % STEPS)); since = 0; return true;
      }
      sheet.scale.x = 1; since ||= now; const g = POSES[pose], n = g.moves && !calm ? Math.floor((now - since) / 170) : 0;
      if (g.then && n > g.times) { pose = g.then; since = now; show(texture(pose)); return false; }
      show(texture(pose, 0, g.moves ? n % g.moves.length : 0, item)); if (g.moves && !calm && !document.hidden) timer = setTimeout(wake, 170); return false;      // waving and typing need six pictures a second, not sixty
    },
    at(x, z, l) { root.position.set(x, 0, z); leave = l; },
    destroy() { gone = true; clearTimeout(timer); for (const { map } of made.values()) if (map) map.dispose(); }
  };
}
