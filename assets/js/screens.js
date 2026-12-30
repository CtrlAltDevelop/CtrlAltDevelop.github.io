/* What the desk's monitor shows while nothing is open on it: code, the projects in numbers, the job, a few projects, the street
   outside. Each one opens what it shows. The list comes from app.js, the numbers and names from the page. */
import { t, num, paintFont } from './i18n.js?v=1';
export const SCREEN_MS = 6500;

export function createScreens({ code, drawn, bar, c, job: now, list, tint, wake }) {
  const PX = 1024, base = (g, w, h, title) => { g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); g.textAlign = 'left'; g.fillStyle = c('lav'); g.font = `500 ${w * 0.036}px ${paintFont()}`; g.fillText(title, w * 0.07, h * 0.15, w * 0.86); };
  const big = (g, text, x, y, size, most) => { g.fillStyle = '#FFFFFF'; g.font = `700 ${size}px ${paintFont()}`; g.fillText(text, x, y, most); };
  function lines(g, text, x, y, w, step, most) { let row = ''; for (const word of text.split(' ')) { if (row && g.measureText(row + ' ' + word).width > w) { g.fillText(row, x, y); y += step; row = word; if (!--most) return; } else row = row ? row + ' ' + word : word; } g.fillText(row, x, y); }
  const KINDS = {
    count: ({ rows, past }) => drawn(1, 0.625, (g, w, h) => {
      base(g, w, h, past ? t('Released so far') : t('What I have built')); const sum = rows.reduce((a, r) => a + r.n, 0), most = Math.max(...rows.map((r) => r.n)); big(g, num(sum), w * 0.065, h * 0.42, w * 0.17, w * 0.32); g.fillStyle = c('pale'); g.font = `500 ${w * 0.045}px ${paintFont()}`; g.fillText(t('projects'), w * 0.07, h * 0.54, w * 0.31);
      rows.forEach((r, i) => { const y = h * (0.26 + i * 0.145); g.fillStyle = c('pale'); g.font = `500 ${w * 0.034}px ${paintFont()}`; g.fillText(t(r.name), w * 0.42, y, w * 0.42); g.textAlign = 'right'; g.fillText(num(r.n), w * 0.93, y); g.textAlign = 'left'; bar(g, c('glass'), w * 0.42, y + h * 0.025, w * 0.51, h * 0.03); bar(g, tint[r.id] || c('lav'), w * 0.42, y + h * 0.025, w * 0.51 * r.n / most, h * 0.03); });
    }, PX),
    job: ({ job = now, past }) => drawn(1, 0.625, (g, w, h) => { const year = job.when.split('–')[0]; base(g, w, h, past ? t('Since {year}', { year }) : t('Now, since {year}', { year })); big(g, job.org, w * 0.07, h * 0.38, w * 0.082, w * 0.86); g.fillStyle = c('coral'); g.font = `700 ${w * 0.042}px ${paintFont()}`; g.fillText(job.role, w * 0.07, h * 0.5, w * 0.86); g.fillStyle = c('pale'); g.font = `400 ${w * 0.04}px ${paintFont('Inter')}`; lines(g, job.text, w * 0.07, h * 0.65, w * 0.84, h * 0.095, 3); }, PX),
    street: () => drawn(1, 0.625, (g, w, h) => {
      const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#0D0B1F'); r.addColorStop(1, '#3A3163'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      ['violet', 'coral', 'lav', 'cyan', 'peach'].forEach((n, i) => { const x = w * (0.04 + i * 0.19), t = h * (0.3 + (i * 7 % 4) * 0.055); g.fillStyle = c('furn'); g.fillRect(x, t, w * 0.17, h * 0.8 - t); g.fillStyle = c(n); g.fillRect(x + w * 0.015, h * 0.6, w * 0.14, h * 0.045); g.fillStyle = c('yellow'); for (let k = 0; k < 6; k++) if ((k + i) % 3) g.fillRect(x + w * (0.025 + k % 3 * 0.047), t + h * (0.05 + Math.floor(k / 3) * 0.1), w * 0.024, h * 0.05); g.fillStyle = c('peach'); g.fillRect(x + w * 0.03, h * 0.67, w * 0.11, h * 0.13); });
      g.fillStyle = c('black'); g.fillRect(0, h * 0.8, w, h * 0.2); g.strokeStyle = 'rgba(221,216,243,.38)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 137) % w, y = (i * 211) % h; g.moveTo(x, y); g.lineTo(x - 5, y + 26); } g.stroke(); big(g, t('It is raining. Go outside?'), w * 0.07, h * 0.18, w * 0.05, w * 0.86);
    }, PX),
    cover({ src, name, note }) {
      const draw = (img) => (g, w, h) => { g.fillStyle = c('screen'); g.fillRect(0, 0, w, h); if (img) g.drawImage(img, 0, 0, w, h); g.fillStyle = 'rgba(16,14,32,.9)'; g.fillRect(0, h * 0.8, w, h * 0.2); big(g, name, w * 0.05, h * 0.885, w * 0.042, w * 0.9); g.fillStyle = c('pale'); g.font = `400 ${w * 0.032}px ${paintFont('Inter')}`; g.fillText(note, w * 0.05, h * 0.955, w * 0.9); };
      const m = drawn(1, 0.625, draw(null), PX), img = new Image(); img.onload = () => { const n = m.map.image; draw(img)(n.getContext('2d'), n.width, n.height); m.map.needsUpdate = true; wake(); }; img.src = src; return m;
    }
  };
  const made = new Map([[0, code]]), all = [{ label: 'All projects', href: '#work' }, ...list]; let i = 0;
  return {
    face() { if (!made.has(i)) made.set(i, KINDS[all[i].kind](all[i])); return made.get(i); },
    tag: () => ({ href: all[i].href, label: all[i].label }), next() { i = (i + 1) % all.length; }, at: () => i, to(n) { i = n % all.length; },
    draw: (kind, what) => KINDS[kind](what),      // one picture of its own, for the room as it was (room-time.js)
    destroy() { for (const m of made.values()) { m.map.dispose(); m.dispose(); } }
  };
}
