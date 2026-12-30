/* What the owner says: one line of subtitles at the bottom of the picture, read out by screen readers. The tour, the guide and the
   exchange share it. say('') takes it away. */
const box = document.createElement('p'); box.className = 'say'; box.setAttribute('role', 'status'); box.dir = 'auto'; let timer = 0;
export function say(text, { ms = 0 } = {}) {
  if (!box.isConnected) document.body.append(box);
  clearTimeout(timer); box.textContent = text; box.classList.toggle('is-on', !!text); if (text && ms) timer = setTimeout(() => say(''), ms);
}
