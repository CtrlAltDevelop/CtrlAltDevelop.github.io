/* ===========================================================
   UI behaviour: nav, scroll spy, reveal-on-scroll, role rotator.
   =========================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- deep-link landing ----------
     The browser jumps to #hash before the page has settled: the webfonts
     swap and the WebGL canvas takes its final height after that first jump,
     which grows the document under us and leaves the target roughly a
     viewport short. Re-aim at the target once things stop moving, but bail
     the moment the reader scrolls — their intent outranks the hash. */
  (function () {
    if (!window.location.hash || window.location.hash.length < 2) return;

    var target;
    try { target = document.querySelector(window.location.hash); }
    catch (err) { return; }                    // hash isn't a valid selector
    if (!target) return;

    // The browser restores the previous scroll position after load, which
    // lands on top of the re-aim below. With a hash to honour, the hash wins.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    var hijacked = false;
    function release() { hijacked = true; }
    window.addEventListener('wheel', release, { passive: true, once: true });
    window.addEventListener('touchstart', release, { passive: true, once: true });
    window.addEventListener('keydown', release, { once: true });

    function reaim() {
      if (hijacked) return;
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
    }

    window.addEventListener('load', reaim);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reaim);
    setTimeout(reaim, 700);                    // after late layout shifts
  })();

  /* ---------- scroll progress ---------- */
  var progressFill = document.getElementById('scroll-fill');

  function updateProgress() {
    if (!progressFill) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? (window.scrollY / max) * 100 : 0;
    progressFill.style.width = p.toFixed(2) + '%';
  }

  /* ---------- sticky nav + mobile menu ---------- */
  var nav = document.getElementById('nav');
  var links = document.getElementById('nav-links');
  var toggle = document.getElementById('nav-toggle');

  function isMenuOpen() {
    return !!links && links.classList.contains('is-open');
  }

  /* returnFocus matters for keyboard users: dismissing with Escape has to put
     focus back on the control that opened the menu, or focus is lost to <body>
     and the next Tab restarts from the top of the document. */
  function closeMenu(returnFocus) {
    if (!links || !toggle) return;
    links.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (returnFocus) toggle.focus();
  }

  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        var first = links.querySelector('a');
        if (first) first.focus();
      }
    });

    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isMenuOpen()) closeMenu(true);
    });

    // Tapping or clicking anywhere outside the open menu dismisses it.
    document.addEventListener('pointerdown', function (e) {
      if (!isMenuOpen()) return;
      if (!links.contains(e.target) && !toggle.contains(e.target)) closeMenu(false);
    }, { passive: true });

    // Focus leaving the menu entirely closes it, so a Tab past the last link
    // does not leave an open panel behind the content.
    document.addEventListener('focusin', function (e) {
      if (!isMenuOpen()) return;
      if (!links.contains(e.target) && !toggle.contains(e.target)) closeMenu(false);
    });
  }

  /* ---------- scroll spy ---------- */
  var navAnchors = links ? Array.prototype.slice.call(
    links.querySelectorAll('a[href^="#"]:not(.btn)')
  ) : [];
  var sections = navAnchors
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);
  var ticking = false;

  function onScroll() {
    if (nav) nav.classList.toggle('is-stuck', window.scrollY > 24);
    updateProgress();

    // the section whose top has most recently passed the reading line
    var line = window.scrollY + window.innerHeight * 0.34;
    var current = null;
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= line) current = sections[i];
    }
    // pin the last entry once we're at the bottom of the page
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 4) {
      current = sections[sections.length - 1];
    }

    navAnchors.forEach(function (a) {
      a.classList.toggle(
        'is-active',
        !!current && a.getAttribute('href') === '#' + current.id
      );
    });

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var revealables = document.querySelectorAll('.reveal');

  if (reduced || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });

    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---------- count-up numbers ---------- */
  (function () {
    var counters = document.querySelectorAll('.count');
    if (!counters.length) return;

    if (reduced || !('IntersectionObserver' in window)) {
      counters.forEach(function (el) { el.textContent = el.dataset.to; });
      return;
    }

    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        seen.unobserve(entry.target);

        var el = entry.target;
        var target = parseFloat(el.dataset.to) || 0;
        var dur = 1100;
        var t0 = performance.now();

        (function tick(now) {
          var p = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - p, 3);          // ease-out cubic
          el.textContent = Math.round(target * e);
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: .4 });

    counters.forEach(function (el) { seen.observe(el); });
  })();

  /* ---------- pointer-tracked card tilt ----------
     Skipped on touch and coarse pointers, where there is no hover to
     track and the transform would just fight the scroll. */
  (function () {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    var cards = document.querySelectorAll('.card, .ap, .panel, .pkg, .tl');
    var MAX = 5;   // degrees

    cards.forEach(function (card) {
      var glare = document.createElement('span');
      glare.className = 'tilt__glare';
      card.appendChild(glare);
      card.classList.add('tilt');

      var frame = 0;

      card.addEventListener('pointermove', function (e) {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = 0;
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width;
          var py = (e.clientY - r.top) / r.height;
          card.style.transform =
            'perspective(900px) rotateX(' + ((.5 - py) * MAX).toFixed(2) + 'deg) ' +
            'rotateY(' + ((px - .5) * MAX).toFixed(2) + 'deg) translateY(-3px)';
          glare.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
          glare.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        });
      }, { passive: true });

      card.addEventListener('pointerleave', function () {
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        card.style.transform = '';
      });
    });
  })();

  /* ---------- magnetic buttons ---------- */
  (function () {
    if (reduced || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    document.querySelectorAll('.btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        btn.style.transform = 'translate(' + (dx * 7).toFixed(1) + 'px,' +
                              (dy * 7 - 2).toFixed(1) + 'px)';
      }, { passive: true });

      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  })();

  /* ---------- role rotator ---------- */
  var rotator = document.getElementById('rotator');
  var ROLES = [
    'Senior Software Engineer',
    'Flutter & Python',
    'Flutter for Trading & Brokerage Apps',
    'Python Backends for FinTech',
    'Secure Auth & Money Movement'
  ];

  if (rotator && !reduced) {
    var idx = 0, chars = ROLES[0].length, dir = -1;

    (function tick() {
      var word = ROLES[idx];
      chars += dir;

      if (chars < 0) {                      // finished deleting
        dir = 1; chars = 0;
        idx = (idx + 1) % ROLES.length;
        word = ROLES[idx];
      } else if (chars > word.length) {     // finished typing
        dir = -1; chars = word.length;
        rotator.textContent = word;
        setTimeout(tick, 2100);
        return;
      }

      rotator.textContent = word.slice(0, chars);
      setTimeout(tick, dir > 0 ? 52 : 26);
    })();
  }

  /* ---------- section dots + floating contact ---------- */
  (function () {
    var sections = Array.prototype.slice.call(document.querySelectorAll('main > section[id]'));
    if (!sections.length || !('IntersectionObserver' in window)) return;

    var dots = document.createElement('nav');
    dots.className = 'dots';
    dots.setAttribute('aria-label', 'Sections');
    var byId = {};
    sections.forEach(function (sec) {
      var h = sec.querySelector('h2');
      var a = document.createElement('a');
      a.href = '#' + sec.id;
      a.setAttribute('data-label', sec.id === 'hero' ? 'Mohammad Zarif' : sec.id === 'contact' ? 'Contact' : h ? h.textContent.trim() : sec.id);
      a.setAttribute('aria-label', a.getAttribute('data-label'));
      dots.appendChild(a);
      byId[sec.id] = a;
    });
    document.body.appendChild(dots);

    var fab = document.createElement('a');
    fab.className = 'btn btn--primary float-contact';
    fab.href = '#contact';
    fab.textContent = 'Contact';
    document.body.appendChild(fab);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(byId).forEach(function (id) { byId[id].classList.toggle('is-active', id === e.target.id); });
        fab.classList.toggle('is-shown', e.target.id !== 'hero' && e.target.id !== 'contact');
      });
    }, { rootMargin: '-45% 0px -45% 0px' });   // the section under the viewport's midline
    sections.forEach(function (sec) { io.observe(sec); });
  })();

  /* ---------- glass spotlight + back-to-top ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.card, .pkg, .tl, .panel, .paper, .ap');
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      // tilt toward the cursor (applied by CSS on hover for the large cards)
      card.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 7).toFixed(2) + 'deg');
      card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + 'deg');
    }, { passive: true });
  }

  var toTop = document.createElement('button');
  toTop.className = 'to-top';
  toTop.type = 'button';
  toTop.setAttribute('aria-label', 'Back to top');
  toTop.textContent = '\u2191';
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(toTop);
  window.addEventListener('scroll', function () {
    toTop.classList.toggle('is-on', window.scrollY > 1200);
  }, { passive: true });

  /* ---------- reduce-effects toggle (reloads so the 3D scenes honour it) ---------- */
  var calmBtn = document.getElementById('calm-toggle');
  if (calmBtn) {
    var calmOn = document.documentElement.classList.contains('calm');
    calmBtn.setAttribute('aria-pressed', String(calmOn));
    calmBtn.textContent = calmOn ? 'Restore effects' : 'Reduce effects';
    calmBtn.addEventListener('click', function () {
      try { localStorage.setItem('calm', calmOn ? '0' : '1'); } catch (e) {}
      location.reload();
    });
  }

  /* ---------- mini terminal: press ` (backtick) ---------- */
  var COMMANDS = {
    help: 'commands: about, work, source, stack, contact, hire, clear, exit',
    about: 'Senior Flutter & Python engineer. FinTech: brokerage, exchange, trading.',
    work: 'Selected work: DeltaFX CRM, BTCB Exchange, analytics pipeline rebuild...',
    source: '20 packages on pub.dev and PyPI + full projects. github.com/CtrlAltDevelop',
    stack: 'Flutter, Dart, BLoC, Python, Django, PostgreSQL, Redis, Docker',
    contact: 'me.ctrlaltdev@proton.me'
  };
  var GO = { work: '#work', source: '#open-source', stack: '#stack', contact: '#contact', about: '#about', hire: '#contact' };
  var term;
  function openTerm() {
    if (term) return closeTerm();
    term = document.createElement('div');
    term.className = 'term';
    term.setAttribute('role', 'dialog');
    term.setAttribute('aria-label', 'Terminal');
    term.innerHTML = '<div class="term__out"></div><label class="term__row">$ <input class="term__in" autocomplete="off" spellcheck="false" aria-label="Command"></label>';
    document.body.appendChild(term);
    var out = term.querySelector('.term__out');
    var input = term.querySelector('input');
    function print(text) {
      var line = document.createElement('div');
      line.textContent = text;
      out.appendChild(line);
      out.scrollTop = out.scrollHeight;
    }
    print("type 'help'");
    input.focus();
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') return closeTerm();
      if (e.key !== 'Enter') return;
      var cmd = input.value.trim().toLowerCase();
      input.value = '';
      print('$ ' + cmd);
      if (cmd === 'clear') { out.textContent = ''; return; }
      if (cmd === 'exit') return closeTerm();
      if (COMMANDS[cmd]) print(COMMANDS[cmd]);
      else if (cmd) print('command not found: ' + cmd);
      if (GO[cmd]) { closeTerm(); location.hash = GO[cmd]; }
    });
  }
  function closeTerm() { if (term) { term.remove(); term = null; } }
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === '`' && tag !== 'input' && tag !== 'textarea') { e.preventDefault(); openTerm(); }
  });

  /* ---------- light / dark theme ---------- */
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    var root = document.documentElement;
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    function syncTheme() {
      var light = root.getAttribute('data-theme') === 'light';
      themeBtn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
      if (metaTheme) metaTheme.setAttribute('content', light ? '#F5F7FC' : '#06070A');
    }
    syncTheme();
    themeBtn.addEventListener('click', function () {
      var light = root.getAttribute('data-theme') !== 'light';
      if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
      try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) {}
      syncTheme();
    });
  }

  /* ---------- pinned roadmap sections: scroll drives the selected step ---------- */
  var wide = window.matchMedia('(min-width: 901px)');
  [].slice.call(document.querySelectorAll('.story')).forEach(function (story) {
    var roadItems = [].slice.call(story.querySelectorAll('.road__item'));
    var panels = [].slice.call(story.querySelectorAll('.story__stage > *'));
    var current = -1;
    if (roadItems.length > 5) story.classList.add('story--dense');

    function selectStep(i) {
      if (i === current) return;
      current = i;
      roadItems.forEach(function (el, k) {
        el.classList.toggle('is-active', k === i);
        el.classList.toggle('is-done', k < i);
        var btn = el.querySelector('.road__btn');
        if (k === i) btn.setAttribute('aria-current', 'true'); else btn.removeAttribute('aria-current');
      });
      panels.forEach(function (c, k) {
        var on = k === i;
        c.classList.toggle('is-active', on);
        if (on || story.classList.contains('story--bento')) { c.removeAttribute('inert'); c.removeAttribute('aria-hidden'); }
        else { c.setAttribute('inert', ''); c.setAttribute('aria-hidden', 'true'); }
        if (on) c.scrollTop = 0;
      });
      story.style.setProperty('--road-p', roadItems.length > 1 ? (i / (roadItems.length - 1)).toFixed(3) : 0);
    }

    function stepIndex() {
      var total = story.offsetHeight - window.innerHeight;
      var p = total > 0 ? -story.getBoundingClientRect().top / total : 0;
      return Math.min(roadItems.length - 1, Math.max(0, Math.floor(Math.min(0.9999, Math.max(0, p)) * roadItems.length)));
    }

    var tick = false;
    function onStoryScroll() {
      if (tick || !wide.matches) return;
      tick = true;
      requestAnimationFrame(function () { tick = false; selectStep(stepIndex()); });
    }

    roadItems.forEach(function (el, k) {
      el.querySelector('.road__btn').addEventListener('click', function () {
        if (wide.matches) {
          // land in the middle of that step's share of the scroll
          var top = story.getBoundingClientRect().top + window.scrollY;
          var total = story.offsetHeight - window.innerHeight;
          window.scrollTo({ top: top + ((k + 0.5) / roadItems.length) * total, behavior: 'smooth' });
        } else {
          selectStep(k);
        }
      });
    });

    window.addEventListener('scroll', onStoryScroll, { passive: true });
    if (wide.addEventListener) wide.addEventListener('change', function () { current = -1; selectStep(wide.matches ? stepIndex() : 0); });
    selectStep(wide.matches ? stepIndex() : 0);
  });
})();
