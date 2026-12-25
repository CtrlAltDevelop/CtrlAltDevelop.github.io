/* Home page behaviour. The HTML holds all the content and is the only source for it:
   this file reads the project cards out of the page, turns the sections into views,
   and drives world.js. If WebGL or the CDN is missing, the list layout takes over. */
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const calm = root.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(pointer: coarse), (max-width: 760px)').matches;
const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

root.classList.add('stage');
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
    card, name, lang, color: COLORS[lang], slug: card.dataset.slug, kind: card.dataset.kind,
    cover: img && img.getAttribute('src'),
    desc: $('.pkg__desc', card).textContent.trim(),
    tags: $$('.tags li', card).map((t) => t.textContent).join(' '),
    site: link(/^\//), out: link(/^https:/),
    pub: (link(/pub\.dev\/packages\//) || '').split('/').pop(), pypi: (link(/pypi\.org\/project\//) || '').split('/').filter(Boolean).pop()
  };
}
const all = $$('#catalog .pkg').map(readCard);

/* ---------- state ---------- */
const VIEWS = ['home', 'work', 'experience', 'about', 'contact'];
const ABOUT = ['about-me', 'approach', 'stack', 'research', 'collaborations'];
const state = { view: 'home', list: all.slice(), cur: 0, layout: 'crate', filter: 'all', open: null, job: 0 };
let world = null;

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
let aboutAt = 0;
const aboutTabs = tabs('about', (i) => { aboutAt = i; if (world) world.cat(null); });
$$('.rack').forEach((r) => {
  const on = () => world && world.cat(+r.dataset.cat < 5 ? +r.dataset.cat : null);
  r.addEventListener('pointerenter', on);
  r.addEventListener('pointerleave', () => world && world.cat(null));
});

/* ---------- routing ----------
   #work, #work/<project>, #experience, #about, #stack ... every old anchor still lands. */
const ALIAS = { top: 'home', hero: 'home', main: 'home', products: 'work', 'open-source': 'work', story: 'experience' };
function parse(hash) {
  const [a, b] = decodeURIComponent(hash.replace(/^#/, '')).split('/');
  if (a === 'products') return { view: 'work', filter: 'product' };
  const v = ALIAS[a] || a || 'home';
  if (ABOUT.includes(v)) return { view: 'about', tab: ABOUT.indexOf(v) };
  if (VIEWS.includes(v)) return { view: v, item: b };
  return { view: 'home' };
}
function go(hash, { push = true, focus = true } = {}) {
  const r = parse(hash);
  if (push && location.hash !== hash) history.pushState(null, '', hash);
  if (r.filter) setFilter(r.filter);
  if (r.tab !== undefined) aboutTabs.pick(r.tab);
  const changed = state.view !== r.view;
  state.view = r.view;
  root.dataset.view = r.view;
  $$('.view').forEach((v) => { const on = v.dataset.view === r.view; v.classList.toggle('is-on', on); v.inert = !on; });
  $$('.bar__nav a').forEach((a) => { if (a.getAttribute('href') === '#' + r.view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const it = r.view === 'work' && r.item ? all.find((x) => x.slug === r.item) : null;
  setOpen(it || null);
  if (world) world.show(r.view);
  if (changed && focus) { const h = $(`.view[data-view="${r.view}"] [tabindex="-1"]`); if (h) h.focus({ preventScroll: true }); }
  over = 0;
}
addEventListener('popstate', () => go(location.hash, { push: false }));
// the browser also jumps to the anchor inside a panel; start panels from the top instead
const toTop = () => $$('.panel').forEach((p) => { p.scrollTop = 0; });
addEventListener('hashchange', toTop);
addEventListener('load', () => requestAnimationFrame(toTop));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains('skip-link') || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); go(a.getAttribute('href'));
});

/* ---------- work: current, filter, layout ---------- */
const now = { n: $('#now-n'), name: $('#now-name'), desc: $('#now-desc') };
function paintNow() {
  const it = state.list[state.cur];
  if (!it) return;
  now.n.textContent = `${state.cur + 1} / ${state.list.length}`;
  now.name.textContent = it.name;
  now.desc.textContent = it.desc;
  $('#now-prev').disabled = state.cur === 0;
  $('#now-next').disabled = state.cur === state.list.length - 1;
}
function setCur(i) {
  i = Math.max(0, Math.min(state.list.length - 1, i));
  if (i === state.cur) return false;
  state.cur = i; paintNow();
  if (world) world.flick(i);
  return true;
}
function setFilter(f) {
  if (f !== 'all' && !all.some((x) => x.kind === f)) f = 'all';
  state.filter = f;
  const keep = state.list[state.cur];
  state.list = all.filter((x) => f === 'all' || x.kind === f);
  state.cur = Math.max(0, state.list.indexOf(keep));
  $$('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
  all.forEach((x) => { x.card.hidden = f !== 'all' && x.kind !== f; });
  $$('#catalog > div').forEach((g) => { g.hidden = !$('.pkg:not([hidden])', g); });
  paintNow();
  if (world) world.list(state.list, state.cur);
}
function setLayout(l) {
  if (!world) l = 'list';
  state.layout = l; root.dataset.layout = l;
  $$('[data-layout]', $('#filters')).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === l)));
  if (world) world.layout(l, state.cur);
}
$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.filter) setFilter(b.dataset.filter); else setLayout(b.dataset.layout);
});
$('#now-prev').addEventListener('click', () => setCur(state.cur - 1));
$('#now-next').addEventListener('click', () => setCur(state.cur + 1));
$('#now-open').addEventListener('click', () => openItem(state.list[state.cur]));
$('#catalog').addEventListener('click', (e) => {
  if (!world || !e.target.closest('.pkg__cover, .pkg__name')) return;
  openItem(all.find((x) => x.card === e.target.closest('.pkg')));
});

/* ---------- work: the open sleeve ---------- */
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
    if (!state.list.includes(it)) setFilter('all');
    setCur(state.list.indexOf(it));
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
}
const closeItem = () => go('#work');
const turn = (by) => { const it = state.list[state.cur + by]; if (it) openItem(it); };
$('#d-close').addEventListener('click', closeItem);
$('#d-prev').addEventListener('click', () => turn(-1));
$('#d-next').addEventListener('click', () => turn(1));
$('button', cmd).addEventListener('click', async (e) => {
  try { await navigator.clipboard.writeText($('code', cmd).textContent); e.target.textContent = 'Copied'; }
  catch (err) { getSelection().selectAllChildren($('code', cmd)); e.target.textContent = 'Selected'; }
});

/* ---------- run a project's own site inside the page ---------- */
const runner = $('#runner'), stageEl = $('#runner-stage');
$('#d-run').addEventListener('click', () => {
  const it = state.open, url = (local ? 'https://ctrlaltdev.me' : '') + it.site;
  const f = document.createElement('iframe');
  f.src = url; f.title = `${it.name}, live site`; f.allow = 'fullscreen; clipboard-write';
  stageEl.replaceChildren(f);
  $('#runner-url').textContent = 'ctrlaltdev.me' + it.site;
  $('#runner-out').href = url;
  runner.showModal();
});
$('#runner-close').addEventListener('click', () => runner.close());
runner.addEventListener('close', () => stageEl.replaceChildren());
runner.addEventListener('click', (e) => {
  const b = e.target.closest('[data-w]'); if (!b) return;
  stageEl.dataset.w = b.dataset.w;
  $$('[data-w]', runner).forEach((x) => { if (x !== stageEl) x.setAttribute('aria-pressed', String(x === b)); });
});

/* ---------- search palette ---------- */
const palette = $('#palette'), q = $('#palette-q'), results = $('#palette-list');
let found = [], at = 0;
const PAGES = [['Work', '#work'], ['Experience', '#experience'], ['About', '#about-me'], ['How I work', '#approach'], ['Stack', '#stack'], ['Education and publications', '#research'], ['Collaborations', '#collaborations'], ['Contact', '#contact'], ['Notes', '/notes/'], ['Packages', '/packages/'], ['Résumé (PDF)', 'assets/Mohammad-Zarif-Resume.pdf']]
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
function openPalette() { if (runner.open || palette.open) return; q.value = ''; palette.showModal(); search(); q.focus(); }
$('#find').addEventListener('click', openPalette);
q.addEventListener('input', search);
q.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % (found.length || 1); mark(); }
  if (e.key === 'Enter') { e.preventDefault(); take(at); }
});
palette.addEventListener('click', (e) => { if (e.target === palette) palette.close(); });

/* ---------- theme and effects ---------- */
const themeBtn = $('#theme-toggle');
const themeName = () => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
function setTheme(t, save) {
  if (t === 'light') root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
  themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  $('meta[name="theme-color"]').content = t === 'light' ? '#C9D4D1' : '#12383B';
  if (save) try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ }
  if (world) world.theme(t);
}
const flipTheme = () => setTheme(themeName() === 'light' ? 'dark' : 'light', true);
themeBtn.addEventListener('click', flipTheme);
setTheme(themeName());

const calmBtn = $('#calm-toggle'), calmOn = root.classList.contains('calm');
calmBtn.setAttribute('aria-pressed', String(calmOn));
calmBtn.textContent = calmOn ? 'Restore effects' : 'Reduce effects';
calmBtn.addEventListener('click', () => { try { localStorage.setItem('calm', calmOn ? '0' : '1'); } catch (e) { /* private mode */ } location.reload(); });

/* ---------- keyboard ---------- */
addEventListener('keydown', (e) => {
  if (world && state.view === 'home') { if (e.key === 'Control' || e.key === 'Alt') world.hold(e.key, true); }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK') { e.preventDefault(); openPalette(); return; }
  if (e.ctrlKey && e.altKey && e.code === 'KeyD') { e.preventDefault(); if (world && state.view === 'home') world.press('d'); setTimeout(() => go('#work'), calm ? 0 : 160); return; }
  if (palette.open || runner.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest('input, textarea, select, .chat')) return;
  if (e.key === 'Escape' && state.open) { closeItem(); return; }
  if (state.view !== 'work' || state.layout === 'list' && !state.open) return;
  const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (by) {
    if (state.open && /Up|Down/.test(e.key)) return;  // up and down scroll the panel
    e.preventDefault(); if (state.open) turn(by); else setCur(state.cur + by);
  } else if (e.key === 'Enter' && !e.target.closest('button, a, summary')) { e.preventDefault(); openItem(state.list[state.cur]); }
});
const lift = () => { if (world) { world.hold('Control', false); world.hold('Alt', false); } };
addEventListener('keyup', lift); addEventListener('blur', lift);

/* ---------- wheel and touch: flick through things, never a long page ---------- */
let acc = 0, over = 0, lastWheel = 0, lockUntil = 0;
const step = (dir) => {
  if (state.view === 'work' && !state.open && state.layout === 'crate') return setCur(state.cur + dir);
  if (state.view === 'work' && !state.open && state.layout === 'wall' && small) { world.scrollWall(dir); return true; }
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
  if (palette.open || runner.open || e.ctrlKey || e.target.closest('.chat')) return;
  const dy = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1), t = performance.now();
  if (canScroll(e.target, dy)) { over = acc = 0; lockUntil = t + 350; return; }
  if (t < lockUntil) { lockUntil = Math.max(lockUntil, t + 80); return; }
  if (t - lastWheel > 300 || Math.sign(acc) !== Math.sign(dy)) acc = 0;
  if (t - lastWheel > 900 || Math.sign(over) !== Math.sign(dy)) over = 0;
  lastWheel = t; acc += dy;
  const need = state.view === 'experience' ? 90 : 60;
  while (Math.abs(acc) >= need) {
    const dir = Math.sign(acc); acc -= dir * need;
    if (step(dir)) { over = 0; if (state.view === 'experience') { acc = 0; lockUntil = t + 220; break; } continue; }
    over += dir;
  }
  // at either end, keep going and you reach the next view
  if (!state.open && Math.abs(over) >= (state.view === 'home' ? 1 : 4)) {
    const to = VIEWS[VIEWS.indexOf(state.view) + Math.sign(over)];
    over = acc = 0; lockUntil = t + 700;
    if (to) go('#' + to);
  }
}, { passive: true });

const canvas = $('#world');
let drag = null;
canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, last: e.clientY, lastX: e.clientX, moved: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (drag) {
    const dy = drag.last - e.clientY, dx = drag.lastX - e.clientX, d = Math.abs(dy) > Math.abs(dx) ? dy : dx, need = state.layout === 'wall' ? 70 : 38;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) drag.moved = true;
    if (drag.moved && Math.abs(d) > (state.view === 'experience' ? 80 : need)) {
      if (state.open) { if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx)); drag = null; return; }
      step(Math.sign(d)); drag.last = e.clientY; drag.lastX = e.clientX;
    }
  } else if (world && e.pointerType === 'mouse') world.pointer(e.clientX, e.clientY);
});
canvas.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (world && d && !d.moved) world.tap(e.clientX, e.clientY); });
canvas.addEventListener('pointercancel', () => { drag = null; });
document.addEventListener('pointerleave', () => world && world.leave());

function onPick(p) {
  if (!p) return;
  if (p.empty) { if (state.open) closeItem(); return; }
  if (p.theme) return flipTheme();
  if (p.view) return go('#' + p.view);
  if (p.job !== undefined) return jobTabs.pick(p.job);
  if (p.cat !== undefined) { if (aboutAt !== 2) go('#stack'); world.cat(p.cat); $(`.rack[data-cat="${p.cat}"]`).scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); return; }
  if (p.mail) { location.href = 'mailto:contact@ctrlaltdev.me'; return; }
  if (!p.item) return;
  const i = state.list.findIndex((x) => x.slug === p.item.slug);
  if (state.open) return;
  if (state.layout === 'wall' || i === state.cur) openItem(state.list[i]); else setCur(i);
}

/* ---------- start ---------- */
jobTabs.pick(0); aboutTabs.pick(0); paintNow(); setLayout('list');
history.scrollRestoration = 'manual';
go(location.hash || '#home', { push: false, focus: false });

const fab = $('.chat-fab'); if (fab) $('.bar__tools').prepend(fab);

(async () => {
  try {
    const { createWorld } = await import('./world.js?v=20261225a');
    world = await createWorld(canvas, { pick: onPick }, {
      calm, small, textTop: (v) => $('.' + v).getBoundingClientRect().top, theme: themeName(), items: all, count: all.length,
      jobs: $$('[data-tabs="job"] [role="tab"]').map((b, i) => ({ org: b.dataset.org, date: b.dataset.date, side: i === 1 || i === 2 })),
      stack: $$('.rack .chips').map((ul) => $$('li', ul).map((li) => li.textContent))
    });
    root.classList.add('gl');
    setLayout('crate');
    world.list(state.list, state.cur);
    world.job(state.job);
    world.show(state.view);
    if (state.open) world.open(state.open);
    canvas.addEventListener('webglcontextlost', () => { world = null; root.classList.remove('gl'); setLayout('list'); });
  } catch (e) {
    world = null; root.classList.add('flat');          // no WebGL or no CDN: the list layout has everything
    console.warn('3D view unavailable, showing the list.', e);
  }
  // live-meta.js may append newly released repositories; give each one a sleeve too
  new MutationObserver(() => {
    const fresh = $$('#catalog .pkg').filter((c) => !all.some((x) => x.card === c)).map(readCard);
    if (!fresh.length) return;
    fresh.forEach((x) => { all.push(x); if (world) world.add(x); });
    setFilter(state.filter);
    if (state.open && world) world.open(state.open);
  }).observe($('#catalog'), { childList: true, subtree: true });
})();
