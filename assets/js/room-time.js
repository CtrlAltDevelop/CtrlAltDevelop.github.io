/* The room as it was: the jobs on the logs, the papers on their wall, the folders and how thick they were, and the numbers on the monitor,
   all from the dates in timeline.js. The computers are only a drawing of the years: one old laptop, then one monitor, then today's desk.
   room.js calls it with its own tools (kit); parts.at(stop) shows a stop of the timeline, parts.at(null) is today again. */
import { asOf } from './timeline.js?v=1';
const OLD = { x: -0.08, w: 0.36, d: 0.25, open: -0.22 }, ONE = { x: -0.08, y: 0.99, z: -0.16, w: 0.7, h: 0.4375 };
const LAPTOP_JOBS = 0, ONE_MONITOR_JOBS = 2;      // the drawing changes with the jobs: up to so many of them, it is that desk

export function furnishPast(desk, { THREE, c, put, group, box, plain, drawn, bar, parts }, { jobs, folders }) {
  const dark = () => plain(c('black')), blank = () => plain(c('screen'));

  /* ---------- an old laptop: thick, with a small screen. It shows a signal, and later the first code below it ---------- */
  const old = group(desk, OLD.x, 0.643, 0.12, 1, 0.12); put(box(OLD.w, 0.03, OLD.d), c('dim'), old, 0, 0.015, 0); put(new THREE.PlaneGeometry(OLD.w * 0.88, OLD.d * 0.46).rotateX(-Math.PI / 2), dark(), old, 0, 0.0305, -0.035); put(box(0.08, 0.002, 0.05), c('lav'), old, 0, 0.031, 0.075);
  const lid = group(old, 0, 0.03, -OLD.d / 2); lid.rotation.x = OLD.open; put(box(OLD.w, 0.26, 0.018), c('dim'), lid, 0, 0.13, 0); put(new THREE.PlaneGeometry(OLD.w * 0.93, 0.238), dark(), lid, 0, 0.132, 0.0095);
  const oldFace = put(new THREE.PlaneGeometry(0.28, 0.2), blank(), lid, 0, 0.138, 0.0105);
  const signal = (code) => drawn(0.28, 0.2, (g, w, h) => {
    g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.fillStyle = c('glass'); g.fillRect(0, 0, w, h * 0.09); const y = h * (code ? 0.3 : 0.55); g.strokeStyle = c('cactus'); g.lineWidth = h * 0.016; g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i <= 300; i++) { const p = i / 300 * 5 % 1, up = p > 0.4 && p < 0.45 ? 0.25 : p >= 0.45 && p < 0.53 ? -1 : p >= 0.53 && p < 0.58 ? 0.4 : 0; g[i ? 'lineTo' : 'moveTo'](w * (0.05 + i / 300 * 0.9), y + up * h * (code ? 0.13 : 0.26)); } g.stroke();
    if (code) [['coral', 0.05, 0.16, 'cyan', 0.2], ['lav', 0.1, 0.2, 'yellow', 0.14], ['cyan', 0.1, 0.12, 'lav', 0.26], ['coral', 0.05, 0.1, 'lav', 0.12]].forEach(([a, x, u, b, v], i) => { const at = h * (0.52 + i * 0.11); bar(g, c(a), w * x, at, w * u, h * 0.04); bar(g, c(b), w * (x + u + 0.03), at, w * v, h * 0.04); });
  });

  /* ---------- one plain monitor ---------- */
  const one = group(desk, ONE.x, 0, ONE.z); put(box(0.24, 0.014, 0.16), c('black'), one, 0, 0.65, 0); put(box(0.05, 0.2, 0.03), c('black'), one, 0, 0.74, -0.02); put(box(ONE.w + 0.04, ONE.h + 0.04, 0.03), dark(), one, 0, ONE.y, 0);
  const oneFace = put(new THREE.PlaneGeometry(ONE.w, ONE.h), blank(), one, 0, ONE.y, 0.0155); old.visible = one.visible = false;

  const paint = (n, m) => { if (n.material.map) n.material.map.dispose(); n.material.dispose(); n.material = m; };
  const rowsBy = (released) => { const cards = [...document.querySelectorAll('#catalog .pkg')], count = (id, by) => cards.filter((k) => (k.dataset.folder || k.dataset.kind) === id && by(k.dataset.slug)).length; return folders.map(({ id, name }) => ({ id, name, n: count(id, released), all: count(id, () => true) })); };
  let left = null, was = false;
  /* returns what was not there a moment ago, so that room.js can let it drop into its place */
  parts.at = (stop) => {
    const past = stop && asOf(stop), came = [], show = (g, on) => { if (on && !g.visible) came.push(g); g.visible = on; }; if (!past && !was) return came; was = !!past;
    /* the newest job of that day was still going on, so its line ends as the one of today does */
    const list = past ? jobs.slice(jobs.length - past.jobs).map((j, i) => (i ? j : { ...j, when: `${j.when.split('–')[0]}–${jobs[0].when.split('–')[1]}` })) : jobs, laptop = !!past && list.length <= LAPTOP_JOBS, single = !!past && !laptop && list.length <= ONE_MONITOR_JOBS;
    show(old, laptop); show(one, single); show(parts.typing, !laptop); for (const g of [parts.gear, parts.phones]) show(g, !laptop && !single);
    show(parts.can, !past || past.cansat); for (const id in parts.hung) show(parts.hung[id], !past || (id === 'head' ? past.papers.length > 0 : past.papers.includes(id)));

    const rows = past ? rowsBy(past.released) : [];
    parts.folders.forEach((g, i) => { const k = past ? rows[i].n / rows[i].all : 1, [body, label] = g.children; show(g, k > 0); body.scale.x = 0.3 + 0.7 * k; label.scale.x = Math.min(1, body.scale.x * 1.5); });

    /* the monitor: the job of that day, and from the first release on the projects in numbers */
    const m = !past || laptop ? null : rows.some((r) => r.n) ? parts.screens.draw('count', { rows, past: true }) : parts.screens.draw('job', { job: list[0], past: true });
    if (left) { parts.left(null); left.map.dispose(); left.dispose(); left = null; }
    if (m && single) paint(oneFace, m); else if (m) parts.left(left = m);
    if (laptop) paint(oldFace, signal(past.day >= '2017'));
    parts.known = list; parts.tall(list); parts.cv(); return came;
  };
}
