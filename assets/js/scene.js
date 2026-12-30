/* The scene: one flat wall, a desk seen from behind, and the owner, who walks to whatever is opened.
   It is a single SVG. Work is done only while something moves; at rest it stops completely. */
import { wall, me, chair, guitar, folder, esc, FLOOR, SEAT, FOLD, WIDE, LOG, TOP } from './things.js?v=20261229d';

const NS = 'http://www.w3.org/2000/svg';
const node = (html) => { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; return g.childElementCount === 1 ? g.firstElementChild : g; };

/* Critically damped spring, stepped exactly: stable at any frame rate, can be re-aimed in flight. */
class Spring {
  constructor(v = 0, w = 9) { this.v = this.t = v; this.d = 0; this.w = w; }
  step(dt, calm) {
    const x = this.v - this.t;
    if (calm || Math.abs(x) < 0.02 && Math.abs(this.d) < 0.2) { this.v = this.t; this.d = 0; return false; }
    const e = Math.exp(-this.w * dt), k = (this.d + this.w * x) * dt;
    this.d = (this.d - this.w * k) * e; this.v = this.t + (x + k) * e; return true;
  }
}

const STAND = 500, SIT = 568;                      // height of the hips
const REST = { l: [-60, 18], r: [60, 18] };
const PLACES = [[78, 252], [172, 252], [366, 640], [448, 640]];      // two guitars on the wall, two on stands
const CARD = { w: 190, h: 156 };

export function createScene(svg, hooks, opts) {
  const { fav, folders, calm } = opts, $ = (s) => svg.querySelector(s);
  svg.innerHTML = '';
  const cam = node(`<g id="cam"><g id="wall">${wall(opts)}</g></g>`); svg.append(cam);
  const add = (html) => { const n = node(html); cam.append(n); return n; };

  /* ---------- movable things ---------- */
  const shelfG = $('#wall').appendChild(node('<g id="folders"></g>'));
  folders.forEach((f, i) => { f.el = shelfG.appendChild(node(folder(f, i))); f.lift = new Spring(0, 12); f.x = FOLD.x + i * FOLD.gap + FOLD.w / 2; });
  const guitarsG = $('#wall').appendChild(node('<g id="guitars-wall"></g>'));
  const guitars = fav.guitars.slice(0, 4).map((g, i) => { const [x, y] = PLACES[i], el = guitarsG.appendChild(node(guitar(g))); return { id: g.id, el, home: [x, y, 0], x: new Spring(x, 9), y: new Spring(y, 9), r: new Spring(0, 9) }; });
  const person = add(`<g id="me" data-p="spot:about">${me}</g>`), seat = add(chair);
  const veil = add('<rect x="-4000" y="-4000" width="9600" height="9600" id="veil"/>');
  const album = add('<g id="album"><g id="album-book"></g><g id="album-cards"></g></g>');
  const P = Object.fromEntries(['me-shade', 'me-legs', 'me-body', 'me-torso', 'me-head', 'me-face', 'me-eyes', 'me-hold', 'me-arms', 'me-prop', 'leg-l', 'leg-r', 'shoe-l', 'shoe-r', 'arm-l', 'arm-r', 'edge-l', 'edge-r', 'shine-l', 'shine-r', 'hand-l', 'hand-r'].map((k) => [k, $('#' + k)]));
  const props = Object.fromEntries([...P['me-prop'].children].map((n) => [n.dataset.prop, n]));

  /* ---------- state ---------- */
  let view = 'welcome', sheet = null, open = null, folderId = null, list = [], cur = 0, page = 0, picked = null, deck = false, playing = false, ringing = false, coffee = 0, vw = 1, vh = 1, typed = calm ? 99 : 3;
  const C = { x: new Spring(780, 5), y: new Spring(400, 5), s: new Spring(1, 5), ox: new Spring(0.5, 5), oy: new Spring(0.5, 5) };
  const B = { hip: new Spring(SIT, 11), lx: new Spring(-62), ly: new Spring(-78), rx: new Spring(62), ry: new Spring(-78), hx: new Spring(0), hr: new Spring(0), look: new Spring(0) };
  const A = { x: new Spring(1400, 8), y: new Spring(340, 8), s: new Spring(0, 8) };
  const who = { x: SEAT, back: true, walk: 0, step: 0, dir: 0, there: true, since: 0, at: '' };
  let pan = 0;
  const tall = () => vw / vh <= 0.9 || (vw <= 820 && vw / vh <= 1.5);   // same rule as the portrait block in home.css

  /* ---------- the album ---------- */
  const grid = () => { const [pc, most] = tall() ? [1, 3] : [2, 2]; return { pc, rows: Math.max(1, Math.min(most, Math.ceil(list.length / 2 / pc))) }; };
  const per = () => { const g = grid(); return g.pc * g.rows * 2; };
  const size = () => { const g = grid(); return { w: g.pc * CARD.w * 2 + 92, h: g.rows * CARD.h + 46 }; };
  const AT = { x: 900, top: 398 };
  function paintAlbum(turn) {
    const f = folders.find((q) => q.id === folderId); if (!f) return;
    const { w, h } = size(), g = grid(), n = per(), l = -w / 2, half = w / 2;
    $('#album-book').innerHTML = `<rect x="${l - 10}" y="-8" width="${w + 20}" height="${h + 16}" rx="12" fill="${f.color}"/><rect x="${l}" y="0" width="${half - 1}" height="${h}" rx="6" fill="var(--s-page)"/><rect x="1" y="0" width="${half - 1}" height="${h}" rx="6" fill="var(--s-page)"/><rect x="-14" y="0" width="28" height="${h}" fill="var(--s-black)" opacity=".08"/>`
      + (turn && !calm ? `<rect class="leaf leaf--${turn > 0 ? 'on' : 'back'}" x="1" y="0" width="${half - 1}" height="${h}" rx="6" fill="var(--s-page-d)"/>` : '');
    const G = $('#album-cards'); G.replaceChildren();
    const shown = list.slice(page * n, page * n + n), cap = Math.min(g.pc * g.rows, Math.ceil(shown.length / 2 / g.pc) * g.pc);      // few projects: share them between the two pages
    shown.forEach((it, k) => {
      const side = Math.floor(k / cap), q = k % cap, x = (side ? 1 : -1) * (half / 2 + 4) + (q % g.pc - (g.pc - 1) / 2) * CARD.w, y = 24 + Math.floor(q / g.pc) * CARD.h, W = CARD.w - 18;
      const name = it.name.length > 23 ? it.name.slice(0, 22) + '…' : it.name;
      G.append(node(`<g class="card" data-p="item:${esc(it.slug)}" style="--k:${k}"><g transform="translate(${x - W / 2} ${y})"><rect class="card__ring" x="-5" y="-5" width="${W + 10}" height="140" rx="9"/><rect width="${W}" height="108" rx="5" fill="var(--s-screen)"/>${it.cover ? `<image href="${esc(it.cover)}" width="${W}" height="108" preserveAspectRatio="xMidYMin slice" clip-path="inset(0 round 5px)"/>` : `<text x="${W / 2}" y="60" text-anchor="middle" font-size="13" fill="${it.color}">${esc(name)}</text>`}<circle cx="6" cy="121" r="4" fill="${it.color}"/><text x="16" y="125.5" font-size="11.5" font-weight="600" fill="var(--s-page-ink)">${esc(name)}</text></g></g>`));
    });
    markCard();
  }
  const markCard = () => [...$('#album-cards').children].forEach((c, k) => c.classList.toggle('is-cur', page * per() + k === cur));
  const inAlbum = () => view === 'work' && folderId && !open;
  const dimmed = () => inAlbum() || !!sheet && !tall() || view === 'welcome';         // the room steps back while he asks, and behind a visitor's page
  function setPage(p) { const last = Math.max(0, Math.ceil(list.length / per()) - 1), q = Math.max(0, Math.min(last, p)); if (q === page) return false; const dir = q - page; page = q; paintAlbum(dir); return true; }

  /* ---------- what the owner does in each view. Hands are measured from the hips ---------- */
  function plan() {
    const sit = { x: SEAT, sit: true, back: true, type: true, l: [-64, -72], r: [64, -72] };
    if (coffee) return { x: 352, l: [-24, -118], r: REST.r, prop: ['mug', 'l'], look: 0.3 };
    if (inAlbum()) return { x: AT.x, l: [-104, AT.top - STAND + 3], r: [104, AT.top - STAND + 3], nod: 0.4, down: 4 };
    if (view === 'work' && !open) { const f = folders[cur] || folders[0], X = 1168; return { x: X, back: true, l: REST.l, r: [Math.min(160, f.x - X), FOLD.y + 88 - STAND], look: 0.6 }; }
    if (open || sheet) return { x: 448, l: [-56, 10], r: [26, -92], prop: ['mug', 'r'], look: 0.8 };      // stands aside, the screen belongs to the visitor
    if (view === 'guitars') return picked ? { x: 270, l: [-34, -20], r: [66, -72], hold: picked, look: 0.25, down: 3 } : { x: 276, back: true, l: [-96, -190], r: REST.r, look: -0.7 };
    if (view === 'music') return deck ? { ...sit, type: false, nod: 1 } : { x: 292, l: [-112, -34], r: REST.r, look: -0.8, nod: 1 };
    if (view === 'games') return { x: 1160, l: [-18, -62], r: [22, -62], prop: ['pad', 'm'], look: 0.8, jitter: true };
    if (view === 'films') return { x: 1030, back: true, l: [-52, -8], r: [104, -226], look: 0.2 };
    if (view === 'books') return { x: 1162, l: [-38, -66], r: [38, -66], prop: ['book', 'm'], down: 7 };
    if (view === 'about' || view === 'welcome') return calm || who.there && performance.now() - who.since > 3200 ? { x: SEAT, l: [36, -66], r: [-36, -74], look: 0.15 } : { x: SEAT, l: [-56, -2], r: [96, -186], wave: true, look: 0.15 };
    if (view === 'contact') return { x: 1010, l: [-58, 14], r: [30, -72], prop: ['phone', 'r'], look: 0.45, down: 3 };
    return sit;                                       // home, a project on the screen, the career log
  }

  /* ---------- camera: centre and size of the subject, and the part of the screen that is free ---------- */
  function shot() {
    const t = tall(), side = t ? [0.5, 0.25, 0.96, 0.36] : [0.31, 0.53, 0.56, 0.8], f = (x, y, w, h, r = side) => ({ x, y, w, h, r });
    if (inAlbum()) { const { w, h } = size(); return f(AT.x, AT.top + (h - 124) / 2, w + 24, h + 140, t ? [0.5, 0.45, 0.95, 0.44] : [0.635, 0.54, 0.7, 0.78]); }
    const top = Math.max(vh * 0.36, 240);                                    // where the project sheet starts on a phone
    if (view === 'work' && open) return (t ? f(750, 330, 470, 222, [0.5, (top + 56) / 2 / vh, 0.96, (top - 72) / vh]) : f(706, 356, 590, 330, [0.31, 0.53, 0.59, 0.8]));
    if (sheet) return t ? f(750, 330, 470, 222, [0.5, 0.23, 0.96, 0.32]) : f(696, 334, 580, 270, [0.5, (vh + 76) / 2 / vh, 0.98, (vh - 92) / vh]);
    if (view === 'work') return t ? f(1385, 335, 400, 420, [0.5, 0.42, 0.96, 0.5]) : f(1320, 430, 520, 600, [0.64, 0.53, 0.66, 0.84]);
    if (view === 'experience') return t ? f(1068, 355, 130, 200) : f(1034, 366, 240, 250, [0.255, 0.54, 0.46, 0.8]);
    if (view === 'about' || view === 'welcome') return f(765, 470, 420, 540, t ? side : [0.25, 0.53, 0.46, 0.82]);
    const card = t && view === 'contact' ? document.querySelector('.contact').getBoundingClientRect().top - 60 : 0;      // room above the card: the owner if he fits, else the shelf
    if (view === 'contact') return t ? (card > 130 ? f(1010, 345, 260, 150, [0.5, (60 + card / 2) / vh, 0.9, card / vh]) : f(1400, 330, 360, 380, [0.5, 0.2, 0.96, 0.4])) : f(1000, 480, 420, 520, [0.72, 0.52, 0.5, 0.82]);
    if (view === 'music') return deck ? f(750, 157, 204, 122, t ? [0.5, 0.27, 0.98, 0.34] : [0.35, 0.53, 0.58, 0.78]) : f(230, 480, 380, 460);
    if (view === 'games') return f(1330, 480, 440, 460);
    if (view === 'films') return f(1040, 200, 380, 290);
    if (view === 'books') return f(1310, 330, 420, 400);
    if (view === 'guitars') return f(290, 400, 560, 660);
    if (t) return f(750 + pan * 420, 410, 740, 640, [0.5, Math.max(0.35, (84 + 360 * Math.min(vw / 740, 0.56 * vh / 640)) / vh), 1, 0.56]);      // lower when the posters would reach the header keys
    const head = 92 / vh, foot = 0.855;                                      // the wall starts below the header keys
    return f(800, 396, 1560, 700, [0.5, (head + foot) / 2, 0.98, foot - head]);
  }
  function aim() {
    const s = shot(), k = Math.min(s.r[2] * vw / s.w, s.r[3] * vh / s.h);
    C.x.t = s.x; C.y.t = s.y; C.s.t = Math.log(k) * 100; C.ox.t = s.r[0] * 1000; C.oy.t = s.r[1] * 1000; wake();
  }
  const settle = () => { for (const k in C) { C[k].v = C[k].t; C[k].d = 0; } };
  const place = (x, y) => { const k = Math.exp(C.s.v / 100); return [(x - C.x.v) * k + C.ox.v / 1000 * vw, (y - C.y.v) * k + C.oy.v / 1000 * vh]; };
  function resize() { vw = svg.clientWidth || innerWidth; vh = svg.clientHeight || innerHeight; page = Math.floor(cur / per()); if (inAlbum()) paintAlbum(); aim(); settle(); arrange(); }

  /* ---------- screens ---------- */
  function paintWide() {
    const G = $('#shown'); const it = open || sheet; $('#code').style.display = it ? 'none' : ''; G.replaceChildren(); if (!it) return;
    G.append(node(`<g>${`<rect x="${WIDE.x}" y="${WIDE.y}" width="${WIDE.w}" height="${WIDE.h}" rx="3" fill="var(--s-screen)"/>`}${it.cover ? `<image href="${esc(it.cover)}" x="${WIDE.x}" y="${WIDE.y}" width="${WIDE.w}" height="${WIDE.h}" preserveAspectRatio="xMidYMin slice"/>` : `<text x="750" y="330" text-anchor="middle" font-size="30" font-weight="700" fill="${it.color}">${esc(it.name)}</text>`}</g>`));
  }
  const rowsOf = (s) => [...svg.querySelectorAll(s)];
  const jobRows = rowsOf('.job-row'), codeRows = rowsOf('.code'), tiles = rowsOf('.tile'); let job = 0, tile = -1;
  const paintLog = () => jobRows.forEach((r, i) => r.classList.toggle('is-on', view === 'experience' && i === job));
  const paintCode = () => codeRows.forEach((r, i) => { r.style.opacity = i < typed ? 1 : 0; });

  function arrange() {
    const on = inAlbum(), f = folders.find((q) => q.id === folderId);
    A.x.t = on ? AT.x : f ? f.x : A.x.t; A.y.t = on ? AT.top : FOLD.y + 30; A.s.t = on ? 100 : 0;
    veil.classList.toggle('is-on', !!dimmed()); album.classList.toggle('is-on', !!on);
    folders.forEach((q, i) => { q.lift.t = on && q === f ? -40 : view === 'work' && !folderId && i === cur || q.hover ? -9 : 0; q.el.classList.toggle('is-out', !!on && q === f); });
    person.classList.toggle('is-above', !!on);
    order(); wake();
  }
  /* The owner sits behind the chair back, walks in front of it, and stands behind the album. */
  function order() {
    const up = !(who.x === SEAT && who.back && plan().sit), wantVeil = dimmed();
    const seq = up ? wantVeil ? [seat, veil, person, album] : [seat, person, veil, album] : [person, seat, veil, album], now = [...cam.children].slice(1);
    if (seq.some((n, i) => now[i] !== n)) cam.append(...seq);
  }

  /* ---------- drawing the owner ---------- */
  function limb(p, sx, sy, hx, hy, a, b, bend) {
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 1; const max = a + b - 0.5;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const c = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), t = Math.atan2(dy, dx) + bend * Math.acos(c);
    p.setAttribute('d', `M${sx.toFixed(1)} ${sy.toFixed(1)}L${(sx + Math.cos(t) * a).toFixed(1)} ${(sy + Math.sin(t) * a).toFixed(1)}L${(sx + dx).toFixed(1)} ${(sy + dy).toFixed(1)}`);
    return [sx + dx, sy + dy];
  }
  /* An arm reaching towards the viewer looks shorter, and a raised one hangs from the hand. */
  function arm(s, sx, sy, [hx, hy], out) {
    const d = Math.hypot(hx - sx, hy - sy), a = Math.min(78, d * 0.58 + 14), up = Math.max(-1, Math.min(1, (hy - sy + 14) / 22));
    const end = limb(P['arm-' + s], sx, sy, hx, hy, a, a, out * (up < 0 ? -1 : 1) * Math.abs(up));
    const line = P['arm-' + s].getAttribute('d'); P['edge-' + s].setAttribute('d', line); P['shine-' + s].setAttribute('d', line); P['shine-' + s].setAttribute('stroke-dasharray', `${(a * 0.3).toFixed(1)} ${(a * 0.55).toFixed(1)}`); P['shine-' + s].setAttribute('stroke-dashoffset', (-a * 0.3).toFixed(1)); return end;
  }
  const move = (n, x, y, r = 0) => n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${r ? ` rotate(${r.toFixed(1)})` : ''}`);
  let shownBack = null, shownProp = null, pluck = 0, fret = 0;
  function person_(g, t) {
    const w = who.walk, hip = B.hip.v - Math.abs(Math.cos(who.step)) * 5 * w, x = who.x, back = who.there ? !!g.back : false;
    if (back !== shownBack) { shownBack = back; person.classList.toggle('is-back', back); if (back) person.insertBefore(P['me-arms'], P['me-body']); else person.insertBefore(P['me-arms'], P['me-prop']); }
    const live = calm || !who.there ? 0 : 1, nod = live * (g.nod || 0) * Math.sin(t * 5.2) * 2.4;
    move(P['me-body'], x, hip); move(P['me-head'], B.hx.v + nod * 0.6, -185 + (g.down || 0) + Math.abs(nod) * 0.5, B.hr.v + nod);
    move(P['me-face'], B.look.v * 4, 0);
    P['me-eyes'].setAttribute('transform', `scale(1 ${live && t % 4.3 < 0.12 ? 0.15 : 1})`);
    const sitting = who.there && !!g.sit || hip > 545; P['me-legs'].style.display = sitting ? 'none' : ''; P['me-shade'].style.display = sitting ? 'none' : ''; P['me-shade'].setAttribute('cx', x);
    if (!sitting) [['l', -1], ['r', 1]].forEach(([s, k]) => { const a = who.step + (k > 0 ? Math.PI : 0), fx = x + k * 26 * (1 - w * 0.6) + Math.sin(a) * 36 * w, fy = FLOOR - 6 - Math.max(0, Math.cos(a)) * 16 * w; limb(P['leg-' + s], x + k * 25, hip + 8, fx, fy - 8, 104, 104, who.dir < 0 && w > 0.1 ? 1 : who.dir > 0 && w > 0.1 ? -1 : -k * 0.2); move(P['shoe-' + s], fx + who.dir * 5 * w, fy + 6); });
    let l = [x + B.lx.v, hip + B.ly.v], r = [x + B.rx.v, hip + B.ry.v];
    if (live) {
      if (g.type) { l[1] += Math.sin(t * 17) * 2.6 * (Math.sin(t * 1.9) > -0.5); r[1] += Math.sin(t * 21 + 1) * 2.6 * (Math.sin(t * 1.4 + 1) > -0.5); r[0] += Math.sin(t * 0.8) * 5; }
      if (g.wave) r[0] += Math.sin(t * 7) * 13;
      if (g.hold && ringing) { l[1] += pluck * 15; r[0] -= fret * 5; r[1] += fret * 2.6; }
      if (g.jitter) { l[1] += Math.sin(t * 13) * 1.6; r[1] += Math.sin(t * 16) * 1.6; }
    }
    if (w > 0.02) { l[0] += Math.sin(who.step + Math.PI) * 24 * w; r[0] += Math.sin(who.step) * 24 * w; }
    l = arm('l', x - 46, hip - 114, l, 1); r = arm('r', x + 46, hip - 114, r, -1);
    move(P['hand-l'], ...l); move(P['hand-r'], ...r);
    const prop = who.there && g.prop ? g.prop[0] : null; if (prop !== shownProp) { shownProp = prop; for (const k in props) props[k].style.display = k === prop ? '' : 'none'; svg.classList.toggle('has-phone', prop === 'phone'); }
    if (prop) { const q = g.prop[1], at = q === 'l' ? l : q === 'r' ? r : [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]; move(props[prop], at[0], at[1]); }
  }

  /* ---------- frame ---------- */
  let raf = 0, last = 0, timer = 0, lastTouch = performance.now(), lastType = 0;
  function wake() { if (!raf) { clearTimeout(timer); timer = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; if (document.hidden) { last = 0; return; }
    const dt = last && now - last < 200 ? Math.min(0.05, (now - last) / 1000) : 1 / 60, t = now / 1000, g = plan(); last = now;
    let on = false; const st = (s) => { if (s.step(dt, calm)) on = true; };
    for (const k in C) st(C[k]); for (const k in A) st(A[k]);

    // walk first, then take the pose
    const gap = g.x - who.x, was = who.there; who.there = Math.abs(gap) < 1.5; if (!was || view !== who.at) { who.since = now; who.at = view; }
    if (who.there) who.x = g.x;
    else if (calm) { who.x = g.x; who.there = true; }
    else { on = true; if (B.hip.v < 530) { const v = Math.sign(gap) * Math.min(640, Math.max(90, Math.abs(gap) * 7)); who.dir = Math.sign(gap); who.x += Math.abs(v * dt) > Math.abs(gap) ? gap : v * dt; who.step += Math.abs(v) * dt / 36; who.walk = Math.min(1, who.walk + dt * 9); } }
    if (who.there && who.walk > 0) { who.walk = calm ? 0 : Math.max(0, who.walk - dt * 7); on = true; }
    B.hip.t = who.there && g.sit ? SIT : STAND;
    const L = who.there ? g.l : REST.l, R = who.there ? g.r : REST.r;
    B.lx.t = L[0]; B.ly.t = L[1]; B.rx.t = R[0]; B.ry.t = R[1]; B.look.t = who.there ? g.look || 0 : who.dir; B.hr.t = who.there ? (g.back ? (g.look || 0) * 7 : 0) : who.dir * 3;
    for (const k in B) if (k !== 'look') st(B[k]);
    if (Math.abs(B.look.v - B.look.t) > 0.01) { B.look.v += (B.look.t - B.look.v) * (calm ? 1 : Math.min(1, dt * 10)); on = true; }
    if (was !== who.there || on) order();

    // a guitar goes from the wall to the hands and back
    for (const q of guitars) {
      const held = who.there && g.hold === q.id, to = held ? [who.x - 30, B.hip.v - 22, 62] : q.home;
      if (held && q.el.parentNode !== P['me-hold']) P['me-hold'].append(q.el);
      [q.x.t, q.y.t, q.r.t] = to; st(q.x); st(q.y); st(q.r); q.el.setAttribute('transform', `translate(${q.x.v.toFixed(1)} ${q.y.v.toFixed(1)}) rotate(${q.r.v.toFixed(1)}) scale(${(0.86 + q.r.v / 62 * 0.14).toFixed(3)})`);
      if (!held && q.el.parentNode !== guitarsG && Math.abs(q.r.v) < 0.5) guitarsG.append(q.el);
    }
    for (const f of folders) { st(f.lift); move(f.el, 0, f.lift.v); }
    pluck *= Math.exp(-dt * 11); person_(g, t);

    const k = Math.exp(C.s.v / 100);
    cam.setAttribute('transform', `translate(${(C.ox.v / 1000 * vw - C.x.v * k).toFixed(2)} ${(C.oy.v / 1000 * vh - C.y.v * k).toFixed(2)}) scale(${k.toFixed(4)})`);
    move(album, A.x.v, A.y.v); album.setAttribute('transform', album.getAttribute('transform') + ` scale(${Math.max(0.001, A.s.v / 100).toFixed(3)})`); album.style.display = A.s.v < 1 ? 'none' : '';
    if (view === 'home') hooks.pins(PINS.map(([id, x, y]) => [id, ...place(x, y)]));
    if (view === 'music' && deck) { const a = place(TOP.x, TOP.y), b = place(TOP.x + TOP.w, TOP.y + TOP.h); hooks.screen({ x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }); }

    if (open || sheet) { const a = place(WIDE.x, WIDE.y), b = place(WIDE.x + WIDE.w, WIDE.y + WIDE.h); hooks.live({ x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }); }

    if (coffee && now > coffee) { coffee = 0; svg.classList.remove('is-brewing'); aim(); on = true; }
    if (!calm && !open && !sheet && who.there && g.type && now - lastType > 700) { lastType = now; typed = typed > codeRows.length + 3 ? 2 : typed + 1; paintCode(); }
    const q = Math.floor(t / 2.6) % tiles.length; if (q !== tile && (calm ? tile < 0 : true)) { tile = q; tiles.forEach((n, i) => n.classList.toggle('is-on', i === q)); }

    if (on || ringing) raf = requestAnimationFrame(frame);
    else if (!calm && !inAlbum() && (now - lastTouch < 40000 || playing || coffee)) timer = setTimeout(wake, 45);      // typing, blinking: about 20 frames a second while someone is here
    else last = 0;
  }
  const PINS = [['guitars', 125, 84], ['music', 112, 392], ['experience', 1068, 262], ['films', 1042, 56], ['about', SEAT, 366], ['contact', 1143, 446], ['work', 1390, 288], ['books', 1500, 168], ['games', 1508, 452]];

  /* ---------- picking ---------- */
  const OK = { home: /^(spot|folder|guitar)/, guitars: /^guitar/, games: /^spot:games/, music: /^spot:(music|deck)/, films: /^$/, books: /^$/, about: /^$/, contact: /^$/, experience: /^$/ };
  function hit(cx, cy) {
    const e = document.elementFromPoint(cx, cy), n = e && svg.contains(e) ? e.closest('[data-p]') : null; if (!n) return null;
    const p = n.dataset.p, ok = view === 'work' ? (open ? /^$/ : folderId ? /^item/ : /^folder/) : OK[view] || /^$/; if (!ok.test(p)) return null;
    const i = p.indexOf(':'); return { kind: p.slice(0, i), id: p.slice(i + 1), n };
  }
  const say = (h) => (h ? h.kind === 'item' ? { item: { slug: h.id } } : view === 'home' && h.kind !== 'spot' ? { spot: h.kind === 'folder' ? 'work' : 'guitars', [h.kind]: h.id } : { [h.kind]: h.id } : null);
  let hot = null;
  function setHot(h) { if ((h && h.n) === hot) return; hot = h && h.n; folders.forEach((f) => { f.hover = view === 'work' && h && h.id === f.id; }); svg.style.cursor = h ? 'pointer' : ''; hooks.hover(say(h)); arrange(); }

  paintLog(); paintCode(); for (const k in props) props[k].style.display = 'none';
  new ResizeObserver(resize).observe(svg); resize();
  const awake = () => { const w = performance.now() - lastTouch > 39000; lastTouch = performance.now(); if (w) wake(); };
  for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, awake, { passive: true });
  document.addEventListener('visibilitychange', wake);

  const api = {
    theme: wake, add() {}, at() {} /* the years are only in the 3D room */, wake, who, hit,
    show(v, title) { sheet = title ? { name: title, color: 'var(--s-pale)' } : null; paintWide(); if (v !== view) { view = v; coffee = 0; svg.classList.remove('is-brewing'); setHot(null); paintLog(); } arrange(); aim(); },
    folder(id, items) { const same = id === folderId && items.length === list.length; folderId = id; list = items; if (!same) { page = 0; if (id) { const f = folders.find((q) => q.id === id); if (A.s.v < 1) { A.x.v = f.x; A.y.v = FOLD.y + 30; } } } if (id) paintAlbum(); arrange(); aim(); },
    cursor(i) { cur = i; if (folderId) { if (!setPage(Math.floor(i / per()))) markCard(); } arrange(); },
    cols: () => grid().pc,
    scroll(dir) { const p = page + dir, n = per(); return p >= 0 && p * n < list.length ? p * n : null; },
    open(d) { open = d || null; paintWide(); arrange(); aim(); },
    job(i) { job = i; paintLog(); }, note() {},
    guitar(id) { picked = id; arrange(); },
    strum(id, notes, start, ctx) {                     // notes: [seconds, string]; follows the audio clock
      clearInterval(api.follow); ringing = !!notes; svg.classList.toggle('is-ringing', ringing); if (!notes) return; let i = 0;
      api.follow = setInterval(() => { const t = ctx.currentTime - start; while (i < notes.length && notes[i][0] <= t) { pluck = 1; fret = notes[i][1] - 2.5; i++; } if (i >= notes.length && t > notes[notes.length - 1][0] + 1.5) { clearInterval(api.follow); ringing = false; svg.classList.remove('is-ringing'); } }, 16); wake();
    },
    deck(on) { deck = on; aim(); }, play(on, s) { playing = on; svg.classList.toggle('is-playing', on); if (s) $('#song').textContent = s.title; wake(); },
    brew() { if (view !== 'home') return; coffee = performance.now() + (calm ? 1500 : 5200); svg.classList.add('is-brewing'); wake(); },
    pan(by) { pan = Math.max(-1, Math.min(1, pan + by)); aim(); },
    pointer(cx, cy) { setHot(hit(cx, cy)); }, tap(cx, cy) { hooks.pick(say(hit(cx, cy)) || { empty: true }); }, leave() { setHot(null); }
  };
  return api;
}
