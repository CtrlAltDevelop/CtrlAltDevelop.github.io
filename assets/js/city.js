/* The city: the camera, the owner on foot or on his scooter, the keys and the drawing. It has two places: the street
   (city-build.js, with the other visitors of city-people.js) and the inside of a building (inside.js). outside.js holds the words around it
   and says which one is open. The street runs from left to right in every language: only the words around it are mirrored on a page that
   is read from right to left, and aim() looks where they really are. */
import * as THREE from './vendor/three.module.min.js';
import { plan, buildCity } from './city-build.js?v=5';
import { buildInside } from './inside.js?v=4';
import { createPeople } from './city-people.js?v=1';
import { createMe } from './me.js?v=13';
import { BOOTH, HALL } from './towers.js?v=3';
import { season } from './season.js?v=1';
import { paintFont } from './i18n.js?v=1';

const PACE = 2.2, WHEELS = 15, RIDE = 2.6, REACH = 4;      // his speed on foot and on the scooter against the room's, from what distance he rides, how far ahead a held key sends him
const HELD_MS = 220;                                       // a key held longer than this is a ride
const QUIET = 40000, SLOW = 60;                            // after this long without input, one picture every SLOW ms
const DOOR = { z: -1, ms: 620 }, FACE = -1.3;
const SEE = { least: 5.6, most: 8.6, ride: 6.6, inside: 2.75 };      // metres of height in the window: beside a low building, a tall one, on the way, inside
const NEAR = 15;                                           // other visitors further away than this are not drawn
const mirrored = () => document.documentElement.dir === 'rtl';
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

export async function createCity(host, hooks, { calm, fav, towers }) {
  const canvas = document.createElement('canvas'); canvas.className = 'city__canvas'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });      // throws when there is no WebGL
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2); gl.setPixelRatio(ratio); gl.toneMapping = THREE.NoToneMapping;
  await document.fonts.load(`700 20px ${paintFont()}`); host.prepend(canvas);

  const { stops, end } = plan(towers), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90), cam = { x: 0, y: 2.15, dist: 8, ox: 0, oy: 0 }, goal = { ...cam };
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), size = new THREE.Vector2();
  let city = null, people = null, crowd = [], inside = null, room = null, me = null, umbrella = false, vw = 1, vh = 1, raf = 0, nap = 0, prev = 0, clock = 0, on = false, touched = 0, cur = -1, said = -1, steer = 0, was = 0, since = 0, entering = 0, slow = 0, outAt = null; const held = new Set();

  const wake = () => { if (on && !raf && !document.hidden) { clearTimeout(nap); raf = requestAnimationFrame(tick); } };
  const alert = () => { touched = performance.now(); wake(); };
  const limit = (x) => Math.min(end, Math.max(0, x)), stand = (i) => limit(stops[i].x), light = () => document.documentElement.dataset.theme === 'light';
  function paint() {
    const at = me ? me.state() : { x: stand(0), z: 0 }; if (people) people.destroy(); if (city) city.destroy(); if (me) me.destroy();
    city = buildCity({ light: light(), stops, end, small: phone, wake }); city.street.uniforms.mirror.value = mirror.texture; people = createPeople({ root: city.root, end, light: light(), small: phone, calm, wake }); people.set(crowd, true);
    me = createMe({ calm, fav, small: phone, wake, pace: PACE, wheels: WHEELS, tall: true, warm: season().id === 'winter', take: season().take }); me.at({ ...at, leave: null, music: false, tune: null }); me.go({ at: [at.x, at.z], pose: 'fold' }, '', true);
    if (inside) { const { tower, floor } = inside; inside = null; within(tower, floor, true); } else { city.root.add(me.root); me.carry(umbrella); } if (size.x) city.street.uniforms.size.value.copy(size); wake();
  }

  /* what the words leave free: they take one side of a wide window (the left one, or the right one on a page read from right to left),
     or the bottom of an upright one; the map takes the bottom. free: from which pixel to which */
  /* an open chat (chat.js) covers a part of it too; on a phone it lies over everything */
  const beside = ([l, r]) => { const c = document.querySelector('.has-chat .chat'), b = c && !phone && c.getBoundingClientRect(); return !b || b.width > (r - l) * 0.7 ? [l, r] : b.left + b.right > vw ? [l, Math.min(r, b.left)] : [Math.max(l, b.right), r]; };
  const free = (r) => (r.left + r.right < vw ? [r.right, vw] : [0, r.left]);
  function aim(jump) {
    const k = Math.tan(camera.fov * Math.PI / 360), top = 64, seen = (s) => { const n = host.querySelector(s), r = n && n.getBoundingClientRect(); return r && r.width ? r : null; };
    if (inside) {
      const box = seen(inside.tower === BOOTH.id ? '.booth .contact' : inside.tower === HALL.id ? '.hall' : inside.floor < 0 ? '.lift' : '.floor'), wide = !box || box.width < vw * 0.86, b = wide ? vh - 8 : Math.max(top + 90, box.top); goal.dist = SEE.inside / (2 * k * (b - top + (wide ? 40 : 0)) / vh); goal.y = 1.2; goal.ox = 0; goal.oy = (vh - b - top) / 2; goal.x = 0;
      const across = 2 * k * goal.dist * camera.aspect, [l, r] = wide && box ? free(box) : [0, vw], part = wide ? 0.5 : mirrored() ? 0.72 : 0.28; inside.x = -across / 2 + across * (l + (r - l) * part) / vw;
    } else {
      const card = seen('.city__card'), map = seen('.map'), wide = !card || card.width < vw * 0.7, [l, r] = wide && card ? beside(free(card)) : [0, vw], b = Math.min(wide || !card ? vh : card.top, map ? map.top + 14 : vh);
      const s = stops[cur], riding = me && me.riding(), see = riding ? SEE.ride : Math.min(SEE.most, Math.max(SEE.least, s ? s.h + (s.kind === 'tower' ? 1.2 : 0) : 0));
      goal.dist = Math.min(18, Math.max(see / (2 * k * Math.max(0.35, (b - top) / vh)), 4.4 / (2 * k * camera.aspect * (r - l) / vw))); goal.y = goal.dist * k * (b - top) / vh - 0.65; goal.ox = (vw - l - r) / 2; goal.oy = (vh - b - top) / 2;
    }
    if (jump || calm) { const { x } = cam; Object.assign(cam, goal); if (!inside && !calm) cam.x = x; } wake();
  }

  function walk(x, pose = 'fold') { clearTimeout(entering); x = limit(x); me.ride(Math.abs(x - me.root.position.x) > RIDE); me.go({ at: [x, 0], pose }); alert(); }
  const visit = (i, pose) => { i = Math.min(stops.length - 1, Math.max(0, i)); if (inside) return; walk(stand(i), pose); };
  function enter() {
    const s = stops[cur]; if (!s || inside || s.kind === 'tower' && !s.floors.length) return; clearTimeout(entering); if (calm) { hooks.enter(s); return; }
    s.open = 0; s.opening = true; me.ride(false); me.go({ at: [s.x, DOOR.z], pose: 'fold' }); entering = setTimeout(() => hooks.enter(s), DOOR.ms); alert();
  }
  function choose() {
    const x = me.root.position.x; let best = 0; stops.forEach((s, i) => { if (Math.abs(s.x - x) - s.w / 2 < Math.abs(stops[best].x - x) - stops[best].w / 2) best = i; });
    if (best !== cur) { cur = best; hooks.near(stops[cur], cur, stops.length); aim(); }      // another text, another size of the card
  }

  /* ---------- the inside: floor -1 is the lift, then the floors from 0 ---------- */
  const pose = () => (inside.tower === BOOTH.id ? 'call' : inside.floor < 0 && inside.tower !== HALL.id ? 'fold' : mirrored() ? 'left' : 'right');      // he points at the words
  function within(tower, floor, instant) {
    const same = inside && inside.tower === tower, first = !inside; clearTimeout(entering); if (first) { const i = stops.findIndex((s) => s.id === tower); outAt = i < 0 ? null : stand(i); cur = i; }
    if (!same) { if (room) room.destroy(); const t = [BOOTH, HALL, ...towers].find((q) => q.id === tower); room = buildInside({ light: light(), look: t.look, tint: t.tint, small: phone }); room.scene.add(me.root); }
    inside = { tower, floor, x: inside ? inside.x : -1.5 }; me.carry(false); me.ride(false); room.show(floor < 0 ? 'lift' : 'floor', String(floor + 1).padStart(2, '0')); aim(true);
    const x = inside.x; me.at({ ...me.state(), x: calm || instant || floor < 0 ? x : x - 0.18, z: calm || instant || floor < 0 ? 0 : -0.45, leave: null }); me.go({ at: [x, 0], pose: pose() }, '', instant); alert();
  }
  function street(x) {
    inside = null; if (room) { room.destroy(); room = null; } city.root.add(me.root); stops.forEach((s) => { s.open = 0; s.opening = false; }); me.carry(umbrella); me.ride(false); me.at({ ...me.state(), x, z: 0, leave: null }); cam.x = x; cur = said = -1;
  }

  function tick(now) {
    raf = 0; if (!on) return; const gap = now - prev, dt = Math.min(0.05, gap / 1000 || 0.016); prev = now; if (!calm) clock += dt;
    let moving; const rode = me.riding();
    if (inside) moving = me.tick(now, dt, 0);
    else {
      const dir = Math.sign((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0) + steer);
      if (dir) { if (dir !== was) since = now; me.ride(now - since > HELD_MS); me.go({ at: [limit(me.root.position.x + dir * REACH), 0], pose: 'fold' }); touched = now; clearTimeout(entering); } else if (was) me.go({ at: [limit(me.root.position.x + was * (rode ? 0.9 : 0.3)), 0], pose: 'fold' });
      was = dir; moving = me.tick(now, dt, 0); choose(); if (me.riding() !== rode) aim(); if (moving !== 2 && said !== cur) { said = cur; hooks.stopped(stops[cur]); } goal.x = me.root.position.x; hooks.moved(goal.x / end, me.riding());
      for (const s of stops) if (s.opening && s.open < 1) s.open = Math.min(1, s.open + dt * 3.4);
    }
    const e = calm ? 1 : 1 - Math.exp(-3.2 * dt), quick = calm ? 1 : 1 - Math.exp(-(me.riding() ? 6 : 3.6) * dt); let busy = false; for (const n in cam) { const d = goal[n] - cam[n]; if (Math.abs(d) > 0.002) { cam[n] += d * (n === 'x' ? quick : e); busy = true; } }
    const wall = inside ? 0 : FACE; camera.position.set(cam.x, cam.y + (inside ? 0.1 : 0.2), wall + cam.dist); camera.lookAt(cam.x, cam.y, wall); camera.setViewOffset(vw, vh, cam.ox, cam.oy, vw, vh); camera.updateMatrixWorld();
    if (inside) { if (room.power && room.power.step(dt)) busy = true; room.step(calm ? 3 : clock, inside.tower === HALL.id ? inside.x * (1 + 0.6 / cam.dist) : inside.x);      // the pillar of the hall stands behind him, seen from the middle
      gl.setRenderTarget(null); gl.render(room.scene, camera); } else {
      if (people.step(now, dt, cam.x, 2 * Math.tan(camera.fov * Math.PI / 360) * cam.dist / vh, NEAR)) busy = true; if (city.power.step(dt)) busy = true; city.step(calm ? 3 : clock, cam.x, vw > vh, dt); draw();
    }

    if (gap > 50 && gap < 300 && now - touched < QUIET && ++slow === 40) { slow = 0; if (ratio > 1) { ratio = 1; gl.setPixelRatio(1); resize(); } }      // a slow device gets fewer pixels
    if (calm && !busy && moving !== 2) return;
    if (now - touched < QUIET || moving === 2) wake(); else if (!document.hidden) nap = setTimeout(wake, SLOW);
  }
  /* first the city upside down, for the puddles, then the city itself */
  function draw() {
    const { scene, root, street, rain } = city; street.mesh.visible = rain.mesh.visible = people.labels.visible = false; root.scale.y = -1; gl.setRenderTarget(mirror); gl.render(scene, camera);
    street.mesh.visible = rain.mesh.visible = people.labels.visible = true; root.scale.y = 1; gl.setRenderTarget(null); gl.render(scene, camera);
  }
  function resize() {
    vw = innerWidth; vh = innerHeight; camera.aspect = vw / vh; camera.updateProjectionMatrix(); gl.setSize(vw, vh, false); gl.getDrawingBufferSize(size); mirror.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)); city.street.uniforms.size.value.copy(size); aim(true);
    if (inside) me.go({ at: [inside.x, 0], pose: pose() }, '', true);
  }

  /* ---------- pressing and steering ---------- */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let press = null;
  function hit(x, y) { if (inside) return null; at.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(at, camera); const h = ray.intersectObject(city.root, true).find((q) => { for (let n = q.object; n; n = n.parent) if (!n.visible) return false; return true; }); return h && h.object.userData; }
  const across = (x) => { const k = Math.tan(camera.fov * Math.PI / 360) * cam.dist * camera.aspect; return cam.x + ((x + cam.ox) / vw * 2 - 1) * k; };
  canvas.addEventListener('pointerdown', (e) => { if (inside) return; press = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!press) { if (e.pointerType === 'mouse') { const t = hit(e.clientX, e.clientY); canvas.style.cursor = t && (t.stop || t.tag || t.peer) ? 'pointer' : ''; } return; }
    const d = e.clientX - press.x; if (Math.abs(d) > 14) press.moved = true; if (press.moved) { steer = Math.abs(d) > 14 ? Math.sign(d) : 0; alert(); }
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = press; press = null; steer = 0; if (!p || p.moved) return; const t = hit(e.clientX, e.clientY);
    if (t && t.peer) hooks.peer(t.peer); else if (t && t.tag) { me.go({ at: [me.root.position.x, 0], pose: 'wave' }); alert(); }
    else if (t && t.stop) { const i = stops.indexOf(t.stop); if (i === cur && Math.abs(stand(i) - me.root.position.x) < 1.6) enter(); else visit(i); } else walk(across(e.clientX));
  });
  canvas.addEventListener('pointercancel', () => { press = null; steer = 0; });
  addEventListener('blur', () => held.clear()); document.addEventListener('visibilitychange', () => { held.clear(); prev = performance.now(); wake(); }); canvas.addEventListener('webglcontextlost', () => { on = false; hooks.lost(); });

  paint(); resize(); addEventListener('resize', () => { if (on) resize(); });
  const start = () => { const first = !on; on = true; prev = performance.now(); clearTimeout(entering); return first; };
  return {
    theme: paint, enter, visit, end, stops,
    umbrella(taken) { umbrella = taken; if (!inside) me.carry(taken); alert(); },
    /* the street: in front of the door he came out of, or of home */
    show() { const first = start(); if (inside) { street(outAt ?? 0); me.go({ at: [outAt ?? 0, 0], pose: 'fold' }); } else if (first) { street(0); me.at({ ...me.state(), x: 0, z: calm ? 0 : -0.7 }); me.go({ at: [0, 0], pose: 'wave' }); } choose(); resize(); alert(); },
    /* a building: floor -1 is its lift */
    inside(tower, floor) { start(); resize(); within(tower, floor); },
    /* everybody else: the list as the server sent it (city-people.js) */
    peers(list) { crowd = Array.isArray(list) ? list : []; people.set(crowd); },
    /* the buildings with the floors of another day. The words about the place he stands at are new then */
    setFloors(list) { city.setFloors(list, calm || !on || !!inside); if (!inside && cur >= 0) { hooks.near(stops[cur], cur, stops.length); aim(); } wake(); },
    /* the lights of the hall and of the street. In the hall the street is not seen, so it is dark at once; when he comes out the lights return one building after another */
    blackout(yes, now) { const hall = stops.find((s) => s.id === HALL.id).x; if (room && room.power) room.power.set(!yes, inside ? inside.x : 0, calm || now); city.power.set(!yes, hall, calm || now || !!inside); alert(); },
    info: () => ({ ...gl.info.memory, programs: gl.info.programs.length, calls: gl.info.render.calls }),
    gesture(pose) { if (!me.riding()) { me.go({ at: [inside ? inside.x : me.root.position.x, 0], pose }); alert(); } },
    press() { if (inside) { me.go({ at: [inside.x, 0], pose: 'right' }); alert(); } },
    hide() { on = false; held.clear(); steer = was = 0; clearTimeout(entering); clearTimeout(nap); cancelAnimationFrame(raf); raf = 0; city.power.set(true, 0, true); if (inside) street(outAt ?? 0); },
    step(dir) { visit(cur + dir); },
    key(name, down) { if (!/^Arrow(Left|Right)$/.test(name) || inside && down) return false; if (calm) { if (down) visit(cur + (name === 'ArrowRight' ? 1 : -1)); } else if (down) { held.add(name); alert(); } else held.delete(name); return true; }
  };
}
