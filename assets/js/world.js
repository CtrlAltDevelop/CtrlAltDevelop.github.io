/* The 3D side of the home page: one renderer, one camera, five stations on a long desk.
     home        a macropad: Ctrl, Alt, Develop, a small screen and a theme knob
     work        a record crate of project sites (or a wall of them)
     experience  a commit graph, one key per role
     about       a keyboard whose keys are the tools listed in the Stack tab
     contact     Enter
   app.js owns state and the DOM; this file only draws what it is told and reports clicks.
   Frames are rendered only while something moves. */
import * as THREE from 'three';
import { Pose, Spring, MONO, canvasTexture, fitFont, makeKey, roundedBox } from './parts.js';

const THEMES = {
  dark: { bg: '#12383B', case: '#0A2628', light: '#E2EAE6', mod: '#34787B', shadow: 0.62, env: 0.5, sun: 2.1, sky: 0.75 },
  light: { bg: '#C9D4D1', case: '#EDF1EE', light: '#FBFCFA', mod: '#2F6265', shadow: 0.34, env: 0.62, sun: 1.9, sky: 1.15 }
};
const ACCENT = '#FFB52E';
const X = { home: 0, work: 40, experience: 80, about: 120, contact: 160 };
const W = 3.2, H = 2.0;                 // a sleeve
const LIFT = 20;                        // how far a sleeve is pulled out of the crate
const FOV = 32;

export async function createWorld(canvas, hooks, opts) {
  const calm = opts.calm;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  try { await Promise.all([document.fonts.load(`700 64px ${MONO}`), document.fonts.load(`500 64px ${MONO}`)]); } catch (e) { /* fallback mono */ }

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#000', 14, 34);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);

  /* ---------- light ---------- */
  const envScene = new THREE.Scene();
  const panel = (c, k, w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
  };
  envScene.background = new THREE.Color('#5d6f6d');
  panel('#fff4dc', 9, 6, 3, -4, 6, 3); panel('#dff3ff', 4, 3, 6, 7, 3, -2); panel('#ffffff', 3, 8, 1.4, 0, 5, -7);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();

  const sky = new THREE.HemisphereLight('#ffffff', '#7f9a97', 1);
  const sun = new THREE.DirectionalLight('#fffaf2', 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(opts.small ? 1024 : 2048, opts.small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 34 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sky, sun, sun.target);

  const mats = {
    light: new THREE.MeshStandardMaterial({ roughness: 0.62 }),
    mod: new THREE.MeshStandardMaterial({ roughness: 0.58 }),
    accent: new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.5 }),
    case: new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.15 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c9d2cf', roughness: 0.3, metalness: 0.75, envMapIntensity: 2.4 })
  };
  const floorMat = new THREE.ShadowMaterial({ color: '#02100f' });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true;
  scene.add(floor);

  const groups = {};
  for (const k in X) { groups[k] = new THREE.Group(); groups[k].position.x = X[k]; scene.add(groups[k]); }
  const picks = { home: [], work: [], experience: [], about: [], contact: [] };
  const keys = [];                      // every pressable key: { key, station, rest }

  function addKey(station, spec, x, y, z, pick) {
    const key = makeKey(mats, spec);
    key.position.set(x, y, z);
    groups[station].add(key);
    const rec = { key, station, base: y, rest: 0, pick };
    key.userData.cap.userData.rec = rec;
    keys.push(rec);
    if (pick) picks[station].push(key.userData.cap);
    return rec;
  }
  function addCase(station, w, h, d, y = 0) {
    const m = new THREE.Mesh(roundedBox(w, h, d, 0.16, 4), mats.case);
    m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true;
    groups[station].add(m);
    return m;
  }

  /* ---------- home: the macropad ---------- */
  const named = {};
  addCase('home', 3.75, 0.5, 4.1);
  named.Control = addKey('home', { w: 1.62, d: 1.12, h: 0.7, label: 'Ctrl', sub: 'how I work', tone: 'mod', size: 0.36 }, -0.83, 0.42, 0.12, { view: 'approach' });
  named.Alt = addKey('home', { w: 1.62, d: 1.12, h: 0.7, label: 'Alt', sub: 'experience', tone: 'light', size: 0.36 }, 0.83, 0.42, 0.12, { view: 'experience' });
  named.d = addKey('home', { w: 3.28, d: 1.12, h: 0.7, label: 'Develop', sub: 'projects & packages', tone: 'accent', size: 0.36 }, 0, 0.42, 1.28, { view: 'work' });

  const bezel = new THREE.Mesh(roundedBox(2.2, 0.16, 0.96, 0.07, 3), new THREE.MeshStandardMaterial({ color: '#061314', roughness: 0.2, metalness: 0.3 }));
  bezel.position.set(-0.54, 0.54, -1.2); groups.home.add(bezel);
  const oledTex = canvasTexture(512, 208, () => {});
  const oled = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: oledTex, toneMapped: false }));
  oled.position.set(-0.54, 0.625, -1.2); groups.home.add(oled);

  const knob = new THREE.Group();
  const kBody = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.46, 0.5, 48), mats.steel);
  kBody.position.y = 0.25; kBody.castShadow = true;
  const kMark = new THREE.Mesh(roundedBox(0.07, 0.03, 0.26, 0.012, 2), mats.accent);
  kMark.position.set(0, 0.505, -0.24);
  knob.add(kBody, kMark); knob.position.set(1.2, 0.48, -1.2); groups.home.add(knob);
  kBody.userData.pick = { theme: true }; picks.home.push(kBody);
  const knobTurn = new Spring(0, 11);

  function drawOled(text, caret) {
    oledTex.redraw((x, w, h) => {
      x.fillStyle = '#04100F'; x.fillRect(0, 0, w, h);
      x.fillStyle = ACCENT; x.font = `500 26px ${MONO}`; x.fillText('~/ctrlaltdev', 22, 48);
      x.fillStyle = '#EAF0E8'; x.font = `700 38px ${MONO}`;
      const lines = ['']; for (const word of text.split(' ')) {
        const l = lines[lines.length - 1], n = l ? l + ' ' + word : word;
        if (x.measureText(n).width > w - 60 && l) lines.push(word); else lines[lines.length - 1] = n;
      }
      lines.slice(0, 2).forEach((l, i) => x.fillText(l, 22, 108 + i * 50));
      if (caret) { const i = Math.min(lines.length, 2) - 1; x.fillRect(28 + x.measureText(lines[i]).width, 76 + i * 50, 18, 38); }
    });
  }
  const ROLES = ['Flutter & Python', 'Trading & brokerage apps', 'Python backends for FinTech', 'Auth & money movement'];
  let role = 0, chars = ROLES[0].length, dir = -1, nextType = 0;
  drawOled(ROLES[0], true);
  function typeOled(now) {
    if (calm || now < nextType) return false;
    const full = ROLES[role];
    chars += dir;
    if (chars <= 0) { role = (role + 1) % ROLES.length; dir = 1; chars = 0; }
    nextType = now + (dir > 0 ? 65 : 28);
    if (dir > 0 && chars >= full.length) { dir = -1; nextType = now + 2600; }
    drawOled(ROLES[role].slice(0, Math.max(0, chars)), true);
    return true;
  }

  /* ---------- work: sleeves ---------- */
  const sleeveGeo = roundedBox(W, H, 0.05, 0.022, 2).translate(0, H / 2, 0);
  const coverGeo = new THREE.PlaneGeometry(W - 0.12, H - 0.12).translate(0, H / 2, 0.03);
  const tabGeo = {};
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const items = [];                    // everything ever added
  let list = [], cur = 0, layout = 'crate', opened = null, wallScroll = 0;

  const crate = new THREE.Group();
  {
    const side = roundedBox(0.09, 0.95, 7.4, 0.04, 2), end = roundedBox(W + 0.62, 0.62, 0.09, 0.04, 2), base = roundedBox(W + 0.62, 0.09, 7.4, 0.04, 2);
    for (const [g, x, y, z] of [[side, -W / 2 - 0.27, 0.5, -3.1], [side, W / 2 + 0.27, 0.5, -3.1], [end, 0, 0.34, 0.6], [base, 0, 0.05, -3.1]]) {
      const m = new THREE.Mesh(g, mats.mod); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; crate.add(m);
    }
    groups.work.add(crate);
  }
  const crateY = new Spring(0, 7);

  function fallbackCover(it) {
    return canvasTexture(960, 600, (x, w, h) => {
      x.fillStyle = '#0A2628'; x.fillRect(0, 0, w, h);
      x.fillStyle = it.color; x.fillRect(64, 64, 90, 12);
      x.fillStyle = '#EAF0E8'; fitFont(x, it.name, w - 128, 84); x.fillText(it.name, 64, h - 80);
    });
  }

  function addItem(data) {
    const it = { ...data, pose: new Pose({ x: 0, y: 0, z: -9, rx: 0, ry: 0, s: 1 }, 9), dim: new Spring(1, 9), hover: 0, state: 0 };
    const g = new THREE.Group();
    const body = new THREE.Mesh(sleeveGeo, mats.light);
    body.castShadow = body.receiveShadow = true;
    it.coverMat = new THREE.MeshBasicMaterial({ color: '#1d4a4d' });
    const cover = new THREE.Mesh(coverGeo, it.coverMat);
    const back = new THREE.Mesh(coverGeo, it.coverMat); back.rotation.y = Math.PI;
    // the index tab, with the project's real name
    const chars = it.name.length, tw = Math.min(2.1, 0.34 + chars * 0.088);
    const key = tw.toFixed(2);
    tabGeo[key] ??= [roundedBox(tw, 0.34, 0.05, 0.022, 2), new THREE.PlaneGeometry(tw - 0.06, 0.2)];
    const tab = new THREE.Mesh(tabGeo[key][0], mats.light);
    tab.castShadow = true;
    const label = new THREE.Mesh(tabGeo[key][1], new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false,
      map: canvasTexture(Math.round((tw - 0.06) * 260), 52, (x, w, h) => {
        x.fillStyle = it.color; x.beginPath(); x.arc(20, h / 2, 10, 0, 7); x.fill();
        x.strokeStyle = 'rgba(14,45,47,.35)'; x.lineWidth = 2; x.stroke();
        x.fillStyle = '#0E2D2F'; x.textBaseline = 'middle'; fitFont(x, it.name, w - 50, 36); x.fillText(it.name, 42, h / 2 + 2);
      })
    }));
    it.tab = new THREE.Group(); it.tab.add(tab, label);
    label.position.set(0, 0.045, 0.0262);
    it.tab.position.set(0, H + 0.08, 0);
    it.tw = tw;
    g.add(body, cover, back, it.tab);
    body.userData.pick = { item: it }; tab.userData.pick = { item: it };
    picks.work.push(body, tab);
    it.group = g; it.body = body;
    groups.work.add(g);
    items.push(it);
    return it;
  }

  function loadCover(it) {
    if (it.state) return;
    it.state = 1;
    const use = (t) => { it.coverMat.map = t; it.coverMat.needsUpdate = true; it.state = 2; wake(); };
    if (!it.cover) return use(fallbackCover(it));
    loader.load(it.cover, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; use(t); }, undefined, () => use(fallbackCover(it)));
  }

  /* the record inside the open sleeve, labelled with the project's main language */
  const discTex = canvasTexture(1024, 1024, () => {});
  const disc = new THREE.Group();
  {
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.9, 96), new THREE.MeshStandardMaterial({ map: discTex, roughness: 0.34, metalness: 0.25 }));
    top.position.z = 0.008;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.015, 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0c1111', roughness: 0.4 }));
    disc.add(rim, top); disc.position.set(0, H / 2, 0); disc.visible = false;
  }
  const discX = new Spring(0, 6);
  function pressDisc(it) {
    discTex.redraw((x, w) => {
      const c = w / 2;
      x.fillStyle = '#121919'; x.fillRect(0, 0, w, w);
      for (let r = 190; r < 505; r += 5) { x.strokeStyle = `rgba(210,235,230,${0.05 + 0.09 * Math.abs(Math.sin(r * 1.7))})`; x.lineWidth = 1.6; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); }
      x.fillStyle = it.color; x.beginPath(); x.arc(c, c, 176, 0, 7); x.fill();
      x.fillStyle = '#0E2D2F'; x.textAlign = 'center';
      fitFont(x, it.lang, 270, 52); x.fillText(it.lang, c, c - 60);
      fitFont(x, it.name, 270, 34, 500); x.fillText(it.name, c, c + 84);
      x.fillStyle = '#121919'; x.beginPath(); x.arc(c, c, 16, 0, 7); x.fill();
      x.textAlign = 'left';
    });
    it.group.add(disc); disc.visible = true; discX.snap(0); discX.t = 1.94;
  }

  function wallCols() { return aspect < 0.8 ? 3 : aspect < 1.25 ? 5 : Math.max(5, Math.ceil(Math.sqrt(list.length * 1.35))); }
  function wallRows() { return Math.ceil(list.length / wallCols()); }

  function arrange() {
    const on = new Set(list);
    for (const it of items) {
      const i = list.indexOf(it);
      if (!on.has(it)) { it.pose.to({ y: -4, s: 0.6 }); it.far = true; continue; }
      it.far = false;
      if (it === opened) {
        it.pose.speed(4.6);
        it.pose.to({ x: 0, y: LIFT - H / 2, z: 0, rx: 0, ry: 0.26, s: 1 }); it.dim.t = 1; loadCover(it);
        continue;
      }
      it.pose.speed(opened || it.wasOpen ? 5 : 9); it.wasOpen = false;
      if (layout === 'wall') {
        const cols = wallCols(), c = i % cols, r = Math.floor(i / cols), R = 24, a = (c - (Math.min(cols, list.length) - 1) / 2) * 3.55 / R;
        const hot = it.hover;
        it.pose.to({ x: Math.sin(a) * (R - hot * 0.7), y: 0.35 + (wallRows() - 1 - r) * 2.6, z: R - Math.cos(a) * (R - hot * 0.7), rx: 0, ry: -a, s: 1 });
        it.dim.t = 1; it.tab.position.x = (it.tw - W) / 2 + 0.05; loadCover(it);
      } else {
        const d = i - cur;
        const span = W - it.tw; it.tab.position.x = -span / 2 + span * [0.03, 0.5, 0.97][i % 3];
        if (d >= 0) {
          it.pose.to({ x: 0, y: d ? 0.12 + it.hover * 0.24 : 0.34, z: d ? -0.42 - d * 0.4 : 0.02, rx: d ? -0.2 : -0.1, ry: 0, s: 1 });
          it.dim.t = d ? Math.max(0.4, 0.74 - d * 0.03) : 1;
          if (d < 12) loadCover(it);
        } else {
          it.pose.to({ x: 0, y: 0.7 + 0.055 * Math.max(-3, d + 1), z: 0.76, rx: 1.42, ry: 0, s: 1 });
          it.dim.t = 0.42; if (d > -4) loadCover(it);
        }
        it.hide = d > (aspect < 0.9 ? 10 : 14) || d < -5;
      }
    }
    crateY.t = layout === 'wall' ? -3 : 0;
    wake();
  }

  /* ---------- experience: a commit graph ---------- */
  const jobs = opts.jobs.map((j, i) => ({ ...j, lane: j.side ? 1 : 0, z: -i * 2.3 }));
  {
    const g = groups.experience, last = jobs.length - 1;
    const tube = (pts, mat) => {
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), 60, 0.075, 10), mat);
      m.castShadow = true; g.add(m);
    };
    tube([[0, 0.12, 2.6], [0, 0.12, jobs[last].z / 2], [0, 0.12, jobs[last].z - 0.6]], mats.light);
    const nodeGeo = new THREE.CylinderGeometry(0.3, 0.34, 0.26, 40);
    jobs.forEach((j, i) => {
      const lx = j.lane * 0.95;
      if (j.lane) tube([[0, 0.12, j.z + 1.35], [0.15, 0.12, j.z + 0.95], [lx, 0.12, j.z + 0.3], [lx, 0.12, j.z - 0.3], [0.15, 0.12, j.z - 0.95], [0, 0.12, j.z - 1.35]], mats.accent);
      j.node = new THREE.Mesh(nodeGeo, mats.light); j.node.position.set(lx, 0.14, j.z); j.node.castShadow = true; g.add(j.node);
      j.rec = addKey('experience', { w: 2.7, d: 1.25, h: 0.62, label: j.org, sub: j.date, tone: 'light', size: 0.36 }, lx + 2.0, 0.02, j.z, { job: i });
    });
  }
  let step = 0;

  /* ---------- about: the tools as a keyboard ---------- */
  const cats = [];
  {
    const U = 0.98, TOTAL = 9.2, rows = opts.stack.slice(0, 5);
    addCase('about', TOTAL + 0.5, 0.42, rows.length * U + 0.5);
    rows.forEach((row, r) => {
      const raw = row.map((t) => 0.7 + t.length * 0.11), k = TOTAL / raw.reduce((a, b) => a + b, 0);
      let x = -TOTAL / 2;
      cats.push(row.map((t, i) => {
        const w = raw[i] * k, tone = (i + r) % 7 === 3 ? 'mod' : (r === 2 && i === row.length - 1) ? 'accent' : 'light';
        const rec = addKey('about', { w: w - 0.06, d: U - 0.06, h: 0.56, label: t, tone, size: 0.24 }, x + w / 2, 0.34, (r - (rows.length - 1) / 2) * U, { cat: r });
        x += w;
        return rec;
      }));
    });
  }

  /* ---------- contact: Enter ---------- */
  addCase('contact', 4.4, 0.5, 2.95);
  addKey('contact', { w: 1.2, d: 1.12, h: 0.7, label: '{', tone: 'light', size: 0.44 }, -1.42, 0.42, -0.6);
  addKey('contact', { w: 1.2, d: 1.12, h: 0.7, label: '}', tone: 'light', size: 0.44 }, -0.18, 0.42, -0.6);
  addKey('contact', { w: 1.52, d: 1.12, h: 0.7, label: 'Esc', tone: 'mod', size: 0.32 }, 1.24, 0.42, -0.6, { view: 'home' });
  named.Enter = addKey('contact', { w: 4.02, d: 1.12, h: 0.7, label: 'Enter', sub: 'contact@ctrlaltdev.me', tone: 'accent', size: 0.38 }, 0, 0.42, 0.56, { mail: true });

  /* ---------- camera ---------- */
  let vw = 1, vh = 1, aspect = 1, view = 'home';
  const cam = new Pose({ tx: 0, ty: 0.4, tz: 0, dx: 6, dy: 9, dz: 9, ox: 0, oy: 0 }, 4.6);
  const point = { x: new Spring(0, 5), y: new Spring(0, 5) };

  // t: target, d: direction to the camera, s: subject size, r: the free part of the screen [cx, cy, w, h]
  // in portrait the words sit at the bottom, so the scene gets whatever is left above them,
  // and leaves the frame when that is too little to see
  function above(top) {
    const a = 66 / vh, b = top / vh;
    return b - a < 0.11 ? [0.5, -0.6, 0.6, 0.2] : [0.5, (a + b) / 2, 0.84, (b - a) * 0.96];
  }
  function shot() {
    const tall = aspect < 0.9, x = X[view];
    if (view === 'work' && opened) return { t: [x + 0.62, LIFT, 0], d: [0, 0.04, 1], s: [4.9, 2.5], r: tall ? [0.5, 0.25, 0.94, 0.3] : [0.31, 0.52, 0.54, 0.7] };
    if (view === 'work' && layout === 'wall') {
      const cols = Math.min(wallCols(), list.length), rows = wallRows(), seen = tall ? Math.min(rows, 5) : rows;
      const max = Math.max(0, rows - seen); wallScroll = Math.max(0, Math.min(max, wallScroll));
      return { t: [x, 0.35 + (rows - 1 - wallScroll) * 2.6 + H - (seen * 2.6) / 2 + 0.25, 0], d: [0, 0.03, 1], s: [cols * 3.55, seen * 2.6], r: tall ? [0.5, 0.52, 0.94, 0.66] : [0.5, 0.56, 0.9, 0.74] };
    }
    if (view === 'work') return { t: [x, 1.05, 0], d: [tall ? 0.1 : -0.34, 0.5, 1], s: tall ? [4.2, 3.9] : [4.6, 4.5], r: tall ? [0.5, 0.48, 0.9, 0.42] : [0.64, 0.53, 0.62, 0.76] };
    if (view === 'experience') return { t: [x + 1.7, 0.2, jobs[step].z - 0.9], d: [-0.42, 0.95, 1], s: [5.2, 4.6], r: tall ? [0.5, 0.24, 0.9, 0.3] : [0.27, 0.54, 0.48, 0.74] };
    if (view === 'about') return { t: [x, 0.3, 0], d: [-0.22, 1.25, 1], s: [11.4, 6.6], r: tall ? [0.5, 0.21, 0.94, 0.26] : [0.27, 0.53, 0.49, 0.7] };
    if (view === 'contact') return { t: [x, 0.5, 0], d: [-0.5, 1.05, 1], s: [5, 3.7], r: tall ? above(opts.textTop('contact')) : [0.71, 0.52, 0.46, 0.66] };
    return { t: [x, 0.45, 0], d: [-0.55, 1.15, 1], s: [4.9, 4.9], r: tall ? above(opts.textTop('home')) : [0.71, 0.53, 0.5, 0.82] };
  }
  function aim() {
    const s = shot(), tan = Math.tan(FOV * Math.PI / 360), l = Math.hypot(...s.d);
    const dist = Math.max(s.s[1] / (s.r[3] * 2 * tan), s.s[0] / (s.r[2] * 2 * tan * aspect));
    cam.to({ tx: s.t[0], ty: s.t[1], tz: s.t[2], dx: s.d[0] / l * dist, dy: s.d[1] / l * dist, dz: s.d[2] / l * dist, ox: 0.5 - s.r[0], oy: 0.5 - s.r[1] });
    wake();
  }

  function resize() {
    vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight; aspect = vw / vh;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, opts.small ? 1.75 : 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = aspect;
    arrange(); aim(); cam.snap(); wake();
  }

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hot = null;
  function hit(cx, cy) {
    const b = canvas.getBoundingClientRect();
    ndc.set((cx - b.left) / b.width * 2 - 1, -((cy - b.top) / b.height * 2 - 1));
    ray.setFromCamera(ndc, camera);
    const pool = picks[view].filter((m) => (m.userData.pick ? !m.userData.pick.item || !m.userData.pick.item.far && m.parent.visible : true));
    const h = ray.intersectObjects(pool, false)[0];
    return h ? h.object : null;
  }
  function setHot(o) {
    if (o === hot) return;
    const was = hot && hot.userData.pick && hot.userData.pick.item, is = o && o.userData.pick && o.userData.pick.item;
    if (was) was.hover = 0;
    if (is) is.hover = 1;
    hot = o;
    if (was || is) arrange();
    canvas.style.cursor = o ? 'pointer' : '';
    hooks.hover && hooks.hover(is || null);
    wake();
  }
  function press(rec, done) {
    rec.down = true; wake();
    setTimeout(() => { rec.down = false; wake(); if (done) done(); }, calm ? 0 : 150);
  }
  function tap(cx, cy) {
    const o = hit(cx, cy);
    if (!o) return hooks.pick({ empty: true });
    if (o.userData.rec) return press(o.userData.rec, () => hooks.pick(o.userData.rec.pick));
    hooks.pick(o.userData.pick);
  }

  /* ---------- frame ---------- */
  let raf = 0, last = 0, timer = 0, prev = 'home', settledAt = 0;
  function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    let on = false;
    const st = (s) => { if (calm) { s.snap(); return; } if (s.step(dt)) on = true; };

    if (calm) cam.snap(); else if (cam.step(dt)) on = true;
    st(point.x); st(point.y); st(knobTurn); st(crateY);

    for (const r of keys) {
      if (r.station !== view && r.station !== prev) continue;
      const s = r.key.userData.y;
      s.t = r.rest + (r.down ? -0.26 : hot === r.key.userData.cap ? -0.07 : 0);
      st(s); r.key.position.y = r.base + s.v;
    }
    knob.rotation.y = knobTurn.v;
    crate.position.y = crateY.v; crate.visible = crateY.v > -2.8;

    if (view === 'work' || prev === 'work') {
      for (const it of items) {
        if (calm) { it.pose.snap(); it.dim.snap(); } else { if (it.pose.step(dt)) on = true; if (it.dim.step(dt)) on = true; }
        const p = it.pose, g = it.group;
        g.visible = !(it.far && p.y.v < -2.5) && !(layout === 'crate' && it.hide && it !== opened);
        if (!g.visible) continue;
        const open = it === opened;
        g.position.set(p.x.v, p.y.v, p.z.v);
        g.rotation.set(p.rx.v + (open ? point.y.v * 0.12 : 0), p.ry.v + (open ? point.x.v * 0.22 : 0), 0);
        g.scale.setScalar(p.s.v);
        if (it.state === 2) it.coverMat.color.setScalar(it.dim.v);
      }
      if (opened) {
        st(discX);
        disc.position.x = discX.v;
        if (!calm) { disc.rotation.z -= dt * 0.9; on = true; }
      }
    }

    // floor and sun follow the camera target, so shadows stay sharp wherever we are
    floor.position.set(cam.tx.v, 0, cam.tz.v);
    sun.target.position.set(cam.tx.v, Math.max(0, cam.ty.v - 1), cam.tz.v);
    sun.position.copy(sun.target.position).add(new THREE.Vector3(-5.5, 12, 6.5));

    const live = Math.abs(cam.tx.v - X[view]) > 12 || cam.tx.d > 6;
    for (const k in groups) groups[k].visible = k === view || (k === prev && live);
    if (!live && !on) prev = view;

    const len = Math.hypot(cam.dx.v, cam.dy.v, cam.dz.v), px = point.x.v * len * 0.05, py = point.y.v * len * 0.03;
    camera.position.set(cam.tx.v + cam.dx.v + px, cam.ty.v + cam.dy.v + py, cam.tz.v + cam.dz.v);
    camera.lookAt(cam.tx.v, cam.ty.v, cam.tz.v);
    camera.setViewOffset(vw, vh, cam.ox.v * vw, cam.oy.v * vh, vw, vh);
    camera.near = len * 0.3; camera.far = len + 60;       // a tight range keeps covers from flickering on the wall
    camera.updateProjectionMatrix();
    scene.fog.near = len + 4; scene.fog.far = len + (view === 'work' && layout === 'crate' ? 11 : 22);

    if (view === 'home') typeOled(now);
    renderer.render(scene, camera);
    if (on) { raf = requestAnimationFrame(frame); settledAt = now; }
    else if (view === 'home' && !calm) { clearTimeout(timer); timer = setTimeout(wake, Math.max(16, nextType - now)); }
  }

  function theme(name) {
    const t = THEMES[name];
    scene.fog.color.set(t.bg);
    for (const k of ['case', 'light', 'mod']) mats[k].color.set(t[k]);
    floorMat.opacity = t.shadow; sun.intensity = t.sun; sky.intensity = t.sky; scene.environmentIntensity = t.env;
    knobTurn.t = name === 'light' ? 2.2 : -0.6;
    wake();
  }

  opts.items.forEach(addItem);
  list = items.slice();
  theme(opts.theme); knobTurn.snap();
  new ResizeObserver(resize).observe(canvas);
  resize();
  for (const it of items) it.pose.snap();
  document.addEventListener('visibilitychange', wake);
  // compile and upload before the canvas is revealed, so the first flight does not stutter
  for (const k in groups) groups[k].visible = true;
  renderer.compile(scene, camera);

  return {
    theme, tap, hit, wake,
    add: addItem,
    show(v) { if (v !== view) { prev = view; view = v; setHot(null); } aim(); },
    list(next, i) { list = next.map((d) => items.find((it) => it.slug === d.slug)).filter(Boolean); cur = i; wallScroll = 0; arrange(); aim(); },
    flick(i) { cur = i; arrange(); },
    layout(l, i) { layout = l === 'wall' ? 'wall' : 'crate'; cur = i; arrange(); aim(); },
    open(d) {
      const it = d && items.find((x) => x.slug === d.slug);
      if (opened && opened !== it) opened.wasOpen = true;
      opened = it || null; disc.visible = false;
      if (it) { it.group.visible = true; pressDisc(it); }
      arrange(); aim();
    },
    scrollWall(rows) { wallScroll += rows; aim(); },
    job(i) { step = i; jobs.forEach((j, k) => { j.node.material = k === i ? mats.accent : mats.light; j.rec.key.userData.cap.material = k === i ? mats.accent : mats.light; }); aim(); },
    cat(c) { cats.forEach((row, r) => row.forEach((k) => { k.rest = c == null ? 0 : r === c ? 0.16 : -0.2; })); wake(); },
    press(name) { if (named[name]) press(named[name]); },
    hold(name, down) { if (named[name] && named[name].down !== down) { named[name].down = down; wake(); } },
    pointer(cx, cy) { point.x.t = cx / vw * 2 - 1; point.y.t = 1 - cy / vh * 2; setHot(hit(cx, cy)); wake(); },
    leave() { point.x.t = point.y.t = 0; setHot(null); }
  };
}
