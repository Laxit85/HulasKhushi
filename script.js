/* Hulas & Khushi: Gate, films, scratch card, PDF-themed animated scenes,
   venue guide, music controller, and live countdown. */
(function () {
  'use strict';
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var films = Array.prototype.slice.call(document.querySelectorAll('video.film'));

  /* ── 1 · Entrances ── */
  if ('IntersectionObserver' in window) {
    var arrive = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); arrive.unobserve(e.target); }
      });
    }, { threshold: 0.22 });
    pages.forEach(function (p) { if (p.id !== 'cover') arrive.observe(p); });
    var venues = document.getElementById('venues');
    if (venues) arrive.observe(venues);
  } else {
    pages.forEach(function (p) { p.classList.add('in'); });
    var vn = document.getElementById('venues');
    if (vn) vn.classList.add('in');
  }

  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function startHero() { var c = document.getElementById('cover'); if (c) c.classList.add('in'); }

  /* ── 2 · Opening Gate & Background Music ── */
  var gate = document.getElementById('gate');
  var music = document.getElementById('bgMusic');
  var soundBtn = document.getElementById('soundBtn');
  var MUSIC_VOL = 0.8;
  var RETRY_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];
  var opened = false, touchHandled = false;
  var CURTAIN_MS = 4400;
  var HERO_AFTER_MS = 1400;

  if (!reduce) {
    var gateArt = document.getElementById('gateArt');
    for (var li = 0; li < 11; li++) {
      var leaf = document.createElement('span');
      var dur = 7 + Math.random() * 7;
      leaf.className = 'leaf';
      leaf.style.left = (Math.random() * 96) + '%';
      leaf.style.width = (1.4 + Math.random() * 1.4) + '%';
      leaf.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
      leaf.style.setProperty('--d', dur.toFixed(2) + 's');
      leaf.style.setProperty('--s', (2 + Math.random() * 2.5).toFixed(2) + 's');
      leaf.style.setProperty('--delay', (-Math.random() * dur).toFixed(2) + 's');
      gateArt.appendChild(leaf);
    }
  }

  function gestureStart() { if (opened) return; touchHandled = true; openGate(); }
  gate.addEventListener('pointerdown', gestureStart, { passive: true });
  gate.addEventListener('touchend', gestureStart, { passive: true });
  gate.addEventListener('click', function () { if (touchHandled) { touchHandled = false; return; } openGate(); });
  gate.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGate(); }
  });

  function openGate() {
    if (opened) return;
    opened = true;
    startMusic();
    gate.classList.add('is-open');
    var curtain = reduce ? 0 : CURTAIN_MS;
    setTimeout(startHero, reduce ? 0 : HERO_AFTER_MS);
    setTimeout(function () {
      gate.classList.add('is-gone');
      document.documentElement.classList.remove('gated');
    }, curtain);
    setTimeout(function () { gate.remove(); }, curtain + 900);
    soundBtn.hidden = false;
    requestAnimationFrame(function () { soundBtn.classList.add('is-on'); });
  }

  var userPaused = false, fadeRaf = 0;
  function cleanupMusicRetry() {
    RETRY_EVENTS.forEach(function (ev) { document.removeEventListener(ev, retryMusic); });
  }
  function retryMusic() { cleanupMusicRetry(); startMusic(); }
  function fadeTo(target, ms) {
    cancelAnimationFrame(fadeRaf);
    var from = music.volume, t0 = 0;
    (function step(now) {
      if (!t0) t0 = now;
      var p = Math.min((now - t0) / ms, 1);
      music.volume = from + (target - from) * p;
      if (p < 1) fadeRaf = requestAnimationFrame(step);
    })(performance.now());
  }
  function startMusic() {
    if (!music || userPaused || !music.paused) return;
    music.muted = false;
    music.volume = 0;
    var pr;
    try { pr = music.play(); } catch (_) { pr = null; }
    if (pr && pr.then) {
      pr.then(function () { fadeTo(MUSIC_VOL, 2400); setSoundIcon(); }).catch(function () {
        cleanupMusicRetry();
        RETRY_EVENTS.forEach(function (ev) { document.addEventListener(ev, retryMusic, { passive: true }); });
      });
    } else { music.volume = MUSIC_VOL; }
  }
  function setSoundIcon() {
    var on = music && !music.paused;
    soundBtn.classList.toggle('is-muted', !on);
    soundBtn.setAttribute('aria-label', on ? 'Pause music' : 'Play music');
  }
  soundBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (music.paused) {
      userPaused = false;
      music.muted = false;
      music.volume = MUSIC_VOL;
      var pr = music.play();
      if (pr && pr.catch) pr.catch(function () {});
    } else {
      userPaused = true;
      music.pause();
    }
    setSoundIcon();
  });
  music.addEventListener('play', setSoundIcon);
  music.addEventListener('pause', setSoundIcon);

  function wantMusic() { return opened && !userPaused && !document.hidden; }
  function resumeMusic() {
    if (!wantMusic() || !music.paused) return;
    music.muted = false;
    if (music.volume < 0.05) music.volume = MUSIC_VOL;
    var pr;
    try { pr = music.play(); } catch (_) { pr = null; }
    if (pr && pr.catch) pr.catch(function () {
      cleanupMusicRetry();
      RETRY_EVENTS.forEach(function (ev) { document.addEventListener(ev, retryMusic, { passive: true }); });
    });
  }
  function goAway() { if (music && !music.paused) music.pause(); }
  function comeBack() { resumeMusic(); }
  document.addEventListener('visibilitychange', function () { document.hidden ? goAway() : comeBack(); });
  window.addEventListener('pagehide', goAway);
  window.addEventListener('pageshow', comeBack);
  music.addEventListener('ended', function () { try { music.currentTime = 0; } catch (_) {} resumeMusic(); });
  setInterval(function () { if (music.paused) resumeMusic(); }, 3000);

  /* ── 3 · Responsive Line Fit ── */
  var lines = Array.prototype.slice.call(document.querySelectorAll('.copy .ln:not(img), .copy .row'));
  function fit() {
    lines.forEach(function (el) { el.style.fontSize = ''; });
    var rg = document.createRange();
    lines.forEach(function (el) {
      var cs = getComputedStyle(el);
      var room = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      rg.selectNodeContents(el);
      var need = rg.getBoundingClientRect().width;
      if (need > room + 1) {
        var fs = parseFloat(cs.fontSize);
        el.style.fontSize = (fs * room / need * 0.985).toFixed(2) + 'px';
      }
    });
  }
  var lastW = 0;
  function refit() {
    var el = pages[0] || document.documentElement;
    var w = el.clientWidth + 'x' + el.clientHeight;
    if (w === lastW) return;
    lastW = w;
    fit();
  }
  refit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { lastW = 0; refit(); });
  addEventListener('resize', refit);

  /* ── 4 · Looping Background Films (Cover, Invite, Closing) ── */
  function attach(v) {
    if (v.dataset.src && !v.getAttribute('src')) {
      v.src = v.dataset.src;
      v.preload = 'auto';
    }
  }
  function setRate(v) {
    var r = parseFloat(v.dataset.rate || '1');
    v.defaultPlaybackRate = r;
    v.playbackRate = r;
  }
  films.forEach(function (v) {
    v.addEventListener('loadedmetadata', function () { setRate(v); });
    v.addEventListener('play', function () { setRate(v); });
  });
  function play(v) {
    attach(v);
    setRate(v);
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) attach(e.target); });
    }, { rootMargin: '100% 0px' });
    var onScreen = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) play(e.target);
        else if (!e.target.paused) e.target.pause();
      });
    });
    films.forEach(function (v) { near.observe(v); onScreen.observe(v); });
  } else {
    films.forEach(play);
  }
  function retry() {
    films.forEach(function (v) {
      var r = v.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight && v.paused) play(v);
    });
  }
  document.addEventListener('touchstart', retry, { passive: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) retry(); });
})();

/* ============================================================
   PDF-THEMED ANIMATED CANVAS SCENES (Haldi, Sangeet, Mayra, Reception)
   ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var canvases = Array.prototype.slice.call(document.querySelectorAll('.theme-canvas'));
  var closingPetalImg = new Image();
  closingPetalImg.src = 'assets/scratch/petal_shaadi.webp';

  function drawBlossom(c, x, y, r, rot, alpha, tint) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y);
    c.rotate(rot);
    for (var p = 0; p < 5; p++) {
      c.save();
      c.rotate((Math.PI * 2 / 5) * p);
      c.fillStyle = tint;
      c.beginPath();
      c.ellipse(0, -r * 0.55, r * 0.36, r * 0.54, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.fillStyle = 'rgba(222, 174, 88, 0.78)';
    c.beginPath();
    c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  canvases.forEach(function (cv) {
    var theme = cv.dataset.theme;
    var ctx = cv.getContext('2d');
    var active = false;
    var raf = 0;
    var W = 0, H = 0, dpr = 1;
    var particles = [];

    function resize() {
      var rect = cv.parentElement.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width || 390;
      H = rect.height || 740;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    }

    function initParticles() {
      particles = [];
      if (theme === 'invite') {
        for (var inv = 0; inv < 16; inv++) {
          particles.push({
            x: W * (0.14 + Math.random() * 0.72),
            y: H * (0.68 + Math.random() * 0.28),
            vy: -(7 + Math.random() * 11),
            vx: (Math.random() - 0.5) * 6,
            r: 1.3 + Math.random() * 1.9,
            phase: Math.random() * Math.PI * 2
          });
        }
      } else if (theme === 'haldi') {
        for (var i = 0; i < 20; i++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 3 + Math.random() * 5,
            vy: 14 + Math.random() * 20,
            vx: (Math.random() - 0.5) * 14,
            rot: Math.random() * Math.PI * 2,
            color: i % 3 === 0 ? 'rgba(247,207,56,0.55)' : (i % 3 === 1 ? 'rgba(255,255,255,0.72)' : 'rgba(242,140,40,0.42)')
          });
        }
      } else if (theme === 'sangeet') {
        // Gentle twinkling fairy lights along curtains + soft rising golden candle sparks
        for (var j = 0; j < 22; j++) {
          var side = j % 2 === 0 ? 0.06 + Math.random() * 0.12 : 0.82 + Math.random() * 0.12;
          particles.push({
            kind: 'fairy',
            x: side * W,
            y: (0.14 + (j / 22) * 0.56) * H,
            r: 1.5 + Math.random() * 2.0,
            phase: Math.random() * Math.PI * 2,
            speed: 1.6 + Math.random() * 2
          });
        }
        for (var k = 0; k < 14; k++) {
          particles.push({
            kind: 'spark',
            x: W * (0.15 + Math.random() * 0.7),
            y: H * (0.7 + Math.random() * 0.28),
            vy: -(16 + Math.random() * 20),
            vx: (Math.random() - 0.5) * 8,
            r: 1.2 + Math.random() * 1.8,
            alpha: 0.35 + Math.random() * 0.45
          });
        }
      } else if (theme === 'mayra') {
        for (var m = 0; m < 18; m++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            r: 2.2 + Math.random() * 3.8,
            vy: 14 + Math.random() * 16,
            vx: (Math.random() - 0.5) * 10,
            rot: Math.random() * Math.PI * 2,
            color: m % 3 === 0 ? 'rgba(235,125,24,0.48)' : (m % 3 === 1 ? 'rgba(247,182,38,0.50)' : 'rgba(184,46,92,0.34)')
          });
        }
      } else if (theme === 'reception') {
        for (var n = 0; n < 18; n++) {
          particles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vy: 10 + Math.random() * 14,
            r: 2.0 + Math.random() * 3.4,
            phase: Math.random() * Math.PI * 2,
            color: n % 3 === 0 ? 'rgba(180,30,45,0.28)' : 'rgba(205,155,65,0.38)'
          });
        }
      } else if (theme === 'closing') {
        for (var q = 0; q < 26; q++) {
          var isBlossom = q % 3 === 0;
          particles.push({
            kind: isBlossom ? 'blossom' : 'petal',
            x: Math.random() * W,
            y: Math.random() * H,
            vy: 10 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 9,
            r: isBlossom ? (8 + Math.random() * 7) : (16 + Math.random() * 14),
            rot: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.55,
            phase: Math.random() * Math.PI * 2,
            alpha: isBlossom ? (0.36 + Math.random() * 0.22) : (0.42 + Math.random() * 0.24),
            tint: q % 2 === 0 ? 'rgba(232, 134, 152, 0.82)' : 'rgba(244, 184, 192, 0.85)'
          });
        }
      }
    }

    var lastT = 0;
    function tick(now) {
      if (!active) return;
      if (!lastT) lastT = now;
      var dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      var t = now * 0.001;

      ctx.clearRect(0, 0, W, H);

      if (theme === 'invite') {
        for (var iv = 0; iv < particles.length; iv++) {
          var ip = particles[iv];
          ip.y += ip.vy * dt;
          ip.x += (ip.vx + Math.sin(t * 1.1 + ip.phase) * 5) * dt;
          if (ip.y < H * 0.62) { ip.y = H * 0.96; ip.x = W * (0.14 + Math.random() * 0.72); }
          var iglow = 0.45 + 0.55 * Math.sin(t * 2.1 + ip.phase);
          var ig = ctx.createRadialGradient(ip.x, ip.y, 0, ip.x, ip.y, ip.r * 3.4);
          ig.addColorStop(0, 'rgba(255, 240, 190, ' + (0.85 * iglow).toFixed(2) + ')');
          ig.addColorStop(0.55, 'rgba(214, 162, 68, ' + (0.35 * iglow).toFixed(2) + ')');
          ig.addColorStop(1, 'rgba(214, 162, 68, 0)');
          ctx.fillStyle = ig;
          ctx.beginPath();
          ctx.arc(ip.x, ip.y, ip.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (theme === 'haldi' || theme === 'mayra') {
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin(t * 1.4 + i) * 8) * dt;
          p.rot += 0.8 * dt;
          if (p.y > H + 12) { p.y = -12; p.x = Math.random() * W; }
          if (p.x < -12) p.x = W + 12;
          if (p.x > W + 12) p.x = -12;

          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (theme === 'sangeet') {
        // Twinkling fairy lights + warm candle sparks (kinetic lights are painted into sangeet_bg.webp)
        for (var j = 0; j < particles.length; j++) {
          var sp = particles[j];
          if (sp.kind === 'fairy') {
            var glow = 0.4 + 0.6 * Math.sin(t * sp.speed + sp.phase);
            var g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r * 4.2);
            g.addColorStop(0, 'rgba(255, 240, 185, ' + (0.85 * glow).toFixed(2) + ')');
            g.addColorStop(0.5, 'rgba(245, 178, 72, ' + (0.3 * glow).toFixed(2) + ')');
            g.addColorStop(1, 'rgba(245, 178, 72, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r * 4.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            sp.y += sp.vy * dt;
            sp.x += (sp.vx + Math.sin(t + j) * 6) * dt;
            if (sp.y < H * 0.25) { sp.y = H + 8; sp.x = W * (0.15 + Math.random() * 0.7); }
            ctx.fillStyle = 'rgba(255, 215, 130, ' + sp.alpha + ')';
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (theme === 'reception') {
        for (var k = 0; k < particles.length; k++) {
          var bp = particles[k];
          bp.y += bp.vy * dt;
          bp.x += Math.sin(t * 0.9 + bp.phase) * 7 * dt;
          if (bp.y > H + 12) { bp.y = -12; bp.x = Math.random() * W; }
          var tw = 0.55 + 0.45 * Math.sin(t * 1.8 + bp.phase);
          ctx.save();
          ctx.globalAlpha = tw;
          ctx.translate(bp.x, bp.y);
          ctx.rotate(t * 0.6 + bp.phase);
          ctx.fillStyle = bp.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, bp.r, bp.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (theme === 'closing') {
        var imgReady = closingPetalImg.complete && closingPetalImg.naturalWidth > 0;
        for (var q = 0; q < particles.length; q++) {
          var fl = particles[q];
          fl.y += fl.vy * dt;
          fl.x += (fl.vx + Math.sin(t * 0.85 + fl.phase) * 11) * dt;
          fl.rot += fl.rotV * dt;
          if (fl.y > H + 28) { fl.y = -24; fl.x = Math.random() * W; }
          if (fl.x < -24) fl.x = W + 24;
          if (fl.x > W + 24) fl.x = -24;

          if (fl.kind === 'blossom' || !imgReady) {
            drawBlossom(ctx, fl.x, fl.y, fl.kind === 'blossom' ? fl.r : fl.r * 0.45, fl.rot, fl.alpha, fl.tint);
          } else {
            ctx.save();
            ctx.globalAlpha = fl.alpha;
            ctx.translate(fl.x, fl.y);
            ctx.rotate(fl.rot);
            ctx.drawImage(closingPetalImg, -fl.r / 2, -fl.r / 2, fl.r, fl.r);
            ctx.restore();
          }
        }
      }

      raf = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          if (!active) { active = true; lastT = 0; raf = requestAnimationFrame(tick); }
        } else {
          active = false;
          if (raf) cancelAnimationFrame(raf);
        }
      }).observe(cv.parentElement);
    } else {
      active = true;
      raf = requestAnimationFrame(tick);
    }
  });
})();

/* ============================================================
   SCRATCH TO REVEAL + BOUGAINVILLEA SHOWER
   ============================================================ */
(function () {
  'use strict';
  var canvas    = document.getElementById('scratchCanvas');
  var petalCv   = document.getElementById('petalCanvas');
  var hint      = document.getElementById('scratchHint');
  var revealEl  = document.getElementById('scratchReveal');
  var section   = document.getElementById('scratchSection');
  var frameImg  = document.querySelector('.scratch-frame-img');
  var frameWrap = document.getElementById('scratchFrameWrap');
  var glint     = document.getElementById('scratchGlint');
  var sandCv    = document.getElementById('sandCanvas');
  if (!canvas || !petalCv) return;

  var ctx  = canvas.getContext('2d');
  var pCtx = petalCv.getContext('2d');
  var sCtx = sandCv ? sandCv.getContext('2d') : null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var promptsDismissed = false;
  function dismissPrompts() {
    if (promptsDismissed) return;
    promptsDismissed = true;
    if (glint) glint.classList.add('hidden');
    if (frameWrap) frameWrap.classList.remove('attention');
  }

  var isDrawing = false, lastPos = null, revealed = false, lastCheck = 0;
  var GRID = 32, coverage = new Uint8Array(GRID * GRID);

  var scratchImg = new Image();
  var petalImg   = new Image();
  petalImg.src   = 'assets/scratch/petal_shaadi.webp';

  var sand = [], sandRAF = null, sandAccum = 0;
  var SAND_COLORS = ['#e6c3bf', '#dcaaa6', '#cf9692', '#e9d2cd', '#d3a09c'];
  var paletteReady = false;

  function sampleTexturePalette(w, h, dpr) {
    if (paletteReady || !(scratchImg.complete && scratchImg.naturalWidth > 0)) return;
    try {
      var pts = [[0.5,0.5],[0.4,0.42],[0.6,0.45],[0.45,0.6],[0.58,0.62],[0.5,0.35],[0.5,0.68],[0.36,0.52],[0.64,0.52],[0.5,0.55]];
      var cols = [];
      for (var i = 0; i < pts.length; i++) {
        var d = ctx.getImageData(Math.round(pts[i][0] * w * dpr), Math.round(pts[i][1] * h * dpr), 1, 1).data;
        if (d[3] > 20) cols.push('rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')');
      }
      if (cols.length >= 3) { SAND_COLORS = cols; paletteReady = true; }
    } catch (_) {}
  }

  function sizeSand() {
    if (!sCtx) return;
    var dpr = window.devicePixelRatio || 1;
    var r = section.getBoundingClientRect();
    sandCv.width = Math.round(r.width * dpr);
    sandCv.height = Math.round(r.height * dpr);
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.scale(dpr, dpr);
  }

  function spawnSand(clientX, clientY, dirX, dirY) {
    if (!sCtx || reduceMotion) return;
    var dpr = window.devicePixelRatio || 1;
    var r = section.getBoundingClientRect();
    if (sandCv.width !== Math.round(r.width * dpr) || sandCv.height !== Math.round(r.height * dpr)) sizeSand();
    var x = clientX - r.left, y = clientY - r.top;
    var n = 3 + (Math.random() * 3 | 0);
    for (var i = 0; i < n; i++) {
      var speed = 30 + Math.random() * 70;
      sand.push({
        x: x, y: y,
        vx: dirX * speed * 0.6 + (Math.random() - 0.5) * 60,
        vy: dirY * speed * 0.3 - (30 + Math.random() * 60),
        g: 320 + Math.random() * 140,
        size: 0.5 + Math.random(),
        color: SAND_COLORS[(Math.random() * SAND_COLORS.length) | 0],
        life: 1,
        decay: 1.4 + Math.random() * 1.2
      });
    }
    startSandLoop();
  }

  function startSandLoop() {
    if (sandRAF) return;
    var last = performance.now();
    (function step(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var r = section.getBoundingClientRect();
      sCtx.clearRect(0, 0, r.width, r.height);
      var alive = [];
      for (var i = 0; i < sand.length; i++) {
        var p = sand[i];
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.decay * dt;
        if (p.life <= 0) continue;
        sCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
        sCtx.fillStyle = p.color;
        sCtx.beginPath();
        sCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        sCtx.fill();
        alive.push(p);
      }
      sCtx.globalAlpha = 1;
      sand = alive;
      sandRAF = sand.length ? requestAnimationFrame(step) : null;
    })(last);
  }

  function setup() {
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    drawTexture(rect.width, rect.height);
    sampleTexturePalette(rect.width, rect.height, dpr);
  }

  function drawTexture(w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.clip();
    if (scratchImg.complete && scratchImg.naturalWidth > 0) {
      var sx = 53, sy = 208, sWidth = 835, sHeight = 1249;
      var sc = Math.max(w / sWidth, h / sHeight) * 1.03;
      var dw = sWidth * sc, dh = sHeight * sc;
      ctx.drawImage(scratchImg, sx, sy, sWidth, sHeight, (w - dw) / 2, (h - dh) / 2, dw, dh);
    } else {
      var gr = ctx.createRadialGradient(w * 0.42, h * 0.35, 0, w / 2, h / 2, Math.max(w, h) * 0.72);
      gr.addColorStop(0, '#f8dde0'); gr.addColorStop(0.35, '#ebb4b9');
      gr.addColorStop(0.75, '#cd8890'); gr.addColorStop(1, '#b5727a');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  if (frameImg) {
    if (frameImg.complete && frameImg.naturalHeight > 0) requestAnimationFrame(setup);
    else frameImg.addEventListener('load', function () { requestAnimationFrame(setup); });
  }
  scratchImg.addEventListener('load', setup);
  scratchImg.src = 'assets/scratch/scratch.webp';
  if (scratchImg.complete && scratchImg.naturalWidth > 0) requestAnimationFrame(setup);
  window.addEventListener('load', function () { requestAnimationFrame(function () { requestAnimationFrame(setup); }); });
  new ResizeObserver(function () { if (!revealed) setup(); }).observe(canvas);

  function getPos(e) {
    var rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (revealed) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    isDrawing = true;
    lastPos = getPos(e);
    erase(lastPos.x, lastPos.y);
    hint.classList.add('hidden');
    dismissPrompts();
    sandAccum = 0;
    spawnSand(e.clientX, e.clientY, 0, -1);
  });

  canvas.addEventListener('pointermove', function (e) {
    if (!isDrawing || revealed) return;
    e.preventDefault();
    var pos = getPos(e), prev = lastPos || pos;
    scratchLine(prev, pos);
    var ddx = pos.x - prev.x, ddy = pos.y - prev.y, dlen = Math.hypot(ddx, ddy);
    sandAccum += dlen;
    if (dlen > 0 && sandAccum >= 7) {
      sandAccum = 0;
      spawnSand(e.clientX, e.clientY, ddx / dlen, ddy / dlen);
      if (!reduceMotion && navigator.vibrate) navigator.vibrate(6);
    }
    lastPos = pos;
    var now = performance.now();
    if (now - lastCheck > 280) {
      lastCheck = now;
      if (getCoverage() >= 0.45) completeReveal();
    }
  });

  canvas.addEventListener('pointerup', function (e) {
    if (!isDrawing) return;
    isDrawing = false; lastPos = null;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    if (!revealed && getCoverage() >= 0.45) completeReveal();
  });
  canvas.addEventListener('pointercancel', function () { isDrawing = false; lastPos = null; });

  function brushR() { return Math.max(18, Math.min(28, canvas.getBoundingClientRect().width * 0.10)); }
  function erase(x, y) {
    var r = brushR();
    var grd = ctx.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.6, 'rgba(0,0,0,0.85)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    markCoverage(x, y, r);
  }
  function scratchLine(from, to) {
    var dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
    if (dist < 1) { erase(to.x, to.y); return; }
    var r = brushR(), steps = Math.ceil(dist / Math.max(2, r * 0.3));
    for (var i = 0; i <= steps; i++) { var t = i / steps; erase(from.x + dx * t, from.y + dy * t); }
  }
  function markCoverage(cx, cy, r) {
    var rect = canvas.getBoundingClientRect(), w = rect.width, h = rect.height;
    for (var gy = 0; gy < GRID; gy++) {
      for (var gx = 0; gx < GRID; gx++) {
        var idx = gy * GRID + gx;
        if (coverage[idx]) continue;
        var nx = (gx + 0.5) / (GRID / 2) - 1, ny = (gy + 0.5) / (GRID / 2) - 1;
        if (nx * nx + ny * ny > 1) continue;
        var dx = cx - ((gx + 0.5) / GRID) * w, dy = cy - ((gy + 0.5) / GRID) * h;
        if (dx * dx + dy * dy <= r * r) coverage[idx] = 1;
      }
    }
  }
  function getCoverage() {
    var valid = 0, erased = 0;
    for (var i = 0; i < GRID * GRID; i++) {
      var nx = (i % GRID + 0.5) / (GRID / 2) - 1, ny = (Math.floor(i / GRID) + 0.5) / (GRID / 2) - 1;
      if (nx * nx + ny * ny > 1) continue;
      valid++;
      if (coverage[i]) erased++;
    }
    return valid > 0 ? erased / valid : 0;
  }

  function completeReveal() {
    if (revealed) return;
    revealed = true;
    canvas.classList.add('gone');
    hint.classList.add('hidden');
    dismissPrompts();
    revealEl.classList.add('show');
    showCue();
    startPetalShower();
  }

  var cue = document.getElementById('scratchCue');
  function showCue() { if (cue) cue.classList.add('is-on'); }
  if (cue && 'IntersectionObserver' in window) {
    var cueTimer = 0;
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { if (!cueTimer) cueTimer = setTimeout(showCue, 9000); }
      else if (cueTimer && !cue.classList.contains('is-on')) { clearTimeout(cueTimer); cueTimer = 0; }
    }, { threshold: 0.6 }).observe(section);
  } else { showCue(); }

  if (frameWrap) {
    new IntersectionObserver(function (entries, obs) {
      if (!entries[0].isIntersecting) return;
      sizeSand();
      if (!reduceMotion && !promptsDismissed) frameWrap.classList.add('attention');
      obs.disconnect();
    }, { threshold: 0.45 }).observe(frameWrap);
  }

  var petals = [], spawned = 0, spawnTimer = 0, TOTAL_PETALS = 30, SPAWN_EVERY = 0.14;
  function makePetal(startOnScreen) {
    var sr = section.getBoundingClientRect(), size = 28 + Math.random() * 24;
    return {
      x: Math.random() * sr.width,
      y: startOnScreen ? Math.random() * sr.height * 0.32 : -size,
      vx: (Math.random() - 0.5) * 22,
      vy: 70 + Math.random() * 50,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.2,
      size: size,
      swayPhase: Math.random() * Math.PI * 2,
      swayFreq: 0.5 + Math.random() * 0.7,
      swayAmp: 12 + Math.random() * 16,
      alpha: 0.60 + Math.random() * 0.22
    };
  }

  function startPetalShower() {
    if (!petalImg.complete || petalImg.naturalWidth === 0) {
      petalImg.addEventListener('load', startPetalShower, { once: true });
      return;
    }
    var dpr = window.devicePixelRatio || 1, rect = section.getBoundingClientRect();
    petalCv.width = Math.round(rect.width * dpr);
    petalCv.height = Math.round(rect.height * dpr);
    pCtx.setTransform(1, 0, 0, 1, 0, 0);
    pCtx.scale(dpr, dpr);
    petalCv.classList.add('active');
    for (var b = 0; b < 7; b++) { petals.push(makePetal(true)); spawned++; }

    var lastTime = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      var sr = section.getBoundingClientRect();
      pCtx.clearRect(0, 0, sr.width + 10, sr.height + 10);
      spawnTimer += dt;
      if (spawnTimer >= SPAWN_EVERY && spawned < TOTAL_PETALS) {
        petals.push(makePetal()); spawned++; spawnTimer = 0;
      }
      var alive = [];
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i];
        p.y += p.vy * dt;
        p.x += p.vx * dt + Math.sin(p.y * p.swayFreq * 0.035 + p.swayPhase) * p.swayAmp * dt;
        p.rot += p.rotSpeed * dt;
        if (p.y > sr.height + 70) continue;
        var alpha = p.alpha * Math.min(Math.min(1, (p.y + p.size) / 50), Math.min(1, (sr.height - p.y) / 100));
        if (alpha < 0.01) { alive.push(p); continue; }
        pCtx.save();
        pCtx.globalAlpha = alpha;
        pCtx.translate(p.x, p.y);
        pCtx.rotate(p.rot);
        pCtx.drawImage(petalImg, -p.size / 2, -p.size / 2, p.size, p.size);
        pCtx.restore();
        alive.push(p);
      }
      petals = alive;
      if (spawned < TOTAL_PETALS || petals.length > 0) requestAnimationFrame(frame);
      else { petalCv.style.transition = 'opacity 1.2s ease'; petalCv.classList.remove('active'); }
    }
    requestAnimationFrame(frame);
  }
})();

/* ============================================================
   COUNTDOWN TO 10 JANUARY 2027 (10:00 AM IST)
   ============================================================ */
(function () {
  'use strict';
  var section = document.getElementById('countdown');
  if (!section) return;
  var TARGET = Date.UTC(2027, 0, 10, 4, 30, 0); // 10:00 AM IST on 10 Jan 2027
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  Array.prototype.forEach.call(section.querySelectorAll('[data-countdown-letters]'), function (el) {
    var text = (el.textContent || '').trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    Array.prototype.forEach.call(text, function (ch, i) {
      var span = document.createElement('span');
      if (ch === ' ') { span.className = 'cd-space'; span.innerHTML = '&nbsp;'; }
      else { span.textContent = ch; }
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--letter-delay', (i * 34) + 'ms');
      el.appendChild(span);
    });
  });

  var units = {};
  ['days', 'hours', 'minutes', 'seconds'].forEach(function (k) {
    units[k] = section.querySelector('[data-unit="' + k + '"]');
  });
  function two(v) { v = String(Math.max(0, v)); return v.length < 2 ? '0' + v : v; }
  function setUnit(key, value) {
    var el = units[key];
    if (!el) return;
    var next = key === 'days' ? String(Math.max(0, value)) : two(value);
    if (el.textContent === next) return;
    var card = el.closest('.countdown-card');
    el.textContent = next;
    if (!reduce && card) {
      card.classList.remove('is-changing');
      void card.offsetWidth;
      card.classList.add('is-changing');
      setTimeout(function () { card.classList.remove('is-changing'); }, 520);
    }
  }
  function tick() {
    var s = Math.floor(Math.max(0, TARGET - Date.now()) / 1000);
    setUnit('days', Math.floor(s / 86400));
    setUnit('hours', Math.floor((s % 86400) / 3600));
    setUnit('minutes', Math.floor((s % 3600) / 60));
    setUnit('seconds', s % 60);
  }
  tick();
  setInterval(tick, 1000);

  if (reduce || !('IntersectionObserver' in window)) { section.classList.add('is-visible'); return; }
  var io = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    section.classList.add('is-visible');
    io.disconnect();
  }, { threshold: 0.28 });
  io.observe(section);
})();
