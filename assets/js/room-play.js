/* What there is to play with on the right wall: the four guitars, and the screen with the console and the games.
   A guitar here is cut from the same outlines as the one he holds (SHAPES in things.js), so it is the same guitar. */
import { num, paintFont } from './i18n.js?v=1';
import { SHAPES } from './things.js?v=20261229d';

export function furnishGuitars(wall, { THREE, c, put, group, box, rod, plain, tag, parts }, guitars) {
  const U = 0.0034;      // metres for one unit of the drawing
  /* a path of the drawing as a shape; flip gives its other half */
  const cut = (d, flip = 1) => { const q = d.match(/[MCLZ]|-?[\d.]+/g), s = new THREE.Shape(); let i = 0, op = ''; const n = (k) => Array.from({ length: k }, (_, j) => +q[i++] * (j % 2 ? -U : U * flip)); while (i < q.length) { if (/[A-Z]/.test(q[i])) op = q[i++]; if (op === 'M') s.moveTo(...n(2)); else if (op === 'L') s.lineTo(...n(2)); else if (op === 'C') s.bezierCurveTo(...n(6)); } return s; };
  const both = (d) => [cut(d), cut(d, -1)], STYLE = {
    strat: { body: [cut(SHAPES.strat)], color: 'black', neck: 'maple', head: [cut(SHAPES.stratHead)], headColor: 'maple', pegs: [[-10, -168], [-10, -161], [-10, -154]] },
    semi: { body: both(SHAPES.semi), color: 'honey', neck: 'dim', head: [cut(SHAPES.semiHead)], headColor: 'dim', pegs: [[-11, -168], [-11, -159], [-11, -150], [11, -168], [11, -159], [11, -150]] },
    acoustic: { body: both(SHAPES.round), color: 'pale', neck: 'dim', head: [cut(SHAPES.head)], headColor: 'dim', pegs: [[-11, -170], [-11, -161], [-11, -152], [11, -170], [11, -161], [11, -152]] },
    classical: { body: both(SHAPES.round), color: 'black', neck: 'dim', head: [cut(SHAPES.head)], headColor: 'dim', pegs: [[-11, -170], [-11, -161], [-11, -152], [11, -170], [11, -161], [11, -152]] }
  };
  guitars.slice(0, 4).forEach(({ id }, i) => {
    const s = STYLE[id] || STYLE.acoustic, up = i < 2, g = parts.guitars[id] = group(wall, -1.84 + i % 2 * 0.44, up ? 1.5 : 0.52, 0.03);
    /* every layer lies clearly in front of the one below it, so none of them flicker */
    const flat = (shape, color, z) => put(new THREE.ShapeGeometry(shape, 14), plain(c(color)), g, 0, 0, z), piece = (w, h, color, x, y, z, d = 0.004) => put(box(w * U, h * U, d), plain(c(color)), g, x * U, -y * U, z), disc = (r, color, x, y, z) => put(new THREE.CircleGeometry(r * U, 24), plain(c(color)), g, x * U, -y * U, z);
    s.body.forEach((b) => { const rim = put(new THREE.ShapeGeometry(b, 14), plain(c(id === 'acoustic' ? 'black' : 'lav')), g, 0, 0, 0); rim.scale.set(1.045, 1.035, 1); put(new THREE.ExtrudeGeometry(b, { depth: 0.03, bevelEnabled: false, curveSegments: 14 }), plain(c(s.color)), g, 0, 0, 0.004); });
    if (id === 'strat') { flat(cut(SHAPES.guard), 'pale', 0.038); for (const y of [-11.5, 6.5, 24.5]) piece(20, 5, 'black', 0, y, 0.044); piece(20, 7, 'dim', 0, 37.5, 0.044); for (const [x, y] of [[14, 22], [16, 32]]) disc(3, 'black', x, y, 0.043); }
    if (id === 'semi') { for (const y of [-5.5, 18.5]) piece(22, 9, 'black', 0, y, 0.042); piece(24, 4, 'pale', 0, 36, 0.042); for (const k of [-1, 1]) { const hole = piece(2.6, 24, 'black', k * 29, 18, 0.04); hole.rotation.z = k * 0.12; } for (const [x, y] of [[26, 46], [34, 38]]) disc(3, 'black', x, y, 0.042); }
    if (id === 'acoustic') { flat(cut(SHAPES.scratch), 'black', 0.037); disc(13, 'black', 0, -12, 0.04); piece(34, 6, 'black', 0, 37, 0.042); }
    if (id === 'classical') { disc(15, 'pale', 0, -12, 0.037); disc(12, 'black', 0, -12, 0.04); disc(9.5, 'furn-d', 0, -12, 0.041); piece(34, 6, 'pale', 0, 37, 0.042); }
    /* the neck ends where the head begins; frets, nut and strings lie on it */
    piece(10, 124, s.neck, 0, -84, 0.046, 0.01); s.head.forEach((h) => put(new THREE.ExtrudeGeometry(h, { depth: 0.01, bevelEnabled: false, curveSegments: 10 }), plain(c(s.headColor)), g, 0, 0, 0.036));
    piece(11, 2.4, 'pale', 0, -145, 0.053); for (let f = 1; f <= 14; f++) { const y = 38 - 183 * 2 ** (-f / 12); if (y < -24) piece(10, 1, 'black', 0, y, 0.0525, 0.002); if ([3, 5, 7, 9].includes(f)) disc(1.3, 'pale', 0, y - 4, 0.0545); }
    for (const x of [-3, -1, 1, 3]) piece(0.45, 180, 'pale', x, -54, 0.057, 0.001); for (const [x, y] of s.pegs) disc(2.6, 'pale', x, y + 1, 0.05);
    if (id === 'classical') for (const x of [-3.5, 3.5]) piece(2.6, 20, 'black', x, -161, 0.049);
    tag(g, { guitar: id });
    /* the hanger stays on the wall when he takes the guitar */
    const hook = group(wall, g.position.x, g.position.y + 149 * U, 0.012); put(box(0.05, 0.075, 0.018), c('honey'), hook, 0, 0.012, 0); for (const k of [-1, 1]) put(rod(0.006, 0.006, 0.075, 8).rotateX(Math.PI / 2), c('black'), hook, k * 0.03, 0, 0.045);
  });
}

/* a screen above the gramophone, with a match of DuoPlay on it; the console, the games and a second gamepad on the shelf below */
export function furnishGames(wall, { THREE, c, put, group, box, rod, plain, drawn, tag, parts }, fav) {
  const W = 0.68, H = 0.385, set = group(wall, -0.71, 1.77, 0.03); put(box(W + 0.035, H + 0.035, 0.035), plain(c('black')), set); put(box(W + 0.055, H + 0.055, 0.01), plain(c('neon')), set, 0, 0, -0.014);
  put(new THREE.PlaneGeometry(W, H), drawn(W, H, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1A1440'); sky.addColorStop(1, '#3A2470'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(167,159,219,.28)'; g.lineWidth = 2; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(w * i / 12, 0); g.lineTo(w * i / 12, h); g.stroke(); } for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(0, h * i / 7); g.lineTo(w, h * i / 7); g.stroke(); }
    g.setLineDash([h * 0.05, h * 0.04]); g.strokeStyle = '#ECEAF7'; g.lineWidth = w * 0.008; g.beginPath(); g.moveTo(w / 2, h * 0.24); g.lineTo(w / 2, h); g.stroke(); g.setLineDash([]);
    g.textAlign = 'center'; g.font = `700 ${h * 0.12}px ${paintFont()}`; g.fillStyle = '#F2E394'; g.fillText('DuoPlay', w / 2, h * 0.16); g.font = `700 ${h * 0.17}px ${paintFont()}`; g.fillStyle = '#F0697B'; g.fillText(num(3), w * 0.3, h * 0.2); g.fillStyle = '#6CCBE8'; g.fillText(num(2), w * 0.7, h * 0.2);
  }, 768), set, 0, 0, 0.0185);
  const bat = (n, x) => put(new THREE.PlaneGeometry(0.018, 0.085), plain(n), set, x, 0, 0.021), one = bat('#F0697B', -W * 0.44), two = bat('#6CCBE8', W * 0.44), ball = put(new THREE.CircleGeometry(0.013, 18), plain('#FFFFFF'), set, 0, 0, 0.022);
  /* the ball goes to and fro, and each bat is there in time */
  const fold = (x) => 1 - Math.abs((x % 2 + 2) % 2 - 1) * 2; parts.match = (t) => { const x = fold(t * 0.62 + 0.3), y = (q) => fold(q * 0.41 + 0.8) * 0.12 - 0.035; ball.position.x = x * W * 0.42; ball.position.y = y(t); one.position.y = x < 0.2 ? y(t) : Math.sin(t * 1.3) * 0.07 - 0.03; two.position.y = x > -0.2 ? y(t) : Math.cos(t * 1.1) * 0.07 - 0.03; };
  parts.match(0);
  const shelf = group(wall, -0.71, 1.3, 0); put(box(0.74, 0.026, 0.2), c('honey'), shelf, 0, 0, 0.1);
  /* the console: two pale covers round a dark middle with a line of light */
  const box5 = group(shelf, -0.25, 0.013, 0.1); put(rod(0.06, 0.06, 0.012), plain(c('black')), box5, 0, 0.006, 0); put(box(0.05, 0.19, 0.13), plain(c('black')), box5, 0, 0.107, 0); for (const k of [-1, 1]) { const side = put(box(0.014, 0.215, 0.15), c('pale'), box5, k * 0.034, 0.12, 0); side.rotation.z = -k * 0.06; put(box(0.004, 0.17, 0.004), plain(c('cyan')), box5, k * 0.021, 0.107, 0.067); }
  /* the games stand beside it, with their names on the backs */
  fav.games.slice(0, 3).forEach((q, i) => { const w = 0.045, h = 0.17, s = group(shelf, -0.11 + i * 0.05, 0.013 + h / 2, 0.1); put(box(w, h, 0.12), plain(q.color), s); put(new THREE.PlaneGeometry(w, h), drawn(w, h, (g, W2, H2) => { g.fillStyle = q.color; g.fillRect(0, 0, W2, H2); g.fillStyle = 'rgba(16,14,32,.35)'; g.fillRect(0, 0, W2, H2 * 0.09); g.translate(W2 / 2, H2 * 0.55); g.rotate(-Math.PI / 2); g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${W2 * 0.46}px ${paintFont()}`; g.fillText(q.title, 0, 0, H2 * 0.84); }, 128), s, 0, 0, 0.061); });
  /* a gamepad leans on a small stand, its face to the room */
  const pad = group(shelf, 0.21, 0.09, 0.11); put(box(0.05, 0.05, 0.04), plain(c('black')), pad, 0, -0.052, -0.02); put(box(0.15, 0.06, 0.03), plain(c('neon')), pad, 0, 0.012, -0.004); put(box(0.142, 0.052, 0.034), plain(c('black')), pad, 0, 0.012, 0);
  for (const k of [-1, 1]) { const grip = put(rod(0.021, 0.014, 0.075, 14), plain(c('black')), pad, k * 0.066, -0.022, 0); grip.rotation.z = k * 0.3; put(new THREE.CircleGeometry(0.0095, 16), plain(c('furn-l')), pad, k * 0.028, 0, 0.0185); } put(new THREE.PlaneGeometry(0.04, 0.02), plain(c('neon')), pad, 0, 0.022, 0.0185);
  put(box(0.026, 0.006, 0.002), plain(c('pale')), pad, -0.053, 0.016, 0.018); put(box(0.006, 0.026, 0.002), plain(c('pale')), pad, -0.053, 0.016, 0.018); [['coral', 0.01, 0], ['cyan', -0.01, 0], ['yellow', 0, 0.01], ['neon', 0, -0.01]].forEach(([n, x, y]) => put(new THREE.CircleGeometry(0.0045, 12), plain(c(n)), pad, 0.053 + x, 0.016 + y, 0.0185));
  tag(set, { spot: 'games' }); tag(shelf, { spot: 'games' });
}
