// Yalda main-page scene (three.js). Layout is measured on the 598x1047 reference image:
// top group is pinned to the top edge, bottom group to the bottom edge.
import * as THREE from 'three';
window.__sceneStarted = true;

const REF_W = 598;
const STATIC = new URLSearchParams(location.search).has('static');
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;   // no sway, drift, flutter or particles
// a: anchor ('t' top / 'b' bottom), x/y/w in reference px (y = top or bottom offset)
// d: parallax depth, from: entrance offset [dx,dy] px, delay s, rot deg, flip, sway {amp,speed,pivot}
const ITEMS = [
  // bottom-most: the leafy pearl strip lying along the bottom edge
  { k:'border', src:'img/el/border.webp',       a:'b', x:245.0, y:-231.3, w:113.0,   rot:90,  d:.4,  from:[0,40],  delay:.05 },
  { k:'branch', src:'img/el/pom-branch.webp',   a:'b', x:-1.1,  y:112.7,  w:138.1,          d:.5,  from:[-40,20],delay:.15, sway:{amp:1.5,speed:.75} },
  { k:'poms',   src:'img/el/pomegranates.webp', a:'b', x:486.0,   y:146.8,  w:146.1, rot:-62, d:.6,  from:[50,0],  delay:.55 },
  { k:'halfL',  src:'img/el/pom-half.webp',     a:'b', x:-2.1,  y:0.9,     w:121.2, rot:-1,  d:1,   from:[0,60],  delay:.2 },
  { k:'candle', src:'img/el/candle.webp',       a:'b', x:179.3, y:0.5,    w:80.5,  rot:0,   d:.7,  from:[0,60],  delay:.35 },
  { k:'wmelon', src:'img/el/watermelons.webp',  a:'b', x:335.0,   y:-18.2,  w:147.0,   rot:-10,  d:.75, from:[0,60],  delay:.45 },
  { k:'wslice', src:'img/el/watermelon-slice.webp', a:'b', x:275.1, y:16.2, w:153.9,       d:.85, from:[0,60],  delay:.5 },
  { k:'halfR',  src:'img/el/pom-half.webp',     a:'b', x:478.0,   y:-14.0,    w:134.5, rot:6,            d:1,   from:[0,60],  delay:.65 },
  // top group
  { k:'berry',  src:'img/el/berry.webp',        a:'t', x:27.3,  y:-41.2,  w:116.5, rot:39,  d:.55, from:[0,-40], delay:0,   sway:{amp:2.5,speed:.9} },
  { k:'bow',    src:'img/el/bow.webp',          a:'t', x:168.1, y:128.9,  w:95.9,           d:.35, from:[0,-30], delay:.4 },
  { k:'pearls', src:'img/el/pearls.webp',       a:'t', x:516.0, y:171.0,    w:74.0, flip:true,  rot:-2,  d:.45, from:[30,0],  delay:.9,  sway:{amp:3,speed:1.2} },
  { k:'bfly',   src:'img/el/butterfly.webp',    a:'t', x:518.2, y:158.0,    w:25.1,  rot:0.5,   d:.9,  from:[30,-30],delay:1.7, flap:true },
];
const RIBBON = { x:214, y:179, w:306, h:1.5, delay:2.0, dur:1.4, d:.35 };

const canvas = document.getElementById('scene');
const host = canvas.parentElement;
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, premultipliedAlpha:false }); }
catch (e) { window.sceneFallback && window.sceneFallback(); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -100, 100);

const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
// Some browsers (Samsung Internet) recolour an <img> that is uploaded to WebGL directly; the same image drawn onto a
// 2D canvas first keeps its real colours. Every texture goes through this.
const rasterize = img => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, img.naturalWidth || img.width); c.height = Math.max(1, img.naturalHeight || img.height);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c;
};
const loadTex = src => new Promise(res => {
  const img = new Image();
  img.onload = () => { const t = new THREE.CanvasTexture(rasterize(img)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; res(t); };
  img.onerror = () => window.sceneFallback && window.sceneFallback();
  img.src = src;
});

// soft drop shadow baked from the image alpha
function shadowTex(img) {
  const pad = 24, c = document.createElement('canvas');
  c.width = img.width + pad * 2; c.height = img.height + pad * 2;
  const g = c.getContext('2d');
  g.filter = `blur(${Math.max(4, img.width / 60)}px)`;
  g.drawImage(img, pad, pad);
  g.filter = 'none'; g.globalCompositeOperation = 'source-in';
  g.fillStyle = 'rgb(60,20,10)'; g.fillRect(0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { t, padX: pad / img.width, padY: pad / img.height };
}

function radialTex(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), gr = g.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const nodes = [];
let W = 1, H = 1, u = 1, started = false, t0 = 0;
let ribbon, glow, embers, dust;

async function build() {
  const texs = await Promise.all(ITEMS.map(it => loadTex(it.src)));
  ITEMS.forEach((it, i) => {
    const tex = texs[i], img = tex.image, aspect = img.height / img.width;
    const group = new THREE.Group();               // positioned at the element centre
    const sh = shadowTex(img);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: sh.t, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    shadow.renderOrder = i * 2; mesh.renderOrder = i * 2 + 1;
    group.add(shadow, mesh); scene.add(group);
    nodes.push({ it, group, mesh, shadow, sh, aspect });
  });

  // ribbon line: origin at its left end so it can grow to the right
  const rg = new THREE.PlaneGeometry(1, 1); rg.translate(.5, 0, 0);
  ribbon = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0x6b0f1a, transparent: true, opacity: .9, depthWrite: false }));
  ribbon.renderOrder = ITEMS.findIndex(i => i.k === 'bow') * 2 - .5; ribbon.scale.set(0.0001, 1, 1); scene.add(ribbon);

  // candle glow
  glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTex([[0,'rgba(255,214,150,.75)'],[.3,'rgba(255,170,90,.25)'],[1,'rgba(255,150,60,0)']]),
    blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false }));
  glow.renderOrder = 100; scene.add(glow);

  // embers rising from the flame and slow golden dust
  const dot = radialTex([[0,'rgba(255,230,180,1)'],[.4,'rgba(255,200,120,.6)'],[1,'rgba(255,180,90,0)']], 32);
  embers = makePoints(14, dot, 3.2, .0);
  dust = makePoints(26, dot, 2.4, .0);
  embers.userData.seed = Array.from({ length: 14 }, () => Math.random());
  dust.userData.seed = Array.from({ length: 26 }, () => [Math.random(), Math.random(), Math.random()]);

  layout();
  host.classList.add('scene-ready'); host.classList.remove('fallback');
}

function makePoints(n, map, size) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map, size, sizeAttenuation: false, transparent: true,
    opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  p.renderOrder = 101; scene.add(p); return p;
}

function layout() {
  W = host.clientWidth; H = host.clientHeight; u = W / REF_W;
  renderer.setSize(W, H, false);
  camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = -H; camera.updateProjectionMatrix();
  nodes.forEach(n => {
    const { it } = n, w = it.w * u, h = w * n.aspect;
    const top = it.a === 't' ? it.y * u : H - it.y * u - h;
    n.base = { x: it.x * u + w / 2, y: -(top + h / 2) };
    n.mesh.scale.set(w * (it.flip ? -1 : 1), h, 1);
    n.shadow.scale.set(w * (1 + 2 * n.sh.padX) * (it.flip ? -1 : 1), h * (1 + 2 * n.sh.padY), 1);
    n.shadow.position.set(0, -5 * u, 0);
    n.w = w; n.h = h;
    if (it.k === 'candle') n.flame = { x: n.base.x, y: n.base.y + h / 2 - h * .07 };
  });
  ribbon.position.set(RIBBON.x * u, -RIBBON.y * u, 0);
  ribbon.userData.w = RIBBON.w * u; ribbon.scale.y = RIBBON.h;
}

// parallax input: finger / mouse, device tilt, and a slow idle drift
const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { tilt.tx = (e.clientX / innerWidth - .5) * 2; tilt.ty = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
addEventListener('deviceorientation', e => {
  if (e.gamma == null) return;
  tilt.tx = Math.max(-1, Math.min(1, e.gamma / 25)); tilt.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
}, { passive: true });

function frame(now) {
  requestAnimationFrame(frame);
  if (!nodes.length) return;
  if (!started && !STATIC) return;   // nothing is visible until the envelope opens: do not burn battery rendering it
  const t = STATIC ? 99 : started ? (now - t0) / 1000 : 0;
  tilt.x += (tilt.tx - tilt.x) * .05; tilt.y += (tilt.ty - tilt.y) * .05;
  const drift = (STATIC || CALM) ? { x: 0, y: 0 } : { x: Math.sin(now / 4200) * .25, y: Math.cos(now / 5300) * .2 };
  if (STATIC || CALM) { tilt.x = tilt.y = 0; }
  const px = (tilt.x + drift.x) * 7 * u * 1.6, py = (tilt.y + drift.y) * 7 * u * 1.6;

  nodes.forEach(n => {
    const it = n.it, p = ease((t - it.delay) / 1.6), o = Math.min(1, Math.max(0, (t - it.delay) / 1.0));
    const [fx, fy] = it.from;
    let x = n.base.x + fx * (1 - p) - px * it.d, y = n.base.y - fy * (1 - p) + py * it.d;
    let rot = (it.rot || 0);
    if (it.sway && t > 2 && !STATIC && !CALM) rot += Math.sin((t - 2) * it.sway.speed) * it.sway.amp;
    n.group.position.set(x, y, 0);
    n.group.rotation.z = -rot * Math.PI / 180;
    if (it.flap && !STATIC && !CALM) {
      const f = .55 + .45 * Math.abs(Math.cos(now / 260));
      n.mesh.scale.x = n.w * f; n.shadow.scale.x = n.w * (1 + 2 * n.sh.padX) * f;
      n.group.position.y += Math.sin(now / 900) * 3 * u;
    }
    n.mesh.material.opacity = o;
    n.shadow.material.opacity = o * .22;
  });

  // ribbon grows from the bow towards the butterfly
  const rp = ease((t - RIBBON.delay) / RIBBON.dur);
  ribbon.scale.x = Math.max(.0001, ribbon.userData.w * rp);
  ribbon.position.x = RIBBON.x * u - px * RIBBON.d; ribbon.position.y = -RIBBON.y * u + py * RIBBON.d;

  // candle glow + embers
  const c = nodes.find(n => n.it.k === 'candle');
  if (c && c.flame) {
    const fx = c.group.position.x, fy = c.flame.y + (c.group.position.y - c.base.y);
    const fl = .85 + Math.sin(now / 90) * .05 + Math.sin(now / 37) * .04 + Math.sin(now / 410) * .06;
    const go = Math.min(1, Math.max(0, (t - .8) / 1.2));
    glow.position.set(fx, fy, 0); glow.scale.set(c.w * 2.2 * fl, c.w * 2.2 * fl, 1); glow.material.opacity = go * fl;
    const ep = embers.geometry.attributes.position;
    embers.userData.seed.forEach((s, i) => {
      const life = ((now / 1000) * .25 + s) % 1;
      ep.setXYZ(i, fx + Math.sin(life * 9 + s * 20) * 8 * u, fy + life * 120 * u, 0);
    });
    ep.needsUpdate = true; embers.material.opacity = CALM ? 0 : go * .55;
  }
  const dp = dust.geometry.attributes.position;
  dust.userData.seed.forEach(([a, b, s], i) => {
    const k = now / 1000 * (.01 + s * .015);
    dp.setXYZ(i, ((a + k * .3) % 1) * W - px * .3, -(((b - k) % 1 + 1) % 1) * H + py * .3, 0);
  });
  dp.needsUpdate = true; dust.material.opacity = CALM ? 0 : Math.min(1, Math.max(0, (t - 1.5) / 2)) * .5;

  renderer.render(scene, camera);
}

addEventListener('resize', () => nodes.length && layout());
build().then(() => requestAnimationFrame(frame));

// start the entrance when the envelope opens (page gets .in)
const page = document.getElementById('page');
const go = () => { if (!started) { started = true; t0 = performance.now(); } };
if (page.classList.contains('in')) go();
new MutationObserver(() => page.classList.contains('in') && go()).observe(page, { attributes: true, attributeFilter: ['class'] });

