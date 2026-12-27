// Hero scene: an identity provider at the centre, clients and APIs orbiting it, and tokens
// travelling between them. Self-contained (three.js is vendored), no network, no assets.
import * as THREE from "../vendor/three.module.js";

const canvas = document.getElementById("scene");
const hero = document.querySelector(".hero");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
const BASE_Z = 9;
camera.position.set(0, 0, BASE_Z);
const world = new THREE.Group();
scene.add(world);

const INDIGO = 0x6c7dff;
const SKY = 0x8aa4ff;
const TEAL = 0x5eead4;

// --- lights
scene.add(new THREE.AmbientLight(0x8090ff, 0.55));
const coreLight = new THREE.PointLight(SKY, 38, 0, 2);
world.add(coreLight);
const rim = new THREE.DirectionalLight(TEAL, 0.9);
rim.position.set(-4, 3, 5);
scene.add(rim);

// --- the IdP: a faceted core inside a wireframe shell
const core = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.1, 1),
  new THREE.MeshStandardMaterial({ color: INDIGO, emissive: 0x2b3fd8, emissiveIntensity: 0.85, metalness: 0.35, roughness: 0.3, flatShading: true }),
);
const shell = new THREE.LineSegments(
  new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.55, 1)),
  new THREE.LineBasicMaterial({ color: SKY, transparent: true, opacity: 0.32 }),
);
world.add(core, shell);

// --- soft round sprite for tokens and dust, drawn once on a canvas
function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const dot = dotTexture();

// --- orbits: each has a client node and a comet trail of tokens
const ORBITS = [
  { radius: 2.7, tilt: [1.15, 0.2], speed: 0.32, color: SKY, node: new THREE.OctahedronGeometry(0.17) },
  { radius: 3.5, tilt: [-0.55, 0.9], speed: -0.22, color: TEAL, node: new THREE.BoxGeometry(0.22, 0.22, 0.22) },
  { radius: 4.3, tilt: [0.25, -0.7], speed: 0.15, color: 0xc4b5fd, node: new THREE.TetrahedronGeometry(0.2) },
];
const TRAIL = 22;
const orbits = ORBITS.map((o, index) => {
  const pivot = new THREE.Group();
  pivot.rotation.set(o.tilt[0], o.tilt[1], 0);
  const spin = new THREE.Group();
  pivot.add(spin);

  const path = new THREE.Mesh(
    new THREE.TorusGeometry(o.radius, 0.006, 6, 180),
    new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.28 }),
  );
  pivot.add(path);

  const node = new THREE.Mesh(o.node, new THREE.MeshStandardMaterial({ color: o.color, emissive: o.color, emissiveIntensity: 0.9, flatShading: true }));
  node.position.set(o.radius, 0, 0);
  spin.add(node);

  const positions = new Float32Array(TRAIL * 3);
  const colors = new Float32Array(TRAIL * 3);
  const tint = new THREE.Color(o.color);
  for (let i = 0; i < TRAIL; i += 1) {
    const angle = -i * 0.05; // the tail trails behind the node
    positions.set([Math.cos(angle) * o.radius, Math.sin(angle) * o.radius, 0], i * 3);
    const fade = (1 - i / TRAIL) ** 2;
    colors.set([tint.r * fade, tint.g * fade, tint.b * fade], i * 3);
  }
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  trailGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  spin.add(new THREE.Points(trailGeometry, new THREE.PointsMaterial({
    size: 0.2, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  })));

  spin.rotation.z = index * 2.1;
  world.add(pivot);
  return { spin, speed: o.speed, node };
});

// --- "token issued" pulses leaving the core
const pulses = [0, 0.5].map((offset) => {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.98, 1, 96),
    new THREE.MeshBasicMaterial({ color: SKY, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
  );
  world.add(mesh);
  return { mesh, offset };
});
const PULSE_SECONDS = 5;

// --- dust
const DUST = 900;
const dustPositions = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i += 1) {
  const r = 6 + Math.random() * 12;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  dustPositions.set([r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi)], i * 3);
}
const dustGeometry = new THREE.BufferGeometry();
dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  size: 0.07, map: dot, color: 0x7f8cff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
}));
scene.add(dust);

// --- layout: scene sits to the right of the headline on wide screens, above it on narrow ones
const NARROW_CENTRE = 132;
const NARROW_UNIT = 46; // px per scene unit
let baseY = 0;
function resize() {
  const { clientWidth: w, clientHeight: h } = hero;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const wide = innerWidth > 820; // same breakpoint as site.css
  const halfHeight = Math.tan((camera.fov * Math.PI) / 360) * BASE_Z;
  const halfWidth = halfHeight * camera.aspect;
  world.position.x = wide ? halfWidth * 0.6 : 0;
  // On phones the core sits NARROW_CENTRE px from the top, in the space the CSS keeps above the copy.
  baseY = wide ? 0 : halfHeight * (1 - (2 * NARROW_CENTRE) / h);
  world.position.y = baseY;
  // Phones: size in pixels, so a taller hero does not blow the scene up.
  world.scale.setScalar(wide ? Math.min(0.78, halfWidth * 0.131) : (NARROW_UNIT * 2 * halfHeight) / h);
  camera.updateProjectionMatrix();
  if (reduceMotion) renderer.render(scene, camera);
}
new ResizeObserver(resize).observe(hero);
resize();

// --- interaction: pointer parallax and scroll depth
const pointer = { x: 0, y: 0 };
addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const depth = Math.min(scrollY / Math.max(hero.clientHeight, 1), 1);

  core.rotation.y += dt * 0.35;
  core.rotation.x += dt * 0.12;
  shell.rotation.y -= dt * 0.18;
  core.scale.setScalar(1 + Math.sin(t * 1.6) * 0.025);
  orbits.forEach((o) => { o.spin.rotation.z += dt * o.speed; o.node.rotation.x += dt; o.node.rotation.y += dt * 0.7; });
  dust.rotation.y += dt * 0.02;

  pulses.forEach(({ mesh, offset }) => {
    const p = ((t / PULSE_SECONDS) + offset) % 1;
    mesh.scale.setScalar(1.6 + p * 6.5);
    mesh.material.opacity = (1 - p) ** 2 * 0.4;
  });

  world.rotation.y += (pointer.x * 0.35 - world.rotation.y) * 0.04;
  world.rotation.x += (pointer.y * 0.2 - world.rotation.x) * 0.04;
  camera.position.z = BASE_Z + depth * 4;
  world.position.y = baseY + depth * 1.4;
  canvas.style.opacity = String(1 - depth * 0.85);
  renderer.render(scene, camera);
}

// Only animate while the hero is on screen and the tab is visible.
if (!reduceMotion) {
  let onScreen = true;
  const sync = () => renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  sync();
} else {
  frame();
}
