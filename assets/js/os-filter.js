/* Open source filter: kind chips (all / projects / python / flutter) plus a
   text search over each card's name, description and topics. Cards are
   hidden with the `hidden` attribute, so the page works unfiltered without JS.
   Cards added later by live-meta.js have no data-kind; it is inferred from
   their registry links. */
(function () {
  'use strict';
  var bar = document.getElementById('osx');
  var grid = document.getElementById('osx-grid');
  if (!bar || !grid) return;
  var chips = [].slice.call(bar.querySelectorAll('.osx__chip'));
  var input = document.getElementById('osx-q');
  var count = document.getElementById('osx-count');
  var empty = document.getElementById('osx-empty');
  var kind = 'all';
  var more = document.querySelector('.osx__more');
  var clear = bar.querySelector('.osx__clear');
  var pageSize = 6;
  var limit = pageSize;

  function kindOf(card) {
    if (card.dataset.kind) return card.dataset.kind;
    var hrefs = [].map.call(card.querySelectorAll('a[href]'), function (a) { return a.href; }).join(' ');
    return hrefs.indexOf('pub.dev') > -1 ? 'flutter' : hrefs.indexOf('pypi.org') > -1 ? 'python' : 'project';
  }

  function apply() {
    var q = input.value.trim().toLowerCase();
    var cards = [].slice.call(grid.querySelectorAll('.pkg'));
    var totals = { all: cards.length, project: 0, python: 0, flutter: 0 };
    var matches = 0;
    cards.forEach(function (card) {
      var category = kindOf(card);
      totals[category]++;
      var ok = (kind === 'all' || category === kind) &&
        (!q || card.textContent.toLowerCase().indexOf(q) > -1);
      if (ok) matches++;
      card.hidden = !ok || (!q && matches > limit);
    });
    chips.forEach(function (chip) {
      var category = chip.dataset.filter;
      chip.querySelector('span').textContent = totals[category];
      chip.classList.toggle('is-on', category === kind);
      chip.setAttribute('aria-pressed', String(category === kind));
    });
    var shown = q ? matches : Math.min(matches, limit);
    count.textContent = 'Showing ' + shown + ' of ' + matches;
    empty.hidden = matches !== 0;
    clear.hidden = kind === 'all' && !input.value;
    more.hidden = matches === shown;
    if (!more.hidden) more.textContent = 'Show ' + Math.min(pageSize, matches - shown) + ' more';
  }

  function filter(category) {
    kind = category;
    limit = pageSize;
    apply();
  }
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () { filter(chip.dataset.filter); });
  });
  input.addEventListener('input', function () { filter(kind); });
  clear.addEventListener('click', function () {
    input.value = '';
    filter('all');
    input.focus();
  });
  more.addEventListener('click', function () {
    var first = limit;
    limit += pageSize;
    apply();
    var card = grid.querySelectorAll('.pkg:not([hidden])')[first];
    if (card) {
      card.tabIndex = -1;
      card.focus({ preventScroll: true });
      card.scrollIntoView({ block: 'nearest' });
    }
  });

  // keep the count right when live-meta.js appends discovered packages
  new MutationObserver(apply).observe(grid, { childList: true, subtree: true });
  apply();
})();
