/* Portfolio chat: a floating button and a small panel that talks to the Cloudflare Worker
   (worker/index.js). The page stays unchanged until <meta name="chat-endpoint"> is filled in.
   It works alone. guide.js, loaded with the first press, listens to its events on the document and does the walking:
   chat:open { on }, chat:ask { question }, chat:answer { question, data, node }. guide:ready asks for what it missed. */
(function () {
  var meta = document.querySelector('meta[name="chat-endpoint"]');
  var endpoint = meta && meta.getAttribute('content');
  if (!endpoint || !window.fetch) return;

  var SLOW_MS = 8000, GIVE_UP_MS = 60000;      // the worker itself gives up after three models, 36 s
  var SUGGESTIONS = [
    'What packages do you maintain?',
    'What is your Flutter experience?',
    'Tell me about DeltaFX CRM',
    'Are you available for freelance work?',
    'How do you handle auth and security?'
  ];
  var history = [];
  var busy = false, last = null;
  function T(text) { return window.t ? window.t(text) : text; }
  function tell(name, detail) { document.dispatchEvent(new CustomEvent('chat:' + name, { detail: detail })); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var fab = el('button', 'chat-fab');
  fab.type = 'button';
  fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14h4"/></svg><span></span>';
  document.body.appendChild(fab);

  var panel = el('section', 'chat');
  panel.setAttribute('role', 'dialog');
  panel.hidden = true;
  var log = el('div', 'chat__log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  var chips = el('div', 'chat__chips');
  var input = el('input', 'chat__in');
  input.type = 'text';
  input.maxLength = 500;
  var send = el('button', 'chat__send');
  send.type = 'submit';

  function name() { fab.setAttribute('aria-label', T('Ask the AI assistant')); fab.lastChild.textContent = T('Ask AI'); }

  function build() {
    name();
    panel.setAttribute('aria-label', T('Ask about Mohammad'));
    var head = el('div', 'chat__head');
    head.appendChild(el('strong', '', T('Ask about Mohammad')));
    var close = el('button', 'chat__close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', T('Close chat'));
    close.addEventListener('click', function () { open(false); });
    head.appendChild(close);
    var form = el('form', 'chat__form');
    input.placeholder = T('Ask about experience, packages, projects...');
    input.setAttribute('aria-label', T('Your question'));
    send.textContent = T('Send');
    form.appendChild(input);
    form.appendChild(send);
    form.addEventListener('submit', function (e) { e.preventDefault(); if (busy) return; var q = input.value; input.value = ''; ask(q); });
    SUGGESTIONS.forEach(function (s) {
      var c = el('button', 'chat__chip', T(s));
      c.type = 'button';
      c.addEventListener('click', function () { ask(T(s)); });
      chips.appendChild(c);
    });
    add('bot', T('Hi! Ask about my work, projects and packages. An AI writes the answers from the text of this site.'));
    log.appendChild(chips);      // inside the log, so that a low window can scroll to all of them
    [head, log, form, el('p', 'chat__note', T('Your question goes to an AI model (Google Gemini). Answers can be wrong.'))].forEach(function (n) { panel.appendChild(n); });
    document.body.appendChild(panel);
  }

  // text is escaped by textContent; links are added as real nodes afterwards
  function render(node, text) {
    var re = /(https?:\/\/[^\s)]*[^\s).,;:!?،؛؟])/g;      // a full stop after an address is not a part of it
    var last = 0, m;
    while ((m = re.exec(text))) {
      node.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = el('a', '', m[1].replace(/^https?:\/\//, ''));
      a.href = m[1];
      a.target = '_blank';
      a.rel = 'noopener';
      node.appendChild(a);
      last = m.index + m[1].length;
    }
    node.appendChild(document.createTextNode(text.slice(last)));
  }

  function add(role, text) {
    var b = el('div', 'chat__msg chat__msg--' + role);
    b.dir = 'auto';
    render(b, text);
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function ask(question) {
    question = question.trim();
    if (!question || busy) return;
    busy = true;
    if (chips.contains(document.activeElement) || document.activeElement === send) (matchMedia('(pointer: coarse)').matches ? log : input).focus({ preventScroll: true });      // both go dark now
    chips.hidden = true;
    add('user', question);
    history.push({ role: 'user', text: question });
    var typing = add('bot', '…');
    typing.classList.add('is-typing');
    send.disabled = true;
    tell('ask', { question: question });
    var stop = new AbortController();
    var slow = setTimeout(function () { typing.textContent = T('Still thinking…'); }, SLOW_MS);
    var limit = setTimeout(function () { stop.abort(); }, GIVE_UP_MS);
    function show(text) { typing.classList.remove('is-typing'); typing.textContent = ''; render(typing, text); }

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-8), lang: document.documentElement.lang }),
      signal: stop.signal
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j || {} }; }); })
      .then(function (res) {
        var good = res.ok && typeof res.j.reply === 'string' && res.j.reply;
        show(good ? res.j.reply : typeof res.j.error === 'string' ? T(res.j.error) : T('Something went wrong.'));
        if (!good) { history.pop(); return; }
        history.push({ role: 'model', text: res.j.reply });
        tell('answer', last = { question: question, data: res.j, node: typing });
      })
      .catch(function (e) {
        console.warn('The chat got no answer.', e);
        show(stop.signal.aborted ? T('The answer took too long. Please try again.') : T('I could not reach the assistant. You can email contact@ctrlaltdev.me.'));
        history.pop();
      })
      .then(function () {
        clearTimeout(slow); clearTimeout(limit);
        busy = false; send.disabled = false;
        log.scrollTop = typing.offsetTop - log.offsetTop - 8;
        // back to the question, unless the visitor is somewhere else by now; on a phone the keyboard would hide the answer
        var at = document.activeElement;
        if (!panel.hidden && (at === document.body || panel.contains(at)) && !matchMedia('(pointer: coarse)').matches) input.focus();
      });
  }

  function open(on) {
    panel.hidden = !on;
    fab.setAttribute('aria-expanded', String(on));
    fab.classList.toggle('is-open', on);
    document.documentElement.classList.toggle('has-chat', on);
    tell('open', { on: on });
    if (on) input.focus(); else fab.focus();
  }

  // the words come first: this file runs before app.js, and i18n.js may still be loading them
  name();
  var ready = import('/assets/js/i18n.js?v=1').catch(function (e) { console.warn('The chat stays in English.', e); }).then(build);
  fab.addEventListener('click', function () { ready.then(function () { open(panel.hidden); }); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
  document.addEventListener('guide:ready', function () { if (!panel.hidden) tell('open', { on: true }); if (last) tell('answer', last); });
})();
