/* Walking in the city: the camera, the owner, the keys and the drawing. city-build.js makes the street, outside.js holds the
   words around it. He has no umbrella, and that is on purpose. */
import * as THREE from './vendor/three.module.min.js';
import { plan, buildCity } from './city-build.js?v=1';
import { createMe } from './me.js?v=9';

const PACE = 1.9, REACH = 2.5, FAR = 13, LAND = 4.5;      // his speed against the room's, how far ahead a held key sends him, and from where he walks when the way is long
const QUIET = 40000, SLOW = 60;                            // after this long without input, one picture every SLOW ms
const DOOR = { z: -1, ms: 750 };
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;

export async function createCity(host, hooks, { calm, fav, folders, items }) {
  const canvas = document.createElement('canvas'); canvas.className = 'city__canvas'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });      // throws when there is no WebGL
  let ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2); gl.setPixelRatio(ratio); gl.toneMapping = THREE.NoToneMapping;
  await document.fonts.load('700 20px "JetBrains Mono"'); host.prepend(canvas);

  const { stops, districts, end } = plan(folders, items), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80), cam = { x: 0, dist: 8, ox: 0, oy: 0 }, goal = { ...cam };
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), size = new THREE.Vector2();
  let city = null, me = null, vw = 1, vh = 1, raf = 0, nap = 0, prev = 0, clock = 0, on = false, touched = 0, cur = -1, said = -1, steer = 0, was = 0, entering = 0, slow = 0; const held = new Set();

  const wake = () => { if (on && !raf && !document.hidden) { clearTimeout(nap); raf = requestAnimationFrame(tick); } };
  const alert = () => { touched = performance.now(); wake(); };
  const limit = (x) => Math.min(end, Math.max(0, x)), stand = (i) => limit(stops[i].x + (stops[i].door || 0) * 0.5);
  function paint() {
    const at = me ? me.state() : { x: stand(0), z: 0 }; if (city) city.destroy(); if (me) me.destroy();
    city = buildCity({ light: document.documentElement.dataset.theme === 'light', stops, districts, end, small: phone, wake }); city.street.uniforms.mirror.value = mirror.texture;
    me = createMe({ calm, fav, small: phone, wake, pace: PACE }); city.root.add(me.root); me.at({ ...at, leave: null, music: false, tune: null }); me.go({ at: [at.x, 0], pose: 'fold' }, '', true); if (cur >= 0) city.light(stops[cur], true); wake();
  }

  /* the card takes the left side of a wide window, or the bottom of an upright one; the street gets the rest */
  function aim(jump) {
    const card = host.querySelector('.city__card').getBoundingClientRect(), wide = card.width < vw * 0.7, k = Math.tan(camera.fov * Math.PI / 360);
    const l = wide ? card.right : 0, b = wide ? vh : card.top, top = 64;
    goal.dist = Math.min(13, Math.max(5.6 / (2 * k * Math.max(0.35, (b - top) / vh)), 2.9 / (2 * k * camera.aspect * (vw - l) / vw))); goal.ox = -l / 2; goal.oy = wide ? 0 : (vh - b - top) / 2; if (jump) Object.assign(cam, { dist: goal.dist, ox: goal.ox, oy: goal.oy }); wake();
  }

  function walk(x, pose = 'fold') {
    clearTimeout(entering); x = limit(x); const p = me.root.position, gap = x - p.x;
    if (Math.abs(gap) > FAR && !calm) me.at({ ...me.state(), x: x - Math.sign(gap) * LAND, z: 0, leave: null });      // a long way: he is seen for the last steps
    me.go({ at: [x, 0], pose }); alert();
  }
  const visit = (i, pose) => { i = Math.min(stops.length - 1, Math.max(0, i)); walk(stand(i), pose); };
  function enter() {
    const s = stops[cur]; if (!s) return; clearTimeout(entering); if (calm) { hooks.enter(s); return; }
    me.go({ at: [s.x + s.door, DOOR.z], pose: 'fold' }); entering = setTimeout(() => hooks.enter(s), DOOR.ms); alert();
  }
  function choose() {
    const x = me.root.position.x; let best = 0; stops.forEach((s, i) => { if (Math.abs(s.x - x) - s.w / 2 < Math.abs(stops[best].x - x) - stops[best].w / 2) best = i; });
    if (best !== cur) { if (stops[cur]) city.light(stops[cur], false); cur = best; city.light(stops[cur], true); hooks.near(stops[cur], cur, stops.length); aim(); }      // another text, another size of the card
  }

  function tick(now) {
    raf = 0; if (!on) return; const gap = now - prev, dt = Math.min(0.05, gap / 1000 || 0.016); prev = now; if (!calm) clock += dt;
    const dir = Math.sign((held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0) + steer);
    if (dir) { me.go({ at: [limit(me.root.position.x + dir * REACH), 0], pose: 'fold' }); touched = now; clearTimeout(entering); } else if (was) me.go({ at: [limit(me.root.position.x + was * 0.3), 0], pose: 'fold' });
    was = dir; const moving = me.tick(now, dt, 0); choose(); if (moving !== 2 && said !== cur) { said = cur; hooks.stopped(stops[cur]); }

    const e = calm ? 1 : 1 - Math.exp(-3.2 * dt); goal.x = me.root.position.x; let busy = false; for (const n in cam) { const d = goal[n] - cam[n]; if (Math.abs(d) > 0.002) { cam[n] += d * e; busy = true; } }
    camera.position.set(cam.x, 2.35, FACE + cam.dist); camera.lookAt(cam.x, 2.15, FACE); camera.setViewOffset(vw, vh, cam.ox, cam.oy, vw, vh); camera.updateMatrixWorld(); city.step(calm ? 3 : clock, cam.x, vw > vh); draw();

    if (gap > 50 && gap < 300 && now - touched < QUIET && ++slow === 40) { slow = 0; if (ratio > 1) { ratio = 1; gl.setPixelRatio(1); resize(); } }      // a slow device gets fewer pixels
    if (calm && !busy && moving !== 2) return;
    if (now - touched < QUIET || moving === 2) wake(); else if (!document.hidden) nap = setTimeout(wake, SLOW);
  }
  const FACE = -1.3;
  /* first the city upside down, for the puddles, then the city itself */
  function draw() {
    const { scene, root, street, rain } = city; street.mesh.visible = rain.mesh.visible = false; root.scale.y = -1; gl.setRenderTarget(mirror); gl.render(scene, camera);
    street.mesh.visible = rain.mesh.visible = true; root.scale.y = 1; gl.setRenderTarget(null); gl.render(scene, camera);
  }
  function resize() {
    vw = innerWidth; vh = innerHeight; camera.aspect = vw / vh; camera.updateProjectionMatrix(); gl.setSize(vw, vh, false); gl.getDrawingBufferSize(size); mirror.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)); city.street.uniforms.size.value.copy(size); aim(true);
  }

  /* ---------- pressing and steering ---------- */
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(); let press = null;
  function hit(x, y) { at.set(x / vw * 2 - 1, 1 - y / vh * 2); ray.setFromCamera(at, camera); const h = ray.intersectObject(city.root, true).find((q) => { for (let n = q.object; n; n = n.parent) if (!n.visible) return false; return true; }); return h && h.object.userData; }
  const across = (x) => { const k = Math.tan(camera.fov * Math.PI / 360) * cam.dist * camera.aspect; return cam.x + ((x + cam.ox) / vw * 2 - 1) * k; };
  canvas.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!press) { if (e.pointerType === 'mouse') { const t = hit(e.clientX, e.clientY); canvas.style.cursor = t && (t.stop || t.tag) ? 'pointer' : ''; } return; }
    const d = e.clientX - press.x; if (Math.abs(d) > 14) press.moved = true; if (press.moved) { steer = Math.abs(d) > 14 ? Math.sign(d) : 0; alert(); }
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = press; press = null; steer = 0; if (!p || p.moved) return; const t = hit(e.clientX, e.clientY);
    if (t && t.tag) { me.go({ at: [me.root.position.x, 0], pose: 'wave' }); alert(); }
    else if (t && t.stop) { const i = stops.indexOf(t.stop); if (i === cur && Math.abs(stand(i) - me.root.position.x) < 1.6) enter(); else visit(i); } else walk(across(e.clientX));
  });
  canvas.addEventListener('pointercancel', () => { press = null; steer = 0; });
  addEventListener('blur', () => held.clear()); document.addEventListener('visibilitychange', () => { held.clear(); prev = performance.now(); wake(); }); canvas.addEventListener('webglcontextlost', () => { on = false; hooks.lost(); });

  paint(); resize(); addEventListener('resize', () => { if (on) resize(); });
  return {
    districts, theme: paint, enter,
    show(id) {
      const i = Math.max(0, stops.findIndex((s) => s.id === id)), first = !on; on = true; prev = performance.now(); clearTimeout(entering); resize();
      if (first) { const x = stand(id || cur < 0 ? i : cur); me.at({ ...me.state(), x: calm || id ? x : x - 1.5, z: 0, leave: null }); cam.x = x; me.go({ at: [x, 0], pose: 'wave' }); cur = said = -1; stops.forEach((s) => city.light(s, false)); } else if (id) visit(i);
      alert();
    },
    hide() { on = false; held.clear(); steer = was = 0; clearTimeout(entering); clearTimeout(nap); cancelAnimationFrame(raf); raf = 0; },
    step(dir) { visit(cur + dir); }, jump(id) { const d = districts.find((q) => q.id === id); if (d) visit(d.first, 'wave'); },
    key(name, down) { if (!/^Arrow(Left|Right)$/.test(name)) return false; if (calm) { if (down) visit(cur + (name === 'ArrowRight' ? 1 : -1)); } else if (down) { held.add(name); alert(); } else held.delete(name); return true; }
  };
}
