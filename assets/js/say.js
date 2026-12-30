/* What the owner says: one line of subtitles at the bottom of the picture, read out by screen readers. The tour, the guide and the
   exchange share it. say('') takes it away. quiet: the same words are read out somewhere else already. While he leads a tour (lead), only the tour changes the line. */
const box = document.createElement('p'); box.className = 'say'; box.setAttribute('role', 'status'); box.dir = 'auto'; let timer = 0, led = false;
export function say(text, { ms = 0, lead = false, quiet = false } = {}) {
  if (led && !lead) return; led = lead && !!text;
  if (!box.isConnected) document.body.append(box);
  clearTimeout(timer); box.setAttribute('aria-live', quiet ? 'off' : 'polite'); box.textContent = text; box.classList.toggle('is-on', !!text); if (text && ms) timer = setTimeout(() => say('', { lead }), ms);
}
