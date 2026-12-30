/* What a season changes on the street (city-build.js): the trees, what lies on the ground (ground) and on a building (roof), and one thing to meet beside home
   and beside every bench. The weather itself is in city-weather.js and the words are in season.js. */
export function dressStreet(id, { THREE, c, light, put, group, local, root, box, rod, ball, plain, mixed, shine, end, small, moving, FRONT, DEPTH }) {
  const SNOW = light ? '#FFFFFF' : '#D5DAF2', ORANGE = '#DB7F3B', quiet = (g) => { g.traverse((n) => { n.raycast = () => {}; }); return g; };
  const blob = (parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1) => { const n = put(ball(r), color, parent, x, y, z); n.scale.set(sx, sy, sz); return n; };
  const crown = (g, colors, spots) => spots.forEach(([x, y, r], i) => put(ball(r), colors[i % colors.length], g, x, y, i % 2 * 0.12));
  const CROWN = [[0, 1.75, 0.55], [-0.32, 1.45, 0.36], [0.32, 1.5, 0.4]];
  const pumpkin = (g, x, z, r) => { for (const k of [-0.45, 0, 0.45]) blob(g, r, k ? ORANGE : mixed(ORANGE, '#FFFFFF', 0.12), x + k * r, r * 0.76, z + (k ? 0 : r * 0.2), 0.72, 0.8, 0.86); put(rod(r * 0.1, r * 0.16, r * 0.45, 6), c('cactus'), g, x, r * 1.68, z); };
  const flower = (g, x, z, h, color, r = 0.055) => { put(rod(0.011, 0.013, h, 5), c('cactus'), g, x, h / 2, z); blob(g, r, color, x, h, z, 0.85, 1.25, 0.85); };
  /* petals and leaves that already lie there */
  function litter(colors, n, size) {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(size, 5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(), n), o = new THREE.Object3D(), hue = new THREE.Color();
    for (let i = 0; i < n; i++) { o.position.set(-9 + (i * 0.6180339 % 1) * (end + 18), 0.012 + i % 5 * 0.001, i % 4 ? -1.2 + (i * 0.7548776 % 1) * 2.4 : 1.4 + (i * 0.7548776 % 1) * 2.6); o.rotation.y = i * 2.4; o.scale.set(1, 1, 0.55); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, hue.set(light ? colors[i % colors.length] : mixed(colors[i % colors.length], '#1B1735', 0.3))); } m.raycast = () => {}; root.add(m);
  }
  const BIG = [[0, 2.7, 0.75], [-0.45, 2.3, 0.5], [0.45, 2.35, 0.52]], LEAVES = { spring: ['#F2A3C2', '#F9C6D8', '#EE8FB4'], summer: [mixed(c('cactus'), '#8FD06A', 0.35), c('cactus')], autumn: [ORANGE, '#C9553D', '#E3B04B'] };
  /* the big tree beside the house of the personal projects: in winter it is a fir */
  function big(g) {
    if (id !== 'winter') return crown(g, LEAVES[id], BIG); [[0.85, 1.1, 1.75], [0.68, 1, 2.35], [0.48, 0.9, 2.95]].forEach(([r, h, y]) => { put(new THREE.ConeGeometry(r, h, 18), c('cactus'), g, 0, y, 0); put(new THREE.ConeGeometry(r * 0.52, h * 0.52, 18), SNOW, g, 0, y + h * 0.26, 0); }); put(ball(0.09), plain(c('yellow')), g, 0, 3.46, 0);
  }
  const DRESS = {
    spring: {
      tree(g) { crown(g, LEAVES.spring, CROWN); for (let i = 0; i < 12; i++) blob(g, 0.07, '#FFE9F1', Math.cos(i * 2.4) * 0.46, 1.3 + i * 0.075, 0.42); for (let i = 0; i < 5; i++) flower(g, -0.2 + i * 0.1, 0.16, 0.44 + i % 2 * 0.05, c(['coral', 'yellow', 'lav'][i % 3]), 0.036); },
      thing(g) {      // a flower cart
        put(box(1, 0.3, 0.5), c('cactus'), g, 0, 0.5, 0); put(box(1.06, 0.05, 0.56), c('honey'), g, 0, 0.66, 0); for (const x of [-0.3, 0.3]) put(rod(0.2, 0.2, 0.05, 20).rotateX(Math.PI / 2), c('honey'), g, x, 0.2, 0.3); for (let i = 0; i < 18; i++) { const f = group(g, -0.44 + i % 6 * 0.175, 0.64, -0.15 + Math.floor(i / 6) * 0.16); flower(f, 0, 0, 0.2 + i * 7 % 4 * 0.035, ['#F2A3C2', c('yellow'), c('coral'), c('lav')][i * 5 % 4], 0.062); }
        for (const x of [-0.48, 0.48]) put(rod(0.018, 0.018, 1.1, 6), c('pale'), g, x, 1.2, -0.2); put(box(1.16, 0.05, 0.62), '#F2A3C2', g, 0, 1.76, 0).rotation.x = 0.16;
      }, ground() { litter(['#F7B6CF', '#FBD9E4', '#F493B6'], small ? 260 : 520, 0.034); }, people: 'umbrella'
    },
    summer: {
      tree(g) { const leaf = c('cactus'); crown(g, LEAVES.summer, [...CROWN, [0.02, 2.12, 0.34]]); for (let i = 0; i < 8; i++) blob(g, 0.05, c('coral'), Math.cos(i * 2.2) * 0.42, 1.36 + i * 0.09, 0.46); for (const x of [-0.17, 0.02, 0.19]) { put(rod(0.012, 0.014, 0.42, 5), leaf, g, x, 0.54, 0.16); put(rod(0.085, 0.085, 0.02, 14).rotateX(Math.PI / 2), '#F5C542', g, x, 0.77 + x * 0.2, 0.18); put(rod(0.042, 0.042, 0.026, 12).rotateX(Math.PI / 2), '#6B4A32', g, x, 0.77 + x * 0.2, 0.184); } },
      thing(g) {      // an ice cream cart under a parasol
        put(box(1, 0.56, 0.52), c('page'), g, 0, 0.56, 0); put(box(1.01, 0.12, 0.53), c('coral'), g, 0, 0.7, 0); put(box(1.08, 0.05, 0.58), c('cyan'), g, 0, 0.86, 0); for (const x of [-0.32, 0.32]) put(rod(0.17, 0.17, 0.05, 20).rotateX(Math.PI / 2), c('black'), g, x, 0.17, 0.27);
        for (const [x, n] of [[-0.3, '#F2A3C2'], [-0.1, c('yellow')], [0.1, c('peach')]]) { const k = put(new THREE.ConeGeometry(0.055, 0.17, 10), c('honey'), g, x, 0.98, 0.12); k.rotation.x = Math.PI; put(ball(0.07), n, g, x, 1.1, 0.12); }
        put(rod(0.016, 0.016, 1.3, 8), c('pale'), g, 0.36, 1.4, -0.1); for (let i = 0; i < 8; i++) put(new THREE.ConeGeometry(0.72, 0.3, 4, 1, true, i * Math.PI / 4, Math.PI / 4), c(i % 2 ? 'page' : 'coral'), g, 0.36, 2.1, -0.1).material.side = THREE.DoubleSide;
      }, ground() {}, people: 'hat'
    },
    autumn: {
      tree(g) { crown(g, LEAVES.autumn, CROWN); for (let i = 0; i < 9; i++) blob(g, 0.08, ['#E3B04B', '#C9553D', ORANGE][i % 3], Math.cos(i * 2.4) * 0.45, 1.3 + i * 0.09, 0.42); for (const [x, r] of [[-0.12, 0.09], [0.13, 0.07]]) { const n = group(g, 0, 0.34, 0.14); pumpkin(n, x, 0, r); } },
      thing(g) { for (const [x, z, r] of [[-0.34, 0, 0.24], [0.16, 0.12, 0.18], [0.5, -0.02, 0.13]]) pumpkin(g, x, z, r); for (let i = 0; i < 20; i++) blob(g, 0.13, [ORANGE, '#C9553D', '#E3B04B', '#A8482F'][i % 4], -0.1 + Math.cos(i * 2.4) * (0.2 + i * 0.03), 0.05 + (i < 7 ? 0.14 : 0), -0.36 + Math.sin(i * 2.4) * 0.1, 1.1, 0.5, 0.9); const rake = put(rod(0.014, 0.014, 1.2, 6), c('honey'), g, -0.62, 0.6, -0.3); rake.rotation.z = 0.2; },
      ground() { litter([ORANGE, '#C9553D', '#E3B04B', '#A8482F'], small ? 380 : 760, 0.055); }, people: 'umbrella'
    },
    winter: {
      tree(g, i) {      // bare, with snow on the branches and lights somebody hung there
        const arm = (x, y, len, turn) => { const n = put(rod(0.018, 0.04, len, 6), c('honey'), g, x + Math.sin(-turn) * len / 2, y + Math.cos(turn) * len / 2, 0); n.rotation.z = turn; blob(g, 0.09, SNOW, x + Math.sin(-turn) * len * 0.72, y + Math.cos(turn) * len * 0.72 + 0.05, 0, 1.5, 0.45, 1); };
        for (const [y, len, turn] of [[1.2, 0.9, 0], [1.15, 0.8, 0.75], [1.25, 0.8, -0.7], [1.45, 0.6, 0.45], [1.5, 0.6, -0.4], [0.95, 0.5, -1], [0.95, 0.5, 1]]) arm(0, y, len, turn); put(box(0.54, 0.07, 0.5), SNOW, g, 0, 0.36, 0);
        for (let k = 0; k < 14; k++) { const a = k * 2.4, n = ['yellow', 'coral', 'cyan'][k % 3], b = put(ball(0.03), plain(c(n)), g, Math.cos(a) * (0.12 + k % 4 * 0.12), 1.15 + k * 0.065, 0.12); moving.push((t) => b.scale.setScalar(0.8 + 0.5 * Math.max(0, Math.sin(t * 2 + k * 1.7 + i)))); } shine(g, c('peach'), 2.2, 0, 1.6, 0.2, 0.3);
      },
      thing(g) {      // a snowman with a scarf like the one in the hall
        blob(g, 0.36, SNOW, 0, 0.3, 0, 1, 0.92, 1); blob(g, 0.26, SNOW, 0, 0.8, 0); blob(g, 0.19, SNOW, 0, 1.17, 0); const nose = put(new THREE.ConeGeometry(0.03, 0.2, 8).rotateX(Math.PI / 2), ORANGE, g, 0, 1.16, 0.26); nose.rotation.y = 0.35; for (const x of [-0.065, 0.065]) put(ball(0.022), c('black'), g, x, 1.23, 0.172); for (const y of [0.7, 0.84]) put(ball(0.026), c('black'), g, 0, y, 0.255);
        put(new THREE.TorusGeometry(0.16, 0.05, 8, 20).rotateX(Math.PI / 2), c('coral'), g, 0, 1, 0); put(box(0.09, 0.32, 0.04), c('coral-d'), g, 0.12, 0.84, 0.22); put(rod(0.23, 0.23, 0.025, 20), c('black'), g, 0, 1.32, 0); put(rod(0.14, 0.14, 0.24, 20), c('black'), g, 0, 1.44, 0); put(rod(0.143, 0.143, 0.05, 20), c('coral'), g, 0, 1.36, 0); for (const k of [-1, 1]) { const n = put(rod(0.012, 0.018, 0.5, 5), c('honey'), g, k * 0.42, 0.95, 0); n.rotation.z = -k * 1; }
      },
      ground() {},
      /* on the roof, the sign and the awning, and swept against the walls; on is what moves up with the roof while the building grows */
      roof(s, foot, on) {
        const g = group(foot); if (s.kind === 'phone') { put(box(0.98, 0.09, 0.98), SNOW, g, 0, 2.5, 0); quiet(g); return; }
        const top = group(on), home = s.kind === 'home', z = FRONT, y = home ? 1.6 : 1.72, w = home ? s.w - 0.1 : 1.7, sign = home ? s.w - 0.4 : Math.min(s.w - 0.5, 3.4); put(box(s.w + 0.2, 0.13, DEPTH + 0.22), SNOW, top, 0, s.h + 0.1, z - DEPTH / 2); for (let i = 0; i < 7; i++) blob(top, 0.13, SNOW, (i / 6 - 0.5) * s.w, s.h + 0.05, z + 0.08, 1.7, 0.6 + i * 5 % 3 * 0.25, 0.4);
        const roof = put(box(w + 0.03, 0.06, 0.5), SNOW, g, 0, y + 0.065, z + 0.25); roof.rotation.x = 0.36; put(box(sign + 0.08, 0.06, 0.13), SNOW, g, 0, (home ? 2.06 : 2.1) + 0.26, z + 0.05); if (home) put(box(1.28, 0.05, 0.18), SNOW, g, 0, 2.61, z + 0.11);
        for (const k of [-1, 1]) for (let i = 0; i < 3; i++) blob(g, 0.2, SNOW, k * (s.w / 2 - 0.05 - i * 0.3), 0, z + 0.12, 1.4, 0.75 - i * 0.2, 0.9); quiet(g); quiet(top);
      }, people: 'warm'
    }
  }[id];
  DRESS.ground(); return { roof() {}, ...DRESS, big, snow: id === 'winter' ? (g, w, d, x, y, z) => put(box(w, 0.05, d), SNOW, g, x, y, z) : () => {}, place(x, z) { const g = local(group(root, x, 0, z), x, 1); DRESS.thing(g); quiet(g); } };
}
