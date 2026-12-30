/* The guide: the owner walks to the thing an answer of the chat is about, and compares a job ad with the site.
   chat.js makes the panel and talks to the worker; it sends chat:open, chat:ask and chat:answer on the document, and this file
   goes to the place. It never pulls anyone away: the first answer asks, the choice is kept, and somebody who has touched the page
   since the question gets a link instead. An older worker answers without a place: then the place is found here, from the words. */
import { t, num, lang } from './i18n.js?v=1';
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) { n.textContent = text; n.dir = 'auto'; } return n; };
const key = (text, cls, fn) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const SAY_MS = 6000, SAY_MOST = 90, HOLD_MS = 2500, SLOW_MS = 8000, GIVE_UP_MS = 90_000;      // the worker tries three models, 60 s at the most
const AD = { least: 40, most: 6000 };      // the same two numbers as in worker/index.js

/* ---------- the places ---------- */
const NAMES = {
  home: 'The room', hiring: 'Résumé on one page', work: 'Work', experience: 'Experience', 'about-me': 'About', approach: 'How I work', stack: 'Stack', research: 'Education and publications', collaborations: 'Collaborations', contact: 'Contact',
  papers: 'Papers', guitars: 'Guitars', music: 'Gramophone', games: 'Games', films: 'Posters', books: 'Books', city: 'The city outside',
  'work/flutter': 'Dart & Flutter', 'work/python': 'Python', 'work/project': 'Projects', 'work/product': 'Products', 'work/personal': 'Personal'
};
/* every address that exists on this page now, with its name; the projects are in api.all */
function places() {
  const list = new Map(Object.entries(NAMES).filter(([id]) => document.getElementById(id.split('/')[0])).map(([id, name]) => ['#' + id, t(name)]));
  $$('#research .paper[data-id]').forEach((li) => list.set('#papers/' + li.dataset.id, li.dataset.name));
  if (document.documentElement.classList.contains('room3d')) $$('#map-road [data-stop]:not([data-stop="home"])').forEach((b) => list.set('#city/' + b.dataset.stop, b.textContent)); else list.delete('#city');
  return list;
}

/* ---------- the place in an answer that names none ---------- */
const flat = (s) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
/* the projects a text names, in its order. The longest name first, so that verdict_bloc is not also verdict */
function named(text, items) {
  let rest = flat(text); const found = [];
  for (const { word, it } of items.flatMap((it) => [it.slug, it.name].map((w) => ({ word: flat(w), it }))).sort((a, b) => b.word.length - a.word.length)) {
    for (let at; (at = rest.indexOf(word)) >= 0;) { found.push({ at, it }); rest = rest.slice(0, at) + ' ' + '\0'.repeat(word.length - 2) + ' ' + rest.slice(at + word.length); }
  }
  return [...new Set(found.sort((a, b) => a.at - b.at).map((f) => f.it))];
}
const TOPICS = [      // shortcut: English words only; the new worker names the place itself, in every language
  ['#contact', /\b(contact|e-?mail|hire|hiring|freelance|availab\w+)\b/i], ['#papers', /\b(papers?|publications?|published research)\b/i], ['#research', /\b(education|degree|university|stud(y|ied))\b/i],
  ['#experience', /\b(experience|career|employers?|worked at|deltafx|alpha niro|bull-x-bear|katana)\b/i], ['#stack', /\b(stack|skills?|technolog\w+|programming languages)\b/i], ['#approach', /\b(how (do|does) (you|he|mohammad) work|approach)\b/i]
];
const MANY = 4;
export function findPlace(question, reply, items) {
  const topic = (text) => (TOPICS.find(([, re]) => re.test(text)) || [])[0], asked = named(question, items)[0];
  if (asked) return '#work/' + asked.slug;
  if (topic(question)) return topic(question);
  const told = named(reply, items); if (!told.length) return topic(reply.replace(/\S+@\S+/g, '').replace(/\be-?mail\w*/gi, '')) || '';      // "write an email" ends many answers
  if (told.length < MANY) return '#work/' + told[0].slug;
  return told.every((it) => it.folder === told[0].folder) ? '#work/' + told[0].folder : '#work';
}

export function create(api) {
  const { say, small, root, state } = api, chat = $('.chat'), log = $('.chat__log', chat), ask = $('.chat__form', chat), endpoint = $('meta[name="chat-endpoint"]').content;

  /* a project is a floor while he is outside, and the monitor on the desk while he is in the room */
  function resolve(hash) {
    const slug = (/^#(?:work|city)\/(.+)$/.exec(hash) || [])[1], it = slug && api.all.find((x) => x.slug === slug);
    if (it) return { hash: (state.view === 'city' && root.classList.contains('room3d') ? '#city/' : '#work/') + it.slug, name: it.name };
    const name = places().get(hash); return name ? { hash, name } : null;
  }

  /* ---------- is somebody reading? Then nothing moves ---------- */
  let asked = 0, touched = 0;
  for (const type of ['pointerdown', 'wheel', 'keydown']) addEventListener(type, (e) => { if (!(e.target.closest && e.target.closest('.chat, .chat-fab'))) touched = performance.now(); }, { capture: true, passive: true });
  const reading = () => touched > asked || !!$('.runner.is-full, dialog[open]') || document.activeElement.tagName === 'IFRAME' || chat.hidden;

  /* ---------- going there ---------- */
  const unfold = key('', 'guide__unfold', () => fold(false)); unfold.setAttribute('aria-label', t('Show the whole chat')); ask.prepend(unfold);
  function fold(on) { chat.classList.toggle('is-folded', on); root.classList.toggle('chat-folded', on); if (on && chat.contains(document.activeElement)) unfold.focus({ preventScroll: true }); else if (document.activeElement === unfold) log.focus(); }
  /* the exchange fills the window: who touches it wants to use it, and elsewhere there is room again */
  const HALL = '#city/exchange', low = matchMedia('(max-height: 560px)');
  addEventListener('pointerdown', (e) => { if (!chat.hidden && !chat.classList.contains('is-folded') && e.target.closest('.hall')) fold(true); });
  api.onGo((view, item) => { if (!small.matches && chat.classList.contains('is-folded') && '#' + view + '/' + item !== HALL) fold(false); });
  log.tabIndex = 0;      // so that the arrow keys can scroll it
  /* what is being read stays in sight, from its first line, also when the chat gets lower */
  let shown = null; const look = (n = shown) => { shown = n; if (n) log.scrollTop = n.offsetTop - log.offsetTop - 8; }; new ResizeObserver(() => look()).observe(log);
  /* the job match needs all the height; an ordinary answer leaves half of it to the page */
  const tall = (on) => root.classList.toggle('chat-tall', on);
  /* the page moves the focus to its new title; the visitor is still writing here */
  function hold() {
    const keep = document.activeElement; if (!chat.contains(keep)) return;
    const stop = new AbortController(), end = () => stop.abort(), opt = { capture: true, signal: stop.signal };
    addEventListener('focusin', (e) => { if (!chat.contains(e.target) && !e.target.closest('dialog') && keep.isConnected) keep.focus({ preventScroll: true }); }, opt);
    addEventListener('keydown', end, opt); addEventListener('pointerdown', end, opt); setTimeout(end, HOLD_MS);
  }
  const gesture = (pose) => { const who = state.view === 'city' ? api.outside : api.world; if (who && who.gesture) who.gesture(pose); };
  /* pressed: the visitor asked for it. On a phone the chat then folds to one line, because it covers the page */
  function visit({ hash, line }, pressed) {
    const to = resolve(hash); if (!to) return;
    if (pressed && (small.matches || to.hash === HALL)) fold(true);
    hold();
    if (location.hash === to.hash) gesture('wave'); else api.go(to.hash, { focus: false });
    if (to.hash !== '#city' && (pressed || !small.matches) && !(to.hash === HALL && low.matches)) say(line || t('Here it is: {name}.', { name: to.name }), { ms: SAY_MS, quiet: !!line });      // on the way to the street a question is asked first
  }
  function link(place) {
    const a = el('a', 'guide__go', t('Go to {name}', { name: place.name })); a.href = place.hash;
    a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); e.stopPropagation(); shown = a.closest('li') || a; tall(false); visit(place, true); });
    return a;
  }

  /* ---------- the choice: walk with every answer, or stay ---------- */
  let mode = null; try { mode = localStorage.getItem('guide'); } catch (e) { /* private mode */ } if (mode !== 'show' && mode !== 'stay') mode = null;
  const bar = el('div', 'guide__bar'), seg = el('div', 'seg'), hint = el('p', 'guide__hint'), choices = [['show', 'Show me'], ['stay', 'Stay here']].map(([id, text]) => { const b = key(t(text), 'seg__b', () => setMode(id)); b.dataset.mode = id; return b; });
  hint.id = 'guide-hint'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-labelledby', hint.id); seg.append(...choices); bar.append(hint, seg); $('.chat__head', chat).after(bar);
  function paint() { bar.classList.toggle('is-chosen', !!mode); choices.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); hint.textContent = mode === 'show' ? t('I walk to the place each answer is about.') : mode === 'stay' ? t('I stay here. Answers have a link to their place.') : t('Shall I show you the place each answer is about?'); }
  function setMode(m) { mode = m; try { localStorage.setItem('guide', m); } catch (e) { /* private mode */ } $$('.guide__ask', log).forEach((n) => { const here = n.contains(document.activeElement), a = link(n.place); n.classList.remove('guide__ask'); n.replaceChildren(a); if (here) a.focus(); }); paint(); }
  paint();

  /* the first sentence, if he can say it in one breath */
  const firstLine = (text) => { const s = text.trim().split(/(?<=[.!?؟。])\s|\n/)[0]; return s.length <= SAY_MOST && !/https?:/.test(s) ? s : ''; };

  document.addEventListener('chat:ask', () => { asked = performance.now(); shown = null; fold(false); tall(false); });
  /* the words outside make room for the chat, and the camera of the city looks again at what is free */
  document.addEventListener('chat:open', ({ detail }) => { if (!detail.on) { fold(false); say(''); } if (state.view === 'city') dispatchEvent(new Event('resize')); });
  document.addEventListener('chat:answer', ({ detail: { question, data, node } }) => {
    const told = typeof data.go === 'string', to = resolve(data.go) || (told && !data.go ? null : resolve(findPlace(question, data.reply, api.all)));
    if (!to) { look(node); gesture('wave'); return; }
    const place = { ...to, line: told ? firstLine(data.reply) : '' }, card = el('div', 'guide__card');      // the older worker speaks about him, not as him
    node.after(card);
    if (!mode) {
      card.classList.add('guide__ask'); card.place = place;
      card.append(key(t('Show me {name}', { name: place.name }), 'key key--go', () => { setMode('show'); visit(place, true); }), key(t('Stay here'), 'key', () => { setMode('stay'); $('.chat__in', chat).focus(); }));
    } else card.append(link(place));
    look(node);
    if (mode === 'show' && to.hash !== '#city' && !reading()) visit(place, false); else gesture('wave');
  });

  /* ---------- a job ad, compared with the site ---------- */
  const form = el('form', 'guide__job'), area = el('textarea', 'guide__ad'), count = el('p', 'guide__count'), jobKey = key(t('Paste a job ad'), 'guide__open', () => job(true)); let running = false;
  jobKey.hidden = true; bar.append(jobKey);
  {
    const label = el('label', 'guide__label', t('Paste a job ad. I compare it with what this site shows, and say what is missing.')), note = el('p', 'chat__note', t('The text is sent to an AI model (Google Gemini). This site does not store it.')), acts = el('div', 'guide__acts'), go = el('button', 'key key--go', t('Compare'));
    area.id = 'guide-ad'; label.htmlFor = area.id; area.rows = 6; area.dir = 'auto'; note.id = 'guide-ad-note'; count.id = 'guide-ad-count'; count.setAttribute('role', 'status'); area.setAttribute('aria-describedby', `${note.id} ${count.id}`); go.type = 'submit';
    acts.append(go, key(t('Back to the chat'), 'key', () => job(false))); form.append(label, area, count, note, acts); form.hidden = true; form.noValidate = true; log.before(form);
    area.addEventListener('input', () => tell(area.value.trim().length > AD.most ? long() : ''));
    form.addEventListener('submit', (e) => { e.preventDefault(); const ad = area.value.trim(); if (ad.length < AD.least) tell(t('Please paste the whole ad.')); else if (ad.length > AD.most) tell(long()); else if (!running) compare(ad); if (!form.hidden) area.focus(); });
  }
  const long = () => t('{n} of {most} characters. Please shorten it.', { n: num(area.value.trim().length), most: num(AD.most) });
  function tell(problem) { if (count.textContent !== problem) count.textContent = problem; area.setAttribute('aria-invalid', String(!!problem)); }
  function job(on) { tall(on); form.hidden = !on; chat.classList.toggle('is-job', on); jobKey.setAttribute('aria-expanded', String(on)); if (on) area.focus(); else jobKey.focus(); }

  const bubble = (role, text) => { const b = el('div', 'chat__msg chat__msg--' + role, text); log.append(b); return b; };
  async function compare(ad) {
    running = true; job(false); tall(true); jobKey.disabled = true; $('.chat__chips', log)?.setAttribute('hidden', ''); log.focus(); bubble('user', t('Compare my job ad with your site.'));
    const box = bubble('bot', t('Reading the ad…')), stop = new AbortController(), slow = setTimeout(() => { box.textContent = t('Still reading. A long ad can take a minute.'); }, SLOW_MS), limit = setTimeout(() => stop.abort(), GIVE_UP_MS); box.classList.add('is-typing'); look(box);
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'job', ad, lang }), signal: stop.signal }), data = await r.json();
      if (!r.ok || !data || !Array.isArray(data.fit) || !Array.isArray(data.gaps)) throw Object.assign(new Error('job ' + r.status), { shown: data && typeof data.error === 'string' && t(data.error) });
      result(box, data);
    } catch (e) {
      console.warn('The ad was not compared.', e);
      box.replaceChildren(el('p', '', e.shown || (stop.signal.aborted ? t('The answer took too long. Please try again.') : t('I could not reach the assistant. You can email contact@ctrlaltdev.me.'))), key(t('Back to the ad'), 'key', () => job(true)));
    }
    clearTimeout(slow); clearTimeout(limit); box.classList.remove('is-typing'); running = jobKey.disabled = false;
    look(box);
  }
  /* only plain text: the ad was written by a stranger, so an address in the answer is not made a link */
  const words = (v) => (typeof v === 'string' ? v : '');
  function result(box, { fit, gaps, summary }) {
    const list = (title, items, none, body) => { const ul = el('ul', 'guide__list'); items.forEach((x) => { const li = el('li'); li.append(el('b', '', words(x.need)), ...body(x)); ul.append(li); }); return [el('h3', '', title), items.length ? ul : el('p', '', none)]; };
    box.classList.add('guide__match'); box.replaceChildren();
    if (words(summary)) box.append(el('p', '', summary));
    if (fit.length || gaps.length) box.append(
      ...list(t('What the site shows'), fit, t('The AI found nothing on this site that matches.'), (x) => { const to = resolve(x.go), out = [el('p', '', words(x.evidence))]; if (words(x.quote)) out.push(el('q', '', x.quote)); if (to) out.push(link(to)); return out; }),
      ...list(t('What is missing'), gaps, t('The AI named no gap. That does not prove there is none, so please ask me.'), (x) => [el('p', '', x.unchecked ? t('The AI claimed a match, but its proof is not in the text of this site.') : words(x.note) || t('The site does not show this.'))]));
    box.append(el('p', 'guide__fine', t('Written by an AI from the text of this site. It can make mistakes, so check the evidence.')));
  }
  /* an older worker does not send this header: the key stays away. No model is called */
  fetch(endpoint, { method: 'OPTIONS' }).then((r) => { jobKey.hidden = !(r.headers.get('X-Chat-Modes') || '').split(',').includes('job'); }).catch((e) => console.info('The job match is not available.', e));

  document.dispatchEvent(new CustomEvent('guide:ready'));
  return {};
}
