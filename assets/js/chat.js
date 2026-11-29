/* Portfolio chat: a floating button and a small panel that talks to the Cloudflare Worker
   (worker/index.js). The page stays unchanged until <meta name="chat-endpoint"> is filled in. */
(function () {
  var meta = document.querySelector('meta[name="chat-endpoint"]');
  var endpoint = meta && meta.getAttribute('content');
  if (!endpoint || !window.fetch) return;

  var SUGGESTIONS = [
    'What packages do you maintain?',
    'What is your Flutter experience?',
    'Tell me about DeltaFX CRM',
    'Are you available for freelance work?',
    'How do you handle auth and security?'
  ];
  var history = [];
  var busy = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  var fab = el('button', 'chat-fab');
  fab.type = 'button';
  fab.setAttribute('aria-label', 'Ask the AI assistant');
  fab.setAttribute('aria-expanded', 'false');
  fab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9 11h6M9 14h4"/></svg><span>Ask AI</span>';

  var panel = el('section', 'chat');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Ask about Mohammad');
  panel.hidden = true;

  var head = el('div', 'chat__head');
  head.appendChild(el('strong', '', 'Ask about Mohammad'));
  var close = el('button', 'chat__close', '×');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close chat');
  head.appendChild(close);

  var log = el('div', 'chat__log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');

  var chips = el('div', 'chat__chips');
  var form = el('form', 'chat__form');
  var input = el('input', 'chat__in');
  input.type = 'text';
  input.maxLength = 500;
  input.placeholder = 'Ask about experience, packages, projects...';
  input.setAttribute('aria-label', 'Your question');
  var send = el('button', 'chat__send', 'Send');
  send.type = 'submit';
  form.appendChild(input);
  form.appendChild(send);
  var note = el('p', 'chat__note', 'AI answers from this portfolio; it can make mistakes.');

  panel.appendChild(head);
  panel.appendChild(log);
  panel.appendChild(chips);
  panel.appendChild(form);
  panel.appendChild(note);
  document.body.appendChild(fab);
  document.body.appendChild(panel);

  // text is escaped by textContent; links are added as real nodes afterwards
  function render(node, text) {
    var re = /(https?:\/\/[^\s)]+)/g;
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
    render(b, text);
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }

  function ask(question) {
    question = question.trim();
    if (!question || busy) return;
    busy = true;
    chips.hidden = true;
    add('user', question);
    history.push({ role: 'user', text: question });
    var typing = add('bot', '…');
    typing.classList.add('is-typing');
    send.disabled = true;

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history.slice(-8) })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        var text = res.ok && res.j.reply ? res.j.reply : (res.j && res.j.error) || 'Something went wrong.';
        typing.classList.remove('is-typing');
        typing.textContent = '';
        render(typing, text);
        if (res.ok && res.j.reply) history.push({ role: 'model', text: text }); else history.pop();
      })
      .catch(function () {
        typing.classList.remove('is-typing');
        typing.textContent = 'I could not reach the assistant. You can email me.ctrlaltdev@proton.me.';
        history.pop();
      })
      .then(function () { busy = false; send.disabled = false; log.scrollTop = log.scrollHeight; input.focus(); });
  }

  SUGGESTIONS.forEach(function (s) {
    var c = el('button', 'chat__chip', s);
    c.type = 'button';
    c.addEventListener('click', function () { ask(s); });
    chips.appendChild(c);
  });

  function open(on) {
    panel.hidden = !on;
    fab.setAttribute('aria-expanded', String(on));
    fab.classList.toggle('is-open', on);
    if (on) {
      if (!log.children.length) add('bot', "Hi! I can answer questions about Mohammad's experience, projects and open-source packages.");
      input.focus();
    } else {
      fab.focus();
    }
  }

  fab.addEventListener('click', function () { open(panel.hidden); });
  close.addEventListener('click', function () { open(false); });
  panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = input.value; input.value = ''; ask(q); });
})();
