(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var EMAIL = 'idreesabdulrazaqshaikhpro1215@gmail.com';
  var LINKEDIN = 'https://www.linkedin.com/in/idrees-shaikh-646385376';
  var root = document.documentElement;

  /* ------------------------------------------------------------------ */
  /* Morse engine                                                        */
  /* ------------------------------------------------------------------ */
  var MORSE = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
    K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
    U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.'
  };
  var REV = {};
  Object.keys(MORSE).forEach(function (k) { REV[MORSE[k]] = k; });

  function words(text) { return text.toUpperCase().trim().split(/\s+/).filter(Boolean); }

  function toTimeline(text, unit) {
    var ev = [], ws = words(text);
    ws.forEach(function (w, wi) {
      var chars = w.split('');
      var valid = chars.map(function (c, ci) { return MORSE[c] ? ci : -1; }).filter(function (x) { return x >= 0; });
      valid.forEach(function (ci, vi) {
        var code = MORSE[chars[ci]];
        code.split('').forEach(function (s, si) {
          ev.push({ on: true, ms: (s === '.' ? 1 : 3) * unit, ch: chars[ci], key: wi + '-' + ci + '-' + si });
          if (si < code.length - 1) ev.push({ on: false, ms: unit });
        });
        if (vi < valid.length - 1) ev.push({ on: false, ms: 3 * unit });
      });
      if (wi < ws.length - 1) ev.push({ on: false, ms: 7 * unit });
    });
    return ev;
  }

  function renderMorse(el, text) {
    el.textContent = '';
    var map = {};
    words(text).forEach(function (w, wi) {
      var wd = document.createElement('div');
      wd.className = 'mword';
      w.split('').forEach(function (ch, ci) {
        var code = MORSE[ch];
        if (!code) return;
        var l = document.createElement('div'); l.className = 'mletter';
        var g = document.createElement('div'); g.className = 'mglyphs';
        code.split('').forEach(function (s, si) {
          var sp = document.createElement('span');
          sp.className = 'sym ' + (s === '.' ? 'dot' : 'dash');
          g.appendChild(sp);
          map[wi + '-' + ci + '-' + si] = sp;
        });
        var lab = document.createElement('div'); lab.className = 'mlabel'; lab.textContent = ch;
        l.appendChild(g); l.appendChild(lab); wd.appendChild(l);
      });
      el.appendChild(wd);
    });
    return map;
  }

  function createPlayer() {
    var token = 0, timer = null;
    return {
      play: function (text, wpm, hooks) {
        var my = ++token;
        clearTimeout(timer);
        var ev = toTimeline(text, 1200 / wpm), i = 0;
        function step() {
          if (my !== token) return;
          if (i >= ev.length) { hooks.off && hooks.off(); hooks.done && hooks.done(); return; }
          var e = ev[i++];
          if (e.on) hooks.on && hooks.on(e); else hooks.off && hooks.off(e);
          timer = setTimeout(step, e.ms);
        }
        step();
      },
      stop: function () { token++; clearTimeout(timer); }
    };
  }

  var Beep = (function () {
    var ctx, gain, osc;
    function init() {
      if (ctx) return true;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      gain = ctx.createGain(); gain.gain.value = 0;
      osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 620;
      osc.connect(gain); gain.connect(ctx.destination); osc.start();
      return true;
    }
    return {
      unlock: function () { if (init() && ctx.state === 'suspended') ctx.resume(); },
      on: function () { if (!ctx) return; gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0.16, ctx.currentTime, 0.004); },
      off: function () { if (!ctx) return; gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008); }
    };
  })();

  /* ------------------------------------------------------------------ */
  /* Smooth scrolling (Lenis) + one shared animation loop                */
  /* ------------------------------------------------------------------ */
  var lenis = null;
  if (!reduced && window.Lenis) {
    try {
      lenis = new window.Lenis({
        duration: 1.15,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        wheelMultiplier: 0.95
      });
    } catch (e) { lenis = null; }
  }
  function easeInOutQuart(t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
  function goTo(target) {
    var el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    var off = window.innerWidth <= 960 ? -60 : 0;
    if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.5, easing: easeInOutQuart });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + off, behavior: reduced ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var t = $(id);
    if (!t) return;
    e.preventDefault();
    closeDrawer();
    goTo(t);
  });

  /* ------------------------------------------------------------------ */
  /* Toast, confetti, palette                                            */
  /* ------------------------------------------------------------------ */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 2300);
  }

  function burst(x, y) {
    if (reduced || !document.body.animate) return;
    var cs = getComputedStyle(root);
    var colors = ['--a', '--b', '--c', '--d'].map(function (v) { return cs.getPropertyValue(v).trim(); });
    for (var i = 0; i < 22; i++) {
      var p = document.createElement('div');
      var s = 8 + Math.random() * 10;
      p.className = 'confetti';
      p.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + s + 'px;height:' + s + 'px;background:' + colors[i % 4] + ';' + (i % 3 === 0 ? 'border-radius:50%;' : '');
      document.body.appendChild(p);
      var ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 130;
      var a = p.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(ang) * dist) + 'px,' + (Math.sin(ang) * dist + 60) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg) scale(.6)', opacity: 0 }
      ], { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' });
      a.onfinish = (function (el) { return function () { el.remove(); }; })(p);
    }
  }

  var swatches = $$('.swatch');
  var PALETTES = ['cobalt', 'forest', 'grape', 'midnight'];
  function setPalette(p) {
    root.setAttribute('data-palette', p);
    try { localStorage.setItem('palette', p); } catch (e) {}
    swatches.forEach(function (s) { s.setAttribute('aria-checked', s.getAttribute('data-palette') === p); });
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', getComputedStyle(root).getPropertyValue('--side').trim());
  }
  function cyclePalette() {
    var cur = PALETTES.indexOf(root.getAttribute('data-palette'));
    setPalette(PALETTES[(cur + 1) % PALETTES.length]);
  }
  swatches.forEach(function (s) { s.addEventListener('click', function () { setPalette(s.getAttribute('data-palette')); }); });
  setPalette(PALETTES.indexOf(root.getAttribute('data-palette')) >= 0 ? root.getAttribute('data-palette') : 'cobalt');

  /* ------------------------------------------------------------------ */
  /* Sidebar, drawer, right rail, scroll spy                             */
  /* ------------------------------------------------------------------ */
  var side = $('#side'), scrim = $('#scrim'), menuBtn = $('#menuBtn');
  function openDrawer() {
    side.classList.add('open'); scrim.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true'); menuBtn.setAttribute('aria-label', 'Close menu');
    if (lenis) lenis.stop();
  }
  function closeDrawer() {
    if (!side.classList.contains('open')) return;
    side.classList.remove('open'); scrim.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Open menu');
    if (lenis) lenis.start();
  }
  menuBtn.addEventListener('click', function () { side.classList.contains('open') ? closeDrawer() : openDrawer(); });
  scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  var sideNav = $('#sideNav'), navInd = $('#navInd');
  var navLinks = $$('a', sideNav);
  navLinks.forEach(function (a) {
    var m = document.createElement('span');
    m.className = 'nav-m'; m.setAttribute('aria-hidden', 'true');
    m.textContent = (MORSE[a.getAttribute('data-m')] || '').replace(/\./g, '·').replace(/-/g, '−');
    a.appendChild(m);
  });
  var SECTION_IDS = navLinks.map(function (a) { return a.getAttribute('href').slice(1); });
  var sections = SECTION_IDS.map(function (id) { return document.getElementById(id); });
  var activeId = null;

  function placeIndicator() {
    var a = $('a.active', sideNav);
    if (!a) { navInd.style.setProperty('--o', 0); return; }
    navInd.style.setProperty('--y', a.offsetTop + 'px');
    navInd.style.setProperty('--h', a.offsetHeight + 'px');
    navInd.style.setProperty('--o', 1);
  }
  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + id); });
    $$('.rail-dot').forEach(function (d) {
      var on = d.getAttribute('data-id') === id;
      d.classList.toggle('active', on);
      if (on) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
    });
    placeIndicator();
  }

  var railFill = $('#railFill'), railPct = $('#railPct'), railDots = $$('.rail-dot');
  function layoutRail() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    railDots.forEach(function (d) {
      var s = document.getElementById(d.getAttribute('data-id'));
      if (!s) return;
      var f = Math.min(1, Math.max(0, (s.getBoundingClientRect().top + window.scrollY) / max));
      d.style.setProperty('--f', f.toFixed(4));
      d.dataset.f = f;
    });
  }
  $('#toTop').addEventListener('click', function () { goTo($('#hero')); });
  railDots.forEach(function (d) {
    d.addEventListener('click', function (e) { e.preventDefault(); goTo('#' + d.getAttribute('data-id')); });
  });

  /* ------------------------------------------------------------------ */
  /* Reveals, split headings, counters, bands, Morse rules               */
  /* ------------------------------------------------------------------ */
  $$('[data-split]').forEach(function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.classList.add('split');
    el.textContent = '';
    text.split(' ').forEach(function (w, i) {
      var o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
      var inn = document.createElement('span'); inn.className = 'wi'; inn.style.setProperty('--wi', i); inn.textContent = w;
      o.appendChild(inn); el.appendChild(o); el.appendChild(document.createTextNode(' '));
    });
  });

  $$('.morse-rule').forEach(function (el) {
    var k = 0;
    el.getAttribute('data-word').toUpperCase().split('').forEach(function (ch) {
      var code = MORSE[ch]; if (!code) return;
      var l = document.createElement('span'); l.className = 'l';
      code.split('').forEach(function (s) {
        var d = document.createElement('i');
        d.className = s === '.' ? 'dot' : 'dash';
        d.style.setProperty('--k', k++);
        l.appendChild(d);
      });
      el.appendChild(l);
    });
  });

  $$('.band').forEach(function (b) {
    var ws = (b.getAttribute('data-words') || '').split('|');
    var track = document.createElement('div');
    track.className = 'band-track';
    for (var c = 0; c < 4; c++) {
      var g = document.createElement('span');
      g.className = 'band-group';
      ws.forEach(function (w) {
        var s = document.createElement('span');
        s.appendChild(document.createTextNode(w));
        s.appendChild(document.createElement('i'));
        g.appendChild(s);
      });
      track.appendChild(g);
    }
    b.appendChild(track);
  });

  $$('.stagger').forEach(function (el) {
    Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--d', (i * 100) + 'ms'); });
  });

  function fmt(v, dec) { return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')), dec = parseInt(el.getAttribute('data-decimals') || '0', 10);
    if (reduced) { el.textContent = fmt(target, dec); return; }
    var t0 = performance.now(), dur = 1600;
    function tick(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(target * e, dec);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(target, dec);
    }
    el.textContent = fmt(0, dec);
    requestAnimationFrame(tick);
  }
  function markIn(el) {
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { markIn(en.target); io.unobserve(en.target); }
    });
  }, { threshold: 0.12 });
  $$('.reveal, .reveal-l, .reveal-r, .clip, .stagger, .split').forEach(function (el) {
    var r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) markIn(el); else io.observe(el);
  });

  /* ------------------------------------------------------------------ */
  /* Hero: typewriter, parallax shapes, cursor, scroll loop              */
  /* ------------------------------------------------------------------ */
  var phrases = ['machine learning models.', 'assistive computer-vision tools.', 'analytics platforms.', 'resilient cloud security systems.'];
  var typeEl = $('#typeWord');
  if (!reduced) {
    var pi = 0, ci = 0, del = false;
    typeEl.textContent = '';
    (function typeLoop() {
      var full = phrases[pi], wait = del ? 24 : 52;
      if (!del) {
        ci++; typeEl.textContent = full.slice(0, ci);
        if (ci === full.length) { del = true; wait = 1800; }
      } else {
        ci--; typeEl.textContent = full.slice(0, ci);
        if (ci === 0) { del = false; pi = (pi + 1) % phrases.length; wait = 380; }
      }
      setTimeout(typeLoop, wait);
    })();
  }

  var hero = $('#hero');
  var mTx = 0, mTy = 0, mx = 0, my = 0;
  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    mTx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    mTy = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  hero.addEventListener('pointerleave', function () { mTx = 0; mTy = 0; });

  // magnetic buttons (use the independent `translate` property so hover/press transforms still work)
  if (!reduced && finePointer) {
    $$('[data-magnet]').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  // cursor follower
  var cursor = $('#cursor'), cx = -100, cy = -100, ctx2 = -100, cty = -100;
  if (cursor && finePointer && !reduced) {
    window.addEventListener('pointermove', function (e) {
      ctx2 = e.clientX; cty = e.clientY; cursor.classList.add('show');
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      cursor.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button,input,label,.card,.chip,.tag,.swatch,.lamp,[role="button"]')));
    });
    document.documentElement.addEventListener('pointerleave', function () { cursor.classList.remove('show'); });
  }

  var scrollDirty = true;
  window.addEventListener('scroll', function () { scrollDirty = true; }, { passive: true });
  window.addEventListener('resize', function () { scrollDirty = true; layoutRail(); placeIndicator(); });

  function onScrollFrame() {
    var y = window.scrollY, docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.min(1, Math.max(0, y / docMax));
    railFill.style.setProperty('--p', p.toFixed(4));
    railPct.textContent = Math.round(p * 100) + '%';
    railDots.forEach(function (d) { d.classList.toggle('reached', p >= parseFloat(d.dataset.f || 1) - 0.002); });
    if (y < hero.offsetHeight + 200) hero.style.setProperty('--sy', y.toFixed(1));
    var line = window.innerHeight * 0.4, cur = SECTION_IDS[0];
    for (var i = 0; i < sections.length; i++) {
      if (sections[i] && sections[i].getBoundingClientRect().top <= line) cur = SECTION_IDS[i];
    }
    if (p > 0.995) cur = SECTION_IDS[SECTION_IDS.length - 1];
    setActive(cur);
  }

  function frame(t) {
    if (lenis) lenis.raf(t);
    if (cursor && finePointer && !reduced) {
      cx += (ctx2 - cx) * 0.2; cy += (cty - cy) * 0.2;
      cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
    }
    if (!reduced) {
      var dx = mTx - mx, dy = mTy - my;
      if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
        mx += dx * 0.07; my += dy * 0.07;
        hero.style.setProperty('--mx', mx.toFixed(4));
        hero.style.setProperty('--my', my.toFixed(4));
      }
    }
    if (scrollDirty) { scrollDirty = false; onScrollFrame(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  layoutRail();
  window.addEventListener('load', function () { layoutRail(); placeIndicator(); scrollDirty = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layoutRail(); placeIndicator(); });
  if (window.ResizeObserver) new ResizeObserver(function () { layoutRail(); }).observe(document.body);

  /* ------------------------------------------------------------------ */
  /* Hero signal lamp                                                    */
  /* ------------------------------------------------------------------ */
  var lamp = $('#lamp'), lampCh = $('#lampCh'), heroMap = renderMorse($('#heroMorse'), 'IDREES');
  var heroSoundOn = false, heroPlayer = createPlayer(), heroLast = null;
  var soundBtn = $('#heroSound');
  function setHeroSound(on) {
    heroSoundOn = on;
    soundBtn.textContent = on ? 'Sound on' : 'Sound off';
    soundBtn.setAttribute('aria-pressed', on);
    if (!on) Beep.off();
  }
  soundBtn.addEventListener('click', function () {
    if (!heroSoundOn) Beep.unlock();
    setHeroSound(!heroSoundOn);
  });
  function heroLoop() {
    if (reduced) { lampCh.textContent = 'ID'; return; }
    heroPlayer.play('IDREES', 9, {
      on: function (e) {
        lamp.classList.add('on'); lampCh.textContent = e.ch;
        if (heroLast) heroLast.classList.replace('active', 'done');
        heroLast = heroMap[e.key]; heroLast.classList.add('active');
        if (heroSoundOn) Beep.on();
      },
      off: function () {
        lamp.classList.remove('on');
        if (heroLast) heroLast.classList.replace('active', 'done');
        if (heroSoundOn) Beep.off();
      },
      done: function () {
        setTimeout(function () {
          Object.keys(heroMap).forEach(function (k) { heroMap[k].classList.remove('done', 'active'); });
          lampCh.textContent = '·';
          heroLoop();
        }, 1400);
      }
    });
  }
  setTimeout(heroLoop, 1800);

  /* ------------------------------------------------------------------ */
  /* Skills filter + search                                              */
  /* ------------------------------------------------------------------ */
  (function () {
    var cat = 'all', q = '';
    var rows = $$('.skill-row'), count = $('#skillCount');
    function apply() {
      var total = 0, hit = 0;
      rows.forEach(function (row) {
        var catOk = cat === 'all' || row.getAttribute('data-cat') === cat;
        row.classList.toggle('off', !catOk);
        $$('.chip', row).forEach(function (chip) {
          total++;
          var match = !q || chip.textContent.toLowerCase().indexOf(q) !== -1;
          chip.classList.toggle('miss', !match || !catOk);
          if (match && catOk) hit++;
        });
      });
      count.textContent = (cat === 'all' && !q) ? total + ' skills across 7 areas' : hit + ' of ' + total + ' skills match';
    }
    $$('#catTabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        cat = b.getAttribute('data-cat');
        $$('#catTabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        apply();
      });
    });
    $('#skillQ').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); apply(); });
    apply();
  })();

  /* ------------------------------------------------------------------ */
  /* MorseVision demo                                                    */
  /* ------------------------------------------------------------------ */
  (function () {
    var tabSend = $('#tabSend'), tabBlink = $('#tabBlink'), pSend = $('#panelSend'), pBlink = $('#panelBlink');
    function showTab(which) {
      var send = which === 'send';
      tabSend.setAttribute('aria-selected', send); tabBlink.setAttribute('aria-selected', !send);
      tabSend.tabIndex = send ? 0 : -1; tabBlink.tabIndex = send ? -1 : 0;
      pSend.hidden = !send; pBlink.hidden = send;
      if (!send) { player.stop(); resetLamp(); playBtn.textContent = 'Play'; Beep.off(); }
    }
    tabSend.addEventListener('click', function () { showTab('send'); });
    tabBlink.addEventListener('click', function () { showTab('blink'); });
    [tabSend, tabBlink].forEach(function (t) {
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var s = t === tabSend ? 'blink' : 'send'; showTab(s); (s === 'send' ? tabSend : tabBlink).focus(); }
      });
    });

    var sound = $('#mSound');
    function soundOn() { return sound.checked; }

    var input = $('#mText'), out = $('#mOut'), mLamp = $('#mLamp'), playBtn = $('#mPlay'), wpm = $('#mWpm'), wpmOut = $('#mWpmOut');
    var player = createPlayer(), map = {}, last = null;
    function build() { map = renderMorse(out, input.value); last = null; }
    function resetLamp() { mLamp.classList.remove('on'); }
    input.addEventListener('input', function () {
      input.value = input.value.replace(/[^a-zA-Z0-9 ]/g, '');
      player.stop(); resetLamp(); Beep.off(); playBtn.textContent = 'Play'; build();
    });
    wpm.addEventListener('input', function () { wpmOut.textContent = wpm.value + ' WPM'; });
    playBtn.addEventListener('click', function () {
      if (playBtn.textContent === 'Stop') { player.stop(); resetLamp(); Beep.off(); playBtn.textContent = 'Play'; return; }
      if (!words(input.value).length) { toast('Type something to send first'); return; }
      Beep.unlock(); setHeroSound(false);
      build();
      playBtn.textContent = 'Stop';
      player.play(input.value, parseInt(wpm.value, 10), {
        on: function (e) {
          mLamp.classList.add('on'); if (last) last.classList.replace('active', 'done');
          last = map[e.key]; last.classList.add('active'); if (soundOn()) Beep.on();
        },
        off: function () { mLamp.classList.remove('on'); if (last) last.classList.replace('active', 'done'); Beep.off(); },
        done: function () { playBtn.textContent = 'Play'; }
      });
    });
    build();

    var pad = $('#pad'), pending = $('#pending'), cand = $('#cand'), decodedEl = $('#decoded');
    var seq = '', t0 = 0, commitT = null, decoded = '';
    function renderPending() {
      pending.textContent = '';
      seq.split('').forEach(function (s) {
        var sp = document.createElement('span'); sp.className = 'sym ' + (s === '.' ? 'dot' : 'dash'); pending.appendChild(sp);
      });
      cand.classList.remove('bad');
      cand.textContent = seq ? (REV[seq] || '') : '';
    }
    function renderDecoded() {
      decodedEl.textContent = decoded;
      if (!decoded) { var ph = document.createElement('span'); ph.className = 'ph'; ph.textContent = 'Your message appears here'; decodedEl.appendChild(ph); }
    }
    function commit() {
      if (!seq) return;
      var ch = REV[seq];
      if (ch) { decoded += ch; seq = ''; renderPending(); }
      else { cand.textContent = '?'; cand.classList.remove('bad'); void cand.offsetWidth; cand.classList.add('bad'); seq = ''; pending.textContent = ''; }
      renderDecoded();
    }
    function press() {
      if (t0) return;
      t0 = performance.now(); clearTimeout(commitT);
      pad.classList.add('down'); Beep.unlock(); if (soundOn()) Beep.on();
    }
    function release() {
      if (!t0) return;
      var d = performance.now() - t0; t0 = 0;
      pad.classList.remove('down'); Beep.off();
      if (seq.length < 6) seq += d < 250 ? '.' : '-';
      renderPending();
      commitT = setTimeout(commit, 950);
    }
    pad.addEventListener('pointerdown', function (e) { e.preventDefault(); pad.setPointerCapture && pad.setPointerCapture(e.pointerId); press(); });
    pad.addEventListener('pointerup', release);
    pad.addEventListener('pointercancel', release);
    pad.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } });
    pad.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
    pad.addEventListener('blur', release);
    $('#padSpace').addEventListener('click', function () { commit(); if (decoded && decoded.slice(-1) !== ' ') { decoded += ' '; renderDecoded(); } });
    $('#padBack').addEventListener('click', function () { clearTimeout(commitT); if (seq) { seq = ''; renderPending(); } else { decoded = decoded.slice(0, -1); } renderDecoded(); });
    $('#padClear').addEventListener('click', function () { clearTimeout(commitT); seq = ''; decoded = ''; renderPending(); renderDecoded(); });
    renderDecoded();
  })();

  /* ------------------------------------------------------------------ */
  /* FlightIQ metrics                                                    */
  /* ------------------------------------------------------------------ */
  (function () {
    var metrics = [
      { name: 'Accuracy', val: 84.7, text: '84.7%', desc: 'Share of all flights the model labelled correctly, either delayed (arrival 15+ minutes late) or on time.' },
      { name: 'Precision', val: 82.1, text: '82.1%', desc: 'When the model predicts a delay, it is right 82.1% of the time.' },
      { name: 'Recall', val: 80.4, text: '80.4%', desc: 'Of the flights that really were delayed by 15+ minutes, the model caught 80.4%.' },
      { name: 'F1-score', val: 81.2, text: '81.2%', desc: 'A single balance between precision and recall. It drops if either one is weak.' },
      { name: 'ROC-AUC', val: 89.1, text: '0.891', desc: 'How well the model ranks delayed flights above on-time ones across every threshold. 1.0 is perfect and 0.5 is a coin flip.' }
    ];
    var list = $('#metricList'), fill = $('#gFill'), gVal = $('#gVal'), gName = $('#gName'), desc = $('#metricDesc');
    var btns = [], idx = 0, auto = null, userTouched = false;
    metrics.forEach(function (m, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'metric'; b.setAttribute('aria-pressed', i === 0);
      b.innerHTML = '<span class="m-name"></span><span class="m-bar"><i></i></span><span class="m-val"></span>';
      $('.m-name', b).textContent = m.name; $('.m-val', b).textContent = m.text;
      $('.m-bar i', b).style.setProperty('--w', m.val + '%');
      b.addEventListener('click', function () { userTouched = true; clearInterval(auto); select(i); });
      list.appendChild(b); btns.push(b);
    });
    function select(i) {
      idx = i;
      var m = metrics[i];
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i); });
      fill.style.setProperty('--off', (100 - m.val));
      gVal.textContent = m.text; gName.textContent = m.name; desc.textContent = m.desc;
    }
    select(0);
    var starter = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !auto && !userTouched && !reduced) {
          auto = setInterval(function () { select((idx + 1) % metrics.length); }, 3600);
        } else if (!en.isIntersecting) { clearInterval(auto); auto = null; }
      });
    }, { threshold: 0.5 });
    starter.observe($('#iqDemo'));
  })();

  /* ------------------------------------------------------------------ */
  /* Byzantine fault tolerance concept demo                              */
  /* ------------------------------------------------------------------ */
  (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var CX = 180, CY = 150, R = 104;
    var gLinks = $('#bftLinks'), gAgents = $('#bftAgents'), gPk = $('#bftPackets'), center = $('#bftCenter'), cState = $('#cState');
    var result = $('#bftResult'), math = $('#bftMath');
    var n = 4, bad = {}, raf = 0;
    function f() { return Math.floor((n - 1) / 3); }
    function quorum() { return 2 * f() + 1; }
    function badCount() { return Object.keys(bad).length; }
    function el(tag, attrs, parent) {
      var e = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (parent) parent.appendChild(e);
      return e;
    }
    function pos(i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), a: a };
    }
    function draw() {
      gLinks.textContent = ''; gAgents.textContent = ''; gPk.textContent = '';
      for (var i = 0; i < n; i++) {
        (function (i) {
          var p = pos(i), isBad = !!bad[i];
          el('line', { x1: p.x, y1: p.y, x2: CX, y2: CY, 'class': 'bft-link' }, gLinks);
          var g = el('g', {
            'class': 'agent' + (isBad ? ' bad' : ''), tabindex: 0, role: 'button', 'aria-pressed': isBad,
            'aria-label': 'Agent ' + (i + 1) + ', ' + (isBad ? 'compromised' : 'honest') + '. Activate to change.',
            transform: 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')'
          }, gAgents);
          el('circle', { r: 20, 'class': 'a-ring' }, g);
          var t = el('text', { y: 4, 'text-anchor': 'middle', 'class': 'a-label' }, g); t.textContent = 'A' + (i + 1);
          var cs = Math.cos(p.a), side = Math.abs(cs) > 0.3;
          var v = el('text', {
            x: side ? (cs * 27).toFixed(1) : 0,
            y: side ? 3 : (Math.sin(p.a) * 33 + 3).toFixed(1),
            'text-anchor': side ? (cs > 0 ? 'start' : 'end') : 'middle', 'class': 'a-vote', id: 'vote' + i
          }, g);
          v.textContent = '';
          g.addEventListener('click', function () { toggle(i); });
          g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(i); } });
        })(i);
      }
    }
    function toggle(i) {
      if (bad[i]) delete bad[i]; else bad[i] = true;
      draw(); run();
      var again = document.querySelector('#bftAgents .agent:nth-child(' + (i + 1) + ')');
      if (again) again.focus({ preventScroll: true });
    }
    function setBars(iso, allow) {
      var Q = quorum();
      $('#tIso').style.width = (iso / n * 100) + '%';
      $('#tAllow').style.width = (allow / n * 100) + '%';
      $('#tQ1').style.left = (Q / n * 100) + '%';
      $('#tQ2').style.left = (Q / n * 100) + '%';
      $('#tIsoN').textContent = iso; $('#tAllowN').textContent = allow;
    }
    function mathLine() { math.textContent = 'n = ' + n + ' agents · tolerates f = ' + f() + ' compromised · quorum = 2f + 1 = ' + quorum() + ' votes'; }
    function finish() {
      gPk.textContent = '';
      var c = badCount(), iso = n - c, allow = c, Q = quorum();
      for (var i = 0; i < n; i++) { var v = $('#vote' + i); if (v) v.textContent = bad[i] ? 'ALLOW' : 'ISOLATE'; }
      setBars(iso, allow);
      center.setAttribute('class', 'center');
      if (iso >= Q) {
        result.className = 'bft-result ok';
        result.textContent = 'Quorum reached: ' + iso + ' of ' + n + ' agents vote to isolate' + (c ? ', outvoting ' + c + ' compromised ' + (c > 1 ? 'agents' : 'agent') : '') + '. The container is isolated.';
        center.setAttribute('class', 'center isolated'); cState.textContent = 'isolated';
      } else if (allow >= Q) {
        result.className = 'bft-result bad';
        result.textContent = 'Quorum captured: ' + allow + ' compromised agents outvote the honest ones, so the container stays online. This is more faults than the group can tolerate.';
        center.setAttribute('class', 'center exposed'); cState.textContent = 'still running';
      } else {
        result.className = 'bft-result warn';
        result.textContent = 'No quorum: neither side reaches ' + Q + ' votes, so no automated action is taken.';
        cState.textContent = 'undecided';
      }
    }
    function run() {
      cancelAnimationFrame(raf); gPk.textContent = '';
      cState.textContent = 'voting…'; center.setAttribute('class', 'center');
      result.className = 'bft-result'; result.textContent = 'Agents are voting…';
      mathLine();
      for (var i = 0; i < n; i++) { var v = $('#vote' + i); if (v) v.textContent = ''; }
      if (reduced) { finish(); return; }
      var pk = [];
      for (var i2 = 0; i2 < n; i2++) {
        var p = pos(i2);
        pk.push({ x: p.x, y: p.y, c: el('circle', { r: 6, cx: p.x, cy: p.y, 'class': 'pkt ' + (bad[i2] ? 'allow' : 'iso') }, gPk) });
      }
      var t0 = performance.now(), dur = 950;
      function tick(now) {
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        pk.forEach(function (k) {
          k.c.setAttribute('cx', k.x + (CX - k.x) * e);
          k.c.setAttribute('cy', k.y + (CY - k.y) * e);
          k.c.setAttribute('opacity', 1 - 0.7 * p);
        });
        if (p < 1) raf = requestAnimationFrame(tick); else finish();
      }
      raf = requestAnimationFrame(tick);
    }
    $$('#bftDemo [data-n]').forEach(function (b) {
      b.addEventListener('click', function () {
        n = parseInt(b.getAttribute('data-n'), 10); bad = {};
        $$('#bftDemo [data-n]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        draw(); run();
      });
    });
    $('#bftRun').addEventListener('click', run);
    $('#bftReset').addEventListener('click', function () { bad = {}; draw(); run(); });
    draw();
    finish(); mathLine();
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { run(); seen.disconnect(); } });
    }, { threshold: 0.5 });
    seen.observe($('#bftDemo'));
  })();

  /* ------------------------------------------------------------------ */
  /* Contact + copy email + command palette                              */
  /* ------------------------------------------------------------------ */
  function copyEmail(ev) {
    var r = ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : null;
    function ok() {
      toast('Email address copied');
      if (r) burst(r.left + r.width / 2, r.top + r.height / 2);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(EMAIL).then(ok, fallback);
    } else fallback();
    function fallback() {
      var t = document.createElement('textarea'); t.value = EMAIL; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { toast('Copy failed. Select the address instead.'); }
      document.body.removeChild(t);
    }
  }
  $$('.js-copy').forEach(function (b) { b.addEventListener('click', copyEmail); });

  (function () {
    var lampEl = $('#helloLamp'), outEl = $('#helloMorse'), hp = createPlayer(), hmap = renderMorse(outEl, 'HELLO'), hlast = null, busy = false;
    lampEl.addEventListener('click', function () {
      if (busy) return;
      busy = true; Beep.unlock(); setHeroSound(false);
      Object.keys(hmap).forEach(function (k) { hmap[k].classList.remove('done', 'active'); });
      var snd = $('#mSound').checked;
      hp.play('HELLO', 12, {
        on: function (e) { lampEl.classList.add('on'); if (hlast) hlast.classList.replace('active', 'done'); hlast = hmap[e.key]; hlast.classList.add('active'); if (snd) Beep.on(); },
        off: function () { lampEl.classList.remove('on'); if (hlast) hlast.classList.replace('active', 'done'); Beep.off(); },
        done: function () { busy = false; }
      });
    });
  })();

  var cmd = $('#cmd'), cmdInput = $('#cmdInput'), cmdList = $('#cmdList'), sel = 0, shown = [];
  var actions = [
    { label: 'Go to Home', hint: 'section', run: function () { goTo('#hero'); } },
    { label: 'Go to About', hint: 'section', run: function () { goTo('#about'); } },
    { label: 'Go to Experience', hint: 'section', run: function () { goTo('#experience'); } },
    { label: 'Go to Skills', hint: 'section', run: function () { goTo('#skills'); } },
    { label: 'Go to Projects', hint: 'section', run: function () { goTo('#projects'); } },
    { label: 'Open MorseVision demo', hint: 'project', run: function () { goTo('#morsevision'); } },
    { label: 'Open FlightIQ demo', hint: 'project', run: function () { goTo('#flightiq'); } },
    { label: 'Open Cyber-Resilience demo', hint: 'project', run: function () { goTo('#cyber'); } },
    { label: 'Go to Education', hint: 'section', run: function () { goTo('#education'); } },
    { label: 'Go to Contact', hint: 'section', run: function () { goTo('#contact'); } },
    { label: 'Copy email address', hint: 'action', run: function () { copyEmail(null); } },
    { label: 'Open LinkedIn', hint: 'link', run: function () { window.open(LINKEDIN, '_blank', 'noopener'); } },
    { label: 'Switch colour theme', hint: 'action', run: cyclePalette }
  ];
  function renderCmd() {
    var q = cmdInput.value.trim().toLowerCase();
    shown = actions.filter(function (a) { return !q || a.label.toLowerCase().indexOf(q) !== -1; });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    cmdList.textContent = '';
    if (!shown.length) { var li = document.createElement('li'); li.textContent = 'Nothing matches that'; li.style.cursor = 'default'; cmdList.appendChild(li); return; }
    shown.forEach(function (a, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.setAttribute('aria-selected', i === sel);
      li.innerHTML = '<span></span><small></small>';
      li.firstChild.textContent = a.label; li.lastChild.textContent = a.hint;
      li.addEventListener('mousemove', function () { sel = i; mark(); });
      li.addEventListener('click', function () { choose(i); });
      cmdList.appendChild(li);
    });
  }
  function mark() { $$('li', cmdList).forEach(function (li, i) { li.setAttribute('aria-selected', i === sel); }); var s = $('[aria-selected="true"]', cmdList); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' }); }
  function choose(i) { var a = shown[i]; if (!a) return; cmd.close(); if (lenis) lenis.start(); a.run(); }
  function openCmd() { if (cmd.open) return; closeDrawer(); cmdInput.value = ''; sel = 0; renderCmd(); if (lenis) lenis.stop(); cmd.showModal(); cmdInput.focus(); }
  cmd.addEventListener('close', function () { if (lenis) lenis.start(); });
  $$('.js-cmd').forEach(function (b) { b.addEventListener('click', openCmd); });
  cmdInput.addEventListener('input', function () { sel = 0; renderCmd(); });
  cmdInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  cmd.addEventListener('click', function (e) { if (e.target === cmd) cmd.close(); });
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); openCmd(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); openCmd(); }
  });
})();
