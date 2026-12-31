// A drawing board for one phone: nothing is sent, and the ink never runs out.
import { COLORS } from './draw.js';
import { setText } from '../i18n.js';

const SIZE = 600;
const WIDTH = 7;

export function createCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  canvas.className = 'party-canvas';
  canvas.dataset.label = 'drawBoard';
  canvas.setAttribute('role', 'img');
  const ctx = canvas.getContext('2d');
  Object.assign(ctx, { lineWidth: WIDTH, lineCap: 'round', lineJoin: 'round', strokeStyle: COLORS[0] });

  let last = null;
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * SIZE, ((e.clientY - box.top) / box.height) * SIZE];
  };
  const stroke = (e) => {
    if (!last) return;
    const next = point(e);
    ctx.beginPath();
    ctx.moveTo(...last);
    ctx.lineTo(...next);
    ctx.stroke();
    last = next;
  };
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); last = point(e); stroke(e); };
  canvas.onpointermove = stroke;
  canvas.onpointerup = canvas.onpointercancel = () => { last = null; };

  const pens = COLORS.map((color, i) => {
    const pen = document.createElement('button');
    pen.type = 'button';
    pen.className = 'pen';
    pen.style.setProperty('--pen', color);
    Object.assign(pen.dataset, { label: 'partyPen', args: JSON.stringify({ n: i + 1 }) });
    pen.setAttribute('aria-pressed', String(i === 0));
    pen.onclick = () => {
      ctx.strokeStyle = color;
      pens.forEach((p) => p.setAttribute('aria-pressed', String(p === pen)));
    };
    return pen;
  });
  const wipe = document.createElement('button');
  wipe.type = 'button';
  setText(wipe, 'wipe');
  wipe.onclick = () => ctx.clearRect(0, 0, SIZE, SIZE);
  const tools = document.createElement('div');
  tools.className = 'party-pens';
  tools.append(...pens, wipe);
  return [canvas, tools];
}
