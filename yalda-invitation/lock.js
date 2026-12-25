/* Colour lock.
   Some browsers (Samsung Internet, MIUI/Xiaomi, ...) recolour everything the DOM paints (text, backgrounds, borders,
   <img>) when their own dark mode is on, and nothing in the page can opt out. <canvas> and WebGL are never touched.
   So where index.html has put the class "lk" on <html> (those browsers, or ?lock=1), the DOM keeps doing layout, links,
   music, swiping and animations but is made invisible, and this file paints the same card on canvases instead:
   one under the decorations (the paper) and one over everything (text, lines, frames, photos, dots, music button).
   Any error here switches the lock off, which brings the normal DOM look back. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.classList.contains('lk')) return;

  const hero = document.getElementById('hero'), music = document.getElementById('music'), dotsEl = document.getElementById('dots');
  const paperEl = hero.querySelector('.paper');
  const mk = css => { const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = css; return c; };
  const paperC = mk('position:absolute;inset:0;width:100%;height:100%;display:block');
  const topC = mk('position:fixed;inset:0;width:100%;height:100%;z-index:8;pointer-events:none');
  paperEl.appendChild(paperC); document.body.appendChild(topC);
  const pctx = paperC.getContext('2d'), ctx = topC.getContext('2d');
  const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d');
  let D = 1;

  const images = new Map();
  const image = src => { let i = images.get(src); if (!i) { i = new Image(); i.src = src; images.set(src, i); } return i; };
  const ready = im => im.complete && im.naturalWidth > 0;
  const all = (el, sel) => [...(el.matches(sel) ? [el] : []), ...el.querySelectorAll(sel)];

  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function drawFit(c, im, x, y, w, h, mode, px = .5, py = .5) {
    const k = mode === 'cover' ? Math.max(w / im.naturalWidth, h / im.naturalHeight) : Math.min(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    c.drawImage(im, x + (w - dw) * px, y + (h - dh) * py, dw, dh);
  }

  // ---------- paper (under the WebGL decorations) ----------
  let paperKey = '';
  function drawPaper() {
    const w = paperC.clientWidth, h = paperC.clientHeight;
    const src = hero.classList.contains('fallback') ? 'img/main-bg.webp' : 'img/el/paper.webp', im = image(src);
    const key = [w, h, D, src, ready(im)].join();
    if (key === paperKey || !w || !h) return;
    paperKey = key;
    paperC.width = Math.round(w * D); paperC.height = Math.round(h * D);
    pctx.setTransform(D, 0, 0, D, 0, 0);
    pctx.fillStyle = '#ece2d3'; pctx.fillRect(0, 0, w, h);
    if (ready(im)) drawFit(pctx, im, 0, 0, w, h, 'cover');
  }

  // ---------- text: every word is placed where the browser put it ----------
  const ascents = new Map();
  function paintWords(c, node, el, cs, s) {
    const size = parseFloat(cs.fontSize) * s;
    c.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    c.fillStyle = cs.color; c.direction = cs.direction === 'rtl' ? 'rtl' : 'ltr';
    c.textAlign = cs.direction === 'rtl' ? 'right' : 'left'; c.textBaseline = 'alphabetic';
    c.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : (parseFloat(cs.letterSpacing) * s) + 'px';
    let asc = ascents.get(c.font);
    if (asc == null) { asc = c.measureText('هx').fontBoundingBoxAscent || size * .9; ascents.set(c.font, asc); }
    const txt = node.nodeValue, re = /\S+/g, range = document.createRange();
    for (let m; (m = re.exec(txt));) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (r.width) c.fillText(m[0], cs.direction === 'rtl' ? r.right : r.left, r.top + asc);
    }
  }
  // the poem is "written" with a CSS mask driven by --w; this repeats it: solid up to w-14%, then 18% opaque
  function drawMasked(node, el, cs, s, w) {
    const r = el.getBoundingClientRect(), bw = Math.ceil(r.width) + 4, bh = Math.ceil(r.height) + 4;
    tmp.width = bw * D; tmp.height = bh * D;
    tctx.setTransform(D, 0, 0, D, -(r.left - 2) * D, -(r.top - 2) * D);
    paintWords(tctx, node, el, cs, s);
    tctx.setTransform(D, 0, 0, D, 0, 0);
    const a = (w - 14) / 100, b = w / 100, at = o => o <= a ? 1 : o >= b ? .18 : 1 - .82 * (o - a) / (b - a);
    const g = tctx.createLinearGradient(bw - 2, 0, 2, 0);
    g.addColorStop(0, `rgba(0,0,0,${at(0)})`);
    if (a > 0 && a < 1) g.addColorStop(a, 'rgba(0,0,0,1)');
    if (b > 0 && b < 1) g.addColorStop(b, 'rgba(0,0,0,.18)');
    g.addColorStop(1, `rgba(0,0,0,${at(1)})`);
    tctx.globalCompositeOperation = 'destination-in'; tctx.fillStyle = g; tctx.fillRect(0, 0, bw, bh);
    tctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tmp, r.left - 2, r.top - 2, bw, bh);
  }
  function drawText(rootEl, s) {
    const tw = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      const el = n.parentElement;
      if (!/\S/.test(n.nodeValue) || el.closest('.photo')) continue;
      const cs = getComputedStyle(el), w = parseFloat(cs.getPropertyValue('--w'));
      if (el.matches('.poem .bt span') && w < 114) drawMasked(n, el, cs, s, w);
      else paintWords(ctx, n, el, cs, s);
    }
  }

  // ---------- lines, icons, frames ----------
  function drawLines(rootEl, u, s) {
    for (const i of all(rootEl, '.orn i')) { const r = i.getBoundingClientRect(); ctx.fillStyle = 'rgba(110,15,28,.33)'; ctx.fillRect(r.left, r.top, r.width, r.height); }
    for (const b of all(rootEl, '.orn b')) {
      const r = b.getBoundingClientRect(), side = parseFloat(getComputedStyle(b).width) * s;
      ctx.save(); ctx.translate(r.left + r.width / 2, r.top + r.height / 2); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#6e0f1c'; ctx.fillRect(-side / 2, -side / 2, side, side); ctx.restore();
    }
    for (const el of all(rootEl, '.when .side')) {
      const r = el.getBoundingClientRect(), t = s;
      ctx.fillStyle = 'rgba(110,15,28,.4)'; ctx.fillRect(r.left, r.top, r.width, t); ctx.fillRect(r.left, r.bottom - t, r.width, t);
    }
    for (const el of all(rootEl, '.rsvp')) {                         // the short rule above the text (a ::before in CSS)
      const r = el.getBoundingClientRect(), w = 34 * u;
      ctx.fillStyle = 'rgba(110,15,28,.33)'; ctx.fillRect(r.left + (r.width - w) / 2, r.top, w, s);
    }
    for (const el of all(rootEl, '.pin')) {
      const r = el.getBoundingClientRect(), k = r.width / 24;
      ctx.save(); ctx.translate(r.left, r.top); ctx.scale(k, k);
      ctx.fillStyle = '#6e0f1c'; ctx.fill(new Path2D('M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7z'));
      ctx.fillStyle = '#efe6d8'; ctx.beginPath(); ctx.arc(12, 9, 2.6, 0, 7); ctx.fill(); ctx.restore();
    }
    for (const a of all(rootEl, '.maps a')) {
      if (a.hidden) continue;
      const r = a.getBoundingClientRect(), im = a.querySelector('img');
      ctx.strokeStyle = 'rgba(110,15,28,.15)'; ctx.lineWidth = s; ctx.beginPath();
      ctx.arc(r.left + r.width / 2, r.top + r.height / 2, r.width / 2 - s / 2, 0, 7); ctx.stroke();
      if (im && ready(im)) {
        const ir = im.getBoundingClientRect(), keep = ctx.filter, ka = ctx.globalAlpha;
        ctx.filter = (keep === 'none' ? '' : keep + ' ') + 'saturate(.55) sepia(.15)'; ctx.globalAlpha = ka * .9;
        ctx.drawImage(im, ir.left, ir.top, ir.width, ir.height); ctx.filter = keep; ctx.globalAlpha = ka;
      }
    }
  }

  function drawPhoto(ph, u, s) {
    if (ph.hidden) return;
    const r = ph.getBoundingClientRect(), rad = (parseFloat(getComputedStyle(ph).borderTopLeftRadius) || 6) * s, bw = 4 * u;
    ctx.save();
    ctx.shadowColor = 'rgba(74,13,22,.25)'; ctx.shadowOffsetY = 18 * u * D; ctx.shadowBlur = 34 * u * D;
    ctx.fillStyle = '#b08a45'; ctx.beginPath(); rr(ctx, r.left - 11 * u, r.top - 11 * u, r.width + 22 * u, r.height + 22 * u, rad + 11 * u); ctx.fill();
    ctx.restore();
    for (const [sp, col] of [[10, '#ece2d3'], [8, 'rgba(110,15,28,.5)'], [7, '#ece2d3'], [1, '#b08a45']]) {
      ctx.fillStyle = col; ctx.beginPath(); rr(ctx, r.left - sp * u, r.top - sp * u, r.width + 2 * sp * u, r.height + 2 * sp * u, rad + sp * u); ctx.fill();
    }
    ctx.fillStyle = '#f7efe2'; ctx.beginPath(); rr(ctx, r.left, r.top, r.width, r.height, rad); ctx.fill();
    const ix = r.left + bw, iy = r.top + bw, iw = r.width - 2 * bw, ih = r.height - 2 * bw, ir = Math.max(0, rad - bw);
    ctx.fillStyle = '#e7dccb'; ctx.beginPath(); rr(ctx, ix, iy, iw, ih, ir); ctx.fill();
    ctx.save(); ctx.beginPath(); rr(ctx, ix, iy, iw, ih, ir); ctx.clip();
    const baseA = ctx.globalAlpha, baseF = ctx.filter;
    for (const shot of ph.querySelectorAll('.shot')) {
      const op = +getComputedStyle(shot).opacity; if (op < .01) continue;
      ctx.globalAlpha = baseA * op;
      for (const layer of shot.querySelectorAll('i')) {
        const cs = getComputedStyle(layer), m = /url\(["']?(.*?)["']?\)/.exec(cs.backgroundImage);
        if (!m) continue;
        const im = image(m[1]); if (!ready(im)) continue;
        const isFill = layer.classList.contains('fill'), grow = isFill ? .12 : 0;
        ctx.filter = isFill ? `${baseF === 'none' ? '' : baseF + ' '}blur(${14 * u}px) brightness(.9)` : baseF;
        const pos = cs.backgroundPosition.split(' ').map(v => v.endsWith('%') ? parseFloat(v) / 100 : .5);
        drawFit(ctx, im, ix - iw * grow, iy - ih * grow, iw * (1 + 2 * grow), ih * (1 + 2 * grow), cs.backgroundSize === 'cover' ? 'cover' : (isFill ? 'cover' : 'contain'), pos[0], pos[1] ?? .5);
      }
    }
    ctx.globalAlpha = baseA; ctx.filter = baseF;
    ctx.shadowColor = 'rgba(74,13,22,.25)'; ctx.shadowBlur = 18 * u * D;            // inner glow
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(ix - 200, iy - 200, iw + 400, ih + 400); rr(ctx, ix, iy, iw, ih, ir); ctx.fill('evenodd');
    ctx.restore();
    ctx.strokeStyle = '#b08a45'; ctx.lineWidth = s; ctx.beginPath(); rr(ctx, ix + s / 2, iy + s / 2, iw - s, ih - s, 2 * u); ctx.stroke();
    const cx = ix + iw / 2, cy = iy - 19 * u + (9 * u + 4 * s) / 2, big = 9 * u + 4 * s, small = 9 * u;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ece2d3'; ctx.fillRect(-big / 2, -big / 2, big, big); ctx.fillStyle = '#b08a45'; ctx.fillRect(-small / 2, -small / 2, small, small); ctx.restore();
  }

  // ---------- page dots and the music button (outside the slides) ----------
  function drawDots(k) {
    const a = +getComputedStyle(dotsEl).opacity; if (a < .01) return;
    ctx.save(); ctx.globalAlpha = a;
    for (const b of dotsEl.children) {
      const r = b.getBoundingClientRect(), on = b.classList.contains('on'), w = 5 * k, h = (on ? 16 : 5) * k;
      ctx.fillStyle = on ? 'rgba(110,15,28,.6)' : 'rgba(110,15,28,.15)';
      ctx.beginPath(); rr(ctx, r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h, on ? 4 * k : w / 2); ctx.fill();
    }
    ctx.restore();
  }
  function drawMusic() {
    if (music.hidden) return;
    const r = music.getBoundingClientRect(), cs = getComputedStyle(music), a = +cs.opacity;
    if (!r.width || a < .01) return;
    const t = /matrix\(([^,]+),([^,]+)/.exec(cs.transform), ang = t ? Math.atan2(+t[2], +t[1]) : 0, on = music.classList.contains('on');
    ctx.save(); ctx.globalAlpha = a; ctx.translate(r.left + r.width / 2, r.top + r.height / 2); ctx.rotate(ang);
    const rad = r.width / 2;
    ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowOffsetY = 2 * D; ctx.shadowBlur = 10 * D;
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 7); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#e4ddd1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, rad - .5, 0, 7); ctx.stroke();
    ctx.fillStyle = '#b01632'; ctx.font = `${cs.fontSize} ${cs.fontFamily}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♪', 0, 1);
    if (!on) { ctx.rotate(-Math.PI / 4); ctx.fillRect(-12, -1, 24, 2); }
    ctx.restore();
  }

  // ---------- frame loop ----------
  function paint() {
    D = Math.min(window.devicePixelRatio || 1, 2.5);
    const W = innerWidth, H = innerHeight;
    if (topC.width !== Math.round(W * D) || topC.height !== Math.round(H * D)) { topC.width = Math.round(W * D); topC.height = Math.round(H * D); }
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    drawPaper();
    const k = parseFloat(getComputedStyle(root).getPropertyValue('--k')) || 1;
    for (const fit of hero.querySelectorAll('.fit')) {
      if (!fit.offsetWidth) continue;
      const s = fit.getBoundingClientRect().width / fit.offsetWidth, u = k * s;
      for (const child of fit.children) {
        const cs = getComputedStyle(child), a = +cs.opacity;
        if (a < .01) continue;
        const bm = /blur\(([\d.]+)px\)/.exec(cs.filter);
        ctx.save(); ctx.globalAlpha = a; ctx.filter = bm ? `blur(${bm[1] * s}px)` : 'none';
        drawLines(child, u, s);
        for (const ph of all(child, '.photo')) drawPhoto(ph, u, s);
        drawText(child, s);
        ctx.restore();
      }
    }
    drawDots(k); drawMusic();
  }
  function bail(err) {
    console.warn('colour lock off:', err);
    root.classList.remove('lk'); topC.remove(); paperC.remove();
  }
  (function frame() {
    try { paint(); } catch (e) { return bail(e); }
    requestAnimationFrame(frame);
  })();
})();
