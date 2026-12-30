/* The red button, and what happens after it: the story of the crash and of the way back. Every number in it comes from the desk's report;
   when something did not come back it is said here as plainly as when everything did. */
import { t, num } from '../i18n.js?v=1';
import { el, panel, key, money, units, orders } from './ui-kit.js?v=1';
import { shortHash } from './ui-sums.js?v=1';
const STEP = 520;      // ms between two lines of the report; they are read, not only seen
const bytes = (n) => (n === 1 ? t('1 byte') : t('{n} bytes', { n: num(n) }));

export function createRed(press) {
  const { box, h } = panel('red', t('The red button'), 'break'), b = el('button', 'ex-dome'), words = el('p', '', t('It kills the exchange in the middle of a write, and the street goes dark. Then see if anything is missing.')); b.type = 'button'; h.classList.add('sr-only'); b.append(el('span', '', t('Break it'))); words.id = 'ex-red-what'; b.setAttribute('aria-describedby', words.id); b.addEventListener('click', press);
  const ring = el('div', 'ex-ring'); ring.append(b); box.append(ring, words); return { box, button: b };
}

/* back(): start it again. fresh(): give up the old market. leave(): the visitor has read it */
export function createStory({ calm, back, fresh, leave }) {
  const box = el('section', 'ex-story'), card = el('div', 'ex-card'), h = el('h2', '', ''), lead = el('p', 'ex-lead'), list = el('ol', 'ex-steps'), keys = el('div', 'actions'); let turn = 0;
  box.hidden = true; h.tabIndex = -1; h.id = 'ex-story-h'; lead.id = 'ex-story-p'; h.setAttribute('aria-describedby', lead.id); box.setAttribute('aria-labelledby', h.id); card.append(h, lead, list, keys); box.append(card);
  const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms));
  const say = (state, title, text, ...more) => { box.hidden = false; box.dataset.state = state; h.textContent = title; lead.textContent = text; keys.replaceChildren(...more); };
  const look = () => { card.scrollTop = 0; h.focus({ preventScroll: true }); };
  const line = (ok, title, ...what) => { const n = el('li'), b = el('div'); n.dataset.ok = ok; b.append(el('b', '', title), ...what.map((w) => (typeof w === 'string' ? el('span', '', w) : w))); n.append(b); return n; };
  const pair = (a, b, same) => { const n = el('dl', 'ex-pair'); n.dataset.same = same; for (const [name, v, full] of [[t('before'), a[0], a[1]], [t('after'), b[0], b[1]]]) { const d = el('dd', '', v); if (full) d.title = full; n.append(el('dt', '', name), d); } return n; };

  function steps(r, account) {
    const all = [line(true, t('A new process read the log'), r.snapshotSeq ? t('{n} commands replayed in {ms} ms, after the snapshot at command {seq}.', { n: num(r.replayed), ms: num(r.replayMs), seq: num(r.snapshotSeq) }) : t('{n} commands replayed in {ms} ms, from the very first one.', { n: num(r.replayed), ms: num(r.replayMs) }))];
    all.push(line(true, r.tornBytes ? t('It cut off the torn record') : t('No record was torn'), r.tornBytes ? t('The log ended in the middle of one: {bytes} removed.', { bytes: bytes(r.tornBytes) }) : t('The log ends on a whole record.')));
    if (r.same !== null) {
      const alike = r.hashBefore === r.hashAfter;
      all.push(line(alike, alike ? t('The fingerprint of the market is the same') : t('The fingerprint of the market is NOT the same'), pair([shortHash(r.hashBefore), r.hashBefore], [shortHash(r.hashAfter) || t('none'), r.hashAfter], alike)));
      all.push(line(!r.lost.length, r.lost.length ? t('Confirmed orders are missing: {ids}', { ids: r.lost.slice(0, 8).map((id) => num(id)).join(', ') }) : t('Every confirmed order is there'), pair([num(r.confirmedBefore)], [num(r.confirmedAfter)], !r.lost.length)));
      all.push(line(r.accountSame, r.accountSame ? t('Your account is the same') : t('Your account is NOT the same'), ...(account ? [t('{cash} and {units}', { cash: money(account.cash), units: units(account.units) })] : [])));
    } else all.push(line(true, t('Your account was read back from the log'), t('There was nothing to compare it with.')));
    for (const u of r.unconfirmed) { const vars = { units: units(u.qty) }; all.push(line(true, u.side === 'buy' ? t('Your order to buy {units} had no answer yet', vars) : t('Your order to sell {units} had no answer yet', vars), u.kept ? t('It had reached the disk just in time, so it counts.') : t('It had not reached the disk, so it is gone. You had not been told that it was safe.'))); }
    if (r.extra) all.push(line(true, r.extra === 1 ? t('1 more command had reached the disk') : t('{n} more commands had reached the disk', { n: num(r.extra) }), r.extra === 1 ? t('Nobody had been told yet. It counts too.') : t('Nobody had been told yet. They count too.')));
    return all;
  }
  return {
    box,
    down({ tornBytes, confirmed, error, inPage, left }) {
      turn++; list.replaceChildren();
      const what = left ? t('You left while it was starting. Its log is still here.') : error ? (/quota|no space/i.test(error) ? t('There is no space left on this device for its log, so it stopped.') : t('It stopped by itself: {error}', { error })) : tornBytes ? (inPage ? t('Its process was killed while it was writing. The log ends in the middle of a record: only {bytes} of it got there.', { bytes: bytes(tornBytes) }) : t('Its process was killed while it was writing. The file on the disk ends in the middle of a record: only {bytes} of it got there.', { bytes: bytes(tornBytes) })) : t('Its process was killed. The log ends on a whole record.');
      say('down', t('The market is down'), confirmed ? what + ' ' + t('The log holds {orders} it had confirmed, yours and the bots\'. Each of them has to come back.', { orders: orders(confirmed) }) : what, key(t('Start it again'), back, 'key--go'), ...(error ? [key(t('Delete it and start a new market'), fresh)] : [])); look();
    },
    starting() { turn++; say('back', t('Starting again'), t('A new process starts with an empty memory. All it gets is the log.')); list.replaceChildren(); look(); },
    failed(error, net) { say('failed', t('It did not start'), t('This is the reason: {error}', { error }), key(t('Try again'), back, 'key--go'), ...(net ? [] : [key(t('Delete it and start a new market'), fresh)])); list.replaceChildren(); look(); },
    /* the report, line by line; true when it was not interrupted */
    async back(r, account) {
      const mine = ++turn, whole = r.same !== false; list.replaceChildren();
      for (const n of steps(r, account)) { list.append(n); n.scrollIntoView({ block: 'nearest' }); await wait(STEP); if (mine !== turn) return false; }
      say(whole ? 'whole' : 'broken', whole ? t('Nothing was lost') : t('Something is missing'), whole ? t('It was open again after {s} s.', { s: num(r.ms / 1000, { maximumFractionDigits: 1 }) }) : t('This should not happen. What does not match is marked below.'), key(t('Go on trading'), leave, 'key--go')); look(); return true;
    },
    hide() { turn++; box.hidden = true; }
  };
}
