(() => {
  'use strict';

  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const EMAIL = 'emmaabusinesss@gmail.com';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  // Respect people who asked for less motion or less data: they press play themselves.
  const manualPlay = reduceMotion || saveData;

  /* ---------- Nav background on scroll ---------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-stuck', window.scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Headline: the last words change ---------- */
  const typed = $('#typed');
  if (typed && !reduceMotion) {
    const words = ['scroll past', 'skip', 'forget'];
    let w = 0, c = words[0].length, deleting = true;
    const step = () => {
      const word = words[w];
      c += deleting ? -1 : 1;
      typed.textContent = word.slice(0, c);
      let delay = deleting ? 35 : 80;
      if (!deleting && c === word.length) { deleting = true; delay = 2000; }
      else if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; delay = 300; }
      setTimeout(step, delay);
    };
    setTimeout(step, 2800);
  }

  /* ---------- The house ---------- */
  const home = $('#home');
  if (home) {
    const say = $('#say');
    const lines = ['Just listed.', 'Come on in.', 'Open house Saturday.', 'Watch the tour.'];
    let visible = true;

    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.1 }).observe(home);

    if (reduceMotion) {
      say.textContent = lines[0];
    } else {
      let l = 0, c = 0, deleting = false;
      say.textContent = '';
      const talk = () => {
        if (!visible) return setTimeout(talk, 400);
        const text = lines[l];
        c += deleting ? -1 : 1;
        say.textContent = text.slice(0, c);
        let delay = deleting ? 28 : 55;
        if (!deleting && c === text.length) { deleting = true; delay = 1900; }
        else if (deleting && c === 0) { deleting = false; l = (l + 1) % lines.length; delay = 350; }
        setTimeout(talk, delay);
      };
      setTimeout(talk, 3100);
    }
    // two frames so the hidden start state paints before the sequence begins
    requestAnimationFrame(() => requestAnimationFrame(() => home.classList.add('is-on')));
  }

  /* ---------- Video players (YouTube, autoplay muted, loop) ---------- */
  const YT_ORIGIN = /^https:\/\/www\.youtube(-nocookie)?\.com$/;
  const registry = new Map(); // iframe.contentWindow -> player api

  addEventListener('message', (e) => {
    if (!YT_ORIGIN.test(e.origin)) return;
    const api = registry.get(e.source);
    if (!api) return;
    let d = e.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
    if (!d) return;
    if (d.event === 'onStateChange') api.onState(d.info);
    else if (d.event === 'infoDelivery' && d.info) {
      if ('playerState' in d.info) api.onState(d.info.playerState);
      if ('muted' in d.info) api.setUI(d.info.muted);
    }
  });

  function setupPlayer(el) {
    const id = el.dataset.yt;
    const title = el.dataset.title || 'Video';
    const soundBtn = $('.sound', el);
    const soundLabel = $('span', soundBtn);
    const hit = $('.hit', el);
    const start = $('.start', el);

    el.style.setProperty('--poster', `url("https://i.ytimg.com/vi/${id}/hqdefault.jpg")`);

    const s = { frame: null, mounted: false, playing: false, got: false, muted: true, inView: false, timer: 0 };

    const send = (func, args = []) => {
      if (s.frame && s.frame.contentWindow) {
        s.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
      }
    };
    const apply = () => send(s.inView ? 'playVideo' : 'pauseVideo');

    const api = {
      setUI(muted) {
        s.muted = !!muted;
        el.classList.toggle('is-unmuted', !s.muted);
        soundLabel.textContent = s.muted ? 'Sound off' : 'Sound on';
        soundBtn.setAttribute('aria-label', s.muted ? 'Turn sound on' : 'Turn sound off');
      },
      onState(state) {
        s.got = true;
        s.playing = state === 1;
        if (s.playing) { el.classList.add('is-ready'); el.classList.remove('needs-tap'); }
      },
    };

    const toggleSound = () => {
      if (s.muted) { send('unMute'); send('setVolume', [100]); send('playVideo'); }
      else send('mute');
      api.setUI(!s.muted);
    };

    function mount() {
      if (s.mounted) return;
      s.mounted = true;
      el.classList.add('is-started');

      const q = new URLSearchParams({
        autoplay: 1, mute: 1, loop: 1, playlist: id, controls: 0, playsinline: 1,
        modestbranding: 1, rel: 0, iv_load_policy: 3, fs: 0, disablekb: 1, enablejsapi: 1,
      });
      if (location.protocol.startsWith('http')) q.set('origin', location.origin);

      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?${q}`;
      f.title = title;
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.tabIndex = -1;
      el.prepend(f);
      s.frame = f;
      registry.set(f.contentWindow, api);

      f.addEventListener('load', () => {
        const listen = () => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id, channel: 'widget' }), '*');
        listen(); setTimeout(listen, 800);
        setTimeout(apply, 900); setTimeout(apply, 2200);
      });
      // If the player never reports back, still reveal it.
      setTimeout(() => el.classList.add('is-ready'), 3200);
      // Autoplay blocked (e.g. low power mode)? Say so instead of showing a frozen frame.
      s.timer = setTimeout(() => {
        if (s.got && !s.playing && s.inView) el.classList.add('needs-tap');
      }, 4500);
    }

    hit.addEventListener('click', () => {
      if (!s.mounted) return;
      if (s.got && !s.playing) { send('playVideo'); el.classList.remove('needs-tap'); }
      else toggleSound();
    });
    soundBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleSound(); });

    if (manualPlay) {
      el.classList.add('is-manual');
      start.addEventListener('click', () => { s.inView = true; mount(); });
    } else {
      $('.start', el).remove();
      // load shortly before it scrolls into view
      new IntersectionObserver((entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) { mount(); obs.disconnect(); }
      }, { rootMargin: '500px 0px' }).observe(el);
    }

    // play while visible, pause when scrolled away
    new IntersectionObserver(([e]) => {
      s.inView = e.intersectionRatio >= 0.4;
      if (s.mounted) apply();
    }, { threshold: [0, 0.4, 0.7] }).observe(el);

    api.setUI(true);
  }

  $$('[data-yt]').forEach(setupPlayer);

  /* ---------- Process: the lamps come on in order ---------- */
  const steps = $('#steps');
  if (steps) {
    new IntersectionObserver(([e], obs) => {
      if (e.isIntersecting) { steps.classList.add('is-on'); obs.disconnect(); }
    }, { threshold: 0.4 }).observe(steps);
  }

  /* ---------- Contact ---------- */
  const toast = $('#toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 3500);
  };

  const form = $('#contactForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const name = $('#name').value.trim();
    const from = $('#email').value.trim();
    const type = $('#type').value;
    const msg = $('#message').value.trim();
    const subject = `Video project: ${type}`;
    const body = `Hi Emmanuel,\n\n${msg}\n\nName: ${name}\nEmail: ${from}\nPromoting: ${type}`;
    showToast('Opening your email app…');
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  const copyBtn = $('#copyEmail');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      copyBtn.textContent = 'Copied';
      showToast('Email address copied');
    } catch {
      showToast(EMAIL);
    }
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
  });
})();
