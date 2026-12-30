/* Home page behaviour. The HTML holds all the content and is the only source for it:
   this file reads the project cards out of the page, turns the sections into views,
   and drives the room (room.js, or scene.js without 3D). If neither loads, the list layout takes over. */
import fav, { youtubeId } from './favourites.js?v=20261229c';
import { createOutside } from './outside.js?v=6';
import { t } from './i18n.js?v=1';
import { say } from './say.js?v=1';
import { SEASONS, season, byDate, picked, pick } from './season.js?v=1';
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = root.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

root.classList.add('stage', 'first');      // first: the view the page opens on is there at once; building the room would hold its fade back
if (calm) root.classList.add('still');
$('#year').textContent = new Date().getFullYear();

/* ---------- the catalogue, read from the cards ---------- */
const COLORS = { Flutter: '#54C5F8', Dart: '#3FA9E0', Python: '#FFD54A', JavaScript: '#F2E14C' };
function language(card) {
  const tags = $$('.tags li', card).map((t) => t.textContent);
  if (card.dataset.kind === 'python') return 'Python';
  if (tags.some((t) => /flutter/i.test(t))) return 'Flutter';
  if (card.dataset.kind === 'flutter') return tags.some((t) => /dart/i.test(t)) ? 'Dart' : 'Flutter';
  return tags.some((t) => /javascript/i.test(t)) ? 'JavaScript' : 'Python';
}
function readCard(card) {
  const link = (re) => $$('.pkg__links a', card).map((a) => a.getAttribute('href')).find((h) => re.test(h));
  const name = $('.pkg__name', card).textContent.trim(), lang = language(card);
  card.dataset.slug ||= name;
  card.dataset.kind ||= 'project';
  const img = $('.pkg__cover', card);
  return {
    card, name, lang, color: COLORS[lang], slug: card.dataset.slug, folder: card.dataset.folder || card.dataset.kind,
    cover: img && img.getAttribute('src'),
    desc: $('.pkg__desc', card).textContent.trim(),
    tags: $$('.tags li', card).map((t) => t.textContent).join(' '),
    site: link(/^\//), out: link(/^https:/),
    pub: (link(/pub\.dev\/packages\//) || '').split('/').pop(), pypi: (link(/pypi\.org\/project\//) || '').split('/').filter(Boolean).pop()
  };
}
const all = $$('#catalog .pkg').map(readCard);

/* ---------- state ---------- */
const FOLDERS = [
  { id: 'flutter', name: 'Dart & Flutter', short: 'Flutter', color: '#4A5688', desc: 'Packages published on pub.dev.' },
  { id: 'python', name: 'Python', short: 'Python', color: '#74659E', desc: 'Packages published on PyPI.' },
  { id: 'project', name: 'Projects', short: 'Projects', color: '#4A456E', desc: 'Servers and apps that run on their own.' },
  { id: 'product', name: 'Products', short: 'Products', color: '#C9566A', desc: 'Apps built for a business.' },
  { id: 'personal', name: 'Personal', short: 'Personal', color: '#865A8E', desc: 'Things I made for myself and for fun.' }
];
/* who the visitor said they are: each has a page of that name on the main monitor */
const ROLES = $$('.view--screen').map((v) => v.dataset.view);
const VIEWS = ['welcome', ...ROLES, 'home', 'work', 'experience', 'about', 'contact', 'papers', 'music', 'guitars', 'games', 'films', 'books', 'city', 'time'];
const ABOUT = ['about-me', 'approach', 'stack', 'research', 'collaborations'];
const runner = $('#runner'), stageEl = $('#runner-stage');
const small = matchMedia('(max-width: 820px) and (max-aspect-ratio: 3/2), (max-aspect-ratio: 9/10), (max-height: 560px)');   // a phone, upright or on its side
let full = false, liveRect = null, liveWait = 0;
const state = { view: 'welcome', wall: 'home', role: null, straight: false, folder: null, list: all.slice(), cur: 0, layout: 'list', open: null, job: 0, note: 0 };
let world = null;
const inFolder = (id) => all.filter((x) => x.folder === id);

/* ---------- the larger features: each is one file with one stylesheet, loaded the first time it is needed ----------
   A file exports create(api) and returns what it offers. api is all it may know about this page. */
const watchers = [], made = {};
const FEATURES = { tour: 1, time: 1, live: 1, guide: 1, exchange: 1 };      // name: version
const api = {
  t, say, calm, local, small, root, all, state, run: runSite, go: (hash, more) => go(hash, more), get world() { return world; }, get outside() { return outside; },
  /* f(view, item) after every change of address */
  onGo(f) { watchers.push(f); }, feature
};
function feature(name) {
  return (made[name] ||= (async () => {
    const v = FEATURES[name], sheet = document.createElement('link'); sheet.rel = 'stylesheet'; sheet.href = `/assets/css/${name}.css?v=${v}`;
    const ready = new Promise((done) => { sheet.onload = sheet.onerror = done; }); document.head.append(sheet);
    const file = await import(`./${name}.js?v=${v}`); await ready; return file.create(api);
  })().catch((e) => { console.warn(`${name} did not load.`, e); made[name] = null; return null; }));
}
const startTour = () => feature('tour').then((f) => f && f.start());
document.addEventListener('click', (e) => { if (e.target.closest('[data-tour]')) startTour(); });

/* ---------- the city outside the window ---------- */
const outside = createOutside({ api, all, fav, calm, go, run: runSite, room: { umbrella: (taken) => world && world.umbrella && world.umbrella(taken) }, rest: (on) => world && world.rest && world.rest(on), fail: () => go('#work') });

/* ---------- tabs (roles, about) ---------- */
function tabs(name, onPick) {
  const bar = $(`[data-tabs="${name}"]`), btns = $$('[role="tab"]', bar);
  const panels = btns.map((b) => document.getElementById(b.getAttribute('aria-controls')));
  const pick = (i, focus) => {
    btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; panels[k].hidden = k !== i; });
    if (focus) btns[i].focus();
    btns[i].scrollIntoView({ block: 'nearest', inline: 'center' });
    bar.closest('.panel').scrollTop = 0;
    onPick(i);
  };
  bar.addEventListener('click', (e) => { const i = btns.indexOf(e.target.closest('[role="tab"]')); if (i >= 0) pick(i); });
  bar.addEventListener('keydown', (e) => {
    const at = btns.indexOf(document.activeElement), n = btns.length;
    const to = { ArrowRight: (at + 1) % n, ArrowLeft: (at + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || at < 0) return;
    e.preventDefault(); e.stopPropagation(); pick(to, true);
  });
  return { pick, count: btns.length };
}
const jobTabs = tabs('job', (i) => { state.job = i; if (world) world.job(i); });
const aboutTabs = tabs('about', (i) => { state.note = i; if (world) world.note(i, i ? ABOUT[i] : 'about'); });
/* ---------- routing ----------
   #work, #work/<folder>, #work/<project>, #guitars/<id>, #about, #stack ... every old anchor still lands. */
const ALIAS = { top: 'welcome', hero: 'welcome', main: 'welcome', 'open-source': 'work', story: 'experience' };
function parse(hash) {
  let to; try { to = decodeURIComponent(hash.replace(/^#/, '')); } catch (e) { return { view: 'welcome' }; }      // '#100%' is no address
  const [a, b] = to.split('/');
  if (a === 'products') return { view: 'work', item: 'product' };
  const v = ALIAS[a] || a;
  if (ABOUT.includes(v)) return { view: 'about', tab: ABOUT.indexOf(v) };
  if (VIEWS.includes(v)) return { view: v, item: b };
  return { view: 'welcome' };
}
/* in the 3D room the home page is four walls, all the way round: #home/left, #home, #home/right, #home/door. One is seen at a time */
const WALLS = ['home/left', 'home', 'home/right', 'home/door'], wallKeys = $$('.wall');
const beside = (dir) => WALLS[(WALLS.indexOf(state.wall) + dir + WALLS.length) % WALLS.length];
const paintWalls = () => wallKeys.forEach((a) => { const to = beside(+a.dataset.dir); a.hidden = !to; if (to) { a.href = '#' + to; $('span', a).textContent = a.dataset[to.split('/')[1] || 'middle']; } });
const turnWall = (dir) => { const to = root.classList.contains('room3d') && state.view === 'home' && beside(dir); if (to) go('#' + to, { focus: false }); return !!to; };
/* every way out leads to the page the visitor started from, and from there to the question */
const backTo = () => (state.view === 'home' || ROLES.includes(state.view) ? '#welcome' : '#' + (state.role || state.wall));
/* a project opened from a visitor's page closes back to that page, not through the folders */
const outOfItem = () => (state.straight && state.role ? '#' + state.role : state.folder ? '#work/' + state.folder : '#work');
/* on the way out the camera turns to the door, and he is asked about the umbrella; without an answer everything stays as it was */
let leaving = false;
function askUmbrella(hash) {
  world.show('door', '', 'door'); root.classList.add('is-asking');
  outside.question((yes) => { root.classList.remove('is-asking'); if (yes) { leaving = true; go(hash); leaving = false; } else go(location.hash || '#welcome', { push: false, focus: false }); });
}
function go(hash, { push = true, focus = true } = {}) {
  let r = parse(hash);
  if (r.view === 'city' && (root.classList.contains('flat') || world && !root.classList.contains('room3d'))) { hash = '#work'; r = parse(hash); if (!push) history.replaceState(null, '', hash); }      // the city needs 3D
  if (r.view === 'city' && !r.item && push && state.view !== 'city' && world && !leaving) { askUmbrella(hash); return; }
  if (push && location.hash !== hash) history.pushState(null, '', hash);
  if (r.tab !== undefined) aboutTabs.pick(r.tab);
  if (push) root.classList.remove('first');
  if (r.view === 'city') feature('live');
  if (r.view === 'time') feature('time').then((f) => { if (f && state.view === 'time') f.show(r.item); });
  const changed = state.view !== r.view, fromPage = ROLES.includes(state.view), fromStreet = state.view === 'city';
  state.view = r.view;
  if (ROLES.includes(r.view)) state.role = r.view; else if (r.view === 'home' || r.view === 'welcome') state.role = null;
  root.dataset.view = r.view;
  if (r.view === 'home') { state.wall = WALLS.includes('home/' + r.item) ? 'home/' + r.item : 'home'; paintWalls(); }
  $$('.view').forEach((v) => { const on = v.dataset.view === r.view; v.classList.toggle('is-on', on); v.inert = !on; });
  $('#spots').inert = r.view !== 'home';
  $$('.bar__nav a').forEach((a) => { if (a.getAttribute('href') === '#' + r.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const it = r.view === 'work' && r.item ? all.find((x) => x.slug === r.item) : null;
  if (r.view === 'work') setFolder(it ? (state.folder === it.folder || state.folder === null && state.layout === 'list' ? state.folder : it.folder) : FOLDERS.some((f) => f.id === r.item) ? r.item : null);
  state.straight = !!it && (fromPage || state.straight);
  if (fromStreet && r.view !== 'city') outside.home();
  setOpen(it || null);
  const onePaper = r.view === 'papers' && PAPERS.some((p) => p.id === r.item), out = onePaper && !state.role ? '#papers' : backTo();      // a paper opened from the researcher's page closes back to it
  $$('.panel__back').forEach((a) => { a.href = out; });
  $('#back').href = r.view === 'city' && outside.back(r.item) || (it ? outOfItem() : r.view === 'work' && state.folder ? '#work' : out);   // one step out
  if (r.view === 'papers') pickPaper(r.item);
  if (r.view === 'guitars') pickGuitar(r.item, false); else if (changed) hushGuitar();
  placeDeck();
  if (world) world.show(r.view, ROLES.includes(r.view) && $('h2', $('#' + r.view)).textContent, r.view === 'about' && state.note ? ABOUT[state.note] : r.item ? r.view + '/' + r.item : r.view);
  if (r.view === 'city') { if (world) outside.show(r.item); } else outside.hide();
  watchers.forEach((f) => f(r.view, r.item || ''));
  if ((changed || r.view === 'papers') && focus) { const h = $$(`.view[data-view="${r.view}"] [tabindex="-1"]`).find((x) => !x.closest('[hidden]')); if (h) h.focus({ preventScroll: true }); }
}
addEventListener('popstate', () => { if (full) shrinkSite(); go(location.hash, { push: false }); if (location.hash === '#tour') startTour(); });
// the browser also jumps to the anchor inside a panel; start panels from the top instead
const toTop = () => $$('.panel').forEach((p) => { p.scrollTop = 0; });
addEventListener('hashchange', toTop);
addEventListener('load', () => requestAnimationFrame(toTop));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip-link') || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); go(a.getAttribute('href'));
});

/* ---------- work: folders on the shelf, then the sheets inside one ---------- */
const now = { n: $('#now-n'), name: $('#now-name'), desc: $('#now-desc') };
const row = () => (state.folder || state.layout === 'list' ? state.list : FOLDERS);
function paintNow() {
  const list = row(), it = list[state.cur], folder = list === FOLDERS;
  if (!it) return;
  const n = folder ? inFolder(it.id).length : 0;
  now.n.textContent = folder ? `${n} ${n === 1 ? 'project' : 'projects'}` : `${state.cur + 1} / ${list.length}`;
  now.name.textContent = it.name; now.desc.textContent = it.desc;
  $('#now-back').hidden = folder || !state.folder;
  $('#now-open').textContent = folder ? 'Open folder' : 'Open project';
  $('#now-prev').disabled = state.cur === 0; $('#now-next').disabled = state.cur === list.length - 1;
}
function setCur(i) {
  i = Math.max(0, Math.min(row().length - 1, i));
  if (i === state.cur) return false;
  state.cur = i; paintNow();
  if (world) world.cursor(i);
  return true;
}
function setFolder(id) {
  const was = state.folder, f = FOLDERS.find((x) => x.id === id);
  state.folder = f ? f.id : null; root.classList.toggle('in-folder', !!f);
  state.list = f ? inFolder(f.id) : all.slice();
  if (was !== state.folder) state.cur = f ? 0 : Math.max(0, FOLDERS.findIndex((x) => x.id === was));
  $$('[data-folder]', $('#filters')).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.folder === (state.folder || ''))));
  all.forEach((x) => { x.card.hidden = !!f && x.folder !== f.id; });
  $$('#catalog > div').forEach((g) => { g.hidden = !$('.pkg:not([hidden])', g); });
  paintNow();
  if (world) { world.folder(state.layout === 'room' ? state.folder : null, state.list); world.cursor(state.cur); }
}
function setLayout(l) {
  if (!world) l = 'list';
  state.layout = l; root.dataset.layout = l;
  $$('[data-layout]', $('#filters')).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === l)));
  state.cur = 0; setFolder(state.folder);
}
$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.layout) setLayout(b.dataset.layout); else go(b.dataset.folder ? '#work/' + b.dataset.folder : '#work', { focus: false });
});
const openCur = () => { const it = row()[state.cur]; if (row() === FOLDERS) go('#work/' + it.id); else openItem(it); };
$('#now-prev').addEventListener('click', () => setCur(state.cur - 1));
$('#now-next').addEventListener('click', () => setCur(state.cur + 1));
$('#now-open').addEventListener('click', openCur);
$('#catalog').addEventListener('click', (e) => {
  if (!world || !e.target.closest('.pkg__cover, .pkg__name')) return;
  openItem(all.find((x) => x.card === e.target.closest('.pkg')));
});

/* ---------- work: one project, shown on the main screen ---------- */
const detail = $('#detail'), slot = $('#d-slot'), cmd = $('#d-cmd');
const parking = document.createComment('card');
let opener = null;
function openItem(it) {
  if (!it) return;
  if (!state.open) opener = document.activeElement;
  go('#work/' + it.slug);
}
function setOpen(it) {
  if (state.open === it) return;
  if (state.open) {                                   // the card goes back where it came from
    const d = $('details', state.open.card); if (d) d.open = false;
    parking.replaceWith(state.open.card);
  }
  state.open = it;
  root.classList.toggle('is-open', !!it);
  detail.hidden = !it;
  if (it) {
    state.cur = state.list.indexOf(it); paintNow(); if (world) world.cursor(state.cur);
    it.card.replaceWith(parking); slot.append(it.card);
    const d = $('details', it.card); if (d) d.open = true;
    const add = it.pypi ? `pip install ${it.pypi}` : it.pub ? `${it.lang === 'Flutter' ? 'flutter' : 'dart'} pub add ${it.pub}` : '';
    cmd.hidden = !add; $('code', cmd).textContent = add; $('button', cmd).textContent = 'Copy';
    $('#d-run').hidden = !it.site;
    $('#d-prev').disabled = state.cur === 0; $('#d-next').disabled = state.cur === state.list.length - 1;
    detail.scrollTop = 0;
    if (!detail.contains(document.activeElement)) $('#d-close').focus({ preventScroll: true });
  } else if (opener && opener.isConnected) { opener.focus({ preventScroll: true }); opener = null; }
  if (world) world.open(it);
  if (!full) stopSite();
  showLive(it);
}
function showLive(it) {
  clearTimeout(liveWait);
  if (it && it.site && world) liveWait = setTimeout(() => { if (state.open === it && !runner.dataset.url) small.matches ? showGrow() : loadSite(it.name, it.site); }, 700);   // turning pages quickly loads nothing
}
const closeItem = () => go(outOfItem());
const turn = (by) => { const it = state.list[state.cur + by]; if (it) openItem(it); };
$('#d-close').addEventListener('click', closeItem);
$('#d-prev').addEventListener('click', () => turn(-1));
$('#d-next').addEventListener('click', () => turn(1));
$('button', cmd).addEventListener('click', async (e) => {
  try { await navigator.clipboard.writeText($('code', cmd).textContent); e.target.textContent = 'Copied'; }
  catch (err) { getSelection().selectAllChildren($('code', cmd)); e.target.textContent = 'Selected'; }
});

/* ---------- run a project's own site: on the main screen of the desk, or over the whole window ----------
   It is one iframe in both places, so growing it keeps whatever was being done inside. */
const siteUrl = (path) => (path.startsWith('http') ? path : (local ? 'https://ctrlaltdev.me' : '') + path);      // a paper brings its full address
function loadSite(name, path) {
  const url = siteUrl(path), f = document.createElement('iframe');
  f.src = url; f.title = name; f.allow = 'fullscreen; clipboard-write';
  f.addEventListener('load', () => {
    runner.classList.add('is-ready'); shrinkToFit(); setTimeout(shrinkToFit, 1200);      // again once late fonts and scripts have settled
    try { const n = getComputedStyle(f.contentDocument.body).color.match(/[\d.]+/g).slice(0, 3); f.style.background = n.reduce((a, b) => a + +b, 0) > 380 ? '#121212' : '#fff'; } catch (e) { /* another origin */ }      // a page that sets no background: dark behind light text
    try { f.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) leaveSite(); }); } catch (e) { /* another origin while testing */ }
  });
  runner.dataset.url = url; runner.classList.remove('is-ready'); runner.hidden = false; stageEl.replaceChildren(f);
  $('#runner-url').textContent = path.startsWith('http') ? path.replace(/^https?:\/\//, '') : 'ctrlaltdev.me' + path; $('#runner-out').href = url;
  fitSite();
}
/* a phone gets the picture and a key: the site itself loads once, at its real size */
function showGrow() { runner.classList.add('is-ready'); runner.hidden = false; fitSite(); }
function stopSite() { runner.hidden = true; runner.classList.remove('is-full', 'is-ready'); delete runner.dataset.url; stageEl.replaceChildren(); }
function fitSite() {
  const f = stageEl.firstElementChild; if (runner.hidden) return;
  runner.classList.toggle('is-full', full); runner.classList.toggle('is-screen', !full);
  const r = full ? null : liveRect, v = r && Math.max(1000, r.w);
  Object.assign(runner.style, r ? { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' } : { left: '', top: '', width: '', height: '' });
  if (f) Object.assign(f.style, r ? { width: v + 'px', height: v * r.h / r.w + 'px', transform: `scale(${r.w / v})` } : { width: '', height: '', transform: '' });
}
/* a site wider than the phone is drawn smaller, so all of it is on the screen */
function shrinkToFit() {
  const f = stageEl.firstElementChild; if (!f || !full || !small.matches) return;
  Object.assign(f.style, { width: '', height: '', transform: '' });
  let need = 0; try { need = f.contentDocument.documentElement.scrollWidth; } catch (e) { return; /* another origin while testing */ }
  const w = stageEl.clientWidth, h = stageEl.clientHeight; if (need > w + 2) Object.assign(f.style, { width: need + 'px', height: h * need / w + 'px', transform: `scale(${w / need})` });
}
addEventListener('resize', shrinkToFit);
const onLive = (r) => { placeSheet(r); if (liveRect && Math.abs(liveRect.x - r.x) + Math.abs(liveRect.y - r.y) + Math.abs(liveRect.w - r.w) < 0.3) return; liveRect = r; if (!full) fitSite(); };
/* a visitor's page is laid out once at a readable width and scaled with the glass, as the camera moves */
const SHEET_MAX = 1120, SHEET_OF_WINDOW = 0.78;
function placeSheet(r) {
  const w = Math.min(SHEET_MAX, innerWidth * SHEET_OF_WINDOW);
  for (const [k, v] of Object.entries({ x: r.x + 'px', y: r.y + 'px', w: w + 'px', h: w * r.h / r.w + 'px', k: r.w / w })) root.style.setProperty('--glass-' + k, v);
}
let before = null, depth = 0;
function runSite(name, path) {
  if (full) return;
  const url = siteUrl(path); clearTimeout(liveWait);
  full = true; before = document.activeElement;
  if (runner.dataset.url === url) fitSite(); else loadSite(name, path);
  history.pushState({ full: true }, '', location.hash); depth = history.length;     // the phone's own back key closes it too
  $$('main, .bar, .spots, .deck').forEach((n) => { n.inert = true; });
  $('#runner-close').focus({ preventScroll: true });
}
function shrinkSite() {
  full = false; $$('main, .bar, .deck').forEach((n) => { n.inert = false; }); $('#spots').inert = state.view !== 'home';
  if (small.matches || !state.open || !world || !liveRect) { stopSite(); showLive(state.open); } else fitSite();
  if (before && before.isConnected) before.focus({ preventScroll: true });
}
function closeSite() { if (!full) return; shrinkSite(); if (history.state && history.state.full && history.length === depth) history.back(); }
const leaveSite = () => { if (full) closeSite(); else if (state.open) closeItem(); };
$('#d-run').addEventListener('click', () => runSite(state.open.name, state.open.site));
$('#runner-grow').addEventListener('click', () => runSite(state.open.name, state.open.site));
$('#duoplay-run').addEventListener('click', (e) => { e.preventDefault(); runSite('DuoPlay', '/duoplay/'); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-paper]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); runSite(a.dataset.paper || a.textContent, a.href); });
$('#runner-close').addEventListener('click', closeSite);
runner.addEventListener('click', (e) => {
  const b = e.target.closest('[data-w]'); if (!b || b === stageEl) return;
  stageEl.dataset.w = b.dataset.w;
  $$('.seg [data-w]', runner).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
});

/* ---------- a way back in every box ---------- */
$$('.view--side:not(.view--welcome) .panel, .contact').forEach((p) => { const a = $('#back').cloneNode(true); a.id = ''; a.removeAttribute('id'); a.className = 'key key--back panel__back'; p.prepend(a); });

/* ---------- papers: every title opens that paper alone, at #papers/<id>. All words come from the list under Education ---------- */
const PAPERS = $$('.paper-list .paper').map((li) => ({ id: li.dataset.id, name: li.dataset.name, title: $('.paper__title', li).textContent, date: $('.paper__date', li).textContent, venue: $('.paper__venue', li).textContent, about: $('.paper__about', li).textContent, access: $('.paper__access', li).textContent, how: $('.paper__how', li), file: $('.paper__title a', li).getAttribute('href'), record: $('.card__link', li) }));
$$('.paper-list .paper').forEach((li) => { const a = $('.paper__title a', li); a.href = '#papers/' + li.dataset.id; a.removeAttribute('target'); a.removeAttribute('rel'); a.removeAttribute('data-paper'); });
function pickPaper(id) {
  const at = PAPERS.findIndex((p) => p.id === id), p = PAPERS[at], body = $('#papers-body'); $('#papers-intro').hidden = !!p; body.replaceChildren(); body.closest('.panel').scrollTop = 0;
  const link = (q, cls, text) => { const a = el('a', cls, text); a.href = '#papers/' + q.id; return a; };
  if (!p) { const ul = el('ul', 'papers-index'); PAPERS.forEach((q) => { const li = el('li'), a = link(q, ''); a.append(el('b', '', q.name), el('span', '', q.date)); li.append(a); ul.append(li); }); body.append(ul); return; }
  const read = el('a', 'key key--go', 'Read the PDF'), record = p.record.cloneNode(true), pdf = p.file.endsWith('.pdf'), acts = el('div', 'actions'), turn = el('div', 'actions papers-turn'), n = PAPERS.length, h = el('h2', 'papers-title', p.title);
  read.href = p.file; read.target = '_blank'; read.rel = 'noopener'; read.dataset.paper = p.title; if (pdf) acts.append(read); record.className = pdf ? 'key' : 'key key--go'; acts.append(record);
  const before = link(PAPERS[(at + n - 1) % n], 'key', 'Previous'), next = link(PAPERS[(at + 1) % n], 'key', 'Next'); turn.append(before, el('span', '', `${at + 1} / ${n}`), next);
  h.tabIndex = -1; body.append(el('p', 'paper__date', p.date), h, el('p', 'paper__venue', p.venue), el('p', 'papers-about', p.about), p.how.cloneNode(true), el('p', 'paper__access', p.access), acts, turn);
}

/* ---------- the personal corners, filled from favourites.js ---------- */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) { n.textContent = text; n.dir = 'auto'; } return n; };
const button = (text, cls, fn) => { const b = el('button', 'key ' + (cls || ''), text); b.type = 'button'; b.addEventListener('click', fn); return b; };
function rows(items) { const ul = el('ul', 'faves'); items.forEach(([a, b, extra]) => { const li = el('li'), d = el('div'); d.append(el('b', '', a)); if (b) d.append(el('span', '', b)); li.append(d); if (extra) li.append(extra); ul.append(li); }); return ul; }
$('#films-body').append(rows(fav.posters.map((p) => [p.title, p.note])));
$('#books-body').append(rows(fav.books.map((b) => [b.title, `${b.author}. ${b.note}`])), el('h3', '', 'My papers'), $('.paper-list').cloneNode(true));      // one list, written once under Education
$('#academic-papers').append($('.paper-list').cloneNode(true)); $('#academic-papers .nojs').remove();
$('#games-body').append(el('h3', '', fav.console), rows(fav.games.map((g) => [g.title])));

/* One player for the jazz and for any song with a link. It sits on the top screen of the desk;
   away from it, it docks in a corner and stays visible, as YouTube asks. A guitar's song plays in the guitar's own card. The jazz is a file on this site. Nothing loads before a click. */
const deck = $('#deck'), deckScreen = $('#deck-screen'), deckHome = document.createComment('deck');
deck.before(deckHome);
let song = null, deckRect = null, deckWait = 0;
const musicBody = $('#music-body'), playJazz = button('Play', 'key--go', () => (song ? stopSong() : playSong(fav.jazz)));
{ const p = el('p', 'song'); p.append(el('b', '', fav.jazz.title), el('span', '', fav.jazz.artist)); const a = el('a', '', 'Original on archive.org ↗'); a.href = fav.jazz.source; a.target = '_blank'; a.rel = 'noopener'; const acts = el('div', 'actions'); acts.append(playJazz, a); musicBody.append(p, acts, el('p', 'fine', 'Free to share, released under CC0.')); }
function hushAudio() { const a = $('audio', deckScreen); if (a) a.pause(); }          // out of the page, an audio element keeps playing
function audioPlayer(s) {
  const a = document.createElement('audio'); a.src = s.audio; a.controls = a.autoplay = true; a.setAttribute('aria-label', s.title);
  a.addEventListener('ended', stopSong); a.addEventListener('error', () => { if (a.isConnected) a.replaceWith(el('p', 'deck__error', 'The song did not load. Try again.')); });
  return a;
}
function youtubePlayer(s) {
  const id = youtubeId(s.youtube); if (!id) return null;
  const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`; f.title = s.title; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  return f;
}
function playSong(s) {
  hushGuitar(); hushAudio(); const f = s.audio ? audioPlayer(s) : youtubePlayer(s); if (!f) return;
  song = s;
  const card = !s.audio, inside = card || small.matches || !world; deck.classList.toggle('is-inside', inside);
  if (card) gSeg.after(deck); else if (inside) musicBody.prepend(deck); else deckHome.after(deck);
  deckScreen.replaceChildren(f); $('#deck-title').textContent = s.title; playJazz.textContent = 'Stop'; deck.hidden = false;
  if (world) { world.play(true, s); if (state.view === 'music' && !inside) { clearTimeout(deckWait); deckWait = setTimeout(() => { if (song && world) { world.deck(true); placeDeck(); } }, calm ? 0 : 1300); } }
  paintSong(); if (card) deck.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); else if (state.view !== 'music') go('#music'); else placeDeck();
}
function stopSong() { clearTimeout(deckWait); hushAudio(); song = null; paintSong(); deckScreen.replaceChildren(); deck.hidden = true; playJazz.textContent = 'Play'; if (world) { world.play(false, fav.jazz); world.deck(false); } }
$('#deck-stop').addEventListener('click', stopSong);
function placeDeck() {
  if (!song) return;
  if (deck.classList.contains('is-inside')) { if (state.view !== (song.audio ? 'music' : 'guitars')) stopSong(); return; }
  if (world && state.view !== 'music') world.deck(true);          // next time, straight to the screen
  const on = state.view === 'music' && world && deckRect;
  deck.classList.toggle('is-screen', !!on);
  deck.classList.toggle('is-waiting', state.view === 'music' && !!world && !on);
  Object.assign(deck.style, on ? { left: deckRect.x + 'px', top: deckRect.y + 'px', width: deckRect.w + 'px', height: deckRect.h + 'px' } : { left: '', top: '', width: '', height: '' });
}
const onScreen = (r) => { const same = deckRect && Math.abs(deckRect.x - r.x) + Math.abs(deckRect.y - r.y) + Math.abs(deckRect.w - r.w) < 0.5; deckRect = r; if (song && (!same || !deck.classList.contains('is-screen'))) placeDeck(); };

let sound = null, guitar = null;
const songKey = (s) => { const b = button('Play', '', () => (song === s ? stopSong() : playSong(s))); b.dataset.song = s.title; b.setAttribute('aria-label', `Play ${s.title} by ${s.artist}`); return b; };
const paintSong = () => $$('[data-song]', gCard).forEach((b) => { const on = !!song && b.dataset.song === song.title; b.textContent = on ? 'Stop' : 'Play'; b.classList.toggle('key--go', on); });
const gBody = $('#guitars-body'), gSeg = el('div', 'seg seg--wrap'), gCard = el('div', 'gcard'); gSeg.setAttribute('role', 'group'); gSeg.setAttribute('aria-label', 'Choose a guitar');
fav.guitars.forEach((g) => { const b = el('button', 'seg__b', g.name); b.type = 'button'; b.dataset.guitar = g.id; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => strum(g.id)); gSeg.append(b); });
gBody.append(gSeg, gCard);
function hushGuitar() { if (sound) sound.stop(); paintRiff(''); if (world) world.strum(null); }
function pickGuitar(id) {
  const g = fav.guitars.find((x) => x.id === id) || null; if (guitar && guitar !== g) hushGuitar(); guitar = g;
  $$('[data-guitar]', gSeg).forEach((b) => b.setAttribute('aria-pressed', String(!!g && b.dataset.guitar === g.id)));
  gCard.replaceChildren();
  if (g) {
    if (song && !song.audio && !g.songs.includes(song)) stopSong();
    const list = rows(g.riffs.map((r) => { const b = button('Play', '', () => strum(g.id, r.id)); b.dataset.riff = r.id; b.setAttribute('aria-label', 'Play ' + r.title); return [r.title, r.by, b]; }));
    gCard.append(el('h3', '', g.name), el('p', 'lede', g.look + '.')); if (g.songs.length) gCard.append(el('h4', '', 'From bands I like'), rows(g.songs.map((s) => [s.title, s.artist, youtubeId(s.youtube) ? songKey(s) : null])), el('h4', '', 'Played by the site')); gCard.append(list); paintSong();
  }
  if (world) world.guitar(g ? g.id : null);
}
/* without a riff: the first one, and the next one with every press */
let lastRiff = '';
const paintRiff = (id) => $$('[data-riff]', gCard).forEach((b) => { const on = b.dataset.riff === id; b.textContent = on ? 'Stop' : 'Play'; b.classList.toggle('key--go', on); });
async function strum(id, riff) {
  if (!guitar || guitar.id !== id || state.view !== 'guitars') go('#guitars/' + id, { focus: false });
  if (song) stopSong();
  const all = fav.guitars.find((x) => x.id === id).riffs, b = riff && $(`[data-riff="${riff}"].key--go`, gCard); if (b) { hushGuitar(); return; }
  riff ||= all[(all.findIndex((r) => r.id === lastRiff) + 1) % all.length].id; lastRiff = riff;
  sound ||= await import('./sound.js?v=20261229b');
  const s = sound.play(id, riff, () => paintRiff('')); if (!s) return; paintRiff(riff); if (world && !calm) world.strum(id, s.hits, s.start, s.ctx);
}

/* ---------- search palette ---------- */
const palette = $('#palette'), q = $('#palette-q'), results = $('#palette-list');
let found = [], at = 0;
const PAGES = [['Résumé on one page', '#hiring'], ['For team leads', '#manager'], ['For developers', '#developer'], ['For clients', '#client'], ['For researchers', '#academic'], ['The room', '#home'], ['Work', '#work'], ['Experience', '#experience'], ['About', '#about-me'], ['How I work', '#approach'], ['Stack', '#stack'], ['Education and publications', '#research'], ['Papers', '#papers'], ['Collaborations', '#collaborations'], ['Contact', '#contact'], ['Guitars', '#guitars'], ['Gramophone', '#music'], ['Games', '#games'], ['Posters', '#films'], ['Books', '#books'], ['The city outside', '#city'], ['The exchange', '#city/exchange'], ['Time machine', '#time'], ['Notes', '/notes/'], ['Packages', '/packages/'], ['Résumé (PDF)', 'assets/Mohammad-Zarif-Resume.pdf']]
  .map(([name, href]) => ({ name, href, desc: 'Page', hay: name.toLowerCase() }));
function search() {
  const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const pool = [...all.map((x) => ({ name: x.name, desc: x.desc, href: '#work/' + x.slug, color: x.color, hay: `${x.name} ${x.desc} ${x.tags} ${x.lang}`.toLowerCase() })), ...PAGES];
  found = pool.map((p) => ({ p, s: words.reduce((s, w) => (s < 0 || !p.hay.includes(w) ? -1 : s + (p.name.toLowerCase().startsWith(w) ? 3 : p.name.toLowerCase().includes(w) ? 2 : 1)), 0) }))
    .filter((r) => r.s >= 0).sort((a, b) => b.s - a.s).map((r) => r.p);
  if (!words.length) found = [...PAGES, ...found.filter((p) => !PAGES.includes(p))];
  at = 0; paintResults();
}
function paintResults() {
  results.replaceChildren(...found.map((p, i) => {
    const li = document.createElement('li'); li.id = 'r' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', String(i === at));
    const b = document.createElement('b'), s = document.createElement('span'); b.textContent = p.name; s.textContent = p.desc;
    if (p.color) b.style.setProperty('--dot', p.color);
    li.append(b, s); li.addEventListener('click', () => take(i)); return li;
  }));
  if (!found.length) { const li = document.createElement('li'); li.className = 'palette__none'; li.textContent = 'Nothing matches. Try a language or a topic such as charts or auth.'; results.append(li); }
  mark();
}
function mark() {
  $$('[role="option"]', results).forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
  if (found.length) { q.setAttribute('aria-activedescendant', 'r' + at); $('#r' + at).scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
}
function take(i) {
  const p = found[i]; if (!p) return;
  palette.close();
  if (p.href[0] === '#') go(p.href); else location.href = p.href;
}
function openPalette() { if (full || palette.open) return; q.value = ''; palette.showModal(); search(); q.focus(); }
$('#find').addEventListener('click', openPalette);
q.addEventListener('input', search);
q.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); mark(); }
  if (e.key === 'Enter') { e.preventDefault(); take(at); }
});
$('#palette-close').addEventListener('click', () => palette.close());
palette.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });

/* ---------- theme and effects ---------- */
const themeBtn = $('#theme-toggle');
const themeName = () => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
function setTheme(t, save) {
  if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  $('meta[name="theme-color"]').content = t === 'light' ? '#C6C2DC' : '#14122A';
  if (save) try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ }
  if (world) world.theme(t);
  outside.theme();
}
const flipTheme = () => setTheme(themeName() === 'light' ? 'dark' : 'light', true);
themeBtn.addEventListener('click', flipTheme);
setTheme(themeName());

/* the season: the date decides until the visitor picks one (season.js) */
const seasonBtn = $('#season-toggle'), seasonBox = $('#seasons'), seasonKeys = $$('[data-pick]', seasonBox);
function paintSeason() { const own = picked(); $('#season-now').textContent = SEASONS[byDate()].name; seasonKeys.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === own))); seasonBtn.setAttribute('aria-label', `Season: ${season().name}`); }
seasonKeys.forEach((b) => b.addEventListener('click', () => { const was = season().id; pick(b.dataset.pick); paintSeason(); seasonBox.hidePopover(); if (season().id === was) return; if (world) world.theme(themeName()); outside.season(); }));
paintSeason();

const calmBtn = $('#calm-toggle'), calmOn = root.classList.contains('calm');
calmBtn.setAttribute('aria-pressed', String(calmOn));
calmBtn.textContent = calmOn ? 'Restore effects' : 'Reduce effects';
calmBtn.addEventListener('click', () => { try { localStorage.setItem('calm', calmOn ? '0' : '1'); } catch (e) { /* private mode */ } location.reload(); });

/* ---------- keyboard ---------- */
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK') { e.preventDefault(); openPalette(); return; }
  if (e.ctrlKey && e.altKey && e.code === 'KeyD') { e.preventDefault(); go('#work'); return; }
  if (full && e.key === 'Escape') { closeSite(); return; }
  if ($('dialog[open]') || full || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input, textarea, select, .chat') && !(e.key === 'Escape' && e.target.type === 'range')) return;
  if (e.key === 'Escape' && state.view !== 'welcome') { go($('#back').getAttribute('href')); return; }
  if (state.view === 'home' && /^Arrow(Left|Right)$/.test(e.key) && turnWall(e.key === 'ArrowRight' ? 1 : -1)) { e.preventDefault(); return; }
  if (state.view === 'city') { if (!e.target.closest('summary') && outside.key(e)) e.preventDefault(); return; }
  if (state.view !== 'work' || state.layout === 'list' && !state.open || e.target.closest('[role="tab"]')) return;
  const cols = world && state.folder ? world.cols() : 1, by = { ArrowRight: 1, ArrowDown: cols, ArrowLeft: -1, ArrowUp: -cols }[e.key];
  if (by) {
    if (state.open && /Up|Down/.test(e.key)) return;  // up and down scroll the panel
    e.preventDefault(); if (state.open) turn(by); else setCur(state.cur + by);
  } else if (e.key === 'Enter' && !e.target.closest('button, a, summary')) { e.preventDefault(); openCur(); }
});

/* ---------- wheel and touch: only where there is something to turn ---------- */
let acc = 0, lastWheel = 0, lockUntil = 0;
const step = (dir) => {
  if (state.view === 'city') return outside.step(dir);
  if (state.view === 'work' && !state.open && state.layout === 'room') { if (state.folder) { const i = world.scroll(dir); if (i !== null) setCur(i); } else setCur(state.cur + dir); return true; }
  if (state.view === 'experience' && state.job + dir >= 0 && state.job + dir < jobTabs.count) { jobTabs.pick(state.job + dir); return true; }
  return false;
};
function canScroll(el, dy) {
  for (; el && el !== document.body; el = el.parentElement) {
    const o = getComputedStyle(el).overflowY;
    if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1 && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
  }
  return false;
}
addEventListener('wheel', (e) => {
  if (!world || palette.open || full || e.ctrlKey || e.target.closest('.chat')) return;
  const dy = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1), t = performance.now();
  if (canScroll(e.target, dy)) { acc = 0; lockUntil = t + 350; return; }
  if (t < lockUntil) return;
  if (t - lastWheel > 300 || Math.sign(acc) !== Math.sign(dy)) acc = 0;
  lastWheel = t; acc += dy;
  if (Math.abs(acc) >= 80) { step(Math.sign(acc)); acc = 0; lockUntil = t + 160; }
}, { passive: true });

const canvas = $('#world');
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, last: e.clientY, lastX: e.clientX, moved: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!world) return;
  if (drag) {
    const dy = drag.last - e.clientY, dx = drag.lastX - e.clientX, d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true;
    if (!drag.moved) return;
    if (state.view === 'home' && root.classList.contains('room3d')) { if (Math.abs(drag.x - e.clientX) > 60) { turnWall(Math.sign(drag.x - e.clientX)); drag = null; } return; }
    if (state.view === 'home') { world.pan(dx / innerWidth * 1.9); drag.lastX = e.clientX; return; }
    if (Math.abs(d) > 70) {
      if (state.open) { if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx)); drag = null; return; }
      step(Math.sign(d)); drag.last = e.clientY; drag.lastX = e.clientX;
    }
  } else if (e.pointerType === 'mouse') world.pointer(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (world && d && !d.moved) world.tap(e.clientX, e.clientY); });
canvas.addEventListener('pointercancel', () => { drag = null; });
document.addEventListener('pointerleave', () => world && world.leave());

/* ---------- the dots over the room ---------- */
const pins = Object.fromEntries($$('.spot').map((s) => [s.dataset.spot, s]));
const onPins = (list) => list.forEach(([id, x, y]) => { const p = pins[id]; if (p) { p.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; p.classList.toggle('is-off', x < 14 || x > innerWidth - 14 || y < 60); } });
pins.coffee.addEventListener('click', () => onPick({ spot: 'coffee' }));
pins.music.addEventListener('click', () => { if (!song && world) setTimeout(() => playSong(fav.jazz)); });
function onHover(p) {
  for (const k in pins) pins[k].classList.toggle('is-hot', !!p && p.spot === k);
  if (!p) return;
  if (p.item) { state.cur = state.list.findIndex((x) => x.slug === p.item.slug); paintNow(); }
  if (p.folder && state.view === 'work') { state.cur = FOLDERS.findIndex((f) => f.id === p.folder); paintNow(); }
}
function onPick(p) {
  if (p.empty) { if (state.view === 'work' && state.folder && !state.open) go('#work'); return; }
  if (p.screen) return go(p.screen.href);
  if (p.item) return openItem(all.find((x) => x.slug === p.item.slug));
  if (p.folder) return go('#work/' + p.folder);
  if (p.guitar) return strum(p.guitar);
  if (p.paper) return go('#papers/' + p.paper);
  if (p.spot === 'lamp') return flipTheme();
  if (p.spot === 'door') return go('#city');
  if (p.spot === 'coffee') return world.brew();
  if (p.spot === 'music') { if (!song) return playSong(fav.jazz); return go('#music'); }
  if (p.spot === 'deck') { world.deck(true); return go('#music'); }
  if (p.spot === 'games' && state.view === 'games') return runSite('DuoPlay', '/duoplay/');
  if (p.spot) go(p.spot === 'code' ? '#work' : '#' + p.spot);      // 'code' is the monitor of the flat room
}

/* ---------- start ---------- */
jobTabs.pick(0); aboutTabs.pick(0); paintNow(); setLayout('list');
history.scrollRestoration = 'manual';
go(location.hash || '#welcome', { push: false, focus: false });

if (location.hash === '#tour') startTour();
const fab = $('.chat-fab'); if (fab) { $('.bar__tools').prepend(fab); fab.addEventListener('click', () => feature('guide')); }

/* what the monitor takes turns with, after the code; screens.js draws each kind */
const FEATURED = ['btcb', 'ohlcv_chart', 'ledger-service'];
const SCREENS = () => [
  { kind: 'count', label: 'All projects', href: '#work', rows: FOLDERS.map((f) => ({ id: f.id, name: f.name, n: inFolder(f.id).length })) },
  { kind: 'job', label: 'Experience', href: '#experience' },
  ...FEATURED.map((s) => all.find((x) => x.slug === s)).filter(Boolean).map((x) => ({ kind: 'cover', label: x.name, href: '#work/' + x.slug, src: x.cover, name: x.name, note: `${x.lang} · ${FOLDERS.find((f) => f.id === x.folder).name}` })),
  { kind: 'street', label: 'Go outside', href: '#city' }
];

/* The room is 3D (room.js) or flat (scene.js). Both take the same calls, so nothing else here knows which one it is. */
async function enter(kind) {
  const hooks = { pick: onPick, hover: onHover, pins: onPins, screen: onScreen, live: onLive, slow: () => enter('flat') }, old = world;
  const opts = { calm, fav, folders: FOLDERS, screens: SCREENS(), jobs: $$('[data-tabs="job"] [role="tab"]').map((b) => ({ org: b.dataset.org, date: b.dataset.date })) };
  const make = kind === '3d' ? (await import('./room.js?v=21')).createRoom : (await import('./scene.js?v=20261230a')).createScene;
  if (old) old.destroy();
  world = await make(canvas, hooks, opts);
  if (local) window.__scene = world;
  root.classList.toggle('room3d', kind === '3d'); root.classList.add('live');
  setLayout('room'); world.job(state.job); if (song) world.play(true, song);
  go(location.hash || '#welcome', { push: false, focus: false });
  if (state.open) { state.cur = state.list.indexOf(state.open); paintNow(); world.cursor(state.cur); world.open(state.open); showLive(state.open); }   // opened by its link, before the scene was there
}
(async () => {
  try {
    try { await enter('3d'); } catch (e) { console.info('No 3D here, using the flat room.', e); await enter('flat'); }
  } catch (e) {
    world = null; root.classList.add('flat'); if (state.view === 'city') go('#work');          // the list layout has everything
    console.warn('Scene unavailable, showing the list.', e);
  }
  // live-meta.js may append newly released repositories; put each one in a folder too
  new MutationObserver(() => {
    const fresh = $$('#catalog .pkg').filter((c) => !all.some((x) => x.card === c)).map(readCard);
    if (!fresh.length) return;
    fresh.forEach((x) => { all.push(x); if (world) world.add(x); });
    setFolder(state.folder);
    if (state.open && world) world.open(state.open);
  }).observe($('#catalog'), { childList: true, subtree: true });
})();
