/* Answer U — interactions (vanilla JS, no dependencies) */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3800);
  }

  /* ---------- announcement bar ---------- */
  (() => {
    const bar = $('[data-announce]');
    if (!bar) return;
    try { if (sessionStorage.getItem('au-announce') === 'closed') bar.hidden = true; } catch (_) { /* storage unavailable */ }
    $('.announce__close', bar).addEventListener('click', () => {
      bar.hidden = true;
      try { sessionStorage.setItem('au-announce', 'closed'); } catch (_) { /* ignore */ }
    });
  })();

  /* ---------- mobile nav ---------- */
  (() => {
    const btn = $('.nav-toggle');
    const nav = $('#primary-nav');
    if (!btn || !nav) return;
    const set = (open) => {
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    btn.addEventListener('click', () => set(!nav.classList.contains('is-open')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    nav.addEventListener('click', (e) => { if (e.target.closest('a, button')) set(false); });
  })();

  /* ---------- rotating hero word ---------- */
  (() => {
    const roller = $('[data-roller]');
    if (!roller || reduceMotion) return;
    const track = $('.roller__track', roller);
    const count = track.children.length;
    let i = 0;
    setInterval(() => {
      i += 1;
      track.style.transform = `translateY(-${i * 1.2}em)`;
      if (i === count - 1) {
        setTimeout(() => {
          track.classList.add('is-reset');
          track.style.transform = 'translateY(0)';
          i = 0;
          requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove('is-reset')));
        }, 620);
      }
    }, 2200);
  })();

  /* ---------- accordions (FAQ + resource categories) ---------- */
  function itemButton(item) { return $('.acc-item__btn, .cat__btn', item); }
  function setItem(item, open) {
    item.classList.toggle('is-open', open);
    itemButton(item).setAttribute('aria-expanded', String(open));
  }
  $$('[data-accordion]').forEach((acc) => {
    const items = $$('[data-acc-item]', acc);
    const multi = acc.hasAttribute('data-multi');
    items.forEach((item) => {
      itemButton(item).addEventListener('click', () => {
        const open = !item.classList.contains('is-open');
        if (open && !multi) items.forEach((o) => o !== item && setItem(o, false));
        setItem(item, open);
      });
    });
    if (acc.hasAttribute('data-open-first') && items[0]) setItem(items[0], true);
  });

  function openFromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const item = target.closest('[data-acc-item]');
    if (item) {
      setItem(item, true);
      setTimeout(() => target.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }), 120);
    }
  }
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* ---------- live filter (FAQ + resources) ---------- */
  $$('[data-filter-form]').forEach((form) => {
    const root = form.closest('.listing');
    const input = $('[data-filter-input]', form);
    const list = $('[data-filter-list]', root);
    const empty = $('[data-filter-empty]', root);
    const status = $('[data-filter-status]', root);
    const popular = $('[data-popular]', root);
    const cats = $$('[data-acc-item]', list);
    let saved = null;

    form.addEventListener('submit', (e) => e.preventDefault());

    function apply() {
      const q = input.value.trim().toLowerCase();
      if (q && !saved) saved = cats.map((c) => c.classList.contains('is-open'));
      let shown = 0;
      cats.forEach((cat) => {
        const offices = $$('[data-office]', cat);
        let match;
        if (offices.length) {
          let n = 0;
          offices.forEach((o) => {
            const hit = !q || o.dataset.search.includes(q);
            o.hidden = !hit;
            if (hit) n += 1;
          });
          match = n > 0;
          shown += n;
        } else {
          match = !q || cat.dataset.search.includes(q);
          if (match) shown += 1;
        }
        cat.hidden = !match;
        if (q) setItem(cat, match);
      });
      if (!q && saved) { cats.forEach((c, i) => setItem(c, saved[i])); saved = null; }
      if (popular) popular.hidden = !!q;
      empty.hidden = shown > 0;
      status.textContent = q ? `${shown} result${shown === 1 ? '' : 's'}` : '';
    }
    input.addEventListener('input', apply);
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape' && input.value) { input.value = ''; apply(); } });
  });

  /* ---------- popular chips (Resources) ---------- */
  $$('[data-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const input = $('[data-filter-input]');
      if (input && input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
      const office = document.getElementById(chip.dataset.chip);
      if (!office) return;
      const cat = office.closest('[data-acc-item]');
      setItem(cat, true);
      setTimeout(() => {
        office.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
        office.classList.add('is-flash');
        setTimeout(() => office.classList.remove('is-flash'), 2200);
      }, 280);
    });
  });

  /* ---------- team: read more ---------- */
  $$('.member__toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bio = document.getElementById(btn.getAttribute('aria-controls'));
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Read Less' : 'Read More';
      bio.classList.toggle('is-expanded', open);
      $('.member__more', bio).hidden = !open;
    });
  });

  /* ---------- email combobox ---------- */
  const DOMAINS = ['utah.edu', 'gmail.com', 'outlook.com', 'icloud.com'];
  $$('[data-combo]').forEach((combo) => {
    const input = $('input', combo);
    const clear = $('.combo__clear', combo);
    const toggle = $('.combo__toggle', combo);
    const list = $('.combo__list', combo);
    let active = -1;
    let opts = [];

    function suggestions() {
      const v = input.value.trim();
      const at = v.indexOf('@');
      const local = at === -1 ? v : v.slice(0, at);
      const dom = at === -1 ? '' : v.slice(at + 1).toLowerCase();
      if (!local) return [];
      return DOMAINS.filter((d) => d.startsWith(dom)).map((d) => `${local}@${d}`).filter((o) => o !== v);
    }
    function close() {
      list.hidden = true; combo.classList.remove('is-open'); input.setAttribute('aria-expanded', 'false'); active = -1;
      input.removeAttribute('aria-activedescendant');
    }
    function open() {
      opts = suggestions();
      list.innerHTML = '';
      if (!opts.length) {
        const li = document.createElement('li');
        li.textContent = input.value.trim() ? 'No more suggestions' : 'Start typing your name or uNID';
        li.setAttribute('aria-disabled', 'true');
        li.style.cursor = 'default';
        list.appendChild(li);
      }
      opts.forEach((o, i) => {
        const li = document.createElement('li');
        li.id = `${list.id}-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.textContent = o;
        li.addEventListener('mousedown', (e) => { e.preventDefault(); pick(i); });
        list.appendChild(li);
      });
      list.hidden = false; combo.classList.add('is-open'); input.setAttribute('aria-expanded', 'true');
    }
    function pick(i) {
      input.value = opts[i];
      sync(); close(); input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function highlight(i) {
      const items = $$('[role="option"]', list);
      items.forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
      active = i;
      if (items[i]) input.setAttribute('aria-activedescendant', items[i].id);
    }
    function sync() { clear.hidden = !input.value; }

    input.addEventListener('input', () => { sync(); if (input.value.includes('@') || input.value.length > 1) open(); else close(); });
    input.addEventListener('focus', sync);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) open(); highlight(Math.min(active + 1, opts.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter' && !list.hidden && active >= 0) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); close(); }
    });
    toggle.addEventListener('click', () => { if (list.hidden) { open(); input.focus(); } else close(); });
    clear.addEventListener('click', () => {
      input.value = ''; sync(); close(); input.focus();
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    document.addEventListener('click', (e) => { if (!combo.contains(e.target)) close(); });
    input.addEventListener('blur', () => setTimeout(close, 120));
    combo._sync = sync;
  });

  /* ---------- forms ---------- */
  async function send(kind, payload) {
    const url = window.ANSWERU && window.ANSWERU.formEndpoint;
    if (!url) return true; // prototype mode: nothing is sent
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ kind, ...payload, page: location.pathname }),
    });
    return res.ok;
  }
  function fieldError(field, msg) {
    const err = $('.field__error', field);
    const control = $('input, textarea', field);
    if (err) { err.textContent = msg || ''; err.hidden = !msg; }
    if (control) {
      if (msg) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
      const combo = control.closest('.combo');
      if (combo) combo.classList.toggle('is-invalid', !!msg);
    }
  }
  function wireForm(form, successSel, kind) {
    const wrap = form.parentElement;
    const success = $(successSel, wrap);
    const email = $('input[type="email"]', form);
    const comment = $('textarea', form);
    email.addEventListener('input', () => fieldError(email.closest('.field'), ''));
    if (comment) comment.addEventListener('input', () => fieldError(comment.closest('.field'), ''));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = true;
      if (!EMAIL_RE.test(email.value.trim())) {
        fieldError(email.closest('.field'), email.value.trim() ? 'Enter a valid email address, like name@utah.edu.' : 'Enter your email so we can reply.');
        ok = false;
      }
      if (comment && comment.required && !comment.value.trim()) {
        fieldError(comment.closest('.field'), 'Tell us a little about your question.');
        ok = false;
      }
      if (!ok) { ($('[aria-invalid="true"]', form) || email).focus(); return; }

      const submit = $('button[type="submit"]', form);
      submit.disabled = true;
      try {
        const sent = await send(kind, { email: email.value.trim(), comment: comment ? comment.value.trim() : '' });
        if (!sent) throw new Error('rejected');
        form.hidden = true;
        success.hidden = false;
        success.focus();
      } catch (_) {
        toast("We couldn't send that. Please try again or email answer-u@lists.utah.edu.");
      } finally {
        submit.disabled = false;
      }
    });

    const reset = $('[data-ask-reset]', wrap);
    if (reset) reset.addEventListener('click', () => resetForm(form, success));
  }
  function resetForm(form, success) {
    form.reset();
    $$('.field', form).forEach((f) => fieldError(f, ''));
    $$('[data-combo]', form).forEach((c) => c._sync && c._sync());
    form.hidden = false;
    success.hidden = true;
  }
  $$('[data-ask-form]').forEach((f) => wireForm(f, '[data-ask-success]', 'question'));
  $$('[data-notify-form]').forEach((f) => wireForm(f, '[data-notify-success]', 'notify'));

  /* ---------- dialogs ---------- */
  function openDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg || typeof dlg.showModal !== 'function') return;
    const form = $('form', dlg);
    const success = $('.form-success', dlg);
    if (form && success) resetForm(form, success);
    dlg.showModal();
    const first = $('input, textarea', dlg);
    if (first) first.focus();
  }
  $$('dialog.modal').forEach((dlg) => {
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  });

  /* ---------- chat (demo assistant) ---------- */
  const chat = $('#chat');
  const log = $('#chat-log');
  const form = $('#chat-form');
  const chatInput = $('#chat-input');
  const chips = $('#chat-chips');
  const OFFICES = new Map();
  try {
    JSON.parse($('#resources-data').textContent).forEach((c) => c.offices.forEach((o) => OFFICES.set(o.name, o.url)));
  } catch (_) { /* data unavailable */ }

  const INTENTS = [
    { re: /suicid|kill myself|hurt myself|self.?harm|end my life|crisis/, crisis: true },
    { re: /financ|aid|fafsa|scholar|tuition|bill|bursar|\bpay\b|money|loan/, text: 'For money questions, these offices can help:', offices: ['Financial Aid and Scholarships', 'Office of the Bursar', 'Financial Wellness Center'] },
    { re: /regist|class|course|advis|major|schedule|\bdrop\b|\bhold\b|graduat|degree|transcript/, text: 'For classes and registration, start here:', offices: ['Academic Advising', 'Registrar'] },
    { re: /hous|food|hungry|\brent\b|basic need|pantry|homeless/, text: 'For food, housing, and other basic needs:', offices: ['Basic Needs Collective'] },
    { re: /counsel|stress|anxi|depress|mental|overwhelm|wellness|lonely|sad\b/, text: "I'm sorry it's been a lot. These offices can support you:", offices: ['University Counseling Center', 'Center for Campus Wellness', 'Student Mental Health Resources'] },
    { re: /career|\bjob\b|resume|intern/, text: 'For jobs, internships, and resumes:', offices: ['Career Coaching'] },
    { re: /disab|accommodat/, text: 'For accommodations and access:', offices: ['Center for Disability and Access'] },
    { re: /international|visa|immigra/, text: 'For international student support:', offices: ['International Student and Scholar Services'] },
    { re: /admission|apply|application/, text: 'For applications and admission:', offices: ['Admissions'] },
    { re: /club|involve|volunteer|community|greek|sorority|fraternity/, text: 'To get involved on campus:', offices: ['Campus Connect', 'Bennion Center for Community Engagement'] },
    { re: /parking|\bpark\b/, text: "I don't have a parking office in my list yet. Call Answer U at 801-581-8558 or stop by the Marriott Library and we'll point you in the right direction.", offices: [] },
    { re: /hour|where|locat|direction|find you|visit/, text: 'Answer U is at the J. Willard Marriott Library, 295 S 1500 E. Look for the info desks at the entrances or the Knowledge Commons on level 2.', offices: [] },
  ];
  const QUICK = ['Financial aid', 'Registration', 'Food and housing', 'Counseling', 'Parking'];
  const QUICK_TEXT = { 'Financial aid': 'I have a financial aid question', Registration: 'I need help with registration', 'Food and housing': 'I need help with food or housing', Counseling: 'I want to talk to someone about stress', Parking: 'I have a parking question' };

  function addMsg(who, content, html) {
    const m = document.createElement('div');
    m.className = `msg msg--${who}`;
    if (html) m.innerHTML = content; else m.textContent = content;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
  }
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const officeList = (names) => {
    const items = names.filter((n) => OFFICES.has(n)).map((n) => `<li><a href="${esc(OFFICES.get(n))}" target="_blank" rel="noopener">${esc(n)}</a></li>`);
    return items.length ? `<ul>${items.join('')}</ul>` : '';
  };
  const HUMAN = 'Want a person instead? Call <a href="tel:+18015818558">801-581-8558</a> or email <a href="mailto:answer-u@lists.utah.edu">answer-u@lists.utah.edu</a>.';

  function reply(text) {
    const t = text.toLowerCase();
    const hit = INTENTS.find((i) => i.re.test(t));
    setTimeout(() => {
      if (!hit) {
        addMsg('bot', `I can point you to campus offices for money, classes, wellness, housing, and more. Try one of the topics below, or browse the <a href="resources.html">full resources list</a>.<br><br>${HUMAN}`, true);
      } else if (hit.crisis) {
        addMsg('bot', 'I\'m really glad you said something. If you might hurt yourself or you\'re in immediate danger, call or text <a href="tel:988">988</a> (Suicide &amp; Crisis Lifeline) or call 911. The <a href="https://counselingcenter.utah.edu/" target="_blank" rel="noopener">University Counseling Center</a> can also help.', true);
      } else {
        addMsg('bot', `${esc(hit.text)}${officeList(hit.offices)}<br>${HUMAN}`, true);
      }
    }, reduceMotion ? 0 : 450);
  }

  function openChat() {
    if (!chat) return;
    chat.hidden = false;
    if (!log.children.length) {
      addMsg('bot', "Hi, I'm the demo University Information Assistant. Ask about classes, money, wellness, housing, or anything else on campus, and I'll point you to the right office.");
      QUICK.forEach((q) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = q;
        b.addEventListener('click', () => { addMsg('user', QUICK_TEXT[q]); reply(QUICK_TEXT[q]); });
        chips.appendChild(b);
      });
    }
    chatInput.focus();
  }
  if (chat) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = chatInput.value.trim();
      if (!v) return;
      addMsg('user', v);
      chatInput.value = '';
      reply(v);
    });
    const closeChat = () => { chat.hidden = true; const f = $('#chat-fab'); if (f) f.focus(); };
    $('[data-chat-close]', chat).addEventListener('click', closeChat);
    chat.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChat(); });
  }

  /* ---------- open triggers ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-open]');
    if (!t) return;
    const what = t.dataset.open;
    if (what === 'ask') openDialog('dlg-ask');
    else if (what === 'notify') openDialog('dlg-notify');
    else if (what === 'chat') openChat();
  });

  /* ---------- promo video ---------- */
  (() => {
    const hero = $('[data-video-hero]');
    if (!hero) return;
    const video = $('video', hero);
    const bigBtn = $('[data-video-big]', hero);
    const toggleBtn = $('[data-video-toggle]', hero);
    const muteBtn = $('[data-video-mute]', hero);
    const restartBtn = $('[data-video-restart]', hero);
    const bar = $('[data-video-progress]', hero);
    const controls = $('.video-hero__controls', hero);
    let userPaused = false;

    const setIcon = (btn, name) => $('use', btn).setAttribute('href', `#i-${name}`);
    function paint() {
      const playing = !video.paused;
      setIcon(toggleBtn, playing ? 'pause' : 'play');
      toggleBtn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
      bigBtn.hidden = playing;
    }
    function paintMute() {
      setIcon(muteBtn, video.muted ? 'volume-x' : 'volume-2');
      muteBtn.setAttribute('aria-label', video.muted ? 'Unmute video' : 'Mute video');
    }
    const play = () => video.play().catch(() => { paint(); });

    video.addEventListener('play', paint);
    video.addEventListener('pause', paint);
    video.addEventListener('timeupdate', () => {
      if (video.duration) bar.style.width = `${(video.currentTime / video.duration) * 100}%`;
    });
    toggleBtn.addEventListener('click', () => {
      if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); }
    });
    bigBtn.addEventListener('click', () => { userPaused = false; play(); });
    video.addEventListener('click', () => toggleBtn.click());
    muteBtn.addEventListener('click', () => { video.muted = !video.muted; paintMute(); });
    restartBtn.addEventListener('click', () => { video.currentTime = 0; userPaused = false; play(); });

    // If the video file is missing, fall back to the still poster.
    const src = $('source', video);
    src.addEventListener('error', () => { controls.hidden = true; bigBtn.hidden = true; $('.video-hero__bar', hero).hidden = true; });

    // Pause when scrolled out of view, resume when it comes back (unless the visitor paused it).
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) video.pause();
        else if (!userPaused && !reduceMotion) play();
      }, { threshold: 0.25 }).observe(hero);
    }

    paintMute();
    if (reduceMotion) { paint(); } else { play(); }
    paint();
  })();
})();
