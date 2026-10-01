/* Kavin R V — theme, theme transition, and the glass/metal interactions.
   Loaded with `defer`, after js/render.js has already put the content in place. */
(function () {
  'use strict';
  var root = document.documentElement;
  function mq(q) { return window.matchMedia ? window.matchMedia(q) : { matches: false }; }
  var reduceMQ = mq('(prefers-reduced-motion: reduce)');
  var finePointer = mq('(hover: hover) and (pointer: fine)').matches;
  function reduced() { return reduceMQ.matches; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var ic = (window.Site && window.Site.ic) || function () { return ''; };

  /* ============================== theme ============================== */
  var toggle = document.getElementById('theme-toggle');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var CHROME = { light: '#F6CEDD', dark: '#1A1F28' };
  function current() { return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }
  function stored() { try { return localStorage.getItem('theme'); } catch (e) { return null; } }
  function store(t) { try { localStorage.setItem('theme', t); } catch (e) { /* private mode */ } }
  function apply(t) {
    root.setAttribute('data-theme', t);
    if (metaTheme) metaTheme.setAttribute('content', CHROME[t]);
    if (toggle) toggle.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  apply(current());
  var sysMQ = mq('(prefers-color-scheme: dark)');
  function followSystem(e) { var s = stored(); if (s !== 'dark' && s !== 'light') apply(e.matches ? 'dark' : 'light'); }
  if (sysMQ.addEventListener) sysMQ.addEventListener('change', followSystem);
  else if (sysMQ.addListener) sysMQ.addListener(followSystem);

  /* cubic-bezier easing, so the canvas and the clip-path reveal move in lockstep */
  function bezier(x1, y1, x2, y2) {
    function A(p, q) { return 1 - 3 * q + 3 * p; }
    function B(p, q) { return 3 * q - 6 * p; }
    function C(p) { return 3 * p; }
    function at(t, p, q) { return ((A(p, q) * t + B(p, q)) * t + C(p)) * t; }
    function slope(t, p, q) { return 3 * A(p, q) * t * t + 2 * B(p, q) * t + C(p); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x, i, s, d;
      for (i = 0; i < 8; i++) {
        s = slope(t, x1, x2); if (Math.abs(s) < 1e-6) break;
        d = at(t, x1, x2) - x; if (Math.abs(d) < 1e-6) break;
        t -= d / s;
      }
      if (t < 0 || t > 1 || Math.abs(at(t, x1, x2) - x) > 1e-4) {
        var lo = 0, hi = 1; t = x;
        for (i = 0; i < 30; i++) { d = at(t, x1, x2); if (Math.abs(d - x) < 1e-6) break; if (d < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      }
      return at(t, y1, y2);
    };
  }

  /* ===================== theme switch: a spiral from the portrait =====================
     Three arms unwind from the portrait, turning as they go, and widen until they meet.
     The portrait changes first; at the very end its disc sweeps out over the last slivers.
     The new theme is revealed through a clip-path that follows the spiral, and a canvas
     above it lights the spiral's edges:
       to dark  — the edges glow light red, like hot titanium, and shed slow embers
       to light — the edges catch the light like the rim of a glass lens, and release leaves */
  function spiral(o, R, dir) {
    var m = 3, ne = 22, TAU = 6.283185307, segs = 2 * ne + 2;   /* cubic segments per arm */
    var wind = 2.1 * dir, rIn = Math.max(o.r, 14), rMax = R * 1.65, phi0 = -1.4, spin = 0.8 * dir;
    var H0 = 0.085, Hmax = Math.PI / m - 0.01, taper = 0.42;
    var eHub = bezier(0.3, 0, 0.2, 1), eTip = bezier(0.42, 0, 0.18, 1), eWid = bezier(0.5, 0, 0.3, 1);
    var eSpin = bezier(0.35, 0, 0.25, 1), eFin = bezier(0.55, 0, 0.6, 1);
    var rr = [], ww = [], cc = [], P = [];
    function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
    /* a smooth curve through the points P (x, y pairs): Catmull-Rom, written as cubic Béziers */
    function curve(out, P) {
      var k = P.length / 2 - 1;
      function X(i) { return i < 0 ? 2 * P[0] - P[2] : i > k ? 2 * P[2 * k] - P[2 * k - 2] : P[2 * i]; }
      function Y(i) { return i < 0 ? 2 * P[1] - P[3] : i > k ? 2 * P[2 * k + 1] - P[2 * k - 1] : P[2 * i + 1]; }
      for (var i = 0; i < k; i++) {
        out.push(X(i) + (X(i + 1) - X(i - 1)) / 6, Y(i) + (Y(i + 1) - Y(i - 1)) / 6,
                 X(i + 1) - (X(i + 2) - X(i)) / 6, Y(i + 1) - (Y(i + 2) - Y(i)) / 6, X(i + 1), Y(i + 1));
      }
    }
    function arc(out, r, a0, a1) {              /* circle arc as two cubic segments */
      var d = (a1 - a0) / 2, h = 4 / 3 * Math.tan(d / 4) * r;
      for (var i = 0; i < 2; i++) {
        var s = a0 + d * i, e = s + d;
        out.push(o.x + r * Math.cos(s) - h * Math.sin(s), o.y + r * Math.sin(s) + h * Math.cos(s),
                 o.x + r * Math.cos(e) + h * Math.sin(e), o.y + r * Math.sin(e) - h * Math.cos(e),
                 o.x + r * Math.cos(e), o.y + r * Math.sin(e));
      }
    }
    /* the revealed region at time t (0..1) as path data: [x, y] of the start, then six numbers per
       cubic segment. Per arm: out along one edge to the tip, back along the other, an arc of the hub. */
    function shape(t) {
      var rh = Math.max(2, rIn * eHub(seg(t, 0, 0.16))) + (R - rIn) * eFin(seg(t, 0.8, 1));
      var rt = Math.max(rh * 1.0005, rIn + (rMax - rIn) * eTip(seg(t, 0.04, 0.8)));
      var hw = H0 + (Hmax - H0) * eWid(seg(t, 0.12, 0.94));
      var rot = phi0 + spin * eSpin(t), span = Math.max(1e-6, rt - rh);
      var s0 = Math.sqrt(rh), s1 = Math.sqrt(rt), j, a, out;
      for (j = 0; j <= ne; j++) {           /* samples even in sqrt(r), a little denser at the tip */
        var v = 1 - Math.pow(1 - j / ne, 1.35), s = s0 + (s1 - s0) * v, r = s * s;
        rr[j] = r; ww[j] = hw * Math.sqrt(clamp((rt - r) / (taper * span), 0, 1)); cc[j] = wind * Math.log(r / rIn);
      }
      out = [o.x + rr[0] * Math.cos(rot + cc[0] - ww[0]), o.y + rr[0] * Math.sin(rot + cc[0] - ww[0])];
      for (a = 0; a < m; a++) {
        var base = rot + a * TAU / m, ang;
        P.length = 0;
        for (j = 0; j <= ne; j++) { ang = base + cc[j] - ww[j]; P.push(o.x + rr[j] * Math.cos(ang), o.y + rr[j] * Math.sin(ang)); }
        curve(out, P);
        P.length = 0;
        for (j = ne; j >= 0; j--) { ang = base + cc[j] + ww[j]; P.push(o.x + rr[j] * Math.cos(ang), o.y + rr[j] * Math.sin(ang)); }
        curve(out, P);
        arc(out, rh, base + cc[0] + ww[0], base + TAU / m + cc[0] - ww[0]);
      }
      return out;
    }
    return { shape: shape, m: m, ne: ne, segs: segs, dir: dir };
  }
  /* keyframes for the clip-path animation; the canvas interpolates the very same frames,
     so the lit edges sit exactly on the reveal */
  function frames(sp, N) {
    var kf = [];
    for (var i = 0; i <= N; i++) kf.push(sp.shape(i / N));
    return kf;
  }
  function pathData(p) {
    var s = "path('M" + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    for (var i = 2; i < p.length; i += 6) {
      s += 'C' + p[i].toFixed(1) + ' ' + p[i + 1].toFixed(1) + ' ' + p[i + 2].toFixed(1) + ' ' + p[i + 3].toFixed(1) +
           ' ' + p[i + 4].toFixed(1) + ' ' + p[i + 5].toFixed(1);
    }
    return s + "Z')";
  }

  var FX = (function () {
    var cvs = null, ctx = null, W = 0, H = 0, raf = 0, last = 0, held = false;
    var parts = [], run = null, buf = [];
    var HEAT = [[0, 118, 20, 24], [0.3, 204, 50, 54], [0.55, 255, 110, 110], [0.78, 255, 182, 176], [1, 255, 246, 243]];
    function heat(T, a) {
      for (var i = 1; i < HEAT.length; i++) {
        if (T <= HEAT[i][0]) {
          var p = HEAT[i - 1], q = HEAT[i], f = (T - p[0]) / (q[0] - p[0]);
          return 'rgba(' + ((p[1] + (q[1] - p[1]) * f) | 0) + ',' + ((p[2] + (q[2] - p[2]) * f) | 0) + ',' +
            ((p[3] + (q[3] - p[3]) * f) | 0) + ',' + a.toFixed(3) + ')';
        }
      }
      return 'rgba(255,246,243,' + a.toFixed(3) + ')';
    }
    function ensure() {
      if (!cvs) {
        cvs = document.createElement('canvas');
        cvs.id = 'theme-fx';
        cvs.setAttribute('aria-hidden', 'true');
        document.body.appendChild(cvs);
        ctx = cvs.getContext('2d');
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function drop() { if (cvs) { cvs.remove(); cvs = null; ctx = null; } }
    function onScreen(x, y) { return x > -30 && x < W + 30 && y > -30 && y < H + 30; }
    function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

    /* the spiral at time t, interpolated between keyframes exactly as the clip-path is */
    function at(t) {
      var kf = run.kf, N = kf.length - 1, x = t * N, i = Math.min(N - 1, Math.floor(x)), f = x - i;
      var A = kf[i], B = kf[i + 1];
      for (var j = 0; j < A.length; j++) buf[j] = A[j] + (B[j] - A[j]) * f;
      buf.length = A.length;
      return buf;
    }
    function trace(p) {
      ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      for (var i = 2; i < p.length; i += 6) ctx.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]);
      ctx.closePath();
    }
    function edgePoint(p) {                     /* a random point on one of the arms' edges */
      var sp = run.sp, a = (Math.random() * sp.m) | 0, j = (Math.random() * 2 * sp.ne) | 0, i = 2 + (a * sp.segs + j) * 6;
      return { x: p[i + 4], y: p[i + 5] };
    }
    function drift(s, sp, sw) {                 /* outward, and curling the way the spiral turns */
      var dx = s.x - run.o.x, dy = s.y - run.o.y, d = Math.sqrt(dx * dx + dy * dy) || 1, c = run.sp.dir;
      return { vx: dx / d * sp - dy / d * sw * c, vy: dy / d * sp + dx / d * sw * c };
    }
    function edges(p, t) {
      var env = smooth(0, 0.06, t) * (1 - smooth(0.6, 0.97, t));
      if (env < 0.01) return;
      trace(p); ctx.lineJoin = 'round';
      if (run.kind === 'forge') {               /* hot edge: wide soft red, then a fine white-hot core */
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,72,72,' + (0.07 * env).toFixed(3) + ')'; ctx.stroke();
        ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(255,120,116,' + (0.24 * env).toFixed(3) + ')'; ctx.stroke();
        ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(255,228,222,' + (0.8 * env).toFixed(3) + ')'; ctx.stroke();
      } else {                                  /* glass edge: a soft blossom halo and a bright specular line */
        ctx.globalCompositeOperation = 'source-over';
        ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,170,206,' + (0.14 * env).toFixed(3) + ')'; ctx.stroke();
        ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(176,216,255,' + (0.2 * env).toFixed(3) + ')'; ctx.stroke();
        ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,' + (0.88 * env).toFixed(3) + ')'; ctx.stroke();
      }
    }
    function emit(p, t, dt) {
      if (t > 0.86) return;
      var k, s, v;
      if (run.kind === 'forge') {               /* slow embers peel off the hot edges */
        run.acc += dt * (W < 640 ? 70 : 120);
        for (k = 0; k < 6 && run.acc >= 1; k++) {
          run.acc -= 1; s = edgePoint(p); if (!onScreen(s.x, s.y)) continue;
          v = drift(s, rnd(24, 110), rnd(30, 110));
          parts.push({ k: 's', x: s.x, y: s.y, vx: v.vx, vy: v.vy, age: 0, life: rnd(0.55, 1.2), w: rnd(0.6, 1.4) });
        }
      } else {                                  /* leaves let go of the glass edge; a few glints run along it */
        run.acc += dt * (W < 640 ? 7 : 11);
        for (k = 0; k < 2 && run.acc >= 1; k++) {
          run.acc -= 1; s = edgePoint(p); if (!onScreen(s.x, s.y)) continue;
          v = drift(s, rnd(30, 90), rnd(30, 80));
          parts.push({ k: 'p', x: s.x, y: s.y, vx: v.vx, vy: v.vy - 12, age: 0, life: rnd(1.6, 2.6),
            s: rnd(7, 12), rot: Math.random() * 6.2832, vr: rnd(-1.6, 1.6), ph: Math.random() * 6.2832, vf: rnd(2.2, 4.2),
            c: ['#FFFFFF', '#FFD3E3', '#FFB7D0', '#F3CBFF'][(Math.random() * 4) | 0] });
        }
        if (Math.random() < dt * 9) { s = edgePoint(p); if (onScreen(s.x, s.y)) parts.push({ k: 'g', x: s.x, y: s.y, age: 0, life: rnd(0.45, 0.8), s: rnd(5, 9) }); }
      }
    }
    function leaf(p, alpha) {
      var s = p.s, sx = Math.cos(p.ph);
      if (Math.abs(sx) < 0.12) sx = sx < 0 ? -0.12 : 0.12;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(sx, 1);
      var k = s / 8;                              /* same simple leaf as the page decoration */
      ctx.beginPath();
      ctx.moveTo(8 * k, -8 * k);
      ctx.bezierCurveTo(8 * k, 1 * k, 1 * k, 8 * k, -8 * k, 8 * k);
      ctx.bezierCurveTo(-8 * k, -1 * k, -1 * k, -8 * k, 8 * k, -8 * k);
      ctx.closePath();
      ctx.globalAlpha = alpha; ctx.fillStyle = p.c; ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
    }
    function star(g, u) {
      var k = Math.sin(Math.PI * u), s = g.s * k;
      ctx.save(); ctx.translate(g.x, g.y); ctx.globalAlpha = 0.9 * k; ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0); ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0); ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
    }
    function flash(p, u) {                       /* a soft glow around the portrait as it turns */
      var env = Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - u), inner = p.r * 0.96, outer = p.r * (1.5 + u);
      if (env < 0.01) return;
      var g = ctx.createRadialGradient(p.x, p.y, inner, p.x, p.y, outer);
      if (p.glass) {
        g.addColorStop(0, 'rgba(255,255,255,' + (0.55 * env).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,200,225,0)');
        ctx.globalCompositeOperation = 'source-over';
      } else {
        g.addColorStop(0, 'rgba(255,212,206,' + (0.4 * env).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(255,116,116,' + (0.16 * env).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,80,80,0)');
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, outer, 0, 6.2832); ctx.arc(p.x, p.y, inner, 0, 6.2832, true); ctx.fill();
    }

    function frame(now) {
      var dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      ctx.clearRect(0, 0, W, H);
      if (run) {
        var ct = run.anim ? run.anim.currentTime : null;
        var t = clamp((ct != null ? ct : (run.anim ? 0 : now - run.t0)) / run.dur, 0, 1);
        if (run.anim && run.anim.playState === 'finished') t = 1;
        var p = at(t);
        edges(p, t);
        emit(p, t, dt);
        if (t >= 1) run = null;
      }
      for (var i = parts.length - 1; i >= 0; i--) {
        var q = parts[i]; q.age += dt;
        var u = q.age / q.life;
        if (u >= 1) { parts.splice(i, 1); continue; }
        if (q.k === 's') {
          var dr = Math.exp(-1.1 * dt);
          q.vx *= dr; q.vy = q.vy * dr + 160 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          var T = 1 - u;
          ctx.globalCompositeOperation = 'lighter';
          ctx.beginPath(); ctx.moveTo(q.x - q.vx * 0.05, q.y - q.vy * 0.05); ctx.lineTo(q.x, q.y);
          ctx.lineWidth = q.w; ctx.lineCap = 'round'; ctx.strokeStyle = heat(T, Math.min(1, T * 1.5)); ctx.stroke();
        } else if (q.k === 'p') {
          var dp = Math.exp(-0.7 * dt);
          q.vx *= dp; q.vy = q.vy * dp + 40 * dt; q.ph += q.vf * dt; q.rot += q.vr * dt;
          q.x += (q.vx + Math.sin(q.ph * 0.7) * 18) * dt; q.y += q.vy * dt;
          ctx.globalCompositeOperation = 'source-over';
          leaf(q, Math.min(1, u * 5) * (1 - Math.pow(u, 2.5)) * 0.92);
        } else if (q.k === 'g') {
          ctx.globalCompositeOperation = 'lighter'; star(q, u);
        } else {
          flash(q, u);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (run || parts.length) raf = requestAnimationFrame(frame);
      else { raf = 0; if (!held) drop(); }
    }
    return {
      prepare: function () { held = true; ensure(); },
      release: function () { held = false; if (!raf) drop(); },
      play: function (kind, o, sp, kf, dur, anim) {
        ensure();
        run = { kind: kind, o: o, sp: sp, kf: kf, dur: dur, anim: anim || null, t0: performance.now(), acc: 0 };
        parts.push({ k: 'f', x: o.x, y: o.y, r: o.r, age: 0, life: 0.9, glass: kind !== 'forge' });
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      }
    };
  })();

  var busy = false;
  function origin() {
    var ring = document.querySelector('.avatar-frame'), vw = window.innerWidth, vh = window.innerHeight;
    if (ring) {
      var b = ring.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      if (x > 0 && x < vw && y > 0 && y < vh) return { x: x, y: y, r: b.width / 2, ring: ring };
    }
    var t = toggle.getBoundingClientRect();     /* portrait off-screen, or a subpage: start at the toggle */
    return { x: t.left + t.width / 2, y: t.top + t.height / 2, r: t.width / 2, ring: null };
  }
  function cover(o) {
    var w = window.innerWidth, h = window.innerHeight;
    return Math.sqrt(Math.pow(Math.max(o.x, w - o.x), 2) + Math.pow(Math.max(o.y, h - o.y), 2)) + 40;
  }
  function switchTheme() {
    if (busy) return;
    var next = current() === 'dark' ? 'light' : 'dark', toDark = next === 'dark';
    store(next);
    if (reduced()) { apply(next); return; }

    var o = origin(), dur = toDark ? 1900 : 2100, kind = toDark ? 'forge' : 'bloom';
    var sp = spiral(o, cover(o), toDark ? 1 : -1), kf = frames(sp, 44);
    function swap() {
      apply(next);
      if (o.ring) { o.ring.classList.remove('heat', 'bloom'); void o.ring.offsetWidth; o.ring.classList.add(toDark ? 'heat' : 'bloom'); }
    }
    if (!document.startViewTransition) { swap(); FX.play(kind, o, sp, kf, dur); return; }

    busy = true;
    root.style.setProperty('--vt-x', o.x + 'px');
    root.style.setProperty('--vt-y', o.y + 'px');
    root.classList.add('theme-vt', 'no-anim');
    FX.prepare();                                  /* canvas exists before the snapshot, on its own layer */
    var keys = kf.map(function (p) { return { clipPath: pathData(p) }; });
    function done() { root.classList.remove('theme-vt', 'no-anim'); busy = false; FX.release(); }
    var vt;
    try { vt = document.startViewTransition(swap); }
    catch (e) { done(); swap(); FX.play(kind, o, sp, kf, dur); return; }
    vt.ready.then(function () {
      var anim = root.animate(keys, { duration: dur, easing: 'linear', fill: 'forwards', pseudoElement: '::view-transition-new(root)' });
      FX.play(kind, o, sp, kf, dur, anim);
    }, function () { FX.play(kind, o, sp, kf, dur); });
    vt.finished.then(done, done);
  }
  if (toggle) toggle.addEventListener('click', switchTheme);

  /* ========== rim glow that follows the cursor (after Google's AI Mode button) ========== */
  var Glow = (function () {
    var rigs = [], raf = 0, last = 0, K = 150, D = 18;
    var LAYER = '<span class="ring"><span class="wedge"><span class="wheel"></span></span></span>';
    var MARKUP = '<span class="gl soft">' + LAYER + '</span><span class="gl crisp">' + LAYER + '</span>';
    function wrap(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
    function Rig(host) {
      var g = document.createElement('span');
      g.className = 'glow'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = MARKUP;
      host.insertBefore(g, host.firstChild);
      this.host = host; this.g = g; this.ar = 1; this.active = false; this.timer = 0;
      this.ang = 0; this.av = 0; this.ta = 0;      /* where the light sits on the rim */
      this.hue = 150; this.hv = 0; this.th = 150;  /* which colours of the wheel are under it */
      this.lit = 0; this.lv = 0; this.tl = 0; this.orbit = false;
    }
    Rig.prototype.measure = function () {
      var r = this.host.getBoundingClientRect();
      if (r.height) {
        this.ar = r.width / r.height;
        this.g.style.setProperty('--ar', this.ar.toFixed(3));
        this.g.style.setProperty('--gh', r.height.toFixed(1) + 'px');
      }
      return r;
    };
    Rig.prototype.aim = function (x, y, r) {
      r = r || this.host.getBoundingClientRect();
      var dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2);
      this.ta = Math.atan2(dx / Math.max(this.ar, 1), -dy) * 180 / Math.PI;  /* undo the pill's stretch */
      this.th = 40 + clamp((x - r.left) / r.width, 0, 1) * 230;
      this.host.style.setProperty('--mx', (x - r.left).toFixed(1) + 'px');
      this.host.style.setProperty('--my', (y - r.top).toFixed(1) + 'px');
    };
    Rig.prototype.snap = function () { this.ang = this.ta; this.hue = this.th; this.av = this.hv = 0; };
    Rig.prototype.step = function (dt) {
      if (this.orbit) { this.ta += 210 * dt; this.th = 150 + Math.sin(this.ta / 57) * 110; }
      var dA = wrap(this.ta - this.ang);
      this.av += (K * dA - D * this.av) * dt; this.ang += this.av * dt;
      this.hv += (K * (this.th - this.hue) - D * this.hv) * dt; this.hue += this.hv * dt;
      var kl = 90, dl = 2 * Math.sqrt(kl);         /* brightness is critically damped: never overshoots */
      this.lv += (kl * (this.tl - this.lit) - dl * this.lv) * dt;
      this.lit = clamp(this.lit + this.lv * dt, 0, 1);
      var s = this.g.style;
      s.setProperty('--ang', this.ang.toFixed(2) + 'deg');
      s.setProperty('--hue', (this.ang - this.hue).toFixed(2) + 'deg');
      s.opacity = this.lit.toFixed(3);
      return this.orbit || Math.abs(dA) > 0.05 || Math.abs(this.av) > 0.05 || Math.abs(this.th - this.hue) > 0.05 ||
        Math.abs(this.hv) > 0.05 || Math.abs(this.tl - this.lit) > 0.002 || Math.abs(this.lv) > 0.01;
    };
    function frame(now) {
      var dt = Math.min((now - last) / 1000, 1 / 30), alive = false; last = now;
      for (var i = 0; i < rigs.length; i++) {
        if (!rigs[i].active) continue;
        if (rigs[i].step(dt)) alive = true; else rigs[i].active = false;
      }
      raf = alive ? requestAnimationFrame(frame) : 0;
    }
    function wake(r) { r.active = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function isKeyboardFocus(el) { try { return el.matches(':focus-visible'); } catch (e) { return true; } }
    function attach(host) {
      if (host.querySelector(':scope > .glow')) return;
      var r = new Rig(host); rigs.push(r);
      host.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        r.aim(e.clientX, e.clientY, r.measure()); r.snap(); r.tl = 1; wake(r);
      });
      host.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') { r.aim(e.clientX, e.clientY); wake(r); } });
      host.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        r.tl = 0; host.style.removeProperty('--mx'); host.style.removeProperty('--my'); wake(r);
      });
      host.addEventListener('pointerdown', function (e) {   /* touch: a brief orbit of light */
        if (e.pointerType === 'mouse') return;
        r.aim(e.clientX, e.clientY, r.measure()); r.snap(); r.tl = 1; r.orbit = !reduced(); wake(r);
        clearTimeout(r.timer);
        r.timer = setTimeout(function () { r.tl = 0; r.orbit = false; wake(r); }, 900);
      });
      host.addEventListener('focus', function () {
        if (!isKeyboardFocus(host)) return;
        r.measure(); r.tl = 1; r.orbit = !reduced(); wake(r);
      });
      host.addEventListener('blur', function () { r.tl = 0; r.orbit = false; wake(r); });
    }
    return { init: function () { [].forEach.call(document.querySelectorAll('.btn, .theme-toggle'), attach); } };
  })();

  /* ============ nav: a glass pill that slides to the hovered / current link ============ */
  (function () {
    var links = document.querySelector('.nav-links');
    if (!links) return;
    var pill = document.createElement('span');
    pill.className = 'nav-pill snap'; pill.setAttribute('aria-hidden', 'true');
    links.insertBefore(pill, links.firstChild);
    var items = [].slice.call(links.querySelectorAll('a[data-nav]'));
    var page = document.body.getAttribute('data-page');
    var active = null, hover = null;
    function byKey(k) { for (var i = 0; i < items.length; i++) if (items[i].getAttribute('data-nav') === k) return items[i]; return null; }
    function place(a) {
      if (!a) { pill.classList.remove('on'); return; }
      pill.style.setProperty('--px', a.offsetLeft + 'px');
      pill.style.setProperty('--pw', a.offsetWidth + 'px');
      pill.classList.add('on');
    }
    function snapTo(a) { pill.classList.add('snap'); place(a); requestAnimationFrame(function () { requestAnimationFrame(function () { pill.classList.remove('snap'); }); }); }
    function setActive(a) {
      if (a === active) return;
      items.forEach(function (x) {
        if (x === a) x.setAttribute('aria-current', page === 'home' ? 'location' : 'page'); else x.removeAttribute('aria-current');
      });
      active = a;
      if (!hover) place(active);
    }
    items.forEach(function (a) {
      a.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { hover = a; place(a); } });
      a.addEventListener('focus', function () { hover = a; place(a); });
      a.addEventListener('blur', function () { hover = null; place(active); });
    });
    links.addEventListener('pointerleave', function () { hover = null; place(active); });

    if (page === 'news') setActive(byKey('news'));
    else if (page === 'paper') setActive(byKey('publications'));
    else if (page === 'home') {
      var pubs = document.getElementById('publications'), queued = false;
      var spy = function () {
        queued = false;
        var top = pubs ? pubs.getBoundingClientRect().top : 1e9;
        setActive(byKey(top < window.innerHeight * 0.5 ? 'publications' : 'about'));
      };
      spy();
      window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(spy); } }, { passive: true });
    }
    snapTo(active);
    window.addEventListener('resize', function () { snapTo(hover || active); }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { snapTo(hover || active); });
  })();

  /* specular highlight that follows the cursor across the nav glass */
  var navbar = document.querySelector('.navbar');
  if (navbar && finePointer) {
    navbar.addEventListener('pointermove', function (e) {
      navbar.style.setProperty('--mx', (e.clientX - navbar.getBoundingClientRect().left).toFixed(0) + 'px');
    });
    navbar.addEventListener('pointerleave', function () { navbar.style.removeProperty('--mx'); });
  }

  /* ===== scroll-linked reflections (nav rim, portrait ring, headings): --sp from 0 to 1 =====
     set only on the few elements that use it, so scrolling never restyles the whole page */
  var sheen = [].slice.call(document.querySelectorAll('.navbar, .avatar-frame, .metal'));
  var ticking = false;
  function setSP() {
    ticking = false;
    var h = document.documentElement, max = (h.scrollHeight - window.innerHeight) || 1;
    var p = clamp(window.scrollY / max, 0, 1).toFixed(4);
    for (var i = 0; i < sheen.length; i++) sheen[i].style.setProperty('--sp', p);
  }
  function queueSP() { if (!ticking) { ticking = true; requestAnimationFrame(setSP); } }
  window.addEventListener('scroll', queueSP, { passive: true });
  window.addEventListener('resize', queueSP, { passive: true });
  setSP();

  /* ======================= share links, BibTeX copy ======================= */
  var url = encodeURIComponent(location.href), title = encodeURIComponent(document.title);
  var SHARE = {
    twitter: 'https://twitter.com/intent/tweet?url=' + url + '&text=' + title,
    facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + url,
    linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + url,
    whatsapp: 'https://wa.me/?text=' + title + '%20' + url,
    email: 'mailto:?subject=' + title + '&body=' + url
  };
  [].forEach.call(document.querySelectorAll('[data-share]'), function (a) {
    var k = a.getAttribute('data-share');
    if (SHARE[k]) { a.href = SHARE[k]; if (k !== 'email') { a.target = '_blank'; a.rel = 'noopener'; } }
  });
  [].forEach.call(document.querySelectorAll('.bibtex'), function (d) {
    var pre = d.querySelector('pre');
    if (!pre || !navigator.clipboard) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn no-swap';
    b.innerHTML = '<span class="btn-label"><span class="ico">' + ic('copy', 'main') + ic('check', 'go') + '</span><span class="t">Copy BibTeX</span></span>';
    var label = b.querySelector('.t'), timer = 0;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(pre.textContent.trim()).then(function () {
        b.classList.add('ok'); label.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(function () { b.classList.remove('ok'); label.textContent = 'Copy BibTeX'; }, 1800);
      });
    });
    pre.insertAdjacentElement('afterend', b);
  });

  Glow.init();
})();
