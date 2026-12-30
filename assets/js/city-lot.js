/* A building before its first project: a fenced lot with a small crane (city-build.js, when the street shows another day). */
import { t } from './i18n.js?v=1';

export const LOT = 4.4;      // how tall the crane is

export function buildLot(g, stop, { THREE, c, light, mat, put, group, box, rod, ball, plain, mixed, shine, sign, dress, moving, FRONT, DEPTH }) {
  const { w } = stop, z = FRONT, o = new THREE.Object3D(), wood = c('honey'), steel = c('yellow'), front = z + 0.06;
  const many = (geometry, m, spots, parent) => { const n = new THREE.InstancedMesh(geometry, m, spots.length); spots.forEach(([x, y, d = 0, turn = 0], i) => { o.position.set(x, y, d); o.rotation.set(0, 0, turn); o.updateMatrix(); n.setMatrixAt(i, o.matrix); }); parent.add(n); return n; };

  put(box(w, 0.05, DEPTH), mixed(c('honey'), c('black'), light ? 0.35 : 0.65), g, 0, 0.025, z - DEPTH / 2);
  many(box(0.17, 0.95, 0.04), mat(wood), Array.from({ length: Math.round(w / 0.2) }, (_, i, n = Math.round(w / 0.2)) => [(i + 0.5) * w / n - w / 2, 0.5 + i * 7 % 3 * 0.018, front]), g);
  for (const y of [0.3, 0.78]) put(box(w, 0.06, 0.05), mixed(wood, c('black'), 0.3), g, 0, y, front + 0.03);
  for (const x of [-w / 2, w / 2]) { put(box(0.1, 1.1, 0.1), c('black'), g, x, 0.55, front); const lamp = put(ball(0.065), plain(steel), g, x, 1.16, front), halo = shine(g, steel, 1.3, x, 1.16, front + 0.1, 0.45); moving.push((s) => { lamp.visible = (s + x) % 1.4 < 0.8; if (halo) halo.visible = lamp.visible; }); }
  put(box(2.3, 0.8, 0.05), c('black'), g, 0, 1.05, front + 0.07); put(new THREE.PlaneGeometry(2.2, 0.42), new THREE.MeshBasicMaterial({ map: sign(stop.name, 2.2, 0.42, light ? c('page-ink') : c(stop.tint), light ? c('page') : c('black')) }), g, 0, 1.21, front + 0.1);
  put(new THREE.PlaneGeometry(2.2, 0.28), new THREE.MeshBasicMaterial({ map: sign(t('Not built yet'), 2.2, 0.28, c('page-ink'), steel) }), g, 0, 0.84, front + 0.1);

  /* the crane: a mast and an arm of the same lattice, a cabin, and a load that swings */
  const lattice = (parent, n) => { for (const x of [-0.09, 0.09]) put(box(0.035, n * 0.2, 0.05), steel, parent, x, n * 0.1, 0); many(box(0.022, 0.26, 0.03), mat(steel), Array.from({ length: n }, (_, i) => [0, i * 0.2 + 0.1, 0, i % 2 ? 0.75 : -0.75]), parent); };
  const mast = group(g, -w * 0.22, 0, z - 1); lattice(mast, 19); put(box(0.7, 0.16, 0.6), c('furn-d'), mast, 0, 0.1, 0);
  const top = group(mast, 0, 3.86, 0), arm = group(top, -0.75, 0.05, 0); arm.rotation.z = -Math.PI / 2; lattice(arm, 14); put(box(0.3, 0.32, 0.3), c('coral'), top, 0.02, -0.06, 0.05); put(box(0.2, 0.14, 0.02), plain(light ? c('page') : c('peach')), top, 0.03, -0.02, 0.21); put(box(0.3, 0.3, 0.24), c('furn-d'), top, -0.72, -0.1, 0);
  const load = group(top, 1.55, 0, 0); put(rod(0.01, 0.01, 1.5, 5), c('pale'), load, 0, -0.75, 0); put(box(0.5, 0.22, 0.26), c('coral-d'), load, 0, -1.6, 0); put(box(0.56, 0.04, 0.3), wood, load, 0, -1.73, 0);
  moving.push((s) => { top.rotation.y = Math.sin(s * 0.22) * 0.55; load.rotation.z = Math.sin(s * 1.3) * 0.05; });
  for (const [x, y] of [[0.9, 0.12], [1.35, 0.12], [1.12, 0.33]]) put(box(0.42, 0.2, 0.3), c('coral-d'), g, x, y, z - 0.6); dress.snow(g, w, 0.07, 0, 1, front);
}
