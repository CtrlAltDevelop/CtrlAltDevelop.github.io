/* Live pub.dev totals and a ranked bar list for the Dart packages on the page.
   Plain HTML and CSS, loaded lazily; the widget stays hidden if the API is unreachable. */
(function () {
  var box = document.getElementById('pkgstat');
  if (!box || !window.fetch || !('IntersectionObserver' in window)) return;

  var CACHE_KEY = 'pkgstat-v1';
  var TTL = 6 * 3600 * 1000;
  var TOP = 6;

  function load(names) {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < TTL) return Promise.resolve(c.rows);
    } catch (e) { /* no storage */ }
    return Promise.all(names.map(function (name) {
      return fetch('https://pub.dev/api/packages/' + name + '/score')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          return j ? { name: name, n: j.downloadCount30Days || 0, likes: j.likeCount || 0, points: j.grantedPoints || 0 } : null;
        })
        .catch(function () { return null; });
    })).then(function (rows) {
      rows = rows.filter(Boolean).sort(function (a, b) { return b.n - a.n; });
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), rows: rows })); } catch (e) { /* no storage */ }
      return rows;
    });
  }

  function countUp(el, to) {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('calm');
    if (reduced) { el.textContent = to.toLocaleString('en'); return; }
    var t0 = performance.now();
    (function step(now) {
      var k = Math.min(1, (now - t0) / 900);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString('en');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  function render(rows) {
    var sum = function (key) { return rows.reduce(function (a, r) { return a + r[key]; }, 0); };
    var totals = { downloads: sum('n'), likes: sum('likes'), points: sum('points') };
    Object.keys(totals).forEach(function (k) { countUp(box.querySelector('[data-stat="' + k + '"]'), totals[k]); });

    var max = rows[0].n || 1;
    var list = box.querySelector('.pkgstat__list');
    list.innerHTML = rows.slice(0, TOP).map(function (r) {
      return '<li class="pkgstat__row"><span class="pkgstat__name">' + r.name + '</span>' +
        '<span class="pkgstat__bar" aria-hidden="true"><i data-w="' + Math.max(4, Math.round(r.n / max * 100)) + '"></i></span>' +
        '<span class="pkgstat__n">' + r.n.toLocaleString('en') + '</span></li>';
    }).join('');
    requestAnimationFrame(function () {
      [].forEach.call(list.querySelectorAll('i'), function (i) { i.style.width = i.getAttribute('data-w') + '%'; });
    });
  }

  box.hidden = false;
  var io = new IntersectionObserver(function (entries) {
    if (!entries.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect();
    var names = [];
    [].forEach.call(document.querySelectorAll('#open-source a[href^="https://pub.dev/packages/"]'), function (a) {
      var n = a.getAttribute('href').split('/').pop();
      if (names.indexOf(n) < 0) names.push(n);
    });
    load(names).then(function (rows) {
      if (rows.length < 3) { box.remove(); return; }
      render(rows);
    }).catch(function () { box.remove(); });
  }, { rootMargin: '200px' });
  io.observe(box);
})();
