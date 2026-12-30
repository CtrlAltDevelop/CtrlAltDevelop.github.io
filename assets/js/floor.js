/* The wall of one floor: everything about one project, on one page. The words and links come from its card, the longer text and the
   pictures from its case study (/case-studies/<slug>/), so nothing is written here twice. */
import { t } from './i18n.js?v=1';
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
const studies = new Map();

/* the case study as [{ title, nodes }] and its pictures; null when there is none */
async function study(slug) {
  if (!studies.has(slug)) studies.set(slug, (async () => {
    const r = await fetch(`/case-studies/${slug}/`); if (!r.ok) return null; const main = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main'); if (!main) return null;
    const parts = [], shots = []; for (const n of main.children) {
      if (n.matches('.study__shots')) shots.push(...[...n.querySelectorAll('figure')].map((f) => { const i = f.querySelector('img'); return { src: i.getAttribute('src'), alt: i.alt, w: +i.getAttribute('width'), h: +i.getAttribute('height') }; }));
      else if (n.tagName === 'H2') parts.push({ title: n.textContent, nodes: [] }); else if (n.matches('.actions')) break; else if (parts.length && n.matches('p, ul, ol')) parts[parts.length - 1].nodes.push(n);
    }
    return parts.length ? { parts, shots } : null;
  })().catch(() => { studies.delete(slug); return null; }));
  return studies.get(slug);
}
const fromCard = (card) => [...card.querySelectorAll('dl dt')].map((d) => ({ title: d.textContent, nodes: [el('p', '', d.nextElementSibling.textContent)] }));

export function hang(wall, it, run) {
  const head = wall.querySelector('.floor__head'), side = wall.querySelector('.floor__side'), notes = wall.querySelector('.floor__notes'), title = head.querySelector('.floor__name'), token = wall.dataset.slug = it.slug;
  title.textContent = it.name; head.querySelector('.floor__desc').textContent = it.desc;
  head.querySelector('.tags').replaceChildren(...[...it.card.querySelectorAll('.tags li')].map((n) => el('li', '', n.textContent)));

  /* the large picture; a small one takes its place when it is pressed, and pressing the large one fills the wall */
  const big = el('button', 'shot'), img = el('img'), cap = el('span', 'shot__cap'), row = el('div', 'thumbs'); big.type = 'button'; big.append(img, cap); side.replaceChildren();
  const show = (p, b) => { img.src = p.src; img.alt = p.alt; cap.textContent = p.alt; big.classList.toggle('is-tall', p.h > p.w); big.setAttribute('aria-label', t('{name}. Enlarge', { name: p.alt })); row.querySelectorAll('button').forEach((n) => n.setAttribute('aria-pressed', String(n === b))); };
  const thumb = (p) => { const b = el('button', 'thumb'), i = el('img'); b.type = 'button'; i.src = p.src; i.alt = ''; i.loading = 'lazy'; b.append(i); b.setAttribute('aria-label', p.alt); b.addEventListener('click', () => show(p, b)); row.append(b); return b; };
  big.addEventListener('click', () => { const on = wall.classList.toggle('is-big'); big.setAttribute('aria-expanded', String(on)); }); wall.classList.remove('is-big');
  const cover = it.cover && { src: it.cover, alt: t('{name}, preview', { name: it.name }), w: 960, h: 600 }; if (cover) { side.append(big, row); show(cover, thumb(cover)); }

  const links = el('div', 'floor__links'); if (it.site) { const b = el('button', 'key key--go', t('Try it here')); b.type = 'button'; b.addEventListener('click', () => run(it.name, it.site)); links.append(b); }
  for (const a of it.card.querySelectorAll('.pkg__links a')) if (/^https?:|^mailto:/.test(a.getAttribute('href'))) { const n = el('a', 'key', a.textContent.replace('↗', '').trim()); n.href = a.href; n.target = '_blank'; n.rel = 'noopener'; if (a.getAttribute('aria-label')) n.setAttribute('aria-label', a.getAttribute('aria-label')); links.append(n); }
  const add = it.pypi ? `pip install ${it.pypi}` : it.pub ? `${it.lang === 'Flutter' ? 'flutter' : 'dart'} pub add ${it.pub}` : '';
  if (add) { const box = el('div', 'detail__cmd'), code = el('code', '', add), copy = el('button', 'key', t('Copy')); copy.type = 'button'; copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(add); copy.textContent = t('Copied'); } catch (e) { getSelection().selectAllChildren(code); copy.textContent = t('Selected'); } }); box.append(code, copy); side.append(box); }
  if (links.children.length) side.append(links);

  const fill = (parts) => notes.replaceChildren(...parts.map((p) => { const n = el('section', 'note'); n.append(el('h4', '', p.title), ...p.nodes.map((q) => { const m = document.importNode(q, true); m.querySelectorAll('a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; }); return m; })); return n; }));
  fill(fromCard(it.card)); wall.scrollTop = 0;
  study(it.slug).then((s) => { if (!s || wall.dataset.slug !== token) return; fill(s.parts); s.shots.forEach(thumb); });
}
