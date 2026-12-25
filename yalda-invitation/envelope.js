// Envelope intro in three.js: embossed body, two hinged flaps that open in real perspective
// (lit, so their shading changes as they turn), and a gold wax seal that lifts and fades.
// Textures are pre-rendered pictures of the layers LUX.build draws (img/env/); LUX itself is only used by the flat no-WebGL fallback.
import * as THREE from 'three';
window.__envStarted = true;

const tap = document.getElementById('tap');
const stage = tap.querySelector('.stage');
const canvas = document.createElement('canvas'); canvas.className = 'env3d'; canvas.setAttribute('aria-hidden', 'true');

const DPR = Math.min(devicePixelRatio || 1, 2);
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) { window.envFallback && window.envFallback(); throw e; }
if (tap.classList.contains('flat')) throw new Error('fallback envelope already shown');
stage.replaceChildren(canvas);
renderer.setPixelRatio(DPR);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
// lights tuned so a flat, camera-facing layer renders at its original colour (~1.0)
scene.add(new THREE.AmbientLight(0xffffff, .62 * Math.PI));
const sun = new THREE.DirectionalLight(0xfff1e6, .44 * Math.PI);
sun.position.set(-.35, .45, .82); scene.add(sun);

// Some browsers (Samsung Internet) recolour an <img> that is uploaded to WebGL directly; the same image drawn onto a
// 2D canvas first keeps its real colours. Every texture goes through this.
const rasterize = img => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.naturalWidth || img.width); c.height = Math.max(1, img.naturalHeight || img.height);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
};
const loadTex = url => new Promise(res => {
  const img = new Image();
  img.onload = () => { const t = new THREE.CanvasTexture(rasterize(img)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); };
  img.onerror = () => window.envFallback && window.envFallback();   // never resolves: the flat fallback takes over
  img.src = url;
});
const mat = (map, order) => {
  const m = new THREE.MeshLambertMaterial({ map, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
  return m;
};

let W = 0, H = 0, parts = null, startT = null, alive = true;

function vignetteTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  let gr = g.createRadialGradient(256 * .38, 512 * .3, 0, 256 * .38, 512 * .3, 256 * .9);
  gr.addColorStop(0, 'rgba(255,220,220,.07)'); gr.addColorStop(1, 'rgba(255,220,220,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  gr = g.createRadialGradient(128, 256, 120, 128, 256, 330);
  gr.addColorStop(0, 'rgba(18,2,5,0)'); gr.addColorStop(1, 'rgba(18,2,5,.6)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const radialTex = (stops, size = 64) => {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const dotT = radialTex([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]);
const glowT = radialTex([[0, 'rgba(255,255,255,.95)'], [.4, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']], 128);
// parallax: finger / mouse / device tilt move the camera a little, so the envelope reads as a real object in space
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { tilt.tx = (e.clientX / innerWidth - .5) * 2; tilt.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt.tx = Math.max(-1, Math.min(1, e.gamma / 25)); tilt.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25)); }, { passive: true });

async function build() {
  // size from the stage element itself (it follows the card size via CSS), so canvas and layout can never disagree
  W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight;
  renderer.setSize(W, H, false);
  const D = H * 1.5;
  camera.fov = 2 * Math.atan(H / 2 / D) * 180 / Math.PI;
  camera.aspect = W / H; camera.position.set(0, 0, D); camera.near = 10; camera.far = D * 4; camera.updateProjectionMatrix();

  // The four layers are pre-rendered pictures (img/env/, made once from LUX.build) instead of SVG drawn by the browser:
  // iPhone Safari skips the big embossing filters (no flowers) and Samsung Internet recolours SVG images.
  // They exist for three card shapes (height/width 2.0, 2.17, 2.34); the closest one to this screen is used.
  const shape = [['200', 2.0], ['217', 2.17], ['234', 2.34]].reduce((p, q) => Math.abs(q[1] - H / W) < Math.abs(p[1] - H / W) ? q : p)[0];
  const layers = ['body', 'left', 'right', 'seal'].map(n => `img/env/${shape}-${n}.webp`);
  const [tb, tl, tr, ts] = await Promise.all(layers.map(loadTex));
  if (tap.classList.contains('flat')) return;
  if (parts) {
    parts.root.removeFromParent();
    parts.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { o.material.map && o.material.map.dispose(); o.material.dispose(); } });
  }
  const root = new THREE.Group(); scene.add(root);
  const plane = () => new THREE.PlaneGeometry(W, H);

  const body = new THREE.Mesh(plane(), mat(tb)); body.renderOrder = 0; root.add(body);

  const leftHinge = new THREE.Group(); leftHinge.position.x = -W / 2; root.add(leftHinge);
  const left = new THREE.Mesh(plane(), mat(tl)); left.position.x = W / 2; left.renderOrder = 1; leftHinge.add(left);

  const rightHinge = new THREE.Group(); rightHinge.position.x = W / 2; root.add(rightHinge);
  const right = new THREE.Mesh(plane(), mat(tr)); right.position.x = -W / 2; right.renderOrder = 2; rightHinge.add(right);

  const sealG = new THREE.Group(); root.add(sealG);
  const seal = new THREE.Mesh(plane(), mat(ts)); seal.renderOrder = 3; sealG.add(seal);

  const vig = new THREE.Mesh(plane(), new THREE.MeshBasicMaterial({ map: vignetteTex(), transparent: true, depthTest: false, depthWrite: false }));
  vig.renderOrder = 4; root.add(vig);

  // golden dust floating in front of the paper, and a flare that bursts when the seal breaks
  const DN = 70, dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DN * 3), 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotT, color: 0xffd9a0, size: W * .022, sizeAttenuation: true, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  dust.renderOrder = 5; dust.frustumCulled = false; root.add(dust);
  const dd = Array.from({ length: DN }, () => ({ x: (Math.random() - .5) * W * 1.1, y: (Math.random() - .5) * H * 1.05, z: 30 + Math.random() * 120,
    s: .2 + Math.random() * .6, a: Math.random() * 6.28, dx: Math.random() - .5, dy: Math.random() - .5 }));
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xffe0a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
  flare.position.z = 60; flare.renderOrder = 6; flare.scale.set(W * .4, W * .4, 1); root.add(flare);

  parts = { D, W, H, dust, dd, flare, root, body, leftHinge, rightHinge, left, right, sealG, seal, vig };
  tap.classList.add('ready');
}

const clamp = v => Math.min(1, Math.max(0, v));
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

function frame(now) {
  if (!alive) return;
  requestAnimationFrame(frame);
  if (!parts) return;
  const p = parts;
  if (startT == null) {
    // idle: the seal breathes very slightly, light drifts
    const b = 1 + Math.sin(now / 1100) * .012;
    p.sealG.scale.set(b, b, 1);
    sun.position.x = -.35 + Math.sin(now / 2600) * .06;
    p.dust.material.opacity = Math.min(.8, p.dust.material.opacity + .01);
    const pos = p.dust.geometry.attributes.position;
    p.dd.forEach((d, i) => pos.setXYZ(i, d.x + Math.sin(now / 1000 * d.s + d.a) * 14, ((d.y + now / 1000 * d.s * 14 + p.H / 2) % p.H) - p.H / 2, d.z));
    pos.needsUpdate = true;
  } else {
    const t = (now - startT) / 1000;
    // seal: lifts towards the viewer, then fades
    const s = easeOut(t / .7);
    p.sealG.scale.set(1 + .14 * s, 1 + .14 * s, 1);
    p.sealG.position.z = 40 * s;
    p.seal.material.opacity = 1 - easeOut((t - .15) / .55);
    // flaps swing open on their hinges, towards the viewer
    const a = easeInOut((t - .3) / 1.9) * THREE.MathUtils.degToRad(100);
    p.leftHinge.rotation.y = -a;
    p.rightHinge.rotation.y = a;
    const fo = 1 - easeOut((t - 1.45) / .55);
    p.left.material.opacity = p.right.material.opacity = fo;
    p.vig.material.opacity = 1 - easeOut((t - .4) / .8);
    // flare + dust burst out of the seal, camera pushes in
    p.flare.material.opacity = Math.sin(clamp((t - .1) / .9) * Math.PI) * .9;
    p.flare.scale.setScalar(p.W * (.4 + 1.2 * easeOut(t / 1)));
    const k = easeOut((t - .15) / 1.2) * p.W * .7, pos = p.dust.geometry.attributes.position;
    p.dd.forEach((d, i) => pos.setXYZ(i, d.x * .3 + d.dx * k * 2, d.y * .3 + d.dy * k * 2, d.z + k * .4));
    pos.needsUpdate = true; p.dust.material.opacity = .8 * (1 - clamp((t - 1) / .5));
    camera.position.z = p.D * (1 - .2 * easeInOut(t / 1.6));
  }
  tilt.x += (tilt.tx - tilt.x) * .05; tilt.y += (tilt.ty - tilt.y) * .05;
  camera.position.x = (tilt.x + Math.sin(now / 3100) * .3) * p.W * .03; camera.position.y = -(tilt.y + Math.cos(now / 3700) * .25) * p.H * .015;
  if (startT == null) camera.position.z = p.D;
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
}

new MutationObserver(() => {
  if (tap.classList.contains('opening') && startT == null) startT = performance.now();
  if (!document.body.contains(tap)) { alive = false; renderer.dispose(); }
}).observe(tap, { attributes: true, attributeFilter: ['class'] });
new MutationObserver(() => { if (!document.body.contains(tap)) { alive = false; renderer.dispose(); } })
  .observe(document.body, { childList: true });

let rt; addEventListener('resize', () => { if (startT != null) return; clearTimeout(rt); rt = setTimeout(build, 250); });
build().then(() => requestAnimationFrame(frame));
