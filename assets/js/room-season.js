/* What a season leaves in the room: something on the window sill, and a wreath on the door. The view, the lights and the notes follow season.js. */
import { t } from './i18n.js?v=1';
import { season } from './season.js?v=1';
const ORANGE = '#DB7F3B';

export function furnishSill(win, { c, put, group, rod, plain, toy, THREE }) {
  const { id } = season(), g = group(win, 0.27, -0.515, 0.075), ball = (r) => new THREE.SphereGeometry(r, 16, 12), blob = (p, r, color, x, y, z, sx = 1, sy = 1, sz = 1) => { const n = put(ball(r), color, p, x, y, z); n.scale.set(sx, sy, sz); return n; };
  const wag = (name, says, n) => toy(name, n, says, 1.6, (t) => { n.rotation.z = t < 1.6 ? Math.sin(t * 9) * 0.16 * Math.exp(-t * 2) : 0; });
  if (id === 'spring') { const v = group(g, 0, 0, 0); put(rod(0.045, 0.034, 0.12, 20), c('cyan'), v, 0, 0.06, 0); [[-0.05, 0.23, 'coral', 0.2], [0, 0.27, 'yellow', 0], [0.055, 0.22, 'lav', -0.22]].forEach(([x, y, n, r]) => { put(rod(0.005, 0.005, 0.16, 6), c('cactus'), v, x * 0.6, y - 0.07, 0).rotation.z = r; blob(v, 0.03, c(n), x, y, 0, 0.9, 1.35, 0.9); }); wag('sill', t('Tulips'), v); }
  if (id === 'summer') { const v = group(g, 0, 0, 0); put(rod(0.05, 0.036, 0.09, 20), c('coral'), v, 0, 0.045, 0); put(rod(0.007, 0.007, 0.2, 6), c('cactus'), v, 0, 0.18, 0); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; blob(v, 0.02, '#F5C542', Math.cos(a) * 0.05, 0.29 + Math.sin(a) * 0.05, 0, 1, 1, 0.4); } put(rod(0.037, 0.037, 0.02, 20).rotateX(Math.PI / 2), '#6B4A32', v, 0, 0.29, 0.008); wag('sill', t('Sunflower'), v); put(rod(0.03, 0.025, 0.09, 16), c('yellow'), g, -0.15, 0.045, 0.01); put(rod(0.004, 0.004, 0.13, 6), c('coral'), g, -0.142, 0.085, 0.01).rotation.z = -0.2; }
  if (id === 'autumn') [[0, 0.07, 'sill'], [-0.17, 0.045, 'sill2']].forEach(([x, r, name]) => { const v = group(g, x, 0, 0); for (const k of [-0.45, 0, 0.45]) blob(v, r, k ? ORANGE : '#E8954F', k * r, r * 0.78, k ? 0 : r * 0.15, 0.72, 0.8, 0.8); put(rod(r * 0.1, r * 0.17, r * 0.5, 6), c('cactus'), v, 0, r * 1.7, 0); wag(name, t('Pumpkin'), v); });
  if (id === 'winter') { const v = group(g, 0, 0, 0); put(rod(0.04, 0.032, 0.06, 16), c('coral'), v, 0, 0.03, 0); [[0.1, 0.12, 0.12], [0.08, 0.11, 0.2], [0.055, 0.1, 0.275]].forEach(([r, h, y]) => put(new THREE.ConeGeometry(r, h, 16), c('cactus'), v, 0, y, 0)); for (let i = 0; i < 11; i++) { const y = 0.08 + i * 0.02, a = (i * 2.4) % Math.PI; put(ball(0.009), plain(c(['yellow', 'coral', 'cyan', 'pale'][i % 4])), v, Math.cos(a) * (0.092 - i * 0.0065), y, Math.sin(a) * (0.092 - i * 0.0065)); } put(ball(0.016), plain(c('yellow')), v, 0, 0.335, 0); wag('sill', t('Fir'), v); }
}

export function furnishWreath(leaf, { c, put, group, THREE }) {
  const { id } = season(), ring = { spring: ['cactus', '#F2A3C2', '#F9C6D8'], summer: ['cactus', '#F5C542', 'cactus'], autumn: [ORANGE, '#C9553D', '#E3B04B'], winter: ['cactus', 'cactus', 'coral'] }[id], g = group(leaf, 0.46, 1.42, 0.075);
  for (let i = 0; i < 26; i++) { const a = i * Math.PI * 2 / 26, r = 0.17 + (i % 2) * 0.022, n = ring[i % 3], b = put(new THREE.SphereGeometry(n === 'coral' ? 0.02 : 0.034, 12, 8), n[0] === '#' ? n : c(n), g, Math.cos(a) * r, Math.sin(a) * r, i % 3 * 0.008 + (n === 'coral' ? 0.025 : 0)); b.scale.z = 0.6; }
  for (const k of [-1, 1]) { const b = put(new THREE.SphereGeometry(0.04, 12, 8), c('coral'), g, k * 0.045, -0.18, 0.035); b.scale.set(1.2, 0.75, 0.5); b.rotation.z = -k * 0.4; } put(new THREE.SphereGeometry(0.018, 10, 8), c('coral-d'), g, 0, -0.18, 0.06);
}

/* what he takes along, waiting on the bench by the door. In autumn it is the umbrella in the stand, so there is nothing here */
export function furnishTake(wall, { THREE, c, put, group, rod, plain }) {
  const id = season().take; if (id === 'umbrella') return null; const g = group(wall, 1.4, 0.32, 0.17), ball = (r) => new THREE.SphereGeometry(r, 16, 12);
  if (id === 'flowers') { put(rod(0.09, 0.03, 0.2), c('peach'), g, 0, 0.1, 0); put(rod(0.05, 0.05, 0.02), c('coral'), g, 0, 0.07, 0); [[0, 0.29, 0, 'pale'], [-0.075, 0.25, 0.02, 'coral'], [0.075, 0.25, 0.02, 'yellow'], [-0.035, 0.225, 0.07, 'lav'], [0.045, 0.22, 0.07, 'coral']].forEach(([x, y, z, n]) => { put(ball(0.04), c(n), g, x, y, z).scale.z = 0.6; put(ball(0.014), plain(c(n === 'yellow' ? 'honey' : 'yellow')), g, x, y, z + 0.022); }); }
  if (id === 'icecream') { put(rod(0.07, 0.08, 0.06), c('pale'), g, 0, 0.03, 0); put(rod(0.055, 0.008, 0.17, 18), c('honey'), g, 0, 0.12, 0); [[-0.025, 0.225, 'coral'], [0.028, 0.225, 'pale'], [0, 0.275, 'peach']].forEach(([x, y, n]) => put(ball(0.042), c(n), g, x, y, 0)); put(ball(0.013), c('coral'), g, 0, 0.322, 0); }
  if (id === 'flask') { put(rod(0.045, 0.045, 0.21), c('coral'), g, 0, 0.105, 0); put(rod(0.046, 0.046, 0.02), c('pale'), g, 0, 0.17, 0); put(rod(0.032, 0.032, 0.025), c('black'), g, 0, 0.222, 0); put(rod(0.042, 0.032, 0.06), c('pale'), g, 0, 0.263, 0); }
  return g;
}
