/* Inside a building: the cabin of its lift (cabins.js), the hall of the exchange (city-exchange.js), and the wall of a floor. All are one flat wall seen straight on, like the walls of the
   room; the words and pictures hang on it as ordinary HTML (floor.js). Each building has its own wall (look in towers.js).
   city.js moves the camera and the owner. */
import * as THREE from './vendor/three.module.min.js';
import { furnishCabin } from './cabins.js?v=3';
import { exchangeHall } from './city-exchange.js?v=1';
import { createGlow } from './city-weather.js?v=2';
import { createPower } from './city-power.js?v=1';
import { paintFont } from './i18n.js?v=1';

export const WALL = -0.7;      // where the wall stands; he walks in front of it

export function buildInside({ light, look, tint, small }) {
  const css = getComputedStyle(document.documentElement), c = (n) => css.getPropertyValue('--s-' + n).trim(), mixed = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const scene = new THREE.Scene(), lift = new THREE.Group(), floor = new THREE.Group(), bay = new THREE.Group(), moving = []; scene.add(lift, floor); floor.add(bay);
  const tones = new THREE.DataTexture(new Uint8Array([176, 176, 212, 255]), 4, 1, THREE.RedFormat); tones.minFilter = tones.magFilter = THREE.NearestFilter; tones.needsUpdate = true;
  scene.add(new THREE.AmbientLight('#FFFFFF', 0.35)); const sun = new THREE.DirectionalLight('#FFFFFF', 2.75); sun.position.set(-0.35, 1, 0.8); scene.add(sun);
  const mat = (color, both) => new THREE.MeshToonMaterial({ color, gradientMap: tones, side: both ? THREE.DoubleSide : THREE.FrontSide }), plain = (color, more) => new THREE.MeshBasicMaterial({ color, ...more });
  const put = (geometry, m, parent, x = 0, y = 0, z = 0) => { const n = new THREE.Mesh(geometry, typeof m === 'string' ? mat(m) : m); n.position.set(x, y, z); parent.add(n); return n; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball = (r) => new THREE.SphereGeometry(r, 16, 12);
  const drawn = (w, h, draw, px = 1024) => { const n = document.createElement('canvas'); n.width = px; n.height = Math.round(px * h / w); draw(n.getContext('2d'), n.width, n.height); const t = new THREE.CanvasTexture(n); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const T = c(tint), W = 16, H = 3.6, Z = WALL, dark = c('black');

  /* ---------- the four walls: [the wall, the floor under it] ---------- */
  const tiled = (w, h, draw, px) => { const map = drawn(w, h, draw, px); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(W / w, H / h); return plain('#FFFFFF', { map }); };
  const WALLS = {
    glass() {      // a studio high up: the city behind large panes
      const m = tiled(8, H, (g, w, h) => {
        const r = g.createLinearGradient(0, 0, 0, h); (light ? ['#A9B8DE', '#D9D3E8', '#F6E6D2'] : ['#0D0B1F', '#1E1B40', '#3A3163']).forEach((n, i) => r.addColorStop(i / 2, n)); g.fillStyle = r; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 22; i++) { const x = i * w / 22, t = h * (0.42 + (i * 37 % 17) / 44); g.fillStyle = light ? (i % 2 ? '#BDB5D6' : '#A29ABF') : i % 2 ? '#1C1938' : '#25214A'; g.fillRect(x, t, w / 22 + 1, h); for (let k = 0; k < 24; k++) if ((k * 7 + i * 3) % 5 < 2) { g.fillStyle = light ? '#ECE8F8' : '#E0B08C'; g.fillRect(x + 6 + k % 3 * 12, t + 9 + Math.floor(k / 3) * 15, 5, 7); } }
        g.fillStyle = light ? c('furn-l') : c('furn'); for (let i = 0; i <= 4; i++) g.fillRect(i * w / 4 - 5, 0, 10, h); g.fillRect(0, h * 0.24, w, 7); g.fillRect(0, h * 0.86, w, h * 0.14);
      });
      const wing = new THREE.Group(); floor.add(wing); moving.push((t, x) => { wing.position.set(x + 0.55 + Math.sin(t * 0.7) * 0.1, 2.5 + Math.sin(t * 1.3) * 0.05, Z + 0.2); wing.rotation.z = Math.sin(t * 0.7) * 0.15; }); const s = new THREE.Shape(); s.moveTo(0.2, 0); s.lineTo(-0.18, 0.1); s.lineTo(-0.1, 0); s.lineTo(-0.16, -0.08); put(new THREE.ShapeGeometry(s), plain(c('cyan'), { side: THREE.DoubleSide }), wing);
      return [m, c('floor')];
    },
    racks() {      // a machine room: cabinets full of small lamps
      const m = tiled(4, H, (g, w, h) => { g.fillStyle = light ? c('furn') : c('screen'); g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = i * w / 4; g.fillStyle = light ? c('furn-d') : c('furn-d'); g.fillRect(x + 8, h * 0.05, w / 4 - 16, h * 0.9); for (let k = 0; k < 20; k++) { const y = h * (0.07 + k * 0.0435); g.fillStyle = light ? c('furn-l') : c('glass'); g.fillRect(x + 20, y, w / 4 - 40, h * 0.033); g.fillStyle = dark; for (let v = 0; v < 7; v++) g.fillRect(x + 32 + v * 14, y + h * 0.011, 9, h * 0.011); } } });
      const n = 260, leds = new THREE.InstancedMesh(new THREE.CircleGeometry(0.016, 8), plain('#FFFFFF'), n), at = new THREE.Matrix4(), on = ['cyan', 'yellow', 'coral', 'cactus'].map((k) => new THREE.Color(c(k))), off = new THREE.Color(dark); for (let i = 0; i < n; i++) { leds.setMatrixAt(i, at.makeTranslation(-7.8 + (i % 52) * 0.305, 0.52 + Math.floor(i / 52) * 0.63, Z + 0.01)); leds.setColorAt(i, off); } floor.add(leds);
      let beat = -1; moving.push((t) => { const b = Math.floor(t * 4); if (b === beat) return; beat = b; for (let i = 0; i < n; i++) leds.setColorAt(i, (i * 7 + b * (i % 3 + 1)) % 5 < 3 ? on[i % 4] : off); leds.instanceColor.needsUpdate = true; });
      for (const [y, n2] of [[3.05, 'coral'], [2.95, 'cyan'], [2.85, 'yellow']]) put(rod(0.03, 0.03, W, 8).rotateZ(Math.PI / 2), c(n2), floor, 0, y, Z + 0.14); return [m, c('furn-d')];
    },
    works() {      // a workshop: bricks, and a pipe along the ceiling
      const wall = mixed(c('coral-d'), c('violet'), light ? 0.3 : 0.6), m = tiled(2, 1.2, (g, w, h) => { g.fillStyle = mixed(wall, dark, 0.28); g.fillRect(0, 0, w, h); for (let r = 0; r < 10; r++) for (let k = -1; k < 8; k++) { g.fillStyle = mixed(wall, (r * 3 + k * 5) % 4 ? dark : '#FFFFFF', (r * 7 + k * 3 + 9) % 5 * 0.022); g.fillRect(k * w / 7 + r % 2 * w / 14 + 3, r * h / 10 + 3, w / 7 - 6, h / 10 - 6); } });
      put(rod(0.09, 0.09, W, 16).rotateZ(Math.PI / 2), c('lav'), floor, 0, 2.92, Z + 0.2); for (let x = -7; x < 8; x += 2) put(rod(0.12, 0.12, 0.08, 16).rotateZ(Math.PI / 2), c('yellow'), floor, x, 2.92, Z + 0.2);
      const wheel = put(new THREE.TorusGeometry(0.13, 0.02, 8, 20), c('coral'), floor, 0, 2.92, Z + 0.36); moving.push((t, x) => { wheel.position.x = x + 0.62; wheel.rotation.z = t * 0.6; }); return [m, c('furn-d')];
    },
    house() {      // a wooden room with a string of lights
      const wall = mixed(c('honey'), c('furn'), light ? 0.15 : 0.55), m = tiled(2.4, H, (g, w, h) => { for (let i = 0; i < 9; i++) { g.fillStyle = mixed(wall, i % 2 ? dark : '#FFFFFF', 0.03 + i * 5 % 4 * 0.02); g.fillRect(i * w / 9, 0, w / 9 + 1, h); g.fillStyle = mixed(wall, dark, 0.3); g.fillRect(i * w / 9, 0, 3, h); } });
      const bulbs = []; for (let i = 0; i < 40; i++) bulbs.push(put(ball(0.03), plain(c(['yellow', 'coral', 'cyan', 'peach'][i % 4])), floor, -8 + i * 0.41, 2.86 - Math.abs(Math.sin(i * Math.PI / 5)) * 0.14, Z + 0.1)); moving.push((t) => bulbs.forEach((n, i) => n.scale.setScalar(0.85 + 0.35 * Math.sin(t * 2.2 + i * 1.7)))); return [m, mixed(c('honey'), dark, light ? 0.25 : 0.6)];
    }
  };
  if (WALLS[look]) { const [wall, ground] = WALLS[look](); put(new THREE.PlaneGeometry(W, H), wall, floor, 0, H / 2, Z); put(new THREE.PlaneGeometry(W, 24).rotateX(-Math.PI / 2), plain(ground), floor, 0, 0, Z + 12); put(box(W, 0.09, 0.03), plain(mixed(ground, dark, 0.35)), floor, 0, 0.045, Z + 0.02); }

  /* the doors of the lift he came with, and a mat */
  put(box(1.14, 2.14, 0.06), dark, bay, 0, 1.07, Z + 0.03); for (const x of [-0.25, 0.25]) put(box(0.485, 2, 0.02), mixed(c('furn-l'), T, 0.3), bay, x, 1, Z + 0.07); put(box(0.54, 0.19, 0.05), dark, bay, 0, 2.3, Z + 0.03); const sign = plain('#FFFFFF'), plate = put(new THREE.PlaneGeometry(0.48, 0.14), sign, bay, 0, 2.3, Z + 0.06);
  put(new THREE.PlaneGeometry(1.1, 0.6).rotateX(-Math.PI / 2), plain(mixed(T, dark, 0.45)), bay, 0, 0.008, Z + 0.55);

  /* ---------- the cabin, or the phone box (cabins.js) ---------- */
  const near = new THREE.Group(), live = []; lift.add(near);
  const hall = look === 'exchange', ground2 = (hall ? exchangeHall : (kit) => furnishCabin(look, kit))({ THREE, c, light, put, box, rod, ball, plain, mixed, drawn: (w, h, draw, px) => plain('#FFFFFF', { map: drawn(w, h, draw, px) }), tiled, T, W, H, Z, dark, lift, near, moving: live, small, glow: hall && createGlow() });
  put(new THREE.PlaneGeometry(40, 24).rotateX(-Math.PI / 2), plain(ground2, { userData: { power: 'wall' } }), lift, 0, 0, look === 'booth' ? 8.6 : Z + 12);
  const power = hall && createPower({ light, edges: Array.from({ length: 9 }, (_, i) => -6.4 + i * 1.6) }); if (power) power.wire(lift);      // one lamp after another

  return {
    scene, power,
    /* which of the two is seen, and the number over the doors */
    show(kind, label) {
      lift.visible = kind === 'lift'; floor.visible = kind === 'floor'; if (sign.map) sign.map.dispose();
      sign.map = drawn(0.48, 0.14, (g, w, h) => { g.fillStyle = dark; g.fillRect(0, 0, w, h); g.fillStyle = T; g.font = `700 ${h * 0.7}px ${paintFont()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label || '', w / 2, h * 0.54); }, 256); sign.needsUpdate = true;
    },
    step(t, x) { bay.position.x = near.position.x = x; for (const f of floor.visible ? moving : live) f(t, x); },
    destroy() { scene.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.isInstancedMesh) n.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } }); tones.dispose(); }
  };
}
