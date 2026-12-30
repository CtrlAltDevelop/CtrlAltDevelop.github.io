/* The exchange: its front on the street (city-build.js) and its hall (inside.js). The market itself is exchange.js; here is only the place,
   with a ticker that shows the last price once there is one. */
import { t, num, rtl, paintFont } from './i18n.js?v=1';

const KEY = 'exchange-last', PRICE = /^\d{1,9}(\.\d{1,8})?$/;
const TILE = 6.4, PACE = 0.32;      // metres of the ticker before it repeats, and metres in a second
let last = ''; try { last = localStorage.getItem(KEY) || ''; } catch (e) { /* private mode */ } if (!PRICE.test(last)) last = '';
/* the last price as text, '101.25'. Every ticker takes it over with its next picture */
export function setPrice(price) { price = String(price ?? ''); if (!PRICE.test(price) || price === last) return; last = price; try { localStorage.setItem(KEY, price); } catch (e) { /* private mode */ } }

/* a band of lamps with words that run through it; drawn: the canvas helper of the caller, it returns a texture */
function ticker({ THREE, c, moving }, texture, w, h) {
  const material = new THREE.MeshBasicMaterial(); let shown = null;
  const paint = () => {
    const price = last && num(+last, { minimumFractionDigits: (last.split('.')[1] || '').length }), words = [t('Exchange'), price ? t('Last price {price}', { price }) : t('Play money'), t('A real matching engine')];
    if (material.map) material.map.dispose(); const map = material.map = texture(TILE, h, (g, W, H) => {
      g.fillStyle = c('black'); g.fillRect(0, 0, W, H); g.font = `700 ${H * 0.56}px ${paintFont()}`; g.textBaseline = 'middle'; g.textAlign = 'center';
      /* as often as the words fit, with the same gap after each, so that the end meets the beginning */
      const long = words.map((q) => g.measureText(q).width), all = long.reduce((x, y) => x + y, 0), times = Math.max(1, Math.floor(W / (all + words.length * H * 1.6))), n = times * words.length, k = Math.min(1, W * 0.8 / (all * times)), gap = (W - all * k * times) / n; let x = 0;
      for (let i = 0; i < n; i++) { const wide = long[i % 3] * k, at = (v) => (rtl ? W - v : v); g.fillStyle = c(i % 3 === 1 ? 'yellow' : 'cyan'); g.fillText(words[i % 3], at(x + gap / 2 + wide / 2), H * 0.54, wide); x += wide + gap; const e = at(x), q = H * 0.13, up = i % 2 ? -1 : 1; g.fillStyle = c(i % 2 ? 'coral' : 'cactus'); g.beginPath(); for (const o of [0, W, -W]) { g.moveTo(e - q - o, H * 0.5 + q * up); g.lineTo(e + q - o, H * 0.5 + q * up); g.lineTo(e - o, H * 0.5 - q * up); } g.fill(); }
      g.fillStyle = 'rgba(16,14,32,.4)'; for (let x = 0; x < W; x += 6) g.fillRect(x, 0, 1.5, H); for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 1.5);      // lamps, not paint
    }, 2048); map.wrapS = THREE.RepeatWrapping; map.repeat.x = w / TILE; material.needsUpdate = true; shown = last;
  };
  paint(); moving.push((s) => { if (shown !== last) paint(); material.map.offset.x = (rtl ? -s : s) * PACE / TILE % 1; }); return material;
}
/* candles of a price chart as a row of [x, bottom, top, wick below, wick above, up]; invented, it is only a drawing */
const CANDLES = [[0.1, 0.5, 0.15, 0.1, 1], [0.35, 0.75, 0.1, 0.2, 1], [0.6, 0.4, 0.18, 0.12, 0], [0.45, 0.95, 0.1, 0.14, 1], [0.8, 1.25, 0.15, 0.1, 1], [1.2, 0.95, 0.1, 0.16, 0], [1.0, 1.55, 0.1, 0.2, 1], [1.45, 1.85, 0.12, 0.15, 1]];
const lathe = (THREE, points, n = 20) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
const BELL = [[0, 0.3], [0.05, 0.29], [0.09, 0.24], [0.11, 0.12], [0.14, 0.05], [0.19, 0], [0.17, 0]];

/* ---------- on the street: steps, columns, the ticker over them, a gable with the bell, and a lit chart on the roof ---------- */
export function exchangeFront(g, stop, { THREE, c, light, mat, put, group, box, rod, ball, plain, mixed, shine, drawn, sign, warm, dress, moving, FRONT, DEPTH }) {
  const { w } = stop, z = FRONT, stone = light ? mixed(c('page'), c('honey'), 0.12) : mixed(c('lav'), c('furn'), 0.42), deep = mixed(stone, c('black'), light ? 0.28 : 0.5), trim = mixed(stone, '#FFFFFF', light ? 0.5 : 0.22), brass = mixed(c('honey'), c('yellow'), 0.45), o = new THREE.Object3D(); stop.door = 0;
  const many = (geometry, color, spots) => { const n = new THREE.InstancedMesh(geometry, mat(color), spots.length); spots.forEach(([x, y, d], i) => { o.position.set(x, y, d); o.updateMatrix(); n.setMatrixAt(i, o.matrix); }); g.add(n); };
  put(box(w, 3.2, DEPTH), stone, g, 0, 1.6, z - DEPTH / 2); put(box(w - 0.1, 2.26, 0.04), deep, g, 0, 1.13, z + 0.01);
  for (const [i, d] of [0.3, 0.2].entries()) put(box(w + 0.16 - i * 0.16, 0.06, d), i ? trim : stone, g, 0, 0.03 + i * 0.06, z + d / 2);

  /* tall windows and the door between the columns */
  for (const x of [-2.05, -1.2, 1.2, 2.05]) { put(box(0.52, 1.86, 0.03), brass, g, x, 1.14, z + 0.04); put(new THREE.PlaneGeometry(0.44, 1.78), warm, g, x, 1.14, z + 0.06); for (const y of [0.7, 1.15, 1.6]) put(box(0.46, 0.025, 0.02), brass, g, x, y, z + 0.066); }
  put(box(1.18, 1.7, 0.05), c('black'), g, 0, 0.95, z + 0.035); put(new THREE.PlaneGeometry(1.08, 1.58), warm, g, 0, 0.92, z + 0.065); put(new THREE.PlaneGeometry(1.08, 0.24), new THREE.MeshBasicMaterial({ map: sign(t('Open to everyone'), 1.08, 0.24, c('page-ink'), brass) }), g, 0, 1.98, z + 0.045);
  stop.leaves = [-1, 1].map((x) => { const m = put(box(0.53, 1.58, 0.02), new THREE.MeshBasicMaterial({ color: brass, transparent: true, opacity: 0.6 }), g, x * 0.27, 0.92, z + 0.085); put(box(0.02, 0.5, 0.02), plain(c('pale')), m, -x * 0.2, 0, 0.02); return m; }); shine(g, c('peach'), 3.2, 0, 1, z + 0.5, 0.3);
  const at = [-2.42, -1.62, -0.78, 0.78, 1.62, 2.42]; many(rod(0.105, 0.125, 1.96, 14), trim, at.map((x) => [x, 1.2, z + 0.18])); many(box(0.32, 0.08, 0.3), stone, at.map((x) => [x, 0.18, z + 0.17])); many(box(0.34, 0.1, 0.32), stone, at.map((x) => [x, 2.2, z + 0.18]));

  /* the beam with the ticker, the name in the gable, and the bell above it */
  put(box(w + 0.12, 0.62, 0.42), stone, g, 0, 2.56, z + 0.17); put(box(w + 0.02, 0.42, 0.04), brass, g, 0, 2.56, z + 0.39); put(new THREE.PlaneGeometry(w - 0.06, 0.35), ticker({ THREE, c, moving }, drawn, w - 0.06, 0.35), g, 0, 2.56, z + 0.415); shine(g, c('cyan'), 4, 0, 2.55, z + 0.7, 0.12); put(box(w + 0.3, 0.1, 0.56), trim, g, 0, 2.92, z + 0.2);
  const gable = (r, h, d) => { const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(0, h); s.lineTo(r, 0); s.lineTo(-r, 0); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); }, r = w / 2 + 0.12; put(gable(r, 1.12, 0.4), trim, g, 0, 2.97, z); put(gable(r - 0.42, 0.88, 0.02), deep, g, 0, 3.04, z + 0.4);
  put(new THREE.PlaneGeometry(1.9, 0.3), new THREE.MeshBasicMaterial({ map: sign(stop.name, 1.9, 0.3, light ? c('page-ink') : c('yellow'), light ? stone : deep), transparent: true }), g, 0, 3.24, z + 0.425); shine(g, c('yellow'), 2.6, 0, 3.25, z + 0.6, 0.18);
  const tower = put(box(0.86, 0.12, 0.6), stone, g, 0, 4.1, z - 0.1); for (const x of [-0.34, 0.34]) put(box(0.1, 0.72, 0.5), trim, tower, x, 0.4, 0); put(box(0.96, 0.1, 0.66), stone, tower, 0, 0.8, 0); put(new THREE.ConeGeometry(0.42, 0.26, 4, 1).rotateY(Math.PI / 4), brass, tower, 0, 0.97, 0);
  const bell = group(tower, 0, 0.72, 0.06); put(lathe(THREE, BELL), new THREE.MeshToonMaterial({ color: c('yellow'), gradientMap: mat(stone).gradientMap, side: THREE.DoubleSide }), bell, 0, -0.42, 0); put(ball(0.045), c('honey'), bell, 0, -0.43, 0); put(rod(0.014, 0.014, 0.16, 6), c('black'), bell, 0, -0.06, 0); shine(tower, c('yellow'), 1.5, 0, 0.45, 0.4, 0.45);
  moving.push((s) => { const k = Math.max(0, 1 - s % 9 / 2.6) + (stop.open || 0) * 0.6; bell.rotation.z = Math.sin(s * 9) * 0.42 * k; });      // it rings now and then, and when he comes in

  /* the chart on the roof */
  put(box(w, 0.1, DEPTH), deep, g, 0, 3.24, z - DEPTH / 2 - 0.02); for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const [a, b, under, over, up] = CANDLES[side < 0 ? i : i + 4], x = side < 0 ? -2.35 + i * 0.44 : 0.98 + i * 0.44, m = plain(c(up ? 'cactus' : 'coral')), y = 3.3, k = 0.72; put(box(0.24, Math.abs(b - a) * k, 0.14), light ? m : plain(up ? mixed(c('cactus'), '#8FF0C0', 0.45) : c('coral')), g, x, y + (a + b) / 2 * k + 0.25, z - 0.7); put(box(0.035, (Math.abs(b - a) + under + over) * k + 0.04, 0.05), light ? m : plain(c('pale')), g, x, y + ((a + b) / 2 + (over - under) / 2) * k + 0.25, z - 0.76); const foot = Math.min(a, b) * k + 0.25; put(box(0.05, foot, 0.05), c('black'), g, x, y + foot / 2, z - 0.8); }
  shine(g, c('cactus'), 3.4, 1.7, 4.3, z - 0.4, 0.3); dress.snow(g, 1, 0.7, 0, 5.02, z - 0.1); dress.snow(g, w + 0.32, 0.2, 0, 2.98, z + 0.42);
}

/* ---------- inside: a dark board over the whole wall for the panels of the page, and beside it the pillar he stands at ----------
   kit as in cabins.js; near follows his place. Returns the colour of the floor */
export function exchangeHall({ THREE, c, light, put, box, rod, ball, plain, mixed, drawn, tiled, W, H, Z, dark, lift, near, moving, glow }) {
  const stone = light ? mixed(c('page'), c('honey'), 0.14) : mixed(c('furn'), c('lav'), 0.12), wood = mixed(c('honey'), c('furn'), light ? 0.1 : 0.5), brass = mixed(c('honey'), c('yellow'), 0.4);
  put(new THREE.PlaneGeometry(W, H), stone, lift, 0, H / 2, Z);
  /* the board: a grid and a line of dots, faint, because the panels lie on it */
  const board = tiled(3.2, 1.9, (g, w, h) => { g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = mixed(c('screen'), c('pale'), 0.13); for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 2, h); for (let i = 0; i < 6; i++) g.fillRect(0, i * h / 6, w, 2); CANDLES.forEach(([a, b, , , up], i) => { g.fillStyle = mixed(c('screen'), c(up ? 'cactus' : 'coral'), 0.4); g.fillRect((i + 0.3) * w / 8, h * (0.92 - Math.max(a, b) * 0.38), w / 20, h * Math.max(0.03, Math.abs(b - a) * 0.38)); }); }, 1024);
  board.map.repeat.set(W / 3.2, 1); put(box(W, 2.02, 0.05), brass, lift, 0, 1.33, Z + 0.02); put(new THREE.PlaneGeometry(W, 1.9), board, lift, 0, 1.33, Z + 0.05); put(box(W, 0.34, 0.12), wood, lift, 0, 0.17, Z + 0.05); put(box(W, 0.03, 0.16), brass, lift, 0, 0.35, Z + 0.07);
  put(box(W, 0.3, 0.06), dark, lift, 0, 2.5, Z + 0.05); put(new THREE.PlaneGeometry(W, 0.24), ticker({ THREE, c, moving }, (w, h, draw, px) => drawn(w, h, draw, px).map, W, 0.24), lift, 0, 2.5, Z + 0.085); put(box(W, 3, 0.2), stone, lift, 0, 4.16, Z + 0.1);

  /* the pillar with two clocks: the time where the visitor is, and the time everybody shares */
  put(box(1.12, 2.36, 0.1), stone, near, 0, 1.18, Z + 0.06); for (const x of [-0.53, 0.53]) put(box(0.05, 2.36, 0.03), brass, near, x, 1.18, Z + 0.12); put(box(1.2, 0.2, 0.16), wood, near, 0, 0.1, Z + 0.08);
  for (const [x, name, utc] of [[-0.235, t('Your time'), false], [0.235, t('UTC'), true]]) {
    put(new THREE.CircleGeometry(0.19, 40), plain(brass), near, x, 2.06, Z + 0.115); put(new THREE.CircleGeometry(0.168, 40), drawn(1, 1, (g, w) => { g.fillStyle = c('page'); g.fillRect(0, 0, w, w); g.fillStyle = c('page-ink'); for (let i = 0; i < 12; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate(i * Math.PI / 6); g.fillRect(-w * 0.012, -w * 0.45, w * 0.024, w * (i % 3 ? 0.06 : 0.12)); g.restore(); } g.font = `700 ${w * 0.115}px ${paintFont()}`; g.textAlign = 'center'; g.fillText(name, w / 2, w * 0.76, w * 0.6); }, 256), near, x, 2.06, Z + 0.118);
    const hands = [[0.085, 0.017, 'page-ink'], [0.13, 0.011, 'page-ink'], [0.14, 0.005, 'coral']].map(([long, wide, color], i) => put(new THREE.PlaneGeometry(wide, long).translate(0, long / 2 - 0.01, 0), plain(c(color)), near, x, 2.06, Z + 0.121 + i * 0.002)), day = new Date(); let second = -1;
    moving.push(() => { const now = Date.now(), s = Math.floor(now / 1000); if (s === second) return; second = s; day.setTime(now); const h = utc ? day.getUTCHours() : day.getHours(), m = utc ? day.getUTCMinutes() : day.getMinutes(); hands[0].rotation.z = -(h % 12 + m / 60) * Math.PI / 6; hands[1].rotation.z = -m * Math.PI / 30; hands[2].rotation.z = -(s % 60) * Math.PI / 30; });
  }
  /* lamps above the ticker, a brass rail, and slips of paper from the last session on the floor */
  for (let x = -7.2; x < 8; x += 1.6) { put(rod(0.008, 0.008, 0.6, 6), dark, lift, x, 3.17, Z + 0.5); put(rod(0.05, 0.13, 0.12, 20), c('cactus'), lift, x, 2.82, Z + 0.5); put(ball(0.045), plain(light ? '#FFFFFF' : c('yellow')), lift, x, 2.76, Z + 0.5); const s = glow(light ? '#FFFFFF' : c('yellow'), 1.6, light ? 0.25 : 0.4); s.position.set(x, 2.7, Z + 0.55); lift.add(s); }
  put(rod(0.02, 0.02, W, 12).rotateZ(Math.PI / 2), brass, lift, 0, 0.62, Z + 0.24); for (let x = -7.6; x < 8; x += 1.6) put(rod(0.014, 0.018, 0.62, 8), brass, lift, x, 0.31, Z + 0.24);
  const slips = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.055).rotateX(-Math.PI / 2), plain('#FFFFFF'), 70), o = new THREE.Object3D(), hue = new THREE.Color(), tints = [c('page'), c('page-d'), c('peach'), c('page')]; for (let i = 0; i < 70; i++) { o.position.set(-5 + i * 0.6180339 % 1 * 10, 0.006 + i % 5 * 0.001, Z + 0.35 + i * 0.7548776 % 1 * 1.7); o.rotation.y = i * 2.4; o.updateMatrix(); slips.setMatrixAt(i, o.matrix); slips.setColorAt(i, hue.set(tints[i % 4])); } lift.add(slips);
  return mixed(wood, dark, light ? 0.3 : 0.55);
}
