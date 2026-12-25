// Landing-page scene: a desktop and a phone linked by streaming data.
// Scroll stage (data-stage on each section) moves the camera between presets.
import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture,
  CatmullRomCurve3, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshStandardMaterial,
  MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, RingGeometry,
  SRGBColorSpace, Scene, Vector3, WebGLRenderer,
} from './vendor/three.min.js';

const ACCENT = '#4f8cff';
const PARTICLES = 90;
// The focused device sits opposite each section's text card.
const STAGES = [
  { pos: [1.0, 1.0, 8.5], look: [1.0, 0.1, 0], monitor: 0, focusX: 3.3 },
  { pos: [0.8, 0.6, 7.2], look: [0.8, 0, 0], monitor: 1, focusX: 3.3 },
  { pos: [-1.2, 0.9, 9.5], look: [-1.2, 0.2, 0], monitor: 1, focusX: -3.2 },
  { pos: [1.8, 0.3, 5.6], look: [1.8, -0.1, 0], monitor: 1, focusX: 3.3 },
];

const canvas = document.getElementById('scene');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function createRenderer() {
  try {
    const r = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    return r;
  } catch (err) {
    console.warn('WebGL unavailable, showing the static page only.', err);
    canvas.remove();
    return null;
  }
}

function makeScreen(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  return { ctx, texture, draw: (t) => { draw(ctx, width, height, t); texture.needsUpdate = true; } };
}

function roundRect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawPanel(ctx, w, h, t) {
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, w, h);
  const now = new Date();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = '600 92px system-ui, sans-serif';
  ctx.fillText(now.toTimeString().slice(0, 5), w / 2, 130);
  ctx.fillStyle = '#9aa6bd'; ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(now.toDateString().slice(0, 10), w / 2, 175);
  roundRect(ctx, 24, 210, w - 48, 250, 24, 'rgba(255,255,255,0.07)');
  ['CPU', 'RAM', 'DISK'].forEach((label, i) => {
    const v = 0.5 + 0.35 * Math.sin(t * (0.8 + i * 0.45) + i * 2);
    const y = 255 + i * 70;
    ctx.fillStyle = '#9aa6bd'; ctx.textAlign = 'left'; ctx.font = '26px system-ui, sans-serif';
    ctx.fillText(label, 50, y + 8);
    roundRect(ctx, 150, y - 14, w - 230, 26, 13, 'rgba(255,255,255,0.1)');
    roundRect(ctx, 150, y - 14, Math.max(26, (w - 230) * v), 26, 13, ACCENT);
  });
  roundRect(ctx, 24, 484, (w - 72) / 2, 130, 24, 'rgba(255,255,255,0.07)');
  roundRect(ctx, 48 + (w - 72) / 2, 484, (w - 72) / 2, 130, 24, 'rgba(255,255,255,0.07)');
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '600 44px system-ui, sans-serif';
  ctx.fillText('21°', 24 + (w - 72) / 4, 560);
  ctx.fillText('⏮  ⏯  ⏭', 48 + (w - 72) * 0.75, 560);
}

function drawEditor(ctx, w, h, t) {
  ctx.fillStyle = '#0d1424'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(0, 0, w, 54);
  ctx.fillStyle = '#e8ecf5'; ctx.font = '600 24px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('PhoneDock settings   ·   Pixel 6 (approved)', 24, 36);
  const gx = 40, gy = 90, cell = 74;
  for (let c = 0; c < 4; c++) for (let r = 0; r < 6; r++) {
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.strokeRect(gx + c * cell, gy + r * cell, cell, cell);
  }
  roundRect(ctx, gx + 2, gy + 2, cell * 4 - 4, cell - 4, 10, 'rgba(79,140,255,0.5)');
  roundRect(ctx, gx + 2, gy + cell + 2, cell * 4 - 4, cell * 2 - 4, 10, 'rgba(79,140,255,0.3)');
  const drag = (Math.sin(t * 1.1) + 1) / 2;
  roundRect(ctx, gx + 2 + cell * 2 * drag, gy + cell * 3 + 2, cell * 2 - 4, cell - 4, 10, 'rgba(155,92,255,0.7)');
  ctx.fillStyle = '#9aa6bd'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Clock', gx + 14, gy + 42); ctx.fillText('System', gx + 14, gy + cell + 42);
  ctx.fillStyle = '#e8ecf5'; ctx.fillText('Weather', gx + 14 + cell * 2 * drag, gy + cell * 3 + 42);
  roundRect(ctx, 400, 90, 90, 44, 12, ACCENT);
  ctx.fillStyle = '#fff'; ctx.font = '600 22px system-ui, sans-serif'; ctx.fillText('Save', 424, 120);
  ctx.fillStyle = '#9aa6bd'; ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('drag to move', 400, 170); ctx.fillText('corner to resize', 400, 200);
}

function buildMonitor() {
  const g = new Group();
  const body = new Mesh(new BoxGeometry(4.2, 2.6, 0.18), new MeshStandardMaterial({ color: '#1b2233', metalness: 0.5, roughness: 0.4 }));
  const screen = makeScreen(512, 512 * 2.4 / 4, drawEditor);
  const face = new Mesh(new PlaneGeometry(3.95, 2.35), new MeshBasicMaterial({ map: screen.texture }));
  face.position.z = 0.096;
  const stand = new Mesh(new BoxGeometry(0.25, 0.7, 0.12), body.material);
  stand.position.y = -1.6;
  const foot = new Mesh(new BoxGeometry(1.3, 0.08, 0.7), body.material);
  foot.position.y = -1.98;
  g.add(body, face, stand, foot);
  body.material.transparent = true; face.material.transparent = true;
  body.material.opacity = face.material.opacity = STAGES[0].monitor;
  return { group: g, screen, materials: [body.material, face.material] };
}

function buildPhone() {
  const g = new Group();
  const body = new Mesh(new BoxGeometry(1.3, 2.5, 0.12), new MeshStandardMaterial({ color: '#232b40', metalness: 0.6, roughness: 0.35 }));
  const screen = makeScreen(512, 640, drawPanel);
  const face = new Mesh(new PlaneGeometry(1.18, 2.38), new MeshBasicMaterial({ map: screen.texture }));
  face.position.z = 0.065;
  g.add(body, face);
  return { group: g, screen };
}

function buildStreams(from, to) {
  const curve = new CatmullRomCurve3([from, new Vector3(from.x + 1.6, from.y + 1.1, 0.8), new Vector3(to.x - 1.6, to.y + 0.8, 0.8), to]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(PARTICLES * 3), 3));
  const points = new Points(geometry, new PointsMaterial({ color: new Color(ACCENT), size: 0.07, blending: AdditiveBlending, transparent: true, depthWrite: false }));
  const offsets = Array.from({ length: PARTICLES }, (_, i) => i / PARTICLES);
  const tmp = new Vector3();
  return {
    points,
    update(t) {
      const attr = geometry.attributes.position;
      offsets.forEach((o, i) => {
        curve.getPoint((o + t * 0.12) % 1, tmp);
        attr.setXYZ(i, tmp.x, tmp.y, tmp.z);
      });
      attr.needsUpdate = true;
    },
  };
}

function buildRings(center) {
  const rings = [0, 1, 2].map((i) => {
    const m = new Mesh(new RingGeometry(0.98, 1, 64), new MeshBasicMaterial({ color: ACCENT, transparent: true, side: DoubleSide, depthWrite: false }));
    m.position.copy(center);
    m.userData.phase = i / 3;
    return m;
  });
  return {
    rings,
    update(t, strength) {
      rings.forEach((m) => {
        const p = (t * 0.35 + m.userData.phase) % 1;
        m.scale.setScalar(0.6 + p * 3.2);
        m.material.opacity = (1 - p) * 0.5 * strength;
      });
    },
  };
}

function init() {
  const renderer = createRenderer();
  if (!renderer) return;
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  scene.add(new AmbientLight(0xffffff, 1.1));
  const key = new DirectionalLight(0xffffff, 2); key.position.set(3, 4, 6); scene.add(key);

  const monitor = buildMonitor(); monitor.group.position.set(-3.2, 0.3, 0);
  const phone = buildPhone(); phone.group.position.set(3.3, -0.1, 0.4);
  const streams = buildStreams(new Vector3(-1.1, 0.4, 0.3), new Vector3(2.5, 0.3, 0.5));
  const rings = buildRings(phone.group.position);
  scene.add(monitor.group, phone.group, streams.points, ...rings.rings);

  let stage = 0;
  const camPos = new Vector3(...STAGES[0].pos), camLook = new Vector3(...STAGES[0].look);
  const wantPos = new Vector3(), wantLook = new Vector3(), look = new Vector3();
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) stage = Number(e.target.dataset.stage); });
  }, { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('[data-stage]').forEach((el) => observer.observe(el));
  addEventListener('scroll', () => { if (scrollY < 40) stage = 0; if (innerHeight + scrollY >= document.body.scrollHeight - 40) stage = 3; }, { passive: true });

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    // Narrow screens need the camera further back to keep both devices in view.
    camera.userData.narrow = innerWidth < 720;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  let last = 0;
  function frame(ms) {
    const t = reduceMotion ? 0 : ms / 1000;
    // Frame-rate independent damping, so a throttled tab still converges.
    const ease = reduceMotion || !last ? 1 : 1 - Math.exp(-Math.min((ms - last) / 1000, 1) * 3.5);
    last = ms;
    const s = STAGES[stage];
    if (camera.userData.narrow) {
      // Phones: centre the focused device in the top half, text sits below.
      wantPos.set(s.focusX, s.pos[1], s.pos[2] * 1.8);
      wantLook.set(s.focusX, s.look[1] - 3.4, 0);
    } else {
      wantPos.set(...s.pos);
      wantLook.set(...s.look);
    }
    camPos.lerp(wantPos, ease); camLook.lerp(wantLook, ease);
    camera.position.set(camPos.x + mouse.x * 0.6, camPos.y - mouse.y * 0.4, camPos.z);
    look.copy(camLook); camera.lookAt(look);

    phone.group.rotation.y = -0.25 + Math.sin(t * 0.6) * 0.06;
    phone.group.position.y = -0.1 + Math.sin(t * 0.9) * 0.05;
    monitor.group.rotation.y = 0.18 + Math.sin(t * 0.5) * 0.03;
    monitor.materials.forEach((m) => { m.opacity += (s.monitor - m.opacity) * ease; });
    streams.update(t);
    rings.update(t, stage <= 1 ? 1 : 0.25);
    streams.points.material.opacity = stage >= 1 ? 1 : 0.35;
    phone.screen.draw(t); monitor.screen.draw(t);
    renderer.render(scene, camera);
    if (!reduceMotion) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init();
