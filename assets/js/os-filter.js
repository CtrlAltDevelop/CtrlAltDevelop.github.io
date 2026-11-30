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

  function kindOf(card) {
    if (card.dataset.kind) return card.dataset.kind;
    var hrefs = [].map.call(card.querySelectorAll('a[href]'), function (a) { return a.href; }).join(' ');
    return hrefs.indexOf('pub.dev') > -1 ? 'flutter' : hrefs.indexOf('pypi.org') > -1 ? 'python' : 'project';
  }

  function apply() {
    var q = input.value.trim().toLowerCase();
    var cards = [].slice.call(grid.querySelectorAll('.pkg'));
    var shown = 0;
    cards.forEach(function (card) {
      var ok = (kind === 'all' || kindOf(card) === kind) &&
        (!q || card.textContent.toLowerCase().indexOf(q) > -1);
      card.hidden = !ok;
      if (ok) shown++;
    });
    count.textContent = shown === cards.length ? cards.length + ' items' : shown + ' of ' + cards.length;
    empty.hidden = shown !== 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      kind = chip.getAttribute('data-filter');
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      apply();
    });
  });
  input.addEventListener('input', apply);

  // keep the count right when live-meta.js appends discovered packages
  new MutationObserver(apply).observe(grid, { childList: true, subtree: true });
  apply();
})();
