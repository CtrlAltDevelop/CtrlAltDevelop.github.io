/* Everything drawn on the wall, as flat SVG. Colours are CSS variables from home.css, so the theme is only CSS.
   Scene units: the wall is 1600 wide, the floor starts at 720. */
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const FLOOR = 720, DESK = 500, SEAT = 750;
const box = (x, y, w, h, c, r = 4, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="var(--s-${c})" ${more}/>`;
const dot = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--s-${c})" ${more}/>`;
const path = (d, c, more = '') => `<path d="${d}" fill="var(--s-${c})" ${more}/>`;
const line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="var(--s-${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const text = (x, y, size, c, s, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="var(--s-${c})" ${more}>${esc(s)}</text>`;
const mirror = (half) => `<g>${half}<g transform="scale(-1 1)">${half}</g></g>`;

/* ---------- guitars: origin in the middle of the body, neck up, 250 tall ---------- */
const neck = (c, top) => box(-5, top, 10, -top - 20, c, 2) + [0.18, 0.33, 0.46, 0.58, 0.69, 0.79].map((k) => `<path d="M-5 ${top + (-top - 40) * k}h10" stroke="var(--s-black)" stroke-width="1.2" opacity=".5"/>`).join('');
const pegs = (y0) => mirror([0, 9, 18].map((d) => dot(11, y0 + d, 2.6, 'pale')).join(''));
const strings = '<path class="strings" d="M-2.4 -158V40M0 -158V40M2.4 -158V40" stroke="var(--s-pale)" stroke-width=".7" fill="none"/>';
const ROUND = 'M0 -58C22 -61 36 -50 34 -34C33 -20 25 -16 27 -4C29 9 45 13 45 34C45 55 25 65 0 65Z';
const GUITARS = {
  strat: () => path('M-8 -34C-10 -46 -20 -66 -30 -62C-41 -57 -32 -34 -34 -18C-36 0 -46 12 -44 34C-42 57 -20 65 2 64C28 63 45 52 42 28C40 10 31 2 31 -14C31 -28 37 -40 31 -47C23 -54 12 -44 8 -34Z', 'black') + path('M-6 -30C-16 -44 -24 -52 -27 -48C-31 -42 -22 -28 -23 -12C-24 4 -14 12 -12 28L20 44C28 40 25 20 20 8C16 -4 25 -24 22 -32C16 -36 11 -32 8 -30Z', 'pale') + neck('maple', -146) + path('M-6 -144L-8 -160C-8 -178 2 -186 10 -178C16 -170 8 -160 7 -144Z', 'maple') + [-168, -161, -154].map((y) => dot(-10, y, 2.4, 'pale')).join('') + [-14, 4, 22].map((y) => box(-10, y, 20, 5, 'black', 2.5)).join('') + box(-10, 34, 20, 7, 'dim', 2),
  semi: () => mirror(path('M0 -30L9 -30C12 -46 20 -62 32 -58C44 -52 31 -30 32 -14C33 2 48 8 48 32C48 55 26 65 0 65Z', 'honey') + line('M31 6C25 10 33 24 27 32', 'black', 2.4)) + neck('dim', -146) + path('M-7 -144L-10 -172L-4 -178L0 -173L4 -178L10 -172L7 -144Z', 'dim') + pegs(-168) + [-10, 14].map((y) => box(-11, y, 22, 9, 'black', 2)).join('') + box(-12, 34, 24, 4, 'pale', 2) + dot(28, 46, 3, 'black') + dot(36, 36, 3, 'black'),
  acoustic: () => mirror(path(ROUND, 'pale')) + mirror(line(ROUND.replace('Z', ''), 'black', 3)) + path('M8 -18C26 -14 28 6 14 16C10 8 6 2 14 -6Z', 'black') + dot(0, -12, 13, 'black') + neck('dim', -146) + path('M-7 -144L-9 -176H9L7 -144Z', 'dim') + pegs(-170) + box(-17, 34, 34, 6, 'black', 3),
  classical: () => mirror(path(ROUND, 'black')) + mirror(line(ROUND.replace('Z', ''), 'pale', 2)) + dot(0, -12, 15, 'pale') + dot(0, -12, 12, 'black') + neck('dim', -146) + path('M-7 -144L-9 -176H9L7 -144Z', 'dim') + box(-5, -172, 3, 24, 'black', 1.5) + box(2, -172, 3, 24, 'black', 1.5) + pegs(-170) + box(-17, 34, 34, 6, 'pale', 3)
};
export const guitar = (g) => `<g class="guitar" data-p="guitar:${g.id}"><rect x="-50" y="-185" width="100" height="255" fill="transparent"/>${(GUITARS[g.id] || GUITARS.acoustic)()}${strings}</g>`;

/* ---------- posters: 84 x 122 ---------- */
const POSTERS = {
  Friends: () => box(0, 0, 84, 122, 'violet', 3) + box(24, 22, 36, 44, 'yellow', 3) + box(31, 29, 22, 30, 'violet', 2) + dot(66, 52, 3, 'yellow') + text(42, 104, 13, 'pale', 'FRIENDS', 'text-anchor="middle"'),
  'Mr. Robot': () => box(0, 0, 84, 122, 'coral', 3) + path('M14 122C14 92 22 84 30 78C24 50 32 34 42 34C52 34 60 50 54 78C62 84 70 92 70 122Z', 'black') + line('M35 58H39M45 58H49', 'pale', 2.4) + text(42, 20, 11.5, 'black', 'MR. ROBOT', 'text-anchor="middle"'),
  'Recep İvedik': () => box(0, 0, 84, 122, 'lav', 3) + path('M20 44C20 16 64 16 64 44V60C64 92 20 92 20 60Z', 'skin') + path('M20 62C20 94 64 94 64 62C58 74 52 66 42 66C32 66 26 74 20 62Z', 'black', 'opacity=".32"') + path('M18 46C14 12 70 12 66 46C62 34 56 30 42 31C28 30 22 34 18 46Z', 'black') + line('M27 47Q42 41 57 47', 'black', 5.5) + dot(34, 54, 2.6, 'black') + dot(50, 54, 2.6, 'black') + line('M42 55V62', 'skin-d', 4) + path('M42 65C34 64 28 68 26 74C34 74 38 73 42 71C46 73 50 74 58 74C56 68 50 64 42 65Z', 'black') + text(42, 108, 10, 'black', 'RECEP İVEDİK', 'text-anchor="middle"')
};
const poster = (p, i) => `<g transform="translate(${896 + i * 98} 78)">${p.image ? `<image href="${esc(p.image)}" width="84" height="122" preserveAspectRatio="xMidYMid slice"/>` : (POSTERS[p.title] || (() => box(0, 0, 84, 122, 'furn-l', 3) + text(42, 66, 11, 'pale', p.title, 'text-anchor="middle"')))()}</g>`;

/* ---------- shelf ---------- */
export const FOLD = { x: 1256, y: 292, w: 46, h: 102, gap: 56 };
export const folder = (f, i) => `<g class="folder" data-p="folder:${f.id}"><g transform="translate(${FOLD.x + i * FOLD.gap} ${FOLD.y})"><rect width="${FOLD.w}" height="${FOLD.h}" rx="4" fill="${f.color}"/>${box(9, 12, 28, 58, 'pale', 3)}<text transform="translate(27.5 41) rotate(-90)" text-anchor="middle" font-size="11.5" fill="var(--s-black)">${esc(f.short)}</text>${dot(23, 86, 6, 'black')}</g></g>`;
const shelf = (fav) => {
  const [first, ...rest] = fav.books, H = [84, 78, 86, 72];
  return box(1228, 146, 344, 574, 'furn', 8) + box(1240, 158, 320, 112, 'furn-d', 3) + box(1240, 282, 320, 112, 'furn-d', 3) + box(1240, 406, 320, 168, 'furn-d', 3) + box(1240, 586, 156, 120, 'furn-l', 4) + box(1404, 586, 156, 120, 'furn-l', 4) + dot(1384, 646, 4, 'furn-d') + dot(1416, 646, 4, 'furn-d')
    + `<g data-p="spot:books"><rect x="1240" y="158" width="320" height="112" fill="transparent"/><g transform="translate(1262 186)"><rect width="60" height="84" rx="3" fill="${first.color}"/>${dot(41, 45, 9, 'yellow')}${path('M0 84V72L22 50L40 70L48 64L60 74V84Z', 'coral-d')}${first.title.split(' ').map((w, i) => text(6, 15 + i * 11, 9, 'pale', w)).join('')}</g>`
    + rest.map((b, i) => `<g transform="translate(${1340 + i * 32} ${270 - 98})"><rect width="28" height="98" rx="3" fill="${b.color}"/><text transform="translate(17 91) rotate(-90)" font-size="${b.title.length > 18 ? 5.7 : 9}" fill="var(--s-pale)">${esc(b.title)}</text></g>`).join('')
    + H.map((h, i) => box(1412 + i * 19, 270 - h, 16, h, ['furn-l', 'lav', 'coral', 'furn'][i], 2)).join('') + '</g>'
    + `<g data-p="spot:games"><rect x="1240" y="406" width="320" height="168" fill="transparent"/>${box(1258, 428, 212, 124, 'black', 6)}${box(1264, 434, 200, 112, 'screen', 3)}${box(1340, 552, 48, 22, 'black', 3)}<g id="tv">${fav.games.slice(0, 3).map((g, i) => `<g class="tile" transform="translate(${1276 + i * 61} 452)">${g.image ? `<image href="${esc(g.image)}" width="54" height="70" preserveAspectRatio="xMidYMid slice"/>` : `<rect width="54" height="70" rx="5" fill="${g.color}"/>${path('M0 48L54 30V65Q54 70 49 70H5Q0 70 0 65Z', 'black', 'opacity=".25"')}${g.title.split(' ').map((w, k, a) => text(5, 64 - (a.length - 1 - k) * 9, 7.5, 'pale', w)).join('')}`}</g>`).join('')}</g>`
    + path('M1496 462Q1488 520 1492 574H1500V462ZM1522 462Q1530 520 1526 574H1518V462Z', 'pale') + box(1500, 466, 18, 108, 'black', 3) + '</g>';
};

/* ---------- desk ---------- */
const CODE = [[0, [['coral', 34], ['cyan', 52], ['lav', 40]]], [1, [['lav', 26], ['yellow', 60]]], [2, [['coral', 40], ['pale', 34], ['cyan', 28]]], [2, [['cyan', 70], ['lav', 24]]], [3, [['pale', 30], ['yellow', 44], ['coral', 20]]], [3, [['lav', 58]]], [2, [['coral', 22], ['cyan', 46]]], [1, [['pale', 40]]], [1, [['coral', 30], ['yellow', 36], ['lav', 30]]], [0, [['lav', 18]]]];
const code = () => CODE.map(([ind, bits], i) => { let x = 612 + ind * 14; return `<g class="code">${bits.map(([c, w]) => { const s = box(x, 258 + i * 16, w, 6, c, 3); x += w + 7; return s; }).join('')}</g>`; }).join('');
const CANDLES = [[0, 24, 30], [1, 10, 34], [2, 18, 22], [3, -4, 32], [4, 6, 20], [5, -14, 28], [6, -22, 24]];
export const WIDE = { x: 526, y: 240, w: 448, h: 190 }, LOG = { x: 1016, y: 262, w: 104, h: 186 }, TOP = { x: 656, y: 104, w: 188, h: 105.75 };
const desk = (jobs, song) => `<ellipse cx="800" cy="440" rx="470" ry="210" fill="url(#glow)" class="night"/>`
  + box(470, DESK + 10, 700, 14, 'furn-d', 4) + [494, 1128].map((x) => box(x, 520, 16, 200, 'furn-d', 3)).join('') + box(980, 524, 130, 128, 'furn', 5) + box(990, 534, 110, 50, 'furn-l', 4) + box(990, 592, 110, 50, 'furn-l', 4) + box(1035, 556, 20, 4, 'furn-d', 2) + box(1035, 614, 20, 4, 'furn-d', 2)
  // top screen
  + `<g data-p="spot:deck">${box(742, 200, 16, 60, 'black', 0)}${box(TOP.x - 6, TOP.y - 6, TOP.w + 12, TOP.h + 12, 'black', 6)}${box(TOP.x, TOP.y, TOP.w, TOP.h, 'screen', 2)}<g id="eq">${Array.from({ length: 21 }, (_, i) => `<rect class="bar-eq" style="--i:${i}" x="${676 + i * 7.1}" y="132" width="4" height="34" rx="2" fill="var(--s-${i % 5 ? 'violet' : 'coral'})"/>`).join('')}</g><text id="song" x="750" y="188" text-anchor="middle" font-size="9.5" fill="var(--s-pale)">${esc(song.title)}</text></g>`
  // wide screen
  + `<g data-p="spot:code">${box(740, 430, 20, 64, 'black', 0)}${box(690, 488, 120, 8, 'black', 4)}${box(WIDE.x - 7, WIDE.y - 7, WIDE.w + 14, WIDE.h + 14, 'black', 8)}${box(WIDE.x, WIDE.y, WIDE.w, WIDE.h, 'screen', 3)}<g id="code">${box(WIDE.x, WIDE.y, 70, WIDE.h, 'glass', 3)}${[0, 1, 2, 3, 4, 5].map((i) => box(538 + (i % 3 ? 8 : 0), 258 + i * 16, 34 - (i * 7) % 15, 5, i === 1 ? 'coral' : 'dim', 2.5)).join('')}${code()}${box(866, 252, 92, 164, 'glass', 10)}${CANDLES.map(([i, y, h]) => box(878 + i * 10.4, 312 + y, 6, h, i % 3 === 1 ? 'coral' : 'cyan', 1.5)).join('')}${box(878, 386, 34, 16, 'coral', 5)}${box(916, 386, 34, 16, 'dim', 5)}</g><g id="shown"></g></g>`
  // tall screen
  + `<g data-p="spot:experience">${box(1060, 440, 16, 52, 'black', 0)}${box(1036, 488, 64, 8, 'black', 4)}${box(LOG.x - 6, LOG.y - 6, LOG.w + 12, LOG.h + 12, 'black', 6)}${box(LOG.x, LOG.y, LOG.w, LOG.h, 'screen', 2)}${text(1026, 279, 6, 'lav', '$ git log --graph')}${line(`M1032 296V${296 + (jobs.length - 1) * 26}`, 'violet', 2)}${jobs.map((j, i) => `<g class="job-row">${box(1040, 285 + i * 26, 74, 23, 'glass', 4, 'class="job-bg"')}${dot(1032, 296 + i * 26, 4, 'lav', 'class="job-dot"')}${text(1045, 295 + i * 26, 8, 'pale', j.org, 'font-weight="700"')}${text(1045, 304 + i * 26, 5, 'lav', j.date)}</g>`).join('')}</g>`
  + box(470, DESK - 8, 700, 20, 'furn-l', 5) + line('M486 491H1154', 'peach', 3, 'class="night"')
  // lamp, cup, cactus, phone, keyboard, mouse
  + `<g data-p="spot:lamp"><rect x="478" y="350" width="90" height="146" fill="transparent"/>${path('M560 398L470 492H640Z', 'yellow', 'opacity=".16" class="night"')}${box(494, 486, 44, 8, 'black', 4)}${line('M516 488L500 430L538 380', 'black', 5)}${path('M530 366L570 388L552 410L524 392Z', 'coral')}</g>`
  + box(600, 470, 20, 23, 'coral', 4) + line('M620 475Q630 481 620 487', 'coral', 4) + box(956, 476, 20, 18, 'coral', 3) + path('M960 476V458Q966 446 972 458V476Z', 'cactus') + `<g data-p="spot:contact" class="phone"><rect x="1126" y="440" width="36" height="56" fill="transparent"/>${box(1132, 452, 22, 42, 'black', 4)}${box(1134.5, 456, 17, 33, 'violet', 2)}</g>` + box(664, 484, 172, 9, 'lav', 3) + path('M862 493Q862 482 874 482Q886 482 886 493Z', 'lav');

/* ---------- left side ---------- */
const music = () => box(52, 566, 320, 132, 'furn', 6) + box(62, 576, 146, 112, 'furn-l', 4) + box(216, 576, 146, 112, 'furn-d', 4) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => box(224 + i * 12, 602 + (i * 5) % 9, 9, 86 - (i * 5) % 9, ['lav', 'violet', 'furn-l', 'coral', 'furn-l'][i % 5], 1)).join('') + dot(194, 632, 4, 'furn-d') + [74, 338].map((x) => box(x, 698, 10, 22, 'black', 2)).join('')
  + `<g data-p="spot:music"><rect x="66" y="406" width="150" height="160" fill="transparent"/>${line('M176 530Q196 520 188 494Q180 470 152 462', 'furn-l', 9)}${path('M166 474C146 474 122 494 100 504C78 482 78 424 104 402C126 420 148 456 166 456Z', 'lav')}<ellipse cx="102" cy="453" rx="17" ry="51" fill="var(--s-violet)"/>${dot(104, 453, 6, 'black')}${box(92, 536, 112, 30, 'violet', 5)}<g id="disc"><ellipse cx="142" cy="534" rx="42" ry="6" fill="var(--s-black)"/><ellipse class="label-dot" cx="142" cy="533" rx="12" ry="2.2" fill="var(--s-coral)"/></g></g>`
  + `<g data-p="spot:coffee">${box(256, 486, 84, 80, 'lav', 8)}${box(266, 520, 64, 38, 'black', 4)}${box(288, 512, 20, 14, 'dim', 3)}${dot(274, 500, 4, 'coral')}${dot(288, 500, 4, 'furn-d')}${box(289, 540, 18, 18, 'coral', 3)}<path id="stream" d="M298 526V542" stroke="var(--s-peach)" stroke-width="3" opacity="0"/></g>`;
const win = () => `<g class="window">${box(404, 72, 128, 160, 'black', 4)}<clipPath id="pane"><rect x="411" y="79" width="114" height="146"/></clipPath><g clip-path="url(#pane)">${box(411, 79, 114, 146, 'sky', 0)}<g class="moon">${dot(488, 118, 19, 'yellow')}${[[430, 100], [446, 142], [508, 164], [426, 172], [468, 96]].map(([x, y]) => dot(x, y, 1.5, 'pale')).join('')}</g>${path('M411 225V196Q440 178 468 196T525 190V225Z', 'wall')}<g class="sun">${dot(470, 140, 60, 'yellow', 'opacity=".5"')}</g><g class="drape drape--l">${box(411, 79, 58, 146, 'drape', 0)}${line('M426 80V224M442 80V224M458 80V224', 'drape-d', 2)}</g><g class="drape drape--r">${box(467, 79, 58, 146, 'drape', 0)}${line('M480 80V224M496 80V224M512 80V224', 'drape-d', 2)}</g><g class="sun">${dot(470, 140, 34, 'yellow', 'opacity=".22"')}</g></g>${box(396, 228, 144, 9, 'furn', 3)}</g>`;

export const chair = `<g id="chair">${box(745, 606, 10, 82, 'black', 2)}${line('M750 688L706 712M750 688L794 712M750 688V712', 'black', 8)}${[704, 750, 796].map((x) => dot(x, 714, 6, 'black')).join('')}${box(690, 598, 120, 16, 'furn-d', 8)}${box(702, 528, 96, 74, 'furn-l', 16)}${box(716, 542, 68, 46, 'furn', 10)}</g>`;

export const wall = (opts) => `<defs>
  <radialGradient id="glow"><stop offset="0" stop-color="var(--s-peach)" stop-opacity=".5"/><stop offset=".5" stop-color="var(--s-coral)" stop-opacity=".16"/><stop offset="1" stop-color="var(--s-coral)" stop-opacity="0"/></radialGradient>
  <radialGradient id="wash"><stop offset="0" stop-color="var(--s-violet)" stop-opacity=".34"/><stop offset="1" stop-color="var(--s-violet)" stop-opacity="0"/></radialGradient></defs>
  ${box(-4000, -4000, 9600, 4000 + FLOOR, 'wall', 0)}<ellipse cx="1420" cy="300" rx="900" ry="620" fill="url(#wash)"/>${box(-4000, FLOOR, 9600, 4000, 'floor', 0)}${box(-4000, FLOOR - 12, 9600, 12, 'furn-d', 0)}
  ${win()}<g data-p="spot:films">${opts.fav.posters.slice(0, 3).map(poster).join('')}</g>${music()}${shelf(opts.fav)}${desk(opts.jobs, opts.fav.jazz)}`;

const BAND = '<path d="M-37 0C-40 -58 40 -58 37 0" stroke="var(--s-lav)" stroke-width="6" fill="none"/>';
const CUPS = '<rect x="-45" y="-12" width="15" height="30" rx="7" fill="var(--s-lav)"/><rect x="30" y="-12" width="15" height="30" rx="7" fill="var(--s-lav)"/>';

/* ---------- the owner: parts are placed by scene.js ---------- */
export const me = `<ellipse id="me-shade" cy="${FLOOR + 6}" rx="70" ry="8" fill="var(--s-black)" opacity=".3"/>
<g id="me-legs">${['l', 'r'].map((s) => `<path id="leg-${s}" fill="none" stroke="var(--s-jeans)" stroke-width="37" stroke-linecap="round" stroke-linejoin="round"/><path id="shoe-${s}" d="M-17 0Q-17 -15 0 -15Q17 -15 17 0Z" fill="var(--s-pale)"/>`).join('')}</g>
<g id="me-body"><g id="me-torso"><path d="M-52 8C-68 -14 -65 -58 -57 -104Q-54 -130 -28 -136H28Q54 -130 57 -104C65 -58 68 -14 52 8Q49 19 36 19H-36Q-49 19 -52 8Z" fill="var(--s-hood)" stroke="var(--s-edge)" stroke-width="2.5"/>
  <g class="on-back"><path d="M-28 -136Q0 -96 28 -136Z" fill="var(--s-hood-d)"/><g font-size="10" font-weight="700" text-anchor="middle" fill="var(--s-black)">${[['Ctrl', -29, 24], ['Alt', 0, 24], ['D', 26, 18]].map(([t, x, w]) => `<rect x="${x - w / 2}" y="-92" width="${w}" height="17" rx="4" fill="var(--s-${t === 'D' ? 'coral' : 'pale'})"/><text x="${x}" y="-80" font-size="8.5">${t}</text>`).join('')}</g></g>
  <g class="on-front"><path d="M-24 -136Q0 -108 24 -136L18 -142H-18Z" fill="var(--s-hood-d)"/><path d="M-9 -122V-98M9 -122V-100" stroke="var(--s-pale)" stroke-width="2.6"/><path d="M-31 -24H31L38 8H-38Z" fill="var(--s-hood-d)" opacity=".55"/></g></g>
  <g id="me-head"><rect x="-16" y="26" width="32" height="28" rx="9" fill="var(--s-skin-d)"/>
    <g class="on-front">${BAND}
      <path d="M-35 6C-41 -44 -26 -52 0 -52C26 -52 41 -44 35 6Z" fill="var(--s-fade)"/>
      <g id="me-face">
        <path d="M-31 -14C-30 -38 30 -38 31 -14C33 0 34 6 33 14C31 33 17 45 0 45C-17 45 -31 33 -33 14C-34 6 -33 0 -31 -14Z" fill="var(--s-skin)"/>
        <path d="M-33 8C-33 34 -17 45 0 45C17 45 33 34 33 8C30 19 23 23 14 18C7 14.5 -7 14.5 -14 18C-23 23 -30 19 -33 8Z" fill="var(--s-hair)" opacity=".46"/>
        <path d="M-13 23C-13 17 -5 15.5 0 17.5C5 15.5 13 17 13 23C8 20.5 -8 20.5 -13 23Z" fill="var(--s-hair)" opacity=".62"/>
        <path d="M-14 35C-6 33 6 33 14 35C11 42 6 45 0 45C-6 45 -11 42 -14 35Z" fill="var(--s-hair)" opacity=".3"/>
        <path d="M-11 23.5Q0 26 11 23.5Q7 32 0 32Q-7 32 -11 23.5Z" fill="#FBF6F2" stroke="#B4665C" stroke-width="2" stroke-linejoin="round"/>
        <path d="M-2 0C-3 6 -6 9 -5 11.5Q0 14.5 5 11.5" stroke="var(--s-skin-d)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <g id="me-eyes">${[-13, 13].map((x) => `<ellipse cx="${x}" cy="0" rx="5.6" ry="3.7" fill="#FBF6F2"/><circle cx="${x}" cy="0" r="3.3" fill="#3B2218"/><path d="M${x - 6} -1.2Q${x} -5.6 ${x + 6} -1.2" stroke="var(--s-hair)" stroke-width="1.8" stroke-linecap="round" fill="none"/>`).join('')}</g>
        <path d="M-21 -8.5Q-14 -14.5 -6 -11L-6 -8.5Q-14 -11 -21 -7ZM21 -8.5Q14 -14.5 6 -11L6 -8.5Q14 -11 21 -7Z" fill="var(--s-hair)" stroke="var(--s-hair)" stroke-width="1.4" stroke-linejoin="round"/>
      </g>
      <path d="M-33 -20C-37 -38 -34 -53 -21 -58C-6 -68 17 -69 28 -61C39 -53 37 -34 33 -19C31 -25 29 -29 25 -31C12 -35 -4 -30 -17 -33C-25 -34 -31 -28 -33 -20Z" fill="var(--s-hair)"/>
      <path d="M-22 -43C-15 -54 -2 -59 10 -59M-9 -41C0 -51 13 -54 24 -50M9 -40C17 -46 24 -45 29 -40" stroke="var(--s-hair-l)" stroke-width="2" stroke-linecap="round" fill="none"/></g>
    <g class="on-back"><path d="M-35 0C-40 -48 40 -48 35 0C35 24 24 36 0 36C-24 36 -35 24 -35 0Z" fill="var(--s-fade)"/><path d="M-35 -8C-41 -42 -30 -57 -6 -59C18 -62 38 -50 36 -10C34 10 22 17 0 17C-22 17 -33 10 -35 -8Z" fill="var(--s-hair)"/><path d="M-20 -40C-12 -50 2 -53 14 -50M-6 -30C4 -37 16 -38 25 -32M-22 -16C-14 -22 -4 -23 4 -20" stroke="var(--s-hair-l)" stroke-width="2" stroke-linecap="round" fill="none"/>${BAND}</g>
    ${CUPS}</g></g>
<g id="me-hold"></g>
<g id="me-arms">${['l', 'r'].map((s) => `<path id="edge-${s}" fill="none" stroke="var(--s-edge)" stroke-width="37" stroke-linecap="round" stroke-linejoin="round"/><path id="arm-${s}" fill="none" stroke="var(--s-hood-m)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><circle id="hand-${s}" r="11.5" fill="var(--s-skin)"/>`).join('')}</g>
<g id="me-prop">
  <g data-prop="phone">${box(-10, -34, 20, 38, 'black', 4)}${box(-7.5, -30, 15, 29, 'cyan', 2)}</g>
  <g data-prop="mug">${box(-11, -22, 22, 25, 'pale', 4)}</g>
  <g data-prop="pad"><path d="M-26 -10Q-30 -14 -20 -16H20Q30 -14 26 -10L32 8Q28 16 18 4H-18Q-28 16 -32 8Z" fill="var(--s-pale)"/>${dot(-9, -4, 4, 'black')}${dot(9, -4, 4, 'black')}</g>
  <g data-prop="book"><path d="M-40 -34Q-20 -42 0 -32Q20 -42 40 -34V18Q20 10 0 20Q-20 10 -40 18Z" fill="${'#D98A5A'}"/><path d="M0 -32V20" stroke="var(--s-black)" stroke-width="2" opacity=".4"/></g></g>`;
