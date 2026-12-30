/* The time machine, #time and #time/<stop>: a line of years at the bottom, and above it the room as it was at that stop (room-time.js),
   or the street as it was (outside.at), where only a small chip stays. The stops are in timeline.js. Whatever closes it, today comes back. */
import { TIMELINE, SINCE, lastDay } from './timeline.js?v=1';
import { num, lang, rtl } from './i18n.js?v=1';
const RUN = 25000, LAST = TIMELINE.length - 1;      // ms from the first year to today
const ICON = { play: 'M8 5v14l11-7z', stop: 'M7 7h10v10H7z', back: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6' };

export function create(api) {
  const { t, state, root, all, go, onGo } = api, host = document.getElementById('time'), street = document.getElementById('city');
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids); return n; };
  const icon = (name) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name]); s.append(p); return s; };
  const key = (cls, press, ...kids) => { const b = el('button', cls, ...kids); b.type = 'button'; b.addEventListener('click', press); return b; };
  /* the years of the page are those of the Gregorian calendar, in every language */
  const tell = (stop, how) => new Intl.DateTimeFormat(`${lang === 'en' ? 'en-US' : lang}-u-ca-gregory`, { ...how, timeZone: 'UTC' }).format(stop.date ? new Date(lastDay(stop.date)) : new Date());
  const year = (stop) => tell(stop, { year: 'numeric' }), month = (stop, how = 'long') => (stop.date && stop.date.length === 4 ? '' : tell(stop, { month: how })), when = (stop) => (!stop.date ? t('Today') : month(stop) ? tell(stop, { month: 'long', year: 'numeric' }) : year(stop));
  let at = 0, timer = 0, outside = false, past = false;

  /* ---------- the line of years ---------- */
  const big = el('b'), small = el('span'), title = el('h2'), text = el('p', 'time__text'), line = el('input', 'time__in'), ticks = el('ol', 'time__ticks'), playing = key('key key--go time__play', () => play(!timer));
  const note = el('p', 'fine time__note'); title.tabIndex = -1; text.setAttribute('aria-live', 'polite'); ticks.setAttribute('aria-hidden', 'true'); Object.assign(line, { type: 'range', min: 0, max: LAST, step: 1, value: 0 }); line.setAttribute('aria-label', t('Years'));
  TIMELINE.forEach((stop, i) => { const li = el('li', '', !stop.date ? t('Today') : i && year(stop) === year(TIMELINE[i - 1]) ? month(stop, 'short') : year(stop)); li.style.setProperty('--k', i / LAST); ticks.append(li); });
  const room = key('seg__b', () => {}, t('Room')), out = key('seg__b', () => goOut(), t('Street')), seg = el('div', 'seg time__seg', room, out); room.setAttribute('aria-pressed', 'true'); out.setAttribute('aria-pressed', 'false'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', t('Picture'));
  const rail = el('div', 'time__rail', line, ticks);
  host.replaceChildren(el('div', 'panel time', el('p', 'time__year', big, small), el('div', 'time__words', title, text), seg, el('div', 'time__line', playing, rail), note));

  /* the address follows the line without filling the history; go() then calls show() */
  function pick(i) { i = Math.max(0, Math.min(LAST, i)); if (i === at && state.view === 'time') return; const hash = '#time/' + TIMELINE[i].id; history.replaceState(null, '', hash); go(hash, { push: false, focus: false }); }
  function play(on) {
    clearInterval(timer); timer = 0; text.setAttribute('aria-live', on ? 'off' : 'polite'); playing.replaceChildren(icon(on ? 'stop' : 'play'), el('span', '', on ? t('Stop') : t('Play'))); if (!on) return;
    if (at === LAST) pick(0); timer = setInterval(() => { pick(at + 1); if (at >= LAST) play(false); }, RUN / LAST);
  }
  line.addEventListener('input', () => { play(false); pick(+line.value); });
  addEventListener('keydown', (e) => {
    if (state.view !== 'time' || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, dialog, .chat')) return;
    const by = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, Home: -LAST, End: LAST }[e.key]; if (by) { e.preventDefault(); play(false); pick(at + by); }
  });

  /* ---------- the street of that day, and the chip over it ---------- */
  const date = el('a'), chip = el('div', 'hud time-chip'), before = key('key key--icon', () => walk(-1), icon('back')), after = key('key key--icon', () => walk(1), icon('next')), today = key('key', () => { leaveOut(); street.querySelector('.key--go')?.focus({ preventScroll: true }); }, t('Back to today'));
  before.setAttribute('aria-label', t('Earlier')); after.setAttribute('aria-label', t('Later')); chip.setAttribute('role', 'group'); chip.setAttribute('aria-label', t('Time machine')); { const live = el('p', '', date); live.setAttribute('aria-live', 'polite'); chip.append(before, live, after, today); } chip.hidden = true; street.append(chip);
  const canGoOut = () => typeof api.outside.at === 'function' && root.classList.contains('room3d');
  function paintOut() { const stop = TIMELINE[at]; api.outside.at(stop.date && lastDay(stop.date), SINCE); date.textContent = when(stop); date.href = '#time/' + stop.id; date.title = t('Back to the years'); before.disabled = at === 0; after.disabled = at === LAST; }
  function goOut() { play(false); outside = true; paintOut(); chip.hidden = false; history.pushState(null, '', '#city'); root.classList.remove('first'); go('#city', { push: false, focus: false }); }      // the question about the umbrella is for today
  function walk(by) { at = Math.max(0, Math.min(LAST, at + by)); paintOut(); if (before.disabled || after.disabled) date.focus({ preventScroll: true }); }      // a key that goes dark lets go of the focus
  function leaveOut() { outside = false; chip.hidden = true; api.outside.at(null); }

  onGo((view) => {
    if (view !== 'time') { if (timer) play(false); if (past) { past = false; api.world?.at?.(null); } }
    if (view !== 'city' && outside) leaveOut();
  });
  play(false);
  return {
    /* id: a stop of the timeline; without one it begins at the first */
    show(id) {
      const first = !host.contains(document.activeElement) && document.activeElement === document.body, stop = TIMELINE[at = Math.max(0, TIMELINE.findIndex((s) => s.id === id))];
      big.textContent = year(stop); small.textContent = stop.date ? month(stop) : t('Today'); title.textContent = stop.date ? t(stop.title) : t('The room today'); text.textContent = t(stop.text, { n: num(all.length) });
      line.value = at; line.setAttribute('aria-valuetext', `${when(stop)}. ${title.textContent}`); rail.style.setProperty('--at', at / LAST); [...ticks.children].forEach((li, i) => li.classList.toggle('is-on', i === at));
      note.textContent = root.classList.contains('room3d') ? t('The dates are real. A project with private code stands at its last update. The computers on the desk are only a drawing, and the exchange in the street belongs to today.') : t('Without 3D the picture of the room stays as it is today.');
      out.hidden = !canGoOut(); seg.hidden = out.hidden; past = true; api.world?.at?.(stop); if (first) title.focus({ preventScroll: true });
    }
  };
}
