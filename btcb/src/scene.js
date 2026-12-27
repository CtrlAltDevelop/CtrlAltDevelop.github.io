// Hero background: a 3D candlestick chart that keeps printing new candles.
//
// The series is a random walk, like the app's own demo market data: green
// bodies close up, red bodies close down, and a wick runs through each one.
// The whole chart drifts left so the newest candle is always on the right.
import * as THREE from 'three';

const CANDLES = 56;
const SPACING = 0.52;
const BODY_WIDTH = 0.3;
const PRINT_EVERY = 0.9; // seconds between new candles
const UP = 0x16c784;
const DOWN = 0xea3943;

const canvas = document.getElementById('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  .matches;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x05070d, 14, 38);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera.position.set(0, 3.4, 15.5);
camera.lookAt(0, 0.6, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 1.5);
key.position.set(6, 10, 8);
scene.add(key);
const rim = new THREE.PointLight(0xf0b90b, 60, 40);
rim.position.set(-8, 4, 6);
scene.add(rim);

// --- floor grid -----------------------------------------------------------
const grid = new THREE.GridHelper(60, 60, 0x1b2436, 0x121a28);
grid.position.y = -3.4;
scene.add(grid);

// --- candles --------------------------------------------------------------
const bodyGeometry = new THREE.BoxGeometry(BODY_WIDTH, 1, BODY_WIDTH);
const wickGeometry = new THREE.BoxGeometry(0.04, 1, 0.04);
const upMaterial = new THREE.MeshStandardMaterial({
  color: UP,
  roughness: 0.35,
  metalness: 0.15,
  emissive: UP,
  emissiveIntensity: 0.45,
});
const downMaterial = new THREE.MeshStandardMaterial({
  color: DOWN,
  roughness: 0.35,
  metalness: 0.15,
  emissive: DOWN,
  emissiveIntensity: 0.45,
});
const wickMaterial = new THREE.MeshStandardMaterial({
  color: 0x6a7a8c,
  roughness: 0.6,
});

const chart = new THREE.Group();
scene.add(chart);

/** One candle: a body box plus a thin wick through it. */
function createCandle() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(bodyGeometry, upMaterial);
  const wick = new THREE.Mesh(wickGeometry, wickMaterial);
  group.add(body, wick);
  chart.add(group);
  return { group, body, wick };
}

const candles = Array.from({ length: CANDLES }, createCandle);
let price = 4.2;

/** Shapes one candle from a fresh random-walk step. */
function printCandle(candle, index) {
  const open = price;
  price = Math.max(0.6, price * (1 + (Math.random() - 0.5) * 0.085));
  const close = price;
  const top = Math.max(open, close) * (1 + Math.random() * 0.03);
  const bottom = Math.min(open, close) * (1 - Math.random() * 0.03);
  const height = Math.max(0.08, Math.abs(close - open));

  candle.body.material = close >= open ? upMaterial : downMaterial;
  candle.body.scale.y = height;
  candle.body.position.y = (open + close) / 2;
  candle.wick.scale.y = top - bottom;
  candle.wick.position.y = (top + bottom) / 2;
  candle.group.position.x = index * SPACING;
}

candles.forEach(printCandle);

// Recentre the chart so the newest candle sits right of the headline.
function layout() {
  chart.position.x = -((CANDLES - 1) * SPACING) / 2 - 1.2;
  chart.position.y = -3.4;
}
layout();

/** Shifts every candle one slot left and prints a new one on the right. */
function advance() {
  const recycled = candles.shift();
  candles.forEach((candle, i) => {
    candle.group.position.x = i * SPACING;
  });
  printCandle(recycled, CANDLES - 1);
  candles.push(recycled);
}

// --- dust particles -------------------------------------------------------
const dustCount = 420;
const dustPositions = new Float32Array(dustCount * 3);
for (let i = 0; i < dustCount; i++) {
  dustPositions[i * 3] = (Math.random() - 0.5) * 46;
  dustPositions[i * 3 + 1] = Math.random() * 18 - 4;
  dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 26;
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(dustPositions, 3),
);
const dust = new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({
    color: 0xf0b90b,
    size: 0.055,
    transparent: true,
    opacity: 0.45,
  }),
);
scene.add(dust);

// --- interaction ----------------------------------------------------------
const pointer = { x: 0, y: 0 };
window.addEventListener('pointermove', (event) => {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
});

let scrollRatio = 0;
window.addEventListener(
  'scroll',
  () => {
    const max = document.body.scrollHeight - window.innerHeight;
    scrollRatio = max > 0 ? window.scrollY / max : 0;
    // Past the hero the chart is only a backdrop: keep it out of the text.
    const past = Math.min(window.scrollY / (window.innerHeight * 0.7), 1);
    renderer.domElement.style.filter = past > 0 ? `opacity(${1 - past * 0.82})` : '';
  },
  { passive: true },
);

function resize() {
  const { innerWidth: w, innerHeight: h } = window;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layout();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
let sincePrint = 0;

function frame() {
  const dt = clock.getDelta();
  if (!reduceMotion) {
    sincePrint += dt;
    if (sincePrint >= PRINT_EVERY) {
      sincePrint -= PRINT_EVERY;
      advance();
    }
    dust.rotation.y += dt * 0.02;
  }

  // Parallax on the pointer, and pull the camera back as the page scrolls.
  camera.position.x += (pointer.x * 2.2 - camera.position.x) * 0.04;
  camera.position.y +=
    (3.4 - pointer.y * 1.2 + scrollRatio * 3 - camera.position.y) * 0.04;
  camera.position.z += (15.5 + scrollRatio * 9 - camera.position.z) * 0.04;
  camera.lookAt(0, 0.6 - scrollRatio * 1.5, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

frame();
