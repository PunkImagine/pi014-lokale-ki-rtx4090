/* ============================================================
   BLIKS' RETTUNGSSPRINT - 2D-Platformer (1280x720, Phaser 3)
   Teil 1: Audio, Zustand, Input, Texturen, Level-Daten
   ============================================================ */
  'use strict';

  var W = 1280, H = 720;
  var WORLD_W = 15500, GROUND_Y = 600, GRAV = 1800, SPEED = 240, JUMPV = 850;
  var DEATH_Y = 790, START_X = 167, START_Y = 577;
  var GAP_W = 180;
  var SPIKES = [1500, 2450, 3400, 4350, 5300, 6250, 7200, 8150, 9100, 10050, 11000, 11950, 12900, 13850];
  var EXIT_X = 14820;

  /* ---------- Audio (vendor/sfx) ---------- */
  var SFX = (function () {
    var ctx = null, cache = {}, F = { gewinn: 660, klick: 1150, muenze: 960, sprung: 420, treffer: 740, verlust: 130 };
    function ck() {
      if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
      if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { } }
      return ctx;
    }
    function beep(n, v) {
      var c = ck(); if (!c) return;
      try {
        var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
        o.type = 'triangle';
        o.frequency.setValueAtTime(F[n] || 440, t);
        if (n === 'gewinn') { o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1040, t + 0.14); }
        if (n === 'verlust') { o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.45); }
        g.gain.setValueAtTime(v === undefined ? 0.16 : v, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.5);
      } catch (e) { }
    }
    ['sprung', 'muenze', 'treffer', 'klick', 'gewinn', 'verlust'].forEach(function (n) {
      try {
        var c = ck(); if (!c) return;
        fetch('vendor/sfx/' + n + '.ogg')
          .then(function (r) { return r.arrayBuffer(); })
          .then(function (ab) { return c.decodeAudioData(ab); })
          .then(function (b) { cache[n] = b; });
      } catch (e) { }
    });
    return {
      play: function (n, v) {
        var c = ck(); if (!c) return;
        var b = cache[n];
        if (!b) { beep(n, v); return; }
        try {
          var s = c.createBufferSource(); s.buffer = b;
          var g = c.createGain(); g.gain.value = v === undefined ? 0.55 : v;
          s.connect(g); g.connect(c.destination); s.start(0);
        } catch (e) { }
      },
      wake: function () { ck(); }
    };
  })();

  /* ---------- Globaler Spielzustand ---------- */
  var G = { status: 'start', x: START_X, y: START_Y, lives: 3, coins: 0, score: 0 };
  var currentScene = null;
  var rightUntil = 0, leftUntil = 0, lastJumpT = 0, coyoteUntil = 0, shakeT = 0;

  function resetState() {
    G.status = 'start'; G.x = START_X; G.y = START_Y; G.lives = 3; G.coins = 0; G.score = 0;
    rightUntil = leftUntil = lastJumpT = coyoteUntil = 0;
  }
  function nowT() { return currentScene ? currentScene.time.now : 0; }
  function setLives(n) { G.lives = n; }

  /* ---------- window.__game ---------- */
  window.__game = {
    state: function () {
      return { x: G.x, y: G.y, lives: G.lives, coins: G.coins, score: G.score, status: G.status };
    },
    input: function (taste, ms) {
      if (currentScene === null) return;
      if (G.status !== 'play') {
        var k = taste || '';
        if (k === 'Enter' || k === 'r' || k === 'R' || k === ' ' || k === 'Space' || k === 'ArrowUp') {
          SFX.wake(); SFX.play('klick', 0.25);
          if (G.status === 'start') { currentScene.scene.start('Play'); }
          else if (G.status === 'win' || G.status === 'lose') { currentScene.scene.start('Start'); }
        }
        return;
      }
      var t = nowT();
      if (taste === 'd' || taste === 'ArrowRight') { rightUntil = t + (ms || 0); }
      else if (taste === 'a' || taste === 'ArrowLeft') { leftUntil = t + (ms || 0); }
      else if (taste === ' ' || taste === 'Space' || taste === 'ArrowUp') {
        if (t - lastJumpT > 150) { lastJumpT = t; doJump(); }
      }
    },
    restart: function () {
      if (currentScene === null) return;
      if (currentScene.key !== 'Start') currentScene.scene.start('Start');
      resetState();
    }
  };

  /* ---------- Texturen ---------- */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y, r, 0, Math.PI / 2);
    g.lineTo(x + w, y + h - r); g.arc(x + w, y + h - r, r, Math.PI / 2, Math.PI);
    g.lineTo(x + r, y + h); g.arc(x + r, y + h, r, Math.PI, 1.5 * Math.PI);
    g.lineTo(x, y + r); g.arc(x, y + r, r, 1.5 * Math.PI, 2 * Math.PI);
    g.closePath();
  }
  function makeTextures(s) {
    if (s.textures.has('sky')) return;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0e1030'); grad.addColorStop(0.6, '#13163c'); grad.addColorStop(1, '#1a1e4a');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,235,0.3)';
    for (var i = 0; i < 160; i++) {
      var sx = (i * 373) % W, sy = (i * 197) % H;
      g.beginPath(); g.arc(sx, sy, (i % 4) ? 1 : 2, 0, 6.283); g.fill();
    }
    g.fillStyle = '#d8d6c0'; g.beginPath(); g.arc(1080, 100, 30, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(160,160,150,0.25)';
    g.beginPath(); g.arc(1090, 90, 7, 0, 6.283); g.fill();
    g.beginPath(); g.arc(1072, 110, 4, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.beginPath(); g.arc(1096, 112, 3, 0, 6.283); g.fill();
    s.textures.add('sky', c.toDataURL());

    if (s.textures.has('hills')) return;
    var c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
    var g2 = c2.getContext('2d');
    g2.clearRect(0, 0, W, H);
    hillBand(g2, 560, 40, 0, '#1b1f40');
    hillBand(g2, 600, 55, 0.7, '#232755');
    s.textures.add('hills', c2.toDataURL());

    if (s.textures.has('player')) return;
    var c3 = document.createElement('canvas'); c3.width = 44; c3.height = 56;
    var g3 = c3.getContext('2d');
    g3.fillStyle = 'rgba(0,0,0,0.35)'; rr(g3, 15, 50, 14, 4, 2); g3.fill();
    g3.fillStyle = '#ff6b6b'; g3.fillRect(21, 0, 2, 9);
    g3.fillStyle = '#ff9d9d'; g3.beginPath(); g3.arc(22, 1, 3.5, 0, 6.283); g3.fill();
    g3.strokeStyle = '#1e2b55'; g3.lineWidth = 3;
    g3.fillStyle = '#5ad6ff'; g3.beginPath(); g3.arc(22, 16, 14, 0, 6.283); g3.fill(); g3.stroke();
    g3.fillStyle = '#ffffff'; g3.beginPath(); g3.arc(22, 16, 7.5, 0, 6.283); g3.fill();
    g3.fillStyle = '#0a1230'; g3.beginPath(); g3.arc(22, 16, 3.5, 0, 6.283); g3.fill();
    g3.fillStyle = 'rgba(255,255,255,0.5)'; g3.beginPath(); g3.arc(19, 13, 2.2, 0, 6.283); g3.fill();
    g3.fillStyle = '#43c1f0'; g3.fillRect(9, 31, 26, 22);
    g3.strokeStyle = '#1e2b55'; g3.lineWidth = 3; rr(g3, 9, 31, 26, 22, 6); g3.stroke();
    g3.fillStyle = '#10204a'; rr(g3, 13, 35, 18, 12, 3); g3.fill();
    g3.fillStyle = '#4ad8ff'; g3.beginPath(); g3.arc(22, 40, 3, 0, 6.283); g3.fill();
    g3.fillStyle = '#2e7cc0'; g3.fillRect(6, 36, 4, 12);
    g3.fillStyle = '#2e7cc0'; g3.fillRect(34, 36, 4, 12);
    g3.fillStyle = '#2a6ea8'; rr(g3, 14, 52, 6, 4, 2); g3.fill();
    g3.fillStyle = '#2a6ea8'; rr(g3, 24, 52, 6, 4, 2); g3.fill();
    s.textures.add('player', c3.toDataURL());

    if (s.textures.has('coin')) return;
    var c4 = document.createElement('canvas'); c4.width = 24; c4.height = 24;
    var g4 = c4.getContext('2d');
    g4.fillStyle = '#7a5a00'; g4.beginPath(); g4.arc(12, 12, 12, 0, 6.283); g4.fill();
    g4.fillStyle = '#ffd24a'; g4.beginPath(); g4.arc(12, 12, 10, 0, 6.283); g4.fill();
    g4.fillStyle = '#b89200'; g4.beginPath(); g4.arc(12, 12, 7, 0, 6.283); g4.fill();
    g4.fillStyle = '#ffe08a'; g4.beginPath(); g4.arc(12, 12, 4, 0, 6.283); g4.fill();
    g4.fillStyle = 'rgba(255,255,255,0.4)'; g4.beginPath(); g4.arc(9, 9, 2, 0, 6.283); g4.fill();
    s.textures.add('coin', c4.toDataURL());

    if (s.textures.has('spike')) return;
    var c5 = document.createElement('canvas'); c5.width = 64; c5.height = 40;
    var g5 = c5.getContext('2d');
    g5.fillStyle = '#3d4666'; g5.beginPath(); g5.moveTo(0, 40); g5.lineTo(32, 2); g5.lineTo(64, 40); g5.closePath(); g5.fill();
    g5.fillStyle = '#55628a'; g5.beginPath(); g5.moveTo(6, 40); g5.lineTo(32, 12); g5.lineTo(58, 40); g5.closePath(); g5.fill();
    g5.fillStyle = 'rgba(255,255,255,0.35)'; g5.beginPath(); g5.lineTo(32, 14); g5.lineTo(36, 34); g5.lineTo(28, 34); g5.closePath(); g5.fill();
    g5.strokeStyle = '#232c4a'; g5.lineWidth = 3;
    g5.beginPath(); g5.moveTo(0, 40); g5.lineTo(32, 2); g5.lineTo(64, 40); g5.closePath(); g5.stroke();
    s.textures.add('spike', c5.toDataURL());

    if (s.textures.has('ground')) return;
    var c6 = document.createElement('canvas'); c6.width = W; c6.height = 200;
    var g6 = c6.getContext('2d');
    var gg = g6.createLinearGradient(0, 0, 0, 200);
    gg.addColorStop(0, '#3f4a78'); gg.addColorStop(0.12, '#343f68'); gg.addColorStop(1, '#232b4d');
    g6.fillStyle = gg; g6.fillRect(0, 0, W, 200);
    g6.fillStyle = '#5f70a5'; g6.fillRect(0, 0, W, 10);
    g6.fillStyle = 'rgba(120,135,180,0.35)';
    for (var j = 0; j < 90; j++) {
      var gx = (j * 73) % W, gy = 14 + (j * 53) % 180;
      g6.fillRect(gx, gy, 2, 2);
    }
    g6.strokeStyle = '#6a7eb0'; g6.lineWidth = 2;
    for (var j2 = 0; j2 < 40; j2++) {
      g6.beginPath(); g6.moveTo((j2 * 80) % W, 26);
      g6.lineTo((j2 * 80 + 30) % W, 14);
      g6.stroke();
    }
    s.textures.add('ground', c6.toDataURL());

    if (s.textures.has('exit')) return;
    var c7 = document.createElement('canvas'); c7.width = 72; c7.height = 110;
    var g7 = c7.getContext('2d');
    g7.fillStyle = 'rgba(90,255,160,0.25)'; rr(g7, 4, 0, 64, 110, 20); g7.fill();
    g7.fillStyle = '#3fd48a'; rr(g7, 12, 4, 48, 100, 20); g7.fill();
    g7.strokeStyle = '#1e8a55'; g7.lineWidth = 4; rr(g7, 12, 4, 48, 100, 20); g7.stroke();
    g7.fillStyle = 'rgba(255,255,255,0.35)'; g7.fillRect(18, 12, 48, 84);
    g7.fillStyle = '#0a3324'; g7.fillRect(24, 34, 24, 42);
    g7.fillStyle = '#a9ffd0'; rr(g7, 27, 39, 18, 32, 6); g7.fill();
    g7.fillStyle = '#d6fff0';
    g7.fillRect(27, 43, 18, 4);
    g7.fillRect(33, 49, 4, 14);
    s.textures.add('exit', c7.toDataURL());
  }
  function hillBand(g, baseY, amp, phase, color) {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += 8) g.lineTo(x, baseY - Math.sin(x * 0.009817 + phase || 0) * amp);
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
  }

  /* ---------- Level: Boden-Segmente ---------- */
  function groundSegments() {
    var segs = [[0, SPIKES[0] - GAP_W]];
    for (var i = 0; i < SPIKES.length - 1; i++) {
      segs.push([SPIKES[i] + 3, SPIKES[i + 1] - GAP_W]);
    }
    segs.push([SPIKES[SPIKES.length - 1] + 3, WORLD_W]);
    return segs;
  }

  /* ---------- Jump-Trigger ---------- */
  function doJump() {
    var p = currentScene.player;
    var t = nowT();
    if (p.body.blocked.down || t < coyoteUntil || p.body.touching.down) {
      p.setVelocityY(-JUMPV);
      p.body.allowGravity = true;
      coyoteUntil = 0;
      SFX.play('sprung');
      if (currentScene.particles) {
        currentScene.particles.emit('dust', 0, p.body.x + 0, p.body.y + 14);
      }
      G.score += 5;
    }
  }
