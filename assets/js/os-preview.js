/* Small live previews of each project's landing page, as scaled-down iframes.
   Only cards that link to a same-site landing page (/<name>/) get one. The
   iframe is created and given its src only when the card nears the viewport,
   so 20+ pages are never fetched up front. Skipped when the visitor has asked
   for reduced data. The preview is decoration: the card's own links are the
   accessible way in, so the frame is hidden from assistive tech and unfocusable. */
(function () {
  'use strict';
  var cards = document.querySelectorAll('#osx-grid .pkg, #products .pkg');
  if (!cards.length || !('IntersectionObserver' in window)) return;
  var conn = navigator.connection;
  if (conn && conn.saveData) return;

  var VIEW_W = 1280, VIEW_H = 800;
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { scale(e.target); });
  }) : null;

  function scale(box) {
    var frame = box.firstElementChild;
    if (frame) frame.style.transform = 'scale(' + (box.clientWidth / VIEW_W).toFixed(4) + ')';
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      var frame = entry.target.querySelector('iframe');
      if (frame && !frame.src) frame.src = frame.dataset.src;
    });
  }, { rootMargin: '300px 0px' });

  [].slice.call(cards).forEach(function (card) {
    var link = [].slice.call(card.querySelectorAll('.pkg__link')).filter(function (a) {
      return /^\/[^/]+\/$/.test(a.getAttribute('href') || '');
    })[0];
    if (!link) return;
    var name = card.querySelector('.pkg__name').textContent.trim();

    var box = document.createElement('a');
    box.className = 'pkg__preview';
    box.href = link.getAttribute('href');
    box.target = '_blank';
    box.rel = 'noopener';
    box.setAttribute('aria-label', 'Open the ' + name + ' landing page');

    var frame = document.createElement('iframe');
    frame.width = VIEW_W; frame.height = VIEW_H;
    frame.title = 'Preview of ' + name;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('loading', 'lazy');
    // Products are first-party pages that read localStorage and load module
    // scripts, which an opaque (same-origin-less) sandbox blocks.
    frame.setAttribute('sandbox', card.closest('#products') ? 'allow-scripts allow-same-origin' : 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.dataset.src = link.getAttribute('href');
    box.appendChild(frame);

    card.insertBefore(box, card.firstChild);
    scale(box);
    if (ro) ro.observe(box);
    io.observe(box);
  });
})();
