/* 3D bar chart of pub.dev downloads (last 30 days) for the Dart packages on the page.
   Loads only when the figure scrolls into view; falls back to a plain list. */
import * as THREE from 'three';

const fig = document.getElementById('pubbars');
if (fig && 'IntersectionObserver' in window && !document.documentElement.classList.contains('calm')) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    run().catch(() => fig.remove());
  }, { rootMargin: '200px' });
  fig.hidden = false;
  io.observe(fig);
}

const CACHE_KEY = 'pubbars-v1';
const TTL = 6 * 3600 * 1000;

async function load(names) {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (c && Date.now() - c.t < TTL) return c.rows;
  } catch (_) { /* no storage */ }
  const rows = (await Promise.all(names.map((name) =>
    fetch('https://pub.dev/api/packages/' + name + '/score')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j ? { name, n: j.downloadCount30Days || 0, likes: j.likeCount || 0 } : null))
      .catch(() => null)
  ))).filter(Boolean).sort((a, b) => b.n - a.n);
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), rows })); } catch (_) { /* no storage */ }
  return rows;
}

async function run() {
  const names = [...new Set([...document.querySelectorAll('#open-source a[href^="https://pub.dev/packages/"]')]
    .map((a) => a.getAttribute('href').split('/').pop()))];
  const rows = await load(names);
  if (rows.length < 3) throw new Error('no data');

  const canvas = fig.querySelector('canvas');
  const tip = fig.querySelector('.pubbars__tip');
  const list = fig.querySelector('.sr-only');
  list.innerHTML = rows.map((r) => '<li>' + r.name + ': ' + r.n + ' downloads in 30 days, ' + r.likes + ' likes</li>').join('');

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  const group = new THREE.Group();
  scene.add(group);

  const max = Math.log10(rows[0].n + 10);
  const step = 0.62;
  const bars = rows.map((r, i) => {
    const h = 0.25 + (Math.log10(r.n + 10) / max) * 3.2;
    const mat = new THREE.MeshBasicMaterial({ color: 0x7c9aff, transparent: true, opacity: 0.55 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), mat);
    mesh.position.set((i - (rows.length - 1) / 2) * step, h / 2 - 1.5, 0);
    mesh.userData = r;
    mesh.scale.y = 0.001;
    mesh.position.y = -1.5;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: 0xe9edf5, transparent: true, opacity: 0.5 }));
    mesh.add(edges);
    group.add(mesh);
    return { mesh, h, y: h / 2 - 1.5 };
  });
  const base = new THREE.GridHelper(rows.length * step + 1, rows.length + 1, 0x646d80, 0x2a3040);
  base.position.y = -1.5;
  group.add(base);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 1.4, Math.max(7, rows.length * 0.6));
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize, { passive: true });

  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2(9, 9);
  let hover = null;
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    tip.style.left = (e.clientX - r.left) + 'px';
    tip.style.top = (e.clientY - r.top) + 'px';
  });
  canvas.addEventListener('pointerleave', () => { ptr.set(9, 9); });

  const t0 = performance.now();
  let raf = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const k = Math.min(1, (now - t0) / 1100);
    const ease = 1 - Math.pow(1 - k, 3);
    bars.forEach((b, i) => {
      const local = Math.min(1, Math.max(0, ease * 1.4 - i * 0.03));
      b.mesh.scale.y = Math.max(0.001, local);
      b.mesh.position.y = -1.5 + (b.h * local) / 2;
    });
    group.rotation.y = Math.sin(now * 0.0004) * 0.35;
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(bars.map((b) => b.mesh))[0];
    const next = hit ? hit.object : null;
    if (next !== hover) {
      if (hover) hover.material.opacity = 0.55;
      hover = next;
      if (hover) hover.material.opacity = 0.95;
      tip.hidden = !hover;
      if (hover) tip.textContent = hover.userData.name + ' · ' + hover.userData.n.toLocaleString('en') + ' downloads / 30d · ' + hover.userData.likes + ' likes';
    }
    renderer.render(scene, camera);
  }
  const vis = new IntersectionObserver((e) => {
    if (e[0].isIntersecting && !raf) raf = requestAnimationFrame(frame);
    else if (!e[0].isIntersecting && raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  vis.observe(canvas);
  fig.classList.add('is-live');
}
