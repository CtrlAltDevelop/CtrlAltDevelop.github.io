// Every finished drawing, each with a link that saves it as a picture.
import { setText } from '../i18n.js';

const KEEP = 30;

export function createGallery() {
  const el = document.createElement('details');
  el.className = 'gallery';
  el.hidden = true;
  const summary = document.createElement('summary');
  const shots = document.createElement('div');
  shots.className = 'shots';
  el.append(summary, shots);
  let count = 0;

  return {
    el,
    // `word` is a [key] to translate, or a player's own word.
    add(canvas, word) {
      const copy = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
      const ctx = copy.getContext('2d');
      ctx.fillStyle = '#fff'; // the board's white is only CSS, so paint it into the picture
      ctx.fillRect(0, 0, copy.width, copy.height);
      ctx.drawImage(canvas, 0, 0);
      const url = copy.toDataURL('image/png');
      count += 1;
      const figure = document.createElement('figure');
      const image = Object.assign(document.createElement('img'), { src: url, alt: '' });
      const caption = document.createElement('figcaption');
      const name = document.createElement('span');
      setText(name, 'drawCaption', { word });
      const save = Object.assign(document.createElement('a'), { href: url, download: `duoplay-${count}.png` });
      setText(save, 'drawSave');
      caption.append(name, save);
      figure.append(image, caption);
      shots.prepend(figure);
      while (shots.childElementCount > KEEP) shots.lastElementChild.remove();
      el.hidden = false;
      setText(summary, 'drawGallery', { n: shots.childElementCount });
    },
  };
}
